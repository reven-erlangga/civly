/**
 * PopupMenu store — manages open/close state.
 */
export class PopupMenuStore {
    open = $state(false);

    close() {
        this.open = false;
    }

    toggle() {
        this.open = !this.open;
    }
}
