/** Control point pairing a real-world position with a game-map coordinate. */
export interface ControlPair {
  lat: number;
  lng: number;
  x: number;
  y: number;
}

/** x = a*lng + b*lat + c ; y = d*lng + e*lat + f */
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/** Least-squares affine fit (lat/lng -> x/y). Data is centred first for numerical stability. */
export function fitAffine(pairs: readonly ControlPair[]): Affine {
  const n = pairs.length;
  if (n < 3) throw new Error(`fitAffine needs at least 3 pairs, got ${n}`);

  let mLng = 0, mLat = 0, mX = 0, mY = 0;
  for (const p of pairs) {
    mLng += p.lng; mLat += p.lat; mX += p.x; mY += p.y;
  }
  mLng /= n; mLat /= n; mX /= n; mY /= n;

  let suu = 0, suv = 0, svv = 0, sux = 0, svx = 0, suy = 0, svy = 0;
  for (const p of pairs) {
    const u = p.lng - mLng;
    const v = p.lat - mLat;
    const x = p.x - mX;
    const y = p.y - mY;
    suu += u * u; suv += u * v; svv += v * v;
    sux += u * x; svx += v * x; suy += u * y; svy += v * y;
  }

  const det = suu * svv - suv * suv;
  if (!(Math.abs(det) > 1e-12 * Math.max(suu * svv, Number.MIN_VALUE))) {
    throw new Error("fitAffine: control points are collinear");
  }

  const a = (sux * svv - svx * suv) / det;
  const b = (svx * suu - sux * suv) / det;
  const d = (suy * svv - svy * suv) / det;
  const e = (svy * suu - suy * suv) / det;
  return { a, b, c: mX - a * mLng - b * mLat, d, e, f: mY - d * mLng - e * mLat };
}

export function applyAffine(t: Affine, lat: number, lng: number): { x: number; y: number } {
  return { x: t.a * lng + t.b * lat + t.c, y: t.d * lng + t.e * lat + t.f };
}
