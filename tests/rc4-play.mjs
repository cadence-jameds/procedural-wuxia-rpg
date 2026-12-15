// Live private build only. Import a controlled character before the first turn.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { sample, kinds } from "../tools/rc4-arena.mjs";
import { pack, unpack } from "../src/persistence/save.ts";
import { kit } from "../src/sim/tonic.ts";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.PROOF || "/tmp/",
  video = process.env.VIDEO;
try {
  for (const [j, z, width, height] of [
    [8, 3, 390, 844],
    [9, 7, 360, 800],
    [10, 3002, 1440, 900],
    [11, 0, 412, 915],
    [7, 1, 768, 1024],
    [12, 0, 1920, 1080],
    [5, 1, 1440, 900],
    [10, 2, 3440, 1440],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(String(j))) continue;
    const movie = video && [8, 7, 12, 5].includes(j);
    const ctx = await b.newContext({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: true,
      ...(movie
        ? { recordVideo: { dir: video, size: { width, height } } }
        : {}),
    });
    const p = await ctx.newPage(),
      name = width + "-受控-" + kinds[j],
      shot = (k) =>
        p.screenshot({ path: dir + name + "-" + k + ".jpg", quality: 93 });
    const errors = [];
    p.setDefaultTimeout(20000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    const tap = async (k) =>
      p
        .locator('[data-act="' + k + '"]:visible')
        .first()
        .tap();
    try {
      const s =
        z === 3002
          ? sample(j, z, "C階", 40)
          : sample(j, z, "B", 0, z % 3, -1, j === 5);
      kit(s).speed = 4;
      s.lastSettledWallMs = Date.now();
      const saved = await pack(s);
      await unpack(saved);
      await p.goto(process.env.QINGXI_URL);
      await p.locator("[data-act=new]").waitFor();
      await p.setInputFiles("#file", {
        name: "controlled.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(saved)),
      });
      await p.getByText(/離開/).first().waitFor();
      await tap("close");
      if (j === 5) {
        await p.keyboard.down("ArrowRight");
        await p.waitForTimeout(650);
        await p.keyboard.up("ArrowRight");
        await shot("竹林");
        await tap("bag");
        await tap("river:home");
        await tap("river:field");
        const target = p.locator('[data-act="do:hunt:wild.n24"]');
        await target.scrollIntoViewIfNeeded();
        await target.locator("..").locator("summary").first().click();
        await shot("交手前");
        await tap("do:hunt:wild.n24");
      }
      await p.locator("#enemy").waitFor();
      let shots = new Set(),
        until = Date.now() + 150000;
      while (Date.now() < until) {
        const [hero, log, done, wide] = await p.evaluate(() => [
          document.querySelector("#hero").innerText,
          document.querySelector("#log").innerText,
          !!document.querySelector("#log .fold")?.getClientRects().length,
          document.documentElement.scrollWidth > innerWidth,
        ]);
        assert(!wide);
        if (done) break;
        for (const [key, take] of [
          ["交手", true],
          ["蓄勢", /[1-4]\/4\b/.test(hero)],
          ["爆發", log.includes("迸發")],
          ["服藥", log.includes("你服下")],
          [
            "轉勢",
            /卸去掌力|劍路陡轉|寒勁封路|雙臂攬潮|劍影相連|凝霜入掌/.test(log),
          ],
        ]) {
          if (take && !shots.has(key)) {
            await shot(key);
            shots.add(key);
          }
        }
        await p.waitForTimeout(160);
      }
      await tap("log");
      await p
        .getByText(/交手結算/)
        .first()
        .waitFor();
      const body = await p.locator("#panel").innerText();
      assert.match(body, /耗氣/);
      if (body.includes("敗北")) assert.match(body, /敗因細看/);
      await shot("戰果");
      await p.locator("#panel summary").last().tap();
      for (const [key, phrase] of [
        [
          "本派迸發",
          ["", "", "", "", "", "", "", "", "浪勢", "劍勢", "寒氣"][j] + "迸發",
        ],
        ["用藥紀錄", "你服下一份"],
      ]) {
        const line = p.locator("#panel p").filter({ hasText: phrase }).first();
        if (await line.count()) {
          await line.evaluate((e) => e.scrollIntoView({ block: "center" }));
          await shot(key);
          shots.add(key);
        }
      }
      console.log(name, z, body.slice(0, 150).replaceAll("\n", " "), ...shots);
      assert.deepEqual(errors, []);
    } catch (e) {
      console.error(errors, (await p.locator("body").innerText()).slice(-300));
      await shot("失敗");
      throw e;
    } finally {
      const v = p.video();
      await ctx.close();
      if (v) await v.saveAs(video + "/" + name + ".webm");
    }
  }
} finally {
  await b.close();
}
