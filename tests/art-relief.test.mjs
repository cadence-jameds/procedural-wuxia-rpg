import test from "node:test";
import assert from "node:assert/strict";
import {
  climbs,
  channels,
  groundY,
  elevation,
  unproject,
} from "../src/world/relief.ts";
import { worldMap, anchor, route } from "../src/world/world.ts";
import { traveler } from "./story-fixtures.mjs";
import { atlas } from "../src/world/regions.ts";
for (const k of [...Object.keys(climbs), ...Object.keys(channels)])
  test("高程與反投影 " + k, () => {
    const s = traveler(),
      id = "loc." + k,
      a = anchor(id),
      w = worldMap(s.worldSeed, true);
    const h = atlas[id].depth / 2;
    for (let x = -12; x <= 12; x += 0.75)
      for (let z = -h; z < h; z += 0.25) {
        assert.ok(Math.abs(groundY(k, x, z + 1) - groundY(k, x, z)) > 0.1);
        assert.ok(Math.abs(unproject(k, x, groundY(k, x, z)) - z) < 0.0001);
        assert.ok(Math.abs(elevation(k, x, z + 1) - elevation(k, x, z)) <= 0.5);
      }
    const dest = { xMm: a.xMm, zMm: a.zMm - 16000 };
    assert.ok(route(s, a, dest));
    assert.ok(route(s, dest, a));
    assert.ok(!w.walkable(a.xMm, a.zMm - (h + 1) * 1000));
    if (climbs[k]) assert.ok(elevation(k, 0, -16) > 4);
  });
import { spurs } from "../src/world/relief.ts";
for (const k of Object.keys(climbs))
  test(k + " 山壁封閉、棧道可用", () => {
    const s = traveler(),
      a = anchor("loc." + k),
      grid = worldMap(s.worldSeed, true);
    for (const [x, z] of spurs)
      assert.equal(grid.walkable(a.xMm + x * 1000, a.zMm + z * 1000), false);
    for (let i = 0; i <= 19; i++)
      assert.ok(grid.walkable(a.xMm, a.zMm - i * 1000));
  });
import { go, stride } from "../src/world/world.ts";
import { pack, unpack } from "../src/persistence/save.ts";
test("岩腳上的 RC4 存檔可以逐步走出，離開後不能再走入", async () => {
  const s = traveler(),
    a = anchor("loc.ridge");
  Object.assign(s.player, {
    locationId: "loc.ridge",
    xMm: a.xMm - 6000,
    zMm: a.zMm - 3000,
  });
  const loaded = await unpack(await pack(s)),
    p = loaded.player;
  for (let i = 0; i < 14; i++) {
    const tgt = { xMm: p.xMm, zMm: p.zMm + 190 };
    go(loaded, p, tgt);
    stride(loaded, p, tgt, 190);
  }
  assert.equal(p.zMm, a.zMm - 340);
  assert.throws(() => go(loaded, p, { xMm: p.xMm, zMm: a.zMm - 3000 }));
});
