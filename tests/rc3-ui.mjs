import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { traveler } from "./story-fixtures.mjs";
import { sites } from "../src/content/gates.ts";
import { activateRC2 } from "../src/sim/revision.ts";
import { give } from "../src/sim/inventory.ts";
import { pack } from "../src/persistence/save.ts";
const dir = process.env.PROOF ?? "/tmp/rc3/ui/";
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ hasTouch: true }),
  errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(12000);
const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
const wait = (ms) => p.waitForTimeout(ms);
const tap = async (id) => {
  await act(id).tap();
  await wait(140);
};
const shot = async (name) => {
  const w = p.viewportSize().width;
  await p.screenshot({ path: dir + w + "-" + name + ".jpg", quality: 92 });
  assert.ok(
    await p.evaluate(() => {
      const a = document.querySelector("article");
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        a.scrollWidth <= a.clientWidth
      );
    }),
    w + " " + name,
  );
};
const page = () => p.locator("#panel").innerText();
try {
  const s = activateRC2(traveler());
  for (const t of sites) {
    s.book.gates.seen.push(t.id);
    s.book.gates.found.push(...t.relics.map((r) => r.id));
    const key = "p5." + t.code;
    for (const l of ["accepted", "proof", "done"]) s.book.stories[l].push(key);
    if (t.stage !== 2) s.book.stories.choices[key] = t.stage + 1;
  }
  s.player.arts["art.sword"] = { level: 1, xp: 0 };
  for (const item of ["coat", "herb", "sword", "jade", "sash"])
    give(s, "item." + item, 1);
  s.lastSettledWallMs = Date.now();
  await p.goto("http://localhost:4173/");
  await act("new").waitFor();
  await p.setInputFiles("#file", {
    name: "rc2.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(await pack(s))),
  });
  await p.getByText(/離開/).first().waitFor();
  await tap("close");
  await wait(2500);
  for (const [width, height] of [
    [390, 844],
    [360, 800],
    [430, 932],
    [820, 1180],
    [1440, 900],
    [1920, 1080],
    [3440, 1440],
  ]) {
    await p.setViewportSize({ width, height });
    const full = width === 390 || width === 1440;
    await wait(200);
    await shot("explore");
    await tap("map");
    const svg = p.locator("svg.atlas"),
      view = () => svg.getAttribute("viewBox");
    assert.equal(await svg.locator("[data-dest]").count(), 18);
    assert.equal(await svg.locator("[data-edge]").count(), 19);
    await shot("atlas");
    if (full) {
      const initial = await view();
      const box = await svg.boundingBox(),
        x = Math.round(box.x + box.width / 2),
        y = Math.round(box.y + box.height / 2);
      await p.mouse.move(x, y);
      await p.mouse.wheel(0, -460);
      await wait(300);
      const enlarged = await view();
      assert.notEqual(enlarged, initial);
      await p.mouse.down();
      await p.mouse.move(x - 50, y + 55, { steps: 6 });
      await p.mouse.up();
      assert.notEqual(await view(), enlarged);
      assert.match(await p.locator("#route strong").innerText(), /青溪村/);
      await shot("detail");
      await tap("lens:reset");
      assert.equal(await view(), initial);
      const c = await p.context().newCDPSession(p);
      for (const [type, d] of [
        ["touchStart", 32],
        ["touchMove", 68],
        ["touchEnd", 0],
      ]) {
        await c.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: d
            ? [
                { x: x - d, y, id: 0 },
                { x: x + d, y, id: 1 },
              ]
            : [],
        });
      }
      await c.detach();
      await wait(180);
      assert.notEqual(await view(), initial);
      assert.equal(await p.locator("#route strong").innerText(), "青溪村");
      await tap("lens:here");
      await tap("lens:all");
      assert.equal(await view(), initial);
    }
    await tap("chart:1");
    await shot("local");
    await tap("close");
    await tap("arts");
    await shot("loadout");
    if (full) {
      await tap("manual:1");
      await p.locator("summary").first().tap();
      assert.match(await page(), /熟練度/);
      await shot("learned");
      await tap("manual:2");
      await shot("foundation");
      await tap("manual:3");
      await shot("forecast");
    }
    await tap("close");
    await tap("tasks");
    await tap("jobs:1");
    if (full) {
      await tap("track:quest.visit_school");
      await shot("quest");
      await tap("close");
      assert.match(await p.locator("#tracker").innerText(), /拜訪/);
      await shot("tracked");
      await tap("tasks");
      await tap("jobs:1");
      await tap("track:quest.visit_school");
    }
    await tap("close");
    await tap("news");
    for (let i = 1; i <= 5; i++) {
      await tap("chronicle:" + i);
      if (full)
        await shot(
          ["", "clans", "stories", "gazette", "progress", "titles"][i],
        );
    }
    assert.match(await page(), /聽潮客[\s\S]*穿葦客[\s\S]*踏雪客/);
    await tap("close");
    await tap("settings");
    if (width > 760) await tap("dock:center");
    await tap("scale:115");
    await tap("scale:130");
    await tap("close");
    await tap("bag");
    assert.match(await page(), /防禦\s+34 → 41/);
    assert.equal(await p.locator(".slot").count(), 30);
    await shot("large");
    if (width > 760)
      assert.ok(
        Math.abs(
          (await p.locator("article").boundingBox()).x - (width - 530) / 2,
        ) < 2,
      );
    await tap("close");
    await tap("settings");
    if (width !== 3440) {
      if (width > 760) await tap("dock:right");
      await tap("scale:100");
    }
    await tap("close");
    console.log(
      "PASS",
      width,
      height,
      "map local arts jobs news titles bag zoom",
    );
  }
  await p.reload();
  await tap("continue");
  await p.getByText(/離開/).first().waitFor();
  await tap("close");
  assert.deepEqual(
    await p.evaluate(() => [
      document.body.classList.contains("centered"),
      document.documentElement.style.fontSize,
    ]),
    [true, "20.8px"],
  );
  await tap("map");
  await tap("chart:1");
  await p.locator('[data-local="chest"]').tap();
  await act("halt").waitFor();
  await act("halt").waitFor({ state: "hidden", timeout: 30000 });
  await tap("chest");
  assert.deepEqual(errors, []);
  console.log(
    "PASS persistent text, dock, pinch, wheel, drag, reset, local walking",
  );
} catch (e) {
  console.log(errors, (await p.locator("body").innerText()).slice(-490));
  await p.screenshot({ path: dir + "failed.jpg" });
  throw e;
} finally {
  await b.close();
}
