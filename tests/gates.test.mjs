import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/core/math.ts";
import { expand } from "../src/sim/chronicle.ts";
import { openGates } from "../src/sim/visits.ts";
import { allPlaces, sites, guests } from "../src/content/gates.ts";
import { command, step } from "../src/sim/game.ts";
import { route, anchor } from "../src/world/world.ts";
import { exits, itinerary } from "../src/world/portals.ts";
import { pack, unpack } from "../src/persistence/save.ts";
const send = (s, v) => step(s, [command(s, v)]).errors;
const move = (s, v) => {
  assert.deepEqual(send(s, v), []);
  for (let i = 0; s.movement[s.player.id] && i < 750; i++) step(s);
  assert.ok(!s.movement[s.player.id]);
};
for (const seed of ["晴江", "寒宵"])
  test("十八區306條路線及三門往返、二十七物與重入 " + seed, async () => {
    let s = openGates(expand(create("林深", seed, 0)));
    assert.equal(guests.length, 18);
    assert.equal(allPlaces.length, 18);
    for (const a of allPlaces) {
      for (const b of allPlaces)
        if (a !== b) {
          assert.ok(
            Math.max(
              Math.abs(a.anchorX - b.anchorX),
              Math.abs(a.anchorZ - b.anchorZ),
            ) > 120000,
          );
          assert.equal(itinerary(a.id, b.id).at(-1).id, b.id);
        }
      for (const gate of exits(a.id)) {
        assert.ok(route(s, anchor(a.id), gate), a.id);
        assert.ok(exits(gate.id).some((g) => g.id === a.id));
      }
    }
    const travel = (id) => {
      move(s, { type: "Interact", targetId: "travel." + id });
      assert.equal(s.player.locationId, id);
    };
    assert.ok(
      send(s, { type: "Interact", targetId: "travel.loc.tidewild" }).length,
    );
    for (const t of sites) {
      if (!t.stage) travel(t.from);
      travel(t.id);
      for (const obj of [...t.relics, ...t.npcIds.map((id) => s.actors[id])]) {
        assert.ok(route(s, anchor(t.id), obj));
        move(s, { type: "MoveTo", xMm: obj.xMm, zMm: obj.zMm });
        assert.deepEqual(send(s, { type: "Interact", targetId: obj.id }), []);
      }
      s = await unpack(await pack(s));
      if (t.stage === 2) travel("loc.qingxi");
    }
    assert.equal(s.book.gates.found.length, 27);
    assert.equal(s.book.gates.seen.length, 9);
    assert.equal(s.book.teacher, "");
    assert.equal(s.book.stage, 0);
  });
test("三門陣心逐站實走、無回彈、拒絕遠端調查與假足跡", async () => {
  const s = openGates(expand(create("沈雨", "三生石", 0)));
  let total = 0;
  for (const t of sites) {
    const center = anchor(t.id);
    for (const [from, to] of [
      [t.from, t.id],
      [t.id, t.from],
    ]) {
      const gate = exits(from).find((g) => g.id === to);
      Object.assign(s.player, anchor(from), { locationId: from });
      move(s, { type: "MoveTo", xMm: gate.xMm, zMm: gate.zMm });
      for (let j = 0; j < 20; j++) step(s);
      assert.equal(s.player.locationId, to);
      total++;
    }
    Object.assign(s.player, center, { locationId: t.id });
    assert.equal(
      send(s, { type: "Interact", targetId: t.relics[0].id }).length,
      1,
    );
    assert.equal(
      send(s, { type: "Interact", targetId: t.npcIds[0] }).length,
      1,
    );
  }
  assert.equal(total, 18);
  assert.deepEqual(s.book.gates.found, []);
  const original = await pack(s);
  assert.deepEqual(openGates(expand(await unpack(original))), s);
  s.book.gates.found.push("p5.forged");
  await assert.rejects(unpack(await pack(s)), /門庭/);
});
