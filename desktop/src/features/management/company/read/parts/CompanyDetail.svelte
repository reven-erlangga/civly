<script lang="ts">
    import { onMount } from "svelte";
    import { Button, DynamicIcon } from "$lib/components/atoms";
    import { animations } from "$lib/guidelines";
    import { fade, slide } from "svelte/transition";
    import { createCompanyStore } from "../stores/company.stores";
    import { uploadCompanyLogo } from "../../shared/services/company-repository.service";
    import { uiState } from "$lib/stores/ui.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import type { Company } from "../../shared/types/company.type";
    import { createProcurementFetchStore } from "../../../procurement/read/stores/procurement-fetch.stores";

    let { tab }: { tab: { path: string } } = $props();

    const store = createCompanyStore();
    const { companies } = store;

    const companyId = $derived(
        tab.path.includes("?")
            ? new URLSearchParams(tab.path.split("?")[1]).get("id")
            : null,
    );

    let company = $state<Company | null>(null);
    let loadingDetail = $state(true);
    let logoInput = $state<HTMLInputElement>();
    let uploadingLogo = $state(false);

    const procurementStore = createProcurementFetchStore();
    const procurementData = procurementStore.data;
    const linkedProcurements = $derived(
        companyId
            ? ($procurementData as any[] ?? []).filter((p: any) => p.companyId === companyId)
            : [],
    );

    $effect(() => {
        procurementStore.loadAll().catch(() => {});
    });

    $effect(() => {
        if (companyId && $companies.length > 0) {
            const found = $companies.find((c) => c.id === companyId);
            if (found) company = found;
        }
    });

    onMount(() => {
        loadCompany();
    });

    async function loadCompany() {
        if (!companyId) return;
        loadingDetail = true;
        try {
            const { invoke } = await import("@tauri-apps/api/core");
            const { uiState } = await import("$lib/stores/ui.svelte");

            const localFull = await invoke<any>("get_company", { id: companyId });
            if (localFull) {
                company = store.mapCompanyFullToCompany(localFull);
            }

            if (typeof navigator !== "undefined" && navigator.onLine) {
                const { fetchCompanyById } = await import(
                    "../../shared/services/company-repository.service"
                );
                const serverUrl =
                    uiState.serverUrl || "http://127.0.0.1:8080/graphql";
                const remote = await fetchCompanyById(serverUrl, companyId);
                const compFull = store.mapCompanyToCompanyFull(remote);
                await invoke("save_company_sync", { company: compFull });

                const updated = await invoke<any>("get_company", {
                    id: companyId,
                });
                if (updated) {
                    company = store.mapCompanyFullToCompany(updated);
                } else {
                    company = remote;
                }
            }
        } catch (err) {
            console.error("Failed to load company detail:", err);
        } finally {
            loadingDetail = false;
        }
    }

    function handleEdit() {
        if (company) {
            store.openModal(company);
        }
    }

    function handleDelete() {
        if (company) {
            store.openConfirmDelete(company);
        }
    }

    function triggerLogoUpload() {
        logoInput?.click();
    }

    async function handleLogoFile(e: Event) {
        const input = e.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = "";
        if (!file || !company) return;

        if (!file.type.startsWith("image/")) return;
        if (file.size > 2 * 1024 * 1024) return;

        uploadingLogo = true;
        try {
            const dataUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result || ""));
                reader.onerror = () => reject(reader.error);
                reader.readAsDataURL(file);
            });

            const { invoke } = await import("@tauri-apps/api/core");

            let logoUrl = dataUrl;
            if (uiState.isBackendConnected) {
                const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
                const url = await uploadCompanyLogo(serverUrl, file);
                if (url) logoUrl = url;
            }

            company = { ...company, logo: logoUrl };
            store.updateCompanyInState(company);

            const compFull = store.mapCompanyToCompanyFull(company);
            await invoke("save_company_sync", { company: compFull });
        } catch (err) {
            console.error("Failed to upload logo:", err);
        } finally {
            uploadingLogo = false;
        }
    }

    const statusColor = $derived(
        (company?.status || "").toLowerCase() === "active"
            ? "emerald"
            : "red",
    );
</script>

