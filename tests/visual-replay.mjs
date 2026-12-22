import { chromium } from "playwright-core";
import { build } from "vite";
import assert from "node:assert/strict";
import { step, command } from "../src/sim/game.ts";
import { create } from "../src/core/math.ts";
import { canonical } from "../src/persistence/save.ts";
import { createHash } from "node:crypto";
// Use a separate in-memory harness. No testing API is included with the player.
const bundle = await build({
  logLevel: "silent",
  build: {
    write: false,
    lib: { entry: "tests/visual-entry.ts", formats: ["iife"], name: "Harness" },
  },
});
const js = bundle[0].output.find((o) => o.type === "chunk").code;
const s = create("江遙", "qingxi-e2e", 0),
  log = [];
for (let i = 0; i < 1500; i++) {
  const cmd =
    i === 0
      ? { type: "MoveTo", xMm: 200000, zMm: 0 }
      : i === 1150
        ? {
            type: "StartCombat",
            targetId: "npc.bandit",
            mode: "fight",
            confirmHostile: false,
          }
        : null;
  log.push(...step(s, cmd ? [command(s, cmd)] : []).events);
}
const hash = createHash("sha256")
  .update(canonical([s, log]))
  .digest("hex");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
try {
  const p = await browser.newPage({ viewport: { width: 640, height: 480 } });
  await p.setContent(
    "<style>*{margin:0}main,canvas{position:absolute;width:100%;height:100%}</style><main><canvas></canvas><canvas></canvas><canvas></canvas></main>",
  );
  await p.addScriptTag({ content: js });
  console.log("T01 Node reference hash", hash);
  for (const fps of [20, 30, 60, 144]) {
    const actual = await p.evaluate((f) => Harness.replay(f), fps);
    assert.equal(createHash("sha256").update(actual.state).digest("hex"), hash);
    console.log(
      "Chromium",
      fps,
      "synthetic Hz",
      actual.backend,
      "battle frames",
      actual.frames,
      "PASS",
    );
  }
} finally {
  await browser.close();
}
