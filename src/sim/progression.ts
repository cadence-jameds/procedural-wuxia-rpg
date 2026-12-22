import type { GameSave } from "../content/types.ts";
import { art, check } from "../content/data.ts";
import { limits, syllabus } from "../content/jiang.ts";
import { feeling } from "./bonds.ts";
import { cost, foundation, grant, potential } from "./study.ts";
import { member, enroll } from "./peers.ts";
import { faculty } from "./school.ts";
import { levelCap, grantCredit } from "./school.ts";
import { openRiver, day } from "./river.ts";
export const ledger = () => ({
  rank: 0,
  missions: 0,
  approval: 0,
  fame: 0,
  crisis: 0,
  exam: 0,
  fund: 0,
  nextJob: 0,
  fast: false,
  work: null as null | {
    n: number;
    start: number;
    distance: number;
    who: string;
    place: string;
    progress: number;
  },
  direction: 0,
  dispute: false,
  mandate: false,
  scandal: false,
  ballots: [] as string[],
});
export const changes = () => ({
  pending: {} as Record<number, number>,
  last: {} as Record<string, number>,
  spar: 0,
  season: -1,
  peers: {} as Record<string, ReturnType<typeof member>>,
  flow: {} as Record<string, import("./momentum.ts").Posture>,
  style: 0,
  memories: [] as string[],
});
// The previous generation remains playable only for in-flight encounters.
export function rc2(s: GameSave) {
  openRiver(s);
  const j = s.book?.river;
  if (j && !j.change && !s.activeCombat) {
    j.change = changes();
    for (const f of j.halls) {
      const i = j.halls.indexOf(f);
      faculty(i).forEach((id, t) => enroll(s, id, i, t));
      const rank = limits.filter((n) => n <= f.total).length - 1;
      f.path = {
        ...ledger(),
        rank,
        approval: f.tutor * 12,
        exam: Number(f.passed),
      };
    }
  }
  return s;
}
export function lesson(s: GameSave, teacher: string, id: string) {
  const p = s.player,
    a = p.arts[id],
    l = a?.level ?? 0,
    xp = a?.xp ?? 0,
    cap = levelCap(s, teacher, id),
    base = a ? foundation(s, id).level : 0,
    m = s.actors[teacher].arts[id]?.level ?? 0,
    bond = feeling(s, teacher),
    affinity = Math.max(-50, Math.min(50, bond.trust + bond.favor / 2)),
    difficulty = syllabus.some((r) => r[1] === id)
      ? 1.18
      : syllabus.some((r) => r.includes(id))
        ? 1.08
        : 1,
    point =
      (5 + Math.floor((p.attributes.insight + Math.floor(l / 4)) / 4)) * 2,
    normal = (5 + Math.floor((10 + Math.floor(l / 4)) / 4)) * 2,
    units = [3.5, 12, 29, 53, 94, 144, 213, 310, 450, 699][
      Math.min(9, Math.floor(l / 10))
    ],
    rate = Math.max(
      1,
      Math.round(
        ((((cost(l) / units) * point) / normal) *
          (1 +
            Math.min(20, m - l) / 200 +
            affinity / 500 +
            Math.min(15, base - l) / 100)) /
          difficulty,
      ),
    ),
    price = l ? 1 + Math.floor(l / 10) : Math.ceil(3 * difficulty),
    need = cost(l) - xp,
    spend = l ? Math.min(price, Math.ceil(need / rate)) : price,
    gain = l ? Math.min(need, rate * spend) : 0,
    reason =
      bond.hate >= 30
        ? "師徒失和"
        : l >= cap
          ? "已達師授上限"
          : !s.book!.heir && /^art\.(tide|reed|plum)$/.test(id)
            ? "先完成兩封急信並領真傳"
            : s.book!.study!.potential < spend
              ? "潛能不足"
              : "";
  return {
    l,
    cap,
    spend,
    gain,
    reason,
    rate,
    count: Math.ceil(need / rate),
    detail: `${art[id].name} · ${l} 級　${xp}／${cost(l)} · 上限 ${cap}。耗 ${spend} 潛能，${l ? "熟練 +" + gain : "初習入門"}。${reason}`,
  };
}
export function instruct(s: GameSave, teacher: string, id: string, up = false) {
  const q = lesson(s, teacher, id),
    v = s.book!.study!,
    n = up && q.l ? q.count : q.spend;
  check(!q.reason, q.reason);
  check(v.potential >= n, "潛能不足");
  v.potential -= n;
  if (!q.l) s.player.arts[id] = { level: 1, xp: 0 };
  else grant(s, id, Math.min(n * q.rate, cost(q.l) - s.player.arts[id].xp));
  return n;
}
export const rewardBand = (total: number) =>
  limits.filter((x) => x <= total).length - 1;
export const contribution = [875, 438, 146, 195, 97, 109, 88, 61, 55];
export function patrol(s: GameSave, i: number) {
  const f = s.book!.river!.halls[i],
    v = f.path!,
    earned =
      Math.floor(contribution[rewardBand(f.total)] * 0.12) * (f.posted ? 2 : 1);
  grantCredit(f, earned);
  f.next = s.activeTick + 6000;
  potential(s, 1);
  return earned;
}
export function insight(
  s: GameSave,
  id: string,
  level: number,
  field: boolean,
) {
  const j = s.book!.river!,
    c = j.change!,
    p = s.player,
    k = p.loadout.external!,
    l = p.arts[k].level;
  if (day(s) !== c.season) {
    c.spar = 0;
    c.season = day(s);
  }
  if (c.spar >= 4 || c.last[id] === c.season || level + 12 < l) return 0;
  c.last[id] = day(s);
  c.spar++;
  const gain = grant(
    s,
    k,
    Math.max(
      1,
      Math.floor((cost(l) * Math.min(1, level / l)) / (20 + (l * l) / 9)),
    ),
  );
  potential(s, field ? 2 : 1);
  return gain;
}
