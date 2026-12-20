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
