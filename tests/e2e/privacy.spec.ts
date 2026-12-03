import { expect, test, type Page } from "@playwright/test";
import { clickFlorida, mockNominatim, NOMINATIM_HOST } from "./fixtures";

const ORIGIN = "http://localhost:4173";

async function expectNoStorage(page: Page) {
  const s = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    idb: (await indexedDB.databases()).length,
    cookie: document.cookie,
  }));
  expect(s).toEqual({ local: 0, session: 0, idb: 0, cookie: "" });
}

test("no storage, same-origin only, one Nominatim call after submit", async ({ page }) => {
  await mockNominatim(page);
  const requests: { url: string; afterSubmit: boolean }[] = [];
  let submitted = false;
  page.on("request", (r) => requests.push({ url: r.url(), afterSubmit: submitted }));

  await page.goto("/");
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(csp).toContain("connect-src 'self' https://nominatim.openstreetmap.org");
  // frame-ancestors is not valid in a meta CSP and is intentionally omitted.
  expect(csp ?? "").not.toContain("frame-ancestors");

  // Every mode, plus a pin drop.
  await page.getByRole("tab", { name: "Leonida only" }).click();
  await page.getByRole("tab", { name: "Overlay" }).click();
  await page.locator('input[type="range"][aria-label="Florida overlay opacity"]').fill("40");
  await page.getByRole("tab", { name: "Landmarks" }).click();
  await page.getByRole("tab", { name: "Find a place" }).click();
  await clickFlorida(page, 25.95, -80.3);
  await expect(page.getByTestId("result")).toContainText("Approximate");
  await expectNoStorage(page);

  // One search that no local building matches, so it must go to Nominatim.
  await page.getByLabel("Florida address").fill("1200 NW 183rd Street, Miami Gardens");
  submitted = true;
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByTestId("result")).toContainText(/Exact match|Approximate/);
  await page.waitForTimeout(300);

  const network = requests.filter((r) => /^https?:/.test(r.url));
  const nominatim = network.filter((r) => new URL(r.url).host === NOMINATIM_HOST);
  const other = network.filter((r) => new URL(r.url).host !== NOMINATIM_HOST);
  expect(nominatim).toHaveLength(1);
  expect(nominatim[0]!.afterSubmit).toBe(true);
  expect(other.filter((r) => new URL(r.url).origin !== ORIGIN).map((r) => r.url)).toEqual([]);

  await expectNoStorage(page);
});

test("disclaimer, credits and privacy panel are on the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Unofficial fan project")).toBeVisible();
  await expect(page.getByText(/not affiliated with Rockstar/)).toBeVisible();
  await expect(page.getByText("GTA VI Map Tiles (CC BY 4.0)")).toBeVisible();
  const privacy = page.getByTestId("privacy-panel");
  await expect(privacy).toHaveCount(1);
  expect(await privacy.evaluate((el) => el.tagName)).toBe("DETAILS");
  await expect(privacy).toContainText(/Nominatim/);
});
