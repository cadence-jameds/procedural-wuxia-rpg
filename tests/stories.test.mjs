import test from "node:test";
import assert from "node:assert/strict";
import { sites } from "../src/content/gates.ts";
import { stats } from "../src/core/math.ts";
import { command, step } from "../src/sim/game.ts";
import { pack, unpack, migrateSave } from "../src/persistence/save.ts";
import { completion, openStories, status } from "../src/sim/stories.ts";
import { traveler, arrive } from "./story-fixtures.mjs";
const send = (s, v) => step(s, [command(s, v)]);
const click = (s, targetId, fail = false) => {
  const { errors } = send(s, { type: "Interact", targetId });
  assert.equal(Boolean(errors.length), fail, targetId + errors);
};
const repeat = (s, id) => {
  click(s, id);
  click(s, id, true);
};
async function bout(s, t, mode) {
  const id = t.npcIds[1],
    e = s.actors[id],
    p = s.player;
  arrive(s, t);
  p.hp = mode === "loss" ? 2 : stats(s).hp;
  let { events, errors } = send(s, {
    type: "StartCombat",
    targetId: id,
    mode: "spar",
    confirmHostile: false,
  });
  assert.deepEqual(errors, []);
  Object.assign(s, await unpack(await pack(s)));
  if (mode === "retreat") events.push(...send(s, { type: "Retreat" }).events);
  for (let i = 0; s.activeCombat && i < 2000; i++)
    events.push(...step(s).events);
  const result = events.find((v) => v.type === "CombatEnded")?.outcome;
  const moves = events
    .filter((v) => v.type === "CastStarted" && v.actorId === id)
    .map((v) => v.moveId);
  console.log(t.name, mode, result, moves.slice(0, 3));
  assert.equal(
    result,
    { win: "sparWin", loss: "sparLoss", retreat: "retreat" }[mode],
  );
  if (t.stage === 2 && mode === "win")
    assert.ok(moves.includes("move." + t.clan.id + ".return"));
  assert.equal(s.actors[id].hp, stats(s, e).hp);
  assert.ok(s.player.hp > 0);
  return unpack(await pack(s));
}
for (const side of ["left", "right"])
  test("三門全收集／任務前置追認／重讀與連點 " + side, async () => {
    let s = traveler();
    const initial = structuredClone(s.book);
    for (const t of sites) {
      const k = "p5." + t.code;
      for (const r of t.relics) {
        arrive(s, t, r);
        click(s, r.id);
        click(s, r.id);
      }
      if (t.stage !== 2) {
        s = await unpack(await pack(s));
        assert.ok(status(s, t).event);
        repeat(s, k + "." + side);
        click(s, k + "." + (side === "left" ? "right" : "left"), true);
        assert.equal(s.book.stories.choices[k], side === "left" ? 1 : 2);
      }
      if (t.stage === 0) {
        arrive(s, t);
        click(s, t.npcIds[1]);
      } else s = await bout(s, t, t.stage === 1 ? "loss" : "win");
      assert.ok(status(s, t).ready);
      click(s, k + ".accept", true);
      arrive(s, t, t.stops[0]);
      click(s, k + ".report", true);
      repeat(s, k + ".accept");
      repeat(s, k + ".report");
      s = await unpack(await pack(s));
      assert.ok(status(s, t).done);
      if (t.stage === 2) {
        assert.equal(
          completion(
            s,
            sites.filter((a) => a.clan === t.clan),
          ).title,
          ["聽潮客", "穿葦客", "踏雪客"][Math.floor(t.i / 3)],
        );
      }
    }
    assert.equal(s.book.study.potential, 69);
    assert.deepEqual(s.book.victories, initial.victories);
    assert.equal(s.book.stage, 0);
    assert.equal(s.book.job, "idle");
    assert.equal(s.book.sparDay, -1);
    assert.equal(s.book.study.examDay, -1);
    assert.equal(s.book.stories.done.length, 9);
    assert.equal(Object.keys(s.book.stories.choices).length, 6);
  });
