import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { traveler } from "./story-fixtures.mjs";
import { pack } from "../src/persistence/save.ts";
import { mkdirSync } from "node:fs";
const dir = process.env.PROOF || "/tmp/ink/ui";
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const perf = process.argv.includes("perf");
const p = await b.newPage({ hasTouch: true, deviceScaleFactor: 1 }),
  errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(30000);
const tap = async (id) => {
  await p
    .locator('[data-act="' + id + '"]:visible')
    .first()
    .tap();
  await p.waitForTimeout(190);
};
const shot = async (name) => {
  const w = p.viewportSize().width;
  await p.screenshot({
    path: dir + "/" + w + "-" + name + ".jpg",
    quality: 92,
  });
  assert(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        Array.from(document.querySelectorAll("article")).every(
          (a) => a.scrollWidth <= a.clientWidth,
        ),
    ),
    w + " " + name,
  );
};
if (perf)
  await p.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype,
      old = proto.drawArrays;
    window.times = [];
    proto.drawArrays = function (...args) {
      if (this.canvas.dataset.backend === "webgl2")
        window.times.push(performance.now());
      return old.apply(this, args);
    };
  });
const sizes = perf
  ? [
      [390, 844],
      [1440, 900],
    ]
  : [
      [360, 800],
      [390, 844],
      [412, 915],
      [768, 1024],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [3440, 1440],
    ];
try {
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  await p.locator("[data-act=new]").waitFor();
  if (!perf)
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(460);
      await shot("開卷");
      const visible = await p.evaluate(() => {
        const el = document.querySelector(".front .chapter");
        const frame = el.parentElement.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        return (
          t.left >= Math.max(0, frame.left) - 1 &&
          t.right <= Math.min(innerWidth, frame.right) + 1
        );
      });
      assert(visible, "篇名完整 " + width);
      if (process.argv.includes("cover")) console.log("PASS title", width);
    }
  if (!process.argv.includes("cover")) {
    const s = traveler();
    s.lastSettledWallMs = Date.now();
    await p.setInputFiles("#file", {
      name: "controlled.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(await pack(s))),
    });
    await p.getByText(/離開/).first().waitFor();
    await tap("close");
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(850);
      if (perf) {
        for (const i of [0, 1, 2]) {
          await tap("settings");
          await p.selectOption("#quality", String(i));
          await tap("close");
          await p.waitForTimeout(900);
          const data = await p.evaluate(async () => {
            const canvas = document.querySelector("[data-backend=webgl2]");
            const start = performance.now();
            window.times = [];
            await new Promise((resolve) => setTimeout(resolve, 5000));
            const frames = window.times.filter(
              (t, i, a) => !i || t - a[i - 1] > 4,
            );
            const gaps = frames
              .slice(1)
              .map((v, j) => v - frames[j])
              .sort((a, b) => a - b);
            return [
              canvas.width,
              canvas.height,
              frames.length,
              +((frames.length * 1000) / (performance.now() - start)).toFixed(
                2,
              ),
              Math.round(gaps[Math.floor(gaps.length * 0.5)]),
              Math.round(gaps[Math.floor(gaps.length * 0.95)]),
            ];
          });
          assert(data[2] > 0);
          console.log(width, height, i, ...data);
        }
        continue;
      }
      await shot("青溪村");
      await tap("bag");
      await shot("人物");
      assert.equal(await p.locator(".slot").count(), 30);
      await p
        .locator(".slots")
        .evaluate((e) => e.scrollIntoView({ block: "center" }));
      await shot("行囊");
      await tap("close");
      await tap("arts");
      await shot("武學");
      await tap("close");
      await tap("map");
      await tap("lens:all");
      assert.equal(await p.locator("[data-dest]").count(), 18);
      assert.equal(await p.locator("[data-edge]").count(), 19);
      await shot("輿圖");
      await tap("close");
      await tap("settings");
      const selected = String(sizes.findIndex(([w]) => w === width) % 3);
      await p.selectOption("#quality", selected);
      await shot("設定");
      await tap("close");
      await tap("settings");
      assert.equal(await p.inputValue("#quality"), selected);
      await tap("close");
      console.log("PASS", width, height, selected);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
