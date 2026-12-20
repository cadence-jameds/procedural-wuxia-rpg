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
