import assert from 'node:assert/strict'
import {localAnswer as ask} from './assistant.js'
const checks=[
 ['practice python',4,'quiz'],['machine learning kelvi kelu',1,'quiz'],
 ['challenge me on SQL',5,'quiz'],['CPU சோதனை',19,'quiz'],
 ['illustrate gravity',26,'example'],['database udharnam sollu',15,'example'],
 ['give a real world example of SQL',5,'example'],['show Python definition and example',4,'both'],
 ['please quiz me on TinyML',41,'quiz'],['illustrate HTML',31,'example'],
 ['stack udharnam sollu',34,'example'],['practice queue',35,'quiz'],
 ['explain binary search with an example',36,'both'],['ESP32 kelvi kelu',40,'quiz'],
 ['what is a transformer',38,'definition'],['define gradient descent',39,'definition']]
let hits=0
for(const [q,id,mode] of checks){
 const x=ask(q)
 if(x.intent===id&&(x.quiz?'quiz':x.both?'both':x.showExample?'example':'definition')===mode)hits++
 else console.log(q)
}
console.log('Studio cases',hits,checks.length)
assert.equal(hits,checks.length)
assert.equal(ask('increase 150 by 20%').number,180)
assert.equal(ask('discount 500 by 12%').number,440)
assert.equal(ask('percentage change from 100 to 80').number,-20)
assert.match(ask('stats 1,2,3,4').text,/Median  ·  2.5/)
assert.match(ask('புள்ளிவிவரம் 2 3 4').text,/சராசரி/)
