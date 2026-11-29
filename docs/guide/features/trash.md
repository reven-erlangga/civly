# Recycle Bin

**Recycle Bin** keeps deleted procurements and banners for 30 days so you can bring them back.

## Before you start
- A server address must be set in **Preferences → Server Configuration**; the list is read from the server.

## Steps
1. Press the bin icon in the navigation bar (**Recycle Bin**), or open it from the **More Actions** menu.
2. Find the row you need — **Item Name**, **Type**, **Deleted Date**.
3. Press **Restore** to bring the item back.
4. Press the bin icon on a row to delete that item permanently, then confirm.
5. Press **Empty Trash** to permanently delete everything listed; each row still asks for confirmation.

## Result
Restored items leave the list and are available again. Permanently deleted items cannot be recovered.

## Notes
- Only items that support restore appear here: procurements and banners.
- Individual files and documents are not listed in the **Recycle Bin**.
- Without a server the list stays empty and a delete simply removes the record from this device.

## Troubleshooting
- The list is always empty → set the server address in **Preferences → Server Configuration** and open the page again.
- A just-deleted procurement is not listed → the delete reaches the server on the next successful sync.
- **Restore** reports a failure → the item was already restored or permanently deleted; refresh by leaving and reopening the page.

> Technical details: [Trash](/developer/features/trash)
