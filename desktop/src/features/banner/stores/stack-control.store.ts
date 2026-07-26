import { get, writable } from "svelte/store";

export type StackControlState = {
    itemCount: number;
    activeIndex: number;
    selectedIndex: number | null;
    isHovered: boolean;
    showDetail: boolean;
};

export type StackItem<T> = {
    item: T;
    index: number;
    stackPosition: number;
};

const initialState: StackControlState = {
    itemCount: 0,
    activeIndex: 0,
    selectedIndex: null,
    isHovered: false,
    showDetail: false
};

function clampIndex(index: number, itemCount: number) {
    if (itemCount <= 0) return 0;
    return Math.min(index, itemCount - 1);
}

export function getStackPosition(index: number, state: StackControlState) {
    if (state.itemCount === 0) return 0;
    return (index - state.activeIndex + state.itemCount) % state.itemCount;
}

export function getVisibleStackItems<T>(
    items: T[],
    state: StackControlState,
    maxLayers = 3
): StackItem<T>[] {
    if (items.length === 0 || state.itemCount === 0) {
        return [];
    }

    const visibleCount = Math.min(maxLayers, items.length, state.itemCount);

    return Array.from({ length: visibleCount }, (_, stackPosition) => {
        const index = (state.activeIndex + stackPosition) % state.itemCount;

        return {
            item: items[index],
            index,
            stackPosition
        };
    });
}

export function createStackControlStore() {
    const state = writable<StackControlState>(initialState);
    let lastWheelAt = 0;

    function syncItemCount(itemCount: number) {
        state.update((current) => {
            if (itemCount <= 0) {
                return {
                    ...initialState
                };
            }

            return {
                ...current,
                itemCount,
                activeIndex: clampIndex(current.activeIndex, itemCount),
                selectedIndex: current.selectedIndex === null ? null : clampIndex(current.selectedIndex, itemCount)
            };
        });
    }

    function moveActive(direction: 1 | -1) {
        state.update((current) => {
            if (current.itemCount <= 1) return current;

            return {
                ...current,
                activeIndex: (current.activeIndex + direction + current.itemCount) % current.itemCount
            };
        });
    }

    function startRotation(rotationMs = 3600) {
        const rotationInterval = window.setInterval(() => {
            const current = get(state);
            if (!current.isHovered && !current.showDetail) {
                moveActive(1);
            }
        }, rotationMs);

        return () => {
            window.clearInterval(rotationInterval);
        };
    }

    function setHovered(nextValue: boolean) {
        state.update((current) => ({
            ...current,
            isHovered: nextValue
        }));
    }

    function openDetail(index: number) {
        state.update((current) => ({
            ...current,
            selectedIndex: index,
            showDetail: true
        }));
    }

    function closeDetail() {
        state.update((current) => ({
            ...current,
            selectedIndex: null,
            showDetail: false
        }));
    }

    function handleWheel(event: WheelEvent, wheelThrottleMs = 180) {
        const current = get(state);
        if (current.itemCount <= 1) return;

        event.preventDefault();

        const now = Date.now();
        if (now - lastWheelAt < wheelThrottleMs) return;
        lastWheelAt = now;

        const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        if (delta === 0) return;

        moveActive(delta > 0 ? 1 : -1);
    }

    return {
        state,
        syncItemCount,
        startRotation,
        setHovered,
        openDetail,
        closeDetail,
        handleWheel
    };
}
