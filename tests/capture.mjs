// Optional review clips. Requires a local FFmpeg build with libwebp_anim.
// Chrome's compositor supplies the frames and timestamps. No game clock overrides.
import { chromium } from "playwright-core";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const dir = process.env.PROOF ?? "docs/rc5/";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 640, height: 640 },
    hasTouch: true,
  });
  const cdp = await p.context().newCDPSession(p);
  const tap = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .first()
      .tap();
  const clips = [];
  async function record(id, duration) {
    const frames = [];
    const capture = ({ data, metadata, sessionId }) => {
      frames.push([metadata.timestamp, data]);
      void cdp.send("Page.screencastFrameAck", { sessionId });
    };
    cdp.on("Page.screencastFrame", capture);
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92 });
    if (id === "passage") {
      for (const [key, name] of [
        ["d", "聽竹林"],
        ["a", "青溪村"],
      ]) {
        await p.waitForTimeout(850);
        await p.keyboard.down(key);
        await p
          .locator("#where")
          .filter({ hasText: name })
          .waitFor({ timeout: 6500 });
        await p.keyboard.up(key);
        console.log("PASS keyboard", key, name);
      }
    }
    await p.waitForTimeout(duration);
    await cdp.send("Page.stopScreencast");
    cdp.off("Page.screencastFrame", capture);
    assert.ok(frames.length > 20);
    clips.push({ frames, id });
  }
  await p.goto("http://localhost:4173/");
  await tap("new");
  await p.fill("#seed", "street-check");
  await tap("create");
  await p.locator("#hero").waitFor();
  if (process.argv.includes("--portal")) await record("passage", 900);
  else {
    await record("street", 4200);
    await tap("map");
    await tap("travel:loc.bamboo");
    await tap("npc:npc.bandit");
    await tap("battle:fight");
    await p.locator('[data-act="retreat"]').waitFor();
    await record("exchange", 4200);
  }
  await p.close();
  for (const { frames, id } of clips) {
    const folder = await mkdtemp(join(tmpdir(), "qingxi-" + id + "-"));
    const list = [];
    for (let i = 0; i < frames.length; i++) {
      const [t, image] = frames[i],
        path = join(folder, i + ".jpg");
      await writeFile(path, Buffer.from(image, "base64"));
      list.push("file '" + path + "'");
      if (i + 1 < frames.length)
        list.push("duration " + Math.max(0.001, frames[i + 1][0] - t));
    }
    await writeFile(join(folder, "frames"), list.join("\n") + "\n");
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-safe",
      "0",
      "-f",
      "concat",
      "-i",
      join(folder, "frames"),
      "-vf",
      "fps=18,scale=480:480",
      "-c:v",
      "libwebp_anim",
      "-q:v",
      "74",
      "-loop",
      "0",
      dir + id + ".webp",
    ]);
    console.log(
      "PASS Chromium screencast",
      id,
      "source frames",
      frames.length,
      "seconds",
      (frames.at(-1)[0] - frames[0][0]).toFixed(2),
    );
  }
} finally {
  await b.close();
}
