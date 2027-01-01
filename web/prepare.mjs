import fs from 'node:fs'
import {features,query,neuralFeatures} from './features.js'
const corpus=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).data
const data=[]
for(const [i,article] of corpus.entries()){
 for(const {context,qas} of article.paragraphs){
  const sentences=context.split(/(?<=[.!?।])\s+|\n+/u).flatMap(line=>line.match(/.{1,650}(?:\s|$)|.{1,650}/gu)||[])
  for(const {question,answers} of qas){
   const spec=query(question)
   const candidates=sentences.map(s=>[neuralFeatures(spec,s,features(spec,s)),Number(answers.some(a=>s.toLowerCase().includes(a.text.toLowerCase())))])
   data.push([i, candidates])
  }
 }
}
fs.writeFileSync(process.argv[3],JSON.stringify(data))
