import type { ContextMenuAction } from "../types/context-menu.type";

class ContextMenuState {
    visible = $state(false);
    x = $state(0);
    y = $state(0);
    item = $state<any>(null);
    actions = $state<ContextMenuAction[]>([]);

    show(e: MouseEvent, item: any, actions: ContextMenuAction[]) {
        e.preventDefault();
        e.stopPropagation();
        this.x = e.clientX;
        this.y = e.clientY;
        this.item = item;
        this.actions = actions;
        this.visible = true;
    }

    close() {
        this.visible = false;
    }
}

export const contextMenuState = new ContextMenuState();
