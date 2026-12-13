import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const dir = process.env.PROOF ?? "docs/rc8/";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1280, 800],
  ]) {
    const p = await b.newPage({ viewport: { width, height }, hasTouch: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(40000);
    await p.addInitScript(() => {
      const draw = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (t, ...args) {
        if (t === "聽竹林") window.sawGate = true;
        return draw.call(this, t, ...args);
      };
    });
    const snap = (tag) =>
      p.screenshot({
        path: dir + "portal-" + width + "-" + tag + ".jpg",
        quality: 86,
      });
    const btn = (id) => p.locator('[data-act="' + id + '"]:visible').first();
    const at = (name) =>
      p.locator("#where").filter({ hasText: name }).waitFor();
    await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
    await btn("new").tap();
    await p.fill("#seed", "arrivals");
    await btn("create").tap();
    await at("青溪村");
    await p.waitForTimeout(800);
    await snap("start");
    if (width === 390) {
      const pad = await p.locator("#pad").boundingBox();
      const cdp = await p.context().newCDPSession(p);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: pad.x + pad.width * 0.85, y: pad.y + pad.height * 0.5 },
        ],
      });
      await p.waitForTimeout(1500);
      assert.match(await p.locator("#where").innerText(), /青溪村/);
      await p.waitForFunction(() => window.sawGate);
      await p.waitForTimeout(450);
      await snap("edge");
      await at("聽竹林");
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } else {
      await btn("map").tap();
      await btn("travel:loc.bamboo").tap();
      await at("聽竹林");
    }
    await snap("east");
    for (const id of ["qingxi", "school"]) {
      await btn("map").tap();
      await btn("travel:loc." + id).tap();
      if (id === "qingxi") await at("青溪村");
    }
    await at("雲松武館");
    await btn("npc:npc.master").waitFor();
    await btn("map").tap();
    await p.locator('[data-dest="loc.ridge"] text').tap();
    await btn("halt").tap();
    await btn("halt").waitFor({ state: "hidden" });
    const place = async () =>
      (await p.locator("#where").innerText()).split(" · ")[0];
    const stopped = await place();
    assert.ok(["雲松武館", "青溪村", "白沙鎮", "石渡"].includes(stopped));
    await p.waitForTimeout(1600);
    assert.equal(await place(), stopped);
    if (stopped !== "雲松武館") {
      await btn("map").tap();
      await btn("travel:loc.school").tap();
      await at("雲松武館");
    }
    await btn("map").tap();
    await p.locator('[data-dest="loc.ridge"] text').tap();
    await at("斷霞嶺");
    await btn("npc:npc.ridge").waitFor();
    await snap("ridge");
    assert.deepEqual(errors, []);
    console.log(
      "PASS portal",
      width,
      height,
      width === 390
        ? "joystick to edge, proximity, reverse, south, cancel, four hops"
        : "atlas east, reverse, south, cancel, four hops",
    );
    await p.close();
  }
} finally {
  await b.close();
}
