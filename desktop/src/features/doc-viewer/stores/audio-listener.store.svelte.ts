import type { BaseResponse } from "../../../shared/type/response.type";

export interface AudioRecordRequest {
    language?: string;
    maxDuration?: number;
}

export interface AudioRecordData {
    audioUrl: string | null;
    duration: number;
    transcript: string;
}

export interface CommentPlaybackData {
    playingId: string | null;
    currentTime: number;
    duration: number;
    paused: boolean;
}

export class AudioListenerStore {
    // ---- Config / Request State ---- //
    request = $state<AudioRecordRequest>({
        language: "id-ID"
    });

    // ---- Audio Draft Response (Standard BaseResponse) ---- //
    response = $state<BaseResponse<AudioRecordData>>({
        data: {
            audioUrl: null,
            duration: 0,
            transcript: ""
        },
        meta: {
            loading: false,
            status: "idle",
            message: ""
        },
        errors: []
    });

    // ---- Recording Runtime State ---- //
    recording = $state({
        isRecording: false,
        recordDuration: 0,
        isTranscribing: false
    });

    // ---- Comment Sidebar Playback State ---- //
    playback = $state<CommentPlaybackData>({
        playingId: null,
        currentTime: 0,
        duration: 0,
        paused: true
    });

    // ---- Draft Playback State ---- //
    draftPlayback = $state({
        isPlaying: false,
        currentTime: 0,
        duration: 0
    });

    // Private Audio Objects
    private playingAudioElement: HTMLAudioElement | null = null;
    private playbackInterval: any = null;
    private mediaRecorder: MediaRecorder | null = null;
    private audioChunks: Blob[] = [];
    private recordTimer: any = null;
    private draftAudioElement: HTMLAudioElement | null = null;
    private playbackDraftInterval: any = null;
    private speechRecognition: any = null;

    // Backward-compatibility getters for clean template access
    get playingAudioId() { return this.playback.playingId; }
    get playingAudioCurrentTime() { return this.playback.currentTime; }
    get playingAudioDuration() { return this.playback.duration; }
    get playingAudioPaused() { return this.playback.paused; }

    get isRecording() { return this.recording.isRecording; }
    get recordDuration() { return this.recording.recordDuration; }
    get recordedAudioUrl() { return this.response.data?.audioUrl || null; }
    get recordedAudioDuration() { return this.response.data?.duration || 0; }
    get draftTranscript() { return this.response.data?.transcript || ""; }
    get isPlayingDraft() { return this.draftPlayback.isPlaying; }

