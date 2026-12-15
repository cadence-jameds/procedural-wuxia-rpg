import { writeFileSync } from "node:fs";
import { begin } from "./rc2-model.mjs";
import { item } from "../src/content/data.ts";
import { note, remedies } from "../src/content/goods.ts";
import { recipe } from "../src/sim/life.ts";
import { job, commissions } from "../src/sim/duties.ts";
import { briefs } from "../src/presentation/duties.ts";
import { remedy, available, brewCost, rc3, timer } from "../src/sim/tonic.ts";
const states = [0, 1, 2].map((i) => rc3(begin(i)));
const herbs = (ids) => ids.map((id) => item[id].name).join("、");
const rows = [
  "# 藥囊與差帖清冊",
  "",
  "## 二十種新補品",
  "",
  "銀價與貢獻均為整包。青溪村、白沙鎮及藥泉谷共用每五分鐘的供貨額度。珍藥限藥泉谷且煉藥五級，門中兌換需第四位師父。行囊每疊上限 99 份，新補品不可轉賣。藥泉谷自行煉製一次得兩包，免銀，但消耗表列各一份材料。採集共用三十秒間隔。",
  "",
  "|補品|效果|每包份數|銀兩|貢獻|庫存包數|材料|",
  "|---|---|---:|---:|---:|---:|---|",
];
for (const a of remedy)
  rows.push(
    [
      "",
      a.name + (a.rare ? "（珍）" : ""),
      a.desc.trim(),
      a.pack,
      a.price,
      60 * a.price,
      available(states[0], a.n),
      a.seconds ? "不入爐" : herbs(brewCost(a.n)),
      "",
    ].join("|"),
  );
rows.push(
  "",
  "戰外間隔 " +
    timer.rest / 20 +
    " 秒，食飲持續期間不重疊。戰時恢復間隔 " +
    timer.combat / 20 +
    " 秒，最多 " +
    timer.limit +
    " 次，特殊藥間隔 " +
    timer.cure / 20 +
    " 秒。切磋、考校、大比禁藥。自動預設關閉，開啟後可設定保留量與是否動用珍藥。",
  "",
  "## 舊方與固定恢復量",
  "",
  "藥泉谷每張舊方學費五兩，每次得一份。下表為物品基價，並非藥鋪標價。",
  "",
  "|藥名|基價|功用|材料|",
  "|---|---:|---|---|",
);
for (const [n, name] of remedies.entries()) {
  const id = "item.pill" + n;
  rows.push(
    ["", name, item[id].basePrice, note(id), herbs(recipe(n)), ""].join("|"),
  );
}
rows.push(
  "",
  "## 三派三十六帖",
  "",
  "在師門差帖接令，循跡到現場，選擇處置，再回接引師父身旁交差。一般限前景一小時，救援十分鐘，大比無時限。離線不計。前三分鐘上評，交差後歇四分半。失敗可退帖重接，不退已消耗的錢藥。",
  "",
  "|類型|澄江社|葦渡門|照雪莊|風險|流程|",
  "|---|---|---|---|---:|---|",
);
for (const [n, kind] of commissions.entries()) {
  const tasks = states.map((s, i) => job(s, i, n));
  rows.push(
    ["", kind, ...tasks.map((d) => d.title), tasks[0].risk, briefs[n], ""].join(
      "|",
    ),
  );
}
rows.push(
  "",
  "巡查分三站。護送可暫停，交涉花一兩，繞行需至青溪村核路引。採集與尋物使用綁定本帖序號的憑據。追捕先查足跡，用證物勸降或攔截。護衛連戰先清伏兵後除首惡。救援可給金創藥、青葉草或出戰。",
  "",
  "門派事件依種子、支持度與前次處置抽出藏書、失蹤、失和、劫貨、挑戰或冬糧。出力一線另得潛能二、聲望二、貢獻三，另一線花二兩換支持二與交情三。",
  "",
  "基礎貢獻依累計貢獻所處級距，乘以 0.75 加每級風險 0.10 及每站 0.04 的係數，四捨五入。上評再乘 1.08 進位。潛能為四加風險的一半向下取整。另得金創藥，守門得續命散。滿包時到遺珍領取。",
  "",
);
writeFileSync("docs/p51/RC3_CATALOG.md", rows.join("\n"));
