# Check for Updates

Ask Civly for a newer version at any moment, without waiting for the automatic check.

## Before you start
- The server address set in **Preferences → Server Configuration**; updates are fetched from it.

## Steps
1. Open **Administration → Preferences** and find the **Update** card.
2. Read **Client Version** to see what you run now.
3. Press **Check for Updates**. A window shows **Checking for updates...**.
4. If a newer version exists, press **Download & Install**; when it finishes, Civly restarts itself.

## Result
Either the message **You are up to date**, or the new version installed after the restart.

## Notes
- The same command is in the app menu: **File → Check for Updates…**, also under **Help**.
- The app also checks on its own shortly after every start-up.
- Installing restarts the app, so close open dialogs first.

## Troubleshooting
- **Update check failed** → the server is unreachable; check the address and connection.
- "Already up to date" but a colleague has a newer version → their release may not be published on your server yet.
- The window closes immediately → no action was needed; open **Update** again if you want to re-check.

> Technical details: [Updater](/developer/features/updater)
