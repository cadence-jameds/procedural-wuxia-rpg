import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync, brotliCompressSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
for (const [i, root] of [process.argv[2], "."].entries()) {
  const dist = process.argv[3 + i] + "/dist";
  const files = readdirSync(dist, { recursive: true })
    .map((f) => dist + "/" + f)
    .filter((f) => statSync(f).isFile())
    .map((f) => readFileSync(f));
  assert.equal(files.length, 4);
  const load = (path) => import(pathToFileURL(resolve(root, path)));
  const { fresh } = await load("tools/rc2-model.mjs"),
    { rc3 } = await load("src/sim/tonic.ts"),
    { pack } = await load("src/persistence/save.ts");
  const save = await pack(rc3(fresh(10, "海棠")));
  const sum = (fn) => files.reduce((n, f) => n + fn(f).length, 0);
  console.log(
    JSON.stringify({
      version: i + 2,
      bytes: sum((x) => x),
      gzip: sum((f) => gzipSync(f, { level: 9 })),
      brotli: sum((x) => brotliCompressSync(x)),
      save: Buffer.byteLength(JSON.stringify(save)),
      zip: statSync(process.argv[5 + i]).size,
    }),
  );
}
