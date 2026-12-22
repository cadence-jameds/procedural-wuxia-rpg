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
import { readFileSync } from "node:fs";
const { save, after } = JSON.parse(readFileSync(process.argv[2]));
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(60000);
  p.on("dialog", (d) => d.accept());
  const tap = (k) =>
    p
      .locator('[data-act="' + k + '"]:visible')
      .first()
      .click();
  const snap = (k) =>
    p.screenshot({
      path: process.env.PROOF + "1440-受控-續戰-" + k + ".jpg",
      quality: 92,
    });
  await p.goto(process.env.QINGXI_URL);
  await p.locator("[data-act=new]").waitFor();
  await p.setInputFiles("#file", {
    name: "old.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(save)),
  });
  await p.getByText(/離開/).first().waitFor();
  assert.deepEqual(await book(p, "pre54"), save);
  function same(now) {
    const expected = after.payload;
    assert.deepEqual(now.player.arts, expected.player.arts);
    assert.deepEqual(
      now.inventories[now.player.inventoryId],
      expected.inventories[expected.player.inventoryId],
    );
    assert.deepEqual(now.book.river.road.spent, expected.book.river.road.spent);
    assert.deepEqual(now.book.study.potential, expected.book.study.potential);
    assert(!now.activeCombat);
    assert.equal(now.book.river.road.rules, 4);
  }
  const old = (await book(p, "current")).payload;
  assert.deepEqual(old.activeCombat, save.payload.activeCombat);
  assert.deepEqual(
    old.book.river.road.spent,
    save.payload.book.river.road.spent,
  );
  await tap("close");
  await p.locator("#log .fold").waitFor();
  await p.waitForTimeout(550);
  same((await book(p, "current")).payload);
  await p.context().setOffline(true);
  await p.reload();
  await tap("continue");
  await p.getByText(/離開/).first().waitFor();
  same((await book(p, "current")).payload);
  assert.deepEqual(await book(p, "pre54"), save);
  console.log(
    "PASS RC3 in-flight, pre54, exact player inventory, arts, potential, used medicines and offline restart",
  );
  await tap("close");
  await tap("arts");
  await snap("武學");
  await tap("close");
  await tap("map");
  await snap("輿圖");
  await p.locator('[data-dest="loc.qingxi"] text').click();
  await p.locator('#route [data-act="travel:loc.qingxi"]').click();
  await p.waitForTimeout(500);
  await tap("map");
  await p.locator(".atlas .chosen").first().waitFor();
  await snap("金線");
  await tap("lens:in");
  await snap("放大");
} finally {
  await browser.close();
}
