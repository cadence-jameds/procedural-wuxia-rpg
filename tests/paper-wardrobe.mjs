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
        w.rank >= 5
          ? "金邊"
          : w.rank >= 3
            ? "腰牌"
            : w.rank > 0
              ? "派色腰帶"
              : "",
        w.chief ? "冠與披肩" : "",
        w.champ ? "首席肩章與穗" : "",
        w.coat ? "#" + w.coat.toString(16).padStart(6, "0") : "依差事",
      ]
        .filter(Boolean)
        .join("、"),
    ].join("|"),
  );
}
writeFileSync("docs/art-rc2/CHARACTERS.md", table.join("\n") + "\n");
import { appendFileSync } from "node:fs";
appendFileSync(
  "docs/art-rc2/CHARACTERS.md",
  `
## 玩家與職位

回到 RC4 臉部半徑 0.206、斗笠半徑 0.52，保留交領、辮髮、霜鬚、袖口及衣褶。近身時加繡澄江浪邊、葦渡葉片、照雪五瓣梅。玩家仍可在設定摘下斗笠。低階素衣，外門用派色腰帶，內門繡邊，真傳或親傳繫牌，長老以上金邊，首席加肩飾與穗，掌門冠、寬領及披肩。角色 ID、世界種子固定，外觀隨目前職務及裝備重算，不改存檔。表格為單一受控世界，動態補位及任職依即時身分為準。小於 37 像素每公尺的非特寫簡化袖繡與管面。${"\n"}`,
);
