import { writable } from "svelte/store";

const modalStack = writable<string[]>([]);
let modalIdCounter = 0;

export function createModalId() {
    modalIdCounter += 1;
    return `modal-${modalIdCounter}`;
}

export function pushModal(id: string) {
    modalStack.update((stack) => [...stack.filter((entry) => entry !== id), id]);
}

export function removeModal(id: string) {
    modalStack.update((stack) => stack.filter((entry) => entry !== id));
}

export function subscribeModalStack(run: (value: string[]) => void) {
    return modalStack.subscribe(run);
}

/**
 * Check if a given modal id is the top-most (last) in the stack.
 */
export function isTopModal(id: string, stack: string[]): boolean {
    return stack.length > 0 && stack[stack.length - 1] === id;
}

/**
 * Compute the z-index layer for a modal based on its position in the stack.
 */
export function stackLayer(id: string, stack: string[]): number {
    return Math.max(stack.indexOf(id), 0);
}
