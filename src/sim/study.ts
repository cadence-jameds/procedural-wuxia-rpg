import { achieve } from "./duties.ts";
import { instruct, insight } from "./progression.ts";
import { levelCap } from "./school.ts";
import { groups as newGroups } from "../content/jiang.ts";
import schema from "../../contracts/p5.schema.json" with { type: "json" };
import { art, loc, check, R, valid } from "../content/data.ts";
import { clans, assessment, assessmentRC2 } from "../content/north.ts";
import type { GameSave } from "../content/types.ts";
import { need, progress } from "../core/math.ts";
import { letter } from "./chronicle.ts";

const U = 100000000;
export const cost = (l: number) =>
  Math.floor(((l + 1) ** 2 * (l + 100)) / 100) + 1;
const groups: Record<string, string> = {
  ...newGroups,
  "art.palm": "基本掌法",
  "art.tide": "基本掌法",
  "art.plum": "基本掌法",
  "art.reed": "基本劍法",
  "art.sword": "基本劍法",
  "art.guard": "基本招架",
  "art.step": "基本輕功",
  "art.breath": "基本內功",
};
export function foundation(s: GameSave, id: string) {
  const skills = s.player.arts;
  const best = Object.keys(skills).reduce(
    (a, b) =>
      groups[b] === groups[id] && skills[b].level > skills[a].level ? b : a,
    id,
  );
  return {
    name: groups[id],
    source: art[best].name,
    level: skills[best].level,
  };
}
export const depthPercent = (level: number) =>
  Math.max(30, 100 - 7 * Math.max(0, level - 5));
