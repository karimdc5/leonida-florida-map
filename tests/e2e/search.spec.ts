/*
 * UI contract these specs rely on:
 *   - Tabs: role=tab named 'Find a place', 'Overlay', 'Landmarks', 'Leonida only'
 *     (ARIA tabs pattern: arrow keys move focus, Enter/Space activates -> aria-selected=true)
 *   - Search input: label 'Florida address', data-testid=search-input
 *   - Button: role=button name 'Search'
 *   - Errors: role=alert
 *   - Result panel: data-testid=result containing 'Exact match' or 'Approximate' (+ a distance
 *     in km/mi when approximate); data-testid=result-game holds the Leonida name
 *   - Leonida pin: `.pin-leonida` inside #leonida-map
 *   - Florida Leaflet map exposed read-only as window.__lfm.florida
 *   - Overlay: input[type=range] aria-label 'Florida overlay opacity'; overlay element
 *     data-testid=florida-overlay whose style opacity tracks the slider (0-100 -> 0-1)
 *   - Privacy: <details data-testid=privacy-panel>
 */
import { expect, test } from "@playwright/test";
import { clickFlorida, mockNominatim, NOMINATIM_HOST } from "./fixtures";

test.describe("Find a place (mocked Nominatim)", () => {
  let hits: string[];

  test.beforeEach(async ({ page }) => {
    hits = await mockNominatim(page);
    await page.goto("/");
    await page.getByRole("tab", { name: "Find a place" }).click();
  });

  test("empty submit shows an error and sends no request", async ({ page }) => {
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByTestId("result")).not.toContainText(/Exact match|Approximate/);
    await expect(page.locator("#leonida-map .pin-leonida")).toHaveCount(0);
    expect(hits).toHaveLength(0);
  });

  test("no result shows an error and no pin", async ({ page }) => {
    await page.getByLabel("Florida address").fill("zzzz nowhere");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.locator("#leonida-map .pin-leonida")).toHaveCount(0);
  });

  test("non-Florida result shows an error and no pin", async ({ page }) => {
    await page.getByTestId("search-input").fill("100 Peachtree Street, Atlanta");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.locator("#leonida-map .pin-leonida")).toHaveCount(0);
  });

  test("1020 Ocean Drive -> Exact match on Ocean View Hotel", async ({ page }) => {
    await page.getByLabel("Florida address").fill("1020 Ocean Drive, Miami Beach");
    await page.getByRole("button", { name: "Search" }).click();
    const result = page.getByTestId("result");
    await expect(result).toContainText("Exact match");
    await expect(result).not.toContainText("Approximate");
    await expect(page.getByTestId("result-game")).toContainText("Ocean View Hotel");
    await expect(page.locator("#leonida-map .pin-leonida")).toBeVisible();
  });

  test("typing alone sends no request (search only on submit)", async ({ page }) => {
    await page.getByLabel("Florida address").pressSequentially("1200 NW 183rd St", { delay: 20 });
    await page.waitForTimeout(500);
    expect(hits).toHaveLength(0);
  });

  test("clicking a residential point on the Florida map -> Approximate + distance, no request", async ({ page }) => {
    await clickFlorida(page, 25.95, -80.3);
    const result = page.getByTestId("result");
    await expect(result).toContainText("Approximate");
    await expect(result).toContainText(/\d+(\.\d+)?\s*(km|mi)\b/);
    await expect(page.getByTestId("result-game")).not.toBeEmpty();
    await expect(page.locator("#leonida-map .pin-leonida")).toBeVisible();
    expect(hits).toHaveLength(0);
  });
});

test.describe("live Nominatim", () => {
  test.skip(!process.env.LIVE_NOMINATIM, "set LIVE_NOMINATIM=1 to hit the real Nominatim server");

  test("real address search returns a Florida result", async ({ page }) => {
    const reqs: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).host === NOMINATIM_HOST) reqs.push(r.url());
    });
    await page.goto("/");
    await page.getByRole("tab", { name: "Find a place" }).click();
    await page.getByLabel("Florida address").fill("1200 NW 183rd Street, Miami Gardens, FL");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByTestId("result")).toContainText(/Exact match|Approximate/, { timeout: 15_000 });
    expect(reqs).toHaveLength(1);
  });
});
