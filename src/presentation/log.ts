import { formId, forms } from "./forms.ts";
import { C, art, moves51 as move, item, R } from "../content/data.ts";
import type { GameSave, FightEvent, JianghuEvent } from "../content/types.ts";
import { actor } from "../sim/combat.ts";
export const results = {
  hit: "命中",
  parry: "招架",
  dodge: "閃避",
  crit: "會心",
  block: "格擋",
  miss: "落空",
  cancel: "收勢",
};
export const outcomes = {
  victory: "勝出",
  defeat: "重傷昏迷，已回安全地點",
  sparWin: "切磋得勝",
  sparLoss: "切磋惜敗",
  retreat: "全身而退",
  unreachable: "道路受阻",
  timeout: "久戰未決",
};
export function news(e: JianghuEvent) {
  const stock = e.changes.find((x) => x.kind === "stock");
  return (
    C.logTemplates[e.newsTemplateId] +
    (stock && stock.after > stock.before
      ? "青葉草補貨 " + (stock.after - stock.before) + " 件。"
      : e.kind === "threat"
        ? "威脅升至 " + e.changes[0].after + "。"
        : "")
  );
}
export function title(id: string) {
  return art[move[id].artId].name + "・" + move[id].name;
}
export function describe(s: GameSave, e: FightEvent) {
  if (e.type === "CombatEnded") return "【" + outcomes[e.outcome] + "】";
  if (e.type === "RewardGranted")
    return e.itemIds.length
      ? "拾得" + item[e.itemIds[0]].name + "。"
      : "行囊已滿，戰利品留在原處。";
  const who = actor(s, e.actorId).name;
  if (e.type === "StatusChanged")
    return who + (e.change === "removed" ? "守勢恢復。" : "空門乍露！");
  const target = actor(s, e.targetId).name,
    m = move[e.moveId];
  if (e.type === "CastStarted") {
    return (
      who +
      forms[formId(e)].verse +
      "，向" +
      target +
      "使出「" +
      title(m.id) +
      "」！" +
      (s.book?.river?.change && e.mpCost ? " 內力 −" + e.mpCost : "")
    );
  }
  const params: Record<string, string> = {
    actor: who,
    target,
    damage: String(e.appliedDamage),
  };
  return (
    m.name +
    (m.impactOffsetsTicks.length > 1 ? "・第" + (e.hitIndex + 1) + "式" : "") +
    "〔" +
    results[e.result] +
    "〕" +
    C.logTemplates[m.logTemplateIds[e.result]].replace(
      /\{(\w+)\}/g,
      (_, k) => params[k],
    )
  );
}
export function remember(s: GameSave, e: FightEvent) {
  s.journal.push({
    id: "log." + e.eventSeq,
    eventRef: e.eventId,
    category: "combat",
    activeTick: e.tick,
    eventClockMs: null,
    templateId: "log.combat",
    params: {
      ...(s.book?.river?.road ? { battle: e.battleId } : {}),
      text: describe(s, e) + ("detail" in e ? " " + e.detail : ""),
    },
    read: false,
    createdAtMs: null,
  });
  if (s.journal.length > R.persistence.journalLimit) s.journal.shift();
}
