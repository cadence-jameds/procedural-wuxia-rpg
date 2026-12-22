import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { begin, at } from "../tools/rc2-model.mjs";
import { duties } from "../src/sim/duties.ts";
import { wander } from "../src/sim/roaming.ts";
import { pack } from "../src/persistence/save.ts";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
try {
  for (const [width, height, field] of [
    [390, 844],
    [1440, 900],
    [360, 800],
    [412, 915],
    [768, 1024],
    [1366, 768],
    [1920, 1080],
    [3440, 1440],
    [390, 844, 1],
  ].filter((x) => !process.env.FIELD || x.length === 3)) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width < 500,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    p.setDefaultTimeout(5500);
    await p.goto(process.env.QINGXI_URL ?? "http://localhost:4173");
    await p.locator("#cover").waitFor();
    const s = begin(0),
      f = s.book.river.halls[0],
      v = f.path;
    f.credit = f.total = 3400;
    f.support = 65;
    Object.assign(v, { approval: 2, missions: 2, fame: 7 });
    if (field) {
      at(s, "loc.valley");
      s.book.river.errand = "wild.n7";
    } else {
      duties(s, "take", "0");
      at(s, v.work.who);
    }
    s.lastSettledWallMs = Date.now();
    const a = async (k) => {
      await p.waitForTimeout(280);
      await p.locator(`[data-act="${k}"]:visible`).first().tap();
    };
    const shot = async (k) => {
      await p.waitForTimeout(350);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({
        path: (process.env.PROOF ?? "/tmp/") + width + "-rc2-" + k + ".jpg",
        quality: 90,
      });
    };
    try {
      await p.setInputFiles("#file", {
        name: "visit.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.getByText(/離開/).first().waitFor();
      await a("close");
      if (field) {
        await shot("wild");
        const z = wander(s).find((x) => x.id === "wild.n7"),
          S = Math.min(width / 11.8, height / 16);
        await p.touchscreen.tap(
          width / 2 + ((z.xMm - s.player.xMm) * S) / 1000,
          height * 0.53 + ((z.zMm - s.player.zMm) * 0.68 * S) / 1000 - 0.65 * S,
        );
        await p.locator('[data-act="do:hunt:wild.n7"]').waitFor();
        await p
          .getByText(/懸榜所尋 · 尚無勝績/)
          .first()
          .waitFor();
        await shot("visit");
      } else {
        for (const k of ["bag", "river:home", "river:hall:0", "river:jobs:0"])
          await a(k);
        await shot("job");
        await a("do:deliver");
        await p
          .getByText(/晉為外門/)
          .first()
          .waitFor();
        await shot("rank");
        await a("river:hall:0");
        await a("do:mentor:p5.tidehall.host");
        await a("river:legacy:0");
        await a("do:study:p5.tidehall.host:art.j00");
        await p
          .getByText(/請教浮舟掌，耗潛能/)
          .first()
          .waitFor();
        await shot("study");
      }
      assert.deepEqual(errors, []);
      console.log("PASS", width, field ? "wild" : "school");
      await p.close();
    } catch (e) {
      console.log(errors, (await p.locator("body").innerText()).slice(0, 600));
      throw e;
    }
  }
} finally {
  await b.close();
}
