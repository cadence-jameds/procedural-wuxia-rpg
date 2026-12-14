import { bag } from "../src/core/math.ts";
import { give } from "../src/sim/inventory.ts";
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
        path:
          (process.env.PROOF ?? "docs/p5/rc3/") + width + "-" + name + ".jpg",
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
        await tap("travel:loc.tidewild");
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
          (await p.locator(".mapAside .atlasKey").first().innerText()).includes(
            "怒濤崖",
          ),
        );
      }
      if (mode === "trial") {
        for (const t of sites.filter((t) => t.stage === 2)) {
          arrive(s, t);
          await load(s);
          await tap("npc:" + t.npcIds[1]);
          await tap("battle:spar");
          await act("retreat").waitFor();
          assert.equal(
            await p.locator("#enemy meter.hp").getAttribute("max"),
            { tidewild: "290", reedwild: "275", plumwild: "355" }[t.code],
          );
          await p.waitForTimeout(950);
          await shot(t.code);
          await act("retreat").waitFor({ state: "hidden", timeout: 45000 });
        }
      }
      if (mode === "pace") {
        Object.assign(s.player, anchor("loc.valley"), {
          locationId: "loc.valley",
        });
        s.player.arts["art.palm"].level = 10;
        await load(s);
        await tap("arts");
        await tap("manual:3");
        const panel = p.locator("#panel");
        assert.match(await panel.innerText(), /深修倍率 65%/);
        await tap("train:art.palm");
        await tap("arts");
        await panel
          .getByText(/深修倍率 65%/)
          .first()
          .waitFor();
        assert.match(await panel.innerText(), /0.15834/);
        await shot("pace");
        await panel.locator('[data-act="stop"]').tap();
      }
      if (mode === "bag") {
        if (width === 390) {
          await load(s);
          await tap("bag");
          assert.equal(await p.locator(".slot").count(), 30);
          assert.equal(await p.locator("button.slot").count(), 0);
          await shot("empty");
        }
        s.player.arts["art.sword"] = { level: 1, xp: 0 };
        const ids = ["herb", "sword", "coat", "jade", "sash", "sword"];
        for (const id of ids) give(s, "item." + id, id === "herb" ? 21 : 1);
        const items = bag(s).items;
        items[6].instanceId = "inst.second:sword";
        await load(s);
        await tap("bag");
        const cells = p.locator(".slots");
        assert.equal(await cells.locator(".slot").count(), 30);
        assert.equal(await cells.locator("button").count(), 7);
        const layout = () =>
          cells.evaluate((el) => [
            getComputedStyle(el).gridTemplateColumns.split(" ").length,
            el.firstChild.getBoundingClientRect().width,
          ]);
        const [cols, w] = await layout();
        assert.equal(cols, width === 390 ? 5 : 6);
        assert.ok(w >= 44);
        await shot("bag");
        const select = (i) => tap("slot:" + items[i].instanceId),
          wear = (i) => tap("wear:" + items[i].instanceId);
        await select(0);
        assert.match(await p.locator(".picked").innerText(), /青葉草 × 20/);
        await select(3);
        await shot("selected");
        await wear(3);
        await select(2);
        await wear(2);
        await select(6);
        await wear(6);
        await act("slot:" + items[6].instanceId)
          .locator("b")
          .waitFor();
        assert.equal(
          await act("slot:" + items[2].instanceId)
            .locator("b")
            .count(),
          0,
        );
        await shot("equipped");
        await wear(6);
        await tap("close");
        await tap("npc:npc.villager");
        await tap("shop");
        await tap("buy:item.sword");
        await tap("sell:" + items[6].instanceId);
        await act("sell:" + items[6].instanceId).waitFor({ state: "hidden" });
        await tap("close");
        await tap("bag");
        assert.equal(await cells.locator('[aria-pressed="true"]').count(), 0);
        assert.equal(await cells.locator("button").count(), 7);
        if (width === 390) {
          while (bag(s).items.length < 30) give(s, "item.sword", 1);
          await load(s);
          await tap("bag");
          assert.equal(await cells.locator("button").count(), 30);
          await shot("full");
          await p.setViewportSize({ width: 260, height: 640 });
          await p.waitForTimeout(300);
          const [count, size] = await layout();
          assert.ok(count < 5 && size >= 44);
          await shot("narrow");
        }
      }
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
