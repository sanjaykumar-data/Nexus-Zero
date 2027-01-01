import {derive,seal,unseal} from './vault.js'
import assert from 'node:assert/strict'
const salt=crypto.getRandomValues(new Uint8Array(16))
const k=await derive('test-only fixture',salt)
const v=await seal(k,'a',{text:'தமிழ்'})
assert.deepEqual(await unseal(k,v),{text:'தமிழ்'})
await assert.rejects(unseal(await derive('wrong password',salt),v))
await assert.rejects(unseal(k,{...v,id:'b'}))
new Uint8Array(v.body)[0]^=1
await assert.rejects(unseal(k,v))
console.log('vault round trip, wrong key, record binding and tampering passed')
