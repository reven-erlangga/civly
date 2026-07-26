<script lang="ts">
    import type { Snippet } from "svelte";

    let {
        title = "",
        subtitle = "",
        onClose = () => {},
        closeLabel = "Close panel",
        showCloseButton = true,
        class: className = "",
        headerPadding = "24px 20px",
        bodyPadding = "24px 20px",
        children,
        headerActions,
        footer
    } = $props<{
        title?: string;
        subtitle?: string;
        onClose?: () => void;
        closeLabel?: string;
        showCloseButton?: boolean;
        class?: string;
        headerPadding?: string;
        bodyPadding?: string;
        children?: Snippet;
        headerActions?: Snippet;
        footer?: Snippet;
    }>();
</script>

<section class={`expanded-panel ${className}`.trim()}>
    <div class="expanded-header" style={`padding: ${headerPadding};`}>
        <div class="expanded-title-section">
            {#if title}
                <h3 class="expanded-title">{title}</h3>
            {/if}
            {#if subtitle}
                <span class="expanded-subtitle">{subtitle}</span>
            {/if}
        </div>

        <div class="expanded-actions">
            {@render headerActions?.()}

            {#if showCloseButton}
                <button class="expanded-close-btn" type="button" onclick={onClose} aria-label={closeLabel}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5">
                        <path d="M18 6L6 18M6 6l12 12"></path>
                    </svg>
                </button>
            {/if}
        </div>
    </div>

    <div class="expanded-body" style={`padding: ${bodyPadding};`}>
        {@render children?.()}
    </div>

    {#if footer}
        <div class="expanded-footer">
            {@render footer()}
        </div>
    {/if}
</section>

<style>
    .expanded-panel {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-floating);
        box-shadow: none;
    }

    .expanded-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        border-bottom: 1px solid var(--glass-border);
    }

    .expanded-title-section {
        min-width: 0;
        display: flex;
        flex-direction: column;
    }

    .expanded-title {
        margin: 0;
        color: var(--text-main);
        font-size: 15px;
        font-weight: 700;
        letter-spacing: -0.01em;
    }

    .expanded-subtitle {
        margin-top: 2px;
        font-size: 11px;
        color: var(--text-dim);
    }

    .expanded-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
    }

    .expanded-close-btn {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-dim);
        background: transparent;
        border-radius: 6px;
        transition: var(--transition);
    }

    .expanded-close-btn:hover {
        background: var(--bg-card);
        color: var(--accent);
    }

    .expanded-body {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
    }

    .expanded-footer {
        border-top: 1px solid var(--glass-border);
    }
</style>
