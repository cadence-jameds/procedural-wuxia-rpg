// Live, unmodified production client. Instrument only the position of the player's compass arrow.
import { bendAt, groundY } from "../src/world/relief.ts";
import { chromium } from "playwright-core";
import { traveler, arrive } from "./story-fixtures.mjs";
import { sites } from "../src/content/gates.ts";
import { anchor } from "../src/world/world.ts";
import { atlas } from "../src/world/regions.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
import { mkdirSync, renameSync } from "node:fs";
const dir = process.env.PROOF || "/tmp/ink";
for (const d of ["film", "ui"]) mkdirSync(dir + "/" + d, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const list = ["ridge", "summit", "plumwild", "tidewild"];
try {
  for (const k of list) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(k)) continue;
    const id = "loc." + k,
      name = "walk-" + k,
      s = traveler();
    const t = sites.find((t) => t.id === id);
    if (t) arrive(s, t, anchor(id));
    else Object.assign(s.player, anchor(id), { locationId: id });
    s.player.zMm += 5000;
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
      await p.addInitScript((radius) => {
        const proto = CanvasRenderingContext2D.prototype,
          orig = proto.translate;
        proto.translate = function (x, y) {
          if (this.canvas.closest("#compass"))
            window.coords = [
              ((x - 120) * radius) / 103,
              ((y - 120) * radius) / 103,
            ];
          return orig.call(this, x, y);
        };
      }, atlas[id].radius);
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
      async function walk(z, label) {
        const up = (await p.evaluate(() => window.coords[1])) > z,
          key = up ? "ArrowUp" : "ArrowDown";
        await p.keyboard.down(key);
        try {
          await p.waitForFunction(
            ([z, up]) => (up ? window.coords[1] <= z : window.coords[1] >= z),
            [z, up],
          );
        } finally {
          await p.keyboard.up(key);
        }
        await snap(label);
      }
      await wait(500);
      await snap("遠望");
      if (k === "tidewild") {
        for (const right of [true, false]) {
          const key = right ? "ArrowRight" : "ArrowLeft";
          await p.keyboard.down(key);
          try {
            await p.waitForFunction(
              (right) =>
                right ? window.coords[0] >= 3.1 : window.coords[0] <= 0.1,
              right,
              { timeout: 7000 },
            );
          } finally {
            await p.keyboard.up(key);
          }
          await snap(right ? "近松" : "離松");
        }
      }
      await walk(-2.1, "入山");
      for (const z of [
        -4, -6, -8, -10, -12, -14, -17, -14, -12, -10, -8, -6, -4,
      ]) {
        const x = bendAt(k, z);
        const [px, pz] = await p.evaluate(() => window.coords);
        await p.mouse.click(
          512 + (x - px) * 40,
          640 * 0.41 + 40 * (groundY(k, x, z) - groundY(k, px, pz)),
        );
        await wait(650);
        await p
          .locator("#actions [data-act=halt]")
          .waitFor({ state: "hidden" });
        await wait(450);
        const [u, v] = await p.evaluate(() => window.coords);
        console.log("循階", x, z, u, v);
        assert(Math.hypot(x - u, z - v) < 0.45);
        if (z === -17 || z === -8) await snap(z === -17 ? "登頂" : "平台");
      }
      await walk(5, "下山");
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
