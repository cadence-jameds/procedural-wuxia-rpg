// Complement the non-lethal matrix with matched, independent death-mode saves.
import { sample } from "./rc4-arena.mjs";
import { fight } from "../src/sim/combat.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const rows = ["組別,種,秒,結果,死鬥重傷,補位,藥"];
for (let z = 0; z < 600; z++) {
  const s = sample(4, z, "B死", 55);
  const j = s.book.river,
    d = j.road;
  assert.equal(j.duel.mode, "death");
  let end;
  while (s.activeCombat) {
    s.activeTick++;
    for (const e of fight(s)) if (e.type === "CombatEnded") end = e.outcome;
  }
  rows.push(
    [
      d.rules || 3,
      z,
      d.ticks / 20,
      end,
      +(j.injury > s.activeTick),
      j.fallen.length,
      d.used,
    ].join(","),
  );
}
writeFileSync(process.argv[2], rows.join("\n") + "\n");
