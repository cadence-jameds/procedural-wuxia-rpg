// End to end, isolate each run in a new browser context on the released bundle.
import { chromium } from "playwright-core";
import { traveler } from "./story-fixtures.mjs";
import { sample } from "../tools/rc4-arena.mjs";
import { anchor } from "../src/world/world.ts";
import { pack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-accelerated-2d-canvas",
    "--enable-precise-memory-info",
  ],
});
try {
  for (let run = 1; run <= 3; run++)
    for (const [i, k] of [
      "qingxi",
      "market",
      "bamboo",
      "ridge",
      "summit",
      "tide",
      "reed",
      "plum",
      "phone",
    ].entries()) {
      if (run > 1 && !["qingxi", "reed", "plum"].includes(k)) continue;
      if (process.argv.length > 2 && !process.argv.slice(2).includes(k))
        continue;
      const p = await b.newPage({
        viewport:
          i === 8 ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        hasTouch: true,
      });
      p.on("dialog", (d) => d.accept());
      await p.addInitScript(() => {
        const d = WebGL2RenderingContext.prototype,
          draw = d.drawArrays;
        window.times = [];
        const raf = requestAnimationFrame.bind(window);
        window.cycles = [];
        // Attribute draw calls to the callback that actually submitted a scene.
        window.requestAnimationFrame = (cb) =>
          raf((t) => {
            const n = window.times.length;
            cb(t);
            if (window.times.length > n) window.cycles.push(performance.now());
          });
        d.drawArrays = function (...args) {
          if (this.canvas.dataset.backend === "webgl2")
            window.times.push(performance.now());
          return draw.apply(this, args);
        };
      });
      await p.goto(process.env.QINGXI_URL);
      await p.locator("[data-act=new]").waitFor();
      const trial = i >= 5 && i <= 7;
      const s = trial
        ? i === 7
          ? sample(10, 3002, "C階", 40)
          : sample(i + 3, i === 5 ? 3 : 7, "B", 0, i - 5)
        : traveler();
      if (trial) s.book.river.road.speed = 1;
      else if (i !== 8)
        Object.assign(s.player, anchor("loc." + k), { locationId: "loc." + k });
      s.lastSettledWallMs = Date.now();
      await p.setInputFiles("#file", {
        name: "bench.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.getByText(/離開/).first().waitFor();
      const enter = await p.evaluate(() => performance.now());
      await p.locator("[data-act=close]:visible").first().click();
      await p.waitForFunction((start) => cycles.some((v) => v >= start), enter);
      const open = await p.evaluate(
        (start) => cycles.find((v) => v >= start) - start,
        enter,
      );
      await p.waitForTimeout(900);
      const result = await p.evaluate(async () => {
        const start = performance.now(),
          heap = () => Math.round(performance.memory.usedJSHeapSize / 1024),
          before = heap();
        window.times = [];
        window.cycles = [];
        await new Promise((r) => setTimeout(r, 30050));
        const ms = performance.now() - start,
          a = cycles;
        const gaps = a
          .slice(1)
          .map((v, i) => v - a[i])
          .sort((a, b) => a - b);
        const slow = gaps.slice(-Math.ceil(gaps.length * 0.01));
        return {
          ms,
          frames: a.length,
          fps: (1000 * a.length) / ms,
          submits: times.length,
          submitFps: (1000 * times.length) / ms,
          mean: ms / a.length,
          long: gaps.filter((v) => v > 50).length,
          p99: gaps[Math.floor(0.99 * gaps.length)],
          p95: gaps[Math.floor(0.95 * gaps.length)],
          low: (1000 * slow.length) / slow.reduce((x, y) => x + y, 0),
          before,
          after: heap(),
        };
      });
      assert(result.frames > 50);
      console.log(
        JSON.stringify({
          k,
          run,
          open,
          viewport: p.viewportSize(),
          quality: "standard",
          localActors:
            1 +
            Object.values(s.actors).filter(
              (a) => a.alive && a.locationId === s.player.locationId,
            ).length,
          ...result,
        }),
      );
      await p.close();
    }
} finally {
  await b.close();
}
