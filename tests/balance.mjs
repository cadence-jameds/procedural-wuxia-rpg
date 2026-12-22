import { create, bag, stats, need } from "../src/core/math.ts";
import { north, clans, foes, gates } from "../src/content/north.ts";
import { expand, order, orderCount } from "../src/sim/chronicle.ts";
import { give } from "../src/sim/inventory.ts";
import { price, step, command } from "../src/sim/game.ts";
import { catchUp, startActivity, rate } from "../src/sim/time.ts";
import { startBattle } from "../src/sim/combat.ts";
import { anchor } from "../src/world/world.ts";
import { pack, unpack, migrateSave } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
const heroes = [
  {
    strength: 16,
    constitution: 16,
    agility: 10,
    insight: 10,
    resolve: 10,
    fortune: 10,
  },
  {
    strength: 12,
    constitution: 10,
    agility: 16,
    insight: 10,
    resolve: 14,
    fortune: 10,
  },
  {
    strength: 10,
    constitution: 12,
    agility: 10,
    insight: 16,
    resolve: 10,
    fortune: 14,
  },
];
let total = 0;
for (const [phase, level, realm] of [
  ["初", 1, 0],
  ["中", 25, 2],
  ["後", 65, 4],
  ["長", 100, 5],
]) {
  for (const clan of clans) {
    const victories = [0, 0, 0],
      ticks = [],
      moves = new Set();
    for (let i = 0; i < 24; i++) {
      for (const [j, id] of foes.entries()) {
        const s = expand(create("旅人" + i, "path" + i, 0, heroes[i % 3])),
          a = s.player;
        const skill = "art." + clan.id;
        Object.assign(s.book, { teacher: clan.teacher, heir: true, stage: 2 });
        a.relationships[clan.teacher] = 20;
        a.arts[skill] = { level, xp: 0 };
        if (clan.weapon) {
          give(s, "item.sword", 1);
          a.equipped.weapon = bag(s).items[0].instanceId;
        }
        a.arts["art.breath"] = { level: Math.max(1, level - 5), xp: 0 };
        a.loadout.internal = "art.breath";
        a.loadout.external = skill;
        a.realm = realm;
        a.hp = stats(s).hp;
        a.mp = stats(s).mp;
        a.locationId = s.actors[id].locationId;
        Object.assign(a, anchor(a.locationId));
        const before = bag(s).silver;
        startBattle(s, id, "fight", false);
        while (s.activeCombat && s.activeTick <= 12002) {
          const { events } = step(s);
          for (const e of events)
            if (e.type === "CastStarted" && e.actorId === a.id)
              moves.add(e.moveId);
        }
        assert(!s.activeCombat);
        assert.equal(s.rewardLedger.length, Number(!s.actors[id].alive));
        assert.equal(bag(s).silver, before);
        assert(a.hp > 0 && a.mp >= 0);
        if (!s.actors[id].alive) victories[j]++;
        ticks.push(s.activeTick);
        total++;
      }
    }
    console.log(
      phase,
      clan.name,
      "wins / 24 per foe",
      victories.join("/"),
      "mean ticks",
      Math.round(ticks.reduce((a, b) => a + b) / ticks.length),
      "casts",
      [...moves].join(","),
    );
  }
}
console.log("battles", total);
const state = expand(create("朝露", "late", 0));
const stock = state.shops["shop.market"];
console.log(
  "shop buy/sell",
  stock.stock.map((x) => [
    x.templateId,
    price(stock, x.templateId),
    Math.floor(price(stock, x.templateId) * 0.7),
  ]),
);
console.log(
  "12 letters total silver",
  Array.from({ length: 24 }, (_, i) => {
    const s = expand(create("旅人", "path" + i, 0));
    let silver = 0;
    for (; s.book.stage < orderCount; s.book.stage++) silver += order(s).fee;
    return silver;
  }).join(","),
);
for (const who of heroes) {
  const s = expand(create("朝露", "late", 0, who));
  s.player.locationId = "loc.school";
  Object.assign(s.player, anchor("loc.school"));
  const base = rate(s, "art.palm");
  console.log(
    "insight",
    who.insight,
    "school hours to gate (one external art)",
    gates
      .map(([goal]) =>
        Math.ceil(
          Array.from({ length: goal - 1 }, (_, i) => need(i + 1)).reduce(
            (a, b) => a + b,
          ) /
            base /
            3.6,
        ),
      )
      .join(","),
  );
}
for (let i = 0; i < 720000; i++) step(state);
assert.equal(state.activeTick, 720000);
console.log(
  "10 active hours",
  state.book.letters.length,
  "letters",
  state.factions,
  "bytes",
  Buffer.byteLength(JSON.stringify(await pack(migrateSave(state)))),
);
let s = state,
  bytesMax = 0;
