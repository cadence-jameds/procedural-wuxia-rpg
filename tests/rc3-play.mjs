import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { begin, at } from "../tools/rc2-model.mjs";
import { rc3, kit } from "../src/sim/tonic.ts";
import { give } from "../src/sim/inventory.ts";
import { pack } from "../src/persistence/save.ts";
import { duties } from "../src/sim/duties.ts";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const url = process.env.QINGXI_URL || "http://localhost:4273/";
try {
  for (const [width, height, n] of [
    [390, 844, 2],
    [360, 800, 7],
    [412, 915, 3],
    [768, 1024, 8],
    [1440, 900, 11],
    [360, 800, 11],
    [1920, 1080, 1],
    [3440, 1440, 9],
    [390, 844, 20],
    [1440, 900, 20],
  ]) {
    if (process.argv.length > 2 && !process.argv.includes(String(n))) continue;
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width < 500,
    });
    const errors = [];
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    const el = (k) => p.locator('[data-act="' + k + '"]:visible').first();
    const tap = async (k) => {
      await el(k).tap();
      await p.waitForTimeout(360);
    };
    const shot = async (k) => {
      await p.waitForTimeout(220);
      await p.screenshot({
        path: (process.env.PROOF ?? "/tmp/") + width + "-江湖-" + k + ".jpg",
        quality: 91,
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    try {
      await p.goto(url);
      await el("new").waitFor();
      await shot("首頁");
      if (n === 20) {
        await tap("new");
        await tap("create");
        await tap("leaf:0");
        await tap("leaf:1");
        await shot("引導");
        await tap("finishGuide");
        await tap("river:kit");
        await tap("do:dose:auto");
        await el("do:dose:auto").filter({ hasText: "關閉" }).waitFor();
        await shot("自動服藥");
        await tap("river:rx");
        await tap("do:shop:0");
        await shot("藥鋪");
        await p.reload();
        await tap("continue");
        await p.getByText(/離開/).first().waitFor();
        await tap("close");
        await el("do:speed").waitFor();
        await tap("river:kit");
        await el("do:dose:auto").filter({ hasText: "關閉" }).waitFor();
      } else {
        const s = rc3(begin(0)),
          f = s.book.river.halls[0];
        f.credit = f.total = 3400;
        f.support = 65;
        Object.assign(f.path, { approval: 2, missions: 2, fame: 7 });
        give(s, "item.rx0", 15);
        give(s, "item.rx4", 8);
        if (n === 11) {
          s.player.arts["art.tide"].level = 19;
          kit(s).auto = true;
          kit(s).hp = 85;
        }
        s.lastSettledWallMs = Date.now();
        await p.setInputFiles("#file", {
          name: "visit.json",
          mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify(await pack(s))),
        });
        await p.getByText(/離開/).first().waitFor();
        for (const k of [
          "close",
          "bag",
          "river:home",
          "river:hall:0",
          "river:jobs:0",
          "do:take:" + n,
        ])
          await tap(k);
        await shot("差帖" + n);
        let captured = false;
        async function arrive() {
          if (await el("routeJob").isVisible()) {
            await tap("routeJob");
            if (n === 2 && !captured) {
              captured = true;
              await shot("引路");
              await p.waitForTimeout(1500);
              await shot("行旅");
              await tap("map");
              await shot("輿圖");
              await tap("close");
              await p.locator("#shade").waitFor({ state: "hidden" });
            }
            await p
              .locator('#actions [data-act="duty"]')
              .waitFor({ timeout: 45000 });
            if (n === 2) {
              await p.waitForTimeout(1600);
              await shot(
                (await p.locator("#actions").innerText()).includes("交差")
                  ? "返程"
                  : "同行",
              );
            }
            await tap("duty");
          }
        }
        await arrive();
        if (n === 2) {
          await tap("do:event:0");
          await tap("do:event:pause");
          await tap("do:event:pause");
          await arrive();
          await shot("護送抉擇");
          await tap("do:event:1");
          await arrive();
          await tap("do:event:0");
        } else if (n === 7 || n === 8) {
          await tap("do:event:0");
          await arrive();
          await shot(n === 7 ? "追捕" : "尋物");
          await tap("do:event:" + (n === 7 ? 1 : 0));
        } else if (n === 11) {
          await tap("do:event:2");
          await el("retreat").waitFor();
          await shot("實戰");
          assert(
            await p
              .locator("#quick")
              .evaluate(
                (q) =>
                  q.getBoundingClientRect().left >
                    document.querySelector("#enemy").getBoundingClientRect()
                      .right &&
                  q.getBoundingClientRect().bottom <
                    document.querySelector("#log").getBoundingClientRect().top,
              ),
          );

          await tap("do:speed");
          await tap("do:speed");
          await p.locator("#log .fold").waitFor({ timeout: 50000 });
          await tap("log");
          await p
            .getByText(/交手結算/)
            .first()
            .waitFor();
          await shot("心得");
          await p
            .getByText(/交手所得/)
            .first()
            .waitFor();
        } else {
          await shot("到場" + n);
          await tap("do:event:0");
        }
        if (n !== 11) {
          await arrive();
          await tap("do:deliver");
          await p
            .getByText(/晉為外門/)
            .first()
            .waitFor();
          await shot("晉升");
        }
      }
      assert.deepEqual(errors, []);
      console.log(width, height, n, "PASS");
    } catch (e) {
      console.log(
        errors,
        await p
          .locator("body")
          .innerText()
          .then((x) => x.slice(-320)),
      );
      await shot("失敗" + n);
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await b.close();
}
