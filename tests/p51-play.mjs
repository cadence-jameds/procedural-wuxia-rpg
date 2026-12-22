import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [3440, 1440],
    [360, 800],
    [430, 932],
    [820, 1180],
    [1920, 1080],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width < 500,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    const shot = async (name) => {
      await p.waitForTimeout(200);
      assert.ok(
        await p.evaluate(() => {
          const n = document.querySelector("article");
          return n.scrollWidth <= n.clientWidth + 1;
        }),
        name,
      );
      await p.screenshot({
        path:
          (process.env.PROOF ?? "/tmp/p51/screens/") +
          width +
          "-" +
          name +
          ".jpg",
        quality: 89,
      });
    };
    const a = async (id) => {
      const el = p.locator(`[data-act="${id}"]:visible`).first();
      if (width < 500) await el.tap();
      else await el.click();
      await p.waitForTimeout(200);
    };
    await p.goto("http://localhost:4173");
    try {
      await a("skip");
      await p.fill("#seed", "客棧");
      await a("create");
      await p.locator("#hero").waitFor();
      await a("bag");
      await a("river:home");
      await shot("river");
      await a("river:books");
      await a("do:buybook:art.j00");
      await a("do:read:art.j00");
      await p
        .locator("#panel")
        .getByText("習得浮舟掌", { exact: true })
        .waitFor();
      await shot("books");
      await a("close");
      await a("close");
      await a("close");
      await a("arts");
      await a("river:slot:external");
      await a("do:set:external:art.j00");
      await a("river:moves:art.j00");
      await a("do:weight:move.j000:3");
      await p.waitForSelector('[data-act="do:weight:move.j000:3"].primary');
      await shot("preferences");
      if (width === 390 || width === 1440) {
        await a("close");
        await a("close");
        await a("river:sets");
        await a("do:preset:0");
        await p.fill("#set0", "潮聲");
        await a("rename:0");
        await p.waitForSelector("#set0[value='潮聲']");
        await shot("presets");
        await a("close");
        await a("close");
        await a("bag");
        await a("river:home");
        for (const id of [
          "hall:0",
          "market",
          "store",
          "life",
          "relations",
          "field",
        ]) {
          await a("river:" + id);
          await shot(id.replace(":", ""));
          await a("close");
        }
        await a("close");
        await a("close");
        await a("settings");
        await a("paper:0");
        await shot("inpaper");
        await a("readpaper");
        await a("close");
        await p.context().setOffline(true);
        await p.reload();
        await a("continue");
        await p.getByText(/離開/).first().waitFor();
        await a("close");
        await a("arts");
        await a("river:sets");
        await p.waitForSelector("#set0[value='潮聲']");
      }
      assert.deepEqual(errors, []);
      console.log("PASS", width);
      await p.close();
    } catch (e) {
      console.log(
        width,
        errors,
        (await p.locator("body").innerText()).slice(0, 340),
      );
      await shot("failed");
      throw e;
    }
  }
} finally {
  await b.close();
}
