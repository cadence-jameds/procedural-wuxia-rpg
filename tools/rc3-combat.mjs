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
import { kit, rc3, remedy } from "../src/sim/tonic.ts";
import { at, begin } from "./rc2-model.mjs";
import { develop } from "../src/sim/peers.ts";
import { faculty } from "../src/sim/school.ts";
import { request } from "../src/sim/honor.ts";
import { cost } from "../src/sim/study.ts";
const kinds = [
  "遠弱",
  "野地",
  "相近",
  "同門",
  "切磋",
  "精英",
  "考校",
  "大比",
  "怒濤",
  "千葦",
  "雪嶺",
  "隱士",
  "爭掌",
  "對澄江",
  "對葦渡",
  "對照雪",
];
const groups = {},
  samples = +(process.argv[2] ?? 6),
  base = [0, 1, 2].map((i) => {
    const s = rc3(begin(i));
    s.activeTick = 24000;
    develop(s);
    return s;
  });
function add(k, v) {
  (groups[k] ??= []).push(v);
}
for (const [j, name] of kinds.entries())
  for (let i = 0; i < 5; i++)
    for (let z = 0; z < samples; z++) {
      const c = i % 3,
        s = structuredClone(base[c]),
        p = s.player,
        d = kit(s),
        style = z % 5,
        drug = Math.floor(z / 5) % 4,
        speed = [1, 2, 4][Math.floor(z / 20) % 3],
        trial = sites.filter((t) => t.stage === 2)[j - 8];
      const field = [0, 1, 2, 5, 11].includes(j),
        foe = foes51[j === 5 ? 24 + (z % 9) : j === 11 ? 33 + (z % 3) : z % 24];
      const id =
          trial?.npcIds[1] ??
          (j === 6
            ? faculty(c)[0]
            : j === 7
              ? faculty(c)[1]
              : j === 12
                ? faculty(c)[5]
                : j === 3
                  ? faculty(c)[2]
                  : "npc.master"),
        enemy = s.actors[id];
      const lv = field
        ? foe.level + (j === 0 ? 52 : j === 1 ? 10 : 0)
        : [3, 6, 7, 8, 9, 10, 12].includes(j)
          ? enemy.arts[enemy.loadout.external].level
          : [20, 40, 60, 80][z % 4];
      p.equipped.weapon = null;
      learn(s, p, i, lv);
      s.rngStreams.combat = seed("山海", i, j, z);
      const gear = Math.floor(z / 60) % 3;
      if (gear) {
        give(s, gear === 1 ? "item.g5q1" : "item.g5q4", 1);
        p.equipped.armor = bag(s).items.at(-1).instanceId;
      }
      if (z % 2) s.book.river.weights[repertoire[p.loadout.external][1]] = 3;
      Object.assign(d, { auto: drug === 3, hp: 48, style, speed });
      s.book.river.change.style = style;
      if (drug) give(s, drug === 2 ? "item.rx3" : "item.rx0", 3);
      if (field) {
        at(s, foe.place);
        for (const a of foes51.filter((a) => a.place === foe.place))
          s.book.river.kills[a.id] = 1;
        wildAction(s, "hunt", foe.id);
      } else {
        at(s, id);
        if (j === 4 || j >= 13) {
          learn(s, enemy, j === 4 ? i : j - 13, lv);
        }
        if (j === 3 || j === 7 || j === 12) request(s, "spar", id, "");
        else startBattle(s, id, "spar", false);
        if (j === 6) s.book.exam = s.activeCombat.battleId;
        if (j === 7) d.kind = "大比";
        if (j === 12) d.kind = "爭掌";
        if (j === 12) {
          const f = s.book.river.halls[c];
          Object.assign(f, {
            tutor: 5,
            support: 90,
            total: 84000,
            champ: p.id,
          });
          Object.assign(f.path, { rank: 8, crisis: 1 });
          for (const a of [
            "art." + ["tide", "reed", "plum"][c],
            syllabus[c][2],
          ])
            p.arts[a] = { level: Math.max(65, p.arts[a]?.level ?? 0), xp: 0 };
        }
      }
      let end = "",
        casts = 0,
        hit = 0;
      const a = p.arts[p.loadout.external],
        l = a.level,
        x = a.xp,
        initial = bag(s).silver;
      while (s.activeCombat) {
        s.activeTick++;
        if (
          (drug === 2 || drug === 1) &&
          p.hp < stats(s).hp * 0.45 &&
          !reason(s, drug === 2 ? 3 : 0)
        )
          eat(s, drug === 2 ? 3 : 0);
        for (const e of fight(s)) {
          if (e.type === "CombatEnded") end = e.outcome;
          if (e.actorId === p.id && e.type === "CastStarted") casts++;
          if (e.actorId === p.id && e.type === "HitResolved" && e.detail)
            hit = 1;
        }
      }
      assert(end);
      let xp = a.xp - x;
      for (let k = l; k < a.level; k++) xp += cost(k);
      const v = [
        d.ticks / 20,
        +(end === "sparWin"),
        casts,
        hit,
        d.used,
        d.heal,
        bag(s).silver - initial,
        xp,
        (s.activeTick - 24000) / 20,
        d.excess,
        s.book.river.change.flow[p.id].bursts > 0 ? 1 : 0,
        d.used * (drug === 2 ? 22 : 1 / 6),
      ];
      for (const k of [
        "全部",
        ["無甲", "普通甲", "珍品甲"][gear],
        name,
        teams[i],
        strategies[style],
        ["無補品", "手動低階", "手動珍藥", "自動"][drug],
        "×" + speed,
        name + "／" + teams[i],
        name + "／×" + speed,
        name + "／" + ["無", "低", "高", "自"][drug],
        teams[i] + "／" + (lv < 25 ? "初" : lv < 55 ? "中" : "高"),
      ])
        add(k, v);
    }
import { eat, reason } from "../src/sim/tonic.ts";
const rows = [
  "組別,場數,平均秒,中位秒,P10秒,P90秒,勝率%,出招,機制提示%,服藥,恢復,溢出,爆發率%,銀收入每戰時小時,藥價每戰時小時,熟練每戰時小時",
];
for (const [k, g] of Object.entries(groups)) {
  g.sort((a, b) => a[0] - b[0]);
  const avg = (i) => g.reduce((t, r) => t + r[i], 0) / g.length,
    hr = 3600 / avg(8),
    q = (n) => g[Math.floor((g.length - 1) * n)][0];
  rows.push(
    [
      k,
      ...[
        g.length,
        avg(0),
        q(0.5),
        q(0.1),
        q(0.9),
        avg(1) * 100,
        avg(2),
        avg(3) * 100,
        avg(4),
        avg(5),
        avg(9),
        avg(10) * 100,
        avg(6) * hr,
        avg(11) * hr,
        avg(7) * hr,
      ].map((x) => +x.toFixed(3)),
    ].join(","),
  );
}
console.log(
  rows
    .filter((v) => kinds.includes(v.split(",")[0]) || v.startsWith("全部"))
    .map((x) => x.split(",").slice(0, 7).join(" "))
    .join("\n"),
);
if (samples >= 625)
  writeFileSync("docs/p51/RC3_COMBAT.csv", rows.join("\n") + "\n");
