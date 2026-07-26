import { writable } from "svelte/store";

class TipsStore {
    htmlContent = writable("");
    isLoading = writable(true);

    async loadTips() {
        this.isLoading.set(true);
        try {
            const res = await fetch("/assets/tips/ticket.md");
            if (res.ok) {
                const markdown = await res.text();
                this.htmlContent.set(this.parseMarkdown(markdown));
            } else {
                this.htmlContent.set("<p>Gagal memuat tips tiket.</p>");
            }
        } catch (e) {
            this.htmlContent.set("<p>Gagal memuat tips tiket.</p>");
        } finally {
            this.isLoading.set(false);
        }
    }

    private parseMarkdown(md: string): string {
        const lines = md.split("\n");
        let htmlLines: string[] = [];
        let inList = false;

        for (let line of lines) {
            const trimmed = line.trim();
            if (trimmed === "") {
                if (inList) {
                    htmlLines.push("</ul>");
                    inList = false;
                }
                continue;
            }

            // Headers
            if (trimmed.startsWith("# ")) {
                if (inList) { htmlLines.push("</ul>"); inList = false; }
                htmlLines.push(`<h1>${trimmed.substring(2)}</h1>`);
            } else if (trimmed.startsWith("## ")) {
                if (inList) { htmlLines.push("</ul>"); inList = false; }
                htmlLines.push(`<h2>${trimmed.substring(3)}</h2>`);
            } else if (trimmed.startsWith("### ")) {
                if (inList) { htmlLines.push("</ul>"); inList = false; }
                htmlLines.push(`<h3>${trimmed.substring(4)}</h3>`);
            }
            // Horizontal rule
            else if (trimmed === "---") {
                if (inList) { htmlLines.push("</ul>"); inList = false; }
                htmlLines.push(`<hr />`);
            }
            // List item
            else if (trimmed.startsWith("- ")) {
                if (!inList) {
                    htmlLines.push(`<ul>`);
                    inList = true;
                }
                htmlLines.push(`<li>${this.parseInline(trimmed.substring(2))}</li>`);
            }
            // Paragraph
            else {
                if (inList) { htmlLines.push("</ul>"); inList = false; }
                htmlLines.push(`<p>${this.parseInline(trimmed)}</p>`);
            }
        }

        if (inList) {
            htmlLines.push("</ul>");
        }

        return htmlLines.join("\n");
    }

    private parseInline(text: string): string {
        // Bold
        text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Italic
        text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // Code
        text = text.replace(/`(.*?)`/g, '<code>$1</code>');
        return text;
    }
}

export const tipsStore = new TipsStore();
