import { describe, expect, it } from "vitest";
import { matchPoint, type Landmark } from "../../src/match";
import { offset, readJson } from "./helpers";

const landmarks = readJson<Landmark[]>("public/data/landmarks.json");
const L187 = landmarks.find((l) => l.id === "L187")!; // Sahara Arena <-> Kaseya Center

describe("Kaseya Center <-> Sahara Arena", () => {
  it("a point 40 m away (no query) is an exact match on Sahara Arena", () => {
    const r = matchPoint(offset(L187, 40, 90), landmarks);
    expect(r.kind).toBe("exact");
    if (r.kind !== "outside") expect(r.landmark.id).toBe("L187");
  });
  it("a point 80 m away (no query) is not exact", () => {
    // try all bearings so that no other building pair sits inside 50 m
    const kinds = [0, 90, 180, 270].map((b) => matchPoint(offset(L187, 80, b), landmarks));
    expect(kinds.some((r) => r.kind === "approximate")).toBe(true);
    for (const r of kinds) if (r.kind === "exact") expect(r.landmark.id).not.toBe("L187");
  });
});
