import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    window.notes = 0;
    OscillatorNode.prototype.start = function (...args) {
      window.audio = this.context;
      window.notes++;
      return start.apply(this, args);
    };
  });
  const settings = () =>
    page.locator('[data-act="settings"]:visible').first().tap();
  await page.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  await page.locator("#cover .edition").waitFor();
  assert.equal(await page.evaluate(() => window.notes), 0);
  await settings();
  const quiet = page.locator("[data-setting=quiet]");
  assert.equal(await quiet.isChecked(), false);
  await page.waitForFunction(
    () => window.audio?.state === "running" && window.notes > 1,
  );
  await page.locator(".soundmix summary").tap();
  const sliders = page.locator("[data-mix]");
  assert.equal(await sliders.count(), 5);
  for (let n = 0; n < 5; n++) await sliders.nth(n).press("ArrowLeft");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  if (process.env.PROOF)
    await page.screenshot({ path: process.env.PROOF + "mix.jpg" });
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForFunction(() => window.audio.state === "suspended");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForFunction(() => window.audio.state === "running");
  await quiet.check();
  await page.waitForFunction(() => window.audio.state === "suspended");
  await page.reload();
  await settings();
  assert.ok(await quiet.isChecked());
  assert.equal(await page.evaluate(() => window.notes), 0);
  assert.deepEqual(
    await sliders.evaluateAll((els) => els.map((el) => +el.value)),
    [79, 77, 49, 77, 44],
  );
  await quiet.uncheck();
  await page.waitForFunction(() => window.audio?.state === "running");
  await page.reload();
  await page.locator('[data-act="new"]:visible').tap();
  await page.waitForFunction(
    () => window.audio?.state === "running" && window.notes > 1,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS sound on by default, mute, gesture, 5 volumes, blur/focus and persistence",
  );
} finally {
  await b.close();
}
