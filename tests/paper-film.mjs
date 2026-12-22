// Live, unmodified production client. Instrument only the position of the player's compass arrow.
import { bendAt, groundY } from "../src/world/relief.ts";
import { step } from "../src/sim/game.ts";
import { chromium } from "playwright-core";
import { traveler, arrive } from "./story-fixtures.mjs";
import { sample } from "../tools/rc4-arena.mjs";
import { kit } from "../src/sim/tonic.ts";
import { sites } from "../src/content/gates.ts";
import { anchor } from "../src/world/world.ts";
import { atlas } from "../src/world/regions.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
import { mkdirSync, renameSync } from "node:fs";
const dir = process.env.PROOF || "/tmp/ink";
for (const d of ["film", "ui"]) mkdirSync(dir + "/" + d, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const list = [
  "qingxi",
  "bamboo",
  "market",
  "ridge",
  "tidewild",
  "tide",
  "reed",
  "plum",
  "atlas",
  "evening",
];
try {
  for (const [index, k] of list.entries()) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(k)) continue;
    const id = "loc." + (index === 8 ? "qingxi" : index === 9 ? "market" : k),
      battle = index >= 5 && index <= 7;
    const name = String(index + 1).padStart(2, "0") + "-" + k;
    const s = battle
      ? sample(index + 3, [2, 3, 1][index - 5], "C", 80, index - 5)
      : traveler();
    if (battle) {
      kit(s).speed = 1;
      const probe = structuredClone(s),
        hits = [];
      while (probe.activeCombat)
        for (const e of step(probe).events)
          if (
            e.type === "HitResolved" &&
            e.actorId === "actor.player" &&
            e.detail?.includes("迸發")
          )
            hits.push([e.tick, e.moveId]);
      console.log(name, "預檢", hits);
      assert(hits.length > 0);
    } else {
      const t = sites.find((t) => t.id === id);
      if (t) arrive(s, t, anchor(id));
      else Object.assign(s.player, anchor(id), { locationId: id });
      if (index === 3) s.player.zMm += 6100;
      if (index === 0) s.player.zMm += 3200;
      if (index === 2) s.activeTick = 6700;
      if (index === 9) s.activeTick = 17920;
    }
    const size = { width: 1024, height: 640 },
      ctx = await b.newContext({
        viewport: size,
        recordVideo: { dir: dir + "/film", size },
      });
    const p = await ctx.newPage(),
      errors = [];
    p.setDefaultTimeout(35000);
    p.on("dialog", (d) => d.accept());
    p.on("pageerror", (e) => errors.push(e.message));
    const wait = (n) => p.waitForTimeout(n),
      tap = (id) =>
        p
          .locator('[data-act="' + id + '"]:visible')
          .first()
          .click();
    const snap = async (label) => {
      await wait(300);
      await p.screenshot({
        path: dir + "/ui/" + name + "-" + label + ".jpg",
        quality: 94,
      });
      console.log(name, label, await p.evaluate(() => window.coords));
    };
    try {
      if (!battle)
        await p.addInitScript((radius) => {
          const proto = CanvasRenderingContext2D.prototype,
            orig = proto.translate;
          proto.translate = function (x, y) {
            if (this.canvas.closest("#compass"))
              window.coords = [
                ((x - 120) * radius) / 103,
                ((y - 120) * radius) / 103,
              ];
            return orig.call(this, x, y);
          };
        }, atlas[id].radius);
      await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
      await p.locator("[data-act=new]").waitFor();
      s.lastSettledWallMs = Date.now();
      const save = await pack(s);
      await unpack(save);
      await p.setInputFiles("#file", {
        name: "controlled.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(save)),
      });
      await p.getByText(/離開/).first().waitFor();
      await tap("close");
      async function walk(z, label) {
        const up = (await p.evaluate(() => window.coords[1])) > z,
          key = up ? "ArrowUp" : "ArrowDown";
        await p.keyboard.down(key);
        try {
          await p.waitForFunction(
            ([z, up]) => (up ? window.coords[1] <= z : window.coords[1] >= z),
            [z, up],
          );
        } finally {
          await p.keyboard.up(key);
        }
        await snap(label);
      }
      await wait(500);
      if (battle) {
        await snap("交鋒");
        await wait(1500);
        await snap("出招");
        await p.locator("#log .fold").waitFor({ timeout: 130000 });
        await tap("log");
        await p
          .getByText(/交手結算/)
          .first()
          .waitFor();
        await snap("戰果");
        console.log(
          (await p.locator("#panel").innerText())
            .slice(0, 96)
            .replaceAll("\n", " "),
        );
      } else if (index === 0) {
        await snap("柳岸");
        await walk(-4.15, "橋上");
        await walk(-8, "過橋");
        await walk(2, "回望");
      } else if (index === 3 && process.env.CLIMB) {
        await snap("遠望");
        await walk(-2.1, "入山");
        for (const z of [
          -4, -6, -8, -10, -12, -14, -17, -14, -12, -10, -8, -6, -4,
        ]) {
          const x = bendAt("ridge", z);
          const [px, pz] = await p.evaluate(() => window.coords);
          await p.mouse.click(
            512 + (x - px) * 40,
            640 * 0.41 +
              40 * (groundY("ridge", x, z) - groundY("ridge", px, pz)),
          );
          await wait(650);
          await p
            .locator("#actions [data-act=halt]")
            .waitFor({ state: "hidden" });
          await wait(450);
          const [u, v] = await p.evaluate(() => window.coords);
          console.log("循階", x, z, u, v);
          assert(Math.hypot(x - u, z - v) < 0.45);
          if (z === -17 || z === -8) await snap(z === -17 ? "觀雲亭" : "平台");
        }
        await walk(5, "下山");
      } else if (index === 3) {
        await snap("遠望");
        for (const [z, l] of [
          [2, "近山"],
          [-0.8, "山腳"],
          [-4, "棧道"],
          [-8.3, "山腰"],
          [-12.4, "登高"],
          [-16.9, "觀景台"],
          [5, "折返"],
        ])
          await walk(z, l);
      } else if (index === 8) {
        await tap("map");
        await tap("lens:all");
        await snap("輿圖");
        await tap("lens:in");
        await snap("放大");
        await tap("lens:all");
        await p.locator('[data-dest="loc.ridge"] text').click();
        await p.locator('#route [data-act="travel:loc.ridge"]').click();
        // Reopen as soon as the travel control appears. On a busy software
        // renderer waiting for a second layout can miss a complete leg.
        await p.waitForFunction(() => {
          if (!document.querySelector("#actions [data-act=halt]")) return false;
          document.querySelector("#where").click();
          return true;
        });
        await p
          .locator(".atlas .chosen")
          .first()
          .waitFor({ state: "attached" });
        await p.screenshot({
          path: dir + "/ui/" + name + "-引路.jpg",
          quality: 94,
        });
        const arrows = await p.locator(".atlas .chosen").count();
        assert(arrows > 0);
        console.log(name, "引路", arrows);
        await wait(900);
        await tap("close");
        await p
          .locator("#where")
          .filter({ hasText: "斷霞嶺" })
          .waitFor({ timeout: 120000 });
        await snap("抵達");
      } else if (index === 9) {
        await snap("黃昏");
        await p.locator("#where").filter({ hasText: "夜" }).waitFor();
        await wait(1700);
        await snap("入夜");
      } else {
        await snap(index === 2 ? "白晝" : "初見");
        await walk(index === 2 ? -2 : -4, "近景");
        await wait(1000);
        await walk(2, "返回");
        await wait(1200);
      }
      await wait(850);
      assert.deepEqual(errors, []);
    } catch (e) {
      console.error(
        name,
        errors,
        (await p.locator("body").innerText()).slice(-240),
        await p.evaluate(() => window.coords),
      );
      throw e;
    } finally {
      const v = p.video();
      await ctx.close();
      renameSync(await v.path(), dir + "/film/" + name + ".webm");
    }
  }
} finally {
  await b.close();
}
