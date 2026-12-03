/** Yanis V18 tile grid: square world spanning [-16384, 16384] game units on both axes. */
export const WORLD_HALF = 16384;
export const TILE_SIZE = 256;
export const MAX_ZOOM = 4;

/** Game units per pixel at zoom 0 (4x4 tiles cover the world). */
const MPPX_Z0 = (2 * WORLD_HALF) / (4 * TILE_SIZE);

export function metersPerPixel(z: number): number {
  return MPPX_Z0 / 2 ** z;
}

/** Tile containing game coordinate (X, Y); Y grows north, tile rows grow south. */
export function tileIndex(z: number, gx: number, gy: number): { x: number; y: number } {
  const span = TILE_SIZE * metersPerPixel(z);
  return {
    x: Math.floor((gx + WORLD_HALF) / span),
    y: Math.floor((WORLD_HALF - gy) / span),
  };
}

/** Root-relative URL of a self-hosted tile, including Vite `base`. */
export function tileUrl(z: number, x: number, y: number): string {
  return `${import.meta.env.BASE_URL}tiles/leonida/${z}/${z},${y},${x}.jpg`;
}
