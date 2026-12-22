// At 12 checkpoints on each timeline, fork a full-bag response to a posting.
// Scenario setup is controlled. Journey and final delivery use actual game commands.
import { begin, at } from "./rc2-model.mjs";
import { rc3, kit } from "../src/sim/tonic.ts";
import { stats, bag } from "../src/core/math.ts";
import { step, command } from "../src/sim/game.ts";
import { current, nearGoal, objective } from "../src/sim/errand.ts";
import { seasons } from "../src/sim/school.ts";
import { identity, request } from "../src/sim/honor.ts";
import { job } from "../src/sim/duties.ts";
import { catchUp, settle } from "../src/sim/time.ts";
import { give } from "../src/sim/inventory.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const rows = ["種子,日,派,帖,差事,步數,跨區,交戰,失效路徑,所得貢獻,儲存B"];
for (let k = 0; k < 30; k++) {
  const i = k % 3,
    base = rc3(begin(i, 10, "百川" + k));
  for (let t = 1; t <= 1460; t++) {
    base.activeTick = 6000 * t;
    seasons(base);
    settle(base, 300000);
    if (t % 120 !== 0) continue;
    const n = t / 120 - 1;
    let s = structuredClone(base);
    const p = s.player,
      f = s.book.river.halls[i];
    for (const a of Object.values(p.arts)) a.level = 100;
    p.baseModifiers.hp = 3000;
    p.hp = stats(s).hp;
    p.mp = stats(s).mp;
    give(s, "item.rx0", 4);
    while (give(s, "item.sword", 1)) {}
    const work = () => s.book.river.halls[i].path.work;
    let battle = 0,
      ticks = 0,
      cross = 0;
    const run = (input) => {
      const old = s.player.locationId;
      const r = step(s, input ? [command(s, input)] : []);
      if (old !== s.player.locationId) cross++;
      assert.deepEqual(
        r.errors,
        [],
        [k, n, JSON.stringify(input), r.errors].join(" "),
      );
      if (++ticks > 12000) throw Error(k + " " + n + " " + current(s)?.note);
    };
    const act = (x) =>
      run({ type: "Interact", targetId: "j." + s.book.river.serial + ":" + x });
    if (n === 6) s.activeTick = Math.max(s.activeTick, f.season * 24000);
    act("take:" + n);
    const branch = structuredClone(s);
    // Killing the officer is a real violation. Verify replacement and clean expulsion.
    const who = work().who,
      before = identity(s, who);
    at(s, who);
    s.actors[who].hp = 2;
    request(s, "death", who, "");
    while (s.activeCombat) run();
    assert.notEqual(identity(s, who), before);
    assert(!current(s) && !work() && s.actors[who].alive);
    s = branch;
    act("canceljob");
    act("take:" + n);
    const earned = s.book.river.halls[i].total;
    for (let round = 0; round < 10 && !current(s).done; round++) {
      if (!nearGoal(s)) {
        act("event:guide");
        const saved = await pack(s);
        s = catchUp(await unpack(saved), s.lastSettledWallMs + 28800000);
        while (s.movement[s.player.id]) run();
      }
      if (!nearGoal(s)) continue;
      for (let j = 0; j < 25; j++) run();
      if (!nearGoal(s)) continue;
      const m = current(s);
      const opt =
        n === 2 && m.step === 1
          ? k % 2
            ? 2
            : 1
          : !m.step && [4, 8, 9].includes(n)
            ? k % 2
            : 0;
      act("event:" + opt);
      if (s.activeCombat) {
        battle++;
        s = await unpack(await pack(s));
        while (s.activeCombat) run();
      }
    }
    assert(current(s).done, [k, n, current(s).note].join());
    if (!nearGoal(s)) {
      act("event:guide");
      while (s.movement[s.player.id]) run();
    }
    assert(nearGoal(s));
    act("deliver");
    const f2 = s.book.river.halls[i],
      value = f2.total;
    const repeat = step(s, [
      command(s, {
        type: "Interact",
        targetId: "j." + s.book.river.serial + ":deliver",
      }),
    ]);
    assert(
      repeat.errors.length &&
        s.book.river.halls[i].total === value &&
        value > earned,
    );
    assert(bag(s).items.length <= 30 && cross > 0);
    const snapshot = await pack(s);
    await unpack(snapshot);
    rows.push(
      [
        k,
        t / 4,
        i,
        n,
        job(s, i, n).title,
        ticks,
        cross,
        battle,
        "逐門補位",
        value - earned,
        Buffer.byteLength(JSON.stringify(snapshot)),
      ].join(","),
    );
  }
  console.log(k, rows.at(-1));
}
writeFileSync("docs/p51/RC4_MISSIONS.csv", rows.join("\n") + "\n");
