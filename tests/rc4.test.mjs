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

for (const j of [8, 9, 10])
  test("試煉首領的核心招式確實可用，氣血階段只向前 " + j, () => {
    let bursts = 0,
      low = 0;
    for (let seed = 0; seed < 30; seed++) {
      const s = sample(j, seed);
      const b = s.activeCombat,
        id = b.actorIds[1],
        enemy = s.actors[id],
        d = s.book.river.road;
      let prior = 0;
      while (s.activeCombat) {
        s.activeTick++;
        for (const event of fight(s)) {
          if (event.actorId === id && event.detail?.includes("迸發")) bursts++;
        }
        if (s.activeCombat) {
          assert(d.phase >= prior);
          if (d.phase === 2) low++;
          prior = d.phase;
          assert(enemy.mp >= 0);
        }
      }
    }
    console.log(j, { bursts, low });
    assert(bursts > 0 && low > 0);
  });

import { fresh, at } from "../tools/rc2-model.mjs";
import { rc3, supply, qty, available } from "../src/sim/tonic.ts";
import { lifeAction } from "../src/sim/life.ts";
import { regions } from "../src/sim/wild.ts";
test("藥泉谷採集、煉藥與藥鋪補貨邊界", () => {
  const s = rc3(fresh()),
    d = s.book.river;
  at(s, regions[0]);
  lifeAction(s, "collect", "", "");
  s.activeTick += 600;
  at(s, "loc.valley");
  lifeAction(s, "collect", "", "");
  assert.equal(qty(s, "item.m7"), 3);
  assert.throws(() => lifeAction(s, "collect", "", ""));
  d.kills["wild.n0"] = 10;
  const q = qty(s, "item.rx0");
  supply(s, "brewRx", 0);
  assert.equal(qty(s, "item.rx0"), q + 32);
  for (let i = 0; i < 8; i++) supply(s, "shop", 0);
  assert.equal(available(s, 0), 0);
  assert.throws(() => supply(s, "shop", 0));
  s.activeTick = 5999;
  assert.equal(available(s, 0), 0);
  s.activeTick++;
  assert.equal(available(s, 0), 8);
});
