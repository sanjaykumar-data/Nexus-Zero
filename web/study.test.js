import assert from 'node:assert/strict'
import {localAnswer as ask} from './assistant.js'
import topics from './topics.js'
const cases=[
 ['please explain Python with an example',4,2],['can you explain SQL with example',5,2],
 ['RAM definition and example',18,2],['machine learning example oda explain pannu',1,2],
 ['பைத்தான் எடுத்துக்காட்டுடன் விளக்கவும்',4,2],['CPU உதாரணத்துடன் விளக்கு',19,2],
 ['show me an example of gravity',26,1],['SQL example kudu',5,1],
 ['give me a quiz on GPU',20,3],['test me on IoT',21,3],['Python கேள்வி கேள்',4,3],['quiz me on database',15,3]]
let score=0
for(const [q,id,mode] of cases){
 const x=ask(q)
 if(x.intent===id&&(mode===3?x.quiz:mode===2?x.text.includes(topics[id][x.tamil?2:1])&&x.text.includes(topics[id][x.tamil?4:3]):x.text===topics[id][x.tamil?4:3]))score++
 else console.log('miss',q)
}
console.log('Study flows',score,cases.length)
assert.equal(score,cases.length)
const q=ask('quiz me on python')
assert.match(ask(q.quiz,[q]).text,/Correct/)
assert.match(ask('answer',[q]).text,/Python/)
assert.equal(ask('தமிழில்',[ask('explain Python with example')]).text,topics[4][2]+'\n\n'+topics[4][4])
assert.equal(ask('solve 2x + 5 = 17').number,6)
assert.equal(ask('தீர்க்கவும் -x-5=10').number,-15)
assert.match(ask('0x=1').text,/No solution/)
assert.match(ask('0x=0').text,/All real/)
assert.match(ask('3x=1').text,/1\/3/)
assert.equal(ask('ans*2',[ask('5x+10=20')]).number,4)
assert.equal(ask('DBMS example mattum').showExample,true)
assert.ok(ask('பைத்தான் பற்றி ஒரு கேள்வி கேள்').quiz)
