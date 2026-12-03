import floridaFeature from "../public/data/florida.json";
import { isInFlorida, type FloridaGeometry } from "./florida";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Landmark extends LatLng {
  id: string;
  game: string;
  gameArea: string;
  region: string;
  x: number;
  y: number;
  real: string;
  address: string;
  level: "building" | "area";
}

export type MatchResult =
  | { kind: "exact"; landmark: Landmark; distanceM: number; via: "address" | "name" | "radius" }
  | { kind: "approximate"; landmark: Landmark; distanceM: number }
  | { kind: "outside" };

/** A building within this radius of the point is an exact match. */
export const EXACT_RADIUS_M = 50;
/** Shorter name queries are too ambiguous to match on. */
export const MIN_NAME_QUERY_LENGTH = 6;

const FLORIDA = floridaFeature.geometry as FloridaGeometry;
const EARTH_R = 6371008.8;
const RAD = Math.PI / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const ABBREVIATIONS: Record<string, string> = {
  avenue: "ave", boulevard: "blvd", circle: "cir", court: "ct", drive: "dr", highway: "hwy",
  lane: "ln", parkway: "pkwy", place: "pl", road: "rd", street: "st", terrace: "ter", trail: "trl",
  north: "n", south: "s", east: "e", west: "w", florida: "fl",
};
const STREET_SUFFIXES = new Set(["ave", "blvd", "cir", "ct", "dr", "hwy", "ln", "pkwy", "pl", "rd", "st", "ter", "trl", "way"]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((t) => ABBREVIATIONS[t] ?? t);
}

/** "1020 Ocean Drive, Miami Beach" -> "1020 ocean dr", or null if the query has no house number + street. */
function streetPart(query: string): string | null {
  const t = tokens(query);
  const i = t.findIndex((w) => /^\d+$/.test(w));
  if (i < 0 || i + 1 >= t.length) return null;
  const rest = t.slice(i + 1);
  const suffix = rest.findIndex((w) => STREET_SUFFIXES.has(w));
  const street = suffix >= 0 ? rest.slice(0, suffix + 1) : rest.slice(0, 2);
  return [t[i], ...street].join(" ");
}

function padded(s: string): string {
  return ` ${tokens(s).join(" ")} `;
}

function nearest(p: LatLng, list: readonly Landmark[]): { landmark: Landmark; distanceM: number } | null {
  let best: { landmark: Landmark; distanceM: number } | null = null;
  for (const l of list) {
    const d = haversineMeters(p, l);
    if (!best || d < best.distanceM) best = { landmark: l, distanceM: d };
  }
  return best;
}

function queryMatches(query: string, buildings: readonly Landmark[]): { list: Landmark[]; via: "address" | "name" } | null {
  const street = streetPart(query);
  if (street) {
    const list = buildings.filter((b) => padded(b.address).includes(` ${street} `));
    if (list.length) return { list, via: "address" };
  }
  const q = tokens(query).join(" ");
  if (q.length < MIN_NAME_QUERY_LENGTH) return null;
  const pq = ` ${q} `;
  const list = buildings.filter((b) =>
    [b.real, b.game].some((name) => {
      const pn = padded(name);
      return pn.includes(pq) || (pn.trim().length >= MIN_NAME_QUERY_LENGTH && pq.includes(pn));
    }),
  );
  return list.length ? { list, via: "name" } : null;
}

/**
 * Match a Florida point to a landmark: address/name query first (exact), then the nearest
 * building within 50 m (exact), else the nearest landmark of any level (approximate).
 * Points outside Florida are "outside" regardless of the query.
 */
export function matchPoint(p: LatLng, landmarks: readonly Landmark[], query?: string): MatchResult {
  if (!isInFlorida(p.lat, p.lng, FLORIDA)) return { kind: "outside" };
  const buildings = landmarks.filter((l) => l.level === "building");

  if (query?.trim()) {
    const hit = queryMatches(query, buildings);
    const best = hit && nearest(p, hit.list);
    if (hit && best) return { kind: "exact", ...best, via: hit.via };
  }

  const building = nearest(p, buildings);
  if (building && building.distanceM <= EXACT_RADIUS_M) return { kind: "exact", ...building, via: "radius" };

  const any = nearest(p, landmarks);
  return any ? { kind: "approximate", ...any } : { kind: "outside" };
}
