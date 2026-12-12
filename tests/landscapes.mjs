// Rebuild paintings in the same renderer and viewport, including after cache eviction.
import assert from "node:assert/strict";
import { build } from "vite";
import { chromium } from "playwright-core";
import { allPlaces } from "../src/content/north.ts";
import { seed } from "../src/core/math.ts";
const dir = process.env.PROOF ?? "docs/procedural/";
const bundle = await build({
  logLevel: "silent",
  build: {
    write: false,
    lib: {
      entry: "src/presentation/village.ts",
      formats: ["iife"],
      name: "Terrain",
    },
  },
});
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 480 } });
  await p.setContent(
    "<style>body{margin:0;display:grid;grid-template-columns:repeat(3,400px)}figure{margin:0;position:relative;height:160px;overflow:hidden}b{background:#fff9eddd;color:#291e18;padding:4px 8px;position:absolute;bottom:3px;left:6px}</style>",
  );
  await p.addScriptTag({
    content: bundle[0].output.find((o) => o.type === "chunk").code,
  });
  const hashes = await p.evaluate(
    ({ places, a, b }) => {
      const terrain = Terrain.landscape();
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 520;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      function draw(place, world, exhibit) {
        terrain.backdrop(ctx, 800, 520, world, place.id, false);
        if (exhibit) {
          const frame = document.createElement("figure"),
            sheet = document.createElement("canvas"),
            legend = document.createElement("b");
          sheet.width = 400;
          sheet.height = 160;
          sheet.getContext("2d").drawImage(canvas, 0, 0, 400, 260);
          legend.textContent = place.name;
          frame.append(sheet, legend);
          document.body.append(frame);
        }
        let h = 2166136261;
        for (const v of ctx.getImageData(0, 0, 800, 205).data)
          h = Math.imul(h ^ v, 16777619);
        return (h >>> 0).toString(16);
      }
      return places.map((place) => [
        place.id,
        draw(place, a, true),
        draw(place, b, false),
        draw(place, a, false),
      ]);
    },
    {
      places: allPlaces.map(({ id, name }) => ({ id, name })),
      a: seed("qingxi-e2e", "brush"),
      b: seed("snow", "brush"),
    },
  );
  for (const [name, a, b, again] of hashes) {
    console.log(name, a, b, again);
    assert.equal(a, again);
    assert.notEqual(a, b);
  }
  assert.equal(new Set(hashes.map((h) => h[1])).size, 9);
  await p.screenshot({ path: dir + "places.jpg", quality: 90 });
  console.log(
    "PASS 9 places, two seeds, distinct pixel hashes, exact same-seed redraw after eviction",
  );
} finally {
  await b.close();
}
