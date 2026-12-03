import { describe, expect, it } from "vitest";
import { haversineMeters, matchPoint, type Landmark } from "../../src/match";
import { offset, readJson, refDistance } from "./helpers";

const landmarks = readJson<Landmark[]>("public/data/landmarks.json");
const L36 = landmarks.find((l) => l.id === "L36")!;
const buildings = landmarks.filter((l) => l.level === "building");
const areas = landmarks.filter((l) => l.level === "area");

/** Find a bearing where a point `meters` from L36 satisfies `ok`. */
function pointNearL36(meters: number, ok: (p: { lat: number; lng: number }) => boolean) {
  for (let bearing = 0; bearing < 360; bearing += 5) {
    const p = offset(L36, meters, bearing);
    if (ok(p)) return p;
  }
  throw new Error(`no usable bearing at ${meters} m from L36`);
}

describe("data sanity", () => {
  it("L36 is the Ocean View Hotel / Clevelander building pair", () => {
    expect(L36).toBeDefined();
    expect(L36.game).toBe("Ocean View Hotel");
    expect(L36.real).toBe("Clevelander South Beach");
    expect(L36.level).toBe("building");
    expect(areas.length).toBeGreaterThan(0);
  });
});

describe("haversineMeters", () => {
  it("is 0 for the same point", () => {
    expect(haversineMeters(L36, L36)).toBe(0);
  });
  it("matches a reference great-circle distance (Miami -> Tallahassee ~ 680 km)", () => {
    const a = { lat: 25.7617, lng: -80.1918 };
    const b = { lat: 30.4383, lng: -84.2807 };
    expect(haversineMeters(a, b)).toBeCloseTo(refDistance(a, b), -1);
    expect(haversineMeters(a, b)).toBeGreaterThan(650_000);
    expect(haversineMeters(a, b)).toBeLessThan(720_000);
  });
  it("is symmetric", () => {
    const a = { lat: 25.95, lng: -80.3 };
    expect(haversineMeters(a, L36)).toBeCloseTo(haversineMeters(L36, a), 6);
  });
});

describe("matchPoint", () => {
  it("address query '1020 Ocean Drive, Miami Beach' -> exact L36", () => {
    const r = matchPoint({ lat: 25.780866, lng: -80.130846 }, landmarks, "1020 Ocean Drive, Miami Beach");
    expect(r.kind).toBe("exact");
    if (r.kind !== "exact") return;
    expect(r.landmark.id).toBe("L36");
    expect(r.landmark.game).toBe("Ocean View Hotel");
  });

  it("address normalisation: punctuation/case/abbreviation variants still match L36 from far away", () => {
    const far = offset(L36, 3000, 270);
    for (const q of ["1020 OCEAN DR.", "1020 ocean dr, miami beach fl", "1020, Ocean Drive"]) {
      const r = matchPoint(far, landmarks, q);
      expect(r.kind, q).toBe("exact");
      if (r.kind === "exact") expect(r.landmark.id, q).toBe("L36");
    }
  });

  it("name query 'Clevelander' wins even when the point is 3 km away", () => {
    const far = offset(L36, 3000, 270);
    expect(refDistance(far, L36)).toBeGreaterThan(2900);
    const r = matchPoint(far, landmarks, "Clevelander");
    expect(r.kind).toBe("exact");
    if (r.kind === "exact") expect(r.landmark.id).toBe("L36");
  });

  it("point 30 m from L36 (no query, L36 the closest building) -> exact L36", () => {
    const p = pointNearL36(30, (q) =>
      buildings.every((b) => b.id === "L36" || refDistance(q, b) > refDistance(q, L36)),
    );
    const r = matchPoint(p, landmarks);
    expect(r.kind).toBe("exact");
    if (r.kind !== "exact") return;
    expect(r.landmark.id).toBe("L36");
    expect(r.distanceM).toBeGreaterThan(25);
    expect(r.distanceM).toBeLessThan(35);
  });

  it("point ~80 m from L36 with no building within 50 m -> approximate", () => {
    const p = pointNearL36(80, (q) => buildings.every((b) => refDistance(q, b) > 55));
    const r = matchPoint(p, landmarks);
    expect(r.kind).toBe("approximate");
    if (r.kind === "approximate") expect(r.distanceM).toBeGreaterThan(50);
  });

  it("Florida residential point -> approximate nearest landmark with its distance", () => {
    const p = { lat: 25.95, lng: -80.3 };
    const r = matchPoint(p, landmarks);
    expect(r.kind).toBe("approximate");
    if (r.kind !== "approximate") return;
    const nearest = landmarks.reduce((best, l) => (refDistance(p, l) < refDistance(p, best) ? l : best));
    expect(r.landmark.id).toBe(nearest.id);
    expect(r.distanceM).toBeGreaterThan(50);
    expect(r.distanceM).toBeCloseTo(refDistance(p, nearest), -1);
  });

  it("Atlanta -> outside, even with a matching query", () => {
    expect(matchPoint({ lat: 33.75, lng: -84.39 }, landmarks)).toEqual({ kind: "outside" });
    expect(matchPoint({ lat: 33.75, lng: -84.39 }, landmarks, "1020 Ocean Drive").kind).toBe("outside");
  });

  it("area-level records are never 'exact' (by radius)", () => {
    for (const a of areas) {
      const r = matchPoint(a, landmarks);
      if (r.kind === "exact") expect(r.landmark.level, a.id).toBe("building");
    }
  });

  it("area-level records are never 'exact' (by name query)", () => {
    for (const a of areas) {
      if (a.real.length < 6) continue;
      const r = matchPoint({ lat: 25.95, lng: -80.3 }, landmarks, a.real);
      if (r.kind === "exact") expect(r.landmark.level, a.real).toBe("building");
    }
  });

  it("short (<6 char) name fragments do not trigger a name match", () => {
    const r = matchPoint({ lat: 25.95, lng: -80.3 }, landmarks, "Cle");
    expect(r.kind).toBe("approximate");
  });
});
