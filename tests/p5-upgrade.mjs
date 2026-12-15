// Run after build:pages with the previous gh-pages commit available locally.
import { chromium } from "playwright-core";
import meta from "../package.json" with { type: "json" };
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { extname } from "node:path";
const base = "/procedural-wuxia-rpg/",
  from = process.argv[2] ?? "RC7",
  previous = {
    RC6: "9447de9",
    RC7: "5d14693",
    RC10: "cf5ad3d",
    RC1: "bb47049",
    RC2: "be83a61",
    RC3: "f73b7c4",
  }[from];
const rc1 = from === "RC1";
const historical = process.env.RC1_DIR + "/dist-pages" + base;

const git = (...args) => execFileSync("git", args);
const before = rc1
  ? new Map(
      [
        "index.html",
        "sw.js",
        ...readdirSync(historical + "assets").map((f) => "assets/" + f),
      ].map((f) => [base + f, readFileSync(historical + f)]),
    )
  : new Map(
      git("ls-tree", "-r", "--name-only", previous)
        .toString()
        .trim()
        .split("\n")
        .map((f) => [base + f, git("show", previous + ":" + f)]),
    );
const root = "dist-pages" + base;
const after = new Map(
  [
    "index.html",
    "sw.js",
    ...readdirSync(root + "assets").map((f) => "assets/" + f),
  ].map((f) => [base + f, readFileSync(root + f)]),
);
let files = before;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const server = createServer((req, res) => {
  const path = req.url === base ? base + "index.html" : req.url;
  if (path === "/observe.html")
    return res
      .writeHead(200, { "Content-Type": "text/html" })
      .end("<title>更新觀測</title>");
  const file = files.get(path);
  if (!file) return res.writeHead(404).end();
  res
    .writeHead(200, {
      "Content-Type": {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".webp": "image/webp",
      }[extname(path)],
      "Cache-Control": "no-store",
    })
    .end(file);
});
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + base;
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  ctx.setDefaultTimeout(12000);
  let p = await ctx.newPage();
  const act = async (id) => {
    await p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
    await p.waitForTimeout(250);
  };
  await p.goto(url);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await act("new");
  assert.match(await p.locator("#panel").innerText(), /臂力/);
  assert.equal(
    await p.evaluate(
      async () =>
        (await (await caches.open((await caches.keys())[0])).keys()).filter(
          (r) => r.url.endsWith(".webp"),
        ).length,
    ),
    0,
  );
  await p.fill("#name", "沈苔");
  await act("create");
  await p.locator("#hero").waitFor();
  const read = (key = "current") =>
    p.evaluate(
      (key) =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open("qingxi-v1");
          r.onsuccess = () => {
            const q = r.result.transaction("book").objectStore("book").get(key);
            q.onsuccess = () => {
              resolve(q.result.payload);
              r.result.close();
            };
            q.onerror = () => reject(q.error);
          };
        }),
      key,
    );
  if (rc1) {
    // Exercise the previous client by returning to a genuine RC1 timed activity.
    await act("arts");
    await act("train:art.palm");
    await p.waitForTimeout(900);
    await act("pause");
    await act("home");
    await p.addInitScript(() => {
      const clock = Date.now;
      Date.now = () => clock() + 3600000;
    });
    await p.reload();
    await act("continue");
    await p.getByText(/離開/).first().waitFor();
    await act("close");
    assert.ok((await read()).player.arts["art.palm"].level > 5);
  } else if (from === "RC6") {
    await act("arts");
    await act("train:art.palm");
    await p.waitForTimeout(1200);
  } else {
    await act("tasks");
    await act("north:accept");
    await act("close");
    await act("map");
    await p.locator('[data-dest="loc.market"] text').tap();
    if (from === "RC3")
      await p.locator('#route [data-act="travel:loc.market"]').tap();
    await p.locator("#where").filter({ hasText: "白沙鎮" }).waitFor();
  }
  await act("pause");
  await act("home");
  await p.locator("#cover").waitFor();
  const road = await read();
  if (from === "RC6" || rc1)
    assert.equal(road.offlineActivity.targetArtId, "art.palm");
  else assert.equal(road.book.job, "accepted");
  console.log(
    from,
    road.player.locationId,
    road.offlineActivity ?? road.book.job,
  );
  files = after;
  await p.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.ready).waiting,
  );
  // Observe activation from the same origin OUTSIDE the game scope. Opening a
  // new client during the waiting -> active transition can pin the old worker.
  const observer = await ctx.newPage();
  await observer.goto(new URL("/observe.html", url).href);
  await ctx.setOffline(true);
  await p.close();
  await observer.waitForFunction(async (url) => {
    const r = await navigator.serviceWorker.getRegistration(url);
    return r && !r.waiting && !r.installing && r.active?.state === "activated";
  }, url);
  await observer.close();
  p = await ctx.newPage();
  assert((await p.goto(url)).fromServiceWorker());
  assert.equal(
    await p.locator("#cover .edition").innerText(),
    meta.gameVersion,
  );
  await act("continue");
  await p.getByText(/離開/).first().waitFor();
  await act("close");
  assert.match(await p.locator("#hero").innerText(), /沈苔/);
  const landed = await read();
  if (from === "RC2" || from === "RC3") {
    assert.deepEqual(landed.player.arts, road.player.arts);
    assert.deepEqual(landed.book.study, road.book.study);
  } else assert.deepEqual(await read(rc1 ? "preRC2" : "preP5"), road);
  assert.equal(landed.rulesVersion, 5);
  if (["RC1", "RC2", "RC3"].includes(from)) {
    assert.deepEqual(await read("pre51"), road);
    assert.equal(landed.book.river.version, 51);
  }
  assert.equal(landed.book.study.edition, 2);
  if (rc1) {
    assert.deepEqual(landed.book.study.fractions, road.book.study.fractions);
    assert.deepEqual(landed.player.arts, road.player.arts);
    assert.ok(
      landed.offlineActivity.rateMilliPerSec <
        road.offlineActivity.rateMilliPerSec,
    );
    console.log(
      "RC1 rollback clock, carried fraction",
      landed.book.study.fractions,
      "RC2",
      landed.offlineActivity,
    );
  }
  assert.equal(landed.book.study.potential, 0);
  assert.equal(landed.player.locationId, road.player.locationId);
  assert.equal(landed.book.job, road.book.job);
  if (from === "RC6" || rc1)
    assert.ok(
      landed.offlineActivity.elapsedEligibleMs >=
        road.offlineActivity.elapsedEligibleMs,
    );
  for (const [key, value] of Object.entries(road.inventories))
    assert.deepEqual(landed.inventories[key], value);
  for (const key of ["equipped", "relationships", "loadout"])
    assert.deepEqual(landed.player[key], road.player[key]);
  for (const key of ["worldSeed", "quests", "rewardLedger"])
    assert.deepEqual(landed[key], road[key]);
  await act("arts");
  await p.screenshot({
    path: (process.env.PROOF ?? "docs/p5/rc2/") + from + ".jpg",
  });
  await act("close");
  await act("bag");
  assert.match(await p.locator("#panel").innerText(), /臂力/);
  const art = await p.evaluate(async () => {
    const names = await caches.keys();
    return [
      names.length,
      (await (await caches.open(names[0])).keys()).filter((r) =>
        r.url.endsWith(".webp"),
      ).length,
    ];
  });
  assert.deepEqual(art, [1, 0]);
  console.log(
    "PASS Pages",
    from,
    previous,
    "to",
    meta.gameVersion,
    "retained character, offline version and 臂力, 1 cache, 0 images",
  );
} finally {
  await browser.close();
  server.close();
}
