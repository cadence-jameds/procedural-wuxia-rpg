// Compare two locally running player packages in alternating fresh contexts.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const values = { RC4: [], RC3: [] };
try {
  for (let i = 0; i < 6; i++) {
    for (const edition of i % 2 ? ["RC3", "RC4"] : ["RC4", "RC3"]) {
      const p = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      const port = edition === "RC4" ? +(process.env.PORT || 4305) : 4298;
      await p.goto("http://127.0.0.1:" + port + "/");
      await p.locator("#cover .edition").waitFor();
      assert.ok(
        (await p.locator("#cover .edition").innerText()).includes(edition),
      );
      const ms = await p.evaluate(
        () => performance.getEntriesByType("navigation")[0].loadEventEnd,
      );
      await p.locator("[data-act=new]").click();
      await p.fill("#seed", "墨雨");
      await p.locator("[data-act=create]").click();
      await p.locator("#hero").waitFor();
      const measure = () =>
        p.evaluate(async () => {
          const t = performance.now();
          document.querySelector("#compass").click();
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          return performance.now() - t;
        });
      const elapsed = await measure();
      assert.equal(await p.locator("[data-dest]").count(), 18);
      const c = await p.context().newCDPSession(p);
      await c.send("HeapProfiler.collectGarbage");
      const { usedSize } = await c.send("Runtime.getHeapUsage");
      for (let rep = 0; rep < 5; rep++) {
        let delay = elapsed;
        if (rep) {
          await p.locator("#bar button").click();
          await p.waitForTimeout(180);
          delay = await measure();
        }
        await c.send("HeapProfiler.collectGarbage");
        const heap = await c.send("Runtime.getHeapUsage");
        values[edition].push([i, rep, ms, delay, heap.usedSize, usedSize]);
      }
      await p.close();
    }
  }
  console.log(JSON.stringify(values));
} finally {
  await browser.close();
}
