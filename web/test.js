import {evaluate} from './evidence.js'
import assert from 'node:assert/strict'
const cases=[
 ['What was the turbine efficiency?',['Turbine maintenance cost 25.','The turbine efficiency reached 94 percent.'],2],
 ['What is the bus fare?',['Bus departure is 9 am.','Bus fare is 12 rupees.'],2],
 ['Where is the new campus?',['The new campus is in Erode.','Campus construction cost is 42 lakh.'],1],
 ['மருத்துவமனை எங்கே?',['மருத்துவமனை மதுரையில் உள்ளது.'],1],
 ['பேருந்து கட்டணம் எவ்வளவு?',['பேருந்து கட்டணம் 40 ரூபாய் ஆகும்.'],1],
 ['What is the oven temperature?',['Oven cleaning costs 23.'],0],
 ['What is the ticket price?',['Ticket price is pending.'],0],
 ['How many buses arrived?',['Buses arrived yesterday.'],0],
 ['எரிபொருள் விலை எவ்வளவு?',['எரிபொருள் விலை தெரியவில்லை.'],0],
 ['What is solar efficiency?',['Solar efficiency is 23 percent.','Solar efficiency is 19 percent.'],0],
 ['What is the capital of Spain?',['Paris is in France.'],0],
 ['What was the insurance premium?',['Premium insurance fees are pending.','Insurance premium was 8700 rupees.'],2]
]
for(const [q,pages,want] of cases){
 const r=evaluate([{id:'a',name:'A',pages}],q)
 const got=r.quoted?r.hits[0].page:0
 console.log(got===want?'PASS':'FAIL',q,got)
 if(got!==want)process.exitCode=1
 if(got)assert(pages[got-1].includes(r.hits[0].body))
}
