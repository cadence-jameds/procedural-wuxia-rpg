import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/core/math.ts";
import { areas } from "../src/world/regions.ts";
import { allPlaces, oldLoc } from "../src/content/north.ts";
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
      const area = areas[from.id];
      const half = (g.xMm === from.anchorX ? area.depth : area.width) * 500;
      assert.equal(distance2(g, anchor(from.id)), (half - 2000) ** 2);
      assert.ok(portals(g.id).some((back) => back.id === from.id));
      Object.assign(s.player, anchor(from.id), { locationId: from.id });
      assert.deepEqual(send(s, { type: "MoveTo", xMm: g.xMm, zMm: g.zMm }), []);
      for (let i = 0; i < 500 && s.player.locationId === from.id; i++) {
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
  const old = await pack(compactAtlas(s));
  await assert.rejects(unpack({ ...old, checksumSha256: "0" }));
  const next = expand(await unpack(old));
  assert.equal(next.player.zMm, 0);
  assert.equal(next.movement[s.player.id], undefined);
  assert.deepEqual(next.inventories, s.inventories);
  assert.equal(map(next).walkable(0, 65000), false);
  assert.ok(route(next, next.player, point(0, -24000)));
  assert.ok(route(next, next.player, point(-19000, 0)));
  assert.ok(send(next, { type: "MoveTo", ...anchor("loc.school") }).length);
  assert.deepEqual(await unpack(await pack(next)), next);
});

// Encode a snapshot using RC5's local offsets and centres.
function compactAtlas(s) {
  const v = structuredClone(s);
  delete v.book.atlas;
  for (const a of [v.player, ...Object.values(v.actors)]) {
    const old = oldLoc[a.locationId],
      home = anchor(a.locationId);
    const dx = old.anchorX - home.xMm,
      dz = old.anchorZ - home.zMm;
    a.xMm += dx;
    a.zMm += dz;
    if (
      ["npc.crane", "npc.sparrow", "npc.heron", "npc.merchant"].includes(a.id)
    ) {
      a.xMm = old.anchorX - 1000;
      a.zMm = old.anchorZ;
      delete v.movement[a.id];
      continue;
    }
    const m = v.movement[a.id];
    if (m) {
      m.targetX += dx;
      m.targetZ += dz;
      for (const q of m.path) {
        q.xMm += dx;
        q.zMm += dz;
      }
    }
  }
  return v;
}
test("舊輿圖北境行走中遷移一次，保留傳送站、角色與路徑", async () => {
  const s = start();
  travel(s, "loc.ridge");
  while (s.player.locationId === "loc.qingxi") step(s);
  // Recreate the former 4.6 m east gate instead of writing a new gate into an old save.
  const m = s.movement[s.player.id];
  const previous = point(4600, s.player.zMm);
  m.targetX = previous.xMm;
  m.path = route(s, s.player, previous);
  step(s);
  assert.equal(s.player.locationId, "loc.market");
  const old = await pack(compactAtlas(s));
  const moved = expand(await unpack(old));
  assert.deepEqual(moved.player, s.player);
  assert.deepEqual(moved.actors, s.actors);
  assert.equal(moved.movement[s.player.id].targetX, 45000);
  assert.deepEqual(expand(await unpack(await pack(moved))), moved);
  for (let i = 0; i < 100; i++) step(moved);
  assert.equal(moved.player.locationId, "loc.ridge");
});
test("九區各有比例與輪廓，兩軸各為 30 至 120 公尺，邊界隔離", async () => {
  assert.equal(
    new Set(Object.values(areas).map((a) => a.width / a.depth)).size,
    9,
  );
  const s = start();
  for (const l of allPlaces) {
    const a = areas[l.id],
      h = anchor(l.id);
    for (const [x, z, span] of [
      [1000, 0, a.width],
      [0, 1000, a.depth],
    ]) {
      const pos = (n) => point(h.xMm + x * n, h.zMm + z * n),
        end = span / 2;
      assert.ok(span >= 30 && span <= 120);
      assert.ok(route(s, pos(-end), pos(end)), l.name);
      for (const side of [-1, 1]) {
        assert.equal(route(s, h, pos(side * (end + 1))), null);
        Object.assign(s.player, pos(side * end), { locationId: l.id });
        assert.deepEqual((await unpack(await pack(s))).player, s.player);
      }
    }
    assert.equal(
      route(s, h, point(h.xMm + a.width * 500, h.zMm + a.depth * 500)),
      null,
    );
  }
});
test("九區從長軸兩端引路回中心，行至半途重載，經過其他陣心不停靠", async () => {
  for (const place of allPlaces) {
    const { width, depth } = areas[place.id];
    const dx = width > depth ? width * 500 : 0;
    const dz = dx ? 0 : depth * 500;
    for (const side of [-1, 1]) {
      let s = expand(create("漫遊", place.id + side, 0));
      Object.assign(s.player, {
        locationId: place.id,
        xMm: place.anchorX + side * dx,
        zMm: place.anchorZ + side * dz,
      });
      assert.deepEqual(travel(s, place.id), []);
      for (let i = 0; i < 500 && s.movement[s.player.id]; i++) {
        if (i === 40) {
          assert.ok(s.movement[s.player.id]);
          s = expand(await unpack(await pack(s)));
        }
        step(s);
        assert.equal(s.player.locationId, place.id);
      }
      assert.equal(distance2(s.player, anchor(place.id)), 0);
      assert.equal(s.book.destination, undefined);
    }
  }
});
test("北境三名遊俠分住不同聚落，舊檔同地也分散", async () => {
  const s = start();
  const people = ["npc.crane", "npc.sparrow", "npc.heron"].map(
    (id) => s.actors[id],
  );
  assert.equal(new Set(people.map((a) => a.locationId)).size, 3);
  for (const a of people) {
    assert.ok(distance2(a, anchor(a.locationId)) >= 16000 ** 2);
    Object.assign(a, anchor("loc.market"), { locationId: "loc.market" });
    s.npcStates[a.id].logicLocationId = "loc.market";
  }
  s.book.atlas = 2;
  const moved = expand(await unpack(await pack(s)));
  for (const a of people)
    for (const b of people)
      if (a !== b)
        assert.ok(
          distance2(moved.actors[a.id], moved.actors[b.id]) > 20000 ** 2,
        );
});

test("RC9 界外舊存檔與跨區路線遷移，拒絕偽造的新界外位置", async () => {
  const s = start();
  s.book.atlas = 3;
  s.player.xMm = 49000;
  const oldGate = point(58000, 0);
  s.movement[s.player.id] = {
    targetX: 58000,
    targetZ: 0,
    path: route(s, s.player, oldGate),
    nextWaypoint: 0,
    carryMm: 0,
  };
  s.book.destination = "loc.bamboo";
  const migrated = expand(await unpack(await pack(s)));
  assert.equal(migrated.book.atlas, 4);
  assert.equal(migrated.player.xMm, 0);
  assert.equal(migrated.movement[s.player.id].targetX, 32000);
  assert.deepEqual(expand(await unpack(await pack(migrated))), migrated);
  for (let i = 0; i < 30; i++) step(migrated);
  assert.equal(migrated.player.locationId, "loc.bamboo");
  delete s.movement[s.player.id];
  delete s.book.destination;
  s.book.atlas = 4;
  await assert.rejects(unpack(await pack(s)), /位置/);
});
