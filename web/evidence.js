import {rankWeights} from './rank.js'
import net from './neural.js'
// Fixed-size scratch buffers avoid allocating arrays for every candidate.
const layers=net.layers.map(({w,b})=>({w:w.map(row=>Float64Array.from(row)),b:Float64Array.from(b),out:new Float64Array(b.length)}))
export function logit(inputs){
 let a=inputs
 for(let layer=0;layer<layers.length;layer++){
  const {w,b,out}=layers[layer]
  out.set(b)
  for(let k=0;k<a.length;k++){
   const row=w[k],x=a[k]
   if(!x)continue
   for(let j=0;j<out.length;j++)out[j]+=x*row[j]
  }
  if(layer<layers.length-1)for(let j=0;j<out.length;j++)if(out[j]<0)out[j]=0
  a=out
 }
 return a[0]
}
import model from './weights.js'
import {query,features,neuralFeatures,terms} from './features.js'

// Indexed documents are immutable. Keep indices in RAM only while their pages are reachable.
let indexes=new WeakMap()
export function clearIndexes(){indexes=new WeakMap()}
function* candidates(pages,keys){
 let postings=indexes.get(pages)
 if(postings){
  const found=new Set()
  for(const term of keys)for(const row of postings.get(term)||[])found.add(row)
  yield* [...found].sort((a,b)=>a.order-b.order)
  return
 }
 const cache=pages.length>1&&pages.reduce((total,p)=>total+p.length,0)<=1500000
 const wanted=new Set(keys)
 postings=new Map()
 let order=0
 for(let i=0;i<pages.length;i++){
  for(const line of pages[i].split(/(?<=[.!?।])\s+|\n+/u)){
   for(const body of line.match(/.{1,650}(?:\s|$)|.{1,650}/gu)||[]){
    const words=terms(body),row={i,body,words,order:order++}
    if(cache)for(const term of words){
     let list=postings.get(term)
     if(!list)postings.set(term,list=[])
     list.push(row)
    }
    if(words.some(w=>wanted.has(w)))yield row
   }
  }
 }
 if(cache)indexes.set(pages,postings)
}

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
 for(const doc of docs){
   let top
   for(const {i,body,words} of candidates(doc.pages,spec.keys)){
     if(top&&top.page!==i+1){best.push(top);top=null}
     const x=features(spec,body,words)
     const prior=x.reduce((z,f,j)=>z+f*model.weights[j],model.bias)
     const tamil=/[\u0b80-\u0bff]/u.test(q+body)
     const vector=neuralFeatures(spec,body,x,words)
     const relevance=vector.reduce((z,v,j)=>z+v*rankWeights[j],0)
     const raw=tamil?prior:logit(vector)
     const score=raw+(tamil?0.35:0)*relevance
     const accepted=(tamil?prior>=0.6&&x[0]>=0.6:(raw>=0.25&&x[0]>=0.35||prior>=0.6&&x[0]>=0.6))&&!x[6]&&!x[5]&&!x[8]
     if(!top||(accepted&&!top.accepted)||(accepted===top.accepted&&score>top.score))top={body,score,relevance,doc:doc.id,name:doc.name,page:i+1,
       accepted}
   }
   if(top)best.push(top)
 }
 best.sort((a,b)=>Number(b.accepted)-Number(a.accepted)||(b.score+0.10*b.relevance)-(a.score+0.10*a.relevance))
 const hits=best.slice(0,5)
 const first=hits[0]
 if(!first?.accepted)return {hits,answer:'No strong evidence found. Try a more specific question.'}
 const nums=s=>s.match(/\d+(?:[.,]\d+)?/g)?.join('|')
 const differs=spec.numeric&&best.some(h=>h.accepted&&nums(h.body)!==nums(first.body))
 return {hits,answer:differs?'Different figures appear in matching passages. Check the dates and units before drawing a conclusion.':first.body+' [1]',quoted:!differs}
}

// Extractive, with page references retained even when comparing multiple files.
export function research(docs,q){
 const match=q.trim().match(/^(?:compare|ஒப்பிடு)\s*[:：]\s*(.+)/i)
 if(match){
  const hits=[],lines=[]
  for(const doc of docs){
   const result=evaluate([doc],match[1])
   if(result.quoted){
    hits.push(result.hits[0])
    lines.push(doc.name+' ['+hits.length+'] — '+result.hits[0].body)
   }else lines.push(doc.name+' — '+result.answer)
  }
  return {hits,answer:lines.join('\n\n'),label:'DOCUMENT COMPARISON'}
 }
 if(!/^(summarize|summarise|summary|சுருக்கம்|சுருக்கமாக கூறு)( the)?( pdf| document)?[.!?]?$/i.test(q.trim()))return evaluate(docs,q)
 const hits=[]
 for(const d of docs){
  const freq=new Map(),rows=[]
  for(const [i,page] of d.pages.entries()){
   for(const body of page.split(/(?<=[.!?।])\s+|\n+/u)){
    const tokens=new Set(query(body).keys)
    if(tokens.size<3||body.length>600)continue
    rows.push({tokens,body,page:i+1})
    for(const t of tokens)freq.set(t,(freq.get(t)||0)+1)
   }
  }
  const score=r=>[...r.tokens].reduce((n,t)=>n+Math.log1p(freq.get(t)),0)/Math.sqrt(r.tokens.size)
  for(const row of rows)row.score=score(row)
  const used=new Set()
  for(const row of rows.sort((a,b)=>b.score-a.score)){
   if(used.has(row.page)||hits.some(h=>h.body===row.body))continue
   hits.push({doc:d.id,name:d.name,page:row.page,body:row.body})
   used.add(row.page)
   if(used.size>=3)break
  }
 }
 return {hits,label:'KEY PASSAGES',answer:hits.map((h,i)=>h.body+' ['+(i+1)+']').join('\n\n')||'No suitable sentences found.'}
}

export function preindex(docs){
 for(const {pages} of docs){
  if(pages.length>1&&!indexes.has(pages)&&pages.reduce((n,p)=>n+p.length,0)<=1500000){
   // Exhaust the generator to build postings without ranking any sentences.
   for(const _ of candidates(pages,[])){}
  }
 }
}