{#if loadingDetail}
    <div class="flex flex-col items-center justify-center h-full text-[var(--text-dim)] gap-4">
        <div class={animations.pageSpinner}>
            <DynamicIcon name="m-spin" size={22} />
        </div>
        <span class="text-[calc(13px*var(--text-scale))] font-semibold">Memuat detail perusahaan...</span>
    </div>
{:else if company}
    <div class="company-detail" in:fade={{ duration: 250 }}>
        <!-- Hero Section -->
        <div class="hero-section">
            <div class="hero-bg"></div>
            <div class="hero-content">
                <div class="hero-left">
                    <button type="button" class="logo-wrapper" onclick={triggerLogoUpload} disabled={uploadingLogo}>
                        {#if company.logo}
                            <img
                                src={company.logo}
                                alt={company.name}
                                class="company-logo"
                            />
                        {:else}
                            <div class="company-logo-placeholder">
                                <span class="text-[calc(24px*var(--text-scale))] font-black uppercase">
                                    {company.code ? company.code.slice(0, 2) : company.name.slice(0, 2)}
                                </span>
                            </div>
                        {/if}
                        <div class="logo-edit-badge">
                            {#if uploadingLogo}
                                <span class={animations.buttonSpinner}></span>
                            {:else}
                                <DynamicIcon name="pencil" size={12} />
                            {/if}
                        </div>
                    </button>
                    <input bind:this={logoInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onchange={handleLogoFile} />
                    <div class="hero-info">
                        <div class="flex items-center gap-3 flex-wrap">
                            <h1 class="company-name">{company.name}</h1>
                            {#if company.code}
                                <span class="company-code">{company.code}</span>
                            {/if}
                            {#if company.status}
                                <span class="status-badge status-{statusColor}">
                                    <span class="status-dot"></span>
                                    {company.status.toLowerCase() === "active" ? "Aktif" : "Non-aktif"}
                                </span>
                            {/if}
                        </div>
                        <div class="hero-meta">
                            {#if company.industry}
                                <span class="meta-item">
                                    <DynamicIcon name="m-briefcase" size={13} />
                                    {company.industry}
                                </span>
                            {/if}
                            {#if company.city || company.province}
                                <span class="meta-item">
                                    <DynamicIcon name="m-pin" size={13} />
                                    {[company.city, company.province].filter(Boolean).join(", ")}
                                </span>
                            {/if}
                            {#if company.legalEntity}
                                <span class="meta-item">
                                    <DynamicIcon name="m-building" size={13} />
                                    {company.legalEntity}
                                </span>
                            {/if}
                        </div>
                    </div>
                </div>
                <div class="hero-actions">
                    <Button variant="ghost" size="md" onclick={handleDelete} class="flex items-center gap-1.5">
                        <DynamicIcon name="m-trash" size={14} />
                        Hapus
                    </Button>
                    <Button variant="primary" size="md" onclick={handleEdit} class="flex items-center gap-1.5">
                        <DynamicIcon name="m-edit" size={14} />
                        Edit
                    </Button>
                </div>
            </div>
        </div>

        <!-- Content Grid -->
        <div class="content-grid">
            <!-- Contact Information -->
            <div class="info-card" in:slide={{ duration: 200, delay: 50 }}>
                <div class="card-header">
                    <div class="card-icon bg-blue-500/10 text-blue-500">
                        <DynamicIcon name="m-mail" size={16} />
                    </div>
                    <h3 class="card-title">Kontak</h3>
                </div>
                <div class="card-body">
                    <div class="info-row">
                        <span class="info-label">
                            <DynamicIcon name="m-mail" size={12} />
                            Email
                        </span>
                        <span class="info-value text-blue-500">
                            {company.email?.censored || "-"}
                        </span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">
                            <DynamicIcon name="m-phone" size={12} />
                            Telepon
                        </span>
                        <span class="info-value text-emerald-500">
                            {company.phone?.censored || "-"}
                        </span>
                    </div>
                    {#if company.fax?.censored}
                        <div class="info-row">
                            <span class="info-label">
                                <DynamicIcon name="m-printer" size={12} />
                                Fax
                            </span>
                            <span class="info-value">
                                {company.fax.censored}
                            </span>
                        </div>
                    {/if}
                    {#if company.website}
                        <div class="info-row">
                            <span class="info-label">
                                <DynamicIcon name="m-globe" size={12} />
                                Website
                            </span>
                            <a
                                href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                                target="_blank"
                                rel="noreferrer"
                                class="info-value text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                            >
                                {company.website.replace(/^https?:\/\//, '')}
                                <DynamicIcon name="m-external-link" size={10} />
                            </a>
                        </div>
                    {/if}
                </div>
            </div>

            <!-- Location -->
            <div class="info-card" in:slide={{ duration: 200, delay: 100 }}>
                <div class="card-header">
                    <div class="card-icon bg-violet-500/10 text-violet-500">
                        <DynamicIcon name="m-pin" size={16} />
                    </div>
                    <h3 class="card-title">Lokasi</h3>
                </div>
                <div class="card-body">
                    {#if company.fullAddress}
                        <div class="info-row">
                            <span class="info-label">Alamat</span>
                            <span class="info-value">{company.fullAddress}</span>
                        </div>
                    {/if}
                    <div class="info-row">
                        <span class="info-label">Kota</span>
                        <span class="info-value">{company.city || "-"}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Provinsi</span>
                        <span class="info-value">{company.province || "-"}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Negara</span>
                        <span class="info-value">{company.country || "-"}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Kode Pos</span>
                        <span class="info-value font-mono">{company.postalCode || "-"}</span>
                    </div>
                </div>
            </div>

            <!-- Business Info -->
            <div class="info-card" in:slide={{ duration: 200, delay: 150 }}>
                <div class="card-header">
                    <div class="card-icon bg-amber-500/10 text-amber-500">
                        <DynamicIcon name="m-briefcase" size={16} />
                    </div>
                    <h3 class="card-title">Informasi Bisnis</h3>
                </div>
                <div class="card-body">
                    <div class="info-row">
                        <span class="info-label">Bentuk Usaha</span>
                        <span class="info-value">{company.legalEntity || "-"}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Industri</span>
                        <span class="info-value">{company.industry || "-"}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Tahun Berdiri</span>
                        <span class="info-value">{company.foundedYear || "-"}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Jumlah Karyawan</span>
                        <span class="info-value">
                            {company.employeesCount != null ? `${company.employeesCount.toLocaleString("id-ID")} orang` : "-"}
                        </span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">NPWP</span>
                        <span class="info-value font-mono">{company.taxId || "-"}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Description -->
        {#if company.description}
            <div class="description-section" in:slide={{ duration: 200, delay: 200 }}>
                <h3 class="section-title">
                    <DynamicIcon name="m-file-text" size={16} />
                    Deskripsi
                </h3>
                <p class="description-text">{company.description}</p>
            </div>
        {/if}

        <!-- Pengadaan Terkait -->
        {#if linkedProcurements.length > 0}
            <div class="description-section" in:slide={{ duration: 200, delay: 180 }}>
                <h3 class="section-title">
                    <DynamicIcon name="m-tag" size={16} />
                    Pengadaan ({linkedProcurements.length})
                </h3>
                <div class="procurement-list">
                    {#each linkedProcurements as proc (proc.id)}
                        <button
                            class="procurement-item"
                            onclick={() => tabsState.openTab(`procurement-${proc.id}`, proc.name, `/procurement?id=${proc.id}`, "tag")}
                        >
                            <div class="proc-info">
                                <span class="proc-name">{proc.name}</span>
                                <span class="proc-meta">
                                    {proc.code || ""} •
                                    <span class="proc-status status-{(proc.status || '').toLowerCase()}">{proc.status || "-"}</span>
                                </span>
                            </div>
                            <DynamicIcon name="m-chevron-right" size={14} />
                        </button>
                    {/each}
                </div>
            </div>
        {/if}

        <!-- Timestamps -->
        <div class="timestamps">
            <span class="timestamp-item">
                <DynamicIcon name="m-clock" size={12} />
                Dibuat: {company.createdAt || "-"}
            </span>
            <span class="timestamp-item">
                <DynamicIcon name="m-refresh" size={12} />
                Diperbarui: {company.updatedAt || "-"}
            </span>
        </div>
    </div>
{:else}
    <div class="flex flex-col items-center justify-center h-full text-[var(--text-dim)] gap-3">
        <div class="p-3.5 rounded-full bg-[var(--accent-dim)] text-[var(--accent)]">
            <DynamicIcon name="m-alert-circle" size={28} />
        </div>
        <h3 class="text-[calc(16px*var(--text-scale))] font-extrabold text-[var(--text-main)] m-0">Perusahaan tidak ditemukan</h3>
        <p class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] m-0">Data perusahaan mungkin telah dihapus.</p>
    </div>
{/if}

<style>
    .company-detail {
        display: flex;
        flex-direction: column;
        gap: 24px;
        max-width: 960px;
        width: 100%;
    }

    /* Hero Section */
    .hero-section {
        position: relative;
        border-radius: 20px;
        overflow: hidden;
        border: 1px solid var(--glass-border);
    }

    .hero-bg {
        position: absolute;
        inset: 0;
        background: linear-gradient(135deg, var(--accent-dim) 0%, transparent 60%);
        opacity: 0.5;
    }

    .hero-content {
        position: relative;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        padding: 28px 32px;
    }

    .hero-left {
        display: flex;
        align-items: center;
        gap: 20px;
        min-width: 0;
    }

    .company-logo {
        width: 72px;
        height: 72px;
        border-radius: 18px;
        object-fit: contain;
        background: var(--bg-card);
        border: 2px solid var(--glass-border);
        padding: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        flex-shrink: 0;
    }

    .company-logo-placeholder {
        width: 72px;
        height: 72px;
        border-radius: 18px;
        background: var(--accent-dim);
        color: var(--accent);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        flex-shrink: 0;
    }

    .logo-wrapper {
        position: relative;
        width: 72px;
        height: 72px;
        border-radius: 18px;
        padding: 0;
        border: none;
        background: none;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 0.2s;
    }

    .logo-wrapper:hover {
        transform: scale(1.02);
    }

    .logo-wrapper:disabled {
        cursor: not-allowed;
        opacity: 0.7;
    }

    .logo-edit-badge {
        position: absolute;
        right: -4px;
        bottom: -4px;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--accent);
        border: 2px solid var(--bg-window);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
        transition: all 0.2s;
    }

    .logo-wrapper:hover .logo-edit-badge {
        background: var(--accent);
        transform: scale(1.1);
    }

    .hero-info {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
    }

    .company-name {
        font-size: calc(22px * var(--text-scale));
        font-weight: 900;
        letter-spacing: -0.02em;
        color: var(--text-main);
        margin: 0;
        line-height: 1.2;
    }

    .company-code {
        padding: 3px 10px;
        border-radius: 8px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        font-size: calc(11px * var(--text-scale));
        font-family: monospace;
        font-weight: 700;
        color: var(--text-dim);
        flex-shrink: 0;
    }

    .status-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 10px;
        border-radius: 8px;
        font-size: calc(11px * var(--text-scale));
        font-weight: 700;
        flex-shrink: 0;
    }

    .status-emerald {
        background: rgb(16 185 129 / 0.1);
        color: rgb(16 185 129);
        border: 1px solid rgb(16 185 129 / 0.2);
    }

    .status-red {
        background: rgb(239 68 68 / 0.1);
        color: rgb(239 68 68);
        border: 1px solid rgb(239 68 68 / 0.2);
    }

    .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
    }

    .hero-meta {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-top: 2px;
    }

    .meta-item {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: calc(12px * var(--text-scale));
        color: var(--text-dim);
        font-weight: 600;
    }

    .hero-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
    }

    /* Content Grid */
    .content-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 16px;
    }

    @media (max-width: 900px) {
        .content-grid {
            grid-template-columns: repeat(2, 1fr);
        }
    }

    @media (max-width: 640px) {
        .content-grid {
            grid-template-columns: 1fr;
        }
        .hero-content {
            flex-direction: column;
        }
        .hero-left {
            flex-direction: column;
            align-items: flex-start;
        }
    }

    /* Info Cards */
    .info-card {
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 16px;
        overflow: hidden;
        transition: border-color 0.2s, box-shadow 0.2s;
    }

    .info-card:hover {
        border-color: color-mix(in srgb, var(--accent) 30%, transparent);
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    }

    .card-header {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 14px 16px;
        border-bottom: 1px solid var(--glass-border);
    }

    .card-icon {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }

    .card-title {
        font-size: calc(13px * var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
        margin: 0;
        letter-spacing: -0.01em;
    }

    .card-body {
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 0;
    }

    .info-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 0;
    }

    .info-row + .info-row {
        border-top: 1px solid var(--glass-border);
    }

    .info-label {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: calc(11px * var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        flex-shrink: 0;
    }

    .info-value {
        font-size: calc(12px * var(--text-scale));
        font-weight: 600;
        color: var(--text-main);
        text-align: right;
        word-break: break-word;
    }

    /* Description Section */
    .description-section {
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 16px;
        padding: 20px 24px;
    }

    .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: calc(13px * var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
        margin: 0 0 10px;
    }

    .description-text {
        font-size: calc(13px * var(--text-scale));
        font-weight: 500;
        color: var(--text-main);
        line-height: 1.7;
        margin: 0;
        opacity: 0.85;
        white-space: pre-wrap;
    }

    /* Timestamps */
    .timestamps {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 0 0;
        border-top: 1px solid var(--glass-border);
    }

    .timestamp-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: calc(11px * var(--text-scale));
        color: var(--text-dim);
        font-weight: 600;
    }

    /* Procurement List */
    .procurement-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    .procurement-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        border-radius: 12px;
        border: 1px solid var(--glass-border);
        background: rgba(255, 255, 255, 0.03);
        cursor: pointer;
        transition: all 0.2s;
        text-align: left;
        width: 100%;
        color: var(--text-dim);
    }
    .procurement-item:hover {
        background: rgba(255, 255, 255, 0.08);
        transform: translateX(4px);
    }
    .proc-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }
    .proc-name {
        font-size: calc(13px * var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .proc-meta {
        font-size: calc(11px * var(--text-scale));
        color: var(--text-dim);
    }
    .proc-status { font-weight: 700; }
    .proc-status.status-active { color: var(--color-success); }
    .proc-status.status-draft { color: var(--accent-bright); }
    .proc-status.status-completed { color: var(--color-success); }
    .proc-status.status-cancelled { color: var(--color-danger); }
</style>
