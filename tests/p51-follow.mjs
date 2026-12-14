import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: true,
    });
    p.setDefaultTimeout(20000);
    p.on("pageerror", console.error);
    await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
    async function tap(id) {
      await p.locator(`[data-act="${id}"]:visible`).first().tap();
      await p.waitForTimeout(220);
    }
    await tap("new");
    await p.fill("#seed", "雲水");
    await tap("create");
    await p.locator("#hero").waitFor();
    await tap("map");
    await tap("travel:loc.school");
    await tap("npc:npc.master");
    await tap("battle:spar");
    const list = p.locator("#log div");
    async function measure() {
      return list.evaluate((el) => ({
        top: el.scrollTop,
        gap: el.scrollHeight - el.scrollTop - el.clientHeight,
        n: el.children.length,
      }));
    }
    const more = async (n) =>
      p.waitForFunction(
        (n) => document.querySelectorAll("#log p").length > n,
        n,
      );
    await p.waitForFunction(
      () => document.querySelector("#log div").scrollTop > 0,
    );
    for (let i = 0; i < 2; i++) {
      const a = await measure();
      assert.ok(a.gap < 2);
      console.log(width, a);
      await more(a.n);
    }
    await p.screenshot({
      path: (process.env.PROOF || "/tmp/p51/screens/") + width + "-live.jpg",
    });
    await list.evaluate((el) => (el.scrollTop = 0));
    await p.waitForTimeout(150);
    await more((await measure()).n);
    assert.equal((await measure()).top, 0);
    await p.locator("#log .latest").tap();
    await p.locator("#log .larger").tap();
    await p.locator("#log .fold").waitFor({ timeout: 60000 });
    assert.ok((await measure()).gap < 2);
    console.log("停捲、最新、放大、終局", width, await measure());
    await p.close();
  }
} finally {
  await b.close();
}
