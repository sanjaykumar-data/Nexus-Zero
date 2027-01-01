import {evaluate} from './evidence.js'
import fs from 'node:fs'
let total=0,attempt=0,correct=0
for(const [i,article] of JSON.parse(fs.readFileSync(process.argv[2],'utf8')).data.entries()){
 if(i%5)continue
 for(const {context,qas} of article.paragraphs){
  for(const {question,answers} of qas){
   total++
   let r
   try{r=evaluate([{pages:[context]}],question)}catch(e){if(e.message.startsWith('Include a topic'))continue;throw e}
   if(!r.quoted)continue
   attempt++
   if(answers.some(a=>r.hits[0].body.toLowerCase().includes(a.text.toLowerCase())))correct++
  }
 }
}
console.log({total,attempt,correct})
