import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const old = process.argv.includes("--before");
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    deviceScaleFactor: 2,
    isMobile: true,
  });
  if (process.argv.includes("--public")) {
    try {
      const r = await p.goto(
        "https://cadence-jameds.github.io/procedural-wuxia-rpg/",
        { timeout: 10000 },
      );
      console.log("public", r.status(), await p.title());
    } catch (e) {
      console.log(e.message.split("\n")[0]);
    }
  }
  await p.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    window.framesSeen = 0;
    window.plates = 0;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (this.canvas === document.querySelector("#scene canvas")) {
        if (
          args.length === 8 &&
          args[6] === this.canvas.width &&
          args[7] === this.canvas.height
        )
          window.framesSeen++;
        if (
          args.length === 2 &&
          image.width >= this.canvas.width &&
          image.height > this.canvas.height * 0.4
        )
          window.plates++;
      }
      return draw.call(this, image, ...args);
    };
  });
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  const tap = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
  await tap("new");
  await p.fill("#seed", "雲水");
  await tap("create");
  await p.locator("#hero").waitFor();
  for (const stage of ["village", "walk", "market"]) {
    if (stage === "walk") {
      await p.keyboard.down("ArrowRight");
      await p.waitForTimeout(1400);
    }
    if (stage === "market") {
      await tap("map");
      await tap("travel:loc.market");
      await p.locator("#where").filter({ hasText: "白沙鎮" }).waitFor();
    }
    await p.waitForTimeout(520);
    await p.screenshot({
      path:
        (process.env.PROOF || "docs/rc9/") +
        (old ? "before-" : "after-") +
        stage +
        ".jpg",
      quality: 89,
      scale: "css",
    });
    if (stage === "walk") await p.keyboard.up("ArrowRight");
    const [frames, layers] = await p.evaluate(() => [
      window.framesSeen,
      window.plates,
    ]);
    console.log(stage, "ground paints", frames, "upper overlays", layers);
    assert.ok(frames > 0);
    assert.equal(layers, old ? frames : 0);
  }
} finally {
  await b.close();
}
