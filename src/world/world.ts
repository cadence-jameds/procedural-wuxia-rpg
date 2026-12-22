import { scarp } from "./relief.ts";
import { inside } from "./regions.ts";
import { allPlaces } from "../content/gates.ts";
import { oldPlaces, paths, north } from "../content/north.ts";
import { C, R, loc, check, npc } from "../content/data.ts";
import type { ActorState, GameSave } from "../content/types.ts";
import { clamp, seed, stats, next } from "../core/math.ts";
export type Point = { xMm: number; zMm: number };
export const point = (xMm: number, zMm: number) => ({ xMm, zMm });
export const anchor = (id: string) => point(loc[id].anchorX, loc[id].anchorZ);
export const distance2 = (a: Point, b: Point) =>
  (a.xMm - b.xMm) ** 2 + (a.zMm - b.zMm) ** 2;
export function nearest(p: Point, safe = false, old = false) {
  return (old ? oldPlaces : allPlaces)
    .filter((l) => !safe || l.safe)
    .sort(
      (a, b) =>
        distance2(p, point(a.anchorX, a.anchorZ)) -
          distance2(p, point(b.anchorX, b.anchorZ)) || (a.id < b.id ? -1 : 1),
    )[0];
}
const { floor, abs, min, max, round } = Math,
  w = R.world,
  Q = 10000;
const lerp = (a: number, b: number, t: number) => a + floor(((b - a) * t) / Q);
function smooth(t: number) {
  return floor((t * t * (3 * Q - 2 * t)) / (Q * Q));
}
export function terrain(world: string, x: number, z: number) {
  let y = 0;
  for (const [scale, amp] of [
    [160000, 8000],
    [50000, 3000],
    [12000, 800],
  ]) {
    const i = floor(x / scale),
      k = floor(z / scale);
    function grid(a: number, b: number) {
      return (
        floor(
          (seed(world, 1, "terrain", scale, String(a), String(b)) * 20000) /
            0xffffffff,
        ) - Q
      );
    }
    const fx = smooth(floor(((x - i * scale) * Q) / scale)),
      fz = smooth(floor(((z - k * scale) * Q) / scale));
    const row = (b: number) => lerp(grid(i, b), grid(i + 1, b), fx);
    y += floor((amp * lerp(row(k), row(k + 1), fz)) / Q);
  }
  return y;
}
// v1 connects two perpendicular roads. Keep continuous grading outside their reserved footprints.
function legacyClearance(x: number, z: number) {
  const d =
    min(
      Math.hypot(x - clamp(x, 0, 200000), z),
      Math.hypot(z - clamp(z, 0, 200000), x),
    ) - 2500;
  return floor(
    min(
      d,
      ...(z < 0
        ? paths.map(
            ([x1, z1, x2, z2]) =>
              Math.hypot(
                x - clamp(x, x1 * 1000, x2 * 1000),
                z - clamp(z, Math.min(z1, z2) * 1000, Math.max(z1, z2) * 1000),
              ) - 2500,
          )
        : []),
      ...oldPlaces.map((l) => Math.hypot(x - l.anchorX, z - l.anchorZ) - 8000),
    ),
  );
}

// The compact atlas is read only when validating a pre-RC6 snapshot.
type Layout = boolean | "compact";
export function clearance(x: number, z: number, layout: Layout = true) {
  let d = Infinity;
  for (const l of layout === "compact" ? oldPlaces : allPlaces)
    d = min(d, (x - l.anchorX) ** 2 + (z - l.anchorZ) ** 2);
  return floor(Math.sqrt(d)) - 9500;
}
export function height(
  world: string,
  x: number,
  z: number,
  regions: Layout = false,
) {
  const d = regions ? clearance(x, z, regions) : legacyClearance(x, z);
  if (d <= 0) return 0;
  const h = floor(
    (terrain(world, x, z) * smooth(min(Q, floor((d * Q) / 32000)))) / Q,
  );
  // Keep the full flank of each expanded area traversable, including dry ravines.
  return regions === true ? Math.trunc(h / 6) : h;
}
export type Prop = Point & { id: string; radius: number };
const encode = (n: number) => (n < 0 ? "n" + abs(n) : String(n));
export function generateChunk(
  world: string,
  version: number,
  x: number,
  z: number,
  regions: Layout = false,
) {
  check(version === 1, "未知地形版本");
  const props: Prop[] = [];
  for (let i = 0; i < 32; i++) {
    let n = seed(world, version, "prop", String(x), String(z), i);
    const a = x * w.chunkMm + (n % w.chunkMm),
      b = z * w.chunkMm + (next(n) % w.chunkMm),
      radius = 400 + (next(next(n)) % 600);
    if (
      (regions ? clearance(a, b, regions) : legacyClearance(a, b)) <
      radius + 1000
    )
      continue;
    if (
      regions === true &&
      allPlaces.some(
        (l) =>
          abs(a - l.anchorX) <= 63000 &&
          abs(b - l.anchorZ) <= 63000 &&
          (min(abs(a - l.anchorX), abs(b - l.anchorZ)) < 2500 ||
            ((l.id === "loc.market" || l.id.startsWith("loc.reed")) &&
              abs(a - l.anchorX - (b - l.anchorZ)) < 4000)),
      )
    )
      continue;
    const y = height(world, a, b, regions);
    if (
      y < -2500 ||
      abs(y - height(world, a + 1000, b, regions)) > 500 ||
      abs(y - height(world, a, b + 1000, regions)) > 500
    )
      continue;
    props.push({
      id: ["prop", encode(x), encode(z), i].join("."),
      xMm: a,
      zMm: b,
      radius,
    });
  }
  return props;
}
const lots = (places: typeof allPlaces) =>
  places
    .filter((l) => l.safe && l.kind !== "valley" && l.kind !== "ferry")
    .flatMap((l) => [
      point(l.anchorX - 5500, l.anchorZ - 5500),
      point(l.anchorX + 5500, l.anchorZ - 5500),
    ]);
