import test from "node:test";
import assert from "node:assert/strict";
import { sites } from "../src/content/gates.ts";
import { stats } from "../src/core/math.ts";
import { activateRC2 } from "../src/sim/revision.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { step, command } from "../src/sim/game.ts";
import { traveler, arrive } from "./story-fixtures.mjs";
const hp = { tidewild: 290, reedwild: 275, plumwild: 355 };
const send = (s, v) => {
  const r = step(s, [command(s, v)]);
  assert.deepEqual(r.errors, []);
  return r.events;
};
const begin = (s, targetId) =>
  send(s, {
    type: "StartCombat",
    targetId,
    mode: "spar",
    confirmHostile: false,
  });
test("RC2 只變更三名試煉者的氣血", () => {
  const old = traveler(),
    s = activateRC2(structuredClone(old));
  for (const a of [s.player, ...Object.values(s.actors)]) {
    const expected = stats(old, old.actors[a.id] ?? old.player);
    const t = sites.find((t) => t.npcIds[1] === a.id);
    if (t?.stage === 2) expected.hp = hp[t.code];
    assert.deepEqual(stats(s, a), expected);
  }
});
for (const t of sites.filter((t) => t.stage === 2))
  test(t.name + " RC1 交戰重讀、RC2 敗退及重試", async () => {
    let s = traveler();
    const id = t.npcIds[1];
    arrive(s, t);
    begin(s, id);
    s = activateRC2(await unpack(await pack(s)));
    assert.equal(stats(s, s.actors[id]).hp, 220);
    send(s, { type: "Retreat" });
    for (let i = 0; s.activeCombat && i < 2000; i++) step(s);
    assert.equal(s.book.study.edition, 2);
    for (const result of ["sparLoss", "retreat", "sparWin", "sparWin"]) {
      arrive(s, t);
      assert.equal(s.actors[id].hp, hp[t.code]);
      s.player.hp = result === "sparLoss" ? 2 : stats(s).hp;
      s.player.mp = stats(s).mp;
      const events = begin(s, id);
      s = activateRC2(await unpack(await pack(s)));
      if (result === "retreat") events.push(...send(s, { type: "Retreat" }));
      for (let i = 0; s.activeCombat && i < 2000; i++)
        events.push(...step(s).events);
      assert.ok(
        events.some((e) => e.outcome === result),
        result,
      );
      assert.ok(s.player.hp > 0);
      assert.equal(s.book.study.potential, result === "sparWin" ? 8 : 0);
      s = activateRC2(await unpack(await pack(s)));
      assert.equal(s.actors[id].hp, hp[t.code]);
    }
  });
