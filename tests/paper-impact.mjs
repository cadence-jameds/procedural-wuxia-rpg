import { sample } from "../tools/rc4-arena.mjs";
import { repertoire, family } from "../src/content/scrolls.ts";
import { art, moves51 } from "../src/content/data.ts";
import { step } from "../src/sim/game.ts";
import { snapshot } from "../src/sim/study.ts";
import { pack, unpack } from "../src/persistence/save.ts";
// Find a genuine cast and issue an importable checkpoint one step before impact.
export async function takes(id) {
  const m = moves51[id],
    key = m.artId,
    f = family(key);
  let fail = "";
  for (let z = 0; z < 18; z++) {
    const s = sample(
      8 + (f % 3),
      z,
      "C",
      100,
      art[key].weaponTypes.includes("sword") ? 1 : 0,
    );
    const a = s.player;
    a.arts[key] = { level: 100, xp: 0 };
    a.loadout.external = key;
    for (const k of repertoire[key]) s.book.river.weights[k] = k === id ? 3 : 0;
    s.book.river.road.speed = 1;
    snapshot(s);
    for (let i = 0; i < 90 && s.activeCombat; i++) {
      const before = structuredClone(s);
      const h = step(s).events.find(
        (e) =>
          e.type === "HitResolved" &&
          e.actorId === a.id &&
          e.moveId === id &&
          e.appliedDamage > 0,
      );
      if (h && s.activeCombat) {
        try {
          const data = await unpack(await pack(before));
          const hit = step(data).events.find(
            (e) =>
              e.type === "HitResolved" &&
              e.actionId === h.actionId &&
              e.moveId === id &&
              e.appliedDamage === h.appliedDamage,
          );
          if (hit) return { before, h };
        } catch (e) {
          fail = e.message;
          break;
        }
      }
    }
  }
  throw Error(id + " " + fail);
}
if (import.meta.main)
  for (const id of Object.values(repertoire).flat())
    try {
      console.log((await takes(id)).h.moveId);
    } catch (e) {
      console.log("FAIL", e.message);
    }
