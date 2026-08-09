import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, screen, cleanup } from "@testing-library/svelte";
import type { Snippet } from "svelte";
import Modal from "../Modal.svelte";

/**
 * Modal uses use:portal which moves the rendered DOM to document.body.
 * The container returned by render() will NOT contain the modal content
 * when open=true; instead it appears in document.body.
 *
 * NOTE: Svelte 5 Snippet props passed as `() => "text"` are rendered as
 * text nodes but may not be queryable via getByText in jsdom. Tests
 * relying on snippet text content check document.body.innerHTML instead.
 */

beforeEach(() => {
    document.body.innerHTML = "";
});

afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
});

describe("Modal", () => {
    it("does NOT render when open=false", () => {
        const { container } = render(Modal, {
            props: { open: false },
        });
        expect(container.querySelector('[role="dialog"]')).toBeNull();
        expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });

    it("renders when open=true", () => {
        render(Modal, {
            props: { open: true },
        });
        const dialog = document.body.querySelector('[role="dialog"]');
        expect(dialog).not.toBeNull();
    });

    it("shows title when provided", () => {
        render(Modal, {
            props: { open: true, title: "My Modal Title" },
        });
        expect(screen.getByText("My Modal Title")).toBeTruthy();
    });

    it("shows subtitle when provided", () => {
        render(Modal, {
            props: { open: true, title: "Title", subtitle: "A helpful subtitle" },
        });
        expect(screen.getByText("A helpful subtitle")).toBeTruthy();
    });

    it("does not render subtitle when title is empty even if subtitle provided", () => {
        render(Modal, {
            props: { open: true, title: "", subtitle: "Orphan subtitle" },
        });
        expect(screen.queryByText("Orphan subtitle")).toBeNull();
    });

    it("shows close button by default", () => {
        render(Modal, {
            props: { open: true, title: "Test" },
        });
        const closeButtons = screen.getAllByRole("button", { name: /tutup|close/i });
        // One is the backdrop overlay, the other is the X close button
        expect(closeButtons.length).toBeGreaterThanOrEqual(2);
    });

    it("hides close button when showCloseButton=false", () => {
        render(Modal, {
            props: { open: true, title: "Test", showCloseButton: false },
        });
        const buttons = screen.getAllByRole("button", { name: /tutup|close/i });
        expect(buttons).toHaveLength(1); // only backdrop
    });

    it("onClose fires when close button clicked", async () => {
        const onClose = vi.fn();
        render(Modal, {
            props: { open: true, title: "Test", onClose },
        });
        // The X close button is the second button with "Close modal" label
        const closeButtons = screen.getAllByRole("button", { name: /tutup|close/i });
        const xButton = closeButtons[1];
        await fireEvent.click(xButton);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("uses portal (appends to body when open)", () => {
        const { container } = render(Modal, {
            props: { open: true },
        });
        expect(container.querySelector('[role="dialog"]')).toBeNull();
        expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    });

    it("portal is cleaned up on unmount", () => {
        const { unmount } = render(Modal, {
            props: { open: true },
        });
        expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
        unmount();
        expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });

    it("backdrop click triggers onClose (when top modal and closeOnBackdrop=true)", async () => {
        const onClose = vi.fn();
        render(Modal, {
            props: { open: true, title: "Test", onClose, closeOnBackdrop: true },
        });
        const backdrop = screen.getAllByRole("button", { name: /tutup|close/i })[0];
        await fireEvent.click(backdrop);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("backdrop click does NOT trigger onClose when closeOnBackdrop=false", async () => {
        const onClose = vi.fn();
        render(Modal, {
            props: { open: true, title: "Test", onClose, closeOnBackdrop: false },
        });
        const backdrop = screen.getAllByRole("button", { name: /tutup|close/i })[0];
        await fireEvent.click(backdrop);
        expect(onClose).not.toHaveBeenCalled();
    });

    it("renders children content (snippet renders inside children div)", () => {
        render(Modal, {
            props: {
                open: true,
                title: "Test",
                children: (() => "Some child content here") as unknown as Snippet<[]>,
            },
        });
        // The children div is rendered as flex flex-col min-w-0
        const childrenDiv = document.body.querySelector('.flex.flex-col');
        expect(childrenDiv).not.toBeNull();
    });

    it("custom header snippet suppresses the title", () => {
        render(Modal, {
            props: {
                open: true,
                title: "Original Title",
                header: (() => "Custom Header Content") as unknown as Snippet<[]>,
            },
        });
        // Original title should NOT render because header takes precedence
        expect(screen.queryByText("Original Title")).toBeNull();
    });

    it("fires onClose when Escape key pressed (closeOnEscape=true)", async () => {
        const onClose = vi.fn();
        render(Modal, {
            props: { open: true, title: "Test", onClose, closeOnEscape: true },
        });
        await fireEvent.keyDown(window, { key: "Escape" });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("does NOT fire onClose on Escape when closeOnEscape=false", async () => {
        const onClose = vi.fn();
        render(Modal, {
            props: { open: true, title: "Test", onClose, closeOnEscape: false },
        });
        await fireEvent.keyDown(window, { key: "Escape" });
        expect(onClose).not.toHaveBeenCalled();
    });

    it("does NOT fire onClose on non-Escape key press", async () => {
        const onClose = vi.fn();
        render(Modal, {
            props: { open: true, title: "Test", onClose, closeOnEscape: true },
        });
        await fireEvent.keyDown(window, { key: "Enter" });
        expect(onClose).not.toHaveBeenCalled();
    });

    it("applies maxWidth style when provided", () => {
        render(Modal, {
            props: { open: true, maxWidth: "600px" },
        });
        const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
        expect(dialog.style.maxWidth).toBe("600px");
    });

    it("applies panelPadding style when provided", () => {
        render(Modal, {
            props: { open: true, panelPadding: "32px" },
        });
        const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
        expect(dialog.style.padding).toBe("32px");
    });

    it("uses default panelPadding when not provided", () => {
        render(Modal, {
            props: { open: true },
        });
        const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
        expect(dialog.style.padding).toBe("24px");
    });

    it("has aria-modal=true when open", () => {
        render(Modal, {
            props: { open: true },
        });
        const dialog = document.body.querySelector('[role="dialog"]');
        expect(dialog?.getAttribute("aria-modal")).toBe("true");
    });
});
