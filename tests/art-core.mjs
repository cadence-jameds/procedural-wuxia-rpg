// Usage: git archive 43d0dcd | tar -x -C /tmp/ink-old
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { pack, unpack } from "../src/persistence/save.ts";
import { step } from "../src/sim/game.ts";
const from = (name) =>
  import(pathToFileURL(resolve(process.argv[2] || "/tmp/ink-old", name)));
const base = await from("src/sim/game.ts"),
  save = await from("src/persistence/save.ts"),
  { sample } = await from("tools/rc4-arena.mjs");
for (const [j, z] of [
  [8, 3],
  [9, 7],
  [10, 3002],
]) {
  for (const speed of [1, 2, 4]) {
    const a = j === 10 ? sample(j, z, "C階", 40) : sample(j, z, "B", 0, j - 8);
    a.book.river.road.speed = speed;
    for (let t = 0; t < 19; t++) base.step(a);
    assert(a.activeCombat);
    const b = await unpack(JSON.parse(JSON.stringify(await save.pack(a))));
    let n = 0;
    while (a.activeCombat && ++n < 12000) {
      const x = base.step(a),
        y = step(b);
      assert.deepEqual(y.events, x.events);
    }
    assert(!a.activeCombat && !b.activeCombat);
    assert.equal(
      (await pack(b)).checksumSha256,
      (await save.pack(a)).checksumSha256,
    );
    console.log(
      "PASS",
      j,
      z,
      speed,
      n,
      "events + full save",
      (await pack(b)).checksumSha256,
    );
  }
}
