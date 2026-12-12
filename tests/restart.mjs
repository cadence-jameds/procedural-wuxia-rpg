import { chromium } from "playwright-core";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const dir = await mkdtemp(join(tmpdir(), "qingxi-test-profile-"));
const url = "http://localhost:4173/";
let context;
async function start(offline) {
  context = await chromium.launchPersistentContext(dir, {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--enable-unsafe-swiftshader"],
    env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
    offline,
    viewport: { width: 1024, height: 768 },
  });
  // Chromium may restore the crashed tab in addition to about:blank.
  // Retain only the controlled tab in this temporary test profile.
  const p =
    context.pages().find((page) => page.url() === "about:blank") ??
    (await context.newPage());
  const restored = context.pages().filter((page) => page !== p);
  console.log("automatically restored tabs", restored.length);
  for (const tab of restored) await tab.close();
  const response = await p.goto(url);
  console.log(
    "offline",
    offline,
    "status",
    response.status(),
    "cache",
    response.fromServiceWorker(),
  );
  await p.locator("#cover").waitFor({ timeout: 6000 });
  if (offline) {
    assert.ok(response.fromServiceWorker());
    assert.equal(await p.evaluate(() => navigator.onLine), false);
  }
  return p;
}
async function click(p, id) {
  await p
    .locator('[data-act="' + id + '"]:visible')
    .first()
    .click();
  await p.waitForTimeout(500);
}
const read = (p) =>
  p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const q = indexedDB.open("qingxi-v1");
        q.onsuccess = () => {
          const tx = q.result.transaction("book"),
            r = tx.objectStore("book").get("current");
          r.onsuccess = () => resolve(r.result.payload);
          tx.oncomplete = () => q.result.close();
        };
        q.onerror = () => reject(q.error);
      }),
  );
try {
  const p = await start(false);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await click(p, "new");
  await p.fill("#name", "雲渡");
  await p.fill("#seed", "restart");
  await click(p, "create");
  await click(p, "npc:npc.villager");
  await click(p, "shop");
  await click(p, "buy:item.sword");
  const saved = await read(p);
  assert.equal(saved.inventories["inventory.player"].silver, 10);
  // Crash only this disposable test tab, after the observed transaction.
  const cdp = await context.newCDPSession(p);
  const crashed = p.waitForEvent("crash");
  void cdp.send("Page.crash").catch(() => {});
  await crashed;
  await context.close();
  console.log(
    "T16 crashed test renderer after committed revision",
    saved.revision,
  );
  const q = await start(true);
  await click(q, "continue");
  await q.locator("#panel").getByText(/離開/).waitFor();
  const restored = await read(q);
  assert.deepEqual(restored.inventories, saved.inventories);
  assert.equal(restored.player.name, "雲渡");
  assert.equal(restored.activeTick, saved.activeTick);
  console.log(
    "T19 new offline Chromium process, service worker navigation, same snapshot and inventory",
    restored.revision,
  );
  await click(q, "close");
  await click(q, "arts");
  await click(q, "train:art.palm");
  assert.equal((await read(q)).offlineActivity.targetArtId, "art.palm");
  console.log("PASS offline action after restart");
} finally {
  await context?.close();
  await rm(dir, { recursive: true, force: true });
}
