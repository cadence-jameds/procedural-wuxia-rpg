import { chromium } from "playwright-core";
import { pack } from "../src/persistence/save.ts";
import { clans } from "../src/content/north.ts";
import { expand } from "../src/sim/chronicle.ts";
import { C, fresh, move as catalog } from "../src/content/data.ts";
import { startBattle } from "../src/sim/combat.ts";
import { give } from "../src/sim/inventory.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
  env: { ...process.env, XDG_CACHE_HOME: "/tmp/qx-cache" },
});
try {
  for (const move of Object.values(catalog)) {
    const clan = clans.find((c) => move.artId === "art." + c.id);
    const p = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    p.on("dialog", (dialog) => dialog.accept());
    p.setDefaultTimeout(10000);
    // Observer pauses the next render after the expected damage label is drawn, without writing game data.
    await p.addInitScript(() => {
      const original = CanvasRenderingContext2D.prototype.fillText;
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) =>
        raf((t) => {
          if (!window.captured) f(t);
        });
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        original.call(this, text, ...args);
        if (
          window.armed &&
          args[0] > document.querySelector("canvas").width / 2 &&
          /^(命中|會心|格擋) −/.test(text)
        )
          window.captured = text;
      };
    });
    await p.goto("http://localhost:4173/");
    await p.locator("#cover").waitFor();
    const s = clan ? expand(fresh()) : fresh(),
      a = s.player;
    s.lastSettledWallMs = Date.now();
    a.locationId = "loc.bamboo";
    a.xMm = 199700;
    if (clan) {
      Object.assign(s.book, { teacher: clan.teacher, heir: true, stage: 2 });
      a.relationships[clan.teacher] = 20;
    }
    if (move.artId === "art.sword" || clan?.weapon) {
      give(s, "item.sword", 1);
      a.equipped.weapon = s.inventories[a.inventoryId].items[0].instanceId;
    }
    a.arts[move.artId] = { level: move.requiredLevel, xp: 0 };
    a.loadout.external = move.artId;
    startBattle(s, "npc.bandit", "fight", false);
    // Isolate one action, without changing cost, hit offsets or eligibility in the player code.
    for (const m of clan ? Object.values(catalog) : C.moves) {
      if (m.id !== move.id) s.activeCombat.cooldowns[a.id][m.id] = 30;
    }
    await p.locator("#file").setInputFiles({
      name: "move.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(await pack(s))),
    });
    await p.locator("#panel").getByText(/離開/).waitFor();
    await p.evaluate(() => (window.armed = true));
    await p.locator('#panel [data-act="close"]').click();
    await p.waitForFunction(() => window.captured, undefined, { polling: 50 });
    const label = await p.evaluate(() => window.captured);
    const log = await p.locator("#log div").textContent();
    const state = await p.evaluate(
      () =>
        new Promise((resolve) => {
          const req = indexedDB.open("qingxi-v1");
          req.onsuccess = () => {
            const r = req.result
              .transaction("book")
              .objectStore("book")
              .get("current");
            r.onsuccess = () => resolve(r.result.payload);
          };
        }),
    );
    assert.ok(
      state.journal.some(
        (j) =>
          j.params.text.startsWith(move.name) &&
          j.params.text.includes("山路匪徒"),
      ),
    );
    assert.equal(state.player.mp, 152 - move.mpCost);
    assert.equal(
      Number(label.split("−")[1]),
      220 - state.actors["npc.bandit"].hp,
    );
    console.log(move.id, label, state.activeTick, log);
    await p.screenshot({
      path: (process.env.PROOF ?? "docs/p4/") + move.id + ".jpg",
      quality: 84,
    });
    assert.deepEqual(errors, []);
    await p.close();
  }
  assert.equal(Object.keys(catalog).length, 11);
  console.log("PASS 11 moves, visible damage, journal, MP and HP match");
} finally {
  await browser.close();
}
