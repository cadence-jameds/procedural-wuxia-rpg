// Controlled combat only. Snapshot the same file into an archived RC3 tree.
import { begin, at } from "./rc2-model.mjs";
import { rc3, kit } from "../src/sim/tonic.ts";
import { foes51, wildAction } from "../src/sim/wild.ts";
import { stats, bag, seed, level } from "../src/core/math.ts";
import { art, moves51 as moves, item } from "../src/content/data.ts";
import { syllabus } from "../src/content/jiang.ts";
import { clans } from "../src/content/north.ts";
import { repertoire, techniques } from "../src/content/scrolls.ts";
import { sites } from "../src/content/gates.ts";
import { develop } from "../src/sim/peers.ts";
import { faculty, school } from "../src/sim/school.ts";
import { request } from "../src/sim/honor.ts";
import { startBattle, fight } from "../src/sim/combat.ts";
import { give } from "../src/sim/inventory.ts";
import { writeFileSync } from "node:fs";
export const kinds =
    "遠弱 普通 同級 同門 切磋 精英 考校 大比 怒濤 千葦 雪嶺 隱士 爭掌".split(
      " ",
    ),
  teams = "澄江 葦渡 照雪 散傳 跨派".split(" ");
const bases = new Map();
export function sample(
  j,
  z,
  profile = "B",
  lvl = 0,
  left = z % 3,
  right = -1,
  beforeHunt = false,
) {
  const mirror = right >= 0,
    c = left % 3,
    iq = [10, 13, 16][Math.floor(z / 3) % 3],
    key = c + "-" + (z % 13) + "-" + iq;
  if (!bases.has(key)) {
    const s = rc3(begin(c, iq, "雪" + (z % 13)));
    s.activeTick = 24000;
    develop(s);
    bases.set(key, s);
  }
  const s = structuredClone(bases.get(key)),
    p = s.player,
    d = kit(s),
    river = s.book.river,
    f = river.halls[c],
    list = faculty(c);
  const wild = [0, 1, 2, 5, 11].includes(j),
    foe =
      foes51[
        j === 5
          ? 24 + (Math.floor(z / 3) % 9)
          : j === 11
            ? 33 + (Math.floor(z / 3) % 3)
            : (z + Math.floor(z / 24)) % 24
      ];
  const id = wild
    ? foe.id
    : j >= 8 && j <= 10
      ? sites.filter((x) => x.stage === 2)[j - 8].npcIds[1]
      : j === 6
        ? list[0]
        : j === 7
          ? list[1]
          : j === 3
            ? list[2]
            : j === 12
              ? f.leader
              : "npc.master";
  const L =
    lvl ||
    [
      foe.level + 45,
      foe.level + 10,
      foe.level,
      52,
      55,
      foe.level,
      25,
      38,
      28,
      35,
      42,
      foe.level,
      96,
    ][j];
  const q = mirror ? 1 : "ABCD".indexOf(profile[0]),
    style = mirror ? 0 : Math.floor(z / 9) % 5;
  // Vary initiative via the combat seed and reverse the approach axis.
  s.rngStreams.combat = seed("照影", j, z, L);
  d.speed = [1, 2, 4][Math.floor(z / 5) % 3];
  d.auto = !mirror && q > 0;
  d.hp = q === 1 ? 40 : 65;
  d.rare = q === 3;
  river.change.style = style;
  const load = (a, n) => {
    const tied = n % 3;
    const candidate = j === 12 && profile === "B";
    const path =
      n === 4
        ? [syllabus[1][1], syllabus[0][2], syllabus[2][3], syllabus[3][4]]
        : syllabus[n].slice(1);
    const ids =
      mirror || q >= 2 || candidate
        ? path
        : [
            q === 0 ? "art.palm" : "art." + clans[tied].id,
            L >= 35 && q ? syllabus[tied][2] : "art.breath",
            "art.step",
            "art.guard",
          ];
    for (const [k, slot] of [
      "external",
      "internal",
      "lightness",
      "guard",
    ].entries()) {
      const id = ids[k];
      a.arts[id] = {
        level:
          !k || mirror
            ? L
            : Math.max(
                1,
                Math.round(L * [0.25, candidate ? 0.93 : 0.55, 0.9, 1][q]),
              ),
        xp: 0,
      };
      a.loadout[slot] = id;
    }
    const gear = (name) => {
      const t = "item." + name,
        instanceId = "inst." + s.nextGlobalEventSeq++;
      bag(s, a).items.push({
        templateId: t,
        instanceId,
        quantity: 1,
        rolledModifiers: {},
        boundFlag: true,
      });
      a.equipped[item[t].equipSlot] = instanceId;
    };
    a.equipped.weapon = null;
    if (art[ids[0]].weaponTypes.includes("sword"))
      gear("g0q" + [1, 1, 2, 4][q]);
    gear("g5q" + [1, 1, 2, 4][q]);
    if (q >= 2 || candidate) {
      gear("g10q" + (q === 3 ? 4 : 2));
      gear("g11q" + (q === 3 ? 4 : 2));
    }
    a.hp = stats(s, a).hp;
    a.mp = stats(s, a).mp;
  };
  load(p, left);
  if (!mirror && q) {
    give(s, q === 3 ? "item.rx3" : "item.rx0", 3);
    if (q === 3) d.slots[0] = 3;
  }
  if (q >= 2) river.weights[repertoire[p.loadout.external][2]] = 2 + (z % 2);
  if (wild) {
    at(s, foe.place);
    for (const x of foes51.filter((x) => x.place === foe.place))
      river.kills[x.id] = 1;
    if (!beforeHunt) wildAction(s, "hunt", id);
  } else {
    at(s, id);
    if (mirror) {
      const e = s.actors[id];
      for (const k of ["attributes", "baseModifiers", "combatPolicy", "realm"])
        e[k] = structuredClone(p[k]);
      load(e, right);
    }
    if (j === 7) {
      f.season = 0;
      school(s, "contest", "", "");
    } else if (j === 12) {
      Object.assign(f, { total: 84000, tutor: 5, support: 90, champ: p.id });
      Object.assign(f.path, { rank: 8, crisis: 3 });
      for (const a of ["art." + clans[c].id, syllabus[c][2]])
        p.arts[a] ??= { level: 65, xp: 0 };
      if (L >= 60) {
        p.arts["art." + clans[c].id].level = Math.max(
          60,
          p.arts["art." + clans[c].id].level,
        );
        p.arts[syllabus[c][2]].level = Math.max(
          45,
          p.arts[syllabus[c][2]].level,
        );
        school(s, "lead", "duel", "");
      } else {
        // Boundary fixture: dormant qualifying arts keep succession legal.
        p.arts[syllabus[c][0]] = { level: 60, xp: 0 };
        p.arts[syllabus[c][2]].level = Math.max(
          45,
          p.arts[syllabus[c][2]].level,
        );
        school(s, "lead", "duel", "");
      }
    } else if (j === 4 && profile === "B死") request(s, "death", id, "");
    else if (j === 3 || j === 4) request(s, "spar", id, "");
    else {
      startBattle(s, id, "spar", false);
      if (j === 6) s.book.exam = s.activeCombat.battleId;
    }
  }
  const e = s.actors[id];
  if (mirror) {
    e.xMm = p.xMm + (z % 2 ? 1 : -1) * 850;
    e.zMm = p.zMm;
  }
  return s;
}
export function duel(j, z, profile, L, left, right) {
  const s = sample(j, z, profile, L, left, right),
    p = s.player,
    b = s.activeCombat,
    e = s.actors[b.actorIds[1]],
    d = kit(s),
    key = p.loadout.external,
    l = level(p, "external"),
    eligible = repertoire[key].some(
      (x) =>
        moves[x].requiredLevel <= l &&
        (moves[x].requiredLevel >= 40 || techniques[x]?.type === 3),
    );
  let end,
    casts = 0,
    hit = 0,
    def = 0,
    dodge = 0,
    parry = 0,
    damage = 0,
    detail = 0,
    peak = 0,
    tries = 0,
    roll = 0;
  const v = s.book.river.change.flow[p.id];
  while (s.activeCombat) {
    s.activeTick++;
    for (const x of fight(s)) {
      if (x.type === "CombatEnded") end = x.outcome;
      if (x.type === "CastStarted" && x.actorId === p.id) {
        casts++;
        if (
          v.n >= 3 &&
          (moves[x.moveId].requiredLevel >= 40 ||
            techniques[x.moveId]?.type === 3)
        )
          tries++;
      }
      if (x.type !== "HitResolved" || x.result === "cancel") continue;
      if (x.actorId === p.id) {
        roll++;
        if (x.appliedDamage) hit++;
        if (x.detail) detail = 1;
        damage += x.appliedDamage;
      } else {
        def++;
        if (x.result === "dodge") dodge++;
        if (x.result === "parry") parry++;
      }
    }
    peak = Math.max(peak, v.n);
  }
  if (!end) throw Error("未結算");
  return [
    kinds[j],
    profile,
    l,
    teams[left],
    teams[right] || e.name,
    z,
    end,
    d.ticks / 20,
    casts,
    hit,
    roll,
    dodge,
    parry,
    def,
    detail,
    +eligible,
    peak,
    tries,
    v.bursts,
    damage,
    v.used,
    d.used,
    d.speed,
    s.book.river.change.style,
  ].join(",");
}
if (process.argv[1]?.endsWith("rc4-arena.mjs")) {
  const [mode, count, file] = process.argv.slice(2),
    m = +count,
    rows = [
      "類,配置,級,派,敵,種,結果,秒,招,命,攻,閃,架,守,效,資格,峰,試,爆,傷,耗,藥,速,策",
    ];
  const add = (...args) => rows.push(duel(...args));
  if (mode === "matrix") {
    for (let l of [20, 40, 60, 80, 100])
      for (let a = 0; a < 5; a++)
        for (let b = a; b < 5; b++)
          for (let z = 0; z < m; z++)
            add(4, z, a === b ? "鏡" : "陣", l, z % 2 ? b : a, z % 2 ? a : b);
  } else
    for (const j of mode.split(",").map(Number)) {
      for (let z = 0; z < m; z++) add(j, z, "B", 0, z % 3);
      if (m >= 900)
        for (const q of "ABCD")
          for (const l of [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100])
            for (let z = 0; z < 60; z++)
              add(j, 3000 + z, q + "階", l, q === "D" ? 4 : z % 3);
      const f = rows
        .filter((x) => x.startsWith(kinds[j] + ",B,"))
        .map((x) => x.split(","));
      console.log(
        kinds[j],
        ...[
          (a) => +(a[6] === "sparWin"),
          (a) => +a[7],
          (a) => +(+a[18] > 0),
        ].map((fn) => (f.reduce((r, x) => r + fn(x), 0) / m).toFixed(3)),
      );
    }
  writeFileSync(file, rows.join("\n") + "\n");
}
