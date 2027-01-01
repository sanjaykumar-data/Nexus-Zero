import {localAnswer as ask} from './assistant.js'
import assert from 'node:assert/strict'
const cases=['machne lern ing','artifical inteligence','overfitingg','pythoon programing','structured querry languge','dta scince','linar regresion','neurl netwrk','supervisd learnng','unsupervisd learnng','clasifiction','dep learnin','databse','algorithem','oprating systm','randm acces memory','graphcs processng unit','intern t of thngs','standrd deviaton','photosyntesis','gravtaton','clod computng','large languge modl','இயந்தர கறறல்','செயறகை நுணணறிவு','தரவுதளம்','ஒளிச்சேர்கை','இயஙகுதளம']
const ids=[1,2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,20,21,24,25,26,28,29,1,2,15,25,17]
const other=['database crash','python syntax error','gravity movie','cloud storage prices','algorithm jobs','deep sea','internet speed','how to buy a laptop','tomorrow forecast','data entry','what is my password','புத்தகம் விலை']
const hits=cases.filter((q,i)=>ask(q).intent===ids[i]).length
const errors=other.filter(q=>ask(q).intent!==undefined)
console.log({hits,total:cases.length,errors})
assert.ok(hits>=18)
assert.equal(errors.length,0)
