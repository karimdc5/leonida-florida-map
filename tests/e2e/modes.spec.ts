import { expect, test } from "@playwright/test";
import { mockNominatim, NOMINATIM_HOST } from "./fixtures";

const TABS = ["Find a place", "Overlay", "Landmarks", "Leonida only"] as const;

test.beforeEach(async ({ page }) => {
  await mockNominatim(page);
  await page.goto("/");
});

test("all four tabs are reachable and activatable by keyboard", async ({ page }) => {
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    const isTab = await page.evaluate(() => document.activeElement?.getAttribute("role") === "tab");
    if (isTab) break;
  }
  const first = page.getByRole("tab", { name: TABS[0] });
  await expect(first).toBeFocused();
  for (let i = 0; i < TABS.length; i++) {
    const tab = page.getByRole("tab", { name: TABS[i] });
    await expect(tab).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(tab).toHaveAttribute("aria-selected", "true");
    if (i < TABS.length - 1) await page.keyboard.press("ArrowRight");
  }
});

test("overlay slider sets the Florida overlay opacity", async ({ page }) => {
  await page.getByRole("tab", { name: "Overlay" }).click();
  const slider = page.locator('input[type="range"][aria-label="Florida overlay opacity"]');
  await expect(slider).toBeVisible();
  const overlay = page.getByTestId("florida-overlay");
  await slider.fill("30");
  await expect(overlay).toHaveCSS("opacity", "0.3");
  await slider.fill("80");
  await expect(overlay).toHaveCSS("opacity", "0.8");
});

test("landmarks list shows region groups and credit", async ({ page }) => {
  await page.getByRole("tab", { name: "Landmarks" }).click();
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("heading", { name: "Vice Beach" })).toBeVisible();
  await expect(panel.getByRole("heading").nth(2)).toBeVisible();
  await expect(panel).toContainText("Ocean View Hotel");
  await expect(panel).toContainText("Clevelander South Beach");
  await expect(page.getByText("GTA VI Landmarks Data (CC BY 4.0)")).toBeVisible();
});

test("Leonida-only: pan and zoom without any Nominatim request", async ({ page }) => {
  const reqs: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).host === NOMINATIM_HOST) reqs.push(r.url());
  });
  await page.getByRole("tab", { name: "Leonida only" }).click();
  const map = page.locator("#leonida-map");
  await expect(map).toBeVisible();
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -400);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 60, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(reqs).toHaveLength(0);
});
