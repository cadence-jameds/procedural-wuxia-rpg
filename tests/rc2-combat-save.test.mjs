import { traveler, arrive } from "./story-fixtures.mjs";
import { sites } from "../src/content/gates.ts";
import { activateRC2 } from "../src/sim/revision.ts";
import { step, command } from "../src/sim/game.ts";
import { pack, unpack, migrateSave } from "../src/persistence/save.ts";
import { foes, residents } from "../src/content/north.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { stats } from "../src/core/math.ts";
const fights = [...foes, "npc.bandit"];
const partners = [
  "npc.master",
  ...residents.filter((id) => !foes.includes(id)),
  ...sites.filter((t) => t.stage).map((t) => t.npcIds[1]),
];
function setup(id) {
  const s = activateRC2(traveler()),
    a = s.actors[id],
    site = sites.find((t) => t.id === a.locationId);
  if (site) arrive(s, site);
  Object.assign(s.player, {
    locationId: a.locationId,
    // In the valley run towards the centre to leave room for the 10 m retreat.
    xMm: a.xMm + (id === "npc.heron" ? 0 : 400),
    zMm: a.zMm - (id === "npc.heron" ? 400 : 0),
  });
  return s;
}
const reload = async (s) => unpack(await pack(s));
for (const targetId of [...fights, ...partners]) {
  const mode = fights.includes(targetId) ? "fight" : "spar";
  test("戰中存讀及勝敗撤退 " + targetId, async () => {
    for (const result of mode === "fight"
      ? ["victory", "defeat", "retreat"]
      : ["sparWin", "sparLoss", "retreat"]) {
      let s = setup(targetId);
      s.player.hp = ["defeat", "sparLoss"].includes(result) ? 2 : stats(s).hp;
      const first = step(s, [
        command(s, {
          type: "StartCombat",
          targetId,
          mode,
          confirmHostile: false,
        }),
      ]);
      assert.deepEqual(first.errors, []);
      assert.ok(s.activeCombat);
      s = await reload(s);
      let events = [];
      if (result === "retreat") {
        const r = step(s, [command(s, { type: "Retreat" })]);
        assert.deepEqual(r.errors, []);
        events.push(...r.events);
      }
      while (s.activeCombat && s.activeTick < 3000) {
        const r = step(s);
        events.push(...r.events);
        if (r.events.length) migrateSave(s);
      }
      assert.equal(
        events.find((e) => e.type === "CombatEnded")?.outcome,
        result,
      );
      s = await reload(s);
      assert.equal(s.activeCombat, null);
      assert.ok(s.player.hp > 0);
      assert.equal(s.actors[targetId].alive, result !== "victory");
      assert.equal(s.rewardLedger.length, result === "victory" ? 1 : 0);
    }
  });
}
test("交手與切磋地區不可互換存檔模式", () => {
  for (const targetId of ["npc.cavern", "npc.tide"]) {
    const s = setup(targetId),
      mode = fights.includes(targetId) ? "fight" : "spar";
    step(s, [
      command(s, {
        type: "StartCombat",
        targetId,
        mode,
        confirmHostile: false,
      }),
    ]);
    const b = s.activeCombat;
    b.mode = mode === "fight" ? "spar" : "fight";
    b.rewardStatus = b.mode === "fight" ? "pending" : "none";
    assert.throws(() => migrateSave(s), /戰鬥引用有誤/);
  }
});

// At the eastern obstacle the retreat times out. The resumed spar must
// still be writable when combat switches back to normal attacks.
test("藥泉谷退路受阻後恢復切磋，仍可存讀", async () => {
  const targetId = "npc.heron",
    s = setup(targetId),
    a = s.actors[targetId];
  Object.assign(s.player, { xMm: a.xMm + 400, zMm: a.zMm });
  step(s, [
    command(s, {
      type: "StartCombat",
      targetId,
      mode: "spar",
      confirmHostile: false,
    }),
  ]);
  step(s, [command(s, { type: "Retreat" })]);
  const deadline = s.activeCombat.retreatDeadlineByActor[s.player.id];
  const v = await reload(s);
  while (v.activeTick < deadline) step(v);
  assert.ok(v.activeCombat);
  assert.notEqual(v.activeCombat.stateByActor[v.player.id], "retreat");
  const resumed = await reload(v);
  while (resumed.activeCombat && resumed.activeTick < 3000) step(resumed);
  assert.equal((await reload(resumed)).activeCombat, null);
});
