import assert from 'node:assert/strict'
import {capabilities, plan, openModel, fitConversation} from './engines.js'

const missing=capabilities({})
assert.equal(missing.wasm,false)
assert.equal(plan(missing).threads,1)
const shared={shared:true,wasm:true,gpu:true}
const low={...shared,cores:2,memory:2}
const high={...shared,cores:16,memory:8}
assert.equal(plan(low).name,'light')
assert.equal(plan(low,'auto',true).gpu,false)
assert.equal(plan({...low,cores:6,memory:0}).name,'balanced')
assert.equal(plan(high).threads,8)
assert.equal(plan({...high,shared:false}).threads,1)
assert.equal(plan(high,'light').threads,2)
assert.equal(plan(high,'extended').context,6144)
assert.equal(plan(high,'auto',true).gpu,true)
assert.equal(plan({...high,gpu:false},'extended',true).gpu,false)
assert.equal(plan({...high,cores:1},'extended').threads,1)

// Simulate memory pressure. The integration build separately checks the bundled API.
const attempts=[]
let exits=0
const mock=()=>({
 setCompat:x=>assert.equal(x,null),
 loadModel:async(_,settings)=>{
  attempts.push(settings)
  if(settings.n_gpu_layers||settings.n_threads>1)throw Error('allocation failed')
 },
 getModelMetadata:()=>({hparams:{nCtxTrain:1024}}),
 getNumThreads:()=>1,
 exit:async()=>{exits++}
})
const loaded=await openModel(mock,{},plan(high,'auto',true))
assert.equal(loaded.settings.fallback,true)
assert.equal(loaded.settings.context,1024)
assert.equal(exits,2)
assert.deepEqual(attempts.map(x=>x.n_gpu_layers),[99999,0,0])
await assert.rejects(openModel(()=>{throw Error('memory')},{},plan(low)),/Nexus Lite/)
const runtime={tokenize:async s=>[...s]}
const system={role:'system',content:'test'}
const turns=Array.from({length:20},(_,n)=>({q:'question '+n,text:'answer '+n}))
const c=new AbortController()
const input=await fitConversation(runtime,plan(high),system,'தமிழ்',turns,c.signal)
assert.equal(input.messages.length,26)
assert.equal(input.messages[1].content,'question 8')
assert.equal(input.messages.at(-1).content,'தமிழ்')
assert.equal(input.messages.at(-2).content,'answer 19')
assert.equal(input.maxTokens,768)
const short=await fitConversation(runtime,plan(low),system,'x'.repeat(1250),turns,c.signal)
assert.equal(short.messages.length,2)
assert.equal(short.maxTokens,122)
await assert.rejects(fitConversation(runtime,plan(low),system,'a'.repeat(1800),turns,c.signal),/too long/)
c.abort()
await assert.rejects(fitConversation(runtime,plan(low),system,'Hi',turns,c.signal),{name:'AbortError'})
console.log('PASS adaptive profiles, mocked runtime retries, context fitting and cancellation')
