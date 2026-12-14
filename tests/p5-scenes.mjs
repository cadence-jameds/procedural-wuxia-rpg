import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { sites } from "../src/content/gates.ts";
import { command, step } from "../src/sim/game.ts";
import { pack } from "../src/persistence/save.ts";
import { traveler, arrive } from "./story-fixtures.mjs";
import { encounters } from "../src/sim/stories.ts";
const dir = process.env.PROOF ?? "docs/p5/3/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const width = process.env.DESKTOP ? 1440 : 390;
const p = await b.newPage({
  hasTouch: true,
  isMobile: width === 390,
  viewport: { width, height: width === 390 ? 844 : 900 },
});
const errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(18000);
const act = (id) => p.locator('[data-act="' + id + '"]:visible').first();
const tap = async (id) => {
  await act(id).tap();
  await p.waitForTimeout(330);
};
const shot = (id) =>
  p.screenshot({ path: dir + width + "-" + id + ".jpg", quality: 85 });
const read = () =>
  p.evaluate(
    () =>
      new Promise((resolve) => {
        const db = indexedDB.open("qingxi-v1");
        db.onsuccess = () => {
          const r = db.result
            .transaction("book")
            .objectStore("book")
            .get("current");
          r.onsuccess = () => {
            resolve(r.result.payload);
            db.result.close();
          };
        };
      }),
  );
async function load(s) {
  s.lastSettledWallMs = Date.now();
  await p.goto("http://localhost:4173/");
  await act("new").waitFor();
  await p.setInputFiles("#file", {
    name: "visit.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(await pack(s))),
  });
  await p.getByText(/離開/).first().waitFor();
  await tap("close");
}
async function person(id) {
  await tap("npc:" + id);
  if (await act("approach:" + id).isVisible()) {
    await tap("approach:" + id);
    await act("halt").waitFor({ state: "hidden" });
    await tap("npc:" + id);
  }
  await p.locator("#panel").getByText(/「/).first().waitFor();
  assert.ok(
    await p.evaluate(
      () =>
        document.querySelector("article").scrollWidth <=
        document.querySelector("article").clientWidth,
    ),
  );
}
async function checkResult(code, label) {
  await tap("log");
  assert.match(await p.locator("#bar").innerText(), new RegExp(label));
  assert.match(await p.locator("#panel").innerText(), /最高傷害/);
  await shot(code + "-" + label);
  await p.locator("#panel summary").tap();
  assert.ok((await p.locator("details p").count()) > 0);
  await tap("close");
}
try {
  for (const t of sites) {
    const k = "p5." + t.code,
      [host, guest] = t.npcIds;
    if (!process.env.BATTLES) {
      let s = traveler();
      for (const r of t.relics) {
        arrive(s, t, r);
        assert.deepEqual(
          step(s, [command(s, { type: "Interact", targetId: r.id })]).errors,
          [],
        );
      }
      if (t.stage !== 2) {
        const side = width === 390 ? "left" : "right";
        await load(s);
        await tap("find:" + t.relics[2].id);
        await act("story:" + k + "." + side).waitFor();
        if (!t.i) await shot("choice");
        await tap("story:" + k + "." + side);
        const note = encounters[t.code][side === "left" ? 1 : 2];
        await p
          .getByText("《" + note[1] + "》", { exact: false })
          .first()
          .waitFor();
        s = await read();
        assert.equal(s.book.stories.choices[k], side === "left" ? 1 : 2);
      }
      arrive(s, t);
      await load(s);
      await person(guest);
      if (t.stage) {
        await tap("battle:spar");
        await act("retreat").waitFor();
        await p.waitForTimeout(950);
        if (t.stage === 2) await shot("battle-" + t.code);
        await act("retreat").waitFor({ state: "hidden", timeout: 45000 });
        await checkResult(t.code, "勝利");
        await p.locator("#log .fold").tap();
      } else await tap("close");
      assert.ok((await read()).book.stories.proof.includes(k));
      await person(host);
      await tap("story:" + k + ".accept");
      await tap("story:" + k + ".report");
      await p
        .getByText(/已交付/)
        .first()
        .waitFor();
      if (!t.i) await shot("delivery");
      s = await read();
      assert.deepEqual(s.book.stories.done, [k]);
      assert.equal(s.book.study.potential, t.stage === 2 ? 13 : 5);
      console.log(
        "PASS",
        width,
        k,
        "quest",
        s.book.stories.choices,
        s.book.study.potential,
      );
    } else if (t.stage === 2) {
      for (const mode of ["loss", "retreat"]) {
        const s = traveler();
        arrive(s, t);
        if (mode === "loss") s.player.hp = 2;
        await load(s);
        await person(guest);
        await tap("battle:spar");
        await act("retreat").waitFor();
        if (mode === "retreat") await tap("retreat");
        await act("retreat").waitFor({ state: "hidden", timeout: 45000 });
        await p.waitForTimeout(420);
        await checkResult(t.code, mode === "loss" ? "敗北" : "撤退");
        const result = await read();
        assert.equal(result.book.study.potential, 0);
        assert.ok(result.player.hp > 0);
        assert.equal(result.book.stories.proof.length, 0);
        const line = result.journal.at(-1).params.text;
        assert.match(line, mode === "loss" ? /惜敗/ : /撤|退/);
        console.log("PASS", t.code, mode, line);
      }
    }
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, await p.locator("body").innerText());
  await shot("scenes-error");
  throw e;
} finally {
  await b.close();
}