const legacyBuildings = lots(oldPlaces);
// Coordinates relative to the local square, shared by drawing, collision and compass.
const priorQuarters: Record<string, number[][]> = {
  "loc.qingxi": [
    [5.5, -5.5],
    [-26, -13],
    [-32, -11],
    [-37, -7],
    [27, 10],
    [25, 16],
  ],
  "loc.school": [
    [8, -7],
    [-8, -7],
    [-9, -29],
    [-3.5, -29],
    [3.5, -29],
    [9, -29],
    [-12, 31],
    [12, 31],
  ],
  "loc.market": [
    [-11, -6],
    [11, -6],
    ...[-39, -33, -27, 27, 33, 39].flatMap((x) => [
      [x, -5],
      [x, 6],
    ]),
  ],
};
const quarters = {
  ...priorQuarters,
  "loc.qingxi": [
    [5.5, -5.5],
    [-13, -9],
    [-19, -8],
    [-25, -6],
    [21, 7],
    [15, 12],
  ],
  "loc.school": [
    [8, -7],
    [-8, -7],
    [-14, -7],
    [14, -7],
    [-10, 9],
    [10, 9],
  ],
};
const arrange = (quarters: typeof priorQuarters) =>
  allPlaces.flatMap((l) =>
    (quarters[l.id] ?? []).map(([x, z]) => ({
      ...point(l.anchorX + x * 1000, l.anchorZ + z * 1000),
      right: x > 0,
    })),
  );
