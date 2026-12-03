import type { Landmark, MatchResult } from "./match";

export function $(selector: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`Missing element ${selector}`);
  return el;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** ARIA tabs with roving tabindex; arrows/Home/End move focus, Enter/Space (click) activates. */
export function setupTabs(tablist: HTMLElement, onActivate: (panelId: string) => void): void {
  const tabs = [...tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const activate = (tab: HTMLButtonElement) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute("aria-controls") ?? "");
      if (panel) panel.hidden = !on;
    }
    onActivate(tab.getAttribute("aria-controls") ?? "");
  };
  tablist.addEventListener("click", (e) => {
    const tab = (e.target as HTMLElement).closest<HTMLButtonElement>('[role="tab"]');
    if (tab) activate(tab);
  });
  tablist.addEventListener("keydown", (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const next =
      e.key === "ArrowRight" ? (i + 1) % tabs.length
      : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length
      : e.key === "Home" ? 0
      : e.key === "End" ? tabs.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    tabs[next]?.focus();
  });
}

export function formatDistance(m: number): string {
  const km = m / 1000;
  const mi = m / 1609.344;
  const f = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toString());
  return `${f(km)} km (${f(mi)} mi)`;
}

export function showError(box: HTMLElement, message: string | null): void {
  box.textContent = message ?? "";
  box.hidden = message === null;
}

export const RESULT_PLACEHOLDER = "Type a Florida address, click the Florida map or pin the map centre to see its Leonida counterpart.";

export function clearResult(box: HTMLElement): void {
  box.replaceChildren(el("p", "result-empty", RESULT_PLACEHOLDER));
}

export function renderResult(box: HTMLElement, result: Exclude<MatchResult, { kind: "outside" }>, sourceLabel: string): void {
  const l = result.landmark;
  const exact = result.kind === "exact";
  const head = el("p", "result-head");
  head.append(el("span", `badge ${exact ? "badge-exact" : "badge-approx"}`, exact ? "Exact match" : "Approximate"));
  if (!exact) head.append(el("span", "result-distance", `${formatDistance(result.distanceM)} from the nearest verified landmark`));

  const game = el("p", "result-game", l.game);
  game.dataset.testid = "result-game";

  const dl = el("dl", "result-facts");
  const row = (k: string, v: string) => dl.append(el("dt", undefined, k), el("dd", undefined, v));
  row("Leonida area", l.gameArea);
  row("Real place", l.real);
  row("Address", l.address);
  row("You searched", sourceLabel);
  box.replaceChildren(el("h2", "result-title", "On the Leonida map"), head, game, dl);
}

/** Region-grouped landmark index, built once on first open; filtering toggles `hidden` only. */
export function buildLandmarkList(
  container: HTMLElement,
  filter: HTMLInputElement,
  count: HTMLElement,
  landmarks: readonly Landmark[],
  onSelect: (l: Landmark) => void,
): void {
  const groups = new Map<string, Landmark[]>();
  for (const l of landmarks) {
    if (l.level !== "building") continue;
    const list = groups.get(l.region) ?? [];
    list.push(l);
    groups.set(l.region, list);
  }
  const ordered = [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

  const items: { li: HTMLLIElement; text: string; section: HTMLElement }[] = [];
  const frag = document.createDocumentFragment();
  for (const [region, list] of ordered) {
    const section = el("section", "lm-group");
    const id = `lm-${region.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const h = el("h3", "lm-region", region);
    h.id = id;
    section.setAttribute("aria-labelledby", id);
    const ul = el("ul", "lm-items");
    list.sort((a, b) => a.game.localeCompare(b.game));
    for (const l of list) {
      const li = el("li");
      const btn = el("button", "lm-item");
      btn.type = "button";
      btn.dataset.id = l.id;
      btn.append(el("span", "lm-game", l.game), el("span", "lm-real", l.real));
      li.append(btn);
      ul.append(li);
      items.push({ li, text: `${l.game} ${l.real} ${l.address} ${l.gameArea}`.toLowerCase(), section });
    }
    section.append(h, ul);
    frag.append(section);
  }
  container.replaceChildren(frag);

  const byId = new Map(landmarks.map((l) => [l.id, l]));
  container.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".lm-item");
    const l = btn && byId.get(btn.dataset.id ?? "");
    if (!btn || !l) return;
    container.querySelector('[aria-current="true"]')?.removeAttribute("aria-current");
    btn.setAttribute("aria-current", "true");
    onSelect(l);
  });

  const apply = () => {
    const q = filter.value.trim().toLowerCase();
    let shown = 0;
    const visibleSections = new Set<HTMLElement>();
    for (const it of items) {
      const on = !q || it.text.includes(q);
      it.li.hidden = !on;
      if (on) {
        shown++;
        visibleSections.add(it.section);
      }
    }
    for (const s of container.querySelectorAll<HTMLElement>(".lm-group")) s.hidden = !visibleSections.has(s);
    count.textContent = `${shown} of ${items.length} buildings`;
  };
  filter.addEventListener("input", apply);
  apply();
}
