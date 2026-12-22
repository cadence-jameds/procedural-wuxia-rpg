import test from "node:test";
import assert from "node:assert/strict";
import { create, need } from "../src/core/math.ts";
import { R } from "../src/content/data.ts";
import { expand } from "../src/sim/chronicle.ts";
import { anchor } from "../src/world/world.ts";
import { step, command } from "../src/sim/game.ts";
import { migrateSave, pack, unpack } from "../src/persistence/save.ts";
import { catchUp } from "../src/sim/time.ts";
import { advice } from "../src/presentation/guide.ts";

const start = () => expand(create("雁回", "reed-bed", 0));
function interact(s, code) {
  return step(s, [command(s, { type: "Interact", targetId: "north." + code })])
    .errors;
}
function visit(s, locationId) {
  Object.assign(s.player, anchor(locationId), { locationId });
}
test("RC guide follows orders and transmission without modifying the book", () => {
  const s = start();
  assert.match(advice(s), /青溪村民/);
  visit(s, "loc.ferry");
  assert.match(advice(s), /拜師/);
  assert.deepEqual(interact(s, "join.npc.tide"), []);
  assert.match(advice(s), /兩封/);
  assert.deepEqual(interact(s, "accept"), []);
  const copy = structuredClone(s);
  assert.match(advice(s), /急信/);
  assert.deepEqual(s, copy);
});
test("RC assessment checks master, HP, battle identity and once per active day through save & reload", async () => {
  const s = start();
  visit(s, "loc.ferry");
  assert.deepEqual(interact(s, "join.npc.tide"), []);
  assert.ok(interact(s, "exam").length);
  s.book.stage = 2;
  assert.deepEqual(interact(s, "inherit"), []);
  visit(s, "loc.market");
  assert.ok(interact(s, "exam").length);
  visit(s, "loc.ferry");
  const master = s.actors[s.book.teacher];
  const hp = master.hp;
  master.hp -= 8;
  assert.ok(interact(s, "exam").length);
  master.hp = hp;
  const p = s.player;
  p.loadout.external = "art.tide";
  p.arts["art.tide"].level = 80;
  assert.deepEqual(interact(s, "exam"), []);
  assert.equal(s.book.exam, s.activeCombat.battleId);
  const bad = structuredClone(s);
  bad.book.exam = "battle.700";
  assert.throws(() => migrateSave(bad));
  const live = catchUp(await unpack(await pack(s)), 86400000);
  assert.deepEqual(live.activeCombat, s.activeCombat);
  while (live.activeCombat) step(live);
  assert.equal(live.book.sparDay, 0);
  assert.equal(live.book.exam, undefined);
  assert.equal(live.player.arts["art.breath"].xp, Math.floor(need(1) * 0.62));
  const again = catchUp(await unpack(await pack(live)), 86400000 * 3);
  const earned = structuredClone(again.player.arts);
  again.actors[s.book.teacher].hp = hp;
  assert.ok(interact(again, "exam").length);
  assert.deepEqual(again.player.arts, earned);
  again.activeTick = R.world.dayTicks;
  assert.deepEqual(interact(again, "exam"), []);
  assert.ok(again.book.exam);
});
