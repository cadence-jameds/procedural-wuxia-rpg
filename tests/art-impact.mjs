import { sample } from "../tools/rc4-arena.mjs";
import { repertoire, family } from "../src/content/scrolls.ts";
import { moves51, art } from "../src/content/data.ts";
import { fight } from "../src/sim/combat.ts";
import { stance } from "../src/sim/momentum.ts";
export function impact(id) {
  const m = moves51[id],
    key = m.artId,
    f = family(key),
    sword = art[key].weaponTypes.includes("sword");
  for (let z = 0; z < 15; z++) {
    const s = sample(8 + (f % 3), z, "C", 100, sword ? 1 : 0);
    const a = s.player;
    a.arts[key] = { level: 100, xp: 0 };
    a.loadout.external = key;
    for (const k of repertoire[key]) s.book.river.weights[k] = k === id ? 3 : 0;
    s.book.river.road.speed = 1;
    const events = [];
    for (let i = 0; i < 110 && s.activeCombat; i++) {
      s.activeTick++;
      const fx = fight(s);
      events.push(...fx);
      const h = fx.find(
        (e) =>
          e.type === "HitResolved" &&
          e.actorId === a.id &&
          e.moveId === id &&
          e.result !== "cancel",
      );
      if (h?.appliedDamage && s.activeCombat)
        return {
          s,
          events: events.filter((e) => e.tick >= s.activeTick - 9),
          h,
        };
    }
  }
  throw Error(id);
}
if (import.meta.main)
  for (const id of Object.values(repertoire).flat()) {
    try {
      console.log(impact(id).h.moveId);
    } catch (e) {
      console.error(e.message);
    }
  }
