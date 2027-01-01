import {research,clearIndexes} from './evidence.js'

let worker,seq=0
const requests=new Map()
export function clearSearch(){
 worker?.terminate()
 worker=null
 clearIndexes()
 for(const request of requests.values())request.reject(Error('Library changed. Try again.'))
 requests.clear()
}
export async function runSearch(docs,q){
 if(typeof Worker==='undefined'||!docs.length)return q===null?null:research(docs,q)
 try{
  if(!worker){
   worker=new Worker(new URL('./search-worker.js',import.meta.url),{type:'module'})
   worker.onmessage=({data})=>{
    const r=requests.get(data.seq)
    if(!r)return
    requests.delete(data.seq)
    if(data.error)r.reject(Error(data.error))
    else r.resolve(data.result)
   }
   worker.onerror=()=>{
    const failed=[...requests.values()]
    requests.clear()
    clearSearch()
    for(const r of failed)r.fallback()
   }
  }
 }catch{return q===null?null:research(docs,q)}
 return new Promise((resolve,reject)=>{
  const id=++seq
  requests.set(id,{resolve,reject,fallback:()=>{try{resolve(q===null?null:research(docs,q))}catch(e){reject(e)}}})
  try{worker.postMessage({seq:id,docs,q})}
  catch(e){requests.delete(id);reject(e)}
 })
}
