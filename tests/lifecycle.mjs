import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
try {
  const ctx = await browser.newContext();
  const p = await ctx.newPage({ viewport: { width: 800, height: 600 } });
  p.setDefaultTimeout(7000);
  const cdp = await p.context().newCDPSession(p);

  const click = async (id) => {
    await p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .click();
    await p.waitForTimeout(300);
  };
  const read = async (key) =>
    p.evaluate(
      (key) =>
        new Promise((resolve) => {
          const q = indexedDB.open("qingxi-v1");
          q.onsuccess = () => {
            const tx = q.result.transaction("book"),
              r = tx.objectStore("book").get(key);
            r.onsuccess = () => resolve(r.result.payload);
            tx.oncomplete = () => q.result.close();
          };
        }),
      key,
    );
  await p.goto("http://localhost:4173/");
  await click("new");
  await click("create");
  await click("arts");
  await click("train:art.palm");
  await p.waitForTimeout(900);
  const q = await ctx.newPage();
  await q.bringToFront();
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await p.waitForFunction(() => !document.hasFocus());
  await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
  await p.waitForTimeout(2000);
  await cdp.send("Page.setWebLifecycleState", { state: "active" });
  await p.bringToFront();
  await p.waitForTimeout(500);
  console.log(await p.locator("body").innerText());
  const after = await read("current"),
    before = await read("previous");
  console.log(before.activeTick, after.activeTick, after.lastSummary);
  assert.equal(before.activeTick, after.activeTick);
  assert.ok(after.lastSummary.actualElapsedMs >= 1800);
  assert.equal(
    after.offlineActivity.elapsedEligibleMs -
      before.offlineActivity.elapsedEligibleMs,
    after.lastSummary.actualElapsedMs,
  );
  await click("close");
  await click("settings");
  await click("save");
  const a = await read("current");
  await p.waitForTimeout(1100);
  await click("save");
  const b = await read("current");
  assert.ok(b.lastSettledWallMs > a.lastSettledWallMs);
  assert.deepEqual(a.offlineActivity, b.offlineActivity);
  assert.equal(a.activeTick, b.activeTick);
  console.log("PASS T24 freeze, foreground, manual pause");
} finally {
  await browser.close();
}
