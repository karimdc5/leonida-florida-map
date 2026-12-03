import { expect, test } from "@playwright/test";

// Unmocked: no page.route. 1020 Ocean Drive is a verified building, so it must resolve locally.
test("live: 1020 Ocean Drive -> Clevelander / Ocean View Hotel, exact, no Nominatim call", async ({ page }) => {
  const nominatim: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).host === "nominatim.openstreetmap.org") nominatim.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("tab", { name: "Find a place" }).click();
  await page.getByLabel("Florida address").fill("1020 Ocean Drive, Miami Beach, FL");
  await page.getByRole("button", { name: "Search" }).click();
  const result = page.getByTestId("result");
  await expect(result).toContainText("Exact match");
  await expect(page.getByTestId("result-game")).toContainText("Ocean View Hotel");
  await expect(result).toContainText("Clevelander");
  expect(nominatim).toHaveLength(0);
});
