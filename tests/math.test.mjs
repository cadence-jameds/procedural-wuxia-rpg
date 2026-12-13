import assert from "node:assert/strict";
import test from "node:test";
import g from "../fixtures/golden.v1.json" with { type: "json" };
import { valid, fresh } from "../src/content/data.ts";
import {
  seed,
  next,
  draws,
  hit,
  progress,
  accrue,
  stats,
} from "../src/core/math.ts";
import { catchUp, startActivity } from "../src/sim/time.ts";
test("T04,T08,T25 v1 vectors and saturation", () => {
  let state = g.xorshift32.initial;
  for (const v of g.xorshift32.outputs) assert.equal((state = next(state)), v);
  for (const v of g.seedCases) assert.equal(seed(...v.args), v.output);
  assert.deepEqual(draws(1), g.combatDraws);
  for (const v of g.damageCases) assert.deepEqual(hit(v.input), v.expected);
  assert.equal(hit({ ...g.damageCases[0].input, hp: 10 }).appliedDamage, 10);
  for (const v of g.trainingCases)
    assert.deepEqual(progress(...v.input), v.expected);
  assert.equal(120 + accrue(200, 600000, 0, 130)[0], 240);
  assert.equal(20 + accrue(800, 600000, 0, 80)[0], 100);
  assert.equal(stats(fresh()).hp, 268);
});
for (const v of g.offlineCases)
  test("C1 offline projection + summary " + v.name, () => {
    const s = catchUp(v.input, v.observedWallMs);
    assert.ok(valid(s, "GameSave"));
    for (const [k, value] of Object.entries(v.expected))
      assert.deepEqual(s[k], value);
    assert.deepEqual(s.lastSummary, v.summary);
    const again = catchUp(s, v.observedWallMs);
    assert.deepEqual({ ...again, lastSummary: s.lastSummary }, s);
  });
test("T12–15 segmentation, bounded expiry and no inventory mutations", () => {
  let a = fresh();
  startActivity(a, "art.palm");
  a.player.hp = 5;
  const t = a.lastSettledWallMs,
    end = catchUp(a, t + 86400000);
  let b = catchUp(a, t + 18000000);
  assert.equal(b.nextEventSlot, 3);
  for (const ms of [18000000, 22222222, 40000000, 86400000])
    b = catchUp(b, t + ms);
  assert.deepEqual({ ...b, lastSummary: end.lastSummary }, end);
  assert.deepEqual(b.inventories, a.inventories);
  assert.equal(new Set(b.eventJournal.map((e) => e.kind)).size, 5);
  for (let i = 0; i < 110; i++) b = catchUp(b, b.lastSettledWallMs + 86400000);
  assert.ok(b.eventJournal.length <= 202);
  assert.ok(b.shops["shop.qingxi"].stock[1].qty <= 8);
  assert.ok(b.regionEvents.threatByLocation["loc.bamboo"] <= 3);
});
