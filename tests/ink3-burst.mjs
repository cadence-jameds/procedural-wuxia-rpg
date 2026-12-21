// Controlled trial fixtures in the unmodified game.
import { bendAt, groundY } from "../src/world/relief.ts";
import { step } from "../src/sim/game.ts";
import { chromium } from "playwright-core";
import { sample } from "../tools/rc4-arena.mjs";
import { kit } from "../src/sim/tonic.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
import { mkdirSync, renameSync } from "node:fs";
const dir = process.env.PROOF || "/tmp/ink";
for (const d of ["film", "ui"]) mkdirSync(dir + "/" + d, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const list = [
  "qingxi",
  "bamboo",
  "market",
  "ridge",
  "tidewild",
  "tide",
  "reed",
  "plum",
  "atlas",
  "evening",
];
try {
  for (const [index, k] of list.entries()) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(k)) continue;
    if (index < 5 || index > 7) continue;
    const name = String(index + 1).padStart(2, "0") + "-" + k;
    const s = sample(index + 3, [2, 3, 1][index - 5], "C", 80, index - 5);
    kit(s).speed = 1;
    const probe = structuredClone(s),
      hits = [];
    while (probe.activeCombat)
      for (const e of step(probe).events)
        if (
          e.type === "HitResolved" &&
          e.actorId === "actor.player" &&
          e.detail?.includes("迸發")
        )
          hits.push([e.tick, e.moveId]);
    console.log(name, "預檢", hits);
    assert(hits.length > 0);
    const size = { width: 1024, height: 640 },
      ctx = await b.newContext({
        viewport: size,
        recordVideo: { dir: dir + "/film", size },
      });
    const p = await ctx.newPage(),
      errors = [];
    p.setDefaultTimeout(35000);
    p.on("dialog", (d) => d.accept());
    p.on("pageerror", (e) => errors.push(e.message));
    const wait = (n) => p.waitForTimeout(n),
      tap = (id) =>
        p
          .locator('[data-act="' + id + '"]:visible')
          .first()
          .click();
    const snap = async (label) => {
      await wait(300);
      await p.screenshot({
        path: dir + "/ui/" + name + "-" + label + ".jpg",
        quality: 94,
      });
      console.log(name, label, await p.evaluate(() => window.coords));
    };
    try {
      // The three core brushes expand in a coordinate frame centred on the hit.
      // Observe actual drawing separately from the deterministic event replay.
      await p.addInitScript(() => {
        window.coreFrames = new Set();
        const ctx = CanvasRenderingContext2D.prototype;
        const scale = ctx.scale;
        ctx.scale = function (x, y) {
          if (
            x === 1.24 &&
            y === 1.27 &&
            this.canvas === document.querySelectorAll("#scene canvas")[2]
          )
            window.coreFrames.add(Math.floor(performance.now()));
          return scale.call(this, x, y);
        };
      });
      await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
      await p.locator("[data-act=new]").waitFor();
      s.lastSettledWallMs = Date.now();
      const save = await pack(s);
      await unpack(save);
      await p.setInputFiles("#file", {
        name: "controlled.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(save)),
      });
      await p.getByText(/離開/).first().waitFor();
      await tap("close");
      await wait(500);
      await snap("交鋒");
      await wait(1500);
      await snap("出招");
      await p.locator("#log .fold").waitFor({ timeout: 130000 });
      await tap("log");
      await p
        .getByText(/交手結算/)
        .first()
        .waitFor();
      await snap("戰果");
      console.log(
        (await p.locator("#panel").innerText())
          .slice(0, 96)
          .replaceAll("\n", " "),
      );
      {
        const samples = await p.evaluate(() => window.coreFrames.size);
        console.log(k, "實際核心落筆取樣", samples);
        assert(samples > 0);
      }
      if (await p.locator("[data-act=close]:visible").count()) {
        await tap("close");
        await snap("收招後");
      }
      await wait(850);
      assert.deepEqual(errors, []);
    } catch (e) {
      console.error(
        name,
        errors,
        (await p.locator("body").innerText()).slice(-240),
        await p.evaluate(() => window.coords),
      );
      throw e;
    } finally {
      const v = p.video();
      await ctx.close();
      renameSync(await v.path(), dir + "/film/" + name + ".webm");
    }
  }
} finally {
  await b.close();
}
