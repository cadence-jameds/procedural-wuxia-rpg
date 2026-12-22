import { chromium } from "playwright-core";
import { traveler, arrive } from "./story-fixtures.mjs";
import { allPlaces, sites } from "../src/content/gates.ts";
import { anchor } from "../src/world/world.ts";
import { pack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
const dir = process.env.PROOF || "/tmp/ink/after",
  url = process.env.QINGXI_URL || "http://localhost:4173/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  hasTouch: true,
});
const tap = (id) =>
  p
    .locator('[data-act="' + id + '"]:visible')
    .first()
    .evaluate((el) => el.click());
p.on("dialog", (d) => d.accept());
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(30000);
const epoch = Date.UTC(2027, 0, 1);
await p.clock.install({ time: new Date(epoch) });
await p.clock.pauseAt(new Date(epoch + 1000));
try {
  for (const q of allPlaces) {
    const name = q.id.slice(4);
    if (process.argv[2] && !process.argv.slice(2).includes(name)) continue;
    const s = traveler(),
      t = sites.find((t) => t.id === q.id);
    if (t) arrive(s, t, anchor(t.id));
    else Object.assign(s.player, anchor(q.id), { locationId: q.id });
    await p.goto(url);
    await p.clock.runFor(160);
    await p.locator("[data-act=new]").waitFor();
    if (!process.argv[2] && name === "qingxi")
      await p.screenshot({ path: dir + "/home.jpg", quality: 94 });
    s.lastSettledWallMs = await p.evaluate(() => Date.now());
    await p.setInputFiles("#file", {
      name: "art.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(await pack(s))),
    });
    await p.getByText(/離開/).first().waitFor();
    await tap("close");
    await p.clock.runFor(64);
    await p.locator("#where").filter({ hasText: q.name }).waitFor();
    for (const [width, height] of process.env.PHONE
      ? [
          [390, 844],
          [1440, 900],
        ]
      : [[1440, 900]]) {
      await p.setViewportSize({ width, height });
      await p.clock.runFor(144);
      await p.screenshot({
        path: dir + "/" + name + "-" + width + ".jpg",
        quality: 94,
      });
    }
    console.log(q.name);
    // Each location is a fresh import. No carry-over of the previous view.
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(errors, (await p.locator("body").innerText()).slice(0, 350));
  throw e;
} finally {
  await b.close();
}
