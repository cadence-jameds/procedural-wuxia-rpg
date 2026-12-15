import { rc2 } from "../src/sim/progression.ts";
import { rc3 } from "../src/sim/tonic.ts";
const openRiver = (s) => rc3(rc2(s));
import { chromium } from "playwright-core";
import { loc } from "../src/content/data.ts";
import { traveler } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { allPlaces, sites } from "../src/content/gates.ts";
import { anchor } from "../src/world/world.ts";
import { command, step } from "../src/sim/game.ts";
import assert from "node:assert/strict";
async function checkWorld() {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const tap = async (id) =>
      p.locator(`[data-act="${id}"]:visible`).first().tap();
    await p.goto(process.env.QINGXI_URL || "http://127.0.0.1:4380");
    await tap("new");
    await tap("create");
    await p.locator("#where").filter({ hasText: "青溪村" }).waitFor();
    for (const place of [
      "school",
      "bamboo",
      "market",
      "reedhall",
      "reedcourt",
      "reedwild",
      "valley",
      "plumhall",
      "plumcourt",
      "plumwild",
      "cavern",
      "summit",
      "ridge",
      "ferry",
      "tidehall",
      "tidecourt",
      "tidewild",
      "qingxi",
    ]) {
      const id = "loc." + place;
      await tap("map");
      await p.locator(`[data-dest="${id}"] text`).tap();
      await p.locator(`#route [data-act="travel:${id}"]`).tap();
      await p
        .locator("#where")
        .filter({ hasText: loc[id].name })
        .waitFor({ timeout: 60000 });
      await p.locator("#actions [data-act=halt]").waitFor({ state: "hidden" });
      console.log("PASS", loc[id].name);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
if (process.argv.includes("--browser")) await checkWorld();
else {
  const initial = openRiver(activateRC2(traveler()));
  initial.book.gates.seen = sites.map((t) => t.id);
  let count = 0,
    ticks = 0;
  for (const a of allPlaces)
    for (const b of allPlaces)
      if (a.id !== b.id) {
        const s = structuredClone(initial);
        Object.assign(s.player, anchor(a.id), { locationId: a.id });
        assert.deepEqual(
          step(s, [
            command(s, { type: "Interact", targetId: "travel." + b.id }),
          ]).errors,
          [],
        );
        for (let i = 0; i < 1500 && s.movement[s.player.id]; i++) {
          step(s);
          ticks++;
        }
        assert.equal(s.player.locationId, b.id);
        assert.equal(s.movement[s.player.id], undefined);
        count++;
      }
  assert.equal(count, 306);
  console.log("PASS", count, "routes by actual movement", ticks, "ticks");
}
