import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fade: identity, scale: identity };
});

const m = vi.hoisted(() => ({
  showPermissionGate: true,
  notificationPermissionDecision: null as boolean | null,
  microphonePermissionDecision: null as boolean | null,
  setNotificationPermissionDecision: vi.fn(),
  setMicrophonePermissionDecision: vi.fn(),
  closePermissionGateIfDone: vi.fn(),
  openTab: vi.fn(),
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: {
    get showPermissionGate() { return m.showPermissionGate; },
    get notificationPermissionDecision() { return m.notificationPermissionDecision; },
    get microphonePermissionDecision() { return m.microphonePermissionDecision; },
    setNotificationPermissionDecision: m.setNotificationPermissionDecision,
    setMicrophonePermissionDecision: m.setMicrophonePermissionDecision,
    closePermissionGateIfDone: m.closePermissionGateIfDone,
  },
}));

vi.mock("$lib/stores/tabs.svelte", () => ({
  tabsState: { openTab: m.openTab },
}));

import PermissionGateModal from "../PermissionGateModal.svelte";

describe("PermissionGateModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.showPermissionGate = true;
    m.notificationPermissionDecision = null;
    m.microphonePermissionDecision = null;
    // jsdom lacks Notification / mediaDevices
    (window as any).Notification = { permission: "default", requestPermission: vi.fn().mockResolvedValue("granted") };
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: vi.fn() }, configurable: true });
  });

  afterEach(() => cleanup());

  it("renders nothing when showPermissionGate is false", async () => {
    m.showPermissionGate = false;
    render(PermissionGateModal);
    await tick();
    expect(document.querySelector(".gate-backdrop")).toBeNull();
  });

  it("renders permission rows when shown", async () => {
    render(PermissionGateModal);
    await tick();
    expect(screen.getByText("Izin Diperlukan")).toBeTruthy();
  });

  it("calls setMicrophonePermissionDecision on allow microphone", async () => {
    render(PermissionGateModal);
    await tick();
    const allowButtons = screen.getAllByText("Izinkan");
    await fireEvent.click(allowButtons[0]);
    expect(m.setMicrophonePermissionDecision).toHaveBeenCalled();
  });

  it("calls setMicrophonePermissionDecision on deny microphone", async () => {
    render(PermissionGateModal);
    await tick();
    const denyButtons = screen.getAllByText("Tolak");
    await fireEvent.click(denyButtons[0]);
    expect(m.setMicrophonePermissionDecision).toHaveBeenCalledWith(false);
  });

  it("calls openPreferences when preferences link clicked", async () => {
    render(PermissionGateModal);
    await tick();
    await fireEvent.click(screen.getByText("Preferensi"));
    expect(m.openTab).toHaveBeenCalled();
  });
});
