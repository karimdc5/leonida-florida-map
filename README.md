# Leonida & Florida Road Atlas

**Unofficial fan project. Not affiliated with Rockstar Games or Take-Two Interactive.**

Type a Florida address or drop a pin and see where it lands on the community-drawn GTA VI map of Leonida.

- If the address (or a pin within ~50 m) has a **verified** real-building <-> GTA 6 building pair, the pin goes exactly on that building: **Exact match**.
- Otherwise you get the nearest verified landmark with the distance, labelled **Approximate**.
- Four modes: Find a place, Overlay (Florida outline over Leonida with an opacity slider), Landmarks (side-by-side maps), Leonida only.

## Privacy

No accounts, database, analytics, cookies, `localStorage`, `sessionStorage` or IndexedDB. Maps, tiles and data are self-hosted. The only thing that can leave your device is the text you type when you press **Search**, and only if it is not a known landmark: it goes to OpenStreetMap Nominatim (with your IP and the page URL as Referer). Dropping a pin and browsing never make a network request. A strict Content Security Policy only allows `connect-src` to `'self'` and `https://nominatim.openstreetmap.org`. A Playwright test checks all of this.

## Credits (CC BY 4.0)

- GTA VI Map Tiles (CC BY 4.0) - https://map.gtadb.org
- GTA VI Landmarks Data (CC BY 4.0) - https://map.gtadb.org

By Yanis, gtadb.org and all contributors. Changes are listed in [ATTRIBUTION.md](ATTRIBUTION.md). **Only zoom levels 0-4 of the Yanis V18 tiles are included (zoom 5 is 42 MB more and was skipped).** The legend/trailer-thumbnail panel was removed from the tiles.

## Run it

```
npm ci
npm run dev          # local dev server
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ at http://localhost:4173/leonida-florida-map/
```

Vite `base` is `/leonida-florida-map/` so local preview and the live GitHub Pages site share the same paths.

## Checks

```
npm run lint
npm run typecheck
npm test             # vitest unit tests
npx playwright install chromium   # once
npm run test:e2e     # Playwright (builds + previews first)
LIVE_NOMINATIM=1 npm run test:e2e # also hits the real Nominatim once
```

No environment variables or API keys are needed.

## Hosting

The live site is GitHub Pages: https://karimdc5.github.io/leonida-florida-map/

A workflow in `.github/workflows/pages.yml` builds and deploys from the `feature/v1` branch (not `main`, until that is approved). Vite `base` is `/leonida-florida-map/`.

GitHub Pages cannot send custom HTTP headers, so the Content-Security-Policy is a `<meta http-equiv>` in `index.html`. `frame-ancestors` cannot be set that way, so clickjacking protection is not enforced on Pages. Local `vite` / `vite preview` still send the full CSP (including `frame-ancestors`) as a header.

`netlify.toml` is kept only in case a Netlify preview is connected later (build: `npm run build`, publish: `dist`). It no longer sets CSP, because the live policy lives in the page.

## Data

`npm`-free scripts rebuild the data from the GTADB repo: `python3 scripts/build-data.py <landmarks.json> <florida.geojson>` and `python3 scripts/mask-legend.py`. Spec and plan: [docs/spec.md](docs/spec.md), [docs/plan.md](docs/plan.md).
