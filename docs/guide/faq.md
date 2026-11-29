# FAQ

Short answers to the questions that come up most often.

## My data is not showing

Civly reads what is stored **on this computer**. Check these in order:

1. Are you on the same computer and the same Windows/macOS user account?
2. Is the record inside a tab you have not refreshed? Close the tab and open the page again from the sidebar.
3. Did you delete it? With a server, look in the **Recycle Bin**.
4. Are you expecting data from another device? That needs the Subscription tier plus a server address; otherwise each computer keeps its own records.

## Why is backup not available in the browser?

The local backup writes a single `.7z` archive to your **Downloads** folder, which needs access to the file system. A browser tab cannot do that, so the button is disabled with the note *"only available in the Civly desktop app"*. Open the installed Civly app for local backup and restore.

## I forgot my file PIN

There is no reset. The PIN never leaves your computer, so nobody — including support — can unlock the file. Attach the original file again in the procurement and set a new PIN. Locks on this device can be cleared with **Preferences → Clear All PINs**, but the locked content is then not readable.

## Do I need a server?

No. Every feature works offline, including documents, calendar, notes, and backup. Add a server only when you want the same data on more than one device.

## Basic or Subscription?

Both tiers have identical features. **Subscription** adds online sync; **Basic** keeps everything on one computer. Sync is the only difference.

## How do I reset local data?

There is no single "delete everything" button. In order of safety:

1. Create a backup first (**Backup & Restore → Back Up Now**).
2. **Preferences → Advanced Reset Options** can clear permissions (**Reset Permissions**) and the server address (**Reset Server**), but not your records.
3. To truly start over, remove Civly's application data for your user account (or uninstall, then delete the leftover Civly data) and install again. This deletes records, documents, and notes on this computer.
4. Restore your archive afterwards if you want the old data back.

## Updates never appear

Civly asks **your** server for releases. Set the server address in **Preferences → Server Configuration**, then press **Check for Updates** again.

## Where do I start?

Read [Concepts](/guide/concepts), then open [Dashboard](/guide/features/dashboard).