    // ---- Methods ---- //
    playMockChime(onEnded?: () => void) {
        if (typeof window === "undefined") { onEnded?.(); return; }
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (!AC) { onEnded?.(); return; }
        const ctx = new AC();
        const playNote = (freq: number, start: number, dur: number) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.2, start + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + dur);
        };
        const now = ctx.currentTime;
        playNote(659.25, now, 0.4);
        playNote(880.0, now + 0.15, 0.6);
        setTimeout(() => { ctx.close(); onEnded?.(); }, 800);
    }

    togglePlayComment = (hl: any) => {
        if (this.playback.playingId === hl.id) {
            if (this.playingAudioElement) {
                if (this.playback.paused) {
                    this.playingAudioElement.play().catch(console.error);
                    this.playback.paused = false;
                } else {
                    this.playingAudioElement.pause();
                    this.playback.paused = true;
                }
            } else {
                this.playback.playingId = null;
                this.playback.paused = true;
                clearInterval(this.playbackInterval);
            }
            return;
        }
        if (this.playingAudioElement) this.playingAudioElement.pause();
        this.playingAudioElement = null;
        clearInterval(this.playbackInterval);
        this.playback.playingId = hl.id;
        this.playback.currentTime = 0;
        this.playback.paused = false;

        if (hl.audioUrl === "mock-audio://chime") {
            this.playback.duration = hl.audioDuration || 2;
            this.playMockChime();
            const start = Date.now();
            this.playbackInterval = setInterval(() => {
                const e = (Date.now() - start) / 1000;
                this.playback.currentTime = e;
                if (e >= this.playback.duration) {
                    this.playback.playingId = null;
                    this.playback.paused = true;
                    clearInterval(this.playbackInterval);
                }
            }, 30);
            return;
        }

        const audio = new Audio(hl.audioUrl);
        this.playingAudioElement = audio;
        this.playback.paused = false;
        audio.addEventListener("loadedmetadata", () => { this.playback.duration = audio.duration; });
        audio.addEventListener("timeupdate", () => { this.playback.currentTime = audio.currentTime; });
        audio.addEventListener("ended", () => {
            this.playback.playingId = null;
            this.playback.paused = true;
            this.playingAudioElement = null;
        });
        audio.play().catch(() => {
            this.playback.playingId = null;
            this.playback.paused = true;
            this.playingAudioElement = null;
        });
    };

    handleWaveformClick = (e: MouseEvent, hl: any) => {
        e.stopPropagation();
        if (this.playback.playingId !== hl.id || !this.playingAudioElement || this.playback.duration <= 0) return;
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const pct = (e.clientX - rect.left) / rect.width;
        this.playingAudioElement.currentTime = pct * this.playback.duration;
        this.playback.currentTime = this.playingAudioElement.currentTime;
    };

    private startSpeechRecognition() {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SR) return;
        try {
            this.speechRecognition = new SR();
            this.speechRecognition.continuous = true;
            this.speechRecognition.interimResults = true;
            this.speechRecognition.lang = this.request.language || "id-ID";
            let finalText = "";
            this.speechRecognition.onresult = (e: any) => {
                let interim = "";
                for (let i = e.resultIndex; i < e.results.length; i++) {
                    if (e.results[i].isFinal) finalText += e.results[i][0].transcript + " ";
                    else interim += e.results[i][0].transcript;
                }
                if (this.response.data) {
                    this.response.data.transcript = (finalText + interim).trim();
                }
                this.recording.isTranscribing = (this.response.data?.transcript || "").length > 0;
            };
            this.speechRecognition.onend = () => {
                if (this.recording.isRecording && this.speechRecognition) {
                    try { this.speechRecognition.start(); } catch {}
                }
            };
            this.speechRecognition.start();
        } catch {}
    }

    private stopSpeechRecognition() {
        if (this.speechRecognition) {
            try { this.speechRecognition.stop(); } catch {}
            this.speechRecognition = null;
        }
    }

    startRecording = async (req?: AudioRecordRequest) => {
        if (req) this.request = { ...this.request, ...req };
        this.response = {
            data: { audioUrl: null, duration: 0, transcript: "" },
            meta: { loading: true, status: "loading", message: "Merekam suara..." },
            errors: []
        };
        this.audioChunks = [];
        this.recording.recordDuration = 0;
        this.recording.isTranscribing = false;

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) this.audioChunks.push(e.data);
            };
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.audioChunks, { type: "audio/webm" });
                const url = URL.createObjectURL(blob);
                const a = new Audio(url);
                a.addEventListener("loadedmetadata", () => {
                    const dur = isFinite(a.duration) && a.duration > 0 ? a.duration : this.recording.recordDuration;
                    if (this.response.data) this.response.data.duration = dur;
                    URL.revokeObjectURL(url);
                });
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = () => {
                    if (this.response.data) this.response.data.audioUrl = reader.result as string;
                    this.response.meta = { loading: false, status: "success", message: "Rekaman selesai." };
                };
                stream.getTracks().forEach((t) => t.stop());
            };
            this.mediaRecorder.start();
            this.recording.isRecording = true;
            this.recordTimer = setInterval(() => { this.recording.recordDuration += 1; }, 1000);
            this.startSpeechRecognition();
        } catch (err: any) {
            this.recording.isRecording = true;
            this.recordTimer = setInterval(() => { this.recording.recordDuration += 1; }, 1000);
            this.mediaRecorder = null;
            this.response.meta = { loading: false, status: "warning", message: "Menggunakan mock audio recorder." };
        }
    };

    stopRecording = () => {
        this.recording.isRecording = false;
        clearInterval(this.recordTimer);
        this.stopSpeechRecognition();
        if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
            this.mediaRecorder.stop();
        } else {
            const dur = this.recording.recordDuration > 0 ? this.recording.recordDuration : 5;
            this.response = {
                data: {
                    audioUrl: "mock-audio://chime",
                    duration: dur,
                    transcript: this.response.data?.transcript || "(Transkrip tidak tersedia)"
                },
                meta: { loading: false, status: "success", message: "Rekaman mock selesai." },
                errors: []
            };
        }
    };

    togglePlayDraft = () => {
        const url = this.response.data?.audioUrl;
        if (url === "mock-audio://chime") {
            if (this.draftPlayback.isPlaying) {
                this.draftPlayback.isPlaying = false;
                clearInterval(this.playbackDraftInterval);
                return;
            }
            this.draftPlayback.isPlaying = true;
            this.draftPlayback.duration = this.response.data?.duration || 2;
            this.draftPlayback.currentTime = 0;
            this.playMockChime();
            const start = Date.now();
            this.playbackDraftInterval = setInterval(() => {
                const e = (Date.now() - start) / 1000;
                this.draftPlayback.currentTime = e;
                if (e >= this.draftPlayback.duration) {
                    this.draftPlayback.isPlaying = false;
                    clearInterval(this.playbackDraftInterval);
                }
            }, 30);
            return;
        }
        if (!url) return;
        if (this.draftPlayback.isPlaying) {
            this.draftAudioElement?.pause();
            this.draftPlayback.isPlaying = false;
            return;
        }
        if (this.draftAudioElement) this.draftAudioElement.pause();
        this.draftAudioElement = new Audio(url);
        this.draftAudioElement.addEventListener("loadedmetadata", () => {
            this.draftPlayback.duration = this.draftAudioElement!.duration;
        });
        this.draftAudioElement.addEventListener("timeupdate", () => {
            this.draftPlayback.currentTime = this.draftAudioElement!.currentTime;
        });
        this.draftAudioElement.addEventListener("ended", () => {
            this.draftPlayback.isPlaying = false;
            this.draftAudioElement = null;
        });
        this.draftAudioElement.play().catch(() => { this.draftPlayback.isPlaying = false; });
        this.draftPlayback.isPlaying = true;
    };

    clearDraft = () => {
        if (this.draftAudioElement) this.draftAudioElement.pause();
        this.draftAudioElement = null;
        clearInterval(this.playbackDraftInterval);
        this.draftPlayback.isPlaying = false;
        this.draftPlayback.currentTime = 0;
        this.draftPlayback.duration = 0;
        this.response = {
            data: { audioUrl: null, duration: 0, transcript: "" },
            meta: { loading: false, status: "idle", message: "" },
            errors: []
        };
        this.stopSpeechRecognition();
    };
}

export const audioListenerStore = new AudioListenerStore();
