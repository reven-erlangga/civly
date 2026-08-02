<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { projectsState } from "$lib/stores/projects.svelte";
    import { companiesState } from "$lib/stores/companies.svelte";
    import { Sparkles } from "@lucide/svelte";
    import LockOverlay from "$lib/components/atoms/LockOverlay.svelte";
    import { t } from "$lib/utils/i18n";

    type ChatRole = "user" | "assistant";
    type ChatMessage = { role: ChatRole; content: string };

    let aiInput = $state("");
    let aiMessages = $state<ChatMessage[]>([
        {
            role: "assistant",
            content:
                "Hai, aku AI Assistant Civly. Aku bisa rangkum dan cari data dari dokumen/proyek yang ada di aplikasi ini. Pilih scope dulu, lalu tanya apa pun.",
        },
    ]);

    let aiScope = $state<"global" | "project">("global");
    let wasAiOpen = $state(false);

    let isGenerating = $state(false);
    let lastError = $state("");

    let chatScrollEl = $state<HTMLDivElement | null>(null);
    let selectedModelFromList = $state("");
    let selectedModel = $state("");
    let chatModels = $state<any[]>([]);
    let isModelListLoading = $state(false);
    let isModelLoading = $state(false);
    let engine = $state<any>(null);
    let engineModelId = $state("");
    let modelProgressLabel = $state("");

    function ensureEngineLoaded() {}

    const activeProject = $derived.by(() =>
        uiState.aiFocusProjectId
            ? (projectsState.projects.find(
                  (p) => p.id === uiState.aiFocusProjectId,
              ) ?? null)
            : null,
    );

    $effect(() => {
        if (uiState.showAiAssistant && !wasAiOpen) {
            aiScope = uiState.aiFocusProjectId ? "project" : "global";
        }
        wasAiOpen = uiState.showAiAssistant;
    });

    $effect(() => {
        if (uiState.showAiAssistant && uiState.aiSearchQuery) {
            const query = uiState.aiSearchQuery;
            uiState.aiSearchQuery = null;
            aiInput = query;
            sendAiMessage();
        }
    });

    $effect(() => {
        if (!chatScrollEl) return;
        chatScrollEl.scrollTop = chatScrollEl.scrollHeight;
    });

    // ponytail: Backend API URL - configure via settings or env when backend is ready
    const BACKEND_API_URL = "/api/chat";

    async function callBackendApi(
        messages: Array<{ role: string; content: string }>,
    ) {
        const response = await fetch(BACKEND_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages }),
        });
        if (!response.ok)
            throw new Error(
                `Backend error: ${response.status} ${response.statusText}`,
            );
        return response;
    }

    function buildProjectText(project: any) {
        const parts: string[] = [];
        parts.push(`Project ID: ${project.id}`);
        parts.push(`Nama: ${project.name}`);
        parts.push(
            `Penyedia: ${companiesState.getCompanyName(project.companyId, project.company)}`,
        );
        parts.push(`Deskripsi: ${project.description}`);
        parts.push(`Status: ${project.status}`);
        parts.push(`Prioritas: ${project.priority}`);
        parts.push(`Due date: ${project.dueDate}`);
        parts.push(`Budget: ${project.budget}`);
        if (project.assets?.length) {
            parts.push(`Assets: ${project.assets.join(", ")}`);
        }
        if (project.tasks?.length) {
            parts.push("Tasks:");
            for (const t of project.tasks) {
                parts.push(`- [${t.completed ? "x" : " "}] ${t.name}`);
            }
        }
        if (project.files?.length) {
            parts.push("Files:");
            for (const f of project.files) {
                parts.push(`- ${f.name} (${f.type}) diunggah ${f.uploadedAt}`);
                if (f.ocrText) {
                    parts.push(`  OCR: ${String(f.ocrText).slice(0, 1200)}`);
                }
            }
        }
        if (project.activities?.length) {
            parts.push("Aktivitas (terbaru dulu):");
            for (const a of project.activities.slice(0, 15)) {
                parts.push(`- ${a.date} | ${a.title}: ${a.description}`);
            }
        }
        return parts.join("\n");
    }

    function buildContext(query: string) {
        const maxChars = 12000;
        const tokens = query
            .toLowerCase()
            .split(/\s+/)
            .map((t) => t.trim())
            .filter((t) => t.length >= 3)
            .slice(0, 10);

        const projects =
            aiScope === "project" && uiState.aiFocusProjectId
                ? projectsState.projects.filter(
                      (p) => p.id === uiState.aiFocusProjectId,
                  )
                : projectsState.projects;

        const entries: Array<{ title: string; text: string; score: number }> =
            [];

        for (const p of projects) {
            const text = buildProjectText(p);
            const hay = text.toLowerCase();
            const score = tokens.reduce(
                (acc, t) => acc + (hay.includes(t) ? 1 : 0),
                0,
            );
            entries.push({ title: `Project: ${p.name}`, text, score });
        }

        entries.sort((a, b) => b.score - a.score);

        let result = "";
        for (const e of entries) {
            const block = `### ${e.title}\n${e.text}\n\n`;
            if (result.length + block.length > maxChars) break;
            result += block;
        }

        if (!result.trim()) {
            return "Tidak ada data proyek yang tersedia.";
        }
        return result.trim();
    }

    async function sendAiMessage() {
        const content = aiInput.trim();
        if (!content) return;
        aiInput = "";

        const wantsThisProject = /\b(project|proyek)\s+ini\b/i.test(content);
        if (wantsThisProject && uiState.aiFocusProjectId) {
            aiScope = "project";
        }
        if (aiScope === "project" && !uiState.aiFocusProjectId) {
            aiMessages = [
                ...aiMessages,
                { role: "user", content },
                {
                    role: "assistant",
                    content:
                        "Pilih proyek dulu (scope: Fokus Proyek) supaya aku bisa rangkum proyek yang tepat.",
                },
            ];
            return;
        }

        const context = buildContext(content);
        const systemPrompt = [
            "Kamu adalah AI Assistant untuk aplikasi AssetMaster.",
            "Jawab dalam Bahasa Indonesia, ringkas namun jelas.",
            "Gunakan DATA yang diberikan sebagai sumber utama.",
            "Jika informasi tidak ada di DATA, bilang tidak ditemukan di data aplikasi.",
            "Jangan mengarang nama proyek/daftar yang tidak ada di DATA.",
            "Jangan mengulang-ulang daftar yang sama.",
        ].join("\n");

        aiMessages = [
            ...aiMessages,
            { role: "user", content },
            { role: "assistant", content: "" },
        ];
        const assistantIndex = aiMessages.length - 1;

        isGenerating = true;
        lastError = "";

        try {
            const threadMessages = aiMessages
                .filter((m) => m.role === "user" || m.role === "assistant")
                .slice(0, -1)
                .map((m) => ({ role: m.role, content: m.content }));

            const messages = [
                {
                    role: "system",
                    content: `${systemPrompt}\n\nDATA:\n${context}`,
                },
                ...threadMessages,
            ];

            const response = await callBackendApi(messages);

            // Stream response if backend supports SSE, otherwise read full body
            if (
                response.body &&
                response.headers
                    .get("content-type")
                    ?.includes("text/event-stream")
            ) {
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let reply = "";
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    const chunk = decoder.decode(value);
                    for (const line of chunk.split("\n")) {
                        if (line.startsWith("data: ")) {
                            const data = line.slice(6);
                            if (data === "[DONE]") break;
                            try {
                                const parsed = JSON.parse(data);
                                reply +=
                                    parsed.choices?.[0]?.delta?.content || "";
                                aiMessages[assistantIndex].content = reply;
                            } catch {
                                /* skip malformed */
                            }
                        }
                    }
                }
            } else {
                const data = await response.json();
                aiMessages[assistantIndex].content =
                    data.choices?.[0]?.message?.content ||
                    data.content ||
                    "Tidak ada respons dari server.";
            }
        } catch (e) {
            lastError = e instanceof Error ? e.message : String(e);
            aiMessages[assistantIndex].content =
                `Gagal menghubungi backend: ${lastError}`;
        } finally {
            isGenerating = false;
        }
    }

    function clearChat() {
        aiMessages = [
            {
                role: "assistant",
                content:
                    "Hai, aku AI Assistant Civly. Aku bisa rangkum dan cari data dari dokumen/proyek yang ada di aplikasi ini. Pilih scope dulu, lalu tanya apa pun.",
            },
        ];
        lastError = "";
    }
