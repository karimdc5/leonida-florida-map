import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Mod = typeof import("../../src/geocode");

// Fresh module per test so the in-memory cache and rate-limit queue start clean.
async function load(): Promise<Mod> {
  vi.resetModules();
  return import("../../src/geocode");
}

const FL = {
  lat: "25.7809",
  lon: "-80.1308",
  display_name: "Clevelander, 1020 Ocean Drive, Miami Beach, Florida, 33139, United States",
  address: { state: "Florida", country_code: "us" },
};
const GA = {
  lat: "33.75",
  lon: "-84.39",
  display_name: "Atlanta, Georgia, United States",
  address: { state: "Georgia", country_code: "us" },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function clock() {
  let t = 10_000;
  const sleeps: number[] = [];
  return {
    now: () => t,
    sleep: async (ms: number) => {
      sleeps.push(ms);
      t += ms;
    },
    advance: (ms: number) => (t += ms),
    sleeps,
  };
}

const forbidden = new Proxy(
  {},
  {
    get(_t, prop) {
      throw new Error(`web storage touched: ${String(prop)}`);
    },
  },
);

beforeEach(() => {
  vi.stubGlobal("localStorage", forbidden);
  vi.stubGlobal("sessionStorage", forbidden);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildNominatimUrl", () => {
  it("targets Nominatim search with Florida-biased params", async () => {
    const { buildNominatimUrl } = await load();
    const u = new URL(buildNominatimUrl("1020 Ocean Drive, Miami Beach"));
    expect(u.origin + u.pathname).toBe("https://nominatim.openstreetmap.org/search");
    const q = u.searchParams;
    expect(q.get("q")).toBe("1020 Ocean Drive, Miami Beach");
    expect(q.get("format")).toBe("jsonv2");
    expect(q.get("countrycodes")).toBe("us");
    expect(q.get("bounded")).toBe("1");
    expect(q.get("limit")).toBe("5");
    expect(q.get("addressdetails")).toBe("1");
    const vb = q.get("viewbox")!.split(",").map(Number);
    expect(vb).toHaveLength(4);
    const [x1, y1, x2, y2] = vb as [number, number, number, number];
    const [minLng, maxLng, minLat, maxLat] = [Math.min(x1, x2), Math.max(x1, x2), Math.min(y1, y2), Math.max(y1, y2)];
    // Contains Pensacola, Key West, Miami; excludes Atlanta.
    for (const [lat, lng] of [[30.42, -87.22], [24.55, -81.78], [25.76, -80.19]] as const) {
      expect(lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat).toBe(true);
    }
    expect(33.75 <= maxLat).toBe(false);
  });
});

describe("geocode", () => {
  it("returns only Florida results as {lat,lng,label}", async () => {
    const { geocode } = await load();
    const c = clock();
    const fetchFn = vi.fn(async () => json([GA, FL]));
    const r = await geocode("1020 Ocean Drive", fetchFn, { now: c.now, sleep: c.sleep });
    expect(r).toEqual([{ lat: 25.7809, lng: -80.1308, label: FL.display_name }]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String((fetchFn.mock.calls[0] as unknown[])[0])).toContain("nominatim.openstreetmap.org/search");
  });

  it.each(["", "   "])("throws GeocodeError on empty query %j without fetching", async (q) => {
    const { geocode, GeocodeError } = await load();
    const fetchFn = vi.fn(async () => json([FL]));
    await expect(geocode(q, fetchFn)).rejects.toBeInstanceOf(GeocodeError);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("throws GeocodeError on HTTP error", async () => {
    const { geocode, GeocodeError } = await load();
    const c = clock();
    await expect(geocode("x st", async () => json({}, 503), c)).rejects.toBeInstanceOf(GeocodeError);
  });

  it("throws GeocodeError on network error", async () => {
    const { geocode, GeocodeError } = await load();
    const c = clock();
    const fetchFn = async () => {
      throw new TypeError("Failed to fetch");
    };
    await expect(geocode("x st", fetchFn, c)).rejects.toBeInstanceOf(GeocodeError);
  });

  it("throws GeocodeError when there are no Florida results", async () => {
    const { geocode, GeocodeError } = await load();
    const c = clock();
    await expect(geocode("zzzz nowhere", async () => json([]), c)).rejects.toBeInstanceOf(GeocodeError);
    await expect(geocode("atlanta", async () => json([GA]), c)).rejects.toBeInstanceOf(GeocodeError);
  });

  it("caches the same query in memory (one fetch)", async () => {
    const { geocode } = await load();
    const c = clock();
    const fetchFn = vi.fn(async () => json([FL]));
    const a = await geocode("1020 Ocean Drive", fetchFn, c);
    const b = await geocode("1020 Ocean Drive", fetchFn, c);
    expect(b).toEqual(a);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("enforces >= 1000 ms between requests", async () => {
    const { geocode } = await load();
    const c = clock();
    const times: number[] = [];
    const fetchFn = vi.fn(async () => {
      times.push(c.now());
      return json([FL]);
    });
    await Promise.all([
      geocode("a st", fetchFn, c),
      geocode("b st", fetchFn, c),
      geocode("c st", fetchFn, c),
    ]);
    expect(times).toHaveLength(3);
    expect(times[1]! - times[0]!).toBeGreaterThanOrEqual(1000);
    expect(times[2]! - times[1]!).toBeGreaterThanOrEqual(1000);
    expect(c.sleeps.length).toBeGreaterThan(0);
  });

  it("does not sleep when the last request was over 1 s ago", async () => {
    const { geocode } = await load();
    const c = clock();
    const fetchFn = vi.fn(async () => json([FL]));
    await geocode("a st", fetchFn, c);
    c.advance(1500);
    const before = c.sleeps.reduce((s, x) => s + x, 0);
    await geocode("b st", fetchFn, c);
    expect(c.sleeps.reduce((s, x) => s + x, 0) - before).toBe(0);
  });

  it("is serial: a second request waits until the first finishes", async () => {
    const { geocode } = await load();
    const c = clock();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let inFlight = 0;
    let maxInFlight = 0;
    const fetchFn = vi.fn(async (input: RequestInfo | URL) => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      if (String(input).includes("first")) await gate;
      inFlight--;
      return json([FL]);
    });
    const p1 = geocode("first st", fetchFn, c);
    const p2 = geocode("second st", fetchFn, c);
    await new Promise((r) => setTimeout(r, 10));
    expect(fetchFn).toHaveBeenCalledTimes(1);
    release();
    await Promise.all([p1, p2]);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(maxInFlight).toBe(1);
  });
});
