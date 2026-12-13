import assert from "node:assert/strict";
import { readFileSync, statSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";
const text = (file) => readFileSync(file, "utf8");
for (const path of [
  "README.md",
  ...["01", "02", "03", "RC2", "PROGRESS"].map((f) => "docs/p5/" + f + ".md"),
  ...readdirSync("docs")
    .filter((f) => f.endsWith(".md"))
    .map((f) => "docs/" + f),
]) {
  for (const [, href] of text(path).matchAll(/\]\(([^)#]+)\)/g)) {
    if (!href.includes("://"))
      assert.ok(statSync(resolve(dirname(path), href)).size > 0, href);
  }
}
const proof = process.env.PROOF ?? "docs/p4/";
// Keep historical RC1 journey and balance evidence separate from RC6.
const scroll = process.env.PROCEDURAL_PROOF ?? "docs/rc6/";
const latest = "docs/rc10/";
assert.match(text(latest + "pace.txt"), /PASS timed reading, hold and resume/);
assert.match(text(latest + "pace.txt"), /PASS post-battle reading/);
assert.match(text(latest + "layout.txt"), /PASS landscape automatic reading/);
assert.equal(text(latest + "street.txt").match(/PASS dimensions/g)?.length, 9);
for (const stage of ["village", "walk", "market"]) {
  assert.match(
    text("docs/rc9/after.txt"),
    new RegExp(stage + " ground paints [1-9][0-9]* upper overlays 0$", "m"),
  );
  assert.match(
    text("docs/rc9/before.txt"),
    new RegExp(stage + " ground paints [1-9][0-9]* upper overlays [1-9]", "m"),
  );
}
assert.equal(text(latest + "portals.txt").match(/PASS portal/g)?.length, 3);
assert.equal(
  text(latest + "street.txt").match(/tap to NPC visible/g)?.length,
  9,
);
assert.match(text(latest + "street.txt"), /PASS locate and approach crane/);
assert.match(text(latest + "handset.txt"), /first page held/);
// Old Pages records must still agree with the RC10 edition they shipped.
const version = "P4 RC10";
const candidate = "docs/p5/3/";
const edition = "P5.0 RC1";
const review = "docs/p5/rc2/";
const release = JSON.parse(text("package.json")).gameVersion;
const log = (name) => text(review + name + ".txt");
assert.equal(
  log("package").split("PASS five menu controls and offline edition " + release)
    .length - 1,
  4,
);
assert.match(log("package"), /PASS cached play/);
assert.match(log("test"), /fail 0/);
assert.match(log("browser"), /PASS offline journey/);
for (const rc of ["RC1", "RC6", "RC7", "RC10"])
  assert.ok(log(rc).includes("to " + release + " retained character"));
for (const mode of ["map", "bag", "pace", "trial"])
  for (const dims of ["390 844", "1440 900", "3440 1440"])
    assert.ok(
      log(mode + "-ui").includes(
        "PASS " + (mode === "map" ? "atlas" : mode) + " " + dims,
      ),
    );
for (const mode of ["all", "single", "gear"]) {
  const rows = text(review + mode + ".csv")
    .trim()
    .split("\n")
    .slice(1);
  assert.equal(rows.length, 12);
  for (const row of rows) {
    const fields = row.split(",");
    assert.equal(fields[4], "1000");
    if (mode === "all")
      assert.ok(
        text("docs/p5-input/rc2/trials.csv").includes(
          "70-55-135," + fields.slice(1, 5).join(","),
        ),
      );
  }
}
console.log(
  "PASS",
  release,
  "upgrades, offline archive, 3 viewports, 36000 trials",
);
const fix = (name) => log("combat/" + name);
assert.match(fix("before"), /REPRO 回聲洞交手/);
assert.match(fix("after"), /PASS 回聲洞戰中重開/);
assert.match(fix("test"), /fail 0/);
assert.match(fix("browser"), /PASS offline journey/);
assert.match(fix("package"), /PASS cached play/);
const report = fix("size");
const current = (name) => text(candidate + name + ".txt");
assert.equal(
  current("package").split(
    "PASS five menu controls and offline edition " + edition,
  ).length - 1,
  4,
);
assert.match(current("package"), /PASS cached play/);
for (const rc of ["RC6", "RC7"])
  assert.ok(current(rc).includes("to " + edition + " retained character"));
for (const name of ["scenes", "desktop-scenes", "gallery"])
  assert.equal(current(name).match(/^PASS /gm)?.length, 9);
for (const name of ["trip", "desktop"])
  assert.equal(current(name).match(/^PASS return/gm)?.length, 3);
assert.equal(current("defeats").match(/^PASS /gm)?.length, 6);
assert.match(current("test"), /fail 0/);
assert.match(current("browser"), /PASS offline journey/);
assert.equal(current("street").match(/PASS dimensions/g)?.length, 9);
assert.match(current("pace"), /PASS timed reading/);
assert.match(current("return"), /PASS reopened via 江湖/);
console.log(
  "PASS",
  edition,
  "local archive, upgrades, 18 locations, 9 commissions, two paths and trials",
);
for (const name of ["pages", "package"]) {
  const result = text(latest + name + ".txt");
  assert.equal(
    result.split("PASS five menu controls and offline edition " + version)
      .length - 1,
    4,
  );
  assert.match(result, /PASS cached play/);
}
assert.ok(
  text(latest + "upgrade.txt").includes(
    "to " + version + " retained character",
  ),
);
assert.match(text(latest + "return.txt"), /PASS reopened via 江湖/);
assert.match(text(latest + "tests.txt"), /fail 0/);
assert.match(text("docs/rc7/lifecycle.txt"), /PASS T24/);
assert.match(text("docs/rc7/browser.txt"), /PASS offline journey/);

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
for (const name of ["pages", "scroll"]) {
  assert.equal(
    text(scroll + name + ".txt").match(/zero downloaded images/g)?.length,
    4,
  );
}
for (const name of ["pages", "package"])
  assert.match(text(scroll + name + ".txt"), /PASS cached play/);
assert.match(
  text(scroll + "upgrade.txt"),
  /PASS Pages RC5 .* to RC6, retained character/,
);
assert.match(
  text(scroll + "upgrade.txt"),
  /PASS Pages RC4 .* to RC6, retained character/,
);
assert.match(
  text(scroll + "handset.txt"),
  /first page held, next, enlarge, live, hold, touch history/,
);
assert.match(text(scroll + "handset.txt"), /PASS different village/);
assert.match(text(scroll + "seeds.txt"), /PASS 9 places/);
assert.match(text(scroll + "tests.txt"), /fail 0/);
assert.match(text(scroll + "moves.txt"), /PASS 11 moves/);
assert.equal(text(scroll + "platform.txt").match(/PASS create/g)?.length, 4);
assert.equal(text(scroll + "visual-replay.txt").match(/ PASS/g)?.length, 4);
assert.equal(text(scroll + "finish.txt").match(/^PASS/gm)?.length, 2);
for (const form of ["phone", "landscape", "tablet", "desktop"]) {
  for (const view of ["title", "create", "village", "bag", "map"]) {
    const file = scroll + form + "-" + view + ".jpg";
    assert.equal(readFileSync(file).readUInt16BE(), 0xffd8, file);
    if (view === "title")
      assert.ok(statSync(file).size > 40000, "empty title capture: " + file);
  }
}
assert.equal(text(scroll + "portals.txt").match(/PASS portal/g)?.length, 3);
const street = text(scroll + "street.txt");
assert.match(street, /PASS villager screen positions/);
assert.equal(street.match(/tap to NPC visible/g)?.length, 9);
for (const check of ["browser", "river", "restart", "lifecycle", "balance"]) {
  assert.match(text(scroll + check + ".txt"), /PASS/, check);
}
assert.match(text(scroll + "balance.txt"), /battles 864/);
assert.equal(
  text(scroll + "balance.txt").match(/^assessment realm /gm)?.length,
  6,
);
for (const [, move] of text(scroll + "moves.txt").matchAll(
  /^(move\.[a-z.]+) /gm,
)) {
  assert.equal(readFileSync(scroll + move + ".jpg").readUInt16BE(), 0xffd8);
}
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
for (const name of ["finish", "moves", "balance"]) {
  assert.match(text(proof + name + ".txt"), /PASS/, name);
}
const casts = [
  ...text(proof + "moves.txt").matchAll(/^(move\.[a-z.]+) /gm),
].map((row) => row[1]);
assert.equal(new Set(casts).size, 11);
for (const id of casts) {
  const filename = proof + id + ".jpg";
  assert.equal(readFileSync(filename).readUInt16BE(), 0xffd8, filename);
}
assert.equal(text(proof + "platform.txt").match(/PASS create/g)?.length, 4);
assert.match(text(proof + "river.txt"), /assessment battle\.\d+/);
const sim = text(proof + "balance.txt");
assert.match(sim, /battles 864/);
assert.equal(sim.match(/^assessment realm /gm)?.length, 6);
assert.match(sim, /730 days/);
for (const folder of [proof, scroll]) {
  const perf = text(folder + "profile.txt")
    .split("\n")
    .filter((l) => l.startsWith("{"))
    .map((l) => JSON.parse(l));
  assert.equal(perf.length, 3);
  assert(perf.every((x) => x.seconds >= 15 && x.webglDraws > 0));
}
const archive = process.argv[2];
if (archive) {
  const zip = readFileSync(archive);
  const [, size, hash] = fix("archive").trim().split(" ");
  assert.equal(zip.length, Number(size));
  assert.equal(createHash("sha256").update(zip).digest("hex"), hash);
}
console.log(
  "PASS RC10 nine sizes, timed reading, portals, edition, news return, RC9 upgrade and historical checks for procedural painting, offline RC4/5 upgrade, report links, build hashes, 25 indexed rows, both journeys, unique rewards, four viewports, 11 moves, simulation and profiles" +
    (archive ? ", ZIP hash" : ""),
);
