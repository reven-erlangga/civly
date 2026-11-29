# Activity & Sync

The bottom bar and the activity panel tell you whether your changes have reached the server.

## Before you start
- A server address in **Preferences → Server Configuration**, a network connection, and a Subscription tier. Without them everything simply stays on this device.

## Steps
1. Look at the bottom-left of the window: **Online**, **Offline**, or **Syncing...**, with **Last Synced** underneath.
2. Press the circular-arrow icon in the navigation bar to open the **Activity** panel; it lists what is waiting with Pending, Syncing, Synced, or Failed.
3. Press **History** in the panel to open **Sync History**, a table of time, entity, action, status, and error detail.

## Result
You can see at a glance whether a change is still waiting on this device or already stored on the server.

## Notes
- Every change is saved here first, so the app never waits for the network.
- Pending items are sent automatically when the connection returns.
- Failed items stay in the list until they succeed or their error is fixed.

## Troubleshooting
- The bar always says **Offline** → check your network and the server address.
- Changes stay **Pending** for a long time → sync needs an online connection *and* the Subscription tier.
- A row says **Failed** → open **History** for the message, fix the cause (usually the server), then save the record again.

> Technical details: [Offline-First Sync](/developer/features/sync)
