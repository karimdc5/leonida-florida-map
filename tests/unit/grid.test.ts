import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_ZOOM, tileIndex, tileUrl } from "../../src/grid";
import { ROOT } from "./helpers";

const L36 = { x: 1945.8, y: 649.1 };

describe("Yanis tile grid", () => {
  it("MAX_ZOOM is 4", () => {
    expect(MAX_ZOOM).toBe(4);
  });

  it("corners map to the first and last tiles", () => {
    expect(tileIndex(0, -16384, 16384)).toEqual({ x: 0, y: 0 });
    expect(tileIndex(0, 16383.9, -16383.9)).toEqual({ x: 3, y: 3 });
    expect(tileIndex(4, 16383.9, -16383.9)).toEqual({ x: 63, y: 63 });
  });

  it("L36 indices follow floor((X+16384)/(256*mppx)), floor((16384-Y)/(256*mppx))", () => {
    expect(tileIndex(0, L36.x, L36.y)).toEqual({ x: 2, y: 1 });
    expect(tileIndex(4, L36.x, L36.y)).toEqual({ x: 35, y: 30 });
  });

  it("tileUrl is under Vite base and z,y,x ordered", () => {
    const base = import.meta.env.BASE_URL;
    expect(base.endsWith("/")).toBe(true);
    expect(tileUrl(4, 35, 30)).toBe(`${base}tiles/leonida/4/4,30,35.jpg`);
    expect(tileUrl(0, 2, 1)).toBe(`${base}tiles/leonida/0/0,1,2.jpg`);
  });

  it.each([0, 4])("L36 tile at z%i exists in public/", (z) => {
    const { x, y } = tileIndex(z, L36.x, L36.y);
    expect(existsSync(resolve(ROOT, "public", tileUrl(z, x, y).slice(import.meta.env.BASE_URL.length)))).toBe(true);
  });
});
