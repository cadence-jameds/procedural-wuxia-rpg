import { check, fresh, npc, R } from "../content/data.ts";
import { sites, siteAt } from "../content/gates.ts";
import type { GameSave } from "../content/types.ts";
import { distance2 } from "../world/world.ts";

export function openGates(s: GameSave) {
  const b = s.book!;
  if (b.gates) return s;
  b.gates = { seen: [], found: [], pins: true };
  const base = fresh();
  for (const t of sites)
    for (const [j, id] of t.npcIds.entries()) {
      const inventoryId = "inventory." + id;
      s.actors[id] = {
        ...structuredClone(base.actors["npc.master"]),
        id,
        name: npc[id].name,
        templateId: id,
        inventoryId,
        locationId: t.id,
        ...t.stops[j],
      };
      s.inventories[inventoryId] = { id: inventoryId, silver: 0, items: [] };
      s.npcStates[id] = {
        actorId: id,
        logicLocationId: t.id,
        activity: "idle",
        nextDecisionTick: 0,
        relations: {},
        goalId: null,
        worldEventFlags: [],
      };
    }
  return s;
}
export function validateVisits(s: GameSave) {
  const g = s.book?.gates;
  if (!g) {
    check(
      !siteAt(s.player.locationId) && !siteAt(s.book?.destination ?? ""),
      "未知門庭",
    );
    return;
  }
  const keys = (a: string[], valid: string[]) =>
    Array.isArray(a) &&
    new Set(a).size === a.length &&
    a.every((x) => valid.includes(x));
  check(
    Object.keys(g).sort().join() === "found,pins,seen" &&
      typeof g.pins === "boolean" &&
      keys(
        g.seen,
        sites.map((t) => t.id),
      ) &&
      keys(
        g.found,
        sites
          .filter((t) => g.seen.includes(t.id))
          .flatMap((t) => t.relics.map((r) => r.id)),
      ) &&
      (!siteAt(s.player.locationId) || g.seen.includes(s.player.locationId)) &&
      sites.every(
        (t) => !t.stage || !g.seen.includes(t.id) || g.seen.includes(t.from),
      ),
    "門庭足跡有誤",
  );
}
export function discover(s: GameSave) {
  const t = siteAt(s.player.locationId),
    g = s.book?.gates;
  if (t && g && !g.seen.includes(t.id)) g.seen.push(t.id);
}
export function survey(s: GameSave, id: string) {
  const g = s.book?.gates,
    t = siteAt(s.player.locationId);
  check(g, "未開啟訪門");
  if (id === "p5.pins") {
    g.pins = !g.pins;
    return;
  }
  const r = t?.relics.find((r) => r.id === id);
  check(
    t && r && distance2(s.player, r) <= R.world.interactionRangeMm ** 2,
    "請走近再查看",
  );
  if (!g.found.includes(id)) {
    g.found.push(id);
    const count = t.relics.filter((o) => g.found.includes(o.id)).length;
    s.book!.letters.unshift(t.name + " · " + r.name + "　已查 " + count + "/3");
    s.book!.letters.length = Math.min(s.book!.letters.length, 18);
  }
}
