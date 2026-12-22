// Isolated profiler only. Time actual scene functions; no screenshots from the profiler.
import { build } from "vite";
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { traveler } from "./story-fixtures.mjs";
import { impact } from "./art-impact.mjs";
import { repertoire } from "../src/content/scrolls.ts";
import { anchor } from "../src/world/world.ts";
const root = resolve(process.argv[2] || ".");
const bundle = await build({
  root,
  configFile: false,
  logLevel: "silent",
  build: {
    write: false,
    lib: {
      entry: root + "/src/presentation/scene.ts",
      formats: ["iife"],
      name: "Live",
    },
  },
  plugins: [
    {
      name: "profile",
      enforce: "pre",
      transform(code, id) {
        if (!id.includes("/src/presentation/")) return;
        for (const fn of [
          "paper",
          "ranges",
          "cliff",
          "stairs",
          "grove",
          "brook",
          "pool",
          "fall",
          "flourish",
          "rebuild",
          "flush",
          "draw",
          "render",
        ]) {
          const start = code.search(new RegExp("function " + fn + "\\("));
          if (start < 0) continue;
          const open = code.indexOf("{", start);
          let end = open,
            depth = 0;
          do {
            if (code[end] === "{") depth++;
            if (code[end] === "}") depth--;
            end++;
          } while (depth);
          code =
            code.slice(0, open + 1) +
            "const __t=performance.now();try{" +
            code.slice(open + 1, end - 1) +
            "}finally{window.meter('" +
            fn +
            "',performance.now()-__t)}" +
            code.slice(end - 1);
        }
        return code;
      },
    },
  ],
});
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-accelerated-2d-canvas",
    "--enable-precise-memory-info",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent(
    "<style>*{margin:0}main,canvas{position:absolute;width:100%;height:100%}</style><main><canvas></canvas><canvas></canvas><canvas></canvas></main>",
  );
  await p.addScriptTag({
    content: bundle[0].output.find((o) => o.type === "chunk").code,
  });
  await p.evaluate(() => {
    window.cost = {};
    window.meter = (key, t) => {
      const x = (cost[key] ??= [0, 0]);
      x[0]++;
      x[1] += t;
    };
    window.v = Live.scene(document.querySelector("main"));
  });
  const s = traveler();
  if (process.argv.includes("switch")) {
    // First arrival, neighbouring map, return, reversal. No simulated movement costs.
    for (const k of [
      "qingxi",
      "market",
      "qingxi",
      "market",
      "ridge",
      "summit",
      "ridge",
      "summit",
      "tidewild",
      "reedwild",
      "plumwild",
      "tidewild",
      "reedwild",
      "plumwild",
    ]) {
      Object.assign(s.player, anchor("loc." + k), { locationId: "loc." + k });
      const m = await p.evaluate(async (s) => {
        v.reset();
        window.cost = {};
        await new Promise(requestAnimationFrame);
        const start = performance.now();
        v.render(s, 500);
        const submit = performance.now() - start;
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return {
          submit,
          twoFrames: performance.now() - start,
          cost,
          heap: performance.memory.usedJSHeapSize,
        };
      }, s);
      console.log(JSON.stringify({ k, ...m }));
    }
  } else {
    for (const k of ["qingxi", "bamboo", "summit", "ridge"]) {
      Object.assign(s.player, anchor("loc." + k), { locationId: "loc." + k });
      await p.evaluate((s) => {
        v.reset();
        v.render(s, 500);
      }, s);
    }
    for (const id of Object.values(repertoire).flat()) {
      const { s, h, events } = impact(id);
      await p.evaluate(
        ({ s, h, events }) => {
          v.reset();
          for (const e of events) v.receive([e], 1000 + 50 * (e.tick - h.tick));
          v.render(s, 1058);
        },
        { s, h, events },
      );
    }
    console.log(JSON.stringify(await p.evaluate(() => cost)));
    if (process.argv.includes("cost")) process.exitCode = 0;
    else
      for (const count of [1, 5, 10, 20, 30, 40, 60]) {
        const s = traveler();
        // No guides in this area. Populate the identical ridge camera in every run.
        Object.assign(s.player, anchor("loc.ridge"), {
          locationId: "loc.ridge",
        });
        const copy = Object.values(s.actors).filter(
          (a) => !a.id.includes("merchant"),
        );
        s.actors = {};
        for (let i = 0; i < count - 1; i++) {
          const a = structuredClone(copy[i % copy.length]),
            id = i < copy.length ? a.id : "benchmark." + i;
          s.actors[id] = {
            ...a,
            id,
            alive: true,
            xMm:
              s.player.xMm +
              (count > 40 ? ((i % 10) - 4.5) * 2080 : ((i % 8) - 3.5) * 2550),
            zMm:
              s.player.zMm +
              (count > 40
                ? (Math.floor(i / 10) - 2.5) * 2770
                : (Math.floor(i / 8) - 2) * 3620),
            locationId: "loc.ridge",
          };
        }
        const m = await p.evaluate(async (s) => {
          v.reset();
          v.render(s, 1000);
          await new Promise((r) => setTimeout(r, 500));
          window.cost = {};
          const heap = () =>
              Math.round(performance.memory.usedJSHeapSize / 1024),
            before = heap(),
            start = performance.now(),
            a = [];
          while (performance.now() - start < 30000) {
            await new Promise(requestAnimationFrame);
            const t = performance.now();
            const n = cost.flush?.[0] || 0;
            v.render(s, 2000 + t - start);
            if (cost.flush?.[0] > n) a.push(t);
          }
          const ms = performance.now() - start,
            gaps = a
              .slice(1)
              .map((x, i) => x - a[i])
              .sort((x, y) => x - y),
            slow = gaps.slice(-Math.ceil(gaps.length / 100));
          return {
            ms,
            frames: a.length,
            actors: cost.draw[0] / a.length,
            fps: (a.length * 1000) / ms,
            mean: ms / a.length,
            long: gaps.filter((t) => t > 50).length,
            p99: gaps[Math.floor(0.99 * gaps.length)],
            p95: gaps[Math.floor(0.95 * gaps.length)],
            low: (1000 * slow.length) / slow.reduce((s, t) => s + t),
            before,
            after: heap(),
            cost,
          };
        }, s);
        console.log(JSON.stringify({ count, ...m }));
      }
  }
} finally {
  await b.close();
}
