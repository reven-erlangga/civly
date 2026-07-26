<script lang="ts">
    import DynamicIcon from "./DynamicIcon.svelte";

    interface Props {
        feature?: string;
    }

    let { feature = "Fitur ini" }: Props = $props();
</script>

<div class="lock-overlay">
    <div class="lock-content">
        <div class="lock-icon">
            <DynamicIcon name="m-lock" size={32} />
        </div>
        <h3>{feature} Terkunci</h3>
        <p>Aktifkan lisensi untuk mengakses {feature.toLowerCase()}.</p>
    </div>
</div>

<style>
    .lock-overlay {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.15);
        backdrop-filter: blur(2px);
        border-radius: inherit;
        z-index: 10;
    }

    .lock-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        color: #fff;
        text-align: center;
        padding: 24px;
    }

    .lock-icon {
        opacity: 0.8;
    }

    h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
    }

    p {
        margin: 0;
        font-size: 12px;
        font-weight: 500;
        opacity: 0.7;
        max-width: 200px;
    }
</style>
