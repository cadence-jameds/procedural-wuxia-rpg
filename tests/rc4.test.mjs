import { test } from "node:test";
import assert from "node:assert/strict";
import { sample } from "../tools/rc4-arena.mjs";
import { fight } from "../src/sim/combat.ts";
import { core, stance } from "../src/sim/momentum.ts";
import { repertoire } from "../src/content/scrolls.ts";
import { moves51 } from "../src/content/data.ts";
for (let i = 0; i < 3; i++)
  test("核心招式能出手、停用後不出手 " + i, () => {
    for (const enabled of [true, false]) {
      let total = 0;
      for (let z = 0; z < 20; z++) {
        const s = sample(4, z, "C", 60, i, i),
          p = s.player;
        if (!enabled)
          for (const x of repertoire[p.loadout.external])
            if (core(moves51[x])) s.book.river.weights[x] = 0;
        let log = 0;
        while (s.activeCombat) {
          s.activeTick++;
          for (const e of fight(s))
            if (e.actorId === p.id && e.detail?.includes("迸發")) log++;
        }
        assert.equal(stance(s, p).bursts, log);
        total += log;
      }
      assert.equal(total > 0, enabled);
    }
  });
