import { allPlaces } from "../content/north.ts";
// Full spans in metres, shore taper, bend, and number of side inlets.
// Cross-sections are computed once at the same 1 m resolution as pathfinding.
const profiles: Record<string, number[]> = {
  "loc.qingxi": [120, 84, 0.52, 0.25, 3],
  "loc.school": [88, 120, 0.28, -0.12, 2],
  "loc.bamboo": [68, 120, 0.56, 0.44, 4],
  "loc.market": [120, 70, 0.24, -0.21, 2],
  "loc.ferry": [120, 48, 0.62, 0.22, 3],
  "loc.valley": [60, 120, 0.63, -0.53, 3],
  "loc.ridge": [120, 56, 0.55, 0.32, 5],
  "loc.cavern": [74, 120, 0.42, 0.33, 6],
  "loc.summit": [120, 108, 0.51, -0.17, 4],
};
function outline(id: string) {
  const [width, depth, power, bend, bays] = profiles[id];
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
  return { width, depth, rows, coast };
}
export const areas = Object.fromEntries(
  allPlaces.map((l) => [l.id, outline(l.id)]),
);
export function inside(x: number, z: number) {
  for (const l of allPlaces) {
    const dx = (x - l.anchorX) / 1000,
      dz = (z - l.anchorZ) / 1000;
    if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue;
    const a = areas[l.id],
      range = a.rows[dz + a.depth / 2];
    return !!range && dx >= range[0] && dx <= range[1];
  }
  return false;
}
