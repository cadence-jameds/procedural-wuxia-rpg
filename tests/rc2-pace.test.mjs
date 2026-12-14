import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { traveler, arrive } from "./story-fixtures.mjs";
import { sites } from "../src/content/gates.ts";
import { activateRC2 } from "../src/sim/revision.ts";
import { startActivity, catchUp, settle } from "../src/sim/time.ts";
import { cost, speed, training, depthPercent } from "../src/sim/study.ts";
import { command, step } from "../src/sim/game.ts";
import { pack, unpack, migrateSave } from "../src/persistence/save.ts";
import { stats } from "../src/core/math.ts";
import { anchor } from "../src/world/world.ts";
const id = "art.palm",
  h = 28800000;
function valley(level = 1) {
  const s = traveler();
  s.player.arts[id].level = level;
  Object.assign(s.player, anchor("loc.valley"), { locationId: "loc.valley" });
  return s;
}
const result = (s) => [
  s.player.arts[id].level,
  s.player.arts[id].xp,
  s.book.study.fractions[id] ?? 0,
];
test("RC2 99 行獨立對照與深修倍率", () => {
  const s = activateRC2(valley());
  assert.deepEqual(
    [1, 5, 10, 15, 99].map(depthPercent),
    [100, 100, 65, 30, 30],
  );
  let ms = 0,
    x = 0;
  for (const row of readFileSync("docs/p5-input/rc2/pace.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1)) {
    const [l, n, , , rate, time] = row.split(",").map(Number),
      r = speed(s, id, l);
    assert.equal(cost(l), n);
    assert.equal(r / 1e5, rate);
    const d = Math.ceil((n * 1e8 - x) / r);
    ms += d;
    x += d * r - n * 1e8;
    assert.equal(ms / 3600000, time);
  }
});
test("RC2 藥泉谷八小時同步前景、分段、離線與試算", async () => {
  const s = activateRC2(valley());
  startActivity(s, id);
  const q = training(s, id, h),
    target = [19, 263, 74314346];
  assert.deepEqual([q.level, q.xp, q.fraction], target);
  const off = catchUp(s, h + 1000);
  assert.deepEqual(result(off), target);
  assert.deepEqual(
    result(catchUp(await unpack(await pack(off)), h + 1000)),
    target,
  );
  const t = structuredClone(s);
  for (let i = 0; i < 480; i++) settle(t, 60000);
  for (let i = 0; i < h; i += 50) settle(s, 50);
  assert.deepEqual(result(t), target);
  assert.deepEqual(result(s), target);
});
test("RC1 活動先結清跨級，再按新速率保留毫秒及小數，升級冪等", async () => {
  const s = valley();
  startActivity(s, id);
  settle(s, 12345);
  const legacy = await unpack(await pack(s)),
    before = catchUp(legacy, 3600001);
  const state = result(before),
    remaining = before.offlineActivity.elapsedEligibleMs;
  const v = activateRC2(structuredClone(before));
  assert.deepEqual(result(v), state);
  assert.equal(remaining, v.offlineActivity.elapsedEligibleMs);
  assert.ok(
    v.offlineActivity.rateMilliPerSec < before.offlineActivity.rateMilliPerSec,
  );
  assert.deepEqual(activateRC2(await unpack(await pack(v))), v);
  assert.deepEqual(result(activateRC2(catchUp(legacy, h))), [28, 85, 9708400]);
  const a = structuredClone(v);
  a.book.study.edition = 3;
  assert.throws(() => migrateSave(a));
  delete a.book.study.edition;
  assert.throws(() => migrateSave(a));
  const old = valley();
  old.player.hp = 10;
  old.player.mp = 1;
  startActivity(old, null);
  assert.deepEqual(
    catchUp(old, 300000).player,
    catchUp(activateRC2(old), 300000).player,
  );
});
function send(s, c) {
  const r = step(s, [command(s, c)]);
  assert.deepEqual(r.errors, []);
  return r;
}
function master() {
  const s = valley(50);
  Object.assign(s.player, anchor("loc.ferry"), { locationId: "loc.ferry" });
  Object.assign(s.book, { teacher: "npc.tide", heir: true, stage: 2 });
  s.player.relationships["npc.tide"] = 20;
  s.player.arts["art.tide"] = { level: 1, xp: 0 };
  return s;
}
const exam = { type: "Interact", targetId: "north.exam" };
function finish(s) {
  let r;
  for (let i = 0; s.activeCombat && i < 2000; i++) r = step(s);
  return r.events.find((e) => e.type === "CombatEnded").outcome;
}
test("RC1 未完考校沿用 86/62，RC2 30/20，保留日額與跨日", async () => {
  for (const old of [true, false]) {
    let s = master();
    if (!old) activateRC2(s);
    s.activeTick = 23997;
    send(s, exam);
    s = activateRC2(await unpack(await pack(s)));
    assert.equal(finish(s), "sparWin");
    assert.equal(s.book.study.edition, 2);
    assert.deepEqual(
      [s.player.arts[id].xp, s.player.arts["art.breath"].xp],
      old ? [3355, 2419] : [1170, 780],
    );
    assert.equal(s.book.study.examDay, 1);
    assert.equal(s.book.sparDay, -1);
    s.actors["npc.tide"].hp = stats(s, s.actors["npc.tide"]).hp;
    assert.ok(step(s, [command(s, exam)]).errors.length);
    assert.deepEqual(await unpack(await pack(s)), s);
  }
});
test("RC2 混合遊玩 60 分鐘，以真實模擬步數拆帳", () => {
  const s = activateRC2(master());
  function total(k) {
    const skill = s.player.arts[k];
    let x = skill.xp * 1e8 + (s.book.study.fractions[k] ?? 0);
    for (let i = 1; i < skill.level; i++) x += cost(i) * 1e8;
    return x;
  }
  const base = total(id),
    book = {};
  function record(name, fn) {
    const a = total(id),
      b = total("art.breath"),
      t = s.activeTick;
    fn();
    book[name] = [
      (total(id) - a) / 1e8,
      (total("art.breath") - b) / 1e8,
      (s.activeTick - t) / 20,
    ];
  }
  const talk = (targetId) => send(s, { type: "Interact", targetId });
  const travel = (to) => {
    talk("travel.loc." + to);
    for (let n = 0; s.movement[s.player.id] && n < 1000; n++) step(s);
    assert.equal(s.player.locationId, "loc." + to);
  };
  record("考校", () => {
    send(s, exam);
    assert.equal(finish(s), "sparWin");
  });
  travel("school");
  record("切磋", () => {
    send(s, {
      type: "StartCombat",
      mode: "spar",
      targetId: "npc.master",
      confirmHostile: false,
    });
    assert.equal(finish(s), "sparWin");
  });
  travel("bamboo");
  record("實戰", () => {
    send(s, {
      type: "StartCombat",
      mode: "fight",
      targetId: "npc.bandit",
      confirmHostile: true,
    });
    assert.equal(finish(s), "victory");
  });
  travel("school");
  record("請教", () => {
    talk("lesson.once.art.palm");
    talk("lesson.once.art.palm");
  });
  travel("valley");
  record("閉關", () => {
    send(s, { type: "StartTraining", artId: id });
    while (s.activeTick < 72000) step(s);
  });
  assert.equal(s.activeTick, 72000);
  assert.equal(s.book.study.potential, 0);
  console.log(
    "混合一小時（掌法、心法、秒）",
    JSON.stringify(book),
    "總掌法",
    (total(id) - base) / 1e8,
  );
  assert.deepEqual(
    Object.values(book)
      .slice(0, 4)
      .map((v) => v[0]),
    [1170, 195, 312, 44],
  );
});
test("RC1 足跡及三派首勝保留", async () => {
  const s = traveler();
  for (const t of sites.filter((t) => t.stage === 2)) {
    arrive(s, t);
    s.book.stories.proof.push("p5." + t.code);
  }
  const v = activateRC2(await unpack(await pack(s)));
  assert.deepEqual(v.book.stories, s.book.stories);
  assert.deepEqual(v.book.gates, s.book.gates);
  assert.deepEqual(v.player, s.player);
  assert.deepEqual(v.inventories, s.inventories);
});
