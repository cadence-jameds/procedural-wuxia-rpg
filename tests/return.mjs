import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const proof = process.env.PROOF ?? "docs/rc7/";
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  const button = (id) => p.locator('[data-act="' + id + '"]:visible').first();
  const tap = async (id) => button(id).tap();
  const snap = (name) =>
    p.screenshot({ path: proof + name + ".jpg", quality: 85 });
  const at = (id) => p.locator('#shade[data-page="' + id + '"]').waitFor();
  const rows = p.locator('#panel button[data-act^="read:"]');
  const top = () => p.locator("article").evaluate((el) => el.scrollTop);
  const read = () =>
    p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const q = indexedDB.open("qingxi-v1");
          q.onsuccess = () => {
            const tx = q.result.transaction("book");
            const r = tx.objectStore("book").get("current");
            r.onsuccess = () => resolve(r.result.payload);
            tx.oncomplete = () => q.result.close();
            r.onerror = () => reject(r.error);
          };
        }),
    );
  await p.addInitScript(() => {
    const original = Date.now;
    const offset = Number(localStorage.getItem("away"));
    Date.now = () => original() + offset;
  });
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  await button("new").waitFor();
  await snap("version");
  await tap("new");
  await p.fill("#seed", "山雨初晴");
  await tap("create");
  await p.locator("#hero").waitFor();
  await tap("pause");
  await tap("home");
  await button("continue").waitFor();
  await p.evaluate(() => localStorage.setItem("away", String(24 * 3600000)));
  await p.reload();
  await tap("continue");
  await at("summary");
  const start = await read();
  console.log(
    "summary",
    await rows.count(),
    "of",
    start.lastSummary.eventIds.length,
  );
  assert.equal(await rows.count(), 3);
  await rows.nth(2).scrollIntoViewIfNeeded();
  await snap("return-summary");
  const saved = await top();
  const third = await rows.nth(2).getAttribute("data-act");
  await rows.nth(2).tap();
  await at("detail");
  assert.equal(
    await p.locator('#panel [data-act="close"]').innerText(),
    "返回歸來摘要",
  );
  await snap("detail");
  await p.locator('#panel [data-act="close"]').tap();
  await at("summary");
  assert.equal(await top(), saved);
  assert.match(await rows.nth(2).locator("..").innerText(), /已讀/);
  await snap("returned");
  await rows.first().tap();
  await at("detail");
  await p.locator("#bar button").tap();
  await at("summary");
  assert.match(await rows.first().locator("..").innerText(), /已讀/);
  await p.locator('#panel [data-act="news"]').tap();
  await at("news");
  assert.equal(await rows.count(), start.eventJournal.length);
  await rows.nth(9).scrollIntoViewIfNeeded();
  const full = await top();
  assert.ok(full > 0);
  await rows.nth(9).tap();
  await at("detail");
  assert.equal(
    await p.locator('#panel [data-act="close"]').innerText(),
    "返回江湖紀事",
  );
  await p.keyboard.press("Escape");
  await at("news");
  assert.equal(await top(), full);
  await snap("gazette");
  await p.locator("#bar button").tap();
  await at("summary");
  await p.waitForTimeout(330);
  const after = await read();
  for (const k of [
    "lastSummary",
    "player",
    "inventories",
    "rewardLedger",
    "activeTick",
    "nextEventSlot",
    "eventClockMs",
    "activeCombat",
    "regionEvents",
  ])
    assert.deepEqual(after[k], start[k], k);
  assert.equal(after.eventJournal.filter((e) => e.read).length, 3);
  assert.deepEqual(
    after.eventJournal.map((e) => ({ ...e, read: false })),
    start.eventJournal,
  );
  console.log(
    "PASS two stories, archive, arrow, Escape, saved scroll",
    saved,
    full,
    "same summary and game time, 3 persisted reads",
  );
  await tap("close");
  await tap("news");
  await at("news");
  await tap("recap");
  await at("summary");
  assert.match(await button(third).locator("..").innerText(), /已讀/);
  await rows.nth(1).tap();
  await at("detail");
  await tap("close");
  await at("summary");
  await tap("close");
  await at("news");
  await rows.nth(5).tap();
  await at("detail");
  await tap("close");
  await at("news");
  await tap("close");
  await p.locator("#shade").waitFor({ state: "hidden" });
  await tap("pause");
  await tap("home");
  await button("continue").waitFor();
  await p.reload();
  await tap("continue");
  await at("summary");
  const repeat = await read();
  assert.equal(repeat.eventJournal.filter((e) => e.read).length, 5);
  assert.equal(repeat.lastSummary.eventIds.length, 0);
  assert.equal(repeat.eventJournal.length, start.eventJournal.length);
  assert.deepEqual(repeat.rewardLedger, start.rewardLedger);
  assert.deepEqual(errors, []);
  console.log(
    "PASS reopened via 江湖, nested return, continued, 5 reads after reload, zero additional events or rewards",
  );
} finally {
  await browser.close();
}
