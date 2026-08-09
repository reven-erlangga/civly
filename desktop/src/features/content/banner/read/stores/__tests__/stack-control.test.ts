import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get, writable } from "svelte/store";
import type { StackControlState } from "../stack-control.stores";

import {
  clampIndex,
  getStackPosition,
  getVisibleStackItems,
  createStackControlStore,
} from "../stack-control.stores";

describe("clampIndex", () => {
  it("returns 0 when itemCount is 0", () => {
    expect(clampIndex(5, 0)).toBe(0);
  });

  it("returns 0 when itemCount is negative", () => {
    expect(clampIndex(5, -1)).toBe(0);
  });

  it("clamps to max index", () => {
    expect(clampIndex(10, 3)).toBe(2);
  });

  it("returns same index when within range", () => {
    expect(clampIndex(0, 5)).toBe(0);
    expect(clampIndex(2, 5)).toBe(2);
    expect(clampIndex(4, 5)).toBe(4);
  });
});

describe("getStackPosition", () => {
  it("returns 0 when itemCount is 0", () => {
    const state: StackControlState = { itemCount: 0, activeIndex: 0, selectedIndex: null, isHovered: false, showDetail: false };
    expect(getStackPosition(0, state)).toBe(0);
  });

  it("calculates position relative to activeIndex", () => {
    const state: StackControlState = { itemCount: 5, activeIndex: 2, selectedIndex: null, isHovered: false, showDetail: false };
    expect(getStackPosition(2, state)).toBe(0);
    expect(getStackPosition(3, state)).toBe(1);
    expect(getStackPosition(4, state)).toBe(2);
    expect(getStackPosition(0, state)).toBe(3);
    expect(getStackPosition(1, state)).toBe(4);
  });
});

