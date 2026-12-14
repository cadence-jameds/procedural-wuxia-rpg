import type { GameSave, FightEvent } from "../content/types.ts";
import { art, item, moves51 as move, R } from "../content/data.ts";
import { cost } from "../sim/study.ts";
import { need } from "../core/math.ts";

const key = "qingxi-duel";
function start(s: GameSave) {
  const b = s.activeCombat!;
  return {
    identity: JSON.stringify([
      s.worldSeed,
      s.player.name,
      b.battleId,
      b.actorIds,
    ]),
    last: "",
    partial: false,
    since: b.startedTick,
    enemy: b.actorIds[1],
    arts: structuredClone(s.player.arts),
    potential: s.book?.study?.potential ?? 0,
    dealt: 0,
    taken: 0,
    dodge: 0,
    parry: 0,
    crit: 0,
    best: 0,
    move: "",
    lines: [] as string[],
  };
}
const outcomes = {
  victory: "勝利",
  sparWin: "勝利",
  defeat: "敗北",
  sparLoss: "敗北",
  retreat: "撤退",
  timeout: "時間已盡",
  unreachable: "未能接戰",
};
export function ledger() {
  let data: ReturnType<typeof start> | undefined;
  let result: { title: string; lines: string[]; rows: string[] } | undefined;
  function reset() {
    data = result = undefined;
  }
  function resume(s: GameSave) {
    reset();
    if (!s.activeCombat) return;
    data = start(s);
    const entries = s.journal.filter(
      (e) =>
        e.category === "combat" &&
        e.activeTick != null &&
        e.activeTick >= data!.since,
    );
    data.lines = entries.map((e) => String(e.params.text));
    data.last = entries.at(-1)?.id ?? "";
    data.partial = true;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      if (
        saved?.identity === data.identity &&
        saved.last === data.last &&
        Array.isArray(saved.lines) &&
        saved.arts
      )
        data = saved;
    } catch {}
  }
  function observe(
    s: GameSave,
    events: FightEvent[],
    before?: { hp: number; mp: number },
  ) {
    if (!data && s.activeCombat) {
      data = start(s);
      result = undefined;
    }
    if (!data || !events.length) return;
    const d = data,
      p = s.player,
      e = s.actors[d.enemy],
      items: string[] = [];
    let hp = p.hp,
      enemyHp = before?.hp ?? e.hp,
      mp = before?.mp ?? e.mp;
    for (const ev of events) {
      if (ev.type === "CastStarted" && ev.actorId === e.id && before)
        mp -= ev.mpCost;
      if (ev.type === "HitResolved" && ev.result !== "cancel") {
        if (ev.actorId === p.id) {
          enemyHp = ev.hpAfter;
          d.dealt += ev.appliedDamage;
          if (ev.result === "crit") d.crit++;
          if (ev.appliedDamage > d.best) {
            d.move = ev.moveId;
            d.best = ev.appliedDamage;
          }
        } else {
          hp = ev.hpAfter;
          d.taken += ev.appliedDamage;
          if (ev.result === "dodge") d.dodge++;
          if (ev.result === "parry") d.parry++;
        }
      }
      if (ev.type === "RewardGranted")
        items.push(...ev.itemIds.map((id) => item[id].name));
    }
    for (const entry of s.journal.slice(
      d.last ? s.journal.findIndex((v) => v.id === d.last) + 1 : 0,
    )) {
      if (
        entry.category === "combat" &&
        entry.activeTick != null &&
        entry.activeTick >= d.since
      ) {
        d.lines.push(String(entry.params.text));
        d.last = entry.id;
      }
    }
    const end = events.find((ev) => ev.type === "CombatEnded");
    if (!end) {
      try {
        localStorage.setItem(key, JSON.stringify(d));
      } catch {}
      return;
    }
    const gains = Object.entries(p.arts)
      .map(([id, v]) => {
        const old = d.arts[id];
        if (!old) return "";
        let n = v.xp - old.xp;
        for (let i = old.level; i < v.level; i++)
          n += s.book?.study ? cost(i) : need(i);
        return n > 0 ? art[id].name + " +" + n : "";
      })
      .filter(Boolean);
    result = {
      title: outcomes[end.outcome],
      lines: d.lines,
      rows: [
        `交手 ${(end.tick - d.since) / R.tickHz} 秒　對手 · ${e.name}`,
        `我方　氣血 ${hp}　內力 ${p.mp}`,
        `對方　氣血 ${enemyHp}　內力 ${mp}`,
        ...(d.partial ? ["本機未留前段交手資料，以下自續戰起計。"] : []),
        `造成傷害 ${d.dealt}　承受傷害 ${d.taken}`,
        `閃避 ${d.dodge}　招架 ${d.parry}　暴擊 ${d.crit}`,
        "最高傷害　" + (d.best ? move[d.move].name + " · " + d.best : "無"),
        "熟練度　" + (gains.join("、") || "無"),
        "潛能　+" + ((s.book?.study?.potential ?? 0) - d.potential),
        "獲得物品　" + (items.join("、") || "無"),
      ],
    };
    data = undefined;
    try {
      localStorage.removeItem(key);
    } catch {}
  }
  return {
    resume,
    observe,
    get result() {
      return result;
    },
  };
}
