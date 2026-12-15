import { member, enroll } from "./peers.ts";
import { wildResult } from "./wild.ts";
import type { GameSave } from "../content/types.ts";
import { check, npc, R } from "../content/data.ts";
import { tuning } from "../content/jiang.ts";
import { clans } from "../content/north.ts";
import { stats, bag } from "../core/math.ts";
import { anchor, nearest } from "../world/world.ts";
import { close } from "./game.ts";
import { day } from "./river.ts";
import { startBattle } from "./combat.ts";
import { settleBattle } from "./study.ts";
import { temper, feeling, rememberBond, depart } from "./bonds.ts";
import { log, house, faculty } from "./school.ts";
import { guides, street } from "../presentation/street.ts";
export const honor = () => ({
  injury: 0,
  visitors: [] as string[],
  generations: {} as Record<string, number>,
  fallen: [] as { id: string; name: string }[],
  bouts: {} as Record<string, number>,
  duel: null as { id: string; mode: string; stake: number } | null,
});
export function identity(s: GameSave, id: string) {
  return id + ".g" + (s.book?.river?.generations[id] ?? 0);
}
export function successor(s: GameSave, id: string) {
  const n = s.book?.river?.generations[id];
  return n ? "繼任" + npc[id].name.slice(-2) + "·" + n : "";
}
for (const g of guides)
  npc[g.id] = { ...npc["npc.master"], name: g.name, id: g.id };
