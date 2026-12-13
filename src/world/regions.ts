import { allPlaces } from "../content/north.ts";
// Full spans in metres, shore taper, bend, and number of side inlets.
// Cross-sections are computed once at the same 1 m resolution as pathfinding.
const profiles: Record<string, number[]> = {
  "loc.qingxi": [68, 50, 0.52, 0.25, 3, 120, 84],
  "loc.school": [46, 36, 0.28, -0.12, 2, 88, 120],
  "loc.bamboo": [54, 88, 0.56, 0.44, 4, 68, 120],
  "loc.market": [94, 56, 0.24, -0.21, 2, 120, 70],
  "loc.ferry": [84, 42, 0.62, 0.22, 3, 120, 48],
  "loc.valley": [60, 94, 0.63, -0.53, 3, 60, 120],
  "loc.ridge": [120, 44, 0.55, 0.32, 5, 120, 56],
  "loc.cavern": [30, 66, 0.42, 0.33, 6, 74, 120],
  "loc.summit": [108, 98, 0.51, -0.17, 4, 120, 108],
};
// The final pair preserves RC6–9 bounds for verifying saves before migration.
function outline(id: string, prior = false) {
  const [w, d, power, bend, bays, oldW, oldD] = profiles[id];
  const width = prior ? oldW : w,
    depth = prior ? oldD : d;
  const rows = Array.from({ length: depth + 1 }, (_, i) => {
    const v = (i - depth / 2) / (depth / 2);
    const swell = Math.sin((Math.PI * v * bays) / 2) ** 2;
    const half =
      (width / 2) * (1 - v * v) ** power * (1 - swell * (power * 0.37));
    const mid =
      Math.min(half, width / 2 - half) *
      (bend * Math.sin(v * 4) + 0.31 * Math.sin(7 * v + bays));
    return [Math.floor(mid - half), Math.ceil(mid + half)];
  });
  const coast = rows
    .map(([x], j) => [x, j - depth / 2])
    .concat(rows.map(([, x], j) => [x, j - depth / 2]).reverse());
  return {
    width,
    depth,
    rows,
    coast,
    radius: Math.max(...coast.map(([x, z]) => Math.hypot(x, z))),
  };
}
export const areas = Object.fromEntries(
  allPlaces.map((l) => [l.id, outline(l.id)]),
);
const previous = new Map<string, ReturnType<typeof outline>>();
export function previousArea(id: string) {
  let entry = previous.get(id);
  if (!entry) {
    entry = outline(id, true);
    previous.set(id, entry);
  }
  return entry;
}
export function inside(x: number, z: number, prior = false) {
  for (const l of allPlaces) {
    const dx = (x - l.anchorX) / 1000,
      dz = (z - l.anchorZ) / 1000;
    if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue;
    const a = prior ? previousArea(l.id) : areas[l.id],
      range = a.rows[dz + a.depth / 2];
    return !!range && dx >= range[0] && dx <= range[1];
  }
  return false;
}
