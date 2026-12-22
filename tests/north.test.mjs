import { itinerary } from "../src/world/portals.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { create, bag } from "../src/core/math.ts";
import { north, clans, foes } from "../src/content/north.ts";
import { expand, order, chambers, orderCount } from "../src/sim/chronicle.ts";
import { anchor, route } from "../src/world/world.ts";
import { step, command } from "../src/sim/game.ts";
import { catchUp } from "../src/sim/time.ts";
import { migrateSave, pack, unpack } from "../src/persistence/save.ts";
import { give } from "../src/sim/inventory.ts";
const start = (seed = "river") => expand(create("江城", seed, 0));
function send(s, input, ok = true) {
  const result = step(s, [
    command(
      s,
      typeof input === "string"
        ? { type: "Interact", targetId: "north." + input }
        : input,
    ),
  ]);
  assert.equal(
    !result.errors.length,
    ok,
    JSON.stringify([input, result.errors]),
  );
  return result;
}
function travel(s, id) {
  send(s, { type: "Interact", targetId: "travel." + id });
  for (let i = 0; i < 3600 && s.movement[s.player.id]; i++) step(s);
  assert.equal(s.player.locationId, id);
  assert.equal(s.movement[s.player.id], undefined);
  migrateSave(s);
}
test("J1 100 seeds, each northern anchor reachable, cave exits stable and varied", () => {
  const layouts = new Set();
  for (let i = 0; i < 100; i++) {
    const seed = "w" + i,
      s = start(seed);
    for (const l of north) {
      const path = itinerary(s.player.locationId, l.id);
      assert.equal(path.at(-1).id, l.id);
      assert.equal(route(s, s.player, anchor(l.id)), null);
      let here = s.player.locationId;
      for (const g of path) {
        assert.ok(route(s, anchor(here), g));
        here = g.id;
      }
    }
    const rooms = chambers(seed);
    assert.deepEqual(rooms, chambers(seed));
    layouts.add(JSON.stringify(rooms));
    const seen = new Set([0]);
    for (const x of seen)
      for (const y of rooms[x].exits) {
        assert.ok(rooms[y].exits.includes(x));
        seen.add(y);
      }
    assert.equal(seen.size, 7);
  }
  assert.ok(layouts.size >= 3);
});
test("J4 J7 deterministic autonomous simulation and v1 migration, no offline actor simulation", async () => {
  const old = create("晴", "forest", 0),
    s = expand(await unpack(await pack(old)));
  assert.deepEqual(s.player, old.player);
  assert.equal(old.saveVersion, 1);
  const copy = structuredClone(s);
  for (let i = 0; i < 3600; i++) {
    step(s);
    step(copy);
  }
  assert.deepEqual(s, copy);
  assert(s.book.letters.some((l) => l.includes("結交")));
  assert(s.book.letters.some((l) => l.includes("梁子")));
  assert(s.book.letters.some((l) => l.includes("抵達")));
  assert.notDeepEqual(s.factions, expand(old).factions);
  const after = catchUp(s, 2592000000);
  assert.deepEqual(after.book, s.book);
  assert.deepEqual(after.actors, s.actors);
  assert.deepEqual((await unpack(await pack(after))).book, s.book);
  for (const key of [
    "stage",
    "job",
    "letters",
    "extra",
    "teacher",
    "cave",
    "keys",
    "heir",
    "victories",
  ]) {
    const bad = structuredClone(s);
    bad.book[key] = 999;
    assert.throws(() => migrateSave(bad), key);
  }
});
for (const clan of clans)
  test(
    "J2 J3 J5 J6 " + clan.name + " apprenticeship, letters and chain casts",
    () => {
      let s = start("p3." + clan.id);
      send(s, "join." + clan.teacher, false);
      travel(s, clan.where);
      send(s, "join." + clan.teacher);
      send(s, "join." + clan.teacher, false);
      send(s, "inherit", false);
      send(s, { type: "AdvanceRealm" }, false);
      for (let i = 0; i < 2; i++) {
        const job = order(s);
        send(s, "accept");
        send(s, "report", false);
        travel(s, job.dest.id);
        send(s, "seek");
        const silver = bag(s).silver;
        send(s, "report");
        send(s, "report", false);
        assert.equal(bag(s).silver, silver + job.fee);
      }
      travel(s, clan.where);
      send(s, "inherit");
      send(s, "inherit", false);
      const id = "art." + clan.id;
      if (clan.weapon) {
        send(s, {
          type: "Buy",
          shopId: "shop.market",
          templateId: "item.sword",
          quantity: 1,
        });
        send(s, {
          type: "Equip",
          slot: "weapon",
          instanceId: bag(s).items[0].instanceId,
        });
      }
      send(s, {
        type: "SetLoadout",
        loadout: { ...s.player.loadout, external: id },
      });
      send(s, { type: "StartTraining", artId: id });
      s = catchUp(s, 8 * 3600000);
      assert(s.player.arts[id].level >= 2);
      const seen = [];
      send(s, {
        type: "StartCombat",
        targetId: clan.teacher,
        mode: "spar",
        confirmHostile: false,
      });
      while (s.activeCombat) {
        const { events } = step(s);
        for (const e of events)
          if (e.type === "CastStarted" && e.actorId === s.player.id)
            seen.push(e.moveId);
      }
      assert(
        seen.includes("move." + clan.id + ".return"),
        JSON.stringify(seen),
      );
      migrateSave(s);
    },
  );
test("J5 J6 no resale profit, bounded chain, actual trial and one relic", () => {
  const s = start("caves");
  travel(s, "loc.market");
  const transaction = {
    shopId: "shop.market",
    templateId: "item.coat",
    quantity: 1,
  };
  send(s, { type: "Buy", ...transaction });
  const instanceId = bag(s).items[0].instanceId;
  send(s, { type: "Equip", slot: "armor", instanceId });
  const sell = { type: "Sell", shopId: "shop.market", quantity: 1, instanceId };
  send(s, sell, false);
  send(s, { type: "Equip", slot: "armor", instanceId: null });
  send(s, sell);
  assert.ok(bag(s).silver < 30);
  for (let i = 0; i < orderCount; i++) {
    send(s, "accept");
    travel(s, order(s).dest.id);
    send(s, "seek");
    send(s, "report");
  }
  send(s, "accept", false);
  send(s, "report", false);
  s.player.arts["art.palm"].level = 99;
  s.player.arts["art.breath"] = { level: 85, xp: 0 };
  for (const id of foes) {
    travel(s, s.actors[id].locationId);
    send(s, {
      type: "StartCombat",
      targetId: id,
      mode: "fight",
      confirmHostile: false,
    });
    while (s.activeCombat) step(s);
    assert.ok(!s.actors[id].alive);
    migrateSave(s);
    s.player.hp = 268;
  }
  travel(s, "loc.cavern");
  send(s, "room.6", false);
  send(s, "relic", false);
  for (let i = 1; i <= 6; i++) send(s, "room." + i);
  while (bag(s).items.length < 30) give(s, "item.coat", 1);
  send(s, "relic", false);
  bag(s).items.pop();
  send(s, "relic");
  send(s, "relic", false);
  for (let i = 0; i < 5; i++) send(s, { type: "AdvanceRealm" });
  send(s, { type: "AdvanceRealm" }, false);
  assert.equal(s.player.realm, 5);
  migrateSave(s);
});