for (let i = 0; i < 730; i++) {
  if (i % 3 === 0 && s.player.arts["art.palm"].level < 100)
    startActivity(s, "art.palm");
  const before = s;
  s = catchUp(s, s.lastSettledWallMs + 86400000);
  const repeat = catchUp(s, s.lastSettledWallMs);
  assert.equal(repeat.lastSummary.eventIds.length, 0);
  assert.deepEqual(repeat.player, s.player);
  assert.deepEqual(s.actors, before.actors);
  assert.deepEqual(s.inventories, before.inventories);
  assert(s.eventJournal.length <= 200);
  assert(s.book.letters.length <= 18);
  assert(s.player.arts["art.palm"].level <= 100);
  if (!(i % 15)) {
    const file = await pack(s);
    bytesMax = Math.max(bytesMax, Buffer.byteLength(JSON.stringify(file)));
    s = await unpack(file);
  }
}
console.log(
  "730 days with 244 manually initiated sessions and repeated logins",
  s.player.arts["art.palm"],
  s.eventJournal.length,
  bytesMax,
);
console.log("PASS long simulation, no new inventory, no duplicate claims");

for (const [realm, l] of [
  [0, 2],
  [1, 10],
  [2, 25],
  [3, 45],
  [4, 65],
  [5, 90],
]) {
  const wins = [0, 0, 0];
  for (const [j, clan] of clans.entries())
    for (let i = 0; i < 24; i++) {
      const s = expand(
        create("遊子", "exam" + i, 0, heroes[i % heroes.length]),
      );
      const a = s.player,
        key = "art." + clan.id;
      Object.assign(s.book, { teacher: clan.teacher, heir: true, stage: 2 });
      a.relationships[clan.teacher] = 20;
      a.realm = realm;
      a.arts[key] = { level: l, xp: 0 };
      a.loadout.external = key;
      a.arts["art.breath"] = {
        level: Math.max(1, [1, 5, 15, 30, 50, 75][realm]),
        xp: 0,
      };
      a.loadout.internal = "art.breath";
      if (clan.weapon) {
        give(s, "item.sword", 1);
        a.equipped.weapon = bag(s).items[0].instanceId;
      }
      a.locationId = clan.where;
      Object.assign(a, anchor(clan.where));
      a.hp = stats(s).hp;
      a.mp = stats(s).mp;
      const exam = () =>
        step(s, [command(s, { type: "Interact", targetId: "north.exam" })]);
      assert.deepEqual(exam().errors, []);
      assert(s.book.exam);
      if (i === 0) {
        const frozen = catchUp(await unpack(await pack(s)), 86400000);
        assert.deepEqual(frozen.activeCombat, s.activeCombat);
        assert.deepEqual(frozen.player, s.player);
        assert.equal(frozen.book.exam, s.book.exam);
      }
      while (s.activeCombat) step(s);
      assert(!s.book.exam);
      if (s.book.sparDay === 0) {
        wins[j]++;
        assert.equal(s.player.arts[key].xp, Math.floor(need(l) * 0.86));
        const after = structuredClone(s.player.arts);
        assert(exam().errors.length > 0);
        assert.deepEqual(s.player.arts, after);
      }
      migrateSave(s);
    }
  console.log("assessment realm", realm, "wins /24", wins.join("/"));
}
