import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.PROOF ?? "docs/rc6/";
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.setDefaultTimeout(12000);
  const tap = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
  const snap = (tag) => p.screenshot({ path: dir + tag + ".jpg", quality: 88 });
  await p.goto("http://localhost:4173/");
  await tap("new");
  await p.fill("#seed", "雲水");
  await tap("create");
  await p.locator("#hero").waitFor();
  const visit = async (id, name) => {
    await p.locator("#compass").tap();
    await p.locator('[data-dest="loc.' + id + '"] text').tap();
    await tap("travel:loc." + id);
    await p.locator("#where").filter({ hasText: name }).waitFor();
    await p.waitForTimeout(2800);
    await snap(id === "school" ? "arena" : id);
  };
  await p.waitForTimeout(2800);
  await snap("mill");
  await visit("school", "雲松武館");
  await tap("npc:npc.master");
  await tap("battle:spar");
  // Live is now the default. Exercise the explicit slow-reading control.
  await p.locator("#log .pace").tap();
  await p.locator(".duel #enemy").waitFor();
  const feed = p.locator("#log div");
  assert.equal(await p.locator("nav").isVisible(), false);
  const top = () => feed.evaluate((el) => el.scrollTop);
  await p.locator(".more:enabled").waitFor();
  if (process.argv.includes("--paced")) {
    await p.waitForTimeout(1400);
    assert.equal(await top(), 0);
    await snap("slow");
    await p.waitForFunction(
      () => document.querySelector("#log div").scrollTop > 0,
    );
    const firstStep = await top();
    assert.ok(firstStep < (await feed.boundingBox()).height);
    await p.locator(".pace").tap();
    const stopped = await top();
    await p.waitForTimeout(3500);
    assert.equal(await top(), stopped);
    await p.locator(".pace").tap();
    await p.waitForFunction(
      (n) => document.querySelector("#log div").scrollTop > n,
      stopped,
    );
    console.log("PASS timed reading, hold and resume", firstStep, await top());
    await p.locator(".more:enabled").waitFor();

    await p.locator(".fold").waitFor({ timeout: 30000 });
    const post = await top();
    await p.waitForFunction(
      (n) => document.querySelector("#log div").scrollTop > n,
      post,
    );
    await snap("post");
    await p.locator(".latest").tap();
    assert.match((await feed.locator("p").allInnerTexts()).at(-1), /【切磋/);
    assert.ok(
      await feed.evaluate(
        (el) => el.scrollHeight - el.clientHeight - el.scrollTop < 2,
      ),
    );
    assert.deepEqual(errors, []);
    console.log("PASS post-battle reading and jump to final result");
  } else {
    assert.equal(await top(), 0);
    await snap("duel");
    await p.locator(".more").tap();
    assert.ok((await top()) > 0);
    const held = await top();
    await p.locator(".larger").tap();
    assert.ok((await feed.boundingBox()).height > 560);
    await snap("expanded");
    await p.locator(".larger").tap();
    await p.locator(".latest").tap();
    await p.locator(".latest").filter({ hasText: "停追" }).waitFor();
    assert.ok((await top()) >= held);
    await p.locator(".latest").tap();
    const frozen = await top();
    const count = await feed.locator("p").count();
    await p.waitForFunction(
      (n) => document.querySelectorAll("#log p").length > n,
      count,
    );
    assert.equal(await top(), frozen);

    const rows = await feed.locator("p").allInnerTexts();
    assert.ok(rows.some((x) => x.includes("〔")));
    assert.ok(rows.some((x) => x.includes("青石掌")));
    const cdp = await p.context().newCDPSession(p);
    const swipe = (type, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 161, y }] : [],
      });
    await swipe("touchStart", 609);
    for (let y = 630; y <= 804; y += 16) await swipe("touchMove", y);
    await swipe("touchEnd");
    await p.locator(".latest").waitFor();
    await p.waitForFunction(
      (n) => document.querySelectorAll("#log p").length > n,
      rows.length,
    );
    assert.ok(
      await feed.evaluate(
        (el) => el.scrollTop + el.clientHeight < el.scrollHeight - 12,
      ),
    );
    await snap("reading");
    await p.locator(".latest").tap();

    await p.locator(".fold").waitFor({ timeout: 30000 });
    await p.waitForTimeout(5200);
    assert.equal(await p.locator("nav").isVisible(), false);
    const final = await feed.locator("p").allInnerTexts();
    assert.deepEqual(final.slice(0, rows.length), rows);
    assert.match(final.at(-1), /【切磋/);
    await snap("conclusion");
    console.log(
      "PASS 390x844 HUD, first page held, next, enlarge, live, hold, touch history, resume latest, result retained after 5.2s",
      final.length,
      "rows",
    );
    await p.locator(".fold").tap();
    await p.locator("#pad").waitFor();
    assert.ok(await p.locator("nav").isVisible());
    await visit("market", "白沙鎮");
    await visit("ferry", "石渡");
    await visit("valley", "藥泉谷");
    await p.locator("#compass").tap();
    await p.waitForTimeout(420);
    await snap("contours");
    assert.match(
      await p.locator("#panel").innerText(),
      /東西 60 公尺 · 南北 94 公尺/,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS different village, school, market, ferry, valley and atlas dimensions",
    );
  }
} finally {
  await b.close();
}
