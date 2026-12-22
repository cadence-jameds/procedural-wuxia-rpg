import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  });
  const tap = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  const snap = (name) =>
    p.screenshot({
      path: (process.env.PROOF || "docs/rc10/") + name + ".jpg",
      quality: 88,
    });
  await tap("new");
  await p.fill("#seed", "雲水");
  await tap("create");
  await p.locator("#hero").waitFor();
  await tap("map");
  await tap("travel:loc.school");
  await tap("npc:npc.master");
  await tap("battle:spar");
  // Live is now the default. Exercise the explicit slow-reading control.
  await p.locator("#log .pace").tap();
  await p.locator(".more:enabled").waitFor();
  for (const [width, height] of [
    [320, 640],
    [800, 360],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(400);
    await snap("reading-" + width);
    for (const k of [".pace", ".larger", ".more", ".latest"]) {
      const button = p.locator("#log " + k);
      assert.ok(
        await button.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return (
            el ===
              document.elementFromPoint(
                r.x + r.width / 2,
                r.y + r.height / 2,
              ) && el.scrollWidth <= el.clientWidth
          );
        }),
        k,
      );
    }
    console.log("PASS controls", width, height);
  }
  await p.waitForFunction(
    () => document.querySelector("#log div").scrollTop > 0,
  );
  await p.locator(".pace").tap();
  assert.equal(await p.locator(".pace").innerText(), "慢讀");
  console.log("PASS landscape automatic reading and pause");
} finally {
  await b.close();
}
