# Quick Create & Context Menu

## Quick Create

The **Quick Actions** button (⚡ icon in the navigation bar) opens the **Quick Create** panel with shortcuts:

- Create a backup now.
- Jump to common pages/actions without switching tabs.

## Context Menu (Right-click)

Almost every item supports **right-click** to open a context menu:

| Context | Menu |
|---|---|
| Procurement card | Open, Properties, Edit, Audit Log, Delete |
| Task / Event / File in procurement detail | Properties, Edit, Delete |

The context menu closes when you click elsewhere or press `Esc`.

> [!IMPORTANT]
> **Delete** actions always require confirmation through a dedicated dialog. In the desktop environment (Tauri), `window.confirm()` is unsupported, so all confirmations use the built-in dialog.