describe("getVisibleStackItems", () => {
  it("returns empty when items is empty", () => {
    const state: StackControlState = { itemCount: 5, activeIndex: 0, selectedIndex: null, isHovered: false, showDetail: false };
    expect(getVisibleStackItems([], state, 3)).toEqual([]);
  });

  it("returns empty when itemCount is 0", () => {
    const items = [{ id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" }];
    const state: StackControlState = { itemCount: 0, activeIndex: 0, selectedIndex: null, isHovered: false, showDetail: false };
    expect(getVisibleStackItems(items, state, 3)).toEqual([]);
  });

  it("returns up to maxLayers items starting from activeIndex", () => {
    const items = [
      { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
      { id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
      { id: "3", title: "C", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
      { id: "4", title: "D", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
    ];
    const state: StackControlState = { itemCount: 4, activeIndex: 1, selectedIndex: null, isHovered: false, showDetail: false };
    const visible = getVisibleStackItems(items, state, 3);
    expect(visible).toHaveLength(3);
    expect(visible[0].item.id).toBe("2");
    expect(visible[1].item.id).toBe("3");
    expect(visible[2].item.id).toBe("4");
  });

  it("wraps around when activeIndex is near end", () => {
    const items = [
      { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
      { id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
      { id: "3", title: "C", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
    ];
    const state: StackControlState = { itemCount: 3, activeIndex: 2, selectedIndex: null, isHovered: false, showDetail: false };
    const visible = getVisibleStackItems(items, state, 3);
    expect(visible).toHaveLength(3);
    expect(visible[0].item.id).toBe("3");
    expect(visible[1].item.id).toBe("1");
    expect(visible[2].item.id).toBe("2");
  });
});

describe("createStackControlStore", () => {
  let store: ReturnType<typeof createStackControlStore>;

  beforeEach(() => {
    store = createStackControlStore();
  });

  describe("initial state", () => {
    it("initializes with itemCount 0", () => {
      const s = get(store.state);
      expect(s.itemCount).toBe(0);
      expect(s.activeIndex).toBe(0);
      expect(s.selectedIndex).toBeNull();
      expect(s.isHovered).toBe(false);
      expect(s.showDetail).toBe(false);
    });
  });

  describe("syncItemCount", () => {
    it("updates itemCount and clamps activeIndex", () => {
      store.syncItemCount(5);
      const s = get(store.state);
      expect(s.itemCount).toBe(5);
      expect(s.activeIndex).toBe(0);
    });

    it("resets to initialState when count is 0", () => {
      store.syncItemCount(5);
      store.syncItemCount(0);
      const s = get(store.state);
      expect(s.itemCount).toBe(0);
      expect(s.activeIndex).toBe(0);
    });

    it("resets to initialState when count is negative", () => {
      store.syncItemCount(-1);
      const s = get(store.state);
      expect(s.itemCount).toBe(0);
      expect(s.selectedIndex).toBeNull();
    });
  });

  describe("moveActive", () => {
    it("does not change when itemCount is 0", () => {
      store.moveActive(1);
      expect(get(store.state).activeIndex).toBe(0);
    });

    it("does not change when itemCount is 1", () => {
      store.syncItemCount(1);
      store.moveActive(1);
      expect(get(store.state).activeIndex).toBe(0);
    });

    it("wraps forward", () => {
      store.syncItemCount(3);
      store.moveActive(1);
      expect(get(store.state).activeIndex).toBe(1);
      store.moveActive(1);
      expect(get(store.state).activeIndex).toBe(2);
      store.moveActive(1);
      expect(get(store.state).activeIndex).toBe(0);
    });

    it("wraps backward", () => {
      store.syncItemCount(3);
      store.moveActive(-1);
      expect(get(store.state).activeIndex).toBe(2);
    });
  });

  describe("startRotation", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("advances active index on interval when not hovered", () => {
      store.syncItemCount(5);
      const stop = store.startRotation(1000);
      vi.advanceTimersByTime(1000);
      expect(get(store.state).activeIndex).toBe(1);
      vi.advanceTimersByTime(4000);
      expect(get(store.state).activeIndex).toBe(0); // wrapped around
      stop();
    });

    it("does not advance when hovered", () => {
      store.syncItemCount(5);
      store.setHovered(true);
      const stop = store.startRotation(1000);
      vi.advanceTimersByTime(3000);
      expect(get(store.state).activeIndex).toBe(0);
      stop();
    });

    it("does not advance when detail is shown", () => {
      store.syncItemCount(5);
      store.openDetail(0);
      const stop = store.startRotation(1000);
      vi.advanceTimersByTime(3000);
      expect(get(store.state).activeIndex).toBe(0);
      stop();
    });

    it("returns a cleanup function that clears the interval", () => {
      store.syncItemCount(5);
      const stop = store.startRotation(100);
      stop();
      const prev = get(store.state).activeIndex;
      vi.advanceTimersByTime(500);
      expect(get(store.state).activeIndex).toBe(prev);
    });
  });

  describe("setHovered", () => {
    it("updates isHovered", () => {
      store.setHovered(true);
      expect(get(store.state).isHovered).toBe(true);
      store.setHovered(false);
      expect(get(store.state).isHovered).toBe(false);
    });
  });

  describe("openDetail / closeDetail", () => {
    it("openDetail sets selectedIndex and showDetail", () => {
      store.syncItemCount(5);
      store.openDetail(2);
      const s = get(store.state);
      expect(s.selectedIndex).toBe(2);
      expect(s.showDetail).toBe(true);
    });

    it("closeDetail resets selectedIndex and showDetail", () => {
      store.syncItemCount(5);
      store.openDetail(2);
      store.closeDetail();
      const s = get(store.state);
      expect(s.selectedIndex).toBeNull();
      expect(s.showDetail).toBe(false);
    });
  });

  describe("handleWheel", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("does nothing when itemCount <= 1", () => {
      const event = new WheelEvent("wheel", { deltaY: 100 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      expect(get(store.state).activeIndex).toBe(0);
    });

    it("moves active forward on positive deltaY", () => {
      store.syncItemCount(5);
      const event = new WheelEvent("wheel", { deltaY: 100 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      expect(get(store.state).activeIndex).toBe(1);
    });

    it("moves active backward on negative deltaY", () => {
      store.syncItemCount(5);
      const event = new WheelEvent("wheel", { deltaY: -100 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      expect(get(store.state).activeIndex).toBe(4);
    });

    it("uses deltaX when deltaY is smaller", () => {
      store.syncItemCount(5);
      const event = new WheelEvent("wheel", { deltaX: 100, deltaY: 10 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      expect(get(store.state).activeIndex).toBe(1);
    });

    it("does nothing when delta is 0", () => {
      store.syncItemCount(5);
      const event = new WheelEvent("wheel", { deltaY: 0 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      expect(get(store.state).activeIndex).toBe(0);
    });

    it("throttles wheel events", () => {
      store.syncItemCount(5);
      const event = new WheelEvent("wheel", { deltaY: 100 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      store.handleWheel(event); // Should be throttled
      expect(get(store.state).activeIndex).toBe(1);
    });

    it("calls preventDefault", () => {
      store.syncItemCount(5);
      const event = new WheelEvent("wheel", { deltaY: 100 });
      event.preventDefault = vi.fn();
      store.handleWheel(event);
      expect(event.preventDefault).toHaveBeenCalled();
    });
  });
});
