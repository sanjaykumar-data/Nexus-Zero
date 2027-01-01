import fs from 'node:fs'
import {evaluate} from './evidence.js'
const verses=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).filter((_,i)=>i%5===0)
let quoted=0,correct=0,falseHits=0
for(const [i,line] of verses.entries()){
 const pages=Array.from({length:20},(_,j)=>verses[(i+j-i%20+verses.length)%verses.length])
 const phrase=line.split(/\s+/).slice(0,2).join(' ')
 const question=phrase+' வரும் குறள் எது?'
 const result=evaluate([{pages}],question)
 if(result.quoted){
   quoted++
   if(result.hits[0].body===line)correct++
 }
 if(evaluate([{pages:pages.filter(p=>p!==line)}],question).quoted)falseHits++
}
console.log({total:verses.length,quoted,correct,falseHits})
