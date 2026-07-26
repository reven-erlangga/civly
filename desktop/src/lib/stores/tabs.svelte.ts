export interface Tab {
    id: string;
    title: string;
    path: string;
    icon: string;
    pinned?: boolean;
    parentId?: string;
}

class TabsState {
    tabs = $state<Tab[]>([
        { id: 'dashboard', title: 'Dashboard', path: '/', icon: 'm-grid', pinned: false }
    ]);
    activeTabId = $state('dashboard');

    get activeTab() {
        return this.tabs.find(t => t.id === this.activeTabId) || this.tabs[0];
    }

    openTab(id: string, title: string, path: string, icon: string, options?: { parentId?: string }) {
        const existing = this.tabs.find(t => t.id === id);
        if (!existing) {
            this.tabs.push({ id, title, path, icon, pinned: false, parentId: options?.parentId });
        } else {
            existing.path = path;
        }
        this.activeTabId = id;
    }

    moveTab(fromIndex: number, toIndex: number) {
        if (fromIndex === toIndex) return;
        const target = this.tabs[fromIndex];
        const updated = [...this.tabs];
        updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, target);
        this.tabs = updated;
    }

    togglePin(id: string, event?: Event) {
        if (event) event.stopPropagation();
        const tab = this.tabs.find(t => t.id === id);
        if (tab) {
            tab.pinned = !tab.pinned;
            this.tabs = [...this.tabs].sort((a, b) => {
                if (a.pinned === b.pinned) return 0;
                return a.pinned ? -1 : 1;
            });
        }
    }

    closeTab(id: string, event?: Event) {
        if (event) event.stopPropagation();
        
        const index = this.tabs.findIndex(t => t.id === id);
        if (index === -1) return;

        const tab = this.tabs[index];
        if (tab.pinned) return;

        const isClosingActive = this.activeTabId === id;
        this.tabs = this.tabs.filter(t => t.id !== id);

        if (isClosingActive && this.tabs.length > 0) {
            const parentId = tab.parentId;
            if (parentId && this.tabs.some(t => t.id === parentId)) {
                this.activeTabId = parentId;
            } else {
                this.activeTabId = this.tabs[Math.max(0, index - 1)].id;
            }
        } else if (this.tabs.length === 0) {
            this.openTab('dashboard', 'Dashboard', '/', 'm-grid');
        }
    }

    setActive(id: string) {
        this.activeTabId = id;
    }
}

export const tabsState = new TabsState();
