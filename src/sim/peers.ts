import type { GameSave } from "../content/types.ts";
import { stats, seed, bag } from "../core/math.ts";
import { art, R } from "../content/data.ts";
import { limits, ranks } from "../content/jiang.ts";
import { faculty, house } from "./school.ts";
import { day } from "./river.ts";
import { cost } from "./study.ts";

export function power(s: GameSave, id: string) {
  const a = id === s.player.id ? s.player : s.actors[id],
    v = stats(s, a);
  return (
    v.atk * 2 +
    v.defense +
    v.evasion +
    v.accuracy +
    v.hp / 8 +
    v.mp / 12 +
    v.guard / 180
  );
}
export function estimate(s: GameSave, id: string) {
  const r = power(s, id) / power(s, s.player.id);
  return ["不足為懼", "略遜一籌", "旗鼓相當", "略勝一籌", "深不可測"][
    [0.65, 0.92, 1.09, 1.5].filter((x) => x < r).length
  ];
}
export function member(s: GameSave, id: string) {
  const j = s.book!.river!,
    roll = seed(s.worldSeed, id, j.generations[id] ?? 0);
  return {
    apt: 6 + (roll % 11),

    credit: 0,
    rank: 0,
    fame: 0,
    reserve: 0,
    master: "",
    pupil: "",
    vote: "",
    goal: "入門",
    activity: "習武",
    silver: 12 + (roll % 38),
    last: Math.floor(s.activeTick / 6000),
  };
}
export function enroll(s: GameSave, id: string, i: number, t: number) {
  const j = s.book!.river!,
    v = j.change!,
    a = s.actors[id],
    q = (v.peers[id] = member(s, id));
  if (t >= 0) {
    q.rank = [2, 4, 5, 6, 8, 8][t];
    q.credit = limits[q.rank];
    q.master = faculty(i)[t + 1] ?? "";
    q.pupil = faculty(i)[t - 1] ?? "";
    const keys = ["external", "internal", "lightness", "guard"] as const;
    for (const k of keys) {
      const chosen = Object.keys(a.arts)
        .filter(
          (x) =>
            art[x].category === k &&
            (k !== "external" ||
              art[x].weaponTypes.includes(
                a.equipped.weapon ? "sword" : "unarmed",
              )),
        )
        .sort((x, y) => a.arts[y].level - a.arts[x].level)[0];
      if (chosen) a.loadout[k] = chosen;
    }
  }
  q.vote = j.halls[i]?.leader ?? "";
  q.goal = q.rank >= 7 ? "角逐首席" : "請益晉階";
  return q;
}
export function develop(s: GameSave) {
  const j = s.book?.river,
    c = j?.change;
  if (!j || !c || s.activeTick % 6000) return;
  const slot = s.activeTick / 6000;
  j.halls.forEach((f, i) => {
    const v = f.path!,
      ids = faculty(i).concat(f.bench.map((d) => d.id));
    if (slot % 28 === 0 && f.bench.length) v.dispute = true;
    for (const [t, id] of ids.entries()) {
      const a = s.actors[id],
        q = c.peers[id] ?? enroll(s, id, i, -1);
      if (
        s.activeCombat?.actorIds.includes(id) ||
        (a.locationId !== s.player.locationId && slot % 4)
      )
        continue;
      // A sword instructor needs a real, bound weapon instance in their own inventory.
      if (t < 6 && i === 1 && !a.equipped.weapon) {
        const inv = bag(s, a),
          instanceId = "inst." + s.nextGlobalEventSeq++;
        inv.items.push({
          instanceId,
          templateId: "item.sword",
          quantity: 1,
          boundFlag: true,
          rolledModifiers: {},
        });
        a.equipped.weapon = instanceId;
        a.loadout.external = "art.reed";
      }
      for (let h = Math.max(q.last + 1, slot - 3); h <= slot; h++) {
        const roll = seed(s.worldSeed, h, id),
          k = roll % 6;
        q.activity = ["辦差", "請教", "修煉", "切磋", "辦差", "調息"][k];
        if (k === 0 || k === 4) {
          q.credit = Math.min(99999, q.credit + 30 + q.apt);
          q.reserve = Math.min(30, q.reserve + 3);
          q.rank = limits.filter((n) => n <= q.credit).length - 1;
        } else if (k === 5) {
          q.reserve = Math.min(30, q.reserve + 1);
        } else if (q.reserve) {
          q.reserve--;
          const keys = Object.values(a.loadout),
            skill = keys[t >= 6 ? v.direction : roll % 4] ?? keys[0]!,
            x = a.arts[skill];
          const cap = Math.min(
            art[skill].levelGate,
            75 + q.apt + (t < 6 ? t * 2 : 0),
          );
          if (x && x.level < cap) {
            const tutor = s.actors[q.master]?.arts[skill]?.level ?? 0;
            x.xp += Math.ceil(
              (cost(x.level) * (q.apt + (k === 1 && tutor > x.level ? 5 : 0))) /
                (55 + x.level * 2),
            );
            if (x.xp >= cost(x.level)) {
              x.level++;
              x.xp = 0;
            }
          }
          if (k === 3) {
            q.fame = Math.min(100, q.fame + 1);
            q.vote = ids[roll % ids.length];
          }
        }
        if (t >= 6 && !q.master && q.credit > 100) {
          q.master = ids[1];
          c.peers[ids[1]].pupil = id;
        }
      }
      q.last = slot;
    }
  });
}
export function standing(s: GameSave, id: string) {
  const q = s.book?.river?.change?.peers[id];
  return q
    ? `${ranks[q.rank]} · ${q.activity} · 資質 ${q.apt} · 貢獻 ${q.credit} · 聲望 ${q.fame} · ${q.goal} · 支持${s.actors[q.vote]?.name ?? s.player.name}`
    : "";
}
