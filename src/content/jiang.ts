// Shared tuning. Numeric IDs and authored lists are stable across saves.
export const ranks = [
  "雜役弟子",
  "外門弟子",
  "內門弟子",
  "真傳弟子",
  "執事",
  "長老",
  "傳功長老",
  "執法長老",
  "副掌門",
  "掌門",
];
export const limits = [0, 3501, 7001, 10501, 17501, 24501, 35001, 45501, 60001];
export const tuning = {
  service: 1800,
  contest: 3,
  quit: 10,
  betray: 80,
  capLoss: 2,
  maxLoss: 10,
  silver: 15,
  potential: 10,
  xp: 5,
  injury: 300,
  storage: 60,
};
export function catalog<T extends { id: string }>(rows: T[]) {
  const map: Record<string, T> = Object.create(null);
  for (const row of rows) {
    if (map[row.id] || !/^[a-z][a-z0-9_.]*$/.test(row.id))
      throw Error("內容識別碼衝突 " + row.id);
    map[row.id] = row;
  }
  return map;
}
import { art, moves51 as move } from "./data.ts";
import { clans } from "./north.ts";
export const manuals: Record<string, string> = {};
export const groups: Record<string, string> = {};
export const extraMoves: Record<string, string> = {};
export const kinds = {
  external: "外功",
  internal: "內功",
  lightness: "輕功",
  guard: "招架",
};
const branches = [
  ["浮舟掌", "江心十三疊", "百川訣", "碎浪步", "回瀾手"],
  ["飛絮劍", "渡影連環劍", "養葦經", "一葦行", "垂絲式"],
  ["折梅手", "孤峰落雪掌", "寒燈功", "履霜步", "封山訣"],
  ["長街短打", "枯木劍", "抱朴功", "踏月遊", "空碗式"],
];
const verses = [
  "輕舟離岸 斜渡煙汀 魚翻白浪 遠浦歸帆",
  "飛湍 碎玉 千里潮回 百川朝海",
  "沾衣 淩波 歸燕入簾 一線穿蘆",
  "照水 橫塘 斷虹分影 萬葦齊低",
  "寒枝 暗香 雪壓梅梢 一樹春回",
  "拂霜 摘星 群峰列壁 天地皆白",
  "叩門 過巷 醉挑燈火 一拳定市",
  "枯榮 盤根 空庭葉盡 古木參天",
];
export const syllabus = branches.map((row, i) =>
  row.map((name, j) => {
    const id = "art.j" + i + j,
      base = [
        "art." + ([1, 3].includes(i) && !(i === 3 && !j) ? "sword" : "palm"),
        "art." + (i === 1 || i === 3 ? "sword" : "palm"),
        "art.breath",
        "art.step",
        "art.guard",
      ][j];
    const a = art[base],
      sword = a.weaponTypes.includes("sword");
    const mod =
      [
        { mp: 8 + 2 * i, def: 3 - i },
        { evasion: 3 + i, speedMmPerSec: 220 - 40 * i },
        { guardBonusBp: 400 + i * 90, blockBp: 300 - i * 80 },
      ][j - 2] ?? {};
    const ids: string[] = [];
    art[id] = {
      ...a,
      id,
      name,
      schoolId: clans[i]?.id ?? null,
      passiveModifiers: mod,
      moveIds: ids,
    };
    groups[id] = [
      "基本" + (sword ? "劍法" : "掌法"),
      "基本" + (sword ? "劍法" : "掌法"),
      "基本內功",
      "基本輕功",
      "基本招架",
    ][j];
    manuals[id] =
      j >= 2
        ? [
            `內力上限 +${8 + 2 * i}，防禦 +${3 - i}`,
            `閃避 +${3 + i}，移速 +${220 - 40 * i} 毫米／秒`,
            `招架 +${(400 + i * 90) / 100}%，格擋 +${(300 - i * 80) / 100}%`,
          ][j - 2]
        : "";
    if (j < 2)
      verses[i * 2 + j].split(" ").forEach((name, k) => {
        const mid = "move.j" + i + j + k,
          m = move[a.moveIds[0]],
          type = k === 0 ? 0 : 1 + ((k + i + j * 2) % 4);
        const hits = type === 1 ? 2 : 1;
        const power = 9000 + i * 170 + j * 500 + k * 1820;
        const effect = [
          "平擊",
          "連擊兩次",
          "命中破勢三秒",
          "得手回氣六點",
          "借勢反擊 · 半血以下加成",
        ][type];
        extraMoves[mid] = effect;
        manuals[id] += (k ? "、" : "") + effect;
        ids.push(mid);
        move[mid] = {
          ...m,
          id: mid,
          artId: id,
          name,
          requiredLevel: [1, 10, 25, 40][k],
          rangeMm: (sword ? 2100 : 1550) + i * 45,
          windupTicks: 4 + k,
          impactOffsetsTicks: hits === 2 ? [4 + k, 8 + k] : [4 + k],
          mpCost: [0, 4, 7, 10][k],
          recoveryTicks: 9 + k,
          cooldownTicks: k ? 18 + 6 * k : 0,
          powerBpByHit:
            hits === 2
              ? [Math.floor(power * 0.55), Math.floor(power * 0.55)]
              : [power],
          effects:
            type === 2
              ? [
                  {
                    kind: "guardBreak",
                    on: "hit",
                    value: 900,
                    durationTicks: 60,
                    stackPolicy: "refresh",
                  },
                ]
              : [],
        };
      });
    return id;
  }),
);
