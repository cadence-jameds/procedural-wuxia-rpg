import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const dir = process.env.PROOF ?? "docs/rc5/";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1280, 800],
  ]) {
    const p = await b.newPage({ viewport: { width, height }, hasTouch: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    const snap = (tag) =>
      p.screenshot({
        path: dir + "portal-" + width + "-" + tag + ".jpg",
        quality: 86,
      });
    const btn = (id) => p.locator('[data-act="' + id + '"]:visible').first();
    const at = (name) =>
      p.locator("#where").filter({ hasText: name }).waitFor();
    await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
    await btn("new").tap();
    await p.fill("#seed", "arrivals");
    await btn("create").tap();
    await at("青溪村");
    await p.waitForTimeout(800);
    await snap("start");
    if (width === 390) {
      const pad = await p.locator("#pad").boundingBox();
      const cdp = await p.context().newCDPSession(p);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: pad.x + pad.width * 0.85, y: pad.y + pad.height * 0.5 },
        ],
      });
      await at("聽竹林");
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } else {
      await p.keyboard.down("d");
      await at("聽竹林");
      await p.keyboard.up("d");
    }
    await p.waitForTimeout(1200);
    await btn("npc:npc.bandit").waitFor();
    assert.equal(await btn("halt").isVisible(), false);
    await snap("east");
    // Tap the actual ring, not the atlas.
    const scale = Math.min(width / 11.8, height / 16);
    const y = Math.max(
      height * 0.41,
      Math.min(
        height * 0.53,
        height - (width <= 760 ? 150 : 190) - 5.1 * scale,
      ),
    );
    await p.touchscreen.tap(width / 2 - 4.6 * scale, y);
    await at("青溪村");
    await btn("npc:npc.villager").waitFor();
    await p.touchscreen.tap(width / 2, y + 6.4 * 0.68 * scale);
    await at("雲松武館");
    await btn("npc:npc.master").waitFor();
    await btn("map").tap();
    await p.locator('[data-dest="loc.ridge"] text').tap();
    await btn("halt").tap();
    await btn("halt").waitFor({ state: "hidden" });
    await p.waitForTimeout(1500);
    assert.match(await p.locator("#where").innerText(), /雲松武館/);
    await btn("map").tap();
    await p.locator('[data-dest="loc.ridge"] text').tap();
    await at("斷霞嶺");
    await btn("npc:npc.ridge").waitFor();
    await snap("ridge");
    assert.deepEqual(errors, []);
    console.log(
      "PASS portal",
      width,
      height,
      "proximity, stable landing, reverse tap, south tap, cancel, four hops",
    );
    await p.close();
  }
} finally {
  await b.close();
}
