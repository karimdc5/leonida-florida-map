# Leonida ↔ Florida Map — Spec

A short product spec for a free, unofficial fan web app. No code until Karim OKs this spec and the plan.

**Geocoder** means a service that turns a typed address into GPS coordinates (latitude and longitude).
**Tiles** means small square images that make up a zoomable map.
**CC BY 4.0** means Creative Commons Attribution 4.0: we may reuse the work if we credit the authors, link the license, and say what we changed.

## Goal

Someone types a Florida address or drops a pin on a real Florida map and sees where that place sits on the GTA 6 (Leonida) map. If that exact house or building has a verified GTA 6 counterpart, the pin goes on that building, not a nearby landmark. Only when there is no verified match for that place do we fall back to the nearest verified landmark, show the distance, and label the result Approximate. We never invent a freeform guess on the Leonida map.

## Who it is for

GTA 6 fans, especially people in Florida. The site must be clearly marked unofficial and not affiliated with Rockstar Games or Take-Two Interactive.

## Must-haves

1. **Address search or drop-a-pin (Florida only).** Search runs only when the user presses Search, never on each keystroke. Matching works in two steps:
   - **Exact building match:** If the typed name or address matches a verified building/house pair, or the point is within about 50 meters of one (a tight radius, so we treat it as the same building, not just the same neighborhood), pin *exactly* on that Leonida building. If two buildings fall inside the radius, use the closer one, unless the typed address or name clearly belongs to one of them. No Approximate label.
   - **Approximate fallback:** If no building-level pair matches, pin the nearest verified landmark, show how far the search is from that match, and label it **Approximate**.
   If the point is outside Florida, show an error and do not pin.
2. **Overlay mode.** A real Florida map is layered over the Leonida map, with an opacity slider (how see-through the top layer is). The Florida layer is lined up using the same verified landmark pairs, as a visual comparison only. Address and pin results still come from the two-step match above, not from a guessed overlay position.
3. **Landmark mode.** Real places (Miami, the Keys, the Everglades, Panama City, and others) shown side by side with their GTA 6 names, sourced from public community mapping, with credit.
4. **Leonida-only mode.** Explore the GTA 6 map by itself (pan and zoom, no Florida layer required).
5. **Privacy.** No accounts, no database, no saved searches, no analytics on inputs. Nothing is written to `localStorage`, `sessionStorage`, IndexedDB, or cookies. The page states exactly what, if anything, leaves the device. Dropping a pin and browsing landmarks must work with no network calls except loading our own static files.

## Nice-to-haves (later, not in the first version)

- Shareable link for a landmark only (never for a typed address)
- Mobile / PWA (installable phone app)
- Dark mode

## Out of scope

