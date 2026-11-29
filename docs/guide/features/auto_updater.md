# Automatic Updates

Civly checks for a newer version on its own and installs it once you agree.

## Before you start
- A server address in **Preferences → Server Configuration**. Civly asks your own server for releases, so without one there is nothing to check.

## Steps
1. Start Civly and keep working; the check runs by itself a few seconds after launch.
2. When a version is ready, **Update available** appears in **Preferences → Update**.
3. Select the badge to open the **Software Update** window, which shows the new version number.
4. Press **Download & Install**.
5. When the download reaches 100%, Civly installs the update and restarts on its own.

## Result
Civly reopens on the new version. If you were already current, the window simply says **You are up to date**.

## Notes
- The download shows a progress bar; you can keep working while it runs.
- Installing replaces the app files and restarts it, so save what you are doing first.
- A failed check never blocks the app — you keep the version you have.

## Troubleshooting
- **Update check failed** → the server could not be reached; check the address and your network.
- The badge never appears → no newer release is published for your platform.
- The app does not reopen after installing → start Civly again from the Start menu or Applications folder.

> Technical details: [Updater](/developer/features/updater)
