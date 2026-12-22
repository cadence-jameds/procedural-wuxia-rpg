import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { traveler } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { pack } from "../src/persistence/save.ts";
import { anchor } from "../src/world/world.ts";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const focus of ["field", "people", "teacher"]) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    await p.goto(process.env.QINGXI_URL || "http://localhost:4173");
    await p.waitForSelector("#cover");
    const s = activateRC2(traveler()),
      id = focus === "teacher" ? "npc.tide" : "npc.villager",
      npc = s.actors[id],
      here = focus === "field" ? "loc.valley" : npc.locationId;
    Object.assign(
      s.player,
      focus === "field" ? anchor(here) : { xMm: npc.xMm, zMm: npc.zMm },
      { locationId: here },
    );
    s.lastSettledWallMs = Date.now();
    const a = async (k) => {
      await p.waitForTimeout(300);
      await p.locator(`[data-act="${k}"]:visible`).first().tap();
    };
    const shot = async (k) => {
      await p.waitForTimeout(380);
      await p.screenshot({
        path: (process.env.PROOF ?? "/tmp/p51/screens/") + "390-" + k + ".jpg",
        quality: 90,
      });
    };
    try {
      await p.setInputFiles("#file", {
        name: "visit.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(await pack(s))),
      });
      await p.getByText(/離開/).first().waitFor();
      await a("close");
      if (focus === "field") {
        await a("bag");
        await a("river:home");
        await a("river:life");
        await a("do:collect");
        await p
          .getByText(/採得藥泉芝/)
          .first()
          .waitFor();
        await shot("harvest");
        await a("close");
        await a("river:field");
        await a("do:order:wild.n7");
        await shot("job");
        await a("do:hunt:wild.n7");
        await p.locator(".fold").waitFor({ timeout: 40000 });
        await shot("fieldfight");
        assert.match(await p.locator("#log div").innerText(), /野外交手/);
      } else {
        await a("npc:" + id);
        if (focus === "teacher") await a("north:join." + id);
        await a("river:person:" + id);
        if (focus === "teacher") {
          await a("river:hall:0");
          await a("do:serve");
          await p
            .getByText(/巡值已畢/)
            .first()
            .waitFor();
          await shot("duty");
        } else {
          await a("do:present:" + id);
          await shot("bond");
          await a("warn:death:" + id);
          await shot("warning");
          await p.locator('dialog [value="stay"]').tap();
          await a("do:spar:" + id);
          await p.locator("#log .latest").waitFor();
          await shot("invitation");
        }
      }
      assert.deepEqual(errors, []);
      console.log("PASS", focus);
      await p.close();
    } catch (e) {
      console.log(errors, (await p.locator("body").innerText()).slice(0, 330));
      throw e;
    }
  }
} finally {
  await b.close();
}
