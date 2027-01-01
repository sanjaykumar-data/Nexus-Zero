const extra=__EXTRAS__
const CACHE='nexus-evidence-__VERSION__'
const core=['/','/library.js','/studio.css','/app.webmanifest','/mark.svg','/tamil.woff2','/tamil-license.txt','/features.js','/evidence.js','/weights.js','/neural.js','/language.js','/voice.js','/rank.js','/vault.js','/ui.js','/search-instance.js','/search-worker.js','/assistant.js','/engines.js','/topics.js','/skills.js','/study.js','/actions.js','/match.js','/tiny.js','/decoder.js','/coeff.js','/verses.js','/everyday.js','/catalog.js','/runtime.js','/wllama.wasm','/build/pdf.min.mjs','/build/pdf.worker.min.mjs']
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

// Read the selected worker's cache only. Never inspect user files or messages.
self.addEventListener('message',event=>{
 if(event.data!=='offline-check'||!event.ports[0])return
 const reply=data=>event.ports[0].postMessage(data)
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE)
  const paths=core.concat(extra)
  let total=0,models=0,gguf=0,count=0
  const weights=['/tiny.js','/actions.js','/coeff.js','/neural.js','/weights.js']
  for(const path of paths){
   const response=await cache.match(path)
   if(!response?.ok)continue
   const size=(await response.blob()).size
   if(!size)continue
   count++;total+=size
   if(weights.includes(path))models+=size
   if(path==='/runtime.js'||path==='/wllama.wasm')gguf+=size
  }
  reply({total,models,gguf,count,expected:paths.length})
 })().catch(()=>reply({error:true})))
})
