# Leonida ↔ Florida Map — Plan

How to build the app in the spec, in small steps, tests first. No product code and no GitHub repo until Karim OKs this plan.

**Vite** is a simple tool that runs a local site and builds files for hosting.
**TypeScript strict** means the code is typed, so many bugs show up before the site runs.
**Leaflet** is a small open-source map library. **CRS.Simple** is Leaflet's "flat image" mode, used when the map is a game image rather than Earth.
**CI** means GitHub Actions: automatic checks on every pull request.

## Stack (leanest that still does the job)

- **Vite + TypeScript in strict mode + Leaflet, no UI framework** (no Preact, React, or Vue)
- Why: this app is four map modes, a search box, a list, and a slider. Vanilla TypeScript is enough. Leaflet is small and can show both a flat Leonida image (CRS.Simple) and a Florida geographic layer. Preact would add a runtime we do not need. (Lion Patrol uses Preact because it is a much larger PWA.)
- Tests: Vitest for logic, Playwright for real-browser clicks and the privacy test
- Lint: ESLint. Types: `tsc --noEmit`
- Hosting: static files on Netlify (free). CI on GitHub Actions
- License for our code: MIT. Bundled Yanis tiles and landmark data stay CC BY 4.0, credited in `ATTRIBUTION.md`

No paid services. No API keys.

## Files we will create (after the repo exists)

```
leonida-florida-map/
  README.md
  AGENTS.md
  CLAUDE.md
  ATTRIBUTION.md
  LICENSE                  (MIT, for our code)
  LICENSE-DATA             (CC BY 4.0 notice for bundled community data)
  package.json
  tsconfig.json            (strict: true)
  vite.config.ts
  eslint.config.js
  index.html
  netlify.toml             (headers, including Content-Security-Policy)
  .github/workflows/ci.yml
  public/
    maps/leonida/          (self-hosted Yanis V18 image or zoom tiles, plus credit)
    maps/florida/          (public-domain Florida basemap; Census TIGER / Natural Earth)
    data/landmarks.json    (our reviewed verified subset only)
  src/
    main.ts                (page setup, mode switching)
    geocode.ts             (Nominatim on submit, Florida filter)
    match.ts               (exact building match within ~50 m or by address/name, else nearest + Approximate)
    overlay.ts             (line-up math from landmark pairs, opacity)
    privacy.ts             (the on-page "what leaves the device" copy, kept in one place)
    maps.ts                (Leaflet: Leonida CRS.Simple, Florida layer, pin)
    landmarks.ts           (load and filter the subset)
  src/styles.css
  tests/unit/
    match.test.ts
    geocode.test.ts
    overlay.test.ts
    landmarks.test.ts
  tests/e2e/
    privacy.spec.ts
    search-miami.spec.ts
    modes.spec.ts
```

Keep `docs/plan.md` and `docs/spec.md` in the repo (copies of these two files) once the repo is created.

## Global rules (every task follows these)

- No official Rockstar art, logos, or official/"day" map tiles
- No trailer or in-game photos
- Do not fetch live files from gtadb.org; copy what we need
- Do not write to `localStorage`, `sessionStorage`, IndexedDB, or cookies
- Nominatim only on Search, never on keystroke; at most one request per second
- Do not publish, spend money, or merge to a live site without Karim's OK
- No placeholders, no fake keys, no TODO comments left in shipped files

## Courtesy permission draft (do not send until Karim says yes)

