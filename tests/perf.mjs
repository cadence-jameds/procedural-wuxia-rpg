import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
// Restrict memory sampling to the disposable browser and its CDP-reported children.
const monitor = await browser.newBrowserCDPSession();
async function memory() {
  const { processInfo } = await monitor.send("SystemInfo.getProcessInfo");
  let pss = 0,
    renderers = 0,
    measured = 0;
  for (const { id, type } of processInfo) {
    try {
      const kb = Number(
        readFileSync("/proc/" + id + "/smaps_rollup", "utf8").match(
          /^Pss:\s+(\d+) kB/m,
        )[1],
      );
      pss += kb;
      if (type === "renderer") renderers += kb;
      measured++;
    } catch {
      /* /proc is optional, process may have exited */
    }
  }
  return {
    browserPssKiB: measured ? pss : null,
    rendererPssKiB: measured ? renderers : null,
    processesMeasured: measured,
    processesReported: processInfo.length,
  };
}
console.log(
  "Graphics",
  (await monitor.send("SystemInfo.getInfo")).gpu.devices.map(
    (x) => x.deviceString,
  ),
);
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
      // Count player draw submissions separately from scheduler callbacks.
      let frameTime = 0;
      const draw = WebGL2RenderingContext.prototype.drawArrays;
      window.rendered = [];
      WebGL2RenderingContext.prototype.drawArrays = function (...args) {
        if (window.rendered.at(-1) !== frameTime)
          window.rendered.push(frameTime);
        return draw.apply(this, args);
      };
      window.framesSeen = [];
      window.requestAnimationFrame = (cb) =>
        native((t) => {
          if (cb.name !== undefined && t !== window.framesSeen.at(-1))
            window.framesSeen.push(t);
          frameTime = t;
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

    while (performance.now() - start < duration * 1000) {
      await p.evaluate(() => {
        window.framesSeen = [];
        window.rendered = [];
      });
      const end = performance.now() + Math.min(30000, duration * 1000);
      while (performance.now() < end) {
        const key = (await p.locator("#where").innerText()).includes("白沙鎮")
          ? "s"
          : "w";
        await p.keyboard.down(key);
        await p.waitForTimeout(
          Math.min(1800, Math.max(1, end - performance.now())),
        );
        await p.keyboard.up(key);
      }
      const { metrics } = await cdp.send("Performance.getMetrics");
      const [raf, gl] = await p.evaluate(() => [
        window.framesSeen.splice(0),
        window.rendered.splice(0),
      ]);
      const frames = gl.length ? gl : raf;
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
          rafSamples: raf.length,
          webglDraws: gl.length,
          meanFps: +(
            (times.length * 1000) /
            times.reduce((a, b) => a + b, 0)
          ).toFixed(2),
          p50ms: +p50.toFixed(1),
          p99ms: +p99.toFixed(1),
          medianFps: +(1000 / p50).toFixed(1),
          low1Fps: +(1000 / p99).toFixed(1),
          heap: metrics.find((m) => m.name === "JSHeapUsedSize").value,
          ...(await memory()),
          movement: "north/south portals",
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
