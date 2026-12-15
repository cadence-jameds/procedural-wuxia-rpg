import { traveler } from "../tests/story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { rc2 } from "../src/sim/progression.ts";
import { stats, bag, seed } from "../src/core/math.ts";
import { syllabus } from "../src/content/jiang.ts";
import { art, moves51 } from "../src/content/data.ts";
import { repertoire, strategies } from "../src/content/scrolls.ts";
import { give } from "../src/sim/inventory.ts";
import { startBattle, retreat, fight } from "../src/sim/combat.ts";
import { sites } from "../src/content/gates.ts";
import { anchor } from "../src/world/world.ts";
import { foes51, wildAction } from "../src/sim/wild.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const src = rc2(activateRC2(traveler())),
  teams = ["澄江", "葦渡", "照雪", "散傳", "跨派"],
  opponents = [
    ...teams.slice(0, 3),
    "高十級",
    "一般",
    "精英",
    "隱士",
    "怒濤",
    "千葦",
    "雪嶺",
  ];
function learn(s, a, n, l) {
  const ids =
    n === 4
      ? [syllabus[1][1], syllabus[0][2], syllabus[2][3], syllabus[3][4]]
      : syllabus[n].slice(1);
  for (const [i, k] of [
    "external",
    "internal",
    "lightness",
    "guard",
  ].entries()) {
    a.arts[ids[i]] = { level: l, xp: 0 };
    a.loadout[k] = ids[i];
  }
  if (art[ids[0]].weaponTypes.includes("sword")) {
    give(s, "item.sword", 1);
    const x = bag(s).items.at(-1);
    if (a !== s.player) bag(s, a).items.push(bag(s).items.pop());
    a.equipped.weapon = x.instanceId;
  }
  a.hp = stats(s, a).hp;
  a.mp = stats(s, a).mp;
}
const results = {},
  counts = {},
  samples = Number(process.argv[2] || 120);
for (let i = 0; i < 5; i++)
  for (let j = 0; j < 10; j++)
    for (let k = 0; k < 5; k++) {
      const row = (results[[teams[i], opponents[j], strategies[k]].join("|")] =
        {
          n: 0,
          w: 0,
          t: 0,
          d: 0,
          mp: 0,
          stance: 0,
          burst: 0,
          cc: 0,
          esc: 0,
          attempt: 0,
        });
      for (let z = 0; z < samples + 6; z++) {
        const s = structuredClone(src),
          p = s.player,
          c = s.book.river.change,
          l = [15, 30, 55, 80][z % 4];
        s.rngStreams.combat = seed("比武", j, z);
        learn(s, p, i, l);
        c.style = k;
        if (z % 3 === 0)
          s.book.river.weights[repertoire[p.loadout.external][1]] = 3;
        if (j >= 4 && j < 7) {
          const a = foes51[[z % 24, 24 + (z % 9), 33 + (z % 3)][j - 4]];
          Object.assign(p, anchor(a.place), { locationId: a.place });
          for (const o of foes51.filter((o) => o.place === a.place))
            s.book.river.kills[o.id] = 1;
          wildAction(s, "hunt", a.id);
        } else {
          const id =
              j >= 7
                ? sites.filter((t) => t.stage === 2)[j - 7].npcIds[1]
                : "npc.master",
            a = s.actors[id];
          if (j < 4) {
            a.attributes = { ...p.attributes };
            a.baseModifiers = {};
            learn(s, a, j % 3, l + (j === 3 ? 10 : 0));
          }
          Object.assign(p, {
            xMm: a.xMm,
            zMm: a.zMm,
            locationId: a.locationId,
          });
          startBattle(s, id, "spar", false);
        }
        const id = s.activeCombat.actorIds[1],
          escape = z >= samples;
        let end = "",
          hit = false;
        while (s.activeCombat) {
          s.activeTick++;
          if (escape && s.activeTick === 2) retreat(s);
          for (const e of fight(s)) {
            if (e.type === "CombatEnded") end = e.outcome;
            if (escape || e.actorId !== p.id) continue;
            if (e.type === "HitResolved") {
              row.d += e.appliedDamage;
              hit ||= !!e.detail;
            }
            if (e.type === "CastStarted")
              counts[e.moveId] = (counts[e.moveId] ?? 0) + 1;
          }
        }
        assert.ok(end);
        if (escape) {
          row.attempt++;
          row.esc += +(end === "retreat");
          continue;
        }
        const v = c.flow[p.id];
        row.n++;
        row.t += s.activeTick;
        row.w += +(end === "sparWin");
        row.mp += v.used;
        row.stance += +hit;
        row.burst += +(v.bursts > 0);
        row.cc += c.flow[id].control;
      }
    }
const sum = (rows) =>
  rows.reduce((acc, r) => {
    for (const k in r) acc[k] = (acc[k] || 0) + r[k];
    return acc;
  }, {});
const f = (x) => +x.toFixed(3),
  metrics = (r) => [
    r.n,
    f((100 * r.w) / r.n),
    f(r.t / r.n / 20),
    f(r.d / r.n),
    f(r.mp / r.n),
    f((r.stance / r.n) * 100),
    f((r.burst / r.n) * 100),
    f((r.cc / r.t) * 100),
    r.esc + "/" + r.attempt,
  ];
const all = sum(Object.values(results)),
  casts = Object.values(counts).reduce((a, b) => a + b);
console.log(all, metrics(all));
if (samples === 120) {
  const rows = Object.entries(results),
    csv = [
      "配置,對手,風格,場數,勝率%,秒,傷害,內耗,勢及反制提示率%,爆發率%,控制窗%,撤退成功",
      ...rows.map(([x, r]) => x.split("|").concat(metrics(r)).join(",")),
    ];
  writeFileSync("docs/p51/RC2_DUELS.csv", csv.join("\n") + "\n");
  writeFileSync(
    "docs/p51/RC2_COMBAT.md",
    "# 正式引擎交手\n\n每組 120 場，15、30、55、80 級輪流，三分一提高第二式偏好。三派對練為受控配裝，雙方同屬性，對手使用預設戰法。另設高十級澄江對手，野地及試煉依角色原設定。各組另六場於第二步撤退。逐組見 RC2_DUELS.csv。勢與反制計至少一則提示，控制窗為施加的凝滯步數除以交手步數，有部分可能與收招重合。\n\n|配置|場|勝率%|秒|傷害|內耗|提示%|爆發%|控制窗%|撤退|\n|---|---|---|---|---|---|---|---|---|---|\n" +
      [...teams, ...strategies, "總計"]
        .map(
          (n) =>
            "|" +
            [
              n,
              ...metrics(
                sum(
                  rows
                    .filter(
                      ([x]) =>
                        n === "總計" ||
                        x.startsWith(n + "|") ||
                        x.endsWith("|" + n),
                    )
                    .map((r) => r[1]),
                ),
              ),
            ].join("|") +
            "|",
        )
        .join("\n") +
      "\n\n## 主動方出招比重\n\n" +
      Object.values(repertoire)
        .flat()
        .map(
          (id) =>
            "- " +
            moves51[id].name +
            " " +
            (counts[id] ?? 0) +
            "／" +
            casts +
            "（" +
            f(((counts[id] ?? 0) / casts) * 100) +
            "%）",
        )
        .join("\n") +
      "\n",
  );
}
