const CACHE='nexus-evidence-__VERSION__'
const core=['/','/library.js','/studio.css','/tamil.woff2','/tamil-license.txt','/features.js','/evidence.js','/weights.js','/neural.js','/language.js','/voice.js','/rank.js','/vault.js','/ui.js','/search-instance.js','/search-worker.js','/assistant.js','/topics.js','/skills.js','/study.js','/actions.js','/match.js','/tiny.js','/decoder.js','/coeff.js','/verses.js','/everyday.js','/catalog.js','/runtime.js','/wllama.wasm','/build/pdf.min.mjs','/build/pdf.worker.min.mjs']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await cache.addAll(core)
 const res=await fetch('/assets.json')
 if(!res.ok)throw Error('Missing PDF resources')
 const files=await res.json()
 for(const [url,content] of Object.entries(files)){
   const data=Uint8Array.from(atob(content),c=>c.charCodeAt(0))
   await cache.put(url,new Response(data,{headers:{'Content-Type':url.endsWith('.wasm')?'application/wasm':'application/octet-stream'}}))
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const key of await caches.keys())if(key.startsWith('nexus-evidence-')&&key!==CACHE)await caches.delete(key)
})()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(url.origin!==self.location.origin||event.request.method!=='GET')return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE)
  const path=url.pathname==='/index.html'?'/':url.pathname
  return await cache.match(path)||new Response('Asset not available offline',{status:404})
 })())
})
