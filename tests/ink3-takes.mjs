import { takes } from "./paper-impact.mjs";
import { pack } from "../src/persistence/save.ts";
import { art, moves51 } from "../src/content/data.ts";
import { repertoire } from "../src/content/scrolls.ts";
import { flourishes } from "../src/presentation/flourish.ts";
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = process.env.PROOF || "../finish/moves";
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const ids = Object.values(repertoire).flat(),
  log = [],
  table = [
    "# 八十式 · 出手與落筆",
    "",
    "十三套外功依正式招式順序列出。其餘內功、輕功、招架沿用被動判定，沒有另外創造招式。主動招式由既有蓄勢、發勁、接觸及收勢姿勢取樣，節奏依正式事件與視覺年齡決定。",
    "",
    "序｜武學｜招式｜腕路｜動作｜墨色｜一般主筆寬｜乾度｜出手點｜命中後毫秒".replaceAll(
      "｜",
      "|",
    ),
    "---|---|---|---|---|---|---|---|---|---",
  ];
try {
  for (const [i, id] of ids.entries()) {
    if (process.argv[2] && !process.argv.slice(2).includes(String(i + 1)))
      continue;
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on("dialog", (d) => d.accept());
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const { before: s, h } = await takes(id);
    const m = moves51[id],
      f = flourishes[id],
      name = String(i + 1).padStart(2, "0") + art[m.artId].name + "・" + m.name;
    try {
      await p.addInitScript((damage) => {
        const raf = window.requestAnimationFrame.bind(window),
          text = CanvasRenderingContext2D.prototype.fillText;
        window.requestAnimationFrame = (fn) =>
          raf((t) => {
            if (!window.label) fn(t);
          });
        CanvasRenderingContext2D.prototype.fillText = function (str, ...args) {
          text.call(this, str, ...args);
          if (
            window.armed &&
            /^((命中)|(會心)|(格擋)|(招架)) −/.test(str) &&
            Number(str.split("−")[1]) === damage &&
            args[0] > document.querySelector("#scene canvas").width * 0.5
          )
            window.label = str;
        };
      }, h.appliedDamage);
      await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
      await p.locator("[data-act=new]").waitFor();
      s.lastSettledWallMs = Date.now();
      await p.setInputFiles("#file", {
        name: "controlled.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.getByText(/離開/).first().waitFor();
      await p.evaluate(() => {
        window.armed = true;
        document.querySelector("#panel [data-act=close]").click();
      });
      await p.waitForFunction(() => window.label, undefined, {
        polling: 60,
        timeout: 12000,
      });
      const label = await p.evaluate(() => window.label);
      await p.screenshot({ path: dir + "/" + name + ".jpg", quality: 94 });
      assert.deepEqual(errors, []);
      table.push(
        [
          i + 1,
          art[m.artId].name,
          m.name,
          f.verb,
          f.spray,
          f.shade,
          (f.width * 1.15).toFixed(3),
          f.dry?.toFixed(2),
          f.launch?.toFixed(2),
          f.life,
        ].join("|"),
      );
      log.push({
        name,
        id,
        seed: s.worldSeed,
        tick: h.tick,
        action: h.actionId,
        label,
        detail: h.detail,
      });
      console.log(name, label);
    } catch (e) {
      console.error(
        name,
        errors,
        (await p.locator("body").innerText()).slice(-200),
      );
      throw e;
    } finally {
      await p.close();
    }
  }
  if (!process.argv[2]) {
    assert.equal(log.length, 80);
    writeFileSync(dir + "/events.json", JSON.stringify(log, null, 2));
    writeFileSync("docs/art-rc3/MOVES.md", table.join("\n") + "\n");
  }
} finally {
  await b.close();
}
