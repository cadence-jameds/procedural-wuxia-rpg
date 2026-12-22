import { item } from "./data.ts";
export const grades = ["粗製", "普通", "精良", "上品", "珍品"];
export const equipment =
  "湛水劍 竹影劍 寒汀劍 青篾衫 鹿皮襖 石紋袍 藤護腕 玄鐵護腕 流蘇腰帶 玄青靴 沾露履 珊瑚扣".split(
    " ",
  );
export const herbs = "紫竹筍 赭石 石乳 天山蓮 江珠 蘆根 寒梅 藥泉芝 沙金".split(
  " ",
);
export const remedies = ["回春散", "養元丸", "接骨膏", "凝神丹"];
export const stock: string[] = [];
export const category = (id: string) =>
  id.startsWith("item.book")
    ? 4
    : item[id].equipSlot
      ? 1
      : item[id].category === "quest"
        ? 5
        : item[id].category === "material"
          ? 3
          : 2;
export const filters = ["全部", "裝備", "消耗品", "材料", "秘籍", "任務"];
export const note = (id: string) =>
  id.startsWith("item.find")
    ? sources[+id.slice(9)]
    : id.startsWith("item.m")
      ? "野外或市集 · 煉藥及典賣"
      : id.startsWith("item.g")
        ? "村鎮市集 · " + (item[id].weaponType ? "須習流雲劍法" : "可直接穿戴")
        : id.startsWith("item.boo")
          ? "藏書閣、書肆或野外 · 研讀習武"
          : id.startsWith("item.pill")
            ? "藥泉谷煉製 · " +
              [
                "補氣血八十",
                "回內力八十",
                "縮短重傷一分鐘",
                "兩分鐘內命中添六",
              ][+id.slice(-1)]
            : id === "item.writ"
              ? "巡值信物 · 可換三張殘頁"
              : id === "item.order"
                ? "懸榜憑據 · 可換一張殘頁"
                : id === "item.tip"
                  ? "市集 · 參悟主修外功"
                  : id === "item.herb"
                    ? "青溪村 · 贈禮、救人及配藥"
                    : "江湖所得 · 可裝備";
for (const [n, name] of equipment.entries()) {
  const slot =
    n < 3
      ? "weapon"
      : n < 6
        ? "armor"
        : n === 9 || n === 10
          ? "shoes"
          : "accessory";
  for (const [q, g] of grades.entries()) {
    const id = "item.g" + n + "q" + q;
    stock.push(id);
    item[id] = {
      id,
      name: g + "·" + name,
      equipSlot: slot,
      quality: (["normal", "normal", "fine", "superior", "rare"] as const)[q],
      category: slot === "shoes" ? "armor" : slot,
      stackCap: 1,
      basePrice: 9 + n + q * q * 4,
      ...(slot === "weapon" ? { weaponType: "sword" as const } : {}),
      statModifiers: {
        [[
          "atk",
          "atk",
          "atk",
          "def",
          "def",
          "def",
          "accuracy",
          "def",
          "mp",
          "evasion",
          "evasion",
          "hp",
        ][n]]: (2 + (n % 3) + q) * (n === 8 || n === 11 ? 3 : 1),
      },
    };
  }
}
for (const [i, name] of [
  ...herbs,
  ...remedies,
  "師門木牌",
  "懸榜回條",
  "拆招秘訣",
].entries()) {
  const id =
    i < 9
      ? "item.m" + i
      : i < 13
        ? "item.pill" + (i - 9)
        : ["item.writ", "item.order", "item.tip"][i - 13];
  item[id] = {
    id,
    name,
    stackCap: 20,
    quality: "normal",
    category:
      i < 9 ? "material" : i === 13 || i === 14 ? "quest" : "consumable",
    basePrice: i < 9 ? 4 + i : i === 15 ? 12 : 10,
    statModifiers: {},
  };
  if (i < 9 || i === 15) stock.push(id);
}
export const finds =
  "潮紋令 青葦符 雪莊玉簡 江社薦書 渡門薦書 雪莊薦書 浪底手札 秋水劍譜 梅枝殘篇 冰心芝 碧髓丹 溫脈散 凝霜露 靜心丸 溪山參 浪紋腕甲 葦編護腰 雪狐披肩 掌門手諭 古劍銘 劍客筆記".split(
    " ",
  );
export const sources = finds.map((name, n) => {
  const id = "item.find" + n,
    gear = n >= 15 && n <= 17;
  item[id] = {
    id,
    name,
    stackCap: gear ? 1 : 10,
    basePrice: 10 + n,
    category: gear ? "accessory" : "consumable",
    quality: "fine",
    ...(gear ? { equipSlot: "accessory" as const } : {}),
    statModifiers:
      n === 15
        ? { blockBp: 450 }
        : n === 16
          ? { evasion: 4 }
          : n === 17
            ? { def: 5 }
            : {},
  };
  return (
    (n === 18
      ? "任一門派守山"
      : n < 6
        ? ["澄江社", "葦渡門", "照雪莊"][n % 3] + "交差"
        : n < 9
          ? "野地探尋"
          : n < 15
            ? "野外採集"
            : n < 18
              ? "本派野地精英"
              : "野外精英") +
    " · " +
    (n < 3
      ? "本門聲望添五"
      : n < 6
        ? "本門破格引薦"
        : n < 9
          ? "換同派進階外功兩頁"
          : n < 15
            ? [
                "氣血添六十",
                "內力添九十",
                "重傷減兩分鐘",
                "凝神三分鐘",
                "內力添五十",
                "氣血添九十",
              ][n - 9]
            : gear
              ? "可佩帶"
              : n === 18
                ? "門產添十"
                : n === 19
                  ? "枯木劍兩頁"
                  : "潛能添二")
  );
});
