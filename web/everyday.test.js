import {everyday,clock} from './everyday.js'
import {localAnswer} from './assistant.js'
import {countries,elements} from './catalog.js'
import assert from 'node:assert/strict'
process.env.TZ='Asia/Kolkata'
const midnight=new Date('2026-12-31T18:30:00Z')
for(const text of ['இன்னைக்கு டேட் என்ன?', 'இன்னிக்கு தேதி என்ன','இன்று என்ன தேதி?', 'இன்றைய தேதி என்ன','இன்னைக்கி டேட் என்ன','innaiku date enna','inniku date enna','what is today’s date?', 'today date','What day is it today?','today date and time','இன்னைக்கு என்ன கிழமை?']){
 assert.match(clock(text,midnight),/2027/,text)
}
assert.match(clock('நேற்று என்ன தேதி?',midnight),/2026/)
assert.match(clock('tomorrow',midnight),/2 January/)
assert.match(clock('current time',midnight),/12:00/)
assert.match(clock('what is the date?',new Date('2024-02-28T20:00Z')),/29 February/)
assert.match(clock('what time is it?',new Date('2026-12-31T18:29:00Z')),/11:59/)
assert.equal(clock('What is the exam date?'),null)
assert.equal(clock('இன்று வானிலை என்ன?'),null)
assert.equal(clock('what is time complexity?'),null)
assert.match(localAnswer('5 km to m').text,/5000 m/)
assert.match(localAnswer('இந்தியாவின் தலைநகரம் என்ன?').text,/New Delhi/)
assert.match(localAnswer('what is the currency of Japan?').text,/JPY/)
assert.match(localAnswer('atomic number of iron').text,/26/)
assert.match(localAnswer('ஆக்சிஜனின் அணு எண் என்ன').text,/8/)
assert.equal(countries.length,249)
assert.equal(elements.length,118)
process.env.TZ='America/New_York'
assert.match(clock('today',midnight),/2026/)
assert.match(clock('time and date in India',midnight),/2027/)
console.log('PASS calendar, timezone boundaries, units, factual lookup and non-calendar exclusions')
assert.match(clock('in 10 days',midnight),/10 January 2027/)
assert.match(clock('5 days ago',midnight),/26 December 2026/)
const india=localAnswer('capital of India')
assert.match(localAnswer('what is its currency?', [india]).text,/INR/)
