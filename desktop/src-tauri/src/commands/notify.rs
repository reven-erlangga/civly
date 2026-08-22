//! Native desktop notification delivery.
//!
//! On macOS we use the modern `UNUserNotificationCenter` directly. This shows
//! the notification as the Civly app itself, presents a real system permission
//! dialog on first use, and displays a banner even while the app is in the
//! foreground (via the delegate's `willPresent`). The bundled
//! `tauri-plugin-notification` cannot do this: it always reports permission as
//! granted and its `NSUserNotificationCenter` delegate never implements
//! `shouldPresentNotification:`, so notifications silently disappear while the
//! app is active.
//!
//! `UNUserNotificationCenter` only works inside a real app bundle. When running
//! as a bare dev binary (`tauri dev`, which has no .app wrapper) we fall back to
//! `osascript`, which still delivers a banner but cannot show the app's own
//! permission dialog.
//!
//! Other platforms return `false` so the frontend falls back to the Tauri
//! notification plugin.

use tauri::AppHandle;

#[tauri::command]
pub async fn notify_desktop(app: AppHandle, title: String, body: String) -> bool {
    #[cfg(target_os = "macos")]
    {
        macos::notify(&app, title, body).await
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app, title, body);
        false
    }
}

#[cfg(target_os = "macos")]
mod macos {
    use std::sync::OnceLock;

    use block2::{DynBlock, RcBlock};
    use objc2::rc::Retained;
    use objc2::runtime::{NSObjectProtocol, ProtocolObject};
    use objc2::{define_class, msg_send, AnyThread};
    use objc2_foundation::{NSBundle, NSString, NSError, NSObject};
    use objc2_user_notifications::{
        UNAuthorizationOptions, UNMutableNotificationContent, UNNotification,
        UNNotificationPresentationOptions, UNNotificationRequest, UNNotificationSound,
        UNUserNotificationCenter, UNUserNotificationCenterDelegate,
    };
    use tauri::AppHandle;

    /// Delegate that makes notifications present even while the app is active.
    static DELEGATE: OnceLock<Retained<CivlyNotificationDelegate>> = OnceLock::new();

    define_class!(
        #[unsafe(super = NSObject)]
        #[thread_kind = AnyThread]
        struct CivlyNotificationDelegate;

        // SAFETY: `NSObjectProtocol` has no safety requirements.
        unsafe impl NSObjectProtocol for CivlyNotificationDelegate {}

        // SAFETY: The protocol method signature is correct.
        unsafe impl UNUserNotificationCenterDelegate for CivlyNotificationDelegate {
            #[unsafe(method(userNotificationCenter:willPresentNotification:withCompletionHandler:))]
            fn will_present(
                &self,
                _center: &UNUserNotificationCenter,
                _notification: &UNNotification,
                completion_handler: &DynBlock<dyn Fn(UNNotificationPresentationOptions)>,
            ) {
                // Present as a banner with sound while the app is in the foreground.
                completion_handler.call((
                    UNNotificationPresentationOptions::Banner
                        | UNNotificationPresentationOptions::Sound,
                ));
            }
        }
    );

    impl CivlyNotificationDelegate {
        fn new() -> Retained<Self> {
            let this = Self::alloc().set_ivars(());
            // SAFETY: `NSObject`'s `init` is a no-op on the allocated instance.
            unsafe { msg_send![super(this), init] }
        }
    }

    /// Request alert + sound + badge authorization (triggers the system dialog
    /// the first time the app asks for it).
    fn auth_options() -> UNAuthorizationOptions {
        UNAuthorizationOptions::Alert | UNAuthorizationOptions::Sound | UNAuthorizationOptions::Badge
    }

    pub(crate) async fn notify(app: &AppHandle, title: String, body: String) -> bool {
        // `UNUserNotificationCenter` requires a real app bundle. When running
        // as a bare dev binary (e.g. `tauri dev`, which runs target/debug with
        // no .app wrapper) calling `currentNotificationCenter()` throws
        // `NSInternalInconsistencyException: bundleProxyForCurrentProcess is
        // nil`. Detect a proper bundle by its path containing `.app`; otherwise
        // fall back to `osascript`, which works without a bundle (dev mode).
        let main_bundle = NSBundle::mainBundle();
        if !main_bundle.bundlePath().to_string().contains(".app") {
            return osascript(&title, &body);
        }

        // Keep the delegate alive for the whole process (setDelegate is weak).
        let delegate: &'static CivlyNotificationDelegate = DELEGATE
            .get_or_init(|| CivlyNotificationDelegate::new());

        let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel::<bool>();

        let _ = app.run_on_main_thread(move || {
            let center = UNUserNotificationCenter::currentNotificationCenter();
            center.setDelegate(Some(ProtocolObject::from_ref(&*delegate)));
            let center_for_block = center.clone();

            center.requestAuthorizationWithOptions_completionHandler(
                auth_options(),
                &RcBlock::new(move |granted: objc2::runtime::Bool, _error: *mut NSError| {
                    if granted.as_bool() {
                        let content = UNMutableNotificationContent::new();
                        content.setTitle(&NSString::from_str(&title));
                        content.setBody(&NSString::from_str(&body));
                        let sound = UNNotificationSound::defaultSound();
                        content.setSound(Some(&sound));

                        let identifier =
                            NSString::from_str(&format!("civly-notification-{}", rand_id()));
                        let request =
                            UNNotificationRequest::requestWithIdentifier_content_trigger(
                                &identifier,
                                &content,
                                None,
                            );
                        // `None` trigger = deliver immediately.
                        center_for_block
                            .addNotificationRequest_withCompletionHandler(&request, None);
                    }
                    let _ = tx.send(granted.as_bool());
                }),
            );
        });

        rx.recv().await.unwrap_or(false)
    }

    /// Deliver a notification via `osascript`. Used only when running as a bare
    /// dev binary (no app bundle), where `UNUserNotificationCenter` cannot be
    /// used. Shows as a macOS notification and works while the app is active.
    fn osascript(title: &str, body: &str) -> bool {
        let script = format!(
            "display notification {} with title {} sound name \"default\"",
            apple_quote(body),
            apple_quote(title)
        );

        std::process::Command::new("osascript")
            .arg("-e")
            .arg(script)
            .output()
            .map(|out| out.status.success())
            .unwrap_or(false)
    }

    /// Quotes a string as an AppleScript string literal.
    fn apple_quote(s: &str) -> String {
        format!("\"{}\"", s.replace('\\', "\\\\").replace('"', "\\\""))
    }

    /// Small random suffix so repeated notifications don't collapse into one.
    fn rand_id() -> String {
        use std::time::{SystemTime, UNIX_EPOCH};
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.subsec_nanos())
            .unwrap_or(0);
        format!("{nanos:x}")
    }
}