Open a GitHub issue on [rolux/gtadb.org](https://github.com/rolux/gtadb.org/issues) with text like this. Do not email or post it first.

> Hi GTADB and the GTA VI Mapping Community,
>
> I'm building a free, open-source, unofficial fan site with no accounts, no ads, and no saved searches. Someone can type a Florida address or drop a pin and, when that building has a community-verified GTA 6 counterpart, see it pinned on that exact in-game building.
>
> We would like to self-host (and never fetch live from gtadb.org) a copy of:
> - GTA VI Map Tiles — Yanis V18
> - A reviewed subset of GTA VI Landmarks Data (Florida-only confirmed pairs; we will drop unconfirmed, speculative, and similar tags, and we will not use the photos)
>
> We will credit: "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org" and "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org", by gtadb.org and all contributors, with a link to the CC BY 4.0 license, and we will note our changes (subset, no photos, and any resizing or relayout of the map image).
>
> We will not use official Rockstar map art, trailer or screenshot photos, or your official/"day" tiles.
>
> The app will be clearly marked unofficial and not affiliated with Rockstar Games, Take-Two, or gtadb.org.
>
> Your README and LICENSE-DATA already grant CC BY 4.0 for this kind of reuse. This is a courtesy heads-up. If you want a different credit line, or if any of this is not okay, tell us and we will follow what you allow.
>
> Thanks for the public map work.

If they object, switch to the self-drawn SVG fallback in the spec and keep the same landmark review rules.

## Tests-first plan

Write the test, watch it fail, then write the code that makes it pass. Do not change a test just to make it green.

### Task 1 — Repo skeleton and CI (after Karim OKs and the repo is created)

- Create the public repo `karimdc5/leonida-florida-map` (only after OK). Add README (what it is, how to run, env vars if any, exact test/lint commands), AGENTS.md, CLAUDE.md (same commands, plus the global rules above), MIT LICENSE, netlify.toml, and the GitHub Actions workflow.
- CI on every pull request: install, lint, typecheck, unit tests, Playwright tests.
- README and the page header must say unofficial fan project from the first commit.
- **Check:** `npm run lint`, `npm run typecheck`, and `npm test` all have scripts and CI runs them. No deploy to production.

### Task 2 — Landmark subset and match logic (exact building first)

- Build `public/data/landmarks.json` from the GTADB file using the verification rules in the spec, then a short human review of famous anchors and anything that looks geographically wrong.
- Each shipped record needs: id, Leonida name, Leonida x/y, Florida name, Florida address, Florida lat/lng, source credit, and a short region label (Vice City, Keys, Everglades, Port Gellhorn, and so on).
- Unit tests in `tests/unit/match.test.ts` and `tests/unit/landmarks.test.ts`, written first:
  - **Exact, by address/name:** the query "1020 Ocean Drive, Miami Beach" or "Clevelander" pins exactly on Ocean View Hotel / Clevelander, with no Approximate label, even if a neighboring Ocean Drive hotel is slightly closer in a sloppy parse.
  - **Exact, by tight radius:** a point about 25.781, -80.130 (within ~50 meters of that building) pins exactly on Ocean View Hotel, not a neighboring hotel and not Port Gellhorn.
  - **Exact, downtown:** a point within ~50 meters of Kaseya Center pins exactly on Sahara Arena, or the next reviewed downtown building pair if that record is held back.
  - **Approximate fallback:** a Florida point well outside the 50-meter radius of every building-level pair (for example a residential street with no verified counterpart) returns the nearest verified landmark, a distance in miles and kilometres, and `approximate: true`.
  - A point 80 meters from a verified building, with no matching street address, is Approximate (the 50-meter gate failed), not an exact pin.
  - A point outside Florida returns no pin and an error.
  - Records tagged unconfirmed, unnamed (`?`), or outside Florida are not in the shipped file. Building-level pairs (street address or named building) are flagged separately from area features so exact matching only uses the building set.
- Then implement `match.ts` (try name/address identity, then a ~50-meter haversine radius on building-level pairs, then nearest-neighbor fallback) and `landmarks.ts`. **Haversine** means the great-circle distance between two GPS points.
- **Check:** unit tests pass. The shipped JSON is ours (subset + review), with attribution.

### Task 3 — Geocoder wrapper

- Tests first in `tests/unit/geocode.test.ts`:
  - It does not call the network until `search(query)` is invoked (no per-keystroke helper).
  - The request URL includes Nominatim search, `format=jsonv2`, `countrycodes=us`, and a Florida viewbox.
  - Results outside the Florida bounding box are dropped.
  - A failed or empty response becomes a clear error, not a guessed pin.
  - In-memory cache only; the module never touches web storage.
- Implement `geocode.ts`. In tests, pass in a fake `fetch` so we do not hit Nominatim from unit tests.
- **Check:** unit tests pass. No autocomplete function exists.

### Task 4 — Leonida map and four modes (UI)

- Self-host Yanis V18. Prefer one mid-resolution composited image in Leaflet CRS.Simple for v1 (thousands of zoom tiles make a heavier git repo; we can add a short tile set later if zoom quality needs it). Record the map's bounds from the GTADB tile config so landmark x/y line up.
- If the fallback is needed instead, Claude Code draws the SVG / vector map described in the spec (accurate geography, our style, no 1:1 official-art trace) and we plug that file into the same Leaflet setup.
- Bundle a public-domain Florida basemap (Census TIGER or Natural Earth). Do not load OpenStreetMap or Google map tiles in v1; those would be extra network calls and can leak the viewport.
- Playwright tests first in `tests/e2e/modes.spec.ts` and `tests/e2e/search-miami.spec.ts`:
  - Leonida-only: pan and zoom, no Nominatim request.
  - Overlay: slider changes the Florida layer's opacity; Miami-area landmarks sit over Vice City closely enough for a visual check.
  - Landmark mode: side-by-side names for the major regions, with credit visible.
  - Address search for the Clevelander address pins exactly on Ocean View Hotel, with no Approximate label.
  - Search or drop-a-pin on a Florida address with no verified building pair shows the nearest verified landmark, the distance, and an Approximate label.
  - Drop-a-pin on a verified downtown building (for example Kaseya Center) exact-pins its Vice City counterpart, with no Nominatim request.
  - Empty search and a non-Florida address show errors and do not place a misleading pin.
- Then build `maps.ts`, `overlay.ts`, `main.ts`, and the page chrome (mode switch, search form, slider, credit, disclaimer, "What leaves your device").
- Overlay math: estimate a simple transform (shift, scale, rotate, or a thin-plate fit) from the verified pairs so the Florida layer and Leonida layer share the screen. This is visual only. Pins still come from `match.ts`.
- **Check:** Playwright tests pass in a real browser, including empty, error, and success states. Manual click-through of all four modes before calling the work done.

### Task 5 — Privacy proof

- Playwright test first in `tests/e2e/privacy.spec.ts`:
  1. Open the app.
  2. Use Leonida-only, overlay, landmark list, and drop-a-pin.
  3. Assert `localStorage` and `sessionStorage` length are 0, IndexedDB has no databases, and `document.cookie` is empty.
  4. Assert the network log has no third-party calls (no analytics, no gtadb.org, no other geocoders). Only same-origin static files.
  5. Submit one Florida address search.
  6. Assert the only new third-party request host is `nominatim.openstreetmap.org`, and that it happened once, after submit.
  7. Repeat the storage and cookie asserts; they must still be empty.
- Put the exact user-facing copy in `src/privacy.ts` so the page cannot drift from the truth. It must say: drop-a-pin and browsing stay on the device; pressing Search sends the typed text to OpenStreetMap Nominatim; we do not store it; if you do not want to send an address, drop a pin instead.
- `netlify.toml` sets the CSP in the spec, plus `Referrer-Policy: strict-origin-when-cross-origin`.
- **Check:** the privacy test passes. View the Network tab by hand once and confirm it matches the page text.

### Task 6 — Docs, credits, preview

- Finish README, AGENTS.md, CLAUDE.md, and ATTRIBUTION.md (Yanis V18, landmark data, CC BY 4.0 link, what we changed, Florida basemap source, Nominatim / ODbL credit, unofficial disclaimer).
- Open a pull request. Request a Netlify deploy preview. Do not set a custom domain or a production site until Karim says yes.
- **Check:** lint, types, unit tests, and Playwright are green in CI. The preview link is in the PR. No secrets committed.

## Fallback map work (only if we leave Yanis V18)

Treat this as a replacement for the image in Task 4, not a rewrite of the app.

1. Collect allowed references (verified landmark positions; if we use Yanis only as a geographic source, keep the CC BY credit). Do not import official poster pixels.
2. Draw an SVG with coastlines, major roads, water, and district labels in our own style, aiming for in-game geography rather than a sketch.
3. Fit the SVG to the same x/y space the landmark file uses, then rerun the Miami search and overlay tests.
4. Say on the page that the map is our own drawing, unofficial, and not Rockstar art.

## What needs Karim's OK before any of this starts

- This spec and plan
- Creating the public GitHub repo `karimdc5/leonida-florida-map`
- Sending the courtesy GitHub issue (optional, recommended; text above)
- Using Yanis V18 under CC BY 4.0 vs starting with our own SVG because of the leaked-outline history
- Later: a Netlify production deploy, any shareable landmark links, PWA, or dark mode

## Suggested first build order after OK

Repo + CI → landmark subset + match tests → geocoder tests → map UI and Playwright flows → privacy test and CSP → docs and deploy preview. Stop and ask if any step needs a new paid tool or a legal call.
