<script lang="ts">
    import { BellRing, Monitor, RotateCcw } from "@lucide/svelte";
    import { notificationPreferencesState } from "../../shared/stores/notification-preferences.store.svelte";
    import type { NotificationRule } from "../../shared/types/notification.type";

    const LEAD_OPTIONS = [
        { value: 5, label: "5 min" },
        { value: 10, label: "10 min" },
        { value: 15, label: "15 min" },
        { value: 30, label: "30 min" },
        { value: 60, label: "1 hour" },
        { value: 120, label: "2 hours" },
        { value: 1440, label: "1 day" },
    ];

    function hasLead(rule: NotificationRule): boolean {
        return rule.type === "task-reminder";
    }
</script>

<div class="flex flex-col gap-3">
    <div class="flex items-center justify-between pb-1">
        <div class="flex items-center gap-2">
            <BellRing size="16" class="text-(--accent)" />
            <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">Notification Rules</span>
        </div>
        <button
            onclick={() => notificationPreferencesState.resetAll()}
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[calc(10.5px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) cursor-pointer transition-colors"
        >
            <RotateCcw size="12" /> Reset defaults
        </button>
    </div>

    <div class="flex flex-col gap-2.5">
        {#each notificationPreferencesState.rules as rule (rule.type)}
            <div class="p-4 rounded-[14px] border border-(--glass-border) bg-(--bg-card) flex flex-col gap-3">
                <div class="flex items-center justify-between gap-3">
                    <div class="flex flex-col gap-0.5 min-w-0">
                        <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{rule.label}</span>
                        <span class="text-[calc(11px*var(--text-scale))] text-(--text-dim)">{rule.description}</span>
                    </div>
                    <label class="switch" title="Enable this notification type">
                        <input
                            type="checkbox"
                            checked={rule.enabled}
                            onchange={(e) => notificationPreferencesState.setEnabled(rule.type, (e.currentTarget as HTMLInputElement).checked)}
                        />
                        <span class="slider"></span>
                    </label>
                </div>

                {#if rule.enabled}
                    <div class="flex items-center justify-between gap-3 pt-2 border-t border-(--glass-border)">
                        <div class="flex items-center gap-2">
                            <Monitor size="14" class="text-(--text-dim)" />
                            <span class="text-[calc(11.5px*var(--text-scale))] font-bold text-(--text-main)">Desktop (macOS / Windows)</span>
                        </div>
                        <label class="switch switch-sm" title="Deliver this type as a desktop notification">
                            <input
                                type="checkbox"
                                checked={rule.desktopEnabled}
                                onchange={(e) => notificationPreferencesState.setDesktopEnabled(rule.type, (e.currentTarget as HTMLInputElement).checked)}
                            />
                            <span class="slider"></span>
                        </label>
                    </div>

                    {#if hasLead(rule)}
                        <div class="flex items-center justify-between gap-3">
                            <span class="text-[calc(11.5px*var(--text-scale))] font-bold text-(--text-main)">Remind before due</span>
                            <select
                                class="lead-select"
                                value={rule.leadMinutes}
                                onchange={(e) => notificationPreferencesState.setLeadMinutes(rule.type, Number((e.currentTarget as HTMLSelectElement).value))}
                            >
                                {#each LEAD_OPTIONS as opt}
                                    <option value={opt.value} selected={opt.value === rule.leadMinutes}>{opt.label}</option>
                                {/each}
                            </select>
                        </div>
                    {/if}
                {/if}
            </div>
        {/each}
    </div>
</div>

<style>
    .switch {
        position: relative;
        display: inline-block;
        width: 42px;
        height: 24px;
        flex-shrink: 0;
    }
    .switch-sm {
        width: 38px;
        height: 22px;
    }
    .switch input {
        opacity: 0;
        width: 0;
        height: 0;
    }
    .slider {
        position: absolute;
        cursor: pointer;
        inset: 0;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid var(--glass-border);
        transition: var(--transition);
        border-radius: 999px;
    }
    .slider:before {
        position: absolute;
        content: "";
        height: 18px;
        width: 18px;
        left: 2px;
        bottom: 2px;
        background: white;
        transition: var(--transition);
        border-radius: 50%;
    }
    .switch-sm .slider:before {
        height: 16px;
        width: 16px;
        left: 2px;
        bottom: 2px;
    }
    input:checked + .slider {
        background: var(--accent);
        border-color: var(--accent);
    }
    input:checked + .slider:before {
        transform: translateX(18px);
    }
    .switch-sm input:checked + .slider:before {
        transform: translateX(16px);
    }
    .lead-select {
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        border-radius: 8px;
        padding: 6px 10px;
        font-size: calc(12px*var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
        cursor: pointer;
        outline: none;
    }
    .lead-select:focus {
        border-color: var(--accent);
    }
</style>
