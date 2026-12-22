// Compare two locally running player packages in alternating fresh contexts.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const values = { RC1: [], RC2: [] };
try {
  for (let i = 0; i < 6; i++) {
    for (const edition of i % 2 ? ["RC2", "RC1"] : ["RC1", "RC2"]) {
      const p = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      const port =
        edition === "RC1" ? 4195 : Number(process.env.QINGXI_PORT ?? 4173);
      await p.goto("http://localhost:" + port + "/");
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
      const elapsed = await p.evaluate(async () => {
        const t = performance.now();
        document.querySelector("#compass").click();
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        return performance.now() - t;
      });
      assert.equal(await p.locator("[data-dest]").count(), 18);
      const c = await p.context().newCDPSession(p);
      await c.send("HeapProfiler.collectGarbage");
      const { usedSize } = await c.send("Runtime.getHeapUsage");
      console.log(edition, i, ms.toFixed(1), elapsed.toFixed(1), usedSize);
      values[edition].push([ms, elapsed, usedSize]);
      await p.close();
    }
  }
  for (const [v, rows] of Object.entries(values))
    console.log(
      v,
      "median loadMs mapTwoFramesMs usedHeapBytes",
      rows[0].map(
        (_, i) =>
          +(
            rows
              .map((a) => a[i])
              .sort((a, b) => a - b)
              .slice(2, 4)
              .reduce((a, b) => a + b) / 2
          ).toFixed(1),
      ),
    );
} finally {
  await browser.close();
}
