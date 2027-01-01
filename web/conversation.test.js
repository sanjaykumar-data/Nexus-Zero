import {localAnswer as ask} from './assistant.js'
import assert from 'node:assert/strict'
const cases=[
 ['python na enna',4],['machine learning pathi sollu',1],['CPU என்ன வேலை செய்கிறது',19],['டேட்டாபேஸ் எதுக்கு பயன்படுது',15],
 ['explain how computers store temporary data',18],['what learns from labelled examples',11],['which language is used to query tables',5],
 ['what makes objects fall to earth',26],['how do plants make food',25],['what predicts the next token',29],['what is the middle number after sorting',23],
 ['how to find the sum divided by count',22],['what manages hardware resources',17],['ram ethukku use panrom',18],['gpu பற்றி சொல்லுங்க',20],
 ['தாவரங்கள் எப்படி உணவு தயாரிக்கின்றன',25],['தரவை எப்படி வகைகளாக பிரிப்பது',13],['what is the square root of variance',24],
 ['how much does ram cost',undefined],['what is the weather in Paris',undefined],['who won the game',undefined],['what is the meaning of life',undefined]]
const score=fn=>cases.filter(([q,i])=>fn(q).intent===i).length
console.log('Current',score(ask),'/',cases.length)
for(const [q,i] of cases)if(ask(q).intent!==i)console.log(q,ask(q).intent)
assert.equal(score(ask),cases.length)
const first=ask('python na enna')
assert.equal(first.tamil,true)
const ex=ask('example kudu',[first])
assert.equal(ex.intent,4)
assert.notEqual(ex.text,first.text)
assert.equal(ask('in english',[ex]).tamil,false)
assert.equal(ask('தமிழ்ல சொல்லு',[ask('what is sql')]).intent,5)
