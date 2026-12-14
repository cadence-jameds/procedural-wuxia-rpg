import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [3440, 1440],
    [360, 800],
    [412, 915],
    [768, 1024],
    [1366, 768],
    [430, 932],
    [820, 1180],
    [1920, 1080],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: width < 1000,
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", console.error);
    const shot = async (name) => {
      await p.waitForTimeout(550);
      await p.screenshot({
        path:
          (process.env.PROOF ?? "/tmp/p51/screens/") +
          width +
          "-" +
          name +
          ".jpg",
        quality: 90,
      });
    };
    const a = (id) => p.locator(`[data-act="${id}"]:visible`).first().click();
    for (const port of process.env.BASE ? [4174, 4173] : [4173]) {
      await p.goto("http://localhost:" + port);
      await p.locator("#cover").waitFor();
      console.log(width, port, await p.evaluate(() => performance.now()));
      if (port === 4174) await shot("old");
    }
    await shot("intro");
    await a("paper:0");
    await shot("paper");
    await p
      .locator("article")
      .evaluate((el) => (el.scrollTop = el.scrollHeight));
    await shot("paper-end");
    await a("paper:1");
    await shot("history");
    await a("close");
    await p.reload();
    await p.waitForSelector("#cover .unread");
    assert.equal(await p.locator("#prologue").count(), 0);
    await shot("title");
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector(".front").scrollWidth <=
            document.querySelector(".front").clientWidth,
      ),
    );
    await a("paper:0");
    await a("readpaper");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector("#cover");
    assert.equal(await p.locator(".unread,#prologue").count(), 0);
    await a("new");
    await p.waitForSelector("#name");
    await p.close();
  }
} finally {
  await b.close();
}
