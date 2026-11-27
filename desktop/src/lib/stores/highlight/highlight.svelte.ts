export interface Highlight {
    id: string;
    projectId: string;
    fileName: string;
    paraId: string;
    startOffset: number;
    endOffset: number;
    text: string;
    color: string;
    comment?: string;
    audioUrl?: string;
    audioDuration?: number;
    audioTranscript?: string;
    createdAt: string;
}

class HighlightState {
    highlights = $state<Highlight[]>([]);

    constructor() {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('document_highlights');
            if (stored) {
                try {
                    this.highlights = JSON.parse(stored);
                } catch (e) {
                    console.error('Failed to parse highlights', e);
                }
            }
        }
    }

    private save() {
        if (typeof window !== 'undefined') {
            localStorage.setItem('document_highlights', JSON.stringify(this.highlights));
        }
    }

    addHighlight(h: Omit<Highlight, 'id' | 'createdAt'>) {
        const newHighlight: Highlight = {
            ...h,
            id: `hl-${Math.random().toString(36).substr(2, 9)}`,
            createdAt: new Date().toISOString()
        };
        this.highlights.push(newHighlight);
        this.save();
        return newHighlight;
    }

    updateComment(id: string, comment: string) {
        const index = this.highlights.findIndex(h => h.id === id);
        if (index !== -1) {
            this.highlights[index].comment = comment;
            this.save();
        }
    }

    removeHighlight(id: string) {
        this.highlights = this.highlights.filter(h => h.id !== id);
        this.save();
    }

    getHighlights(projectId: string, fileName: string) {
        return this.highlights.filter(h => h.projectId === projectId && h.fileName === fileName);
    }
}

export const highlightState = new HighlightState();
