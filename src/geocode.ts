/**
 * Nominatim geocoding. Only called on explicit user action; results are Florida-only,
 * requests are serialised at >= 1 request/second (Nominatim usage policy), and results
 * are cached in memory only (no web storage, no cookies).
 */

export const NOMINATIM_SEARCH = "https://nominatim.openstreetmap.org/search";
export const MIN_INTERVAL_MS = 1000;

/** Generous Florida bounding box: minLng, maxLat, maxLng, minLat. */
const FLORIDA_VIEWBOX = [-87.7, 31.1, -79.8, 24.3] as const;

export interface GeocodeResult {
  lat: number;
  lng: number;
  label: string;
}

export type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export interface Clock {
  now: () => number;
  sleep: (ms: number) => Promise<void>;
}

export class GeocodeError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "GeocodeError";
  }
}

const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

const cache = new Map<string, Promise<GeocodeResult[]>>();
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt: number | null = null;

export function buildNominatimUrl(query: string): string {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    countrycodes: "us",
    viewbox: FLORIDA_VIEWBOX.join(","),
    bounded: "1",
    limit: "5",
    addressdetails: "1",
  });
  return `${NOMINATIM_SEARCH}?${params}`;
}

interface NominatimPlace {
  lat?: unknown;
  lon?: unknown;
  display_name?: unknown;
  address?: { state?: unknown; country_code?: unknown };
}

function floridaResults(body: unknown): GeocodeResult[] {
  if (!Array.isArray(body)) throw new GeocodeError("Unexpected geocoder response");
  const out: GeocodeResult[] = [];
  for (const place of body as NominatimPlace[]) {
    if (place?.address?.state !== "Florida" || place.address.country_code !== "us") continue;
    const lat = Number(place.lat);
    const lng = Number(place.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    out.push({ lat, lng, label: typeof place.display_name === "string" ? place.display_name : `${lat}, ${lng}` });
  }
  return out;
}

async function request(query: string, fetchFn: FetchFn, clock: Clock): Promise<GeocodeResult[]> {
  if (lastRequestAt !== null) {
    const wait = lastRequestAt + MIN_INTERVAL_MS - clock.now();
    if (wait > 0) await clock.sleep(wait);
  }
  lastRequestAt = clock.now();

  let res: Response;
  try {
    res = await fetchFn(buildNominatimUrl(query), { headers: { Accept: "application/json" } });
  } catch (err) {
    throw new GeocodeError("Geocoder unreachable", { cause: err });
  }
  if (!res.ok) throw new GeocodeError(`Geocoder returned HTTP ${res.status}`);

  let body: unknown;
  try {
    body = await res.json();
  } catch (err) {
    throw new GeocodeError("Geocoder returned invalid JSON", { cause: err });
  }
  const results = floridaResults(body);
  if (!results.length) throw new GeocodeError(`No Florida results for "${query}"`);
  return results;
}

/** Geocode a free-text query to Florida results. Serial, rate-limited, cached per query. */
export function geocode(query: string, fetchFn: FetchFn = fetch, clock: Clock = realClock): Promise<GeocodeResult[]> {
  const q = query.trim().replace(/\s+/g, " ");
  if (!q) return Promise.reject(new GeocodeError("Empty query"));

  const key = q.toLowerCase();
  const cached = cache.get(key);
  if (cached) return cached;

  const task = queue.then(() => request(q, fetchFn, clock));
  queue = task.catch(() => undefined);
  cache.set(key, task);
  task.catch(() => cache.delete(key));
  return task;
}
