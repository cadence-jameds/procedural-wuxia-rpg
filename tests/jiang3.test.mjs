import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, begin, at } from "../tools/rc2-model.mjs";
import {
  rc3,
  kit,
  eat,
  reason,
  qty,
  upkeep,
  supply,
  remedy,
} from "../src/sim/tonic.ts";
import { operate } from "../src/sim/river.ts";
import { step, command } from "../src/sim/game.ts";
import { bag, stats } from "../src/core/math.ts";
import { give } from "../src/sim/inventory.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { wildAction } from "../src/sim/wild.ts";
import { startBattle } from "../src/sim/combat.ts";
function act(s, x) {
  return step(s, [
    command(s, {
      type: "Interact",
      targetId: "j." + s.book.river.serial + ":" + x,
    }),
  ]).errors;
}
test("藥鋪實物、滿包回滾、不能重領，保存個人偏好", async () => {
  const s = rc3(fresh()),
    d = kit(s);
  assert(!d.auto && !d.rare);
  assert.deepEqual(act(s, "shop:0"), []);
  assert.equal(qty(s, "item.rx0"), 6);
  const id = s.book.river.serial;
  assert.deepEqual(act(s, "dose:auto"), []);
  assert.throws(() => operate(s, id + ":dose:auto"));
  const q = await unpack(await pack(s));
  assert(kit(q).auto);
  while (give(q, "item.sword", 1)) {}
  const before = bag(q).silver;
  assert(act(q, "shop:5").length);
  assert.equal(bag(q).silver, before);
});
test("二十種補品、持續恢復與冷卻", async () => {
  for (const a of remedy) {
    const s = rc3(fresh()),
      d = kit(s);
    s.player.hp = 20;
    s.player.mp = 5;
    if (a.n >= 16) d.fx = [1, 1, 1];
    s.book.river.injury = 2000;
    give(s, a.id, 2);
    eat(s, a.n);
    assert.throws(() => eat(s, a.n));
    for (let i = 0; i < a.seconds * 20; i++) upkeep(s);
    assert.equal(s.player.hp, 20 + Math.ceil((stats(s).hp * a.h) / 100));
    assert.equal(s.player.mp, 5 + Math.ceil((stats(s).mp * a.m) / 100));
    if (a.n >= 16 && a.n < 19) assert.equal(d.fx[a.n - 16], 0);
    assert.equal(qty(s, a.id), 1);
    await unpack(await pack(s));
  }
});
test("自動只用非珍，保留量，切磋禁用，戰鬥三次", () => {
  const s = rc3(fresh()),
    d = kit(s);
  give(s, "item.rx0", 5);
  give(s, "item.rx3", 3);
  s.player.hp = 40;
  at(s, "npc.master");
  startBattle(s, "npc.master", "spar", false);
  assert.throws(() => eat(s, 0));
  const t = rc3(fresh()),
    k = kit(t);
  at(t, "loc.valley");
  wildAction(t, "hunt", "wild.n7");
  Object.assign(k, { auto: true, policy: 2, reserve: 1 });
  give(t, "item.rx0", 4);
  give(t, "item.rx3", 3);
  for (let i = 0; i < 5; i++) {
    k.ticks = i * 240;
    t.player.hp = 10;
    upkeep(t);
    assert.throws(() => eat(t, 0));
  }
  assert.equal(k.used, 3);
  assert.equal(qty(t, "item.rx3"), 3);
});
import { fight } from "../src/sim/combat.ts";
test("同種子三速戰中存讀，世界只走真實前景步數", async () => {
  const runs = [];
  for (const speed of [1, 2, 4]) {
    let s = rc3(fresh());
    at(s, "loc.valley");
    Object.assign(kit(s), { speed, auto: true, hp: 65 });
    give(s, "item.rx0", 15);
    s.book.river.kills["wild.n7"] = 1;
    wildAction(s, "hunt", "wild.n31");
    const events = [];
    let n = 0;
    while (s.activeCombat) {
      const result = step(s);
      events.push(
        ...result.events.map((e) => [
          e.type,
          e.moveId,
          e.result,
          e.appliedDamage,
          e.outcome,
          e.tick,
        ]),
      );
      n++;
      if (n === 8) s = await unpack(await pack(s));
    }
    assert.equal(s.activeTick, n);
    assert.equal(n, Math.ceil(kit(s).ticks / speed));
    runs.push([
      events,
      s.player.hp,
      s.player.mp,
      kit(s).spent,
      s.player.arts,
      s.book.river.kills,
      bag(s).silver,
      bag(s).items.map((x) => [x.templateId, x.quantity]),
    ]);
  }
  assert.deepEqual(runs[0], runs[1]);
  assert.deepEqual(runs[1], runs[2]);
});
import { experience } from "../src/sim/tempo.ts";
test("心得依有效行為，撤退、懸殊差距與短期重挑皆受限", () => {
  const s = rc3(begin(0)),
    d = kit(s),
    p = s.player;
  at(s, "loc.valley");
  wildAction(s, "hunt", "wild.n7");
  const a = p.arts[p.loadout.external];
  d.practice = [6, 17, 3, 3, 180, 2];
  a.level = 42;
  experience(s, "sparWin");
  assert.equal(a.xp, 0);
  a.level = 7;
  experience(s, "retreat");
  assert.equal(a.xp, 0);
  experience(s, "sparWin");
  assert.ok(a.xp > 0 && d.learned);
  experience(s, "sparWin");
  const x = a.xp;
  experience(s, "sparWin");
  assert.equal(a.xp, x);
});
import { duties } from "../src/sim/duties.ts";
test("舊帖承接保留已核的進度，重讀不重發", async () => {
  let s = begin(0);
  duties(s, "take", "8");
  s.book.river.halls[0].path.work.progress = 1;
  s = rc3(await unpack(await pack(s)));
  assert(kit(s).mission.done);
  const id = kit(s).mission.id;
  assert.equal(kit(rc3(await unpack(await pack(s)))).mission.id, id);
  at(s, s.book.teacher);
  duties(s, "deliver", "");
  assert.throws(() => duties(s, "deliver", ""));
});
test("非整倍率與追擊、前役餘額可逐段存讀，戰報按場隔離", async () => {
  for (const speed of [1, 2, 4]) {
    let s = rc3(begin(0));
    for (const id of ["wild.n7", "wild.n16"]) {
      s.player.arts[s.player.loadout.external].level = 20;
      at(s, "loc.valley");
      s.player.hp = stats(s).hp;
      kit(s).speed = speed;
      wildAction(s, "hunt", id);
      const b = s.activeCombat.battleId;
      let n = 0;
      while (s.activeCombat) {
        if (n === 0) s.actors[id].xMm += 4100;
        const r = step(s);
        if (n++ % 11 === 0 || !s.activeCombat) s = await unpack(await pack(s));
        for (const e of r.events)
          assert(
            s.journal.some(
              (x) => x.eventRef === e.eventId && x.params.battle === b,
            ),
          );
      }
    }
  }
});

import { find } from "../src/sim/finds.ts";
test("正式互動指令可退帖、煉藥，滿囊補品暫存再領", async () => {
  const s = rc3(begin(0));
  assert.deepEqual(act(s, "take:3"), []);
  assert.deepEqual(act(s, "canceljob"), []);
  assert(!kit(s).mission);
  at(s, "loc.valley");
  give(s, "item.m7", 1);
  give(s, "item.m0", 1);
  assert.deepEqual(act(s, "brewrx:0"), []);
  assert.equal(qty(s, "item.rx0"), 12);
  assert(act(s, "brewrx:0").length);
  assert.equal(qty(s, "item.rx0"), 12);
  while (give(s, "item.sword", 1)) {}
  find(s, 35);
  const t = await unpack(await pack(s));
  assert.equal(t.book.river.change.pending[35], 1);
  assert(act(t, "claim:35").length);
  bag(t).items.pop();
  assert.deepEqual(act(t, "claim:35"), []);
  assert(act(t, "claim:35").length);
  assert.equal(qty(t, "item.rx3"), 1);
});
