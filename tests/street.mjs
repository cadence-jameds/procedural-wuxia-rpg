import { areas } from "../src/world/regions.ts";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { allPlaces } from "../src/content/north.ts";
const proof = process.env.PROOF ?? "docs/rc5/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  p.setDefaultTimeout(16000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
  const snap = (file) =>
    p.screenshot({ path: proof + file + ".jpg", quality: 88 });
  // Observe labels on the real overlay, without changing the game clock or save.
  await p.addInitScript(() => {
    window.villager = new Set();
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (
      text,
      x,
      y,
      ...args
    ) {
      draw.call(this, text, x, y, ...args);
      if (text === "青溪村民")
        window.villager.add([Math.round(x), Math.round(y)].join());
      if (text === "挑夫・問路") window.porter = [x, y];
    };
  });
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  await tap("new");
  await p.fill("#seed", "street-check");
  await tap("create");
  await p.locator("#hero").waitFor();
  await p.waitForFunction(() => window.villager.size >= 5);
  await snap("street-start");
  await p.waitForFunction(() => window.porter);
  await snap("street-stop");
  const [x, y] = await p.evaluate(() => window.porter);
  await p.touchscreen.tap(x, y);
  await p.locator("#bar h2").filter({ hasText: "挑夫" }).waitFor();
  await snap("directions");
  console.log(
    "PASS villager screen positions",
    await p.evaluate(() => window.villager.size),
    "porter tap",
    x,
    y,
  );
  await tap("travel:loc.school");
  await p.locator("#where").filter({ hasText: "雲松武館" }).waitFor();
  await p.locator('[data-act="npc:npc.master"]').waitFor();
  await p.locator("#compass").tap();
  await p.locator('[data-dest="loc.market"] text').tap();
  await p.locator("#where").filter({ hasText: "白沙鎮" }).waitFor();
  await p.locator("#compass").tap();
  await snap("people");
  await tap("locate:npc.crane");
  await tap("approach:npc.crane");
  await p.locator('[data-act="npc:npc.crane"]').waitFor();
  console.log("PASS locate and approach crane");
  for (const l of allPlaces) {
    await p.locator("#compass").tap();
    const { width, depth } = areas[l.id];
    const label = p.locator('[data-dest="' + l.id + '"] text');
    await label.waitFor();
    const start = performance.now();
    await label.tap();

    await p.locator("#where").filter({ hasText: l.name }).waitFor();
    await p.locator('[data-act="npc:' + l.npcIds[0] + '"]').waitFor();
    assert.equal(await p.locator('[data-act="halt"]').isVisible(), false);
    const timeToNPC = Math.round(performance.now() - start);
    await p.locator("#compass").tap();
    assert.ok(
      (await p.locator("#panel").innerText()).includes(
        "東西 " + width + " 公尺 · 南北 " + depth + " 公尺",
      ),
    );
    console.log("PASS dimensions", l.name, width, depth);
    await snap(l.id);
    await tap("close");
    console.log("PASS", l.name, "tap to NPC visible (ms)", timeToNPC);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
