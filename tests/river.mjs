import { loc } from "../src/content/data.ts";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { order } from "../src/sim/chronicle.ts";
const dir = process.env.PROOF ?? "docs/p4/";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
const context = await b.newContext({
    viewport: { width: 414, height: 896 },
    hasTouch: true,
  }),
  errors = [];
const p = await context.newPage();
p.setDefaultTimeout(11000);
p.on("pageerror", (e) => errors.push(e.message));
const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
async function tap(id) {
  await act(id).tap();
  await p.waitForTimeout(330);
}
const snap = async (n) => p.screenshot({ path: dir + n + ".jpg", quality: 84 });
const read = () =>
  p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open("qingxi-v1");
        r.onsuccess = () => {
          const q = r.result
            .transaction("book")
            .objectStore("book")
            .get("current");
          q.onsuccess = () => {
            resolve(q.result.payload);
            r.result.close();
          };
          q.onerror = () => reject(q.error);
        };
      }),
  );
async function walk(id) {
  await tap("map");
  await snap("map");
  await tap("travel:" + id);
  await p.locator("#where").filter({ hasText: loc[id].name }).waitFor();
  await act("halt").waitFor({ state: "hidden" });
  assert.equal((await read()).player.locationId, id);
  assert.equal(await act("halt").isVisible(), false);
  console.log("arrived", id, await p.locator("#where").innerText());
}
try {
  await p.goto("http://localhost:4173/");
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await tap("new");
  await p.fill("#name", "柳繪");
  await p.fill("#seed", "river");
  await tap("create");
  const s = await read();
  assert.equal(s.saveVersion, 2);
  await tap("tasks");
  await tap("north:accept");
  await tap("close");
  await walk("loc.market");
  await snap("market");
  await tap("npc:npc.reed");
  await snap("school-choice");
  await tap("north:join.npc.reed");
  await tap("shop");
  await tap("buy:item.sword");
  await tap("close");
  await tap("bag");
  await p.getByRole("button", { name: "裝備", exact: true }).tap();
  await p.waitForTimeout(330);
  await tap("close");
  await tap("explore");
  await tap("north:seek");
  await snap("letter");
  await tap("north:report");
  const one = await read();
  assert.equal(one.book.stage, 1);
  assert.ok(one.player.equipped.weapon);
  assert.equal(one.book.teacher, "npc.reed");
  await tap("north:accept");
  await tap("close");
  await walk(order(one).dest.id);
  await tap("explore");
  await tap("north:seek");
  await tap("north:report");
  await tap("close");
  await walk("loc.market");
  await tap("npc:npc.reed");
  await tap("north:inherit");
  await tap("close");
  await tap("arts");
  await tap("style:art.reed");
  await snap("lineage");
  await tap("close");
  const two = await read();
  assert.equal(two.book.stage, 2);
  assert.equal(two.player.loadout.external, "art.reed");
  assert.ok(two.book.letters.length >= 4);
  await tap("news");
  await snap("letters");
  await tap("close");
  await tap("pause");
  await tap("home");
  const res = await p.reload();
  assert(res.fromServiceWorker());
  await tap("continue");
  await tap("close");
  assert.equal((await read()).book.stage, 2);
  await tap("npc:npc.reed");
  await tap("exam");
  await act("retreat").waitFor();
  const exam = await read();
  assert.ok(exam.book.exam);
  assert.equal(exam.book.exam, exam.activeCombat?.battleId);
  console.log("assessment", exam.book.exam);
  await p.waitForTimeout(1200);
  await snap("lineage-fight");
  await act("retreat").waitFor({ state: "hidden", timeout: 30000 });
  const after = await read();
  assert.ok(after.journal.some((e) => e.params.text.includes("秋葦劍法")));
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline v2",
    after.activeTick,
    after.book,
    after.inventories["inventory.player"],
  );
} catch (e) {
  console.log(errors, await p.locator("body").innerText());
  await snap("river-failure");
  throw e;
} finally {
  await b.close();
}
