// Render the actual Web Audio score in Chromium. ffmpeg is only for preview MP3s.
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import assert from "node:assert/strict";
const js = await build({
  entryPoints: ["src/presentation/music.ts"],
  bundle: true,
  format: "iife",
  globalName: "QX",
  write: false,
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage();
  await p.addScriptTag({ content: js.outputFiles[0].text });
  for (const [name, parts] of Object.entries({
    Listen: [
      ["title", 4],
      ["village", 4],
      ["cave", 2],
      ["boss", 8],
      ["rest", 2],
    ],
    River: [["title", 16]],
    Bamboo: [["bamboo", 16]],
    Duel: [["boss", 16]],
    Still: [["rest", 12]],
  })) {
    const bytes = await p.evaluate(async (parts) => {
      const rate = 44100,
        c = new OfflineAudioContext(2, rate * 100, rate),
        e = QX.ensemble(c);
      let t = 0.12;
      for (const [mode, count] of parts) {
        const start = t;
        for (let n = 0; n < count; n++) t += e.bar(mode, t, n, 0, false);
        if (mode === "boss") {
          for (let k = 0; k < count / 2; k++) {
            const at = start + ((k * 240) / 140) * 2;
            e.cue(k % 2 ? "blade" : "palm", at + 0.21, -0.32);
            e.cue(["hit", "parry", "dodge", "crit"][k % 4], at + 0.55, 0.32);
            e.cue(["reed", "plum", "tide", "blade"][k % 4], at + 1.54, 0.32);
            e.cue(k % 2 ? "hit" : "parry", at + 2, -0.32);
          }
          e.cue("win", t);
          t += 2;
        }
        t += 0.66;
      }
      t += 1.45;
      if (t >= 100) throw Error("preview overflow");
      const buf = await c.startRendering(),
        l = buf.getChannelData(0),
        r = buf.getChannelData(1);
      const pcm = new Int16Array(2 * Math.ceil(rate * t));
      let peak = 0;
      for (let i = 0; i < pcm.length / 2; i++) {
        const fade = Math.min(1, (pcm.length / 2 - i) / rate);
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
        pcm[2 * i] = Math.round(32767 * l[i] * fade);
        pcm[2 * i + 1] = Math.round(32767 * r[i] * fade);
      }
      const b = new Uint8Array(pcm.buffer),
        out = [];
      for (let i = 0; i < b.length; i += 32768)
        out.push(btoa(String.fromCharCode(...b.subarray(i, i + 32768))));
      return { peak, out, t };
    }, parts);
    console.log(name, bytes.t.toFixed(2), bytes.peak);
    assert.ok(bytes.peak < 1 && bytes.peak > 0.02);
    execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-f",
        "s16le",
        "-ar",
        "44100",
        "-ac",
        "2",
        "-i",
        "-",
        "-b:a",
        "192k",
        join(process.argv[2] || ".", "Qingxi-" + name + ".mp3"),
      ],
      { input: Buffer.concat(bytes.out.map((x) => Buffer.from(x, "base64"))) },
    );
  }
} finally {
  await browser.close();
}
