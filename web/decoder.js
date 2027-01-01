import model from './tiny.js'
const [chars,packed]=model
const [E,P,A,B,C,D,H]=packed.map(([scale,data])=>Float32Array.from(atob(data),c=>((c.charCodeAt(0)<<24)>>24)*scale))
function project(x,w){
 const y=new Float32Array(w.length/x.length)
 for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++)y[j]+=x[i]*w[i*y.length+j]
 return y
}
function norm(x){
 const scale=Math.sqrt(x.reduce((s,u)=>s+u*u,0)/40+.00001)
 return x.map(u=>u/scale)
}
// The first attention projection depends only on character and position.
const projections=new Map()
export function logits(prompt){
 const s=(prompt||'\n').slice(-32)
 let x
 const rows=Array.from(s,(c,i)=>{
  const offset=Math.max(0,chars.indexOf(c))*40
  x=P.slice(i*40,i*40+40).map((p,j)=>p+E[offset+j])
  const id=offset*32+i
  if(projections.has(id))return projections.get(id)
  const row=project(norm(x),A)
  if(projections.size>=512)projections.delete(projections.keys().next().value)
  projections.set(id,row)
  return row
 })
 const h=new Float32Array(40)
 for(const start of [0,20]){
  const q=rows.at(-1).subarray(start,start+20)
  const scores=rows.map(row=>q.reduce((a,u,j)=>a+u*row[40+start+j],0)/Math.sqrt(20))
  const mx=Math.max(...scores),exp=scores.map(a=>Math.exp(a-mx)),total=exp.reduce((a,b)=>a+b)
  rows.forEach((row,i)=>{for(let j=start;j<start+20;j++)h[j]+=row[80+j]*exp[i]/total})
 }
 const y=project(h,B).map((u,j)=>u+x[j])
 const f=project(norm(y),C).map(u=>Math.max(0,u))
 return project(norm(project(f,D).map((u,j)=>u+y[j])),H)
}
export function choose(prompt,options,counts){
 if(options.size===1)return options.values().next().value
 const p=logits(prompt)
 const score=c=>(p[chars.indexOf(c)]??-20)+.4*Math.log(counts.get(c))
 return [...options].sort((a,b)=>score(b)-score(a))[0]
}
