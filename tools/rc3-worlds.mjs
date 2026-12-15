import { rc3 } from "../src/sim/tonic.ts";
import { fresh, at } from "./rc2-model.mjs";
import { inspect, order } from "../src/sim/chronicle.ts";
import { command, step } from "../src/sim/game.ts";
import { seasons, faculty } from "../src/sim/school.ts";
import { settle } from "../src/sim/time.ts";
import { request, identity } from "../src/sim/honor.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { stats, bag } from "../src/core/math.ts";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const rows = [
  "世界,日,存活,兩店總量,人物銀兩,同門賭資,首席人數,門人總貢獻,門人總級,升職數,死亡記錄,事件,存檔B,耗時ms",
];
for (let k = 0; k < 30; k++) {
  const s = rc3(fresh(10, "百川" + k)),
    j = s.book.river,
    group = Object.values(j.change.peers),
    start = group.map((v) => v.rank),
    begin = performance.now(),
    champs = new Set();
  for (let slot = 0; slot <= 365 * 4; slot++) {
    if (slot) {
      s.activeTick = slot * 6000;
      seasons(s);
      settle(s, 300000);
      for (const f of j.halls) if (f.champ) champs.add(f.champ);
    }
    if (slot === 200) {
      // One controlled encounter per world, including a succession and a merchant.
      const id = [
        "npc.villager",
        "npc.master",
        faculty(Math.floor(k / 3) % 3)[5],
      ][k % 3];
      at(s, id);
      const previous = identity(s, id);
      s.actors[id].hp = 2;
      s.player.baseModifiers.accuracy = 200;
      s.player.baseModifiers.hp = 9000;
      s.player.hp = stats(s).hp;
      request(s, "death", id, "");
      while (s.activeCombat) step(s);
      assert.notEqual(identity(s, id), previous);
      s.player.baseModifiers.accuracy = 0;
      s.player.baseModifiers.hp = 0;
      s.player.hp = stats(s).hp;
      at(s, "loc.qingxi");
    }
    if (![0, 120, 400, 1460].includes(slot)) continue;
    const actors = Object.values(s.actors),
      stock = Object.values(s.shops).map((x) =>
        x.stock.reduce((n, y) => n + y.qty, 0),
      );
    assert.ok(stock.every((n) => n > 0) && actors.every((x) => x.alive));
    const people = Object.entries(j.change.peers);
    for (const [i, f] of j.halls.entries())
      assert.ok(
        s.actors[f.leader]?.alive &&
          faculty(i).every((id) => s.actors[id]?.alive),
      );
    // Exercise service access from each checkpoint without spending the main world's silver.
    for (const shop of Object.values(s.shops)) {
      const t = structuredClone(s);
      at(t, shop.id === "shop.market" ? "npc.reed" : "npc.villager");
      const buying =
        shop.stock.find((x) => x.qty > 0 && x.templateId === "item.herb") ??
        shop.stock.find((x) => x.qty > 0);
      const trade = step(t, [
        command(t, {
          type: "Buy",
          shopId: shop.id,
          templateId: buying.templateId,
          quantity: 1,
        }),
      ]);
      assert.deepEqual(trade.errors, []);
      assert.equal(
        t.shops[shop.id].stock.find((x) => x.templateId === buying.templateId)
          .qty,
        buying.qty - 1,
      );
    }
    for (const i of [0, 1, 2]) {
      const t = structuredClone(s),
        teacher = faculty(i)[0];
      at(t, teacher);
      inspect(t, "join." + teacher);
      inspect(t, "accept");
      at(t, order(t).dest.id);
      inspect(t, "seek");
      inspect(t, "report");
      assert.equal(t.book.stage, 1);
    }
    const save = await pack(s);
    await unpack(save);
    rows.push(
      [
        k,
        slot / 4,
        actors.length,
        stock.reduce((a, b) => a + b),
        actors.concat(s.player).reduce((n, x) => n + bag(s, x).silver, 0),
        people.reduce((n, [, q]) => n + q.silver, 0),
        champs.size,
        people.reduce((n, [, q]) => n + q.credit, 0),
        people.reduce(
          (n, [id]) =>
            n +
            Object.values(s.actors[id].arts).reduce((a, b) => a + b.level, 0),
          0,
        ),
        group.filter((q, i) => q.rank > start[i]).length,
        j.fallen.length,
        s.eventJournal.length,
        Buffer.byteLength(JSON.stringify(save)),
        Math.round(performance.now() - begin),
      ].join(","),
    );
  }
  console.log(rows.at(-1));
}
writeFileSync("docs/p51/RC3_WORLDS.csv", rows.join("\n") + "\n");
