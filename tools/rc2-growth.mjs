import { begin, at } from "./rc2-model.mjs";
import { stats, bag } from "../src/core/math.ts";
import { training } from "../src/sim/study.ts";
import { lesson } from "../src/sim/progression.ts";
import { seasons, faculty, school, grade, gates } from "../src/sim/school.ts";
import { duties, required, qualifications } from "../src/sim/duties.ts";
import { clans } from "../src/content/north.ts";
import { syllabus, ranks } from "../src/content/jiang.ts";
import { startActivity, settle } from "../src/sim/time.ts";
import { fight, startBattle } from "../src/sim/combat.ts";
import { wildAction, foes51 } from "../src/sim/wild.ts";
import { writeFileSync } from "node:fs";
const rows = [
    "門派,悟性選項,實際悟性,玩法,等級,小時,已用潛能,餘潛能,累計貢獻,餘銀,委託次數,勝考校",
  ],
  career = [
    "門派,悟性選項,實際悟性,玩法,小時,職位或師父,外功,內功,累計貢獻,已用潛能",
  ];
const plans = [
  "閉關",
  "只辦差",
  "請教",
  "探索",
  "混合",
  "極限",
  "巡值",
  "繼承",
];
function play(i, iq, mode, rest = false) {
  const label = rest ? "探索調息" : plans[mode];
  const real = Math.max(10, Math.min(iq, 16)),
    s = begin(i, real),
    p = s.player,
    b = s.book,
    j = b.river,
    f = j.halls[i],
    v = f.path,
    c = clans[i],
    list = faculty(i),
    main = p.loadout.external,
    inner = syllabus[i][2],
    soul = () => p.arts[inner]?.level ?? 0;
  let spent = 0,
    rank = 0,
    goal = 10,
    total = 0;
  const stamp = (what) =>
    career.push(
      [
        c.name,
        iq,
        real,
        label,
        +(total / 72000).toFixed(3),
        what,
        p.arts[main].level,
        soul(),
        f.total,
        spent,
      ].join(","),
    );
  const record = () => {
    while (goal <= p.arts[main].level) {
      rows.push(
        [
          c.name,
          iq,
          real,
          label,
          goal,
          +(total / 72000).toFixed(4),
          spent,
          b.study.potential,
          f.total,
          bag(s).silver,
          v.missions,
          v.exam,
        ].join(","),
      );
      goal += 10;
    }
  };
  function train(ms, id) {
    at(s, "loc.valley");
    if (ms && p.arts[id].level < 100) {
      startActivity(s, id);
      settle(s, ms);
      s.offlineActivity = null;
    }
  }
  if (!mode) {
    at(s, "loc.valley");
    while (goal <= 100) {
      const t = training(s, main, 1e12).eta;
      train(Math.min(t, 28800000), main);
      total += Math.min(t, 28800000) / 50;
      record();
    }
    return;
  }
  const boost = mode === 5,
    step = boost ? 5500 : 6000,
    active = mode >= 2 && mode !== 6;
  function study(id) {
    const who = list[f.tutor];
    at(s, who);
    while (!lesson(s, who, id).reason) {
      const old = b.study.potential;
      school(s, "study", who, id);
      spent += old - b.study.potential;
    }
  }
  for (let n = 1; n <= 4200; n++) {
    total = n * step;
    const before = s.activeTick;
    for (let k = Math.floor(before / 6000) + 1; k * 6000 <= total; k++) {
      s.activeTick = k * 6000;
      seasons(s);
    }
    s.activeTick = total;
    if (mode === 6 || (boost && s.activeTick >= f.next)) {
      at(s, list[f.service % 6]);
      school(s, "serve", "", "");
    }
    if (mode !== 6 && mode !== 3) {
      const a = boost ? 9 : [0, 1, 4, 2, 9][n % 5];
      duties(s, "take", String(a));
      if ([2, 9].includes(a)) {
        at(s, list[0]);
        duties(s, "witness", "");
      }
      at(s, v.work.who);
      duties(s, "deliver", "");
    }
    if (!active) {
      if (n === 1200) break;
      continue;
    }
    if (
      f.tutor < 5 &&
      grade(f) >= gates[f.tutor + 1] &&
      v.missions >= required[f.tutor + 1]
    ) {
      const id = list[f.tutor + 1];
      at(s, id);
      school(s, "mentor", id, "");
      stamp(s.actors[id].name);
    }
    if (mode !== 3) {
      if (mode === 7 && f.tutor >= 2 && soul() < 45 && p.arts[main].level >= 60)
        study(inner);
      else study(main);
    }
    if (
      (mode === 3 && (!rest || p.hp === stats(s).hp)) ||
      (mode === 4 && n % 10 === 0) ||
      (boost && n % 4 === 0)
    ) {
      const a = foes51
        .slice(0, 24)
        .sort(
          (a, b) =>
            Math.abs(a.level - p.arts[main].level) -
            Math.abs(b.level - p.arts[main].level),
        )[n % 4];
      at(s, a.place);
      wildAction(s, "hunt", a.id);
      while (s.activeCombat) {
        s.activeTick++;
        fight(s);
      }
    }
    if (
      mode !== 3 &&
      ((boost && n % 5 === 0) ||
        (!f.passed && n % 4 === 0) ||
        (mode === 4 && n % 72 === 0) ||
        (mode === 7 && n % 36 === 0))
    ) {
      const id = list[0],
        a = s.actors[id];
      at(s, id);
      if (
        a.hp === stats(s, a).hp &&
        p.hp > 1 &&
        b.study.examDay < Math.floor(s.activeTick / 24000)
      ) {
        startBattle(s, id, "spar", false);
        b.exam = s.activeCombat.battleId;
        while (s.activeCombat) {
          s.activeTick++;
          fight(s);
        }
      }
      // Passive NPC regeneration between visits, one hp per second.
      a.hp = Math.min(stats(s, a).hp, a.hp + Math.floor(step / 20));
    }
    at(s, "loc.valley");
    if (p.mp < stats(s).mp) {
      startActivity(s, null);
      settle(s, 60000);
      s.offlineActivity = null;
    }
    if (mode >= 4) train(boost ? 120000 : 60000, main);
    settle(s, mode === 3 ? 240000 : 60000);
    if (rank !== grade(f)) {
      rank = grade(f);
      stamp(ranks[rank]);
    }
    if (
      mode === 7 &&
      qualifications(s, i, true).every(([, a, b]) => a >= b) &&
      v.scandal
    ) {
      school(s, "lead", "vote", "");
      stamp("推舉接掌");
      school(s, "abdicate", "", "");
      stamp("退位");
      break;
    }
    record();
    if ((goal > 100 && mode !== 7) || (mode === 3 && n >= 1200)) break;
  }
  if (goal <= 100)
    rows.push(
      [
        c.name,
        iq,
        real,
        label,
        "終點" + p.arts[main].level,
        +(total / 72000).toFixed(3),
        spent,
        b.study.potential,
        f.total,
        bag(s).silver,
        v.missions,
        v.exam,
      ].join(","),
    );
}
for (const mode of [4, 7, 2, 1, 6, 5, 0, 3]) {
  for (const iq of mode >= 6 ? [10] : [10, 8, 15, 20]) {
    for (const i of iq === 10 && [4, 7, 5, 6].includes(mode)
      ? [0, 1, 2]
      : [0]) {
      play(i, iq, mode);
      if (mode === 3) play(i, iq, mode, true);
    }
  }
  console.log(plans[mode], rows.at(-1));
  writeFileSync("docs/p51/RC2_GROWTH.csv", rows.join("\n") + "\n");
  writeFileSync("docs/p51/RC2_CAREER.csv", career.join("\n") + "\n");
}
