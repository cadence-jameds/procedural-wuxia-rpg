import { sample } from "../tools/rc4-arena.mjs";
import { wardrobe } from "../src/presentation/costume.ts";
import { foes51 } from "../src/sim/wild.ts";
import { guides } from "../src/presentation/street.ts";
import { npc } from "../src/content/data.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const s = sample(8, 0, "C", 80);
const table = [
  "# 人物服飾取樣",
  "受控世界「" +
    s.worldSeed +
    "」。身形、頭髮由世界種子與角色識別碼決定。外袍依門派及職業，玩家改投後隨之改變，佩劍隨裝卸。高階門人追加滾邊與肩帶。",
  "",
  "人物｜所屬｜辨識特徵".replaceAll("｜", "|"),
  "---|---|---",
];
for (const a of [s.player, ...Object.values(s.actors), ...foes51, ...guides]) {
  const w = wardrobe(s, a.id);
  assert.deepEqual(wardrobe(s, a.id), w);
  table.push(
    [
      a.name,
      ["澄江寬袖", "葦渡短打", "照雪長衫"][w.clan] || "江湖",
      [
        w.trade,
        w.beard ? "霜髮長鬚" : w.elder ? "霜髮" : w.n % 2 ? "束髮垂辮" : "束髻",
        w.rank >= 5 ? "肩帶" : "",
        w.coat ? "#" + w.coat.toString(16).padStart(6, "0") : "依差事",
      ]
        .filter(Boolean)
        .join("、"),
    ].join("|"),
  );
}
writeFileSync("docs/art/ART_FIGURES.md", table.join("\n") + "\n");
