import { create, stats } from "../src/core/math.ts";
import { openStories } from "../src/sim/stories.ts";
import { expand } from "../src/sim/chronicle.ts";
import { upgrade } from "../src/sim/study.ts";
import { openGates } from "../src/sim/visits.ts";
import { sites } from "../src/content/gates.ts";
import { command, step } from "../src/sim/game.ts";
import assert from "node:assert/strict";
import { arrive } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { bag } from "../src/core/math.ts";
import { anchor } from "../src/world/world.ts";
import { readFileSync } from "node:fs";
const mode = process.argv[2] ?? "all";
assert.ok(["single", "gear", "all"].includes(mode));
const expected = readFileSync("docs/p5-input/rc2/trials.csv", "utf8").split(
  /\r?\n/,
);
const base = activateRC2(
  openStories(upgrade(openGates(expand(create("雁回", "海棠", 0))))),
);
if (mode === "gear") {
  Object.assign(base.player, anchor("loc.market"), {
    locationId: "loc.market",
  });
  const send = (v) =>
    assert.deepEqual(step(base, [command(base, v)]).errors, []);
  send({
    type: "Buy",
    shopId: "shop.market",
    templateId: "item.coat",
    quantity: 1,
  });
  send({
    type: "Equip",
    slot: "armor",
    instanceId: bag(base).items[0].instanceId,
  });
}
console.log("mode,level,map,wins,runs,meanSeconds,p95,max,finisherBattles");
for (const l of [1, 10, 20, 28])
  for (const t of sites.filter((t) => t.stage === 2)) {
    let wins = 0,
      finals = 0;
    const times = [],
      targetId = t.npcIds[1];
    const final = (e) =>
      e.type === "CastStarted" &&
      e.actorId === targetId &&
      e.moveId === "move." + t.clan.id + ".return";
    for (let i = 0; i < 1000; i++) {
      const s = structuredClone(base),
        p = s.player;
      s.rngStreams.combat = Math.imul(i + 1, 2654435761) >>> 0;
      for (const [id, a] of Object.entries(p.arts))
        if (mode !== "single" || id === "art.palm") a.level = l;
      p.hp = stats(s).hp;
      p.mp = stats(s).mp;
      arrive(s, t);
      let r = step(s, [
        command(s, {
          type: "StartCombat",
          targetId,
          mode: "spar",
          confirmHostile: false,
        }),
      ]);
      assert.deepEqual(r.errors, []);
      let ticks = 1,
        hit = r.events.some(final);
      while (s.activeCombat && ticks < 2001) {
        r = step(s);
        ticks++;
        hit ||= r.events.some(final);
      }
      assert.ok(!s.activeCombat);
      times.push(ticks / 20);
      finals += Number(hit);
      wins += Number(r.events.some((e) => e.outcome === "sparWin"));
    }
    times.sort((a, b) => a - b);
    console.log(
      [
        mode,
        l,
        t.name,
        wins,
        1000,
        (times.reduce((a, b) => a + b) / 1000).toFixed(3),
        times[949],
        times[999],
        finals,
      ].join(","),
    );
    if (mode === "all")
      assert.ok(
        expected.includes(["70-55-135", l, t.name, wins, 1000].join(",")),
      );
  }
