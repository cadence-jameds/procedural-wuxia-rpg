import test from "node:test";
import assert from "node:assert/strict";
import { fresh, C } from "../src/content/data.ts";
import {
  anchor,
  map,
  go,
  walk,
  route,
  point,
  height,
  generateChunk,
} from "../src/world/world.ts";
test("T02 BFS across 100 worlds, reload chunks out of order, walk back", () => {
  for (let i = 0; i < 100; i++) {
    const s = fresh();
    s.worldSeed = "world" + i;
    const m = map(s),
      list = m.chunk(-1, 0);
    for (let j = 0; j < 26; j++) m.chunk(j % 6, Math.floor(j / 6));
    assert.deepEqual(m.chunk(-1, 0), list);
    assert.notDeepEqual(list, generateChunk("other", 1, -1, 0));
    const q = [[0, 0]],
      seen = new Set(["0,0"]);
    const goals = new Set([
      ...C.locations.map((l) => [l.anchorX, l.anchorZ].join()),
      ...Object.values(s.actors).map((a) => [a.xMm, a.zMm].join()),
    ]);
    for (const [x, z] of q) {
      goals.delete([x, z].join());
      if (!goals.size) break;
      for (const p of [
        [x + 1000, z],
        [x - 1000, z],
        [x, z + 1000],
        [x, z - 1000],
      ]) {
        if (
          seen.has(p.join()) ||
          (Math.min(...p) !== 0 && !goals.has(p.join())) ||
          Math.max(...p) > 201000 ||
          !m.walkable(...p)
        )
          continue;
        assert.equal(height(s.worldSeed, ...p), 0);
        q.push(p);
        seen.add(p.join());
      }
    }
    assert.equal(goals.size, 0);
    for (const id of ["loc.school", "loc.bamboo", "loc.qingxi"]) {
      go(s, s.player, anchor(id));
      for (let j = 0; j < 3000 && s.movement[s.player.id]; j++)
        walk(s, s.player);
      assert.equal(s.player.locationId, id);
      assert.equal(s.player.xMm, anchor(id).xMm);
      assert.equal(s.player.zMm, anchor(id).zMm);
    }
    assert.equal(route(s, s.player, point(-5000, -5000)), null);
  }
});