</script>

<div class="assistant-card relative">
    {#if !uiState.isActivated}
        <LockOverlay feature="AI Chatbot" />
    {/if}
    <div class="ai-top-controls">
        <div class="ai-row">
            <span class="ai-label">{t('assistant.scope')}</span>
            <div class="ai-seg">
                <button
                    class="ai-seg-btn"
                    class:active={aiScope === "global"}
                    onclick={() => (aiScope = "global")}
                >
                    Semua Dokumen
                </button>
                <button
                    class="ai-seg-btn"
                    class:active={aiScope === "project"}
                    disabled={!uiState.aiFocusProjectId &&
                        projectsState.projects.length === 0}
                    onclick={() => (aiScope = "project")}
                >
                    Fokus Proyek
                </button>
            </div>
        </div>

        {#if aiScope === "project"}
            <div class="ai-row">
                <span class="ai-label">{t('assistant.project')}</span>
                <select class="ai-select" bind:value={uiState.aiFocusProjectId}>
                    <option
                        value={null as any}
                        disabled
                        selected={!uiState.aiFocusProjectId}
                        >Pilih proyek...</option
                    >
                    {#each projectsState.projects as p (p.id)}
                        <option value={p.id}>{p.name}</option>
                    {/each}
                </select>
            </div>
        {:else if activeProject}
            <div class="ai-hint">
                <span class="ai-hint-pill"
                    >Tersedia fokus: {activeProject.name}</span
                >
                <button class="ai-link" onclick={() => (aiScope = "project")}
                    >Gunakan</button
                >
            </div>
        {/if}

        <div class="ai-row">
            <span class="ai-label">{t('assistant.model')}</span>
            <div class="ai-model-row">
                {#if chatModels.length}
                    <select
                        class="ai-select"
                        bind:value={selectedModelFromList}
                        onchange={() => {
                            selectedModel = selectedModelFromList;
                            engine = null;
                            engineModelId = "";
                        }}
                    >
                        {#each chatModels as m (m.id)}
                            <option value={m.id}
                                >{m.id}{m.vramMB
                                    ? ` (~${Math.round(m.vramMB / 1024)}GB)`
                                    : ""}</option
                            >
                        {/each}
                    </select>
                {:else}
                    <input
                        class="ai-model-input"
                        value={isModelListLoading
                            ? "Memuat daftar model..."
                            : "Daftar model belum tersedia"}
                        readonly
                    />
                {/if}
                <button
                    class="ai-btn"
                    onclick={ensureEngineLoaded}
                    disabled={isModelLoading || isGenerating}
                >
                    {isModelLoading ? "Loading..." : "Load"}
                </button>
            </div>
        </div>

        {#if modelProgressLabel}
            <div class="ai-progress">{modelProgressLabel}</div>
        {/if}

        {#if lastError}
            <div class="ai-error">{lastError}</div>
        {/if}

        <div class="ai-actions">
            <button
                class="ai-btn ghost"
                onclick={clearChat}
                disabled={isGenerating}>Clear</button
            >
        </div>
    </div>

    <div class="ai-chat" bind:this={chatScrollEl}>
        {#each aiMessages as msg, i (i)}
            <div
                class="ai-msg"
                class:user={msg.role === "user"}
                class:assistant={msg.role === "assistant"}
            >
                <div class="ai-bubble">
                    {msg.content}
                </div>
            </div>
        {/each}
    </div>

    <div class="ai-composer">
        <textarea
            class="ai-textarea"
            rows="2"
            bind:value={aiInput}
            placeholder={t('assistant.placeholder')}
            onkeydown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendAiMessage();
                }
            }}
            disabled={isModelLoading || isGenerating}></textarea>
        <button
            class="ai-btn primary"
            onclick={sendAiMessage}
            disabled={isModelLoading || isGenerating || !aiInput.trim()}
        >
            {isGenerating ? "..." : "Kirim"}
        </button>
    </div>
</div>

<style>
    .assistant-card {
        position: relative;
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        border-radius: 20px;
        padding: 16px;
        overflow: hidden;
    }

    .ai-top-controls {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--glass-border);
        margin-bottom: 10px;
    }

    .ai-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

    .ai-label {
        font-size: 11px;
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        flex-shrink: 0;
    }

    .ai-seg {
        display: flex;
        gap: 6px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 10px;
        padding: 4px;
        flex: 1;
        justify-content: flex-end;
    }

    .ai-seg-btn {
        flex: 1;
        padding: 6px 10px;
        border-radius: 8px;
        background: transparent;
        color: var(--text-dim);
        font-size: 12px;
        font-weight: 700;
        transition: var(--transition);
    }

    .ai-seg-btn.active {
        background: var(--accent-dim);
        color: var(--accent);
    }

    .ai-seg-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }

    .ai-select {
        flex: 1;
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: 12px;
        font-weight: 650;
        outline: none;
        min-width: 0;
        max-width: 100%;
    }

    .ai-model-row {
        display: flex;
        gap: 8px;
        flex: 1;
        min-width: 0;
    }

    .ai-model-input {
        flex: 1;
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: 12px;
        font-weight: 650;
        outline: none;
    }

    .ai-progress {
        font-size: 12px;
        color: var(--text-dim);
        font-weight: 650;
    }

    .ai-error {
        font-size: 12px;
        color: #ff453a;
        font-weight: 700;
        background: rgba(255, 69, 58, 0.08);
        border: 1px solid rgba(255, 69, 58, 0.18);
        padding: 8px 10px;
        border-radius: 10px;
    }

    .ai-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
    }

    .ai-btn {
        padding: 8px 12px;
        border-radius: 10px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: 12px;
        font-weight: 700;
        transition: var(--transition);
        white-space: nowrap;
    }

    .ai-btn:hover {
        transform: translateY(-1px);
    }
    .ai-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
    }
    .ai-btn.primary {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
    }
    .ai-btn.ghost {
        background: transparent;
    }

    .ai-hint {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 12px;
    }

    .ai-hint-pill {
        font-size: 12px;
        font-weight: 700;
        color: var(--text-main);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .ai-link {
        font-size: 12px;
        font-weight: 800;
        color: var(--accent);
        background: transparent;
        border: none;
        cursor: pointer;
    }

    .ai-chat {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;
        overflow-y: auto;
        padding: 6px 0;
        scrollbar-width: none;
    }
    .ai-chat::-webkit-scrollbar {
        display: none;
    }

    .ai-msg {
        display: flex;
        width: 100%;
    }
    .ai-msg.user {
        justify-content: flex-end;
    }
    .ai-msg.assistant {
        justify-content: flex-start;
    }

    .ai-bubble {
        max-width: 85%;
        padding: 10px 12px;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: 12.5px;
        line-height: 1.5;
        white-space: pre-wrap;
    }

    .ai-msg.user .ai-bubble {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
    }

    .ai-composer {
        display: flex;
        align-items: flex-end;
        gap: 10px;
        padding-top: 12px;
        border-top: 1px solid var(--glass-border);
    }

    .ai-textarea {
        flex: 1;
        resize: none;
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: 12.5px;
        line-height: 1.4;
        outline: none;
        min-height: 44px;
        max-height: 140px;
        min-width: 0;
    }
</style>
