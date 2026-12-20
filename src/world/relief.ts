// Heights in metres above each local datum. No new horizontal obstructions:
// the cliff faces occupy the existing solid coast and rock cells.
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
    const u = -z;
    return (
      rate * (7 * clamp01((u - 1) / 7) + 6 * clamp01((u - 10) / 6)) +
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