export function speed(s: GameSave, id: string, l = s.player.arts[id].level) {
  const p = s.player,
    bonus = Math.min(10, Math.max(0, foundation(s, id).level - l));
  const base = Number(
    (12000n *
      BigInt(10000 + 250 * (p.attributes.insight - 10)) *
      BigInt(loc[p.locationId].trainingPlaceBp) *
      BigInt(art[id].difficultyBp) *
      BigInt(l + 19 + bonus)) /
      20000000000000n,
  );
  return s.book?.study?.edition === 2
    ? Math.floor((base * depthPercent(l)) / 100)
    : base;
}
export function training(s: GameSave, id: string, ms: number) {
  let { level, xp } = s.player.arts[id],
    units = xp * U + (s.book!.study!.fractions[id] ?? 0),
    used = 0,
    xpGain = 0;
  const gate = art[id].levelGate;
  let reason: "cap" | "gate" | null = null,
    eta = 0;
  while (used < ms && level < 100) {
    const r = speed(s, id, level),
      target = (cost(level) - Number(level === gate)) * U;
    const wait = Math.ceil((target - units) / r);
    if (!used) eta = wait;
    const d = Math.min(wait, ms - used);
    used += d;
    const old = Math.floor(units / U);
    units += Number(BigInt(d) * BigInt(r));
    if (level === gate && units >= target) {
      units = target;
      reason = "gate";
    }
    xpGain += Math.floor(units / U) - old;
    if (reason || units < target) break;
    units -= target;
    if (++level === 100) {
      units = 0;
      reason = "cap";
    }
  }
  return {
    level,
    xp: Math.floor(units / U),
    fraction: units % U,
    xpGain,
    used,
    reason,
    eta,
  };
}
function initial(s: GameSave) {
  const p = s.player,
    ids = [
      p.loadout.external,
      p.loadout.lightness,
      p.loadout.guard,
      s.book?.river ? p.loadout.internal : "art.breath",
    ];
  return {
    battle: s.activeCombat!.battleId,
    ids: ids.map((x) => x ?? ""),
    levels: ids.map((x) => (x ? (p.arts[x]?.level ?? 0) : 0)),
  };
}
export function snapshot(s: GameSave) {
  if (s.book?.study)
    s.book.study.match = {
      ...initial(s),
      damage: false,
      dodge: false,
      guarded: false,
    };
}
export interface Study {
  // Missing on immutable RC1 saves. Only set after old time or battle settlement.
  edition?: 2;
  potential: number;
  examDay: number;
  fractions: Record<string, number>;
  match?: ReturnType<typeof initial> & {
    damage: boolean;
    dodge: boolean;
    guarded: boolean;
  };
}
export function validateStudy(s: GameSave) {
  const v = s.book?.study;
  if (s.rulesVersion === 1) return check(v === undefined, "舊版規則不可混用");
  check(
    s.book?.gates &&
      v &&
      valid(v, schema as Parameters<typeof valid>[1]) &&
      v.examDay <= Math.floor(s.activeTick / R.world.dayTicks) &&
      Object.entries(v.fractions).every(
        ([id, n]) =>
          s.player.arts[id]?.level < 100 &&
          (!n ||
            s.player.arts[id].level < art[id].levelGate ||
            s.player.arts[id].xp < cost(art[id].levelGate) - 1),
      ),
    "修煉資料有誤",
  );
  const m = v.match;
  if (s.activeCombat) {
    const a = initial(s);
    check(
      m &&
        m.battle === a.battle &&
        a.ids.every((x, i) => m.ids[i] === x && m.levels[i] === a.levels[i]),
      "交手記錄有誤",
    );
  } else check(!m, "殘留交手記錄");
}
export function upgrade(s: GameSave) {
  if (s.rulesVersion !== 1 || s.activeCombat) return s;
  for (const a of [s.player, ...Object.values(s.actors)])
    for (const v of Object.values(a.arts))
      v.xp =
        v.level === 100
          ? 0
          : Math.floor((v.xp * cost(v.level)) / need(v.level));
  s.rulesVersion = 5;
  s.book!.study = { potential: 0, examDay: s.book!.sparDay, fractions: {} };
  const a = s.offlineActivity;
  if (a) {
    a.rulesVersion = 5;
    if (a.targetArtId) {
      a.carry = 0;
      a.rateMilliPerSec = Math.floor(speed(s, a.targetArtId) / 100);
    }
  }
  return s;
}
export function potential(s: GameSave, n: number) {
  const v = s.book?.study;
  if (!v) return;
  if (v.potential + n > 9999)
    letter(s, "潛能已滿，超出的 " + (v.potential + n - 9999) + " 點無法留存。");
  v.potential = Math.min(9999, v.potential + n);
}
export function grant(s: GameSave, id: string, n: number) {
  const a = s.player.arts[id],
    [level, xp, gain, stop] = progress(
      a.level,
      a.xp,
      n,
      art[id].levelGate,
      cost,
    );
  Object.assign(a, { level, xp });
  if (stop) delete s.book!.study!.fractions[id];
  return gain;
}
export function quote(s: GameSave, id: string) {
  const { level, xp } = s.player.arts[id],
    n = cost(level),
    c = clans.find((c) => "art." + c.id === id);
  const gain = Math.min(
    Math.max(1, Math.floor(n / 4)),
    s.player.attributes.insight + Math.floor(level / 4),
  );
  const compatible =
    art[id].category !== "external" ||
    art[id].weaponTypes.includes(
      s.player.equipped.weapon ? "sword" : "unarmed",
    );
  return {
    teacher: c?.teacher ?? "npc.master",
    gain,
    count: Math.ceil((n - xp) / gain),
    compatible,
    eligible:
      (!s.book?.river || level < levelCap(s, c?.teacher ?? "npc.master", id)) &&
      !newGroups[id] &&
      (!c || (s.book!.teacher === c.teacher && s.book!.heir)),
  };
}
export function teach(
  s: GameSave,
  id: string,
  up: boolean,
  near: (id: string) => void,
) {
  const v = s.book?.study,
    p = s.player;
  check(
    v &&
      !s.activeCombat &&
      !s.offlineActivity &&
      loc[p.locationId].safe &&
      p.alive &&
      p.arts[id] &&
      groups[id],
    "須先習得武學，並在安全處停功",
  );
  const q = quote(s, id);
  near(q.teacher);
  check(
    q.eligible && q.compatible && p.arts[id].level < art[id].levelGate,
    "請確認師承、兵器及等級",
  );
  if (s.book?.river?.change) {
    const n = instruct(s, q.teacher, id, up);
    letter(s, "請教" + art[id].name + "，耗潛能 " + n + "。");
    return;
  }
  const n = up ? q.count : 1;
  check(v.potential >= n, "潛能不足");
  v.potential -= n;
  letter(
    s,
    "請教" + art[id].name + "，熟練度增加 " + grant(s, id, n * q.gain) + "。",
  );
}
export function settleBattle(s: GameSave, outcome: string) {
  const b = s.book!,
    v = b.study!,
    m = v.match!;
  delete v.match;
  const gains: string[] = [];
  function give(i: number, pct: number) {
    if (!m.levels[i] || m.levels[i] >= 100) return;
    const id = m.ids[i],
      earned = grant(
        s,
        id,
        Math.max(1, Math.floor((cost(m.levels[i]) * pct) / 100)),
      );
    if (earned) gains.push(art[id].name + " +" + earned);
  }
  let title = "";
  if (outcome === "victory" && !s.rewardLedger.includes("reward." + m.battle)) {
    if (b.river?.road) {
      if (m.damage) potential(s, 2);
      return;
    }
    if (m.damage) give(0, 8);
    if (m.dodge) give(1, 4);
    if (m.guarded) give(2, 4);
    title = "實戰心得";
    if (m.damage) {
      potential(s, 2);
      gains.push("潛能 +2");
    }
  } else if (outcome === "sparWin") {
    const day = Math.floor(
      (b.river?.road ? s.activeCombat!.startedTick : s.activeTick) /
        R.world.dayTicks,
    );
    if (b.exam === m.battle) {
      if (b.river)
        b.river.halls[clans.findIndex((c) => c.teacher === b.teacher)].passed =
          true;
      if (day === v.examDay) return;
      v.examDay = day;
      achieve(s, 5);
      const rates = v.edition === 2 ? assessmentRC2 : assessment;
      const road = b.river?.road,
        tick = s.activeCombat!.startedTick;
      const review =
        road?.rules && road.lastExam >= 0 && tick - road.lastExam < 216000;
      if (road?.rules && !review) road.lastExam = tick;
      give(0, rates.externalPercent / (review ? 5 : 1));
      give(3, rates.innerPercent / (review ? 5 : 1));
      title = review ? "師門考校通過 · 複習" : "師門考校通過";
    } else {
      if (day === b.sparDay) return;
      b.sparDay = day;
      if (b.river?.road) return;
      if (b.river?.change) {
        const id = s.activeCombat?.actorIds[1] ?? b.river.duel?.id;
        if (m.damage && id) {
          const a = s.actors[id];
          gains.push(
            "主修 +" + insight(s, id, a.arts[a.loadout.external!].level, false),
          );
        }
      } else give(0, 5);
      title = "今日初勝切磋";
    }
  }
  if (title)
    letter(s, title + "，" + (gains.join("，") || "武學已圓滿") + "。");
}
