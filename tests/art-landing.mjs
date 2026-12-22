// Exercise a real point on the rising path. Compare the static world layer
// after a cold offline reload, allowing for subpixel cache resampling.
import { chromium } from "playwright-core";
import { traveler } from "./story-fixtures.mjs";
import { anchor } from "../src/world/world.ts";
import { groundY } from "../src/world/relief.ts";
import { pack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 900 },
    hasTouch: true,
  });
  p.setDefaultTimeout(30000);
  p.on("dialog", (d) => d.accept());
  const click = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
  const image = async (name) => {
    await p.waitForTimeout(1250);
    await p.screenshot({
      path: (process.env.PROOF || "/tmp/ink/ui/") + name + ".jpg",
      quality: 92,
    });
    return p.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 160;
      c.height = 112;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(document.querySelector("#scene canvas"), 0, 0, 160, 112);
      return [...g.getImageData(0, 0, 160, 112).data].filter(
        (_, i) => i % 4 === 1,
      );
    });
  };
  const s = traveler(),
    a = anchor("loc.ridge");
  Object.assign(s.player, a, { locationId: "loc.ridge" });
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  await p.locator("[data-act=new]").waitFor();
  s.lastSettledWallMs = Date.now();
  await p.setInputFiles("#file", {
    name: "ridge.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(await pack(s))),
  });
  await p.getByText(/離開/).first().waitFor();
  await click("close");
  const foot = await image("山腳觸控前");
  const scale = 900 / 16,
    z = -5.6,
    py = 900 - 190 - scale * 5.1 + scale * groundY("ridge", 0, z);
  await p.touchscreen.tap(640, py);
  await p.waitForTimeout(2500);
  await p.locator("#actions [data-act=halt]").waitFor({ state: "hidden" });
  const slope = await image("觸控上坡");
  await click("pause");
  await click("home");
  await p.locator("[data-act=continue]").waitFor();
  await p.context().setOffline(true);
  await p.reload();
  await click("continue");
  await p.getByText(/離開/).first().waitFor();
  await click("close");
  const reload = await image("離線再入山坡");
  const pos = await p.evaluate(
    () =>
      new Promise((ok, fail) => {
        const req = indexedDB.open("qingxi-v1");
        req.onsuccess = () => {
          const db = req.result,
            q = db.transaction("book").objectStore("book").get("current");
          q.onsuccess = () => {
            const { xMm, zMm, locationId } = q.result.payload.player;
            db.close();
            ok([locationId, xMm, zMm]);
          };
          q.onerror = () => fail(q.error);
        };
        req.onerror = () => fail(req.error);
      }),
  );
  const diff = (a) =>
    a.reduce((d, x, i) => d + Math.abs(x - slope[i]), 0) / a.length;
  console.log({
    py,
    pos,
    deltaZmm: pos[2] - a.zMm,
    travelDiff: diff(foot),
    reloadDiff: diff(reload),
  });
  assert.equal(pos[0], "loc.ridge");
  assert.equal(pos[1], a.xMm);
  assert(Math.abs(pos[2] - a.zMm - z * 1000) < 35);
  assert(diff(foot) > 10 && diff(reload) < 6);
} finally {
  await b.close();
}