- User accounts or stored searches
- Rockstar / Take-Two official assets, logos, or official map artwork (including the official printable Leonida poster and in-game pause-menu map tiles)
- Trailer, screenshot, or in-game photos (those stay Rockstar's copyright even when a fan site hosts them)
- Autocomplete-as-you-type against a public geocoder
- Paid services, unless Karim says yes first

## Map choice

**Recommended base map: Yanis V18**, the final pre-launch fan reconstruction by Yanis and the GTA VI Mapping Community, published at [map.gtadb.org](https://map.gtadb.org) and in the public repo [github.com/rolux/gtadb.org](https://github.com/rolux/gtadb.org).

- Among licensed fan maps, this is the closest to the real in-game map. After launch (19 November 2026), independent writeups found near-exact coastline and beachfront alignment in areas shown in trailers (Ocean Beach, Vice Bay, the Keys), with more drift inland and in the north (Mount Kalaga / Lummox County).
- The data and map image files are licensed **CC BY 4.0**. We must credit them, link the license, and note our changes. Preferred credit: `GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org` and `GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org`, by gtadb.org and all contributors.
- We copy the files into our repo or release (self-host). The project's README says: do not fetch live data or media from gtadb.org.
- We will not use the official/"day" tileset, Rockstar poster art, or landmark photos.

The official in-game / printable Leonida map looks even closer, but it is Rockstar copyright and is **off limits**.

**Courtesy ask:** CC BY 4.0 already allows this reuse. We will still draft a short courtesy note to the maintainers (GitHub issue on `rolux/gtadb.org`). Do not send it until Karim approves the exact text. Their mapping Discord invite was deleted in November 2026, so GitHub is the open contact path.

### Fallback if we cannot use Yanis V18

If Karim does not want to use it (for example because later versions used a leaked outline), or if the maintainers object, or if we get a takedown, we draw our own map.

- Claude Code should draw an accurate SVG / vector map (scalable line art of coastlines, roads, and districts), not a rough sketch.
- It must look as close as possible to the real in-game geography: the shape of the state, the district layout, and the main road network.
- It must be **self-drawn in our own visual style**. Copying Rockstar's official map artwork 1:1 is off limits: no tracing the official poster or pause-menu art, no official logos, type, or textures.
- Allowed references: public community geography (if we still use Yanis only as a CC BY 4.0 geographic source, we credit it), our verified landmark positions, and other public non-official references. Same geography, our own look.
- The rest of the app (search, exact-then-approximate matching, overlay, privacy) stays the same.

## Landmark data

Public source: `map/data/6/landmarks.json` in [rolux/gtadb.org](https://github.com/rolux/gtadb.org) (CC BY 4.0). Each record has an in-game name, in-game map position, a real-world name/address, and real-world coordinates.

As of the 2 December 2026 copy of that file there are 5,613 GTA 6 records. About 2,000 have a Florida address and coordinates. We will **not** use that whole list. For v1, a pair is verified only if all of these are true:

- It has an in-game position and a real Florida coordinate (inside the Florida bounding box, and the address names Florida or FL)
- The in-game name is a real name, not just `?`
- It is **not** tagged `unconfirmed`, `//todo`, `//may-not-exist`, `fictional`, `cancelled`, `//address-ambiguous`, or similar

That filter yields about **760** Florida pairs, heavy in Miami / Vice City and thinner in the Everglades / Grassrivers and some Keys towns. Of those, about **720 are building- or house-level** (not just an area or district): **652** have a specific street address (hotels, condos, shops, houses, and similar), and about **70** more are named buildings that only have a plus code or a site name (water towers, stations, mills, hangars, prisons). The rest are mostly water, roads, or infrastructure (rivers, lakes, bridges, tunnels). Exact pinning uses the building/house set; area features can still appear in landmark mode and as Approximate fallbacks. A human review pass is required before launch: a few matches look off (for example a Key Lento pin paired with a Cedar Key address). We start landmark mode with well-known region anchors (Miami, Miami Beach, the Keys, the Everglades, Panama City / Port Gellhorn, Clewiston / Ambrosia, and similar) plus the reviewed subset.

We will not ship leaked-footage tags, unconfirmed matches, or out-of-state "borrowed" buildings as Florida snaps.

## Geocoder

**Pick: OpenStreetMap Nominatim**, public server at `https://nominatim.openstreetmap.org`, used only when the user presses Search.

Why this is the most private option that still handles street addresses:

- No API key, no account, no paid plan
- The browser can call it directly (it sends CORS headers), so the address does not also pass through our own server
- Search-as-you-type is forbidden by their [usage policy](https://operations.osmfoundation.org/policies/nominatim/), which matches our privacy rule: one request on submit, at most one request per second for the whole site
- We will bias results to Florida (`countrycodes=us` and a Florida viewbox) and reject results outside Florida

What leaves the device on address search: the text the user typed, sent to Nominatim, plus the usual browser `Referer` (the page URL). OpenStreetMap's policy also asks people not to send personal or confidential data, so the page will say: if you do not want to send an address, drop a pin instead.

What we considered and did not pick:

- **Drop-a-pin and landmark browsing:** no geocoder at all, if our maps are bundled. This is the private path.
- **Client-side name or address match** against our verified building list (for example typing "Clevelander" or "1020 Ocean Drive"): no network. Tried first, before Nominatim. A hit is an exact building pin.
- **U.S. Census Geocoder:** good on U.S. street addresses and not a commercial tracker, but it has no CORS headers, so a browser app would need a proxy (the address would then also hit our host). The Census also stores single-address queries and IPs on an internal server for performance monitoring.
- **Photon (Komoot):** fine for type-ahead, but their public service keeps request logs for a time, and we do not want type-ahead anyway.
- **A full offline Florida street database:** would be too large for a free static site.

We will not use Google, Mapbox, or any keyed paid geocoder in v1.

## Privacy design

- Static site only. No backend database, no accounts, no analytics snippets.
- Bundled Leonida map, Florida overlay, and landmark list, so explore / overlay / pin-drop / landmark mode need no third-party network calls.
- Address search is the only extra network call, and only to Nominatim, only on submit.
- No `localStorage`, `sessionStorage`, IndexedDB, or cookies. A short-lived in-memory cache of a geocode result is allowed during the page visit, then it dies on refresh.
- A visible "What leaves your device" note on the page, always accurate.
- A strict Content Security Policy (CSP: a browser rule that limits where the page may load or send data): `default-src 'self'`; `connect-src` only `'self'` and `https://nominatim.openstreetmap.org`; images and scripts only from our site.
- Automated test that opens the app in a real browser, runs search and pin-drop, then asserts: no web storage, no cookies, and no network except our own files plus Nominatim (and only when a search was submitted).

## How we will know it works

- Type the Clevelander's public address (1020 Ocean Drive, Miami Beach). The pin sits exactly on **Ocean View Hotel, Ocean Beach, Vice Beach**, with no Approximate label. It must not land on a neighboring hotel or on a far-away region like Port Gellhorn.
- Type or drop a pin on a real Florida house that has *no* verified building pair (for example a residential street well away from any matched building). The pin goes to the nearest verified landmark, the distance is shown, and the result is labeled **Approximate**.
- Drop a pin on a verified downtown building (for example Kaseya Center) and get an exact pin on its counterpart (Sahara Arena), not merely the nearest district.
- Overlay mode lines up Miami with Vice City well enough that those landmarks sit on top of each other when the slider is mid-way, with a note that Leonida is a rearranged Florida, not a perfect overlay.
- Landmark mode lists the major region pairs with credit.
- Leonida-only mode pans and zooms with no geocoding request.
- After those flows, the privacy test above passes.
- The header and footer say this is an unofficial fan project, credit the community map sources, and do not use official logos.

## Legal and disclaimer (plain language, not legal advice)

Take-Two has taken down GTA fan map *mods* (for example the 2025 "Project Vice" GTA 5 map, after a copyright claim) and has issued DMCAs against other unofficial maps and ports. Rockstar's [policy on copyrighted material](https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz/policy-on-posting-copyrighted-rockstar-games-material) is mainly about footage; it allows some non-commercial fan use, forbids leaked pre-release footage, and says Take-Two may have material taken down at any time. Using official map art, or a 1:1 trace of it, is the highest-risk path and we will not do it.

Yanis V18 is fan-drawn and CC BY 4.0, but it is still a depiction of Rockstar's fictional state, and versions from V16 onward were rebuilt using a leaked map outline. That is a real risk, which is why the self-drawn fallback exists.

The site will show a short disclaimer, in this spirit:

> This is an unofficial fan project. It is not affiliated with, endorsed by, or sponsored by Rockstar Games or Take-Two Interactive. Grand Theft Auto, GTA, Vice City, and Leonida are trademarks of their owners. The Leonida map image and landmark matches come from the GTA VI Mapping Community (CC BY 4.0) unless we are using our own fallback map. Matches are community research, not official. If your address has a verified building counterpart, we pin that building; otherwise we show the nearest verified landmark as Approximate. We do not save what you search.

## Constraints

- Open source on GitHub, public repo `karimdc5/leonida-florida-map`, created only after Karim OKs this spec
- Free hosting on Netlify; deploy previews on pull requests; no production custom domain or public launch until Karim says yes
- No secrets in the repo (there should be none; no API keys in v1)
- Clearly unofficial, community sources credited, fan-made or self-made map tiles only
