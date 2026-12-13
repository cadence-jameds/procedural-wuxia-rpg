
const name="qingxi-pages-procedural-wuxia-rpg-ab1efe94fc707eae",files=["/procedural-wuxia-rpg/index.html","/procedural-wuxia-rpg/assets/index-9lWznEgg.css","/procedural-wuxia-rpg/assets/index-BvVpskDS.js"]
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('qingxi-pages-procedural-wuxia-rpg-')&&k!==name)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=='GET')return
 const path=url.pathname==='/procedural-wuxia-rpg/'?'/procedural-wuxia-rpg/index.html':url.pathname
 if(files.includes(path))e.respondWith(caches.open(name).then(async c=>await c.match(path)||fetch(e.request)))
})
