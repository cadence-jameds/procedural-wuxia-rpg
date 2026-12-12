import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/core/math.ts";
import { allPlaces } from "../src/content/north.ts";
import { expand } from "../src/sim/chronicle.ts";
import { command, step } from "../src/sim/game.ts";
import { anchor, distance2, map, route, point } from "../src/world/world.ts";
import { portals, reach, itinerary } from "../src/world/portals.ts";
import { catchUp } from "../src/sim/time.ts";
import { pack, unpack } from "../src/persistence/save.ts";
const start = () => expand(create("林深", "千山", 0));
const send = (s, input) => step(s, [command(s, input)]).errors;
const travel = (s, id) =>
  send(s, { type: "Interact", targetId: "travel." + id });
test("十對傳送點雙向靠近、穩定落地與區域隔離", () => {
  let count = 0;
  for (const from of allPlaces) {
    const s = start(),
      p = s.player;
    Object.assign(p, anchor(from.id), { locationId: from.id });
    for (const to of allPlaces)
      if (to !== from) {
        assert.equal(route(s, p, anchor(to.id)), null);
        assert.equal(itinerary(from.id, to.id).at(-1).id, to.id);
      }
    for (const g of portals(from.id)) {
      count++;
      assert.ok(portals(g.id).some((back) => back.id === from.id));
      Object.assign(s.player, anchor(from.id), { locationId: from.id });
      assert.deepEqual(send(s, { type: "MoveTo", xMm: g.xMm, zMm: g.zMm }), []);
      for (let i = 0; i < 60 && s.player.locationId === from.id; i++) {
        assert.ok(distance2(s.player, g) > reach ** 2);
        step(s);
      }
      assert.equal(s.player.locationId, g.id);
      assert.equal(distance2(s.player, anchor(g.id)), 0);
      for (let i = 0; i < 60; i++) step(s);
      assert.equal(s.player.locationId, g.id);
    }
  }
  assert.equal(count, 20);
});
test("多站保存與停止，離線不代走，拒絕未登錄目的地", async () => {
  const s = start();
  assert.deepEqual(travel(s, "loc.ridge"), []);
  assert.equal(s.player.locationId, "loc.qingxi");
  assert.ok(s.movement[s.player.id]);
  const copy = await unpack(await pack(s));
  const after = catchUp(copy, 3600000);
  assert.deepEqual(after.movement, s.movement);
  assert.equal(after.book.destination, "loc.ridge");
  assert.equal(after.player.locationId, "loc.qingxi");
  const bad = structuredClone(s);
  bad.book.destination = "loc.none";
  await assert.rejects(unpack(await pack(bad)), /傳送目的地錯誤/);
  const { xMm, zMm } = s.player;
  assert.deepEqual(send(s, { type: "MoveTo", xMm, zMm }), []);
  for (let i = 0; i < 200; i++) {
    step(s);
    step(after);
  }
  assert.equal(s.player.locationId, "loc.qingxi");
  assert.equal(s.book.destination, undefined);
  assert.equal(after.player.locationId, "loc.ridge");
  assert.equal(after.book.destination, undefined);
});
test("舊路中途存檔校驗後安全返回，擴大可走範圍", async () => {
  const s = start();
  s.player.zMm = 65000;
  s.movement[s.player.id] = {
    targetX: 0,
    targetZ: 66000,
    nextWaypoint: 0,
    path: [point(0, 66000)],
    carryMm: 0,
  };
  const old = await pack(s);
  await assert.rejects(unpack({ ...old, checksumSha256: "0" }));
  const next = expand(await unpack(old));
  assert.equal(next.player.zMm, 0);
  assert.equal(next.movement[s.player.id], undefined);
  assert.deepEqual(next.inventories, s.inventories);
  assert.equal(map(next).walkable(0, 65000), false);
  assert.equal(map(next).walkable(0, -24000), false);
  assert.ok(route(next, next.player, point(-19000, 0)));
  assert.ok(send(next, { type: "MoveTo", ...anchor("loc.school") }).length);
  assert.deepEqual(await unpack(await pack(next)), next);
});
