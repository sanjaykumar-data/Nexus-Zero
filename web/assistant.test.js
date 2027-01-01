import assert from 'node:assert/strict'
import {localAnswer,loadFile} from './assistant.js'
const a=localAnswer('What is machine learning?')
assert.match(a.text,/patterns/)
assert.match(localAnswer('give an example',[a]).text,/house/)
assert.match(localAnswer('தமிழில்',[a]).text,/இயந்திர/)
assert.match(localAnswer('எனக்கு செயற்கை நுண்ணறிவு பற்றி சொல்லு').text,/மொழி/)
assert.match(localAnswer('25 * 12').text,/300$/)
assert.match(localAnswer('8 % of 250').text,/20$/)
assert.match(localAnswer('summarize: Rain fell. Rain filled rivers. Markets opened.').text,/Rain/)
assert.match(localAnswer('find tomorrow weather').text,/GGUF/)
await assert.rejects(loadFile(new Blob(['bad'])))
console.log('9 assistant checks passed')
import {research} from './evidence.js'
const docs=[{id:'a',name:'A',pages:['Turbine efficiency reached 91 percent.']},{id:'b',name:'B',pages:['Turbine efficiency reached 95 percent.']}]
assert.equal(research(docs,'Summary').hits.length,2)
assert.match(research(docs,'Compare: turbine efficiency').answer,/91[^]*95/)
assert.equal(research(docs,'சுருக்கம்').hits[1].doc,'b')
assert.equal(research(docs,'ஒப்பிடு: turbine efficiency').hits.length,2)
