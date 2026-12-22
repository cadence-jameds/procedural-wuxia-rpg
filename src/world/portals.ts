import { sites, siteAt } from "../content/gates.ts";
import { atlas as areas } from "./regions.ts";
import { oldLoc, wanderers } from "../content/north.ts";
import { loc, check } from "../content/data.ts";
import type { GameSave, ActorState } from "../content/types.ts";
import { anchor, distance2, go, point, walk, map, route } from "./world.ts";

export const reach = 760;
// Direction and adjacency are independent of legacy global coordinates.
const pairs: [string, string, number, number][] = [
  ["qingxi", "school", 0, 1],
  ["qingxi", "bamboo", 1, 0],
  ["qingxi", "market", 0, -1],
  ["market", "valley", -1, 0],
  ["market", "ferry", 1, 0],
  ["market", "summit", 0, -1],
  ["valley", "cavern", 0, -1],
  ["ferry", "ridge", 0, -1],
  ["cavern", "summit", 1, 0],
  ["summit", "ridge", 1, 0],
];
export type Portal = {
  id: string;
  xMm: number;
  zMm: number;
  direction: string;
};
const network = new Map<string, Portal[]>();
function link(from: string, to: string, x: number, z: number) {
  const id = "loc." + from,
    home = loc[id],
    exits = network.get(id) ?? [];
  let d = 0;
  if (x && z) {
    const a = areas[id];
    for (let n = 1; n <= a.depth / 2; n++) {
      const [left, right] = a.rows[a.depth / 2 + z * n];
      if (x * n < left || x * n > right) break;
      d = n - 2;
    }
  }
  exits.push({
    id: "loc." + to,
    xMm: home.anchorX + x * (d || areas[id].width / 2 - 2) * 1000,
    zMm: home.anchorZ + z * (d || areas[id].depth / 2 - 2) * 1000,
    direction: d
      ? x > 0
        ? "東南"
        : "西北"
      : x
        ? x > 0
          ? "東"
          : "西"
        : z > 0
          ? "南"
          : "北",
  });
  network.set(id, exits);
}
for (const [a, b, x, z] of pairs) {
  link(a, b, x, z);
  link(b, a, -x, -z);
}
// Preserve the nine-place network for the P4 simulation and golden fixtures.
const original = new Map([...network].map(([k, v]) => [k, v.slice()]));
export const portals = (id: string) => original.get(id) ?? [];
for (const t of sites) {
  const x = t.clan.id === "plum" ? -1 : 1,
    z = t.clan.id === "reed" ? 1 : 0,
    from = t.from.slice(4);
  link(from, t.code, x, z);
  link(t.code, from, -x, -z);
}
export const exits = (id: string) => network.get(id) ?? [];
export function itinerary(from: string, to: string) {
  const queue: { id: string; via: Portal[] }[] = [{ id: from, via: [] }],
    seen = new Set([from]);
  for (const { id, via } of queue) {
    if (id === to) return via;
    for (const gate of exits(id)) {
      if (seen.has(gate.id)) continue;
      seen.add(gate.id);
      queue.push({ id: gate.id, via: [...via, gate] });
    }
  }
  return [];
}
export function guideTo(s: GameSave, a: ActorState, destination: string) {
  const gate = itinerary(a.locationId, destination)[0];
  check(gate, "沒有通往此地的傳送點");
  go(s, a, point(gate.xMm, gate.zMm));
  if (a === s.player) s.book!.destination = destination;
}
// Only foreground locomotion can cross a threshold. One crossing per tick.
// Stopping near a gate, entering combat or restoring an idle save cannot fire it.
export function advance(s: GameSave, a: ActorState, destination?: string) {
  const m = s.movement[a.id];
  if (!m) return false;
  // Guided travel uses light steps along the real path. Free movement is unchanged.
  walk(
    s,
    a,
    destination && destination !== a.locationId && a === s.player
      ? 40000
      : undefined,
  );
  if (!s.book) return false;
  const gate = (s.book.gates ? exits : portals)(a.locationId).find(
    (g) =>
      distance2(g, a) <= reach ** 2 &&
      (!destination || (m.targetX === g.xMm && m.targetZ === g.zMm)),
  );
  if (!gate) return false;
  delete s.movement[a.id];
  Object.assign(a, anchor(gate.id), { locationId: gate.id });
  if (a !== s.player) s.npcStates[a.id].logicLocationId = gate.id;
  if (destination && destination !== gate.id) guideTo(s, a, destination);
  return true;
}

