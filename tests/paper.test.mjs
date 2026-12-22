import test from "node:test";
import assert from "node:assert/strict";
import { nib } from "../src/presentation/ink.ts";
test("飛白固定於筆路，乾濕及種子可變", () => {
  function strokes(seed, dry) {
    const pts = [];
    const g = {
      globalAlpha: 1,
      save() {},
      restore() {},
      beginPath() {},
      lineTo(x, y) {
        pts.push([x, y]);
      },
      fill() {},
    };
    nib(g, seed, 0, 0, 8, 1, 0.7, 1, "#151C20", dry);
    assert(pts.every((p) => p.every(Number.isFinite)));
    return pts;
  }
  assert.deepEqual(strokes(11, 0.5), strokes(11, 0.5));
  assert.notDeepEqual(strokes(11, 0.5), strokes(11, 0));
  assert.notDeepEqual(strokes(11, 0.5), strokes(12, 0.5));
});
import { wardrobe } from "../src/presentation/costume.ts";
import { sample } from "../tools/rc4-arena.mjs";
import { faculty } from "../src/sim/school.ts";
test("門派、首席與掌門衣飾只讀角色資料", () => {
  const s = sample(8, 0, "C", 80);
  for (let i = 0; i < 3; i++) {
    s.book.teacher = faculty(i)[0];
    const f = s.book.river.halls[i];
    f.leader = s.player.id;
    f.champ = s.player.id;
    const before = JSON.stringify(s);
    const w = wardrobe(s, s.player.id);
    assert(w.chief && w.champ && w.clan === i);
    for (const id in s.actors)
      assert.deepEqual(wardrobe(s, id), wardrobe(JSON.parse(before), id));
    assert.equal(JSON.stringify(s), before);
    f.leader = "";
    f.champ = "";
  }
});
import { climbs, bendAt, groundY, unproject } from "../src/world/relief.ts";
import { worldMap, anchor } from "../src/world/world.ts";
for (const k of Object.keys(climbs))
  test(k + " 彎道踏面及雙向投影", () => {
    const a = anchor("loc." + k),
      map = worldMap("海棠", true);
    for (let j = 0; j <= 320; j++) {
      const z = -j * 0.05,
        x = bendAt(k, z);
      assert(
        map.walkable(a.xMm + Math.round(x * 1000), a.zMm - j * 50),
        [x, z].join(),
      );
      assert(Math.abs(unproject(k, x, groundY(k, x, z)) - z) < 0.0001);
    }
  });
import { pose } from "../src/presentation/forms.ts";
import { flourishes } from "../src/presentation/flourish.ts";
import { repertoire } from "../src/content/scrolls.ts";
test("八十招均有蓄、發、觸、收，手腕與筆勢可重現", () => {
  const fingerprints = new Set();
  for (const id of Object.values(repertoire).flat()) {
    const f = flourishes[id],
      release = pose(id, 1);
    assert(f.width > 0 && f.launch > 0.4 && f.dry < 1);
    assert.deepEqual(pose(id, 0), pose(id, 1, 380));
    assert.deepEqual(release, pose(id, 1, 0));
    const arc = [
      pose(id, 0),
      pose(id, f.launch),
      pose(id, 0.85),
      release,
      pose(id, 1, 180),
    ];
    assert.equal(new Set(arc.map((x) => JSON.stringify(x))).size, 5, id);
    assert(arc.every((x) => Object.values(x).every(Number.isFinite)));
    fingerprints.add(JSON.stringify(arc));
  }
  assert.equal(fingerprints.size, 80);
});
