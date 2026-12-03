export interface FloridaGeometry {
  type: "MultiPolygon";
  coordinates: number[][][][];
}

/** Points this close to an outline vertex count as Florida (beaches, piers, simplified coast). */
const COAST_TOLERANCE_M = 3000;
const EARTH_R = 6371008.8;
const RAD = Math.PI / 180;

function ringContains(ring: number[][], lat: number, lng: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function nearVertex(geometry: FloridaGeometry, lat: number, lng: number, meters: number): boolean {
  const dLatMax = meters / EARTH_R / RAD;
  const cosLat = Math.cos(lat * RAD);
  for (const polygon of geometry.coordinates) {
    for (const ring of polygon) {
      for (const pt of ring) {
        const [vLng, vLat] = pt as [number, number];
        if (Math.abs(vLat - lat) > dLatMax) continue;
        // Equirectangular is accurate to well under 1 m at a 3 km scale.
        const dx = (vLng - lng) * RAD * cosLat * EARTH_R;
        const dy = (vLat - lat) * RAD * EARTH_R;
        if (dx * dx + dy * dy <= meters * meters) return true;
      }
    }
  }
  return false;
}

/** True if (lat, lng) is inside the Florida outline or within 3 km of one of its vertices. */
export function isInFlorida(lat: number, lng: number, geometry: FloridaGeometry): boolean {
  for (const polygon of geometry.coordinates) {
    const [outer, ...holes] = polygon;
    if (outer && ringContains(outer, lat, lng) && !holes.some((h) => ringContains(h, lat, lng))) return true;
  }
  return nearVertex(geometry, lat, lng, COAST_TOLERANCE_M);
}
