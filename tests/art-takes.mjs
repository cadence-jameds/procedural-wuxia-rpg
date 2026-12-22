// Off-package replay of actual hit events. Only scene.ts supplies the pixels.
import { impact } from "./art-impact.mjs";
import { sample } from "../tools/rc4-arena.mjs";
import { repertoire } from "../src/content/scrolls.ts";
import { art, moves51 } from "../src/content/data.ts";
import { fight } from "../src/sim/combat.ts";
import { flourishes } from "../src/presentation/flourish.ts";
import { writeFileSync } from "node:fs";
import { build } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const dir = process.env.PROOF || "/tmp/ink/moves/";
const bundle = await build({
  logLevel: "silent",
  build: {
    write: false,
    lib: {
      entry: "src/presentation/scene.ts",
      formats: ["iife"],
      name: "Live",
    },
  },
});
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas"],
});
const p = await b.newPage({ viewport: { width: 960, height: 600 } });
const table = [
  "# 八十招影譜",
  "每式由引擎出招後在 Chromium 以正式場景繪製，指定角色、等級、權重和截取時刻。毫秒以一倍速計。",
  "",
  "武學與招式 | 動作 | 筆觸 | 配色 | 點景 | 毫秒 | 命中",
  "---|---|---|---|---|---|---",
];
let n = 0;
const log = [];
async function shot({ s, h, events }, name) {
  const frame = {
    s,
    events: events.map((e) => ({ e, t: 1000 + (e.tick - h.tick) * 50 })),
  };
  await p.evaluate(({ s, events }) => {
    window.view.reset();
    for (const { e, t } of events) window.view.receive([e], t);
    window.view.render(s, 1058);
  }, frame);
  await p.screenshot({ path: dir + name + ".jpg", quality: 94 });
  log.push({
    name,
    seed: s.worldSeed,
    id: h.moveId,
    tick: h.tick,
    action: h.actionId,
    result: h.result,
    detail: h.detail,
  });
}
try {
  await p.setContent(
    "<style>*{margin:0}main,canvas{position:absolute;width:100%;height:100%}</style><main><canvas></canvas><canvas></canvas><canvas></canvas></main>",
  );
  await p.addScriptTag({
    content: bundle[0].output.find((o) => o.type === "chunk").code,
  });
  await p.evaluate(
    () => (window.view = Live.scene(document.querySelector("main"))),
  );
  assert.equal(await p.locator("canvas[data-backend=webgl2]").count(), 1);
  for (const [key, ids] of Object.entries(repertoire)) {
    for (const id of ids) {
      const m = moves51[id],
        f = flourishes[id];
      assert.ok(f.verb && Number.isFinite(f.bend));
      const title = art[key].name + "・" + m.name;
      table.push(
        [
          title,
          f.verb + (f.sword ? "劍" : "掌"),
          f.rays +
            "道" +
            (f.bend < 0 ? "上弧" : "下弧") +
            " " +
            f.bend.toFixed(2),
          f.shade,
          f.spray,
          f.life,
          ["疊浪", "飛白連鋒", "霜紋", "碎墨"][f.kind],
        ].join("|"),
      );
      await shot(impact(id), String(++n).padStart(2, "0") + title);
    }
    console.log(n, key);
  }
  assert.equal(n, 80);
  for (let i = 0; i < 3; i++) {
    let found = false;
    for (let j = 0; j < 18 && !found; j++) {
      const s = sample(8 + i, j, "C", 80, i);
      s.book.river.road.speed = 1;
      const events = [];
      while (s.activeCombat) {
        s.activeTick++;
        const a = fight(s);
        events.push(...a);
        const h = a.find(
          (e) => e.actorId === s.player.id && e.detail?.includes("迸發"),
        );
        if (h && s.activeCombat) {
          await shot(
            { s, h, events: events.filter((e) => e.tick > h.tick - 12) },
            ["澄江", "葦渡", "照雪"][i] + "迸發",
          );
          found = true;
          break;
        }
      }
    }
    assert(found);
  }
  writeFileSync("docs/art/ART_SKILLS.md", table.join("\n") + "\n");
  writeFileSync(dir + "events.json", JSON.stringify(log, null, 2));
} finally {
  await b.close();
}
