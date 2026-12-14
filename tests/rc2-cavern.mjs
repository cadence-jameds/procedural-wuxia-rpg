import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { traveler } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { pack } from "../src/persistence/save.ts";
const before = process.argv.includes("--before");
const dir = process.env.PROOF ?? "docs/p5/rc2/combat/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
  const tap = async (id) => {
    await act(id).tap();
    await p.waitForTimeout(260);
  };
  const shot = (name) => p.screenshot({ path: dir + name + ".jpg" });
  const s = activateRC2(traveler()),
    a = s.actors["npc.cavern"];
  Object.assign(s.player, {
    locationId: a.locationId,
    xMm: a.xMm + 400,
    zMm: a.zMm,
  });
  await p.goto(process.env.QINGXI_URL || "http://localhost:4173/");
  await act("new").waitFor();
  s.lastSettledWallMs = Date.now();
  await p.setInputFiles("#file", {
    name: "cave.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(await pack(s))),
  });
  await p.getByText(/離開/).first().waitFor();
  await tap("close");
  await tap("npc:npc.cavern");
  await tap("battle:fight");
  if (before) {
    await p.getByText(/戰鬥引用有誤/).waitFor();
    await shot("before");
    console.log("REPRO 回聲洞交手 暫停寫入 戰鬥引用有誤");
  } else {
    await act("retreat").waitFor();
    await p.reload();
    await tap("continue");
    await p.getByText(/離開/).first().waitFor();
    await tap("close");
    await act("retreat").waitFor();
    await shot("resume");
    await p.locator("#log .fold").waitFor({ timeout: 45000 });
    await p.locator("#log .fold").tap();
    await tap("map");
    await p.locator(".atlasKey").first().waitFor();
    await shot("after");
    await tap("close");
    await p.reload();
    await tap("continue");
    await p.getByText(/離開/).first().waitFor();
    await tap("close");
    await tap("bag");
    await p
      .getByRole("button", { name: /聽泉玉/ })
      .first()
      .waitFor();
    await shot("reward");
    assert.deepEqual(errors, []);
    console.log(
      "PASS 回聲洞戰中重開、續戰、收起戰報、開啟輿圖、再讀檔查看掉落",
    );
  }
} finally {
  await b.close();
}