for (const t of sites.filter((t) => t.stage === 2))
  test(t.name + " 試煉敗退、重開、首勝與複戰", async () => {
    let s = traveler();
    const p = structuredClone(s.player),
      inv = structuredClone(s.inventories);
    for (const mode of ["loss", "retreat", "win", "win"]) {
      s = await bout(s, t, mode);
      assert.equal(s.book.study.potential, mode === "win" ? 8 : 0);
      assert.deepEqual(s.player.arts, p.arts);
      assert.deepEqual(s.inventories, inv);
      assert.equal(s.book.sparDay, -1);
    }
  });
test("舊調查補奇遇、遠端不可交付、偽造旗標拒收", () => {
  const s = traveler(),
    t = sites[0];
  delete s.book.stories;
  arrive(s, t, t.relics[2]);
  click(s, t.relics[2].id);
  openStories(s);
  assert.ok(status(s, t).event);
  click(s, "p5.tidehall.left");
  s.book.stories.done.push("p5.tidehall");
  assert.throws(() => migrateSave(s), /進度/);
});

test("在途舊檔保留師門、急信及路線，三派師承互斥", async () => {
  const { create } = await import("../src/core/math.ts");
  const { expand, order } = await import("../src/sim/chronicle.ts");
  const { openGates } = await import("../src/sim/visits.ts");
  const { upgrade } = await import("../src/sim/study.ts");
  const { catchUp } = await import("../src/sim/time.ts");
  const { anchor } = await import("../src/world/world.ts");
  const { clans } = await import("../src/content/north.ts");
  for (const c of clans) {
    let s = expand(expand(create("向晚", c.id, 0)));
    const visit = (locationId) =>
      Object.assign(s.player, { locationId, ...anchor(locationId) });
    visit(c.where);
    click(s, "north.join." + c.teacher);
    click(s, "north.accept");
    const dest = order(s).dest.id;
    if (dest === c.where) visit("loc.qingxi");
    click(s, "travel." + dest);
    assert.ok(s.movement[s.player.id]);
    const prior = await unpack(await pack(s));
    s = openStories(upgrade(openGates(expand(catchUp(prior, 120000)))));
    assert.deepEqual(s.movement, prior.movement);
    assert.equal(s.book.destination, dest);
    assert.equal(s.book.teacher, c.teacher);
    assert.equal(s.book.job, "accepted");
    for (let n = 0; n < 1000 && s.movement[s.player.id]; n++) step(s);
    assert.equal(s.player.locationId, dest);
    for (let i = 0; i < 2; i++) {
      if (i) {
        click(s, "north.accept");
        visit(order(s).dest.id);
      }
      click(s, "north.seek");
      repeat(s, "north.report");
    }
    assert.equal(s.book.study.potential, 6);
    visit(c.where);
    click(s, "north.inherit");
    const id = "lesson.once.art." + c.id;
    click(s, id, c.weapon);
    assert.equal(s.book.study.potential, c.weapon ? 6 : 5);
    click(s, "north.join." + c.teacher, true);
    const reloaded = await unpack(await pack(s));
    assert.equal(reloaded.book.heir, true);
  }
});
test("試煉途中離線八小時不加進度或潛能，截斷與改寫檔拒收", async () => {
  const { catchUp } = await import("../src/sim/time.ts");
  const s = traveler(),
    t = sites[2];
  arrive(s, t);
  const initial = send(s, {
    type: "StartCombat",
    mode: "spar",
    targetId: t.npcIds[1],
    confirmHostile: false,
  });
  assert.deepEqual(initial.errors, []);
  const e = await pack(s),
    x = catchUp(await unpack(e), 28800000);
  for (const key of ["activeCombat", "activeTick", "player", "book"])
    assert.deepEqual(s[key], x[key]);
  const corrupted = structuredClone(e);
  corrupted.payload.book.study.potential++;
  await assert.rejects(unpack(corrupted));
  delete e.payload.player;
  await assert.rejects(unpack(e));
});
