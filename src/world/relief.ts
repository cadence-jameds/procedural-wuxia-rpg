// Heights in metres above each local datum. Footprints of the new rock
// faces are defined below, separately from surface height.
export const pitch = 0.68,
  lift = Math.sqrt(1 - pitch * pitch);
export const climbs: Record<string, number> = {
  ridge: 0.36,
  tidewild: 0.31,
  plumwild: 0.4,
  summit: 0.34,
};
export const channels: Record<string, number> = {
  qingxi: -4.4,
  ferry: -3,
  reedcourt: -3.5,
  tidehall: -4.8,
};
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export function elevation(k: string, x: number, z: number) {
  const rate = climbs[k];
  if (rate) {
    // Two ramps separated by a landing, with rock folds at the shoulders.
    const u = -z,
      lateral = Math.abs(x - bendAt(k, z));
    // Lower the gully outside the tread, retaining a strictly monotone projection.
    const bank =
      clamp01((lateral - 1.3) / 4) * clamp01(u / 6) * clamp01((17 - u) / 5);
    return (
      rate * (7 * clamp01((u - 1) / 7) + 6 * clamp01((u - 10) / 6)) +
      -0.14 * bank +
      clamp01((Math.abs(x) - 2) / 9) *
        (0.46 * Math.sin(x * 0.39 + z * 0.08) + 0.13 * Math.sin(z * 0.44))
    );
  }
  if (channels[k] !== undefined) {
    const r = (z - channels[k]) / 2.6;
    return (
      (k === "tidehall" ? 0.24 : 0.56) *
      Math.max(0, 1 - r * r) *
      clamp01((2.45 - Math.abs(x)) / 1.1)
    );
  }
  return 0;
}
export const groundY = (k: string, x: number, z: number) =>
  pitch * z - lift * elevation(k, x, z);
export function unproject(k: string, x: number, y: number) {
  // All walkable cross sections are strictly monotonic, even on the arch.
  let lo = y / pitch - 2,
    hi = lo + 12;
  for (let i = 0; i < 18; i++) {
    const z = (lo + hi) / 2;
    if (groundY(k, x, z) < y) lo = z;
    else hi = z;
  }
  return (lo + hi) / 2;
}
// Local centres, footprint radii and vertical drop. Keep a clear axis to
// northbound exits and a lane through the landing on both sides.
export const spurs: [number, number, number, number, number][] = [
  [-6, -3, 2.6, 1.4, 6.2],
  [6, -2, 2.65, 1.4, 5.5],
  [-4, -8, 1.8, 1.3, 6],
  [5, -10, 2.35, 1.7, 8],
  [-6, -15, 3.2, 1.7, 9],
  [7, -16, 3.8, 1.9, 7.3],
  [-10, -6, 3.5, 2.2, 8.3],
  [11, -5, 3.2, 2, 7.1],
];
export function scarp(k: string, x: number, z: number) {
  return (
    !!climbs[k] &&
    spurs.some(([u, v, w, d]) => ((x - u) / w) ** 2 + ((z - v) / d) ** 2 <= 1)
  );
}
// Horizontal metres at surveyed stations from the foot to the platform.
// Stay inside the existing pass. The open shoulder is still traversable.
const stations: Record<string, number[]> = {
  ridge: [0, 0.82, 1.6, 0.28, -1.21, -0.25, 1.36, 0.68, 0],
  tidewild: [0, -1.32, -1.54, -0.46, 1.18, 1.62, 0.26, -1.24, 0],
  plumwild: [0, 0.27, -0.91, -1.5, 0.63, 1.49, -0.08, -1.64, 0],
  summit: [0, 1.26, 1.68, 1.46, 0.32, -1.35, -1.72, -0.41, 0],
};
export function bendAt(k: string, z: number) {
  const points = stations[k],
    t = clamp01(-z / 16) * 8,
    i = Math.min(7, Math.floor(t)),
    u = t - i;
  return points[i] + (points[i + 1] - points[i]) * u * u * (3 - 2 * u);
}
