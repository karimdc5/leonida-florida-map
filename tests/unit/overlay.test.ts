import { describe, expect, it } from "vitest";
import { applyAffine, fitAffine } from "../../src/overlay";

// Synthetic exact affine: x = a*lng + b*lat + c ; y = d*lng + e*lat + f
const truth = (lat: number, lng: number) => ({
  x: 101_000 * lng + 2_500 * lat + 8_200_000,
  y: -3_100 * lng + 110_500 * lat - 2_640_000,
});

const pts = [
  [25.78, -80.13],
  [24.55, -81.78],
  [30.44, -84.28],
  [27.95, -82.46],
  [26.12, -80.14],
  [28.54, -81.38],
] as const;

const pairs = pts.map(([lat, lng]) => ({ lat, lng, ...truth(lat, lng) }));

describe("fitAffine / applyAffine", () => {
  it("recovers an exact affine from 3 pairs", () => {
    const t = fitAffine(pairs.slice(0, 3));
    for (const p of pairs) {
      const r = applyAffine(t, p.lat, p.lng);
      expect(Math.abs(r.x - p.x)).toBeLessThan(1e-6);
      expect(Math.abs(r.y - p.y)).toBeLessThan(1e-6);
    }
  });

  it("recovers an exact affine from many pairs (least squares)", () => {
    const t = fitAffine(pairs);
    const r = applyAffine(t, 29.0, -82.0);
    const e = truth(29.0, -82.0);
    expect(Math.abs(r.x - e.x)).toBeLessThan(1e-6);
    expect(Math.abs(r.y - e.y)).toBeLessThan(1e-6);
  });

  it("averages symmetric noise (least squares, not interpolation)", () => {
    // Each point appears twice with +/-10 m error; the least-squares fit is the truth.
    const both = pairs.flatMap((p) => [
      { ...p, x: p.x + 10, y: p.y - 10 },
      { ...p, x: p.x - 10, y: p.y + 10 },
    ]);
    const t = fitAffine(both);
    const r = applyAffine(t, 27.0, -81.0);
    expect(Math.abs(r.x - truth(27.0, -81.0).x)).toBeLessThan(1e-6);
  });

  it("throws with fewer than 3 pairs", () => {
    expect(() => fitAffine([])).toThrow();
    expect(() => fitAffine(pairs.slice(0, 2))).toThrow();
  });
});
