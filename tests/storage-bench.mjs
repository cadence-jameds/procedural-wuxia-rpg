// Measure strict IDB transactions through the production store in a fresh origin.
import { chromium } from "playwright-core";
import { build } from "vite";
import { fresh } from "../src/content/data.ts";
import { step } from "../src/sim/game.ts";
import { catchUp, startActivity } from "../src/sim/time.ts";

const bundle = await build({
  logLevel: "silent",
  build: {
    write: false,
    lib: {
      entry: "src/persistence/save.ts",
      formats: ["iife"],
      name: "StorageTest",
    },
  },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
try {
  const page = await browser.newPage();
  await page.route("http://localhost:4173/bench", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Storage</title>",
    }),
  );
  await page.goto("http://localhost:4173/bench");
  await page.addScriptTag({
    content: bundle[0].output.find((o) => o.type === "chunk").code,
  });
  console.log(
    browser.version(),
    "strict IDB incl. validation, checksum, previous snapshot and commit; 20 writes after priming",
  );
  async function measure(name, state) {
    console.log(
      name,
      await page.evaluate(async (s) => {
        const db = await StorageTest.openStore(),
          ms = [];
        let rev = (await db.read())?.payload.revision || 0;
        for (let i = 0; i <= 20; i++) {
          const t = performance.now();
          await db.commit(s, rev++);
          if (i) ms.push(performance.now() - t);
        }
        ms.sort((a, b) => a - b);
        const current = await StorageTest.unpack(await db.read());
        if (
          current.revision !== rev ||
          (await StorageTest.unpack(await db.read("previous"))).revision !==
            rev - 1
        )
          throw Error("rotation");
        return {
          bytes: new Blob([JSON.stringify(await db.read())]).size,
          medianMs: +ms[10].toFixed(2),
          maxMs: +ms.at(-1).toFixed(2),
          revision: rev,
        };
      }, state),
    );
  }
  let s = fresh();
  await measure("new", s);
  startActivity(s, "art.palm");
  for (let i = 0; i < 720000; i++) step(s);
  await measure("10h", s);
  let n = s.eventJournal.length;
  while (n < 1000) {
    s = catchUp(s, s.lastSettledWallMs + 86400000);
    n += s.lastSummary.eventIds.length;
  }
  await measure(n + " events", s);
} finally {
  await browser.close();
}
