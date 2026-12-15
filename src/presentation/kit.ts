import {
  kit,
  allowed,
  remedy,
  reason,
  qty,
  available,
  brewCost,
  portions,
  issues,
} from "../sim/tonic.ts";
import { item } from "../content/data.ts";
import { bag } from "../core/math.ts";
import type { GameSave } from "../content/types.ts";
import { line, op, link } from "./river.ts";
const labels = ["氣血", "內力", "解厄"];
export function quick(s: GameSave) {
  const d = kit(s)!;
  if (s.activeCombat && !allowed(s))
    return op("speed", "×" + d.speed) + '<span class="fair">比試禁藥</span>';
  return (
    op("speed", "×" + d.speed) +
    (s.activeCombat
      ? d.slots.map((n, i) => doseButton(s, n, i)).join("")
      : link("kit", "藥囊"))
  );
}
function doseButton(s: GameSave, n: number, i: number) {
  const a = remedy[n],
    left = qty(s, a.id),
    why = reason(s, n);
  const state = why
    .replace("再候 ", "")
    .replace(" 秒", "秒")
    .replace("已達三次", "已滿")
    .replace("並無", "無");
  return `<button data-act="do:drink:${n}" aria-label="${labels[i]} ${a.name} 尚餘${left} ${why}" ${why ? "disabled" : ""}>${a.name}<small>${(state || labels[i]) + " ×" + left}</small></button>`;
}
export function rxItem(n: number) {
  const a = remedy[n];
  return (
    a.desc +
    op("drink:" + n, "服用") +
    (a.seconds
      ? ""
      : [!!a.h, !!a.m, n >= 16]
          .map((ok, i) =>
            ok ? op("assign:" + n + ":" + i, "指定" + labels[i]) : "",
          )
          .join("")) +
    link("kit", "藥囊")
  );
}
export function medicine(s: GameSave, k: string) {
  const d = kit(s)!,
    j = s.book!.river!;
  if (k === "rx")
    return (
      link("kit", "藥囊") +
      line(
        "藥鋪 · " + bag(s).silver + " 兩",
        "野外累計十勝，金創藥與回氣散改供十六份行裝包。村鎮或藥泉谷每五分鐘補貨。珍藥限谷內煉藥五級以上購製。煉藥取雙份，門派兌換用可花費貢獻。",
      ) +
      remedy
        .map((a) =>
          line(
            a.name + " ×" + portions(s, a.n) + " · 餘 " + available(s, a.n),
            a.desc +
              (a.rare ? " · 珍" : "") +
              "<br>" +
              op("shop:" + a.n, a.price + " 兩") +
              op("barter:" + a.n, a.price * 60 + " 貢獻") +
              (a.seconds
                ? ""
                : "<br>" +
                  brewCost(a.n)
                    .map((x) => item[x].name + "(" + qty(s, x) + ")")
                    .join("、") +
                  op("brewrx:" + a.n, "煉製")),
          ),
        )
        .join("")
    );
  return (
    link("rx", "藥鋪與丹房") +
    line(
      "自動服藥 · " + (d.auto ? "開" : "關"),
      "優先補血，門檻每按一次加五，超過百回到零。" +
        op("dose:auto", d.auto ? "關閉" : "啟用") +
        op("dose:hp", "氣血 " + d.hp + "%") +
        op("dose:mp", "內力 " + d.mp + "%") +
        op("dose:after", "戰後 " + d.after + "%") +
        op("dose:policy", ["只用指定", "先用低階", "貼合缺口"][d.policy]) +
        op("dose:reserve", "每種保留 " + d.reserve) +
        op("dose:rare", d.rare ? "允用珍藥" : "禁用珍藥"),
    ) +
    line(
      "快捷欄",
      d.slots
        .map(
          (n, i) =>
            labels[i] +
            " · " +
            remedy[n].name +
            " ×" +
            qty(s, remedy[n].id) +
            "　" +
            (reason(s, n) || op("drink:" + n, "服用")),
        )
        .join("<br>") +
        d.fx.map((t, i) => (t ? "　" + issues[i] : "")).join(""),
    ) +
    remedy
      .filter((a) => qty(s, a.id))
      .map((a) => line(a.name + " ×" + qty(s, a.id), rxItem(a.n)))
      .join("")
  );
}
