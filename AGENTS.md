# Agent notes

Static Vite + strict TypeScript + Leaflet app. No UI framework, no backend, no secrets, no new paid deps.

## Commands
- `npm ci` - install
- `npm run lint` - ESLint
- `npm run typecheck` - `tsc --noEmit`
- `npm test` - Vitest unit tests (`tests/unit`)
- `npm run test:e2e` - Playwright (`tests/e2e`; builds and previews on :4173)
- `npm run build` - typecheck + build

## Rules
- Tests first; never weaken a test to make it pass.
- Privacy: never use `localStorage`, `sessionStorage`, IndexedDB, cookies or analytics. Nominatim only on explicit Search, 1 request/second, never per keystroke. CSP `connect-src` stays `'self' https://nominatim.openstreetmap.org` (in `netlify.toml` and `vite.config.ts`).
- Matching order (`src/match.ts`): address/name -> building within 50 m (Exact) -> nearest (Approximate).
- No Rockstar logos, fonts, official/"day" map tiles, trailer or screenshot images.
- Keep credits (CC BY 4.0) and the "Unofficial fan project" disclaimer visible.
- Vite `base` is `/leonida-florida-map/` (GitHub Pages). Tile URLs use `import.meta.env.BASE_URL`.
- Live CSP is the meta tag in `index.html` (Pages cannot set HTTP CSP; `frame-ancestors` cannot go in a meta tag).
- Don't publish, deploy to production or merge without the owner's OK. Don't merge or push to main unless asked.
