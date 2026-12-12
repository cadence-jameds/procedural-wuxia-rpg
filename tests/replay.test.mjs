import { expand } from "../src/sim/chronicle.ts";
import { clans } from "../src/content/north.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { create, stats } from "../src/core/math.ts";
import { command, step } from "../src/sim/game.ts";
import { catchUp } from "../src/sim/time.ts";
import { migrateSave, canonical } from "../src/persistence/save.ts";
import { fresh, move } from "../src/content/data.ts";
import { startBattle, fight, choose } from "../src/sim/combat.ts";
import { give } from "../src/sim/inventory.ts";
function replay(hz) {
  const s = create("江遙", "qingxi-e2e", 0),
    log = [];
  let units = 0;
  while (s.activeTick < 1500) {
    units += 20;
    for (let i = 0; i < 5 && units >= hz && s.activeTick < 1500; i++) {
      units -= hz;
      const c =
        s.activeTick === 0
          ? { type: "MoveTo", xMm: 200000, zMm: 0 }
          : s.activeTick === 1150
            ? {
                type: "StartCombat",
                targetId: "npc.bandit",
                mode: "fight",
                confirmHostile: false,
              }
            : null;
      const { events, errors } = step(s, c ? [command(s, c)] : []);
      assert.deepEqual(errors, []);
      log.push(...events);
    }
  }
  assert.equal(log.filter((e) => e.type === "RewardGranted").length, 1);
  assert.equal(log.filter((e) => e.type === "CombatEnded").length, 1);
  assert.equal(new Set(log.map((e) => e.eventSeq)).size, log.length);
  assert.equal(
    log
      .filter((e) => e.type === "HitResolved")
      .every((e) => e.hpBefore - e.hpAfter === e.appliedDamage),
    true,
  );
  return createHash("sha256")
    .update(canonical([migrateSave(s), log]))
    .digest("hex");
}
test("T01 headless replay under synthetic frame schedules", () => {
  const expected = replay(20);
  for (const hz of [20, 30, 60, 144]) assert.equal(replay(hz), expected);
  console.log("state+events", expected);
});
test("T06 T07 T11 all registered moves, guard break and cancelled retreat; force friendly cooldowns only in fixture", () => {
  for (const m of Object.values(move)) {
    const clan = clans.find((c) => "art." + c.id === m.artId);
    const s = clan ? expand(fresh()) : fresh(),
      p = s.player,
      id = "npc.bandit";
    if (clan) {
      Object.assign(s.book, { teacher: clan.teacher, stage: 2, heir: true });
      p.relationships[clan.teacher] = 20;
    }
    Object.assign(p, { locationId: "loc.bamboo", xMm: 200000 });
    if (m.weaponTypes.includes("sword")) {
      give(s, "item.sword", 1);
      p.equipped.weapon = s.inventories[p.inventoryId].items[0].instanceId;
    }
    p.loadout.external = m.artId;
    p.arts[m.artId] = { level: m.requiredLevel, xp: 0 };
    startBattle(s, id, "fight", false);
    for (const x of Object.keys(move))
      if (m.id !== x) s.activeCombat.cooldowns[p.id][x] = 100;
    const before = p.mp;
    const events = [];
    for (let i = 0; i <= m.impactOffsetsTicks.at(-1); i++) {
      s.activeTick++;
      events.push(...fight(s));
      migrateSave(s);
    }
    assert.equal(before - p.mp, m.mpCost);
    assert.equal(
      events.filter((x) => x.type === "HitResolved" && x.actorId === p.id)
        .length,
      m.impactOffsetsTicks.length,
    );
    if (m.id === "move.stone") assert.equal(stats(s, s.actors[id]).guard, -500);
    const tick = s.activeTick;
    const { events: out } = step(s, [command(s, { type: "Retreat" })]);
    for (let i = 0; s.activeCombat && i < 201; i++) out.push(...step(s).events);
    assert.ok(out.some((e) => e.outcome === "retreat"));
    assert.ok(s.activeTick <= tick + 201);
    assert.equal(s.rewardLedger.length, 0);
  }
});
test("T06 illegal blade, protected zone, locked move, insufficient MP", () => {
  const s = fresh(),
    p = s.player;
  assert.throws(() => startBattle(s, "npc.villager", "fight", true), /禁武/);
  Object.assign(p, { locationId: "loc.bamboo", xMm: 200000 });
  p.loadout.external = "art.sword";
  p.arts["art.sword"] = { level: 1, xp: 0 };
  assert.throws(() => startBattle(s, "npc.bandit", "fight", false), /裝備/);
  p.loadout.external = "art.palm";
  startBattle(s, "npc.bandit", "fight", false);
  const b = s.activeCombat,
    e = s.actors["npc.bandit"];
  b.cooldowns[p.id]["move.dust"] = 500;
  assert.equal(choose(s, p, e), undefined);
  p.arts["art.palm"].level = 5;
  p.mp = 0;
  assert.equal(choose(s, p, e), undefined);
});
test("T23 read-only news, expiry deferred for master, accepted quest survives", () => {
  let s = fresh();
  for (let i = 0; !s.regionEvents.notice && i < 20; i++)
    s = catchUp(s, s.lastSettledWallMs + 7200000);
  const id = s.regionEvents.notice.eventId;
  Object.assign(s.player, { locationId: "loc.school", zMm: 200000 });
  step(s, [command(s, { type: "AcceptQuest", questId: "quest.bandit" })]);
  startBattle(s, "npc.master", "spar", false);
  const b = catchUp(s, s.lastSettledWallMs + 86400000);
  assert.deepEqual(b.activeCombat, s.activeCombat);
  assert.equal(b.regionEvents.notice.eventId, id);
  const clone = structuredClone(b);
  step(b, [command(b, { type: "ReadNews", eventId: id })]);
  step(clone);
  const e = b.eventJournal.find((e) => e.eventId === id);
  assert.ok(e.read);
  e.read = false;
  assert.deepEqual(b, clone);
  for (let i = 0; i < 400 && b.activeCombat; i++) step(b);
  const end = catchUp(b, b.lastSettledWallMs + 7200000);
  assert.ok(
    end.eventJournal.find((e) => e.eventId === id).status === "history",
  );
  assert.equal(end.quests["quest.bandit"].state, "inProgress");
});
