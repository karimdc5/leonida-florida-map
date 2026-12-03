import L from "leaflet";
import floridaFeature from "../public/data/florida.json";
import type { FloridaGeometry } from "./florida";
import { MAX_ZOOM, WORLD_HALF, metersPerPixel, tileUrl } from "./grid";
import type { Landmark, LatLng } from "./match";
import { applyAffine, fitAffine } from "./overlay";

export const FLORIDA = floridaFeature.geometry as FloridaGeometry;

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

/** Game metres in CRS.Simple: lat = game Y (north), lng = game X; zoom 0 = Yanis z0 (4x4 tiles). */
const MPPX = metersPerPixel(0);
export const LEONIDA_CRS: L.CRS = L.extend({}, L.CRS.Simple, {
  transformation: new L.Transformation(1 / MPPX, WORLD_HALF / MPPX, -1 / MPPX, WORLD_HALF / MPPX),
});

/** Self-hosted tiles exist for the central 6x6 block at z1; skip requests outside it. */
const TILE_EXTENT = WORLD_HALF * 0.75;
const BLANK_TILE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

class LeonidaTiles extends L.TileLayer {
  getTileUrl(coords: L.Coords): string {
    return tileUrl(coords.z, coords.x, coords.y);
  }
}

const ATTRIBUTION_PREFIX = '<a href="https://leafletjs.com">Leaflet</a>';

export function gameLatLng(p: { x: number; y: number }): L.LatLng {
  return L.latLng(p.y, p.x);
}

export function createFloridaMap(el: HTMLElement, landmarks: readonly Landmark[]): L.Map {
  const map = L.map(el, { zoomSnap: 0.5, minZoom: 5, maxZoom: 18, preferCanvas: true });
  map.attributionControl.setPrefix(ATTRIBUTION_PREFIX);
  const outline = L.geoJSON(floridaFeature as GeoJSON.Feature, {
    interactive: false,
    style: { color: "#2a1f1a", weight: 1.5, fillColor: "#e8d5b0", fillOpacity: 0.85 },
    attribution: "Florida outline &amp; landmarks bundled with this site",
  }).addTo(map);
  const dots = L.layerGroup().addTo(map);
  for (const l of landmarks) {
    if (l.level !== "building") continue;
    L.circleMarker([l.lat, l.lng], {
      radius: 2,
      interactive: false,
      stroke: false,
      fillColor: "#0c5b63",
      fillOpacity: 0.7,
    }).addTo(dots);
  }
  map.fitBounds(outline.getBounds(), { padding: [8, 8] });
  return map;
}

export function createLeonidaMap(el: HTMLElement, landmarks: readonly Landmark[]): L.Map {
  const map = L.map(el, { crs: LEONIDA_CRS, minZoom: -1, maxZoom: MAX_ZOOM + 2, zoomSnap: 0.5 });
  map.attributionControl.setPrefix(ATTRIBUTION_PREFIX);
  new LeonidaTiles("", {
    minNativeZoom: 0,
    maxNativeZoom: MAX_ZOOM,
    minZoom: -1,
    maxZoom: MAX_ZOOM + 2,
    noWrap: true,
    bounds: L.latLngBounds([-TILE_EXTENT, -TILE_EXTENT], [TILE_EXTENT, TILE_EXTENT]),
    errorTileUrl: BLANK_TILE,
    attribution: 'Tiles: Yanis V18 by <a href="https://map.gtadb.org">gtadb.org</a> contributors, CC BY 4.0',
  }).addTo(map);
  const pts = landmarks.map((l) => gameLatLng(l));
  map.fitBounds(L.latLngBounds(pts), { padding: [8, 8] });
  return map;
}

/** Florida outline affine-fitted onto the Leonida map from Vice City / Vice Beach building pairs. */
export function createFloridaOverlay(map: L.Map, landmarks: readonly Landmark[]): { layer: L.Layer; pane: HTMLElement } {
  const pane = map.createPane("floridaOverlay");
  pane.dataset.testid = "florida-overlay";
  pane.style.zIndex = "450";
  pane.style.pointerEvents = "none";

  const miami = landmarks.filter((l) => l.level === "building" && (l.region === "Vice City" || l.region === "Vice Beach"));
  const t = fitAffine(miami.length >= 3 ? miami : landmarks);
  const polygons = FLORIDA.coordinates.map((poly) =>
    poly.map((ring) =>
      ring.map(([lng, lat]) => {
        const g = applyAffine(t, lat ?? 0, lng ?? 0);
        return gameLatLng(g);
      }),
    ),
  );
  const layer = L.polygon(polygons, {
    pane: "floridaOverlay",
    interactive: false,
    color: "#c2278a",
    weight: 2,
    fillColor: "#f4e8d0",
    fillOpacity: 0.45,
  });
  return { layer, pane };
}

export type PinKind = "exact" | "approx";

function pinIcon(map: "leonida" | "florida", kind: PinKind): L.DivIcon {
  const exact = kind === "exact";
  return L.divIcon({
    className: `pin pin-${map} pin-${kind}`,
    html: '<span class="pin-shape" aria-hidden="true"></span>',
    iconSize: exact ? [26, 26] : [22, 22],
    iconAnchor: exact ? [13, 26] : [11, 11],
    tooltipAnchor: exact ? [0, -26] : [0, -11],
  });
}

export function pin(map: "leonida" | "florida", kind: PinKind, at: L.LatLngExpression, label: string): L.Marker {
  return L.marker(at, { icon: pinIcon(map, kind), keyboard: false, title: label, alt: label }).bindTooltip(label, {
    permanent: true,
    direction: "top",
    className: "map-label",
  });
}

export function routeLine(a: LatLng, b: LatLng): L.Polyline {
  return L.polyline(
    [
      [a.lat, a.lng],
      [b.lat, b.lng],
    ],
    { color: "#c2278a", weight: 2.5, dashArray: "6 6", interactive: false },
  );
}

export function goTo(map: L.Map, at: L.LatLngExpression, zoom: number): void {
  if (REDUCED_MOTION.matches) map.setView(at, zoom, { animate: false });
  else map.flyTo(at, zoom, { duration: 0.8 });
}
