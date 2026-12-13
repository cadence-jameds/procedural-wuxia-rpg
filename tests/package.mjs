import { chromium } from "playwright-core";
import meta from "../package.json" with { type: "json" };
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
try {
  const ctx = await b.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    }),
    url =
      process.env.QINGXI_URL ||
      "http://127.0.0.1:" + (process.env.QINGXI_PORT || 4178) + "/";
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
  const tap = async (id) => {
    await act(id).tap();
    await p.waitForTimeout(240);
  };
  const start = performance.now();
  await p.goto(url);
  await act("new").waitFor();
  const edition = p.locator("#cover .edition");
  assert.equal(await edition.innerText(), meta.gameVersion);
  console.log(
    "Chromium",
    b.version(),
    "first menu visible",
    Math.round(performance.now() - start),
    "ms",
  );
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(
    await p.evaluate(() => navigator.serviceWorker.controller.scriptURL),
    new URL("sw.js", url).href,
  );
  console.log("Service worker at", new URL("sw.js", url).href);
  await tap("new");
  await p.fill("#seed", "folded-book");
  await p.fill("#name", "關山");
  await p.fill("#strength", "10");
  assert.match(await p.locator("#balance").textContent(), /尚餘/);
  await p.fill("#strength", "14");
  await tap("create");
  await p.locator("#hero").waitFor();
  await tap("pause");
  await tap("home");
  await ctx.setOffline(true);
  const response = await p.reload();
  assert.ok(response.fromServiceWorker());
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [800, 360],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(420);
    assert.equal(await edition.innerText(), meta.gameVersion);
    const stamp = await edition.boundingBox();
    assert.ok(
      stamp &&
        stamp.x >= 0 &&
        stamp.y >= 0 &&
        stamp.x + stamp.width <= width &&
        stamp.y + stamp.height <= height,
    );
    for (const id of ["continue", "new", "import", "export", "settings"]) {
      const el = act(id);
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      assert.ok(
        box.width >= 44 &&
          box.height >= 44 &&
          box.x >= 0 &&
          box.y >= -1 &&
          box.x + box.width <= width + 1 &&
          box.y + box.height <= height + 1,
      );
    }
    console.log(
      width,
      height,
      "PASS five menu controls and offline edition",
      meta.gameVersion,
    );
  }
  await tap("continue");
  await p.getByText(/離開/).first().waitFor();
  await tap("close");
  assert.match(await p.locator("#hero").innerText(), /關山/);
  await tap("map");
  await p.screenshot({
    path: (process.env.PROOF ?? "docs/p4/") + "atlas.jpg",
    quality: 82,
  });
  await tap("close");
  assert.deepEqual(errors, []);
  console.log("PASS cached play, allocation feedback, reopen, map, name");
} finally {
  await b.close();
}
