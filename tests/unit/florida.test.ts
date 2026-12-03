import { describe, expect, it } from "vitest";
import { isInFlorida } from "../../src/florida";
import { readJson } from "./helpers";

const geometry = readJson<{ geometry: { type: "MultiPolygon"; coordinates: number[][][][] } }>(
  "public/data/florida.json",
).geometry;

describe("isInFlorida", () => {
  it.each([
    ["Miami", 25.7617, -80.1918],
    ["Key West", 24.5551, -81.78],
    ["Tallahassee", 30.4383, -84.2807],
    ["Orlando", 28.5384, -81.3789],
    ["Clevelander, Miami Beach", 25.780866, -80.130846],
  ])("%s is in Florida", (_n, lat, lng) => {
    expect(isInFlorida(lat, lng, geometry)).toBe(true);
  });

  it.each([
    ["Atlanta", 33.75, -84.39],
    ["Havana", 23.1136, -82.3666],
    ["Mobile, AL", 30.6954, -88.0399],
    ["Nassau, Bahamas", 25.0443, -77.3504],
  ])("%s is not in Florida", (_n, lat, lng) => {
    expect(isInFlorida(lat, lng, geometry)).toBe(false);
  });

  it("accepts a point just offshore within 3 km of an outline vertex", () => {
    const [lng, lat] = geometry.coordinates[0]![0]![0]! as [number, number];
    expect(isInFlorida(lat + 0.01, lng, geometry)).toBe(true);
    expect(isInFlorida(lat - 0.01, lng, geometry)).toBe(true);
  });
});