export function visitor(
  s: GameSave,
  id: string,
  level: number,
  style = "art.palm",
) {
  const j = s.book!.river!,
    p = s.player,
    inventoryId = "inventory." + id;
  if (!j.visitors.includes(id)) j.visitors.push(id);
  const a = (s.actors[id] = {
    ...structuredClone(s.actors["npc.villager"]),
    id,
    templateId: id,
    inventoryId,
    name: successor(s, id) || npc[id].name,
    locationId: p.locationId,
    xMm: p.xMm,
    zMm: p.zMm,
    statuses: [],
    arts: {
      "art.palm": { level, xp: 0 },
      "art.step": { level, xp: 0 },
      "art.guard": { level, xp: 0 },
      [style]: { level, xp: 0 },
    },
    loadout: {
      external: style,
      internal: null,
      lightness: "art.step",
      guard: "art.guard",
    },
  });
  s.inventories[inventoryId] = { id: inventoryId, items: [], silver: 0 };
  s.npcStates[id] = {
    actorId: id,
    logicLocationId: p.locationId,
    activity: "idle",
    nextDecisionTick: 0,
    relations: {},
    goalId: null,
    worldEventFlags: [],
  };
  a.hp = stats(s, a).hp;
  a.mp = stats(s, a).mp;
}
export function request(s: GameSave, mode: string, id: string, bet: string) {
  const j = s.book!.river!,
    p = s.player;
  if (id.startsWith("guide.") && !s.actors[id]) {
    check(
      street(s).some((x) => x.id === id),
      "過路人已走遠",
    );
    visitor(s, id, 4 + guides.findIndex((x) => x.id === id) * 3);
  }
  const stake = mode === "wager" ? Number(bet) : 0;
  check(close(s, id) && !npc[id].hostile, "請走近可邀約的江湖人物");
  const a = s.actors[id],
    v = feeling(s, id);
  check(
    [0, 5, 10].includes(stake) &&
      stake <= bag(s).silver &&
      bag(s).silver <= 1e9 - stake,
    "銀兩不足或超限",
  );
  if (mode === "settle") check(j.pursuit === id, "無此追兵");
  if (mode === "spar" || mode === "wager") {
    check(!p.locationId.endsWith("cavern"), "洞窟中不宜約鬥");
    check(v.hate < 30 && a.hp * 3 >= stats(s, a).hp, "對方負傷或心存芥蒂");
    check(
      mode !== "wager" || v.friend || temper(s, id) === "好勝",
      "對方只與知己決鬥",
    );
    check(!stake || j.bouts[id] !== day(s), "今日與此人已有賭約");
  }

  if (
    j.change &&
    mode === "spar" &&
    a.id !== "npc.master" &&
    temper(s, id) === "謹慎" &&
    v.hate >= 10
  )
    throw Error("對方心有戒備，請先化解舊怨。");
  if (j.change && stake) {
    const q = (j.change.peers[id] ??= member(s, id));
    check(q.silver >= stake, "對方拿不出這筆賭銀");
  }
  j.duel = { id, mode, stake };
  startBattle(s, id, "spar", false);
  if (stake) j.bouts[id] = day(s);
}
export function result(s: GameSave, outcome: string) {
  const b = s.book!,
    j = b.river!,
    p = s.player,
    { mode, id, stake } = j.duel!,
    a = s.actors[id],
    win = outcome === "sparWin",
    loss = outcome === "sparLoss",
    inv = bag(s);
  j.duel = null;
  j.notice = "";
  if (mode === "field") {
    delete b.study!.match;
    return wildResult(s, id, win);
  }
  if (mode === "spar") settleBattle(s, outcome);
  else delete b.study!.match;
  if (!win && !loss) {
    if(mode==="death"&&j.road?.rules&&j.road.phase===3)return log(s,a.name+"傷重離去，恩怨未決。")
    if (mode === "death") {
      rememberBond(s, id, "生死關頭求饒", -5);
      log(s, "你抱拳告饒，趁隙脫身。");
    }
    return;
  }
  if (mode === "wager") {
    if (j.change && stake) j.change.peers[id].silver += win ? -stake : stake;
    inv.silver += win ? stake : -stake;
    if (loss) j.injury = s.activeTick + 1200;
  }
  if (mode === "settle" && win) {
    j.pursuit = "";
    j.wanted = Math.max(0, j.wanted - 1);
    return log(s, "追兵收手，暫得清靜。");
  }
  if (mode !== "death") {
    const v = rememberBond(s, id, win ? "切磋之誼" : "承讓", 1);
    if (win) v.awe = Math.min(100, v.awe + 3);
    return log(
      s,
      a.name +
        (win ? "認輸" : "勝出") +
        (stake ? "，賭銀" + stake + "兩。" : "。"),
    );
  }
  rememberBond(s, id, "生死相逼", -70);
  if (loss) {
    inv.silver -= Math.floor((inv.silver * tuning.silver) / 100);
    b.study!.potential -= Math.floor(
      (b.study!.potential * tuning.potential) / 100,
    );
    for (const key of new Set(Object.values(p.loadout)))
      if (key)
        p.arts[key].xp = Math.floor((p.arts[key].xp * (100 - tuning.xp)) / 100);
    j.injury = s.activeTick + tuning.injury * R.tickHz;
    p.locationId = nearest(p, true).id;
    Object.assign(p, anchor(p.locationId));
    p.hp = Math.floor(stats(s).hp / 4);
    delete b.destination;
    return log(s, "幸得路人相救，重傷五分鐘。銀兩、潛能及參戰熟練度折損。");
  }
  const name = a.name;
  j.fallen.unshift({ id: identity(s, id), name });
  j.fallen.splice(64);
  j.generations[id] = (j.generations[id] ?? 0) + 1;
  a.name = successor(s, id);
  if (j.halls.some((f) => f.challenger === id))
    for (const f of j.halls) if (f.challenger === id) f.challenger = "";
  delete j.bonds[id];
  p.relationships[id] = 0;
  a.hp = stats(s, a).hp;
  a.mp = stats(s, a).mp;
  j.wanted = Math.min(100, j.wanted + 1);
  const clan = clans.findIndex((_, i) => faculty(i).includes(id));
  if (j.change) {
    delete j.change.peers[id];
    if (clan >= 0) {
      const relatives = faculty(clan);
      for (const who of relatives)
        if (who !== id) rememberBond(s, who, "傷害同門 · " + name, -18);
      enroll(s, id, clan, relatives.indexOf(id));
    } else if (id === "npc.villager" || id === "npc.merchant")
      rememberBond(
        s,
        id === "npc.villager" ? "npc.merchant" : "npc.villager",
        "殺害親友",
        -32,
      );
  }
  if (clan >= 0)
    j.halls[clan].support = Math.max(0, j.halls[clan].support - 30);
  j.pursuit = clan < 0 ? "npc.master" : faculty(clan)[2];
  for (const [n, f] of j.halls.entries()) {
    if (f.leader === id) {
      f.heir = true;
      f.leader = f.nominee && f.nominee !== id ? f.nominee : faculty(n)[4];
    }
    if (f.champ === id) f.champ = "";
    if (f.nominee === id) f.nominee = "";
    f.bench = f.bench.filter((v) => v.id !== id);
  }
  log(s, name + "身亡，由" + a.name + "接任。官府懸賞緝拿，追兵已至。");
  const i = house(s);
  if (i >= 0) {
    const f = j.halls[i];
    f.strikes += i === clan ? 2 : 1;
    if (f.strikes >= 2) depart(s, "expel");
  }
}
