// Generate inside the archived RC3 checkout with rc4-arena.mjs.
import { sample } from "./rc4-arena.mjs";
import { step } from "../src/sim/game.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { writeFileSync } from "node:fs";
for (let z = 0; z < 90; z++) {
  const s = sample(10, z);
  const d = s.book.river.road;
  if (d.rules) throw Error("requires RC3 engine");
  d.speed = 4;
  d.hp = 70;
  while (s.activeCombat && !d.used) step(s);
  if (!s.activeCombat) continue;
  s.lastSettledWallMs = Date.now();
  const save = await pack(structuredClone(s));
  await unpack(save);
  while (s.activeCombat) step(s);
  writeFileSync(
    process.argv[2],
    JSON.stringify({ save, after: await pack(s) }),
  );
  console.log(z, d.spent);
  break;
}
