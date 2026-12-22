import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { sites } from "../src/content/gates.ts";
import { loc } from "../src/content/data.ts";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.PROOF || "docs/p5/1/";
try {
  for (const [width, height] of process.env.DESKTOP
    ? [[1440, 900]]
    : [[390, 844]]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width === 390,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(16000);
    const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
    const tap = async (id) => {
      await act(id).tap();
      await p.waitForTimeout(200);
    };
    const shot = (name) =>
      p.screenshot({ path: dir + width + "-" + name + ".jpg", quality: 86 });
    const travel = async (id) => {
      await tap("map");
      await p.locator('[data-dest="' + id + '"] text').tap();
      await tap("travel:" + id);
      await p.locator("#where").filter({ hasText: loc[id].name }).waitFor();
      await act("halt").waitFor({ state: "hidden" });
      await p.waitForTimeout(350);
    };
    try {
      await p.goto("http://localhost:4173/");
      await shot("title");
      await tap("new");
      await p.fill("#seed", "初霽");
      await tap("create");
      await p.locator("#hero").waitFor();
      await tap("log");
      await tap("visits");
      await shot("visits");
      await tap("close");
      await tap("close");
      for (const t of sites) {
        if (!t.stage) await travel(t.from);
        await travel(t.id);
        await p.waitForTimeout(650);
        await shot(t.code);
        if (t.stage === 0) {
          await tap("map");
          await shot("map-" + t.code);
          await tap("chart:1");
          await tap("pins");
          await act("pins").filter({ hasText: "顯示" }).waitFor();
          await tap("pins");
          await tap("close");
        }
        if (process.env.FULL || !t.i) {
          for (const id of t.npcIds) {
            await tap("npc:" + id);
            if (await act("approach:" + id).isVisible()) {
              await tap("approach:" + id);
              await act("halt").waitFor({ state: "hidden" });
              await tap("npc:" + id);
            }
            await p.locator("#panel").getByText(/「/).first().waitFor();
            await tap("close");
          }
          for (const r of t.relics) {
            await tap("map");
            await tap("chart:1");
            await tap("find:" + r.id);
            if (
              !(await p
                .locator("#panel")
                .getByText(r.text, { exact: false })
                .count())
            ) {
              await act("halt").waitFor({ state: "hidden" });
              await tap("find:" + r.id);
            }
            await p
              .locator("#panel")
              .getByText(r.text, { exact: false })
              .first()
              .waitFor();
            if (r === t.relics[2])
              await p
                .locator("#panel")
                .getByText(/已查 3\/3/)
                .first()
                .waitFor();
            await tap("close");
            if (await act("close").isVisible()) await tap("close");
          }
        }
        console.log(
          "PASS",
          width,
          t.name,
          process.env.FULL || !t.i ? "2 NPC 3 clues" : "arrival",
        );
        if (t.stage === 2) {
          await travel("loc.qingxi");
          console.log("PASS return", t.clan.name);
        }
      }
      await tap("pause");
      await tap("home");
      await p.reload();
      await tap("continue");
      await tap("close");
      await tap("log");
      await tap("visits");
      assert.equal(
        (await p.locator("#panel").innerText()).match(/已查 3\/3/g)?.length,
        process.env.FULL ? 9 : 1,
      );
      await shot("records");
      assert.deepEqual(errors, []);
      console.log("PASS", width, "persisted");
    } catch (e) {
      await shot("failure");
      console.log(errors);
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await b.close();
}
