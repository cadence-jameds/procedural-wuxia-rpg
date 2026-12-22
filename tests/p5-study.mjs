import { activateRC2 } from "../src/sim/revision.ts";
const current = process.argv.includes("--rc2");
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { create } from "../src/core/math.ts";
import { expand } from "../src/sim/chronicle.ts";
import { openGates } from "../src/sim/visits.ts";
import { upgrade } from "../src/sim/study.ts";
import { startActivity } from "../src/sim/time.ts";
import { anchor } from "../src/world/world.ts";
import { pack } from "../src/persistence/save.ts";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.PROOF ?? "docs/p5/2/";
try {
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      hasTouch: true,
    });
    p.setDefaultTimeout(9000);
    p.on("dialog", (d) => d.accept());
    const act = async (id) => {
      await p
        .locator('[data-act="' + id + '"]:visible')
        .first()
        .tap();
      await p.waitForTimeout(350);
    };
    for (const locationId of ["loc.valley", "loc.school"]) {
      const s = upgrade(
        openGates(expand(create("秋水", "春雪", Date.now() - 28800000))),
      );
      if (current) activateRC2(s);
      Object.assign(s.player, { locationId, ...anchor(locationId) });
      const a = s.player.arts["art.palm"];
      if (locationId === "loc.valley") startActivity(s, "art.palm");
      else {
        a.level = 10;
        s.book.study.potential = 12;
      }
      await p.goto(process.env.QINGXI_URL ?? "http://localhost:4173/");
      await p.locator("#cover").waitFor();
      await p.setInputFiles("#file", {
        name: "sample.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.getByText(/離開/).first().waitFor();
      await act("close");
      if (locationId === "loc.valley") {
        await act("arts");
        assert.match(
          await p.locator("#panel").innerText(),
          current ? /19 級/ : /28 級/,
        );
        if (current) {
          await act("manual:3");
          assert.match(await p.locator("#panel").innerText(), /263.74314/);
        }
        await p.screenshot({ path: dir + width + "-study.jpg" });
      } else {
        await act("npc:npc.master");
        await p
          .locator('[data-act="lesson:up.art.palm"]')
          .scrollIntoViewIfNeeded();
        await p.screenshot({ path: dir + width + "-lesson.jpg" });
        await act("lesson:up.art.palm");
        assert.match(await p.locator("#panel").innerText(), /潛能 0/);
        await act("close");
        await act("arts");
        assert.match(await p.locator("#panel").innerText(), /11 級/);
      }
      assert.ok(
        await p.evaluate(
          () =>
            document.querySelector("article").scrollWidth <=
            document.querySelector("article").clientWidth,
        ),
      );
      console.log("PASS", width, locationId);
    }
    await p.close();
  }
} finally {
  await browser.close();
}
