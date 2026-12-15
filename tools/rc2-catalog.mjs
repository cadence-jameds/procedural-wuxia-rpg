import { traveler } from "../tests/story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { rc2 as openRiver } from "../src/sim/progression.ts";
import { faculty, titles, gates } from "../src/sim/school.ts";
import { art, moves51 as moves, npc, item, loc } from "../src/content/data.ts";
import { clans } from "../src/content/north.ts";
import { manuals, extraMoves, limits, ranks } from "../src/content/jiang.ts";
import { foes51 } from "../src/sim/wild.ts";
import { note, category, filters } from "../src/content/goods.ts";
import { writeFileSync } from "node:fs";
const old = activateRC2(traveler()),
  base = openRiver(structuredClone(old));
const path = "docs/p51/";
const tables = (title, head, rows) =>
  "\n## " +
  title +
  "\n\n|" +
  head +
  "|\n|" +
  "---|".repeat(head.split("|").length) +
  "\n" +
  rows.map((r) => "|" + r.join("|") + "|\n").join("");
const arts = tables(
  "武學",
  "代號|名稱|類型|兵器|傳承|特性",
  Object.values(art).map((a) => [
    a.id,
    a.name,
    a.category,
    a.weaponTypes.join("、"),
    clans.find((c) => c.id === a.schoolId || "art." + c.id === a.id)?.name ??
      (manuals[a.id] ? "散傳" : "武館"),
    manuals[a.id] ?? "原有",
  ]),
);
const techniques = tables(
  "招式",
  "武學|招式代號|招式|開啟等級|內力|距離 mm|命中修正 bp|冷卻 tick|分段威力 bp|效果",
  Object.values(art).flatMap((a) =>
    (repertoire[a.id] ?? a.moveIds).map((x) => {
      const m = moves[x];
      return [
        a.name,
        x,
        m.name,
        m.requiredLevel,
        m.mpCost,
        m.rangeMm,
        m.hitBonusBp,
        m.cooldownTicks,
        m.powerBpByHit.join("/"),
        forms[x]?.effect ??
          extraMoves[x] ??
          (m.effects.length
            ? "破招"
            : m.impactOffsetsTicks.length > 1
              ? "連擊"
              : "直擊"),
      ];
    }),
  ),
);
const goods = tables(
  "物品與品質變體",
  "代號|名稱|類別|槽位|上限|價值|屬性|來源及用途",
  Object.values(item).map((x) => [
    x.id,
    x.name,
    filters[category(x.id)],
    x.equipSlot ?? "—",
    x.stackCap,
    x.basePrice,
    JSON.stringify(x.statModifiers),
    note(x.id),
  ]),
);
const people = tables(
  "職務與人物（海棠種子）",
  "代號|姓名|地區|身分|初始職階|傳授職位要求|武學與級別",
  Object.keys(npc)
    .filter((id) => !id.startsWith("wild."))
    .map((id) => {
      const a = base.actors[id],
        t = clans.flatMap((_, i) => faculty(i)).indexOf(id) % 6;
      return [
        id,
        a?.name ?? npc[id].name,
        a ? loc[a.locationId].name : "巡街",
        titles[t] ?? npc[id].role,
        t >= 0
          ? t === 5
            ? "掌門"
            : ranks[base.book.river.change.peers[id].rank]
          : "—",
        ranks[gates[t]] ?? "—",
        a
          ? Object.entries(a.arts)
              .map(([key, v]) => art[key].name + v.level)
              .join("、")
          : "街頭切磋",
      ];
    }),
);
const field = tables(
  "野外與掉落",
  "代號|人物|地區|等級|懸榜|秘籍|全本|殘頁|材料（滿包暫存）",
  foes51.map((a) => [
    a.id,
    a.name,
    loc[a.place].name,
    a.level,
    a.n < 15 ? "是" : "—",
    art[a.drop].name,
    a.rate + "%",
    100 - a.rate + "%",
    item[a.resource].name + " 100%",
  ]),
);
writeFileSync(
  path + "RC2_CATALOG.md",
  "# 江湖清冊\n" +
    arts +
    techniques +
    goods +
    people +
    field +
    tables(
      "職位與貢獻",
      "職位|累計",
      ranks.map((r, i) => [r, limits[i] ?? "另需繼承"]),
    ),
);
import { repertoire, techniques as forms } from "../src/content/scrolls.ts";
