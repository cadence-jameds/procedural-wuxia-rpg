import { rc3 } from "../src/sim/tonic.ts";
const openRiver = (s) => rc3(rc2(s));
import { rc2 } from "../src/sim/progression.ts";
import { activateRC2 } from "../src/sim/revision.ts";
import { openStories } from "../src/sim/stories.ts";
import { openGates } from "../src/sim/visits.ts";
import { upgrade } from "../src/sim/study.ts";
import { expand } from "../src/sim/chronicle.ts";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { pack, migrateSave } from "../src/persistence/save.ts";
import { C, fresh } from "../src/content/data.ts";
import { step } from "../src/sim/game.ts";
import { catchUp, startActivity } from "../src/sim/time.ts";
import assert from "node:assert/strict";
const files = (dir) =>
  readdirSync(dir, { recursive: true })
    .map((x) => dir + "/" + x)
    .filter((f) => statSync(f).isFile());
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const source = ["index.html", ...files("src")];
const data = [
  "contracts/rules.v1.json",
  "contracts/p1.schema.json",
  "contracts/p5.schema.json",
  "fixtures/content.v1.json",
  "fixtures/save.v1.json",
];
console.log(
  "Source bytes",
  sum(source.map((f) => statSync(f).size)),
  "runtime JSON bytes",
  sum(data.map((f) => statSync(f).size)),
);
for (const filename of source) assert.match(filename, /\.(html|ts|css)$/);
assert.equal(files("dist").length, 4);
const rows = files("dist").map((f) => {
  const buf = readFileSync(f);
  assert.match(
    f,
    /^dist\/(index\.html|sw\.js|assets\/index-[\w-]+\.(css|js))$/,
  );
  assert.doesNotMatch(
    buf.toString(),
    /data:image|\.webp|\.glb|\.gltf|github\.com|wxlm|brushwild|\.ttf|\.woff|\.mp3|\.jpe?g|\.png|\.lpc|\.py\b/i,
  );
  const row = [
    buf.length,
    gzipSync(buf).length,
    brotliCompressSync(buf).length,
  ];
  console.log(f, ...row, createHash("sha256").update(buf).digest("hex"));
  return row;
});
console.log(
  "Build bytes raw / gzip / Brotli",
  ...[0, 1, 2].map((i) => sum(rows.map((r) => r[i]))),
);
const audit = readFileSync("baseline/P0-source-inventory.csv", "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1);
assert.equal(audit.length, 9755);
for (const [hash, count] of [
  ["dbd4283967536e8f64e15a129ed09fc223f68af6", 9621],
  ["941a4008cf7bc64f50de5932458c148a7cbf927d", 134],
])
  assert.equal(audit.filter((row) => row.includes(hash)).length, count);
for (const f of source.filter((f) => f.endsWith(".ts"))) {
  const code = readFileSync(f, "utf8");
  assert.doesNotMatch(
    code,
    /\bMath\.random\(|\beval\(|\bfetch\(|\bhttps?:\/\//,
  );
  if (!f.endsWith("main.ts")) assert.doesNotMatch(code, /\bDate\.now\(/);
  for (const [, id] of code.matchAll(/from\s+["']([^"']+)["']/g))
    assert.ok(
      id.startsWith(".") &&
        (id === "../package.json" ||
          /\.ts$/.test(id) ||
          data.some((x) => id.endsWith("/" + x))),
      id,
    );
}
console.log(
  "T22 static asset/import checks",
  audit.length,
  "paths",
  C.originalSourceLedger,
);
async function measure(s, name) {
  const begin = performance.now();
  const envelope = await pack(migrateSave(s));
  console.log(
    name,
    "envelope bytes",
    Buffer.byteLength(JSON.stringify(envelope)),
    "validate + SHA ms",
    +(performance.now() - begin).toFixed(3),
    "journal",
    s.eventJournal.length,
  );
}
let s = openRiver(
  activateRC2(openStories(upgrade(openGates(expand(fresh()))))),
);
await measure(s, "initial");
startActivity(s, "art.palm");
for (let i = 0; i < 20 * 36000; i++) step(s);
assert.equal(s.activeTick, 720000);
await measure(s, "10 active hours");
let total = s.eventJournal.length;
while (total < 1000) {
  s = catchUp(s, s.lastSettledWallMs + 86400000);
  total += s.lastSummary.eventIds.length;
}
await measure(s, total + " events");
const runs = [];
for (let i = 0; i < 100; i++) {
  const start = performance.now(),
    result = catchUp(s, s.lastSettledWallMs + 30 * 86400000);
  runs.push(performance.now() - start);
  assert.equal(result.lastSummary.slotsProcessed, 12);
}
runs.sort((a, b) => a - b);
console.log(
  "30-day catch-up n=100 ms median / max",
  runs[50].toFixed(3),
  runs.at(-1).toFixed(3),
);
