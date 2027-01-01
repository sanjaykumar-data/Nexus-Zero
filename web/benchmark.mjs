import {readFileSync} from 'node:fs'
import {research} from './evidence.js'
import {performance} from 'node:perf_hooks'
const sections=JSON.parse(readFileSync(process.argv[2],'utf8')).data.filter((_,i)=>i%5===0).flatMap(a=>a.paragraphs)
const docs=[{id:'bench',name:'Sample',pages:sections.slice(0,400).map(p=>p.context)}]
const times=[],out=[]
for(const n of [0,16,34,83,108,132,154,175,193,210,234,255,274,298,315,337,352,371,398,399]){
 const q=sections[n].qas[0].question
 const start=performance.now()
 const r=research(docs,q)
 times.push(performance.now()-start)
 out.push([r.answer,r.hits.map(h=>[h.page,h.body])])
}
const cold=times.shift()
times.sort((a,b)=>a-b)
console.error({pages:docs[0].pages.length,cold,median:times[9],slowest:times.at(-1)})
console.log(JSON.stringify(out))
