# Server Configuration

The server address tells Civly where to sync; without it the app works entirely offline.

## Before you start
- The address from your Civly provider, for example `https://api.civly.id` or `http://192.168.1.10:8080`.

## Steps
1. Open **Administration → Preferences**.
2. In **Server Configuration**, paste the address into the field.
3. Press **Save**. The message **Server URL saved successfully** confirms it.
4. To go back to offline use, press **Reset Server** under **Advanced Reset Options**.

## Result
The address is stored on this device, and Civly starts sending queued changes once the connection and your Subscription tier allow it.

## Notes
- The server is optional: all local features keep working without one.
- Sync additionally requires the Subscription tier; the server alone is not enough.
- The same address can be entered during the first-run setup.

## Troubleshooting
- "Invalid URL format. Example: https://api.civly.id" → include `https://` or `http://`, and remove spaces.
- "Server URL cannot be empty." → type an address, or use **Reset Server** to stay offline.
- Changes still do not sync after saving → check the bottom bar for **Offline**, and confirm your tier is Subscription.
