import { test } from "node:test";
import assert from "node:assert/strict";
import { at, begin } from "../tools/rc2-model.mjs";
import { rc3, kit } from "../src/sim/tonic.ts";
import { fight } from "../src/sim/combat.ts";
import { current, objective, attend, accompany } from "../src/sim/errand.ts";
import { duties } from "../src/sim/duties.ts";
import { give } from "../src/sim/inventory.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { catchUp } from "../src/sim/time.ts";
import { stats } from "../src/core/math.ts";
for (let i = 0; i < 3; i++)
  for (let n = 0; n < 12; n++)
    test("師門 " + i + " 差帖 " + n, async () => {
      let s = rc3(begin(i));
      const p = s.player;
      for (const a of Object.values(p.arts)) a.level = 100;
      p.hp = stats(s).hp;
      p.mp = stats(s).mp;
      give(s, "item.rx0", 8);
      while (give(s, "item.sword", 1)) {}
      kit(s).auto = true;
      duties(s, "take", String(n));
      assert.throws(() => duties(s, "deliver", ""));
      if (n !== 6) {
        s.activeTick = current(s).end + 1;
        accompany(s);
        assert(current(s).failed);
      }
      duties(s, "cancelJob", "");
      duties(s, "take", String(n));
      for (let count = 0; count < 8 && !current(s).done; count++) {
        const g = objective(s);
        at(s, g.place);
        const target = objective(s);
        s.player.xMm = target.xMm;
        s.player.zMm = target.zMm;
        for (let t = 0; t < 10; t++) accompany(s);
        if (n === 6) s.book.river.halls[i].season = 0;
        attend(s, n === 2 && count === 1 ? "1" : "0");
        s = await unpack(await pack(s));
        s = catchUp(s, s.lastSettledWallMs + 28800000);
        while (s.activeCombat) {
          s.activeTick++;
          fight(s);
        }
      }
      assert(current(s).done, current(s).note);
      at(s, objective(s).who);
      duties(s, "deliver", "");
      assert.throws(() => duties(s, "deliver", ""));
      assert(!current(s));
    });
