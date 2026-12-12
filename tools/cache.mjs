import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "/index.html",
  ...readdirSync("dist/assets").map((f) => "/assets/" + f),
];
const version =
  "qingxi-" +
  createHash("sha256")
    .update(readFileSync("dist/index.html"))
    .digest("hex")
    .slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `
const name=${JSON.stringify(version)},files=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('qingxi-')&&k!==name)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=='GET')return
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(files.includes(path))e.respondWith(caches.open(name).then(async c=>await c.match(path)||fetch(e.request)))
})
`,
);