export const buildings = arrange(quarters);
const priorBuildings = arrange(priorQuarters);
export function worldMap(
  world: string,
  regions: Layout = false,
  prior = false,
) {
  const chunks = new Map<string, Prop[]>(),
    cells = new Map<number, boolean>();
  function chunk(x: number, z: number) {
    const key = x + "," + z,
      v = chunks.get(key) ?? generateChunk(world, 1, x, z, regions);
    chunks.delete(key);
    chunks.set(key, v);
    if (chunks.size > 25) chunks.delete(chunks.keys().next().value!);
    return v;
  }
  function nearby(x: number, z: number, range: number) {
    const list: Prop[] = [];
    for (
      let i = floor((x - range) / w.chunkMm);
      i <= floor((x + range) / w.chunkMm);
      i++
    )
      for (
        let k = floor((z - range) / w.chunkMm);
        k <= floor((z + range) / w.chunkMm);
        k++
      )
        list.push(...chunk(i, k));
    return list;
  }
  function open(x: number, z: number) {
    const d = regions ? clearance(x, z, regions) : legacyClearance(x, z);
    if (
      regions === true
        ? !inside(x, z, prior)
        : d > (regions === "compact" ? 11500 : 8500)
    )
      return false;
    if (
      (regions === true
        ? prior
          ? priorBuildings
          : buildings
        : legacyBuildings
      ).some(
        (p) =>
          abs(x - p.xMm) <= 2400 + w.collisionRadiusMm &&
          abs(z - p.zMm) <= 1600 + w.collisionRadiusMm,
      )
    )
      return false;
    if (d <= 0) return true;
    const y = height(world, x, z, regions);
    return (
      y >= -2500 &&
      abs(y - height(world, x + 1000, z, regions)) <= 500 &&
      abs(y - height(world, x, z + 1000, regions)) <= 500 &&
      !nearby(x, z, 1800).some(
        (p) =>
          distance2(point(x, z), p) <=
          (p.radius + w.collisionRadiusMm + 500) ** 2,
      )
    );
  }
  function walkable(x: number, z: number) {
    x = round(x / 1000);
    z = round(z / 1000);
    if (
      regions
        ? x < -860 || z < -460 || x > 860 || z > 444
        : x < -76 || z < -122 || x > 222 || z > 222
    )
      return false;
    const k = x * 1000 + z;
    if (!cells.has(k)) cells.set(k, open(x * 1000, z * 1000));
    return cells.get(k)!;
  }
  function passage(x: number, z: number) {
    return (
      walkable(x, z) &&
      (regions !== true ||
        prior ||
        !allPlaces.some(
          (l) =>
            Math.abs(x - l.anchorX) < 16000 &&
            Math.abs(z - l.anchorZ) < 19000 &&
            scarp(
              l.id.slice(4),
              round((x - l.anchorX) / 1000),
              round((z - l.anchorZ) / 1000),
            ),
        ))
    );
  }
  // Old RC4 actors and already issued paths may occupy a newly painted spur.
  return { chunk, nearby, walkable: passage, legacyCell: walkable };
}
let cached: ReturnType<typeof worldMap>, key: string;
export function map(
  s: GameSave,
  regions: Layout = !s.book ? false : s.book.atlas ? true : "compact",
) {
  const prior =
    regions === true && (s.book?.atlas === 2 || s.book?.atlas === 3);
  const version = regions + ":" + prior + ":" + s.worldSeed;
  if (!cached || key !== version) {
    key = version;
    cached = worldMap(s.worldSeed, regions, prior);
  }
  return cached;
}
const directions = [
  [1000, 0],
  [-1000, 0],
  [0, 1000],
  [0, -1000],
];
const snap = (n: number) => round(n / 1000) * 1000;
type Node = Point & { g: number; f: number; parent?: Node };
export function route(s: GameSave, from: Point, to: Point) {
  const grid = map(s);
  const walkable = grid.walkable;
  const leaving = !walkable(from.xMm, from.zMm);
  if (
    !walkable(to.xMm, to.zMm) ||
    (s.book && nearest(from).id !== nearest(to).id)
  )
    return null;
  const tx = snap(to.xMm),
    tz = snap(to.zMm);
  const queue: Node[] = [],
    best = new Map<string, number>();
  function add(x: number, z: number, g: number, parent?: Node) {
    const k = x + "," + z;
    if (
      (best.get(k) ?? Infinity) <= g ||
      (!walkable(x, z) &&
        !(
          leaving &&
          grid.legacyCell(x, z) &&
          (!parent || !walkable(parent.xMm, parent.zMm))
        ))
    )
      return;
    best.set(k, g);
    queue.push({ ...point(x, z), g, f: g + abs(tx - x) + abs(tz - z), parent });
  }
  add(snap(from.xMm), snap(from.zMm), 0);
  while (queue.length) {
    queue.sort(
      (a, b) => b.f - a.f || a.g - b.g || b.xMm - a.xMm || b.zMm - a.zMm,
    );
    const n = queue.pop()!;
    if (n.xMm === tx && n.zMm === tz) {
      const path = [point(to.xMm, to.zMm)];
      for (let p: Node | undefined = n; p?.parent; p = p.parent)
        path.push(point(p.xMm, p.zMm));
      return path.reverse();
    }
    for (const [x, z] of directions) add(n.xMm + x, n.zMm + z, n.g + 1000, n);
  }
  return null;
}
export function go(s: GameSave, a: ActorState, to: Point) {
  // A legacy save can start within a new footprint. Allow successive short
  // keyboard or joystick steps until the actor is outside, just as for stride.
  const grid = map(s);
  const walkable = grid.walkable(a.xMm, a.zMm) ? grid.walkable : grid.legacyCell;
  const path =
    distance2(a, to) < 500 ** 2
      ? walkable(a.xMm, to.zMm) &&
        walkable(to.xMm, a.zMm) &&
        walkable(to.xMm, to.zMm)
        ? [point(to.xMm, to.zMm)]
        : null
      : route(s, a, to);
  check(path, "此處無路可通");
  s.movement[a.id] = {
    targetX: to.xMm,
    targetZ: to.zMm,
    carryMm: s.movement[a.id]?.carryMm ?? 0,
    path,
    nextWaypoint: 0,
  };
}
export function stride(
  s: GameSave,
  a: ActorState,
  target: Point,
  mm: number,
  planned = false,
) {
  const dx = target.xMm - a.xMm,
    dz = target.zMm - a.zMm,
    d = max(mm, Math.ceil(Math.hypot(dx, dz)));
  const x = a.xMm + Math.trunc((dx * mm) / d),
    z = a.zMm + Math.trunc((dz * mm) / d);
  const grid = map(s);
  const walkable =
    planned || !grid.walkable(a.xMm, a.zMm) ? grid.legacyCell : grid.walkable;
  const okZ = walkable(a.xMm, z);
  if (walkable(x, a.zMm)) a.xMm = x;
  if (okZ && walkable(a.xMm, z)) a.zMm = z;
  if (!s.book && a === s.player && !s.activeCombat)
    a.locationId = nearest(a).id;
}
export function walk(s: GameSave, a: ActorState, pace?: number) {
  const m = s.movement[a.id];
  if (!m) return;
  const speed = (pace ?? stats(s, a).speed) + m.carryMm;
  m.carryMm = speed % R.tickHz;
  let left = floor(speed / R.tickHz);
  while (left > 0 && m.nextWaypoint < m.path.length) {
    const dest = m.path[m.nextWaypoint],
      d = Math.ceil(Math.sqrt(distance2(a, dest)));
    stride(s, a, dest, left, true);
    if (distance2(a, dest) > 0) break;
    left -= d;
    m.nextWaypoint++;
  }
  if (m.nextWaypoint >= m.path.length) delete s.movement[a.id];
}
export function present(s: GameSave, id: string) {
  if (id.startsWith("wild.") && s.book?.river?.duel?.id !== id) return false;
  return (
    !!s.actors[id]?.alive &&
    (id !== "npc.merchant" || s.regionEvents.visitor?.actorId === id)
  );
}
// Keep residents in speaking distance of a new arrival. Wanderers use living().
const locals = [...C.npcs, ...north.map((l) => npc[l.npcIds[0]])];
const circuits = {
  patrol: [
    [2, -1],
    [2, 1],
    [1, 1],
    [1, -1],
  ],
  work: [
    [1, -1],
    [1, -2],
    [-1, -2],
    [-1, -1],
    [-2, -1],
    [-2, 0],
    [-1, 0],
    [-1, 1],
    [1, 1],
    [2, 1],
    [2, -1],
  ],
  teach: [
    [2, 0],
    [2, -1],
    [1, -1],
    [1, 1],
    [2, 1],
  ],
  shop: [
    [-15, 0],
    [-20, 0],
    [-18, 0],
  ],
};
export function schedule(s: GameSave, talking?: string) {
  const tick = s.activeTick,
    period = floor((tick % w.dayTicks) / (w.dayTicks / 4));
  for (const n of s.book ? locals : C.npcs) {
    const a = s.actors[n.id],
      state = s.npcStates[n.id];
    if (
      !present(s, a.id) ||
      s.activeCombat?.actorIds.includes(a.id) ||
      talking === a.id
    )
      continue;
    if (s.book) {
      const pace = n.hostile ? 1750 : 1250;
      if (
        !s.movement[a.id] &&
        (tick >= state.nextDecisionTick || talking === "travel." + a.locationId)
      ) {
        const near = distance2(a, s.player) <= w.nearRadiusMm ** 2;
        if (!near && n.role !== "merchant") {
          state.nextDecisionTick = tick + w.farDecisionTicks;
          continue;
        }
        const role = n.hostile
          ? "patrol"
          : n.role === "master"
            ? "teach"
            : n.role === "merchant"
              ? "shop"
              : "work";
        const stops = circuits[role],
          home = anchor(a.locationId);
        const here = stops.findIndex(
          ([x, z]) =>
            a.xMm === home.xMm + x * 1000 && a.zMm === home.zMm + z * 1000,
        );
        const [x, z] = stops[(here + 1) % stops.length];
        const goal = point(home.xMm + x * 1000, home.zMm + z * 1000);
        state.activity = period === 3 && !n.hostile ? "rest" : role;
        state.nextDecisionTick =
          tick +
          Math.ceil((Math.sqrt(distance2(a, goal)) * R.tickHz) / pace) +
          (period === 3 ? 97 : 17) +
          (seed(s.worldSeed, n.id, tick) % 23);
        go(s, a, goal);
      }
      walk(s, a, pace);
      continue;
    }
    if (tick >= state.nextDecisionTick) {
      const near = distance2(a, s.player) <= w.nearRadiusMm ** 2;
      state.nextDecisionTick =
        tick + (near ? w.nearDecisionTicks : w.farDecisionTicks);
      state.activity = n.hostile
        ? period === 3
          ? "idle"
          : "patrol"
        : period === 3
          ? "rest"
          : period === 2
            ? "idle"
            : n.role === "master"
              ? "teach"
              : n.role === "merchant"
                ? "shop"
                : "work";
      const home = anchor(a.locationId),
        target = point(
          home.xMm + (n.role === "merchant" ? -1800 : 1800),
          home.zMm + (period % 2 ? 1000 : -1000),
        );
      if (
        !s.movement[a.id] &&
        distance2(a, target) > 0 &&
        distance2(a, s.player) > 2500 ** 2
      )
        go(s, a, target);
    }
    walk(s, a);
  }
}
