import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
const url = process.env.QINGXI_URL ?? "http://localhost:4173/";
const dir = process.env.PROOF ?? "docs/p4/";
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  hasTouch: true,
});
// Only the wall-clock adapter is accelerated. Foreground game ticks run at normal speed.
await context.addInitScript(() => {
  const real = Date.now;
  const offset = Number(localStorage.getItem("test-offset") || 0);
  Date.now = () => real() + offset;
});
const errors = [];
let p;
async function open() {
  p = await context.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.goto(url);
  await p.locator("#cover").waitFor();
}
const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
async function click(id) {
  await act(id).tap();
  await p.waitForTimeout(330);
}
async function shot(name) {
  await p.screenshot({ path: dir + name + ".jpg", quality: 85 });
}
async function read(key = "current") {
  return p.evaluate(
    (key) =>
      new Promise((resolve, reject) => {
        const q = indexedDB.open("qingxi-v1");
        q.onsuccess = () => {
          const tx = q.result.transaction("book"),
            req = tx.objectStore("book").get(key);
          req.onsuccess = () => resolve(req.result?.payload);
          tx.oncomplete = () => q.result.close();
        };
        q.onerror = () => reject(q.error);
      }),
    key,
  );
}
async function resume(ms) {
  await p.evaluate(
    (ms) =>
      localStorage.setItem(
        "test-offset",
        Number(localStorage.getItem("test-offset")) + ms,
      ),
    ms,
  );
  await p.close();
  await open();
  await click("continue");
  await p.locator("#panel").getByText(/離開/).waitFor();
  const v = await read();
  console.log("resume", v.activeTick, JSON.stringify(v.lastSummary));
  return v;
}
async function travel(id, npc) {
  await click("map");
  await p
    .locator('[data-dest="loc.' + id + '"] text')
    .first()
    .tap();
  await click("travel:loc." + id);
  await act("npc:npc." + npc).waitFor();
  assert.equal((await read()).player.locationId, "loc." + id);
  assert.equal(await act("halt").isVisible(), false);
  console.log("Arrived", await p.locator("#where").textContent());
}
try {
  await open();
  console.log(
    "Chromium",
    browser.version(),
    await p
      .locator("canvas")
      .nth(1)
      .evaluate((c) => ({ ...c.dataset })),
  );
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await p.close();
  await open();
  await shot("title");
  console.log("Offline cold navigation after closing first page");
  await click("new");
  await p.fill("#seed", "qingxi-e2e");
  await click("create");
  await shot("village");
  await click("npc:npc.villager");
  await click("accept:quest.visit_school");
  await click("shop");
  await click("buy:item.sword");
  assert.equal((await read()).inventories["inventory.player"].silver, 10);
  await click("close");
  await click("tasks");
  await click("jobs:0");
  await click("abandon:quest.visit_school");
  await p.locator('dialog button[value="stay"]').tap();
  await click("track:quest.visit_school");
  await click("close");
  assert.match(await p.locator("#tracker").innerText(), /程師父/);
  await travel("school", "master");
  await shot("school");
  await click("npc:npc.master");
  await click("learn:art.sword");
  await click("learn:art.breath");
  await click("accept:quest.bandit");
  await click("close");
  await click("bag");
  await p.getByRole("button", { name: "裝備", exact: true }).tap();
  await p.waitForTimeout(500);
  await click("close");
  await click("arts");
  await click("inner");
  await click("manual:3");
  await click("train:art.sword");
  const trained = await resume(9 * 3600000);
  assert.equal(trained.offlineActivity, null);
  assert.ok(trained.player.arts["art.sword"].level >= 10);
  assert.equal(trained.player.mp, 152);
  await shot("summary");
  const twice = await resume(0);
  assert.deepEqual(twice.player, trained.player);
  assert.equal(twice.lastSummary.eventIds.length, 0);
  await click("close");
  await click("arts");
  await click("meditate");
  const rested = await resume(600000);
  assert.equal(rested.lastSummary.mpGain, 4);
  assert.equal(rested.player.mp, 156);
  await click("close");
  await click("npc:npc.master");
  await click("battle:spar");
  await act("retreat").waitFor();
  await p.waitForTimeout(1100);
  await shot("spar");
  await act("retreat").waitFor({ state: "hidden", timeout: 30000 });
  await click("settings");
  await click("save");
  await click("close");
  const healed = await resume(1800000);
  assert.equal(healed.player.hp, 268);
  await click("close");
  await travel("qingxi", "villager");
  await click("npc:npc.villager");
  await p.getByRole("button", { name: /交付/ }).tap();
  await p.waitForTimeout(400);
  await click("close");
  assert.equal((await read()).quests["quest.visit_school"].state, "completed");
  assert.doesNotMatch(await p.locator("#tracker").innerText(), /拜訪武館/);
  await travel("bamboo", "bandit");
  await click("npc:npc.bandit");
  await click("battle:fight");
  await act("retreat").waitFor();
  await p.waitForTimeout(950);
  await shot("fight");
  const frozen = await resume(86400000);
  const previous = await read("previous");
  assert.ok(frozen.activeCombat);
  for (const k of [
    "activeTick",
    "activeCombat",
    "actors",
    "player",
    "rewardLedger",
  ])
    assert.deepEqual(frozen[k], previous[k]);
  await click("close");
  await act("retreat").waitFor({ state: "hidden", timeout: 30000 });
  const final = await read();
  assert.equal(final.actors["npc.bandit"].alive, false);
  assert.equal(final.quests["quest.bandit"].state, "ready");
  assert.equal(final.rewardLedger.length, 2);
  await click("log");
  assert.match(await p.locator("#bar").innerText(), /勝利/);
  assert.doesNotMatch(await p.locator("#panel").innerText(), /自續戰起計/);
  await shot("battle-log");
  await click("close");
  await travel("school", "master");
  await click("npc:npc.master");
  await p.getByRole("button", { name: /交付/ }).tap();
  await p.waitForTimeout(550);
  const completed = await read();
  assert.equal(completed.quests["quest.bandit"].state, "completed");
  assert.equal(completed.rewardLedger.length, 3);
  assert.equal(completed.inventories["inventory.player"].silver, 35);
  await click("close");
  await click("tasks");
  await shot("completed");
  writeFileSync(
    dir + "journey.json",
    JSON.stringify(
      {
        seed: final.worldSeed,
        tick: completed.activeTick,
        quests: completed.quests,
        rewards: completed.rewardLedger,
        summary: trained.lastSummary,
        region: trained.regionEvents,
        events: trained.eventJournal,
        combat: final.journal.map((j) => [j.activeTick, j.params.text]),
      },
      null,
      2,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline journey, touch, transactions, timed settlements, battle resume and victory",
  );
} catch (e) {
  console.error(errors, await p.locator("body").innerText());
  await shot("failure");
  throw e;
} finally {
  await browser.close();
}
