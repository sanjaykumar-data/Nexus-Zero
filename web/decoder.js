import model from './tiny.js'
const [chars,packed]=model
const [E,P,A,B,C,D,H]=packed.map(([scale,data])=>Float32Array.from(atob(data),c=>((c.charCodeAt(0)<<24)>>24)*scale))
function project(x,w){
 const y=new Float32Array(w.length/x.length)
 for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++)y[j]+=x[i]*w[i*y.length+j]
 return y
}
function norm(x){
 const scale=Math.sqrt(x.reduce((s,u)=>s+u*u,0)/24+.00001)
 return x.map(u=>u/scale)
}
export function logits(prompt){
 const s=(prompt||'\n').slice(-24)
 let x
 const rows=Array.from(s,(c,i)=>{
  const offset=Math.max(0,chars.indexOf(c))*24
  x=P.slice(i*24,i*24+24).map((p,j)=>p+E[offset+j])
  return project(norm(x),A)
 })
 const q=rows.at(-1).subarray(0,24)
 const scores=rows.map(row=>q.reduce((a,u,j)=>a+u*row[j+24],0)/Math.sqrt(24))
 const mx=Math.max(...scores),exp=scores.map(a=>Math.exp(a-mx)),total=exp.reduce((a,b)=>a+b)
 const h=new Float32Array(24)
 rows.forEach((row,i)=>{for(let j=0;j<24;j++)h[j]+=row[48+j]*exp[i]/total})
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
