import { test } from "node:test";
import assert from "node:assert/strict";
import { at, begin } from "../tools/rc2-model.mjs";
import { rc3, kit } from "../src/sim/tonic.ts";
import { fight, startBattle, retreat } from "../src/sim/combat.ts";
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
      // Interrupt every posting, including the non-combat errands. The duel
      // must neither hand in the posting nor drop its identity on resume.
      const ticket = current(s).id;
      at(s, "npc.master");
      startBattle(s, "npc.master", "spar", false);
      for (let t = 0; t < 5; t++) step(s);
      assert(s.activeCombat);
      s = await unpack(await pack(s));
      const before = structuredClone(s.activeCombat);
      s = catchUp(s, s.lastSettledWallMs + 28800000);
      assert.deepEqual(s.activeCombat, before);
      retreat(s);
      for (let t = 0; s.activeCombat && t < 2000; t++) step(s);
      assert(!s.activeCombat);
      assert.equal(current(s).id, ticket);
      assert(!current(s).done && !current(s).failed);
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

import { step, command } from "../src/sim/game.ts";
import { nearGoal } from "../src/sim/errand.ts";
test("循路前往、護送同行並手動選擇，離線不代為決定", async () => {
  let s = rc3(begin(0));
  const act = (x) =>
    assert.deepEqual(
      step(s, [
        command(s, {
          type: "Interact",
          targetId: "j." + s.book.river.serial + ":" + x,
        }),
      ]).errors,
      [],
    );
  act("take:2");
  for (const choice of [
    "event:0",
    "event:2",
    "event:0",
    "event:0",
    "deliver",
  ]) {
    if (!nearGoal(s)) act("event:guide");
    let t = 0;
    while (s.movement[s.player.id]) {
      step(s);
      assert(++t < 2600);
      if (t === 4) s = await unpack(await pack(s));
    }
    assert(nearGoal(s));
    for (let z = 0; z < 25; z++) step(s);
    act(choice);
  }
  assert(!current(s));
});
