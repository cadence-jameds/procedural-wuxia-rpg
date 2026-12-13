import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { traveler, arrive } from "./story-fixtures.mjs";
import { sites } from "../src/content/gates.ts";
import { pack } from "../src/persistence/save.ts";
import { anchor } from "../src/world/world.ts";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const mode = process.argv[2] ?? "atlas";
try {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [3440, 1440],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width === 390,
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
    const tap = async (id) => {
      await act(id).tap();
      await p.waitForTimeout(240);
    };
    const shot = async (name) => {
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            (!document.querySelector("article") ||
              document.querySelector("article").scrollWidth <=
                document.querySelector("article").clientWidth),
        ),
      );
      await p.screenshot({
        path: "docs/p5/rc2/" + width + "-" + name + ".jpg",
        quality: 90,
      });
    };
    async function load(s) {
      s.lastSettledWallMs = Date.now();
      await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
      await act("new").waitFor();
      await p.setInputFiles("#file", {
        name: "game.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.getByText(/離開/).first().waitFor();
      await tap("close");
    }
    try {
      const s = traveler();
      if (mode === "atlas") {
        await load(s);
        await tap("map");
        assert.equal(await p.locator(".roads .unknown").count(), 9);
        await shot("unknown");
        s.book.gates.seen = sites.map((t) => t.id);
        arrive(s, sites[8], anchor(sites[8].id));
        await load(s);
        await tap("map");
        assert.equal(await p.locator(".roads path").count(), 19);
        await shot("atlas");
        await p.locator('[data-dest="loc.tidewild"] text').tap();
        await act("halt").waitFor();
        await act("map").tap();
        const gold = p.locator(".roads .chosen");
        await gold.first().waitFor({ state: "attached" });
        const n = await gold.count();
        assert.ok(n >= 6);
        await shot("route");
        await p.waitForFunction(
          (n) => document.querySelectorAll(".roads .chosen").length < n,
          n,
        );
        await p
          .locator("#where")
          .filter({ hasText: "怒濤崖" })
          .waitFor({ timeout: 40000 });
        await gold.first().waitFor({ state: "detached" });
        assert.ok(
          (await p.locator(".atlasKey").first().innerText()).includes("怒濤崖"),
        );
      }
      // modes
      assert.deepEqual(errors, []);
      console.log("PASS", mode, width, height);
    } catch (e) {
      console.log(await p.locator("body").innerText(), errors);
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await b.close();
}
