/** Single source of the privacy copy shown on the page ("What leaves your device"). */

export const PRIVACY_SUMMARY = "What leaves your device";

export const PRIVACY_POINTS: readonly string[] = [
  "Nothing is stored: no accounts, no saved searches, no analytics, no cookies, localStorage, sessionStorage or IndexedDB.",
  "Dropping a pin, clicking the maps and browsing landmarks all happen locally in your browser.",
  "Pressing Search sends the text you typed, this page's URL (as the Referer header) and your IP address to OpenStreetMap Nominatim to look up the address.",
  "If your text matches a known landmark name or address, the match is done locally and no request is made.",
  "Map tiles, landmark data and the Florida outline are self-hosted on this site.",
];

/** Short line shown beside the search button; the full copy lives in the privacy panel. */
export const SEARCH_NOTE =
  "Search sends your typed text, the page URL and your IP to OpenStreetMap Nominatim, unless it matches a known landmark locally.";
