import assert from 'node:assert/strict'
import {localAnswer as ask,predict} from './assistant.js'
import {tools} from './skills.js'
import topics from './topics.js'
for(const [i,[alias]] of topics.entries()){
 if(!i)continue
 assert.equal(ask(alias.split('|')[0]).intent,i,alias)
}
assert.equal(ask('(12+3)*4^2').number,240)
assert.equal(ask('ans/2',[ask('5*4')]).number,10)
assert.equal(ask('-2^2').number,-4)
assert.equal(ask('2^3^2').number,512)
assert.equal(ask('1/0').number,undefined)
assert.equal(ask('what is pythno').intent,4)
assert.match(ask('compare python and sql').text,/SQL/i)
assert.equal(ask('என் பெயர் என்ன?',[ask('My name is Sanjay')]).text,'Sanjay')
assert.match(predict('what is pyth'),/python/)
assert.match(predict('ஒளிச்சே'),/ஒளிச்சேர்க்கை/)
assert.match(tools('time in London',new Date(0),[]).text,/Europe/)
assert.match(ask('சென்னையில் இப்போது மணி என்ன').text,/Kolkata/)
console.log('PASS 29 study topics and 12 reasoning, clock, completion and context checks')
assert.match(ask('hi how are you').text,/day/)
assert.match(ask('எப்படி இருக்கீங்க').text,/நாள்/)
assert.match(ask('epdi iruka').text,/நாள்/)
assert.match(ask('குறள் 1').text,/அகர/)
assert.equal(ask('next',[ask('Kural 1')]).verse,1)
assert.equal(ask('அகர முதல வரும் குறள் எது?').verse,0)
assert.equal(ask('திருக்குறள் 1330').verse,1329)
assert.match(ask('Kural 1331').text,/1330/)
assert.equal(ask('அப்போ ஜப்பான்?',[ask('currency of India')]).field,'currency')
assert.match(ask('what about France?',[ask('capital of Japan')]).text,/Paris/)
console.log('PASS conversation, country context and Kural')
