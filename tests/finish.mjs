// Prepared v2 fixtures isolate time of day. The cave enemy is defeated by the normal game loop.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { create } from "../src/core/math.ts";
import { expand } from "../src/sim/chronicle.ts";
import { anchor } from "../src/world/world.ts";
import { pack } from "../src/persistence/save.ts";
import { step, command } from "../src/sim/game.ts";
const dir = process.env.PROOF ?? "docs/p4/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
try {
  for (const [place, tick, period] of [
    ["loc.ferry", 12700, "dusk"],
    ["loc.cavern", 18100, "night"],
  ]) {
    const s = expand(create("南舟", "caves", Date.now()));
    s.activeTick = tick;
    Object.assign(s.player, anchor(place), { locationId: place });
    if (place === "loc.cavern") {
      s.player.arts["art.palm"].level = 99;
      s.player.arts["art.breath"] = { level: 85, xp: 0 };
      const result = step(s, [
        command(s, {
          type: "StartCombat",
          targetId: "npc.cavern",
          mode: "fight",
          confirmHostile: false,
        }),
      ]);
      assert.deepEqual(result.errors, []);
      while (s.activeCombat) step(s);
      assert.ok(!s.actors["npc.cavern"].alive);
    }
    const p = await browser.newPage({
      viewport: { width: 1080, height: 720 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    p.setDefaultTimeout(8500);
    await p.addInitScript(() => {
      const start = OscillatorNode.prototype.start;
      window.notes = 0;
      OscillatorNode.prototype.start = function (...args) {
        window.notes++;
        return start.apply(this, args);
      };
    });
    const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
    const tap = async (id) => {
      await act(id).tap();
      await p.waitForTimeout(300);
    };
    const snap = (file) =>
      p.screenshot({ path: dir + file + ".jpg", quality: 86 });
    try {
      await p.goto("http://localhost:4173/");
      await act("new").waitFor();
      await p.locator("#file").setInputFiles({
        name: "evening.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.locator("#panel").getByText(/離開/).waitFor();
      await tap("close");
      await p.waitForTimeout(1400);
      assert.equal(await p.locator("body").getAttribute("data-hour"), period);
      await snap(period);
      assert.equal(await p.evaluate(() => window.notes), 0);
      if (place === "loc.ferry") {
        await tap("settings");
        await p.locator("[data-setting=quiet]").uncheck();
        await tap("close");
        await tap("map");
        assert.ok((await p.evaluate(() => window.notes)) >= 2);
        await p.locator('[data-dest="loc.market"] text').tap();
        await p.locator("#where").filter({ hasText: "白沙鎮" }).waitFor();
        await act("npc:npc.reed").waitFor();
        assert.equal(await act("halt").isVisible(), false);
        console.log(
          "PASS dusk, initial mute, user enabled Web Audio oscillator starts",
          await p.evaluate(() => window.notes),
          "touching map label and crossing a portal",
        );
      } else {
        await tap("explore");
        for (let i = 1; i <= 6; i++) await tap("north:room." + i);
        assert.match(await p.locator("#panel").innerText(), /拓印 2 \/ 2/);
        await snap("bridge");
        await tap("north:relic");
        await act("north:relic").waitFor({ state: "detached" });
        await tap("close");
        await tap("explore");
        assert.equal(await act("north:relic").count(), 0);
        console.log(
          "PASS night, six exits, two rubbings, one chest, no second claim",
        );
      }
      assert.deepEqual(errors, []);
    } catch (e) {
      console.log(errors, await p.locator("body").innerText());
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await browser.close();
}
