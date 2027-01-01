import assert from 'node:assert/strict'
import {research,clearIndexes} from './evidence.js'
const pages=['Pump temperature was 70 degrees. Valve pressure reached 22 bar.','The pump costs 800 rupees.','பேருந்து கட்டணம் 40 ரூபாய் ஆகும்.']
const doc={name:'Study',id:'abc',pages}
let msg
globalThis.self={postMessage:m=>{msg=m}}
await import('./search-worker.js')
self.onmessage({data:{docs:[structuredClone(doc)],q:null,seq:0}})
assert.equal(msg.error,undefined)
for(const q of ['temperature','valve pressure','பேருந்து கட்டணம் எவ்வளவு?','pump cost','unknownword','"Valve pressure"','Summary','compare: pump']){
 const docs=[structuredClone(doc)]
 const expected=research(docs,q)
 self.onmessage({data:{docs,q,seq:1}})
 assert.deepEqual(msg.result,expected)
 assert.deepEqual(research(docs,q),expected)
}
clearIndexes()
console.log('PASS cached and worker results for 8 queries')
