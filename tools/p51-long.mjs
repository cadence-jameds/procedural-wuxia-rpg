import assert from "node:assert/strict";
import { traveler } from "../tests/story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { openRiver } from "../src/sim/river.ts";
import { step, command } from "../src/sim/game.ts";
import { faculty } from "../src/sim/school.ts";
import { R } from "../src/content/data.ts";
import { pack, unpack } from "../src/persistence/save.ts";
const s = openRiver(activateRC2(traveler())),
  j = s.book.river;
s.book.teacher = "npc.tide";
s.player.relationships["npc.tide"] = 50;
Object.assign(j.halls[0], { leader: s.player.id, total: 61000, credit: 61000 });
const start = performance.now();
for (let day = 0; day <= 365; day++) {
  while (s.activeTick < day * R.world.dayTicks) step(s);
  if (![0, 30, 100, 365].includes(day)) continue;
  const alive = Object.values(s.actors).filter((a) => a.alive).length,
    stock = Object.values(s.shops).map((v) =>
      v.stock.reduce((n, t) => n + t.qty, 0),
    );
  assert.ok(alive >= 30 && stock.every((x) => x > 0));
  const f = s.book.river.halls;
  assert.ok(
    f.every((v, i) => faculty(i).every((id) => s.actors[id].alive) && v.leader),
  );
  if (day > 0)
    assert.ok(
      f.every((h) => h.champ) && f[0].challenger && f[0].leader === s.player.id,
    );
  const save = await pack(s);
  await unpack(save);
  console.log(
    day,
    s.activeTick,
    "alive",
    alive,
    "stock",
    stock,
    "champions",
    f.map((a) => a.champ),
    "bytes",
    Buffer.byteLength(JSON.stringify(save)),
    "sec",
    Math.round((performance.now() - start) / 1000),
  );
}
