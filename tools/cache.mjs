import { readFileSync, writeFileSync, readdirSync } from "node:fs";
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
const notices = readFileSync("THIRD_PARTY_NOTICES.txt", "utf8").trim();
if (notices.includes("--")) throw new Error("第三方聲明含有 HTML 註解分隔符");
const html = out + "index.html";
const page = readFileSync(html, "utf8").split("<!-- Qingxi notices\n")[0];
writeFileSync(html, page.trimEnd() + "\n<!-- Qingxi notices\n" + notices + "\n-->\n");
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
