import { seed } from "../core/math.ts";
import type { GameSave } from "../content/types.ts";
import { foes51 } from "./wild.ts";
import { anchor } from "../world/world.ts";
export function wander(s: GameSave) {
  const j = s.book?.river,
    p = s.player,
    t = s.activeTick;
  if (!j?.change || s.activeCombat) return [];
  const at = anchor(p.locationId);
  return foes51
    .filter((a) => a.place === p.locationId)
    .flatMap((a, i) => {
      const z = seed(s.worldSeed, a.id),
        k = (t + (z % 1800)) % 1800,
        unlocked =
          !a.elite ||
          foes51.some(
            (b) =>
              b.place === a.place &&
              (a.master ? b.elite && !b.master : !b.elite) &&
              j.kills[b.id],
          );
      const hunt = j.road?.mission;
      const needed =
        hunt && !hunt.done && !hunt.failed && [7, 10].includes(hunt.n);
      if (
        !unlocked ||
        j.cool[a.id] > t ||
        (k >= 1600 && a.id !== j.errand && !needed)
      )
        return [];
      const move = k < 400 || (k >= 850 && k < 1250),
        angle =
          i *
            ((Math.PI * 2) /
              foes51.filter((a) => a.place === p.locationId).length) +
          0.65 +
          (z % 9) / 40,
        travel = Math.min(1, k / 400, Math.max(0, (1250 - k) / 400)),
        r = 3400 + travel * 1500;
      const activity = move
        ? k > 800 && j.road
          ? "返回據點"
          : "巡行"
        : k < 850
          ? ["採集", "修煉", "歇腳", "交談", "切磋"][z % (j.road ? 5 : 4)]
          : "守望";
      return [
        {
          ...a,
          activity,
          xMm: at.xMm + Math.round(Math.cos(angle) * r),
          zMm: at.zMm + Math.round(Math.sin(angle) * r),
          angle: angle + (k > 800 ? Math.PI : 0),
          robe: [0x35514b, 0x743c2d, 0x524d64][a.master ? 2 : a.elite ? 1 : 0],
          waiting: !move,
          phase: move ? Math.sin(k * 0.4) : 0,
        },
      ];
    });
}
