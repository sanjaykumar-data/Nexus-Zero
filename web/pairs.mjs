import fs from 'node:fs'
import {query,features,neuralFeatures} from './features.js'
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'))
const data=read(process.argv[2]).data, verses=read(process.argv[3])
let seed=17
const random=n=>Math.floor(((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)*n)
const pool=[],tasks=[],ta=[],tt=[]
for(const [i,article] of data.entries()){
 if(i%5===0)continue
 for(const {context,qas} of article.paragraphs){
  const sentences=context.split(/(?<=[.!?।])\s+|\n+/u).flatMap(line=>line.match(/.{1,650}(?:\s|$)|.{1,650}/gu)||[])
  pool.push(...sentences)
  for(const {question,answers} of qas){
   const start=answers[0]?.answer_start
   if(start==null)continue
   const pos=sentences.find(s=>{const a=context.indexOf(s);return a<=start&&a+s.length>start})
   if(pos)tasks.push([question,pos,sentences.filter(s=>!answers.some(a=>s.includes(a.text)))])
  }
 }
}
for(const [i,line] of verses.entries()){
 if(i%5===0)continue
 ta.push(line)
 const w=line.split(/\s+/)
 for(const n of [0,2])tt.push([w.slice(n,n+2).join(' ')+' வரும் குறள் எது?',line,[]])
}
const places='ஈரோடு சேலம் கோவை சென்னை மதுரை திருச்சி தஞ்சை நாமக்கல் திருப்பூர் கரூர் நெல்லை வேலூர் தேனி கடலூர் விழுப்புரம் காஞ்சிபுரம் தூத்துக்குடி கன்னியாகுமரி தருமபுரி கிருஷ்ணகிரி'.split(' ')
for(const place of places)for(const item of 'பயிற்சி தேர்வு பேருந்து கல்லூரி பள்ளி மாநாடு மன்றம் விழா கண்காட்சி மருத்துவம் நூலகம் விளையாட்டு சேர்க்கை'.split(' ')){
 const topic=place+' '+item
 const facts=['கட்டணம் '+(10+random(900))+' ரூபாய் ஆகும்.','தேதி '+(1+random(27))+' மார்ச் ஆகும்.','காலம் '+(1+random(30))+' நாட்கள் ஆகும்.','மொத்தம் '+(1+random(500))+' பேர்.'].map(s=>topic+' '+s)
 ta.push(...facts)
 for(const pos of facts)tt.push([topic+' '+pos.split(' ')[2]+' என்ன?',pos,facts.filter(s=>s!==pos)])
}
const fd=fs.openSync(process.argv[4],'w')
let count=0
function write(set,source,n){
 const buf=Buffer.alloc(n*26*4)
 const unique=[...new Set(source)]
 for(const [q,pos,local] of set){
  const spec=query(q),vec=s=>neuralFeatures(spec,s,features(spec,s)),x=vec(pos)
  const negatives=new Set(local.filter(s=>s!==pos))
  while(negatives.size<n){const s=unique[random(unique.length)];if(s!==pos)negatives.add(s)}
  let j=0
  for(const neg of negatives){
   const z=vec(neg)
   for(let k=0;k<26;k++)buf.writeFloatLE(x[k]-z[k],(26*j+k)*4)
   if(++j===n)break
  }
  fs.writeSync(fd,buf);count+=j
 }
}
write(tasks,pool,96)
write(tt,ta,96)
fs.closeSync(fd)
console.log({english:tasks.length,tamil:tt.length,comparisons:count})
