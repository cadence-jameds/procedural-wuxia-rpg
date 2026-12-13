import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pack } from "../src/persistence/save.ts";
import { create } from "../src/core/math.ts";
import { startActivity } from "../src/sim/time.ts";
import { startBattle } from "../src/sim/combat.ts";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
const url = "http://localhost:4173/";
const dir = process.env.PROOF ?? "docs/p4/";
const cases = [
  ["phone", 360, 800],
  ["landscape", 800, 360],
  ["tablet", 820, 1180],
  ["desktop", 3440, 1440],
];
const errors = [];
async function run([device, width, height]) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: device !== "desktop",
  });
  const p = await context.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(9000);
  const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
  async function click(id) {
    const el = act(id);
    if (device === "desktop") await el.click();
    else await el.tap();
    await p.waitForTimeout(320);
  }
  async function shot(scene) {
    await p.screenshot({
      path: dir + device + "-" + scene + ".jpg",
      quality: 81,
    });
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
  async function upload(x) {
    await p.locator("#file").setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(x)),
    });
    await p.waitForTimeout(550);
  }
  try {
    await p.goto(url);
    await act("new").waitFor();
    await shot("platform-title");
    await click("new");
    await shot("platform-create");
    await p.fill("#seed", "fixed");
    await click("create");
    await act("npc:npc.villager").waitFor();
    const start = await read();
    const dimensions = await p.evaluate(() =>
      [...document.querySelectorAll("button")]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width > 0)
        .map((r) => [r.width, r.height]),
    );
    assert.ok(dimensions.every(([w, h]) => w >= 44 && h >= 44));
    await shot("start");
    if (device === "desktop") await p.keyboard.down("d");
    else {
      const pad = await p.locator("#pad").boundingBox();
      const cdp = await context.newCDPSession(p);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: pad.x + pad.width * 0.8, y: pad.y + pad.height * 0.5 },
        ],
      });
      await p.waitForTimeout(440);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
    await p.waitForTimeout(500);
    await p.keyboard.up("d");
    await click("settings");
    await click("save");
    const moved = await read();
    assert.ok(moved.player.xMm > start.player.xMm);
    await click("close");
    if (device === "phone") {
      const p2 = await context.newPage();
      await p2.goto(url);
      await p2.getByText(/另一分頁正在遊玩/).waitFor();
      await p2.close();
      console.log("T16 second tab denied");
      await click("settings");
      const download = p.waitForEvent("download");
      await click("export");
      const file = await (await download).path();
      const original = await read();
      await upload({ ...(await pack(original)), checksumSha256: "tampered" });
      assert.deepEqual(await read(), original);
      await upload(await pack({ ...original, saveVersion: 99 }));
      assert.deepEqual(await read(), original);
      await p.locator("#file").setInputFiles(file);
      await p.locator("#panel").getByText(/離開/).waitFor();
      assert.deepEqual((await read()).player, original.player);
      await click("close");
      console.log("T17 download, reject corruption/version, restore");
      // Force abort after both puts were issued, then reopen the database.
      await click("settings");
      const committed = await read();
      await p.evaluate(() => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...args) {
          const result = put.apply(this, args);
          if (args[1] === "current") this.transaction.abort();
          return result;
        };
      });
      await click("save");
      await p.getByText("暫停寫入").waitFor();
      assert.deepEqual(await read(), committed);
      await p.reload();
      await click("continue");
      assert.deepEqual(await read("previous"), committed);
      assert.deepEqual((await read()).player, committed.player);
      await click("close");
      console.log("T16 abort and reopen after commit");
    }
    const training = create("測試旅人", "fixed", Date.now() - 5 * 3600000);
    startActivity(training, "art.palm");
    await click("settings");
    await upload(await pack(training));
    await p
      .locator("#panel")
      .getByRole("button", { name: "繼續行旅" })
      .waitFor();
    const settled = await read();
    assert.equal(settled.lastSummary.slotsProcessed, 2);
    assert.ok(settled.player.arts["art.palm"].level > 1);
    await shot("return");
    await click("close");
    await click("stop");
    const fight = create("測試旅人", "fixed", Date.now() - 1000);
    Object.assign(fight.player, { locationId: "loc.bamboo", xMm: 198000 });
    startBattle(fight, "npc.bandit", "fight", false);
    await click("settings");
    await upload(await pack(fight));
    // The settings close button may still exist while the imported world paints.
    const resume = p
      .locator("#panel")
      .getByRole("button", { name: "繼續交手" });
    if (device === "desktop") await resume.click();
    else await resume.tap();
    await act("retreat").waitFor();
    await p.waitForTimeout(900);
    await shot("battle");
    const bounds = await act("retreat").boundingBox();
    assert.ok(
      bounds.x >= 0 && bounds.y >= 0 && bounds.y + bounds.height <= height,
    );
    await click("retreat");
    await act("retreat").waitFor({ state: "hidden", timeout: 12000 });
    const after = await read();
    assert.ok(after.journal.at(-1).params.text.includes("全身而退"));
    await click("log");
    await p
      .getByText(/拂塵掌/)
      .first()
      .waitFor();
    await click("close");
    console.log(
      device,
      width,
      height,
      "PASS create, move, save, training, news, battle, retreat, log",
    );
  } catch (e) {
    console.log(await p.locator("body").innerText());
    await shot("error");
    throw e;
  } finally {
    await context.close();
  }
}
try {
  console.log(browser.version());
  for (const c of cases) await run(c);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
