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
  roadTest = process.argv.includes("--road"),
  compactTest = process.argv.includes("--compact"),
  from = roadTest ? "RC4" : compactTest ? "RC5" : "RC9",
  previous = roadTest
    ? "50cd72e17df8cca07f4a6f6a1d9f1ad10ab123c3"
    : compactTest
      ? "d5716e53f3bad2ccd4287f0ff19a0e2e2b64995d"
      : "23a9ed6114a99fafa32f27a03e71e65b7543299f";
const git = (...args) => execFileSync("git", args);
const before = new Map(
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
  if (roadTest) {
    await p.keyboard.down("s");
    await p.waitForTimeout(9500);
    await p.keyboard.up("s");
  } else {
    await act("map");
    await p.locator('[data-dest="loc.market"] text').tap();
    await p.locator("#where").filter({ hasText: "白沙鎮" }).waitFor();
  }
  await act("pause");
  await act("home");
  await p.locator("#cover").waitFor();
  const road = await read();
  if (roadTest) {
    assert.ok(road.player.zMm > 22000);
    console.log("RC4 saved on former road at", road.player.zMm, "mm");
  } else {
    assert.equal(road.player.locationId, "loc.market");
    assert.equal(road.player.zMm, compactTest ? -48000 : -192000);
    console.log(from, "saved at market", road.player.zMm);
  }
  files = after;
  await p.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.ready).waiting,
  );
  await p.close();
  p = await ctx.newPage();
  await ctx.setOffline(true);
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
  assert.equal(landed.book.atlas, 4);
  assert.equal(landed.player.zMm, roadTest ? 0 : -192000);
  assert.equal(
    landed.player.locationId,
    roadTest ? "loc.qingxi" : "loc.market",
  );
  assert.deepEqual(landed.inventories, road.inventories);
  console.log(
    meta.gameVersion,
    landed.player.locationId,
    landed.player.zMm,
    "inventory unchanged",
  );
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
