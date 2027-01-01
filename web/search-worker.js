import {research,preindex} from './evidence.js'
const recent=new Map()
let size=0
function reuse(doc){
 const old=recent.get(doc.id)
 if(old){
  recent.delete(doc.id)
  recent.set(doc.id,old)
  return {...doc,pages:old.pages}
 }
 const chars=doc.pages.reduce((n,s)=>n+s.length,0)
 if(chars<=1500000){
  while(recent.size&&(size+chars>2400000||recent.size>=16)){
   const id=recent.keys().next().value
   size-=recent.get(id).chars
   recent.delete(id)
  }
  recent.set(doc.id,{chars,pages:doc.pages})
  size+=chars
 }
 return doc
}
self.onmessage=({data:{docs,q,seq}})=>{
 try{self.postMessage({result:q===null?preindex(docs.map(reuse)):research(docs.map(reuse),q),seq})}
 catch(e){self.postMessage({error:e.message,seq})}
}
