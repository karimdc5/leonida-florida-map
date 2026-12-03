import "leaflet/dist/leaflet.css";
import "./styles.css";
import L from "leaflet";
import landmarksData from "../public/data/landmarks.json";
import { isInFlorida } from "./florida";
import { GeocodeError, geocode } from "./geocode";
import { createFloridaMap, createFloridaOverlay, createLeonidaMap, FLORIDA, gameLatLng, goTo, pin, routeLine } from "./maps";
import { matchPoint, type Landmark, type LatLng } from "./match";
import { PRIVACY_POINTS, PRIVACY_SUMMARY, SEARCH_NOTE } from "./privacy";
import { $, buildLandmarkList, clearResult, renderResult, setupTabs, showError } from "./ui";

declare global {
  interface Window {
    __lfm?: Readonly<{ florida: L.Map; leonida: L.Map }>;
  }
}

const LANDMARKS = landmarksData as Landmark[];
/** Downtown Miami: reference point for local name/address matching when the map centre is offshore. */
const MIAMI: LatLng = { lat: 25.7743, lng: -80.1937 };

// Privacy copy (single source in privacy.ts).
$("#privacy-summary").textContent = PRIVACY_SUMMARY;
$("#privacy-list").replaceChildren(
  ...PRIVACY_POINTS.map((t) => {
    const li = document.createElement("li");
    li.textContent = t;
    return li;
  }),
);
$("#search-note").textContent = SEARCH_NOTE;

const floridaEl = $("#florida-map");
const leonidaEl = $("#leonida-map");
const florida = createFloridaMap(floridaEl, LANDMARKS);
const leonida = createLeonidaMap(leonidaEl, LANDMARKS);
window.__lfm = Object.freeze({ florida, leonida });

const floridaPins = L.layerGroup().addTo(florida);
const leonidaPins = L.layerGroup().addTo(leonida);
const overlay = createFloridaOverlay(leonida, LANDMARKS);

const resultBox = $("#result");
const errorBox = $("#search-error");
const statusBox = $("#search-status");
clearResult(resultBox);

function clearPins(): void {
  floridaPins.clearLayers();
  leonidaPins.clearLayers();
}

function showPair(l: Landmark, exact: boolean, from: LatLng | null, flyFlorida: boolean): void {
  clearPins();
  const kind = exact ? "exact" : "approx";
  if (from && !exact) {
    routeLine(from, l).addTo(floridaPins);
    pin("florida", "approx", [from.lat, from.lng], "Your point").addTo(floridaPins);
  }
  pin("florida", "exact", [l.lat, l.lng], l.real).addTo(floridaPins);
  pin("leonida", kind, gameLatLng(l), l.game).addTo(leonidaPins);
  goTo(leonida, gameLatLng(l), 3);
  if (flyFlorida) goTo(florida, [l.lat, l.lng], 15);
}

function locate(p: LatLng, query: string | undefined, label: string, flyFlorida: boolean): void {
  const result = matchPoint(p, LANDMARKS, query);
  if (result.kind === "outside") {
    fail("That place is outside Florida. Try a Florida address or click inside the Florida outline.");
    return;
  }
  showError(errorBox, null);
  renderResult(resultBox, result, label);
  showPair(result.landmark, result.kind === "exact", result.kind === "exact" ? null : p, flyFlorida);
}

function fail(message: string): void {
  clearPins();
  clearResult(resultBox);
  showError(errorBox, message);
}

// Search: only on submit. Known landmark names/addresses resolve locally, everything else goes to Nominatim.
const form = $("#search-form") as HTMLFormElement;
const input = $("#search-input") as HTMLInputElement;
const submit = $("#search-submit") as HTMLButtonElement;
form.addEventListener("submit", (e) => {
  e.preventDefault();
  void search(input.value.trim());
});

async function search(query: string): Promise<void> {
  if (!query) {
    fail("Type a Florida address or place name first.");
    return;
  }
  const centre = florida.getCenter();
  const ref = isInFlorida(centre.lat, centre.lng, FLORIDA) ? centre : MIAMI;
  const local = matchPoint(ref, LANDMARKS, query);
  if (local.kind === "exact" && local.via !== "radius") {
    locate(local.landmark, query, `${query} (matched locally)`, true);
    return;
  }

  submit.disabled = true;
  statusBox.textContent = "Searching OpenStreetMap Nominatim…";
  try {
    const [hit] = await geocode(query);
    if (!hit) throw new GeocodeError("No results");
    locate(hit, query, hit.label, true);
  } catch (err) {
    const offline = err instanceof GeocodeError && /unreachable|HTTP/.test(err.message);
    fail(
      offline
        ? "The address service could not be reached. Check your connection or click the Florida map instead."
        : "No Florida address found for that search. Check the spelling, add a city, or click the Florida map.",
    );
  } finally {
    submit.disabled = false;
    statusBox.textContent = "";
  }
}

florida.on("click", (e: L.LeafletMouseEvent) => {
  const { lat, lng } = e.latlng;
  locate({ lat, lng }, undefined, `Map point ${lat.toFixed(4)}, ${lng.toFixed(4)}`, false);
});
$("#pin-centre").addEventListener("click", () => {
  const { lat, lng } = florida.getCenter();
  locate({ lat, lng }, undefined, `Map centre ${lat.toFixed(4)}, ${lng.toFixed(4)}`, false);
});

// Overlay opacity.
const slider = $("#overlay-opacity") as HTMLInputElement;
const sliderOut = $("#overlay-opacity-value");
const setOpacity = () => {
  const v = Number(slider.value);
  overlay.pane.style.opacity = String(v / 100);
  slider.style.setProperty("--fill", `${v}%`);
  sliderOut.textContent = `${v}%`;
};
slider.addEventListener("input", setOpacity);
setOpacity();

// Landmarks index (built on first open).
let landmarksBuilt = false;
function openLandmarks(): void {
  if (landmarksBuilt) return;
  landmarksBuilt = true;
  buildLandmarkList($("#lm-list"), $("#lm-filter") as HTMLInputElement, $("#lm-count"), LANDMARKS, (l) =>
    showPair(l, true, null, true),
  );
}

// Modes: the two Leaflet maps are moved into the active panel's plate slots.
function mount(map: L.Map, el: HTMLElement, panel: HTMLElement, name: string): void {
  const slot = panel.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (slot && el.parentElement !== slot) slot.append(el);
  if (slot) map.invalidateSize();
}

setupTabs($("#tabs"), (panelId) => {
  const panel = $(`#${panelId}`);
  mount(florida, floridaEl, panel, "florida");
  mount(leonida, leonidaEl, panel, "leonida");
  if (panelId === "panel-overlay") overlay.layer.addTo(leonida);
  else overlay.layer.remove();
  if (panelId === "panel-landmarks") openLandmarks();
});
