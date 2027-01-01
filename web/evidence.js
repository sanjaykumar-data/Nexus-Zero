import model from './weights.js'
import {query,features} from './features.js'

export function evaluate(docs,q){
 const spec=query(q)
 if(!spec.keys.length)throw Error('Include a topic, name or number.')
 const best=[]
 for(const doc of docs)doc.pages.forEach((page,i)=>{
   let top
   for(const body of page.split(/(?<=[.!?।])\s+|\n+/u).flatMap(line=>line.match(/.{1,650}(?:\s|$)|.{1,650}/gu)||[])){
     const x=features(spec,body)
     if(!x[0])continue
     const score=x.reduce((z,f,j)=>z+f*model.weights[j],model.bias)
     if(!top||score>top.score)top={body,score,doc:doc.id,name:doc.name,page:i+1,
       accepted:score>=0.6&&x[0]>=0.6&&!x[6]&&!x[5]&&!x[8]}
   }
   if(top)best.push(top)
 })
 best.sort((a,b)=>Number(b.accepted)-Number(a.accepted)||b.score-a.score)
 const hits=best.slice(0,5)
 const first=hits[0]
 if(!first?.accepted)return {hits,answer:'No strong evidence found. Try a more specific question.'}
 const nums=s=>s.match(/\d+(?:[.,]\d+)?/g)?.join('|')
 const differs=spec.numeric&&best.some(h=>h.accepted&&nums(h.body)!==nums(first.body))
 return {hits,answer:differs?'Different figures appear in matching passages. Check the dates and units before drawing a conclusion.':first.body+' [1]',quoted:!differs}
}
