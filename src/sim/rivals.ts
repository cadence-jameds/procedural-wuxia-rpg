import type { ActorState, GameSave, Move } from "../content/types.ts";
import { bag, stats, level } from "../core/math.ts";
import { item, art } from "../content/data.ts";
import { sites } from "../content/gates.ts";
import { clans } from "../content/north.ts";
import { syllabus } from "../content/jiang.ts";
import { faculty } from "./school.ts";
import { techniques } from "../content/scrolls.ts";
export const trials = [25, 32, 48];
export function trial(id: string) {
  return sites
    .filter((x) => x.stage === 2)
    .findIndex((x) => x.npcIds[1] === id);
}
export function role(s: GameSave, id: string) {
  const j = s.book?.river;
  if (id.startsWith("wild.")) {
    const n = +id.slice(6);
    return n >= 33
      ? "隱世高手"
      : n >= 24
        ? "精英弟子"
        : n >= 9
          ? "資深弟子"
          : "普通江湖人士";
  }
  if (trial(id) >= 0) return "試煉首領";
  for (let i = 0; i < 3; i++) {
    const k = faculty(i).indexOf(id);
    if (j?.halls[i].leader === id) return "掌門";
    if (k >= 0)
      return ["接引師父", "門派執事", "門派長老", "傳功長老", "副掌門", "掌門"][
        k
      ];
  }
  return id === "npc.master"
    ? "武館教頭"
    : id.startsWith("guide.") || ["npc.villager", "npc.merchant"].includes(id)
      ? "一般百姓"
      : s.actors[id] && level(s.actors[id], "external") < 10
        ? "初學弟子"
        : "普通江湖人士";
}
// First fitting only. Retain existing gear and skill progress on migration.
export function outfit(
  s: GameSave,
  a: ActorState,
  branch: number,
  l: number,
  str: number,
  agi: number,
  depth: number,
  armor: number,
  external: string,
) {
  const prior = stats(s, a);
  const gear = (id: string) => {
    const slot = item[id].equipSlot!;
    if (a.equipped[slot]) return;
    const instanceId = "inst." + s.nextGlobalEventSeq++;
    bag(s, a).items.push({
      templateId: id,
      instanceId,
      quantity: 1,
      boundFlag: true,
      rolledModifiers: {},
    });
    a.equipped[slot] = instanceId;
  };
  const ids = [
    external,
    ...(branch === 3
      ? ["art.breath", "art.step", "art.guard"]
      : syllabus[branch].slice(2)),
  ];
  for (const [i, k] of (
    ["external", "internal", "lightness", "guard"] as const
  ).entries()) {
    const key = ids[i],
      rank = Math.max(1, Math.round(l * (i ? depth : 1)));
    if ((a.arts[key]?.level ?? 0) < rank) a.arts[key] = { level: rank, xp: 0 };
    a.loadout[k] = key;
  }
  if (art[external].weaponTypes.includes("sword")) gear("item.sword");
  gear("item.g5q" + armor);
  Object.assign(a.attributes, { strength: str, agility: agi });
  const next = stats(s, a);
  a.mp = a.mp === prior.mp || a.mp === 120 ? next.mp : Math.min(next.mp, a.mp);
  a.hp = a.hp === prior.hp ? next.hp : Math.min(next.hp, a.hp);
}
export function academy(s: GameSave) {
  for (let i = 0; i < 3; i++) {
    const boss = s.actors[sites.filter((x) => x.stage === 2)[i].npcIds[1]];
    outfit(
      s,
      boss,
      i,
      trials[i],
      [13, 13, 11][i],
      [14, 16, 12][i],
      i === 2 ? 0.44 : 0.56,
      1,
      "art." + clans[i].id,
    );
    for (const [k, id] of faculty(i).entries()) {
      const a = s.actors[id];
      const ext = k === 5 ? syllabus[i][1] : "art." + clans[i].id;
      outfit(
        s,
        a,
        i,
        Math.max(a.arts[ext].level, [25, 38, 52, 66, 82, 100][k]),
        [10, 13, 12, 15, 16, 13][k],
        [10, 13, 11, 15, 16, 15][k],
        [0.25, 0.48, 0.34, 0.68, 0.8, 0.9][k],
        [0, 1, 0, 2, 3, 2][k],
        ext,
      );
    }
  }
  outfit(s, s.actors["npc.master"], 3, 55, 17, 16, 0.7, 2, "art.palm");
}
export function fieldKit(s: GameSave, id: string, n: number, l: number) {
  const f = n % 3,
    k = n >= 33 ? 2 : n >= 24 ? 1 : 0;
  outfit(
    s,
    s.actors[id],
    f,
    l,
    [12, 14, 16][k],
    [11, 14, 15][k],
    [0.42, 0.57, 0.68][k],
    k,
    k === 2 ? syllabus[f][1] : k === 1 ? syllabus[f][0] : "art." + clans[f].id,
  );
}
export const shifts = [
  ["卸去掌力，聽潮候隙", "雙臂攬潮，蓄勢反震"],
  ["劍路陡轉，貼身追擊", "劍影相連，直取中宮"],
  ["寒勁封路，尋隙破架", "凝霜入掌，準備收勢"],
];
export function plan(s: GameSave, a: ActorState, e: ActorState, m: Move) {
  if (a === s.player || a.id === "npc.master" || a.id.startsWith("guide."))
    return 1;
  const d = s.book!.river!.road!,
    stage = d.phase,
    f = stage ? trial(a.id) : -1;
  const type = techniques[m.id]?.type,
    chain = m.impactOffsetsTicks.length > 1;
  const cautious = a.combatPolicy === "defense" || a.hp < 70;
  const advanced = ["大比", "爭掌", "隱士", "精英", "試煉", "同門"].includes(
    d.kind,
  );
  if (m.mpCost > 5 && a.mp < 28) return 0.24;
  if (
    (f === 0 && type === 0) ||
    (f === 1 && chain) ||
    (f === 2 && m.effects.length)
  )
    return 2.1;
  if (advanced && e.statuses.length && chain) return 1.8;
  if (cautious && type === 0) return 1.65;
  return 1;
}
