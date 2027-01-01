import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const storage=new Map(),listeners={}
const cache={put:async(k,v)=>storage.set(k,v),match:async k=>storage.get(k)?.clone(),addAll:async paths=>{for(const p of paths)storage.set(p,await context.fetch(p))}}
const context={URL,Response,atob,Uint8Array,
 self:{location:{origin:'https://example.org'},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(k,v)=>listeners[k]=v},
 caches:{open:async()=>cache,keys:async()=>[]},
 fetch:async path=>new Response(fs.readFileSync('dist'+(path==='/'?'/index.html':path)))}
vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),context)
for(const type of ['install','activate'])await new Promise((waitUntil)=>listeners[type]({waitUntil}))
context.fetch=()=>{throw Error('Network disconnected')}
for(const path of storage.keys()){
 const res=await new Promise(respondWith=>listeners.fetch({respondWith,request:{method:'GET',url:'https://example.org'+path}}))
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),fs.readFileSync('dist'+(path==='/'?'/index.html':path)))
}
console.log(storage.size,'offline assets match')
async function inspect(){
 let result
 await new Promise((resolve,reject)=>listeners.message({data:'offline-check',ports:[{postMessage:x=>{result=x}}],waitUntil:p=>p.then(resolve,reject)}))
 return result
}
const report=await inspect()
console.log('Cache report',JSON.stringify(report))
assert.equal(report.count,report.expected)
assert.equal(report.count,storage.size)
assert.ok(report.models>30000&&report.total>report.gguf)
storage.delete('/tiny.js')
assert.equal((await inspect()).count,report.count-1)
console.log('PASS offline verification and missing-model detection')
