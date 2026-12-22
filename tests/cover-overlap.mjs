import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 360, height: 694 },
  });
  page.setDefaultTimeout(10000);
  await page.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  const tap = (act) =>
    page
      .locator('#cover [data-act="' + act + '"]')
      .first()
      .tap();
  await tap("new");
  await page.locator("#name").fill("青禾");
  await page.locator('[data-act="create"]').tap();
  await page.locator("#where").filter({ hasText: "青溪村" }).waitFor();
  await page.waitForTimeout(1200);
  await page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith("qingxi.paper.") && k.endsWith(".intro"))
      .forEach((k) => localStorage.removeItem(k)),
  );
  await page.reload();
  await page.locator("#prologue").waitFor();
  await page.locator('[data-act="continue"]').first().waitFor();
  for (const [width, height] of [
    [360, 694],
    [320, 568],
    [360, 640],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    const blocked = await page.locator("#cover button").evaluateAll((buttons) =>
      buttons
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return !b.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          );
        })
        .map((b) => b.textContent),
    );
    console.log(width, height, blocked);
    if (process.env.PROOF)
      await page.screenshot({
        path: process.env.PROOF + width + "-" + height + ".png",
      });
    assert.deepEqual(blocked, []);
  }
  await page.setViewportSize({ width: 360, height: 694 });
  await tap("settings");
  await page.locator("#quality").waitFor();
} finally {
  await browser.close();
}
