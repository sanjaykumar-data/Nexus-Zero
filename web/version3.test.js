import {LocalLanguageModel} from './language.js'
import {evaluate} from './evidence.js'
import {listen,read} from './voice.js'
import assert from 'node:assert/strict'
const lm=new LocalLanguageModel()
lm.learn('The moon is bright. The moon is bright. The moon shines. தமிழில் வணக்கம் நண்பா.')
assert.equal(lm.generate('The moon'),'is bright')
assert.equal(lm.generate('தமிழில்'),'வணக்கம் நண்பா')
assert.equal(lm.generate('missing'),'')
let message=''
globalThis.window={SpeechRecognition:class{start(){throw Error('must not run')}}}
listen('ta-IN',()=>{},m=>message=m)
assert.match(message,/No offline/)
window.speechSynthesis={getVoices:()=>[{localService:false,lang:'en-US'}],speak:()=>assert.fail()}
read('hello',m=>message=m)
assert.match(message,/No installed/)
let passed=0
for(const city of ['பவானி','தருமபுரம்','புதுச்சேரி','நாகை','பொள்ளாச்சி'])
 for(const item of ['படிப்பு','கருத்தரங்கம்','நிகழ்ச்சி','பாடநெறி']){
  const r=evaluate([{pages:[city+' '+item+' பதிவு தேதி 15 ஏப்ரல்.',city+' '+item+' கட்டணம் 450 ரூபாய் ஆகும்.']}],city+' '+item+' கட்டணம் எவ்வளவு?')
  if(r.quoted&&r.hits[0].page===2)passed++
 }
console.log('Tamil synthetic cases:',passed,'/20')
assert.equal(passed,20)
