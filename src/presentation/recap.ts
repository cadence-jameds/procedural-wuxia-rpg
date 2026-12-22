import type { GameSave, FightEvent } from "../content/types.ts";
import { kit, remedy, qty } from "../sim/tonic.ts";
import { art, item, moves51 as move, R } from "../content/data.ts";
import { bag } from "../core/math.ts";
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
    battle: b.battleId,
    enemy: b.actorIds[1],
    opponent: s.actors[b.actorIds[1]].name,
    kind: s.book?.river?.duel?.mode ?? "",
    carried: bag(s).items.map((t) => [t.instanceId, t.quantity] as const),
    arts: structuredClone(s.player.arts),
    potential: s.book?.study?.potential ?? 0,
    casts: 0,
    spent: 0,
    attacks: 0,
    hits: 0,
    incoming: 0,
    blocked: 0,
    sources: {} as Record<string, number>,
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
        e.activeTick >= data!.since &&
        (!e.params.battle || e.params.battle === data!.battle),
    );
    data.lines = entries.map((e) => String(e.params.text));
    data.last = entries.at(-1)?.id ?? "";
    data.partial = s.activeCombat.actionSeq > 0 || entries.length > 0;
    try {
      for (const k of [key, key + "-previous"]) {
        const saved = JSON.parse(localStorage.getItem(k) ?? "null");
        if (
          saved?.identity === data.identity &&
          saved.last === data.last &&
          Array.isArray(saved.lines) &&
          saved.arts &&
          saved.sources
        ) {
          data = saved;
          break;
        }
      }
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
      if (ev.type === "CastStarted" && ev.actorId === p.id) {
        d.casts++;
        d.spent += ev.mpCost;
      }
      if (ev.type === "HitResolved" && ev.result !== "cancel") {
        if (ev.actorId === p.id) {
          d.attacks++;
          if (ev.result === "hit" || ev.result === "crit") d.hits++;
          if (ev.result === "parry" || ev.result === "block") d.blocked++;
          if (ev.appliedDamage)
            d.sources[ev.moveId] =
              (d.sources[ev.moveId] || 0) + ev.appliedDamage;
          enemyHp = ev.hpAfter;
          d.dealt += ev.appliedDamage;
          if (ev.result === "crit") d.crit++;
          if (ev.appliedDamage > d.best) {
            d.move = ev.moveId;
            d.best = ev.appliedDamage;
          }
        } else {
          d.incoming++;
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
        entry.activeTick >= d.since &&
        (!entry.params.battle || entry.params.battle === d.battle)
      ) {
        d.lines.push(String(entry.params.text));
        d.last = entry.id;
      }
    }
    const end = events.find((ev) => ev.type === "CombatEnded");
    if (!end) {
      try {
        // A tab may close while IndexedDB still holds the preceding tick.
        const prior = localStorage.getItem(key);
        if (prior) localStorage.setItem(key + "-previous", prior);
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
    if (d.kind === "field")
      for (const t of bag(s).items)
        if (
          (d.carried?.find((q) => q[0] === t.instanceId)?.[1] ?? 0) < t.quantity
        )
          items.push(item[t.templateId].name);
    const delta = (s.book?.study?.potential ?? 0) - d.potential;
    const pct = (n: number, total: number) =>
        total ? Math.round((n * 100) / total) + "%" : "—",
      top = Object.entries(d.sources).sort((a, b) => b[1] - a[1])[0],
      loss = end.outcome === "defeat" || end.outcome === "sparLoss",
      advice =
        d.blocked >= 2 && d.blocked * 4 >= d.attacks
          ? "對方擋下 " + d.blocked + " 擊，可試破招之法。"
          : p.mp < 5 && d.spent > 0
            ? "收勢時僅餘內力 " + p.mp + "，宜備回氣藥或減少耗氣招式。"
            : d.incoming >= 5 && d.dodge * 10 < d.incoming
              ? "對方攻來 " +
                d.incoming +
                " 次，僅避開 " +
                d.dodge +
                " 次，可加練輕功。"
              : "敵方造成 " +
                d.taken +
                " 點傷害，" +
                (d.taken > d.dealt
                  ? "交換招式時吃虧，宜加強防禦。"
                  : "下次可提早補血。");
    result = {
      title: outcomes[end.outcome],
      lines: d.lines,
      rows: [
        `交手 ${(end.tick - d.since) / R.tickHz} 秒　對手 · ${d.opponent ?? e.name}`,
        `我方　氣血 ${hp}　內力 ${p.mp}`,
        `對方　氣血 ${enemyHp}　內力 ${mp}`,
        ...(d.partial ? ["本機未留前段交手資料，以下自續戰起計。"] : []),
        ...(loss ? ["敗因細看 · " + advice] : []),
        `出招 ${d.casts} 次　命中 ${pct(d.hits, d.attacks)}　耗氣 ${d.spent}`,
        `閃避率 ${pct(d.dodge, d.incoming)}　招架率 ${pct(d.parry, d.incoming)}　全場迸發 ${s.book?.river?.change?.flow[p.id]?.bursts ?? 0} 次`,
        ...(top ? ["傷敵最多　" + move[top[0]].name + " · " + top[1]] : []),
        `造成傷害 ${d.dealt}　承受傷害 ${d.taken}`,
        `閃避 ${d.dodge}　招架 ${d.parry}　暴擊 ${d.crit}`,
        "最高傷害　" + (d.best ? move[d.move].name + " · " + d.best : "無"),
        ...(kit(s)
          ? [
              "用藥　" +
                (Object.entries(kit(s)!.spent)
                  .map(
                    ([n, q]) =>
                      remedy[+n].name +
                      " × " +
                      q +
                      "，餘 " +
                      qty(s, remedy[+n].id),
                  )
                  .join("、") || "無"),
              ...(kit(s)!.learned ? [kit(s)!.learned] : []),
              "合計恢復 " + kit(s)!.heal + "　溢出 " + kit(s)!.excess,
            ]
          : []),
        "熟練度　" + (gains.join("、") || "無"),
        "潛能　" + (delta >= 0 ? "+" : "") + delta,
        "獲得物品　" + (items.join("、") || "無"),
      ],
    };
    data = undefined;
    try {
      const prior = localStorage.getItem(key);
      if (prior) localStorage.setItem(key + "-previous", prior);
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
