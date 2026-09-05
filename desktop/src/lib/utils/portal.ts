/**
 * Svelte action that teleports the element to `document.body`.
 *
 * Usage:
 *   <div use:portal>...</div>
 */
export function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
        destroy() {
            if (node.parentNode === document.body) {
                document.body.removeChild(node);
            }
        },
    };
}
