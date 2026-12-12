import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const dir = process.env.PROOF ?? "docs/scroll/";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const url = process.env.QINGXI_URL || "http://localhost:4173/";
try {
  for (const [width, height, device] of [
    [1280, 800, "desktop"],
    [390, 844, "phone"],
    [820, 1180, "tablet"],
    [800, 360, "landscape"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
    const tap = async (id) => {
      await act(id).tap();
      await p.waitForTimeout(240);
    };
    const snap = async (id) =>
      p.screenshot({ path: dir + device + "-" + id + ".jpg", quality: 89 });
    await p.goto(url);
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    const art = await p.evaluate(
      async () =>
        (await caches.keys()).length &&
        (await (await caches.open((await caches.keys())[0])).keys())
          .map((e) => e.url)
          .filter((e) => e.endsWith(".webp")),
    );
    assert.equal(art.length, 3);
    await p.context().setOffline(true);
    assert((await p.reload()).fromServiceWorker());
    await act("new").waitFor();
    await p.waitForTimeout(480);
    await snap("title");
    await tap("new");
    assert.match(await p.locator("#panel").innerText(), /臂力/);
    await p.fill("#seed", "qingxi-e2e");
    await snap("create");
    await tap("create");
    await act("npc:npc.villager").waitFor();
    await p.waitForTimeout(1220);
    await snap("village");
    await tap("bag");
    assert.match(await p.locator("#panel").innerText(), /臂力/);
    await snap("bag");
    await tap("close");
    await tap("map");
    await snap("map");
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      height,
      "three cached paintings, offline title, creation, village, 臂力, map",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