export function lodging(id: string, place: string) {
  const [x, z] = [
    [-22, 0],
    [20, 0],
    [0, 16],
  ][wanderers.indexOf(id)];
  return point(loc[place].anchorX + x * 1000, loc[place].anchorZ + z * 1000);
}
// Called after checksum verification. Older v2 snapshots may be mid-road.
export function settleLegacyRoutes(s: GameSave) {
  const old = !s.book!.atlas;
  const relocate = old || s.book!.atlas === 2;
  const resize = s.book!.atlas !== 4;
  s.book!.atlas = 4;
  const world = map(s);
  for (const a of [s.player, ...Object.values(s.actors)]) {
    const m = s.movement[a.id];
    // Old northern centres were just 48–54 m apart. Translate paths as a unit.
    const prev = oldLoc[a.locationId] ?? loc[a.locationId],
      home = loc[a.locationId];
    const dx = home.anchorX - prev.anchorX,
      dz = home.anchorZ - prev.anchorZ;
    const onRoad =
      old && distance2(a, point(prev.anchorX, prev.anchorZ)) > 21800 ** 2;
    if (old) {
      a.xMm += dx;
      a.zMm += dz;
      if (m) {
        m.targetX += dx;
        m.targetZ += dz;
        for (const pt of m.path) {
          pt.xMm += dx;
          pt.zMm += dz;
        }
      }
    }
    if (resize && !onRoad) {
      const displaced = !world.walkable(a.xMm, a.zMm);
      if (displaced) Object.assign(a, anchor(a.locationId));
      const dest =
        a === s.player ? s.book!.destination : s.npcStates[a.id].goalId;
      if (
        m &&
        dest &&
        dest !== a.locationId &&
        itinerary(a.locationId, dest).length
      ) {
        // A formerly reachable corner can become isolated by a narrower bank.
        if (!route(s, a, itinerary(a.locationId, dest)[0]))
          Object.assign(a, anchor(a.locationId));
        guideTo(s, a, dest);
        continue;
      }
      if (displaced) {
        delete s.movement[a.id];
        if (a === s.player) delete s.book!.destination;
      }
      if (
        relocate &&
        wanderers.includes(a.id) &&
        !s.activeCombat?.actorIds.includes(a.id)
      ) {
        Object.assign(a, lodging(a.id, a.locationId));
        delete s.movement[a.id];
        continue;
      }
      if (
        relocate &&
        a.id === "npc.merchant" &&
        !s.activeCombat?.actorIds.includes(a.id)
      ) {
        Object.assign(a, point(-15000, 0));
        delete s.movement[a.id];
        continue;
      }
    }
    const stranded = onRoad || !world.walkable(a.xMm, a.zMm);
    if (stranded) Object.assign(a, anchor(a.locationId));
    if (
      stranded ||
      m?.path.some(
        (p) =>
          !world.walkable(p.xMm, p.zMm) ||
          (old && distance2(p, anchor(a.locationId)) > 21800 ** 2),
      )
    ) {
      delete s.movement[a.id];
      if (a === s.player) delete s.book!.destination;
      else if (s.npcStates[a.id].activity === "travel") {
        s.npcStates[a.id].activity = "idle";
        s.npcStates[a.id].goalId = null;
      }
    }
  }
  return s;
}
