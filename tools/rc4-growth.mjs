import { objective, attend } from "../src/sim/errand.ts";
import { writeFileSync } from "node:fs";
import { stats, bag } from "../src/core/math.ts";
import { cost, training } from "../src/sim/study.ts";
import { lesson } from "../src/sim/progression.ts";
import { seasons, faculty, school, grade, gates } from "../src/sim/school.ts";
import { duties, required, qualifications } from "../src/sim/duties.ts";
import { clans } from "../src/content/north.ts";
import { syllabus, ranks } from "../src/content/jiang.ts";
import { startActivity, settle } from "../src/sim/time.ts";
import { fight, startBattle } from "../src/sim/combat.ts";
import { wildAction, foes51 } from "../src/sim/wild.ts";
import { pawnValue, lifeAction } from "../src/sim/life.ts";
import { fresh } from "./rc2-model.mjs";
import { go } from "../src/world/world.ts";
import { advance, guideTo } from "../src/world/portals.ts";
import { discover } from "../src/sim/visits.ts";
import { inspect, order } from "../src/sim/chronicle.ts";
import { step, command, equip, loadout } from "../src/sim/game.ts";
import { rc3, supply, qty, kit, eat, reason } from "../src/sim/tonic.ts";
const logs = ["門派,悟性,玩法,種子,時數,對手,武學等級,勝,經過秒,用藥,主修熟練"];
const rows = [
  "門派,悟性,玩法,時數,主修,心法,貢獻,職位,差事,勝考校,行走秒,用藥支出,銀收入,野勝,戰數,調息秒,用藥數,支出占賞銀%,典賣收入,種子,閉關熟練,請教熟練,實戰熟練,考校熟練,藥鋪次數,餘銀",
];
const plans = [
  "閉關",
  "野外無藥",
  "野外用藥",
  "只辦差",
  "請教",
  "混合",
  "極限",
  "繼承",
  "四速用藥",
];
function play(i, iq, mode, limit, world) {
  const s = rc3(fresh(iq, world)),
    c = clans[i],
    list = faculty(i),
    main = "art." + c.id,
    inner = syllabus[i][2];
  const gains = [0, 0, 0, 0];
  function xp() {
    let a = s.player.arts[main],
      n = a.xp;
    for (let k = 1; k < a.level; k++) n += cost(k);
    return n;
  }
  let pawn = 0,
    travel = 0,
    expense = 0,
    earn = 0,
    wins = 0,
    count = 0,
    rest = 0,
    used = 0,
    goal = 20,
    h = 0;
  function wait(t) {
    const end = s.activeTick + t;
    while (s.activeTick < end) {
      const slice = Math.min(end - s.activeTick, 6000 - (s.activeTick % 6000));
      s.activeTick += slice;
      settle(s, 50 * slice);
      seasons(s);
    }
  }
  function visit(id) {
    const p = s.player,
      a = s.actors[id],
      to = a?.locationId ?? id;
    function move() {
      let n = 0;
      while (s.movement[p.id]) {
        if (++n > 2400) throw Error(id + " stuck");
        if (advance(s, p, s.book.destination)) discover(s);
      }
      delete s.book.destination;
      travel += n;
      wait(n);
    }
    if (p.locationId !== to) {
      guideTo(s, p, to);
      move();
    }
    if (a) {
      go(s, p, a);
      move();
    }
    if (p.locationId !== to) throw Error(to);
    wait(15);
  }
  visit(c.teacher);
  inspect(s, "join." + c.teacher);
  for (let r = 0; r < 2; r++) {
    inspect(s, "accept");
    visit(order(s).dest.id);
    inspect(s, "seek");
    inspect(s, "report");
  }
  visit(c.teacher);
  inspect(s, "inherit");
  if (i === 1) {
    visit("loc.market");
    const shop = Object.values(s.shops).find((x) =>
      x.stock.some((o) => o.templateId === "item.sword"),
    );
    const x = shop?.stock.find((o) => o.templateId === "item.sword");
    if (!x) throw Error("no shop");
    visit(shop.id === "shop.market" ? "npc.reed" : "npc.villager");
    const r = step(s, [
      command(s, {
        type: "Buy",
        shopId: shop.id,
        templateId: x.templateId,
        quantity: 1,
      }),
    ]);
    if (r.errors.length) throw Error(r.errors.join());
    equip(s, "weapon", bag(s).items.at(-1).instanceId);
  }
  const p = s.player,
    b = s.book,
    j = b.river,
    d = kit(s),
    f = j.halls[i],
    v = f.path,
    lv = () => p.arts[main].level,
    soul = () => p.arts[inner]?.level ?? 0;
  loadout(p, { ...p.loadout, external: main, internal: "art.breath" });
  const field = [1, 2, 8].includes(mode),
    drug = mode === 2 || mode === 8,
    boost = mode === 6,
    mix = mode >= 5 && !field;
  d.auto = drug;
  d.speed = mode === 8 ? 4 : 1;
  d.hp = 55;
  function record() {
    const row = [
      c.name,
      iq,
      plans[mode],
      +(s.activeTick / 72000).toFixed(3),
      lv(),
      soul(),
      f.total,
      ranks[grade(f)],
      v.missions,
      v.exam,
      Math.round(travel / 20),
      expense,
      earn,
      wins,
      count,
      Math.round(rest / 20),
      used,
      +((expense * 100) / (earn || 1)).toFixed(2),
      pawn,
      world,
      ...gains,
      expense,
      bag(s).silver,
    ].join(",");
    if (row !== rows.at(-1)) rows.push(row);
  }
  function study(key) {
    const id = list[f.tutor];
    visit(id);
    const start = xp();
    while (!lesson(s, id, key).reason) {
      school(s, "study", id, key);
      wait(10);
    }
    gains[1] += xp() - start;
  }
  function battle() {
    const start = xp(),
      source = b.exam ? 3 : 2,
      begin = s.activeTick,
      opponent = s.activeCombat.actorIds[1],
      rank = lv();
    let won = false;
    while (s.activeCombat) {
      s.activeTick++;
      seasons(s);
      for (const e of fight(s))
        if (e.type === "CombatEnded") won = e.outcome === "sparWin";
    }
    gains[source] += xp() - start;
    count++;
    used += d.used;
    if (process.env.FIGHTS)
      logs.push(
        [
          c.name,
          iq,
          plans[mode],
          world,
          (begin / 72000).toFixed(3),
          opponent,
          rank,
          +won,
          (s.activeTick - begin) / 20,
          d.used,
          xp() - start,
        ].join(","),
      );
    return won;
  }
  function meditate(t) {
    if (p.mp < stats(s).mp) {
      startActivity(s, null);
      wait(t);
      s.offlineActivity = null;
      rest += t;
    }
  }
  function train(t, k) {
    if (t > 0 && p.arts[k].level < 100) {
      const start = xp();
      startActivity(s, k);
      wait(t);
      gains[0] += xp() - start;
      s.offlineActivity = null;
    }
  }
  visit("loc.valley");
  let last = s.activeTick;
  for (let n = 1; s.activeTick < limit * 72000; n++) {
    const start = s.activeTick,
      cycle = boost ? 5500 : 6000;
    if (mode === 0)
      train(
        Math.min(72000, Math.ceil(training(s, main, 1e12).eta / 50) || 1),
        main,
      );
    else {
      if (bag(s).items.length >= 26 && j.store.length < 60) {
        visit("npc.villager");
        for (const x of bag(s).items.slice())
          if (
            j.store.length < 60 &&
            /^item\.(book|m|rx[19])/.test(x.templateId)
          ) {
            lifeAction(s, "put", x.instanceId, "");
            wait(10);
          }
      }
      if (bag(s).items.length >= 26) {
        visit("loc.qingxi");
        for (const x of bag(s).items.slice())
          if (/^item\.(book|m|find)/.test(x.templateId)) {
            const prev = bag(s).silver;
            for (let m = x.quantity; m > 0 && pawnValue(s, x.templateId); m--) {
              lifeAction(s, "pawn", x.instanceId, "");
              wait(5);
            }
            if (bag(s).items.includes(x))
              lifeAction(s, "donate", x.instanceId, "");
            pawn += bag(s).silver - prev;
            if (bag(s).items.length <= 18) break;
          }
      }
      if (field || mix)
        for (const [slot, id] of [
          ["armor", "item.g5q2"],
          ["accessory", "item.g11q2"],
          ["shoes", "item.g10q2"],
        ]) {
          if (
            !p.equipped[slot] &&
            bag(s).silver > 60 &&
            bag(s).items.length < 28
          ) {
            visit("loc.market");
            lifeAction(s, "trade", id, "");
            equip(s, slot, bag(s).items.at(-1).instanceId);
            wait(20);
          }
        }
      if (!field) {
        if (s.activeTick < v.nextJob) wait(v.nextJob - s.activeTick);
        const task = boost || (mode === 7 && v.crisis < 3) ? 9 : 1;
        duties(s, "take", String(task));
        const target = objective(s);
        visit(target.who || target.place);
        if (!target.who) {
          go(s, p, target);
          let moves = 0;
          while (s.movement[p.id]) {
            advance(s, p);
            if (++moves > 2400) throw Error("卡住");
          }
          travel += moves;
          wait(moves);
        }
        attend(s, "0");
        visit(list[0]);
        duties(s, "deliver", "");
      }
      if (mode >= 4 && !field) {
        if (
          f.tutor < 5 &&
          grade(f) >= gates[f.tutor + 1] &&
          v.missions >= required[f.tutor + 1]
        ) {
          const id = list[f.tutor + 1];
          visit(id);
          school(s, "mentor", id, "");
        }
        study(
          mode === 7 && f.tutor >= 2 && soul() < 45 && lv() >= 60
            ? inner
            : main,
        );
      }
      if (field || (mode === 5 && n % 10 === 0) || (boost && n % 4 === 0)) {
        if (drug) {
          visit("loc.valley");
          for (const x of [0, 4]) {
            if (
              qty(s, "item.rx" + x) < 8 &&
              bag(s).silver &&
              bag(s).items.length < 30
            ) {
              supply(s, "shop", x);
              expense++;
              wait(20);
            }
            while (
              (x ? p.mp < stats(s).mp * 0.75 : p.hp < stats(s).hp * 0.91) &&
              !reason(s, x)
            ) {
              eat(s, x);
              used++;
              wait(40);
            }
          }
        }
        if (p.hp >= stats(s).hp * (drug ? 0.7 : 0.98)) {
          const unlocked = (a) =>
            !a.elite ||
            foes51.some(
              (t) =>
                t.place === a.place &&
                (a.master ? t.elite && !t.master : !t.elite) &&
                j.kills[t.id],
            );
          const score = (a) =>
            Math.abs(a.level - lv() + 2) + Math.max(0, a.level - lv()) * 0.7;
          const pool = foes51
            .filter(unlocked)
            .sort((a, b) => score(a) - score(b));
          const a = pool[lv() >= 64 ? (n % 4 ? 0 : 1) : n % 3];
          visit(a.place);
          const before = bag(s).silver;
          wildAction(s, "hunt", a.id);
          if (battle()) wins++;
          earn += bag(s).silver - before;
        }
      }
      if (
        mix &&
        ((boost && n % 5 === 0) ||
          (!f.passed && n % 4 === 0) ||
          (mode === 5 && n % 72 === 0) ||
          (mode === 7 && n % 36 === 0))
      ) {
        const id = list[0],
          a = s.actors[id];
        visit(id);
        a.hp = Math.min(
          stats(s, a).hp,
          a.hp + Math.floor((s.activeTick - last) / 20),
        );
        last = s.activeTick;
        if (
          a.hp === stats(s, a).hp &&
          p.hp > 1 &&
          b.study.examDay < Math.floor(s.activeTick / 24000)
        ) {
          startBattle(s, id, "spar", false);
          b.exam = s.activeCombat.battleId;
          battle();
        }
      }
      visit("loc.valley");
      meditate(Math.min(1200, Math.max(0, start + cycle - s.activeTick)));
      if (mix)
        train(
          Math.min(
            boost ? 2400 : 1200,
            Math.max(0, start + cycle - s.activeTick),
          ),
          main,
        );
      wait(Math.max(0, start + cycle - s.activeTick));
    }
    if (
      mode === 7 &&
      qualifications(s, i, true).every(([, a, b]) => a >= b) &&
      v.scandal
    ) {
      school(s, "lead", "vote", "");
      record();
      break;
    }
    if (lv() >= goal) {
      record();
      goal += goal === 20 ? 30 : goal === 50 ? 30 : 20;
    }
    if (s.activeTick >= 72000 * [10, 30, 50, 100, 200][h]) {
      h++;
      record();
    }
    if (lv() === 100 && mode !== 7) break;
  }
  record();
  console.log(rows.at(-1));
}
for (const mode of process.argv[2]?.split(",").map(Number) ??
  plans.map((_, i) => i))
  for (const world of (process.env.SEEDS ?? "溪,煙雨").split(","))
    for (const iq of (process.env.IQS ?? "10,13,16").split(",").map(Number))
      for (let i = 0; i < 3; i++)
        play(
          i,
          iq,
          mode,
          +(Number(process.argv[3]) || ([0, 5, 6].includes(mode) ? 320 : 200)),
          world,
        );
writeFileSync(
  process.argv[4] ?? "docs/p51/RC4_GROWTH.csv",
  rows.join("\n") + "\n",
);
if (process.env.FIGHTS)
  writeFileSync(process.env.FIGHTS, logs.join("\n") + "\n");
