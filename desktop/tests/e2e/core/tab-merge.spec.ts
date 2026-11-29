import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * The active tab must merge into the workspace panel instead of floating above a
 * rounded card: the panel squares the top corner that the tab strip touches, and
 * the right panel (notifications) starts on the same line as the workspace card.
 */

type Geometry = {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
  panelTop: number;
  panelLeftRadius: string;
  panelRightRadius: string;
  rightPanelTop: number | null;
};

async function geometry(page: import("@playwright/test").Page): Promise<Geometry> {
  return page.evaluate(() => {
    const area = document.querySelector(".tabs-scroll-area") as HTMLElement;
    const panel = Array.from(document.querySelectorAll(".floating-glass")).find((el) =>
      (el as HTMLElement).querySelector(".tab-instance"),
    ) as HTMLElement;
    const right = document.querySelector(".right-panel") as HTMLElement | null;
    const style = getComputedStyle(panel);
    return {
      scrollLeft: area.scrollLeft,
      clientWidth: area.clientWidth,
      scrollWidth: area.scrollWidth,
      panelTop: panel.getBoundingClientRect().top,
      panelLeftRadius: style.borderTopLeftRadius,
      panelRightRadius: style.borderTopRightRadius,
      rightPanelTop:
        right && getComputedStyle(right).visibility !== "hidden"
          ? right.getBoundingClientRect().top + parseFloat(getComputedStyle(right).paddingTop || "0")
          : null,
    };
  });
}

test.describe("tab strip merges with the workspace panel", () => {
  test.beforeEach(async ({ page }) => {
    await prepareApp(page);
    await waitForShell(page);
  });

  test("squares the left corner while the strip is at its start", async ({ page }) => {
    await openNav(page, "Dokumen");
    await openNav(page, "Pengadaan");
    await page.waitForTimeout(400);

    const g = await geometry(page);
    expect(g.panelLeftRadius).toBe("0px");
    expect(g.panelRightRadius).not.toBe("0px");
  });

  test("squares the right corner when the last tab touches the edge", async ({ page }) => {
    for (const label of ["Dokumen", "Perusahaan", "Pengadaan", "Statistik Sistem", "Log Aktivitas"]) {
      await openNav(page, label);
    }
    // Narrow the window so the strip must scroll horizontally.
    await page.setViewportSize({ width: 760, height: 700 });
    await page.waitForTimeout(400);

    const before = await geometry(page);
    expect(before.scrollWidth).toBeGreaterThan(before.clientWidth);

    await page.evaluate(async () => {
      const area = document.querySelector(".tabs-scroll-area") as HTMLElement;
      area.scrollLeft = area.scrollWidth;
      area.dispatchEvent(new Event("scroll"));
      await new Promise((r) => setTimeout(r, 120));
    });

    const g = await geometry(page);
    expect(g.panelRightRadius).toBe("0px");
    // The strip still starts with a tab at the left edge after scrolling, so
    // that corner stays merged too.
    expect(g.panelLeftRadius).toBe("0px");
  });

  test("aligns the notification panel with the workspace card", async ({ page }) => {
    await openNav(page, "Pengadaan");
    const bell = page
      .locator('[title*="Notifikasi"], [title*="Notification"], [aria-label*="Notifikasi"]')
      .first();
    await bell.click();
    await page.waitForTimeout(600);

    const g = await geometry(page);
    expect(g.rightPanelTop).not.toBeNull();
    expect(Math.abs((g.rightPanelTop as number) - g.panelTop)).toBeLessThanOrEqual(1);
  });
});
