import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { create, need } from "../src/core/math.ts";
import { expand } from "../src/sim/chronicle.ts";
import { openGates } from "../src/sim/visits.ts";
import { catchUp, startActivity, settle } from "../src/sim/time.ts";
import { startBattle } from "../src/sim/combat.ts";
import {
  cost,
  quote,
  speed,
  training,
  upgrade,
  potential,
  snapshot,
  settleBattle,
} from "../src/sim/study.ts";
import { command, step } from "../src/sim/game.ts";
import { anchor } from "../src/world/world.ts";
import { pack, unpack, migrateSave } from "../src/persistence/save.ts";
const palm = "art.palm",
  h = 28800000;
function legacy(locationId = "loc.valley") {
  const s = openGates(expand(create("若蘭", "東山", 0)));
  Object.assign(s.player, { locationId, ...anchor(locationId) });
  return s;
}
const result = (s) => [
  s.player.arts[palm].level,
  s.player.arts[palm].xp,
  s.book.study.fractions[palm] ?? 0,
];
test("B 逐列核對開發包 99 組門檻、速率、請教", () => {
  const s = upgrade(legacy());
  for (const row of readFileSync("docs/p5-input/levels.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1)) {
    const [l, a, b, c, d] = row.split(",").map(Number);
    s.player.arts[palm].level = l;
    assert.deepEqual(
      [need(l), cost(l), speed(s, palm) / 1e5, quote(s, palm).gain],
      [a, b, c, d],
    );
  }
  s.player.arts[palm].level = 1;
  s.player.arts["art.tide"] = { level: 50, xp: 0 };
  assert.equal(speed(s, palm), 25200);
});
test("藥泉谷 Lv28 餘85.097084，50ms 前景、480段與離線相同且不重領", async () => {
  const s = upgrade(legacy());
  startActivity(s, palm);
  assert.equal(training(s, palm, h).level, 28);
  const off = catchUp(s, h),
    expected = [28, 85, 9708400];
  assert.deepEqual(result(off), expected);
  assert.deepEqual(result(catchUp(await unpack(await pack(off)), h)), expected);
  const split = structuredClone(s);
  for (let i = 0; i < 480; i++) settle(split, 60000);
  assert.deepEqual(result(split), expected);
  for (let i = 0; i < h; i += 50) settle(s, 50);
  assert.deepEqual(result(s), expected);
  assert.equal(s.offlineActivity, null);
});
test("滿級、分數邊界、升級前使用舊時計", async () => {
  const s = legacy();
  s.player.arts[palm] = { level: 10, xp: 375 };
  s.book.sparDay = 0;
  startActivity(s, palm);
  const a = upgrade(catchUp(s, 1000));
  assert.deepEqual(a.player.arts[palm], { level: 10, xp: 67 });
  assert.equal(a.book.study.examDay, 0);
  assert.equal(a.offlineActivity.elapsedEligibleMs, 1000);
  assert.equal(a.offlineActivity.carry, 0);
  assert.deepEqual(upgrade(await unpack(await pack(a))), a);
  a.book.study.fractions[palm] = 1e8;
  assert.throws(() => migrateSave(a));
  const b = upgrade(legacy());
  b.player.arts[palm].level = 99;
  startActivity(b, palm);
  settle(b, h);
  assert.deepEqual(result(b), [100, 0, 0]);
  migrateSave(b);
  assert.throws(() => startActivity(b, palm));
});
test("近身請教、潛能不足不扣及上限", () => {
  const s = upgrade(legacy("loc.school")),
    v = s.player.arts[palm];
  v.level = 10;
  const ask = () =>
    step(s, [command(s, { type: "Interact", targetId: "lesson.up.art.palm" })])
      .errors;
  potential(s, 11);
  assert.ok(ask().length);
  assert.equal(s.book.study.potential, 11);
  potential(s, 1);
  assert.deepEqual(ask(), []);
  assert.equal(s.book.study.potential, 0);
  assert.deepEqual(s.player.arts[palm], { level: 11, xp: 10 });
  potential(s, 10000);
  assert.equal(s.book.study.potential, 9999);
  assert.match(s.book.letters[0], /已滿/);
});
test("交手中舊規則、終局後一次遷移", async () => {
  const s = legacy("loc.school");
  startBattle(s, "npc.master", "spar", false);
  upgrade(s);
  assert.equal(s.rulesVersion, 1);
  for (let i = 0; i < 2000 && s.activeCombat; i++) step(s);
  assert.equal(s.rulesVersion, 5);
  assert.equal(s.book.study.examDay, s.book.sparDay);
  assert.deepEqual(await unpack(await pack(s)), s);
});
test("戰鬥快照、攻守各一次、兩種首勝獨立與跨日", async () => {
  const s = upgrade(legacy("loc.school"));
  for (const a of Object.values(s.player.arts)) a.level = 50;
  s.player.arts["art.breath"] = { level: 50, xp: 0 };
  startBattle(s, "npc.master", "spar", false);
  snapshot(s);
  Object.assign(s.book.study.match, {
    damage: true,
    dodge: true,
    guarded: true,
  });
  assert.deepEqual(
    (await unpack(await pack(s))).book.study.match,
    s.book.study.match,
  );
  settleBattle(s, "victory");
  assert.deepEqual(
    Object.values(s.player.arts).map((x) => x.xp),
    [312, 156, 156, 0],
  );
  assert.equal(s.book.study.potential, 2);
  const win = () => {
    snapshot(s);
    settleBattle(s, "sparWin");
  };
  win();
  win();
  assert.equal(s.player.arts[palm].xp, 507);
  s.book.exam = s.activeCombat.battleId;
  win();
  win();
  assert.equal(s.player.arts[palm].xp, 3862);
  assert.equal(s.player.arts["art.breath"].xp, 2419);
  assert.equal(s.book.study.potential, 2);
  s.activeTick = 24000;
  win();
  assert.equal(s.book.study.examDay, 1);
  assert.equal(s.book.sparDay, 0);
});
