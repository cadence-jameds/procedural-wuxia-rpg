import test from "node:test";
import assert from "node:assert/strict";
import { fresh, valid } from "../src/content/data.ts";
import { fight, startBattle, retreat, choose } from "../src/sim/combat.ts";
import { catchUp } from "../src/sim/time.ts";
import { give } from "../src/sim/inventory.ts";
export function arena(x = 200000) {
  const s = fresh();
  Object.assign(s.player, { locationId: "loc.bamboo", xMm: x });
  return s;
}
function run(s, n = 600) {
  const out = [];
  for (let i = 0; i < n && s.activeCombat; i++) {
    s.activeTick++;
    out.push(...fight(s));
  }
  assert.ok(valid(s, "GameSave"));
  for (const e of out) assert.ok(valid(e, "FightEvent"));
  return out;
}
const bandit = "npc.bandit";
test("T03 T07 approach, defeat, spar, retreat, no duplicate resolution", () => {
  for (const outcome of ["victory", "defeat", "sparWin", "retreat"]) {
    const s = arena(190000);
    if (outcome === "defeat") s.player.hp = 1;
    else s.actors[bandit].hp = 2;
    startBattle(s, bandit, outcome === "sparWin" ? "spar" : "fight", false);
    if (outcome === "retreat") retreat(s);
    const ev = run(s);
    assert.deepEqual(
      ev.filter((e) => e.type === "CombatEnded").map((e) => e.outcome),
      [outcome],
    );
    assert.equal(s.rewardLedger.length, Number(outcome === "victory"));
    if (outcome === "sparWin") assert.equal(s.actors[bandit].hp, 1);
    if (outcome === "defeat") assert.equal(s.player.hp, 53);
  }
});
test("T05 T11 T23 two stages, cancellation, frozen battle and journal isolation", () => {
  for (const hp of [1, 220]) {
    const s = arena(198700),
      p = s.player;
    give(s, "item.sword", 1);
    p.equipped.weapon = s.inventories[p.inventoryId].items[0].instanceId;
    p.arts["art.sword"] = { level: 10, xp: 0 };
    p.loadout.external = "art.sword";
    s.actors[bandit].hp = hp;
    startBattle(s, bandit, "fight", false);
    assert.equal(run(s, 1)[0].moveId, "move.willow");
    const b = catchUp(s, s.lastSettledWallMs + 86400000);
    for (const k of [
      "player",
      "activeTick",
      "activeCombat",
      "actors",
      "inventories",
    ])
      assert.deepEqual(b[k], s[k]);
    assert.ok(b.eventJournal.every((e) => e.locationId !== "loc.bamboo"));
    const events = run(b);
    assert.deepEqual(events, run(s));
    const willow = events.filter(
      (e) => e.type === "HitResolved" && e.moveId === "move.willow",
    );
    assert.equal(willow.length, 2);
    assert.equal(willow[0].tick, 9);
    assert.equal(willow[1].result === "cancel", hp === 1);
    if (hp > 1) assert.equal(willow[1].tick, 13);
    else
      assert.equal(events.filter((e) => e.type === "RewardGranted").length, 1);
  }
});
test("T06 legal fallback and rejection", () => {
  const s = arena(),
    p = s.player;
  p.mp = 0;
  startBattle(s, bandit, "fight", false);
  assert.equal(choose(s, p, s.actors[bandit]).id, "move.dust");
  for (const a of [fresh(), arena(0), arena()]) {
    if (a.player.xMm === 200000) a.player.loadout.external = "art.sword";
    assert.throws(() => startBattle(a, bandit, "fight", false));
  }
});
