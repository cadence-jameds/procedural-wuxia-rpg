// Real client loop with a controlled draw-list fixture. Extra figures are not extra AI.
import { build } from "vite";
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { renameSync, mkdirSync } from "node:fs";
import { sites } from "../src/content/gates.ts";
import { arrive, traveler } from "./story-fixtures.mjs";
import { anchor } from "../src/world/world.ts";
import { pack } from "../src/persistence/save.ts";
import assert from "node:assert/strict";
const root = resolve(process.argv[2] || "."),
  film = process.env.FILM,
  dir = process.env.PROOF + "/film";
const buildResult = await build({
  root,
  configFile: false,
  logLevel: "silent",
  build: { write: false },
  plugins: [
    {
      name: "stress-only",
      enforce: "pre",
      transform(code, id) {
        // The compass looks up the template by actor ID. Register only the
        // synthetic IDs in this ephemeral test bundle, before drawing.
        if (id.endsWith("/src/content/data.ts"))
          return code + "\nwindow.stressTemplates=npc;";
        if (id.endsWith("/src/main.ts"))
          return code.replace(
            "view.render(s, now);",
            "view.render(window.stage?.(s) ?? s, now);",
          );
        if (id.endsWith("/presentation/scene.ts"))
          return code.replace(
            "mesh.flush();",
            "mesh.flush();window.measured?.(visible.length+extras.length);",
          );
      },
    },
  ],
});
const server = createServer((req, res) => {
  const file = buildResult.output.find(
    (o) => o.fileName === (req.url === "/" ? "index.html" : req.url.slice(1)),
  );
  if (!file) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    file.type === "chunk"
      ? "text/javascript"
      : req.url === "/"
        ? "text/html"
        : "text/css",
  );
  res.end(file.code ?? file.source);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-accelerated-2d-canvas",
    "--enable-precise-memory-info",
  ],
});
if (film) mkdirSync(dir, { recursive: true });
try {
  for (const count of film ? [20, 40, 60] : [1, 5, 10, 20, 30, 40, 60]) {
    if (
      process.argv.length > 3 &&
      !process.argv.slice(3).includes(String(count))
    )
      continue;
    const size = { width: 1440, height: 900 },
      c = await b.newContext({
        viewport: size,
        ...(film ? { recordVideo: { dir, size } } : {}),
      });
    const p = await c.newPage(),
      errors = [];
    p.on("dialog", (d) => d.accept());
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:" + server.address().port);
    await p.locator("[data-act=new]").waitFor();
    const s = traveler();
    arrive(
      s,
      sites.find((t) => t.id === "loc.tidecourt"),
      anchor("loc.tidecourt"),
    );
    s.lastSettledWallMs = Date.now();
    await p.setInputFiles("#file", {
      name: "crowd.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(await pack(s))),
    });
    await p.getByText(/離開/).first().waitFor();
    await p.evaluate((count) => {
      let actors;
      window.stage = (s) => {
        window.tick = s.activeTick;
        if (!actors) {
          actors = {};
          const pool = Object.values(s.actors).filter(
            (a) => !a.id.includes("merchant") && !a.id.startsWith("wild."),
          );
          for (let i = 0; i < count - 1; i++) {
            const a = pool[i % pool.length],
              id = i < pool.length ? a.id : "benchmark." + i;
            if (id !== a.id)
              window.stressTemplates[id] = {
                ...window.stressTemplates[a.id],
                id,
              };
            actors[id] = {
              ...structuredClone(a),
              id,
              alive: true,
              locationId: s.player.locationId,
              xMm: s.player.xMm + ((i % 10) - 4.5) * 2050,
              zMm: s.player.zMm + (Math.floor(i / 10) - 2.5) * 2520,
            };
          }
        }
        return { ...s, actors };
      };
    }, count);
    await p.locator("[data-act=close]:visible").first().click();
    await p.waitForFunction(() => Number.isFinite(window.tick));
    await p.waitForTimeout(800);
    if (await p.locator("#reload").isVisible())
      throw Error(await p.locator("#panel").innerText());
    const m = await p.evaluate(
      async (ms) => {
        const times = [],
          actors = new Set(),
          heap = () => Math.round(performance.memory.usedJSHeapSize / 1024),
          before = heap(),
          start = performance.now(),
          t = tick;
        window.measured = (n) => {
          actors.add(n);
          times.push(performance.now());
        };
        await new Promise((r) => setTimeout(r, ms));
        window.measured = null;
        const elapsed = performance.now() - start,
          gaps = times
            .slice(1)
            .map((x, i) => x - times[i])
            .sort((a, b) => a - b),
          slow = gaps.slice(-Math.ceil(gaps.length / 100));
        return {
          actors: [...actors],
          ticks: tick - t,
          ms: elapsed,
          frames: times.length,
          fps: (times.length * 1000) / elapsed,
          mean: elapsed / times.length,
          p95: gaps[Math.floor(0.95 * gaps.length)],
          p99: gaps[Math.floor(0.99 * gaps.length)],
          long: gaps.filter((t) => t > 50).length,
          low: (1000 * slow.length) / slow.reduce((a, b) => a + b, 0),
          before,
          after: heap(),
        };
      },
      film ? 7200 : 12000,
    );
    console.log(JSON.stringify({ count, ...m, errors }));
    await c.close();
    if (film)
      renameSync(await p.video().path(), dir + "/crowd-" + count + ".webm");
    assert.deepEqual(errors, []);
    assert.deepEqual(m.actors, [count]);
    assert(m.ticks > 0);
  }
} finally {
  await b.close();
  server.close();
}
