import {rankWeights} from './rank.js'
import net from './neural.js'
export function logit(inputs){
 let a=inputs
 for(const [i,{w,b}] of net.layers.entries()){
   a=b.map((bias,j)=>{
     const z=a.reduce((sum,x,k)=>sum+x*w[k][j],bias)
     return i===net.layers.length-1?z:Math.max(0,z)
   })
 }
 return a[0]
}
import model from './weights.js'
import {query,features,neuralFeatures} from './features.js'

export function evaluate(docs,q){
 const phrase=q.trim().match(/^[“"]([^"”]+)[”"]$/u)?.[1]||
   q.trim().match(/^(.+?)\s+(?:வரும்|உள்ள|இடம்பெறும்|கொண்ட)\s+(?:குறள்|வரி|பக்கம்|வாக்கியம்)\s*(?:எது|என்ன)?\s*[?？]?$/u)?.[1]
 if(phrase){
   const normalize=s=>s.normalize('NFC').toLowerCase().replace(/\s+/gu,' ').trim()
   const needle=normalize(phrase.replace(/^[“"]|[”"]$/gu,''))
   if(!needle)throw Error('Enter a phrase to find.')
   const hits=[]
   for(const doc of docs)doc.pages.forEach((page,i)=>{
     if(hits.length>=5||!normalize(page).includes(needle))return
     const body=page.split(/(?<=[.!?।])\s+|\n+/u).find(line=>normalize(line).includes(needle))
     const source=(body||page).normalize('NFC').replace(/\s+/gu,' ').trim()
     const at=source.toLowerCase().indexOf(needle)
     const excerpt=source.length<=650?source:source.slice(Math.max(0,at-65),at+needle.length+65)
     hits.push({doc:doc.id,name:doc.name,page:i+1,body:excerpt})
   })
   return {hits,quoted:!!hits.length,answer:hits.length?hits[0].body+' [1]':'Exact phrase not found.'}
 }
 const spec=query(q)
 if(!spec.keys.length)throw Error('Include a topic, name or number.')
 const best=[]
 for(const doc of docs)doc.pages.forEach((page,i)=>{
   let top
   for(const body of page.split(/(?<=[.!?।])\s+|\n+/u).flatMap(line=>line.match(/.{1,650}(?:\s|$)|.{1,650}/gu)||[])){
     const x=features(spec,body)
     if(!x[0])continue
     const prior=x.reduce((z,f,j)=>z+f*model.weights[j],model.bias)
     const tamil=/[\u0b80-\u0bff]/u.test(q+body)
     const vector=neuralFeatures(spec,body,x)
     const relevance=vector.reduce((z,v,j)=>z+v*rankWeights[j],0)
     const raw=tamil?prior:logit(vector)
     const score=raw+(tamil?0.35:0)*relevance
     const accepted=(tamil?prior>=0.6&&x[0]>=0.6:(raw>=0.25&&x[0]>=0.35||prior>=0.6&&x[0]>=0.6))&&!x[6]&&!x[5]&&!x[8]
     if(!top||(accepted&&!top.accepted)||(accepted===top.accepted&&score>top.score))top={body,score,relevance,doc:doc.id,name:doc.name,page:i+1,
       accepted}
   }
   if(top)best.push(top)
 })
 best.sort((a,b)=>Number(b.accepted)-Number(a.accepted)||(b.score+0.10*b.relevance)-(a.score+0.10*a.relevance))
 const hits=best.slice(0,5)
 const first=hits[0]
 if(!first?.accepted)return {hits,answer:'No strong evidence found. Try a more specific question.'}
 const nums=s=>s.match(/\d+(?:[.,]\d+)?/g)?.join('|')
 const differs=spec.numeric&&best.some(h=>h.accepted&&nums(h.body)!==nums(first.body))
 return {hits,answer:differs?'Different figures appear in matching passages. Check the dates and units before drawing a conclusion.':first.body+' [1]',quoted:!differs}
}
