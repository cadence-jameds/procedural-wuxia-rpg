import { chromium } from "playwright-core";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
const duration = Number(process.argv[2] || 12);
const sizes =
  duration >= 1800
    ? [[1280, 800]]
    : [
        [3440, 1440],
        [360, 800],
        [820, 1180],
      ];
try {
  for (const [width, height] of sizes) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    const p = await ctx.newPage(),
      errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    await p.addInitScript(() => {
      const native = requestAnimationFrame.bind(window);
      window.framesSeen = [];
      window.requestAnimationFrame = (cb) =>
        native((t) => {
          if (cb.name !== undefined && t !== window.framesSeen.at(-1))
            window.framesSeen.push(t);
          cb(t);
        });
    });
    await p.goto("http://localhost:4173/");
    const click = async (id) =>
      p
        .locator('[data-act="' + id + '"]:visible')
        .first()
        .click();
    await click("new");
    await p.fill("#seed", "perf-qingxi");
    await click("create");
    await p.locator("#hero").waitFor();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Performance.enable");
    const start = performance.now();
    console.log(
      "Chromium",
      browser.version(),
      width,
      height,
      await p.evaluate(() => ({
        loadMs: performance.getEntriesByType("navigation")[0].loadEventEnd,
        ...document.querySelectorAll("canvas")[1].dataset,
      })),
    );
    let trips = 0;
    while (performance.now() - start < duration * 1000) {
      if (!(await p.locator('[data-act="halt"]').isVisible())) {
        await click("map");
        await click(
          "travel:loc." + ["school", "qingxi", "bamboo", "qingxi"][trips++ % 4],
        );
      }
      await p.evaluate(() => (window.framesSeen = []));
      await p.waitForTimeout(Math.min(30000, duration * 1000));
      const { metrics } = await cdp.send("Performance.getMetrics");
      const frames = await p.evaluate(() => window.framesSeen.splice(0));
      const times = frames
        .slice(1)
        .map((v, i) => v - frames[i])
        .filter((n) => n > 0)
        .sort((a, b) => a - b);
      const p50 = times[Math.floor(times.length * 0.5)],
        p99 = times[Math.floor(times.length * 0.99)];
      console.log(
        JSON.stringify({
          seconds: Math.round((performance.now() - start) / 1000),
          frames: times.length,
          p50ms: +p50.toFixed(1),
          p99ms: +p99.toFixed(1),
          medianFps: +(1000 / p50).toFixed(1),
          low1Fps: +(1000 / p99).toFixed(1),
          heap: metrics.find((m) => m.name === "JSHeapUsedSize").value,
          trip: trips,
          location: await p.locator("#where").textContent(),
        }),
      );
      assert.deepEqual(errors, []);
      assert.ok(!(await p.locator("#reload").isVisible()));
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
