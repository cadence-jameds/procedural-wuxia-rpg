import "./jiang.ts";
import { art, moves51 as moves } from "./data.ts";
export const strategies = ["穩健", "猛攻", "守勢", "游鬥", "惜氣"];
export const schools = [
  "澄江社 · 命中、格擋與招架聚浪，三層可引潮爆發",
  "葦渡門 · 連中攢劍勢，失手或停招會散勢",
  "照雪莊 · 寒氣凝滯，抗性愈戰愈強",
  "散傳 · 逆境借力，平擊省氣",
];
export const family = (a: string) =>
  ["art.tide", "art.reed", "art.plum"].includes(a)
    ? ["art.tide", "art.reed", "art.plum"].indexOf(a)
    : a.startsWith("art.j")
      ? +a[5]
      : 3;
const names: Record<string, string> = {
  palm: "青苔滑石 山門半掩",
  sword: "鶴影橫空",
  tide: "拍岸 暗湧 江月倒懸 滄海回頭",
  reed: "蘆尖點露 斜風穿葦 一葉渡江 青簾萬里",
  plum: "扣冰 鳴玉 風過寒潭 雪盡春來",
  j00: "輕篙點水 浪底翻身",
  j01: "銀河瀉地 潮連三島 暮雨千帆 十三瀾",
  j10: "垂柳牽衣 飛絮穿簾",
  j11: "隔岸取燈 兩渡清波 暮色千鋒 長天一線",
  j20: "摘梅留香 冰封玉骨",
  j21: "孤峰回照 雪落無痕 銀崖千尺 萬籟俱寂",
  j30: "挑簷 擊鼓催更",
  j31: "枯枝探井 春風又生",
};
export const techniques: Record<
  string,
  { type: number; verse: string; effect: string; trace: string }
> = {};
export const repertoire: Record<string, string[]> = {};
for (const [a, row] of Object.entries(names)) {
  const key = "art." + a,
    base = art[key],
    ids = (repertoire[key] = [...base.moveIds]),
    sword = base.weaponTypes.includes("sword");
  for (const name of row.split(" ")) {
    const ix = ids.length,
      f = family(key),
      id = "move.rc" + a + "." + ix,
      type = (ix + f + (a.endsWith("0") ? 2 : 0)) % 4,
      multi = type === 1 || (ix === 7 && f === 1),
      windup = 4 + (ix % 4);
    const trace = (
      sword
        ? ["move.cloud", "move.wind", "move.willow", "move.reed"]
        : ["move.stone", "move.plum", "move.dust", "move.tide"]
    )[type];
    techniques[id] = {
      type,
      trace,
      effect:
        ["卸力護身兩秒", "連攜兩擊", "命中削弱招架", "三層借勢重擊"][type] +
        (ix === 7 ? " · 借勢收招" : ""),
      verse: [
        "橫臂卸去來勢，借力回身",
        "虛晃一招，後手如影隨形",
        "看破來路，搶入中宮",
        "足下生根，將一身勁力送出",
      ][type],
    };
    ids.push(id);
    const power = 10500 + ix * 850 + type * 240;
    moves[id] = {
      ...moves[ids[0]],
      artId: key,
      id,
      name,
      requiredLevel: [1, 5, 12, 22, 35, 48, 60, 78][ix],
      mpCost: 3 + ix,
      hitBonusBp: 100 + type * 100,
      rangeMm: (sword ? 2100 : 1580) + type * 80,
      windupTicks: windup,
      recoveryTicks: 9 + type,
      impactOffsetsTicks: multi ? [windup, windup + 3] : [windup],
      powerBpByHit: multi
        ? [Math.floor(power * 0.55), Math.floor(power * 0.58)]
        : [power],
      cooldownTicks: 24 + ix * 3,
      effects:
        type === 2
          ? [
              {
                kind: "guardBreak",
                on: "hit",
                value: 1250,
                durationTicks: 44,
                stackPolicy: "refresh",
              },
            ]
          : [],
    };
  }
}
