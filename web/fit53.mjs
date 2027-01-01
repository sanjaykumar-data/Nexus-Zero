import {features} from './match.js'
import topics from './topics.js'
import fs from 'node:fs'
const aliases=topics.flatMap(([p],id)=>p.split('|').map(s=>[s.normalize().toLowerCase(),id])).filter(([s,id])=>id&&s.length>=7)
const pairs=new Map()
function add(q,t,label){pairs.set(q+'|'+t,[...features(q,t),label])}
for(const [s,id] of aliases){
 for(let i=1;i<s.length-2;i+=3){
  const q=s.slice(0,i)+s.slice(i+1,-1)
  add(q,s,1)
  add(s.slice(0,i)+s[i+1]+s[i]+s.slice(i+2),s,1)
  add(s.slice(0,i)+s[i]+s.slice(i),s,1)
 }
 for(const [t,k] of aliases)if(k!==id&&Math.abs(s.length-t.length)<5)add(t,s,0)
 for(const extra of [' cost',' price',' jobs',' code',' book',' விலை',' exam',' error',' update',' யார்'])add(s+extra,s,0)
}
fs.writeFileSync('pairs53.json',JSON.stringify([...pairs.values()]))
console.log(aliases.length,pairs.size)
