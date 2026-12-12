import assert from "node:assert/strict";
import { readFileSync, statSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";
const text = (file) => readFileSync(file, "utf8");
for (const path of [
  "README.md",
  ...readdirSync("docs")
    .filter((f) => f.endsWith(".md"))
    .map((f) => "docs/" + f),
]) {
  for (const [, href] of text(path).matchAll(/\]\(([^)#]+)\)/g)) {
    if (!href.includes("://"))
      assert.ok(statSync(resolve(dirname(path), href)).size > 0, href);
  }
}
const proof = process.env.PROOF ?? "docs/p3/";
const report = text(proof + "size.txt");
for (const [, file, hash] of report.matchAll(
  /^(dist\/\S+) \d+ \d+ \d+ ([a-f0-9]{64})$/gm,
)) {
  assert.equal(
    createHash("sha256").update(readFileSync(file)).digest("hex"),
    hash,
    file,
  );
}
assert.equal(report.match(/^dist\//gm)?.length, 4);
const rows = text("docs/P2_驗收追蹤表.csv").trim().split(/\r?\n/).slice(1);
assert.equal(rows.length, 25);
rows.forEach((v, i) =>
  assert(v.startsWith("T" + String(i + 1).padStart(2, "0") + ",")),
);
for (const name of [
  "lifecycle",
  "journey",
  "platform",
  "visual-replay",
  "river",
  "restart",
  "package",
  "tests",
]) {
  assert.match(text(proof + name + ".txt"), /PASS/, name);
}
const journey = JSON.parse(text(proof + "journey.json"));
assert.deepEqual(
  Object.keys(journey.quests).map((q) => journey.quests[q].state),
  ["completed", "completed"],
);
assert.equal(new Set(journey.rewards).size, 3);
assert.equal(journey.rewards.length, 3);
assert.match(text(proof + "tests.txt"), /fail 0/);
const samples = text("docs/evidence/soak.txt")
  .split("\n")
  .filter((s) => s.startsWith("{"))
  .map((s) => JSON.parse(s));
assert(
  samples.at(-1).seconds >= 1800 &&
    new Set(samples.map((s) => s.location.split(" ")[0])).size === 3,
);
console.log(
  "Verified report links, four file hashes, 25 indexed rows, logs, two quests, three distinct rewards and continuous traversal.",
);
