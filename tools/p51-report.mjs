import { traveler } from "../tests/story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { openRiver } from "../src/sim/river.ts";
import { faculty, titles, gates } from "../src/sim/school.ts";
import { art, moves51 as moves, npc, item, loc } from "../src/content/data.ts";
import { clans } from "../src/content/north.ts";
import {
  manuals,
  syllabus,
  extraMoves,
  limits,
  ranks,
} from "../src/content/jiang.ts";
import { foes51 } from "../src/sim/wild.ts";
import { note, category, filters, grades } from "../src/content/goods.ts";
import { writeFileSync } from "node:fs";
import { step, equip } from "../src/sim/game.ts";
import { give } from "../src/sim/inventory.ts";
import { bag, stats, seed } from "../src/core/math.ts";
import { startBattle } from "../src/sim/combat.ts";
import { pack } from "../src/persistence/save.ts";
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
  "武學|招式|開啟等級|內力|距離 mm|冷卻 tick|分段威力 bp|效果",
  Object.values(art).flatMap((a) =>
    a.moveIds.map((x) => {
      const m = moves[x];
      return [
        a.name,
        m.name,
        m.requiredLevel,
        m.mpCost,
        m.rangeMm,
        m.cooldownTicks,
        m.powerBpByHit.join("/"),
        extraMoves[x] ?? (m.effects.length ? "破招" : "原有"),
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
  "代號|姓名|地區|身分|傳授職位要求|武學與級別",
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
  "人物|地區|等級|懸榜|秘籍|全本|殘頁|材料（有空格）",
  foes51.map((a) => [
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
  path + "CATALOG.md",
  "# 江湖清冊\n" +
    arts +
    techniques +
    goods +
    people +
    field +
    tables(
      "職位與貢獻",
      "職位|累計|最早巡值次數",
      ranks.map((r, i) => [
        r,
        limits[i] ?? "另需繼承",
        Math.ceil((limits[i] ?? 60001) / 1800),
      ]),
    ),
);
console.log(
  "bytes RC3 / 51",
  ...[old, base].map((s) => Buffer.byteLength(JSON.stringify(s))),
);
let results = [];
for (const id of [syllabus[0][1], syllabus[1][1], syllabus[2][1], "art.palm"])
  for (const lv of [10, 25, 40])
    for (const quality of [0, 4])
      for (const rank of [0, 8]) {
        let wins = 0,
          t = 0;
        for (let i = 0; i < 30; i++) {
          const s = structuredClone(base),
            p = s.player,
            e = s.actors["npc.master"];
          s.rngStreams.combat = seed("楚江", i);
          s.book.teacher = "npc.tide";
          s.book.river.halls[0].total = limits[rank];
          p.arts[id] = { level: lv, xp: 0 };
          p.loadout.external = id;
          p.arts["art.breath"].level = lv;
          p.arts["art.guard"].level = lv;
          p.arts["art.step"].level = lv;
          if (art[id].weaponTypes.includes("sword")) {
            p.arts["art.sword"] = { level: 1, xp: 0 };
            give(s, "item.sword", 1);
            equip(s, "weapon", bag(s).items.at(-1).instanceId);
          }
          give(s, "item.g3q" + quality, 1);
          equip(s, "armor", bag(s).items.at(-1).instanceId);
          Object.assign(p, {
            locationId: e.locationId,
            xMm: e.xMm,
            zMm: e.zMm,
            hp: stats(s).hp,
            mp: stats(s).mp,
          });
          startBattle(s, e.id, "spar", false);
          while (s.activeCombat) {
            const r = step(s);
            if (r.events.some((v) => v.outcome === "sparWin")) wins++;
          }
          t += s.activeTick;
        }
        results.push([
          art[id].name,
          lv,
          grades[quality],
          ranks[rank],
          wins + "/30",
          ((wins / 30) * 100).toFixed(1) + "%",
          (t / 600).toFixed(1),
        ]);
      }
writeFileSync(
  path + "BALANCE.md",
  "# 同種子對練\n\n每格 30 個戰鬥種子，海棠種子角色，外功、吐納、招架和步法同級，青篾衫兩端品質。劍路用木劍。對手為程師父，重置雙方後執行正式逐幀戰鬥至結算。職位無永久戰力加成。\n" +
    tables("勝場與平均交手時間", "外功|級別|衣物|職位|勝場|勝率|秒", results),
);
