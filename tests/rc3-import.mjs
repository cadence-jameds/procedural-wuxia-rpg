const early = process.argv.includes("--rc1"),
  backup = early ? "pre52" : "pre53";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
async function book(p, k) {
  return p.evaluate(
    (k) =>
      new Promise((res, rej) => {
        const rq = indexedDB.open("qingxi-v1", 1);
        rq.onsuccess = () => {
          const db = rq.result,
            q = db.transaction("book").objectStore("book").get(k);
          q.onsuccess = () => {
            db.close();
            res(q.result);
          };
          q.onerror = () => rej(q.error.message);
        };
      }),
    k,
  );
}
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  p.on("dialog", (d) => d.accept());
  await p.goto(early ? "http://localhost:4195/" : "http://localhost:4196/");
  await p.locator("[data-act=new]").click();
  await p.fill("#seed", "長風");
  await p.locator("[data-act=create]").click();
  await p.locator("#hero").waitFor();
  const old = await book(p, "current");
  assert(
    old.payload.book.river &&
      !old.payload.book.river.road &&
      !!old.payload.book.river.change !== early,
  );
  await p.goto(process.env.QINGXI_URL ?? "http://localhost:4173/");
  await p.locator("#cover").waitFor();
  await p.setInputFiles("#file", {
    name: "old.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(old)),
  });
  await p.getByText(/離開/).first().waitFor();
  assert.deepEqual(await book(p, backup), old);
  const now = (await book(p, "current")).payload;
  assert(now.book.river.road);
  assert.deepEqual(now.player, old.payload.player);
  assert.deepEqual(now.inventories, old.payload.inventories);
  assert.deepEqual(now.book.river.store, old.payload.book.river.store);
  await p.locator("[data-act=close]:visible").first().click();
  await p.waitForTimeout(500);
  await p.context().setOffline(true);
  await p.reload();
  await p.locator("#cover").waitFor();
  await p.locator("[data-act=continue]").click();
  await p.getByText(/離開/).first().waitFor();
  assert.deepEqual(await book(p, backup), old);
  const again = (await book(p, "current")).payload;
  assert.equal(again.book.study.potential, now.book.study.potential);
  console.log(
    backup +
      " PASS original package -> RC3 import, exact backup, offline restart, potential",
  );
} finally {
  await browser.close();
}
