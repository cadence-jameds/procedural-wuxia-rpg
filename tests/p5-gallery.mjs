// Capture the local build. Each save starts at a normally reachable arrival point.
import { chromium } from "playwright-core";
import { sites } from "../src/content/gates.ts";
import { traveler, arrive } from "./story-fixtures.mjs";
import { anchor } from "../src/world/world.ts";
import { pack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.PROOF ?? "docs/p5/3/";
const p = await b.newPage({
  hasTouch: true,
  viewport: { width: 390, height: 844 },
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (d) => d.accept());
const tap = (id) =>
  p
    .locator('[data-act="' + id + '"]:visible')
    .first()
    .tap();
try {
  await p.goto(process.env.QINGXI_URL ?? "http://localhost:4173/");
  await p.locator("#cover").waitFor();
  for (const t of sites) {
    const s = traveler();
    arrive(s, t, anchor(t.id));
    s.lastSettledWallMs = Date.now();
    await p.setInputFiles("#file", {
      name: "site.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(await pack(s))),
    });
    await p.getByText(/離開/).first().waitFor();
    await tap("close");
    await p.locator("#where").filter({ hasText: t.name }).waitFor();
    for (const [width, height] of [
      [390, 844],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(630);
      await p.screenshot({
        path: dir + "plate-" + width + "-" + t.code + ".jpg",
        quality: 87,
      });
    }
    console.log("PASS", t.name, "390 + 1440");
    await tap("pause");
    await tap("home");
    await p.locator("#cover").waitFor();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
