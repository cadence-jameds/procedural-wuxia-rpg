import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const pages = process.argv.includes("--pages");
const base = pages ? "/procedural-wuxia-rpg/" : "/";
const out = pages ? "dist-pages" + base : "dist/";
const prefix = pages ? "qingxi-pages-procedural-wuxia-rpg-" : "qingxi-";
if (pages) {
  const { build } = await import("vite");
  await build({ base, build: { outDir: out } });
  writeFileSync(out + ".nojekyll", "");
}
// Keep notices in both offline and Pages builds, inside the cached document.
const html = out + "index.html";
const page = readFileSync(html, "utf8").split('<template id="legal">')[0];
let revision = process.env.GITHUB_SHA;
if (!revision) {
  try {
    revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch { /* Source archives have no .git directory. */ }
}
const ref = /^[a-f0-9]{40}$/.test(revision || "") ? revision : "main";
const terms = ["CONTENT-LICENSE.md", "THIRD_PARTY_NOTICES.txt", "LICENSE"]
  .map(file => readFileSync(file, "utf8")).join("\n")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const legal = `<template id="legal"><details><summary>遊戲授權與原始碼 · GPL-3.0-only</summary>
<a href="https://github.com/cadence-jameds/procedural-wuxia-rpg/tree/${ref}" target="_blank" rel="noopener">取得遊戲原始碼與建置說明</a>
<pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">${terms}</pre></details></template>`;
writeFileSync(html, page.trimEnd() + "\n" + legal + "\n");
const files = [
  base + "index.html",
  ...readdirSync(out + "assets").map((f) => base + "assets/" + f),
];
const version =
  prefix +
  createHash("sha256")
    .update(readFileSync(out + "index.html"))
    .digest("hex")
    .slice(0, 16);
writeFileSync(
  out + "sw.js",
  `
const name=${JSON.stringify(version)},files=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('${prefix}')&&k!==name)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=='GET')return
 const path=url.pathname==='${base}'?'${base}index.html':url.pathname
 if(files.includes(path))e.respondWith(caches.open(name).then(async c=>await c.match(path)||fetch(e.request)))
})
`,
);
