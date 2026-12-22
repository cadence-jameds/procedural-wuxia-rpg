import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { traveler, arrive } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { sites } from "../src/content/gates.ts";
import { pack } from "../src/persistence/save.ts";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const before = process.argv.includes("--before");
try {
  for (const [width, height] of before
    ? [[1440, 900]]
    : [
        [1440, 900],
        [1280, 720],
        [3440, 1440],
        [820, 1180],
      ]) {
    const p = await b.newPage({ viewport: { width, height } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    const click = async (id) => {
      await p.waitForTimeout(300);
      await p
        .locator('[data-act="' + id + '"]:visible')
        .first()
        .click();
    };
    await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
    await p.locator('[data-act="new"]').waitFor();
    const s = activateRC2(traveler()),
      t = sites.find((t) => t.code === "plumwild");
    arrive(s, t);
    s.lastSettledWallMs = Date.now();
    await p.setInputFiles("#file", {
      name: "trial.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(await pack(s))),
    });
    await p.getByText(/離開/).first().waitFor();
    await click("close");
    await click("npc:" + t.npcIds[1]);
    await click("battle:spar");
    await p.locator("#game.duel #enemy").waitFor();
    await p.waitForTimeout(1500);
    const snap = (tag) =>
      p.screenshot({
        path: (process.env.PROOF || "/tmp/") + width + "-" + tag + ".jpg",
        quality: 91,
      });
    const measure = () =>
      p.locator("#log div").evaluate((el) => ({
        width: el.clientWidth,
        height: el.clientHeight,
        font: parseFloat(getComputedStyle(el).fontSize),
        lines: Math.floor(
          el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
        ),
        rows: el.children.length,
      }));
    const m = await measure();
    console.log(width, height, m);
    await snap(before ? "old" : "spar");
    if (before) break;
    assert.ok(m.lines >= 5 && m.font >= 18 && m.rows >= 2);
    await p.locator("#log .pace").click();
    await p.locator("#log .larger").click();
    assert.ok((await measure()).height > m.height);
    await p.locator("#log .latest").click();
    await p.locator("#log .fold").waitFor({ timeout: 45000 });
    assert.ok(
      await p.evaluate(() => {
        const toast = document.querySelector("#toast").getBoundingClientRect();
        const log = document.querySelector("#log").getBoundingClientRect();
        return (
          toast.bottom <= log.top &&
          log.bottom <=
            document.querySelector("nav").getBoundingClientRect().top
        );
      }),
    );
    await snap("read");
    await p.locator("#log .fold").click();
    await click("bag");
    await p.locator(".slot").first().waitFor();
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
