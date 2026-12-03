import type { Page, Route } from "@playwright/test";

export const NOMINATIM_HOST = "nominatim.openstreetmap.org";

const OCEAN_DRIVE = {
  lat: "25.7809",
  lon: "-80.1308",
  display_name: "Clevelander, 1020 Ocean Drive, Miami Beach, Miami-Dade County, Florida, 33139, United States",
  address: { house_number: "1020", road: "Ocean Drive", city: "Miami Beach", state: "Florida", country_code: "us" },
};
const RESIDENTIAL = {
  lat: "25.95",
  lon: "-80.30",
  display_name: "NW 183rd Street, Miami Gardens, Miami-Dade County, Florida, United States",
  address: { road: "NW 183rd Street", city: "Miami Gardens", state: "Florida", country_code: "us" },
};
const ATLANTA = {
  lat: "33.75",
  lon: "-84.39",
  display_name: "Peachtree Street, Atlanta, Georgia, United States",
  address: { road: "Peachtree Street", city: "Atlanta", state: "Georgia", country_code: "us" },
};

/** Mock Nominatim (tests only). Returns the list of intercepted request URLs. */
export async function mockNominatim(page: Page): Promise<string[]> {
  const hits: string[] = [];
  await page.route(`https://${NOMINATIM_HOST}/**`, async (route: Route) => {
    const url = new URL(route.request().url());
    hits.push(url.toString());
    const q = (url.searchParams.get("q") ?? "").toLowerCase();
    let body: unknown[] = [];
    if (q.includes("1020 ocean")) body = [OCEAN_DRIVE];
    else if (q.includes("183rd")) body = [RESIDENTIAL];
    else if (q.includes("peachtree")) body = [ATLANTA];
    else if (q.includes("zzzz nowhere")) body = [];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body),
    });
  });
  return hits;
}

/** Click the Florida map at a lat/lng using the exposed Leaflet map. */
export async function clickFlorida(page: Page, lat: number, lng: number): Promise<void> {
  const pt = await page.evaluate(
    ([la, ln]) => {
      const m = (window as unknown as { __lfm: { florida: import("leaflet").Map } }).__lfm.florida;
      m.setView([la, ln], 12, { animate: false });
      const p = m.latLngToContainerPoint([la, ln]);
      const r = m.getContainer().getBoundingClientRect();
      return { x: r.left + p.x, y: r.top + p.y };
    },
    [lat, lng] as const,
  );
  await page.mouse.click(pt.x, pt.y);
}
