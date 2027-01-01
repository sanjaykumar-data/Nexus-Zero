import {logits} from './decoder.js'
import model from './tiny.js'
import {predict} from './assistant.js'
import assert from 'node:assert/strict'
import verses from './verses.js'
import topics from './topics.js'
const text=topics.flatMap(row=>row.slice(1))
const groups=[verses,text.filter(x=>/^[\x00-\x7F]*$/.test(x)),text.filter(x=>/[^\x00-\x7F]/.test(x))]
const seen=new Map()
function train(s){
 for(let i=2;i<s.length;i++){
  const key=s.slice(i-2,i)
  if(!seen.has(key))seen.set(key,new Map())
  const row=seen.get(key)
  row.set(s[i],(row.get(s[i])||0)+1)
 }
}
for(const g of groups)train(g.filter((_,i)=>i%10).join('\n').toLowerCase())
train(topics.map(r=>r[0].replaceAll('|','\n')).join('\n').toLowerCase())
for(const g of groups){
 const s=g.filter((_,i)=>i%10===0).join('\n').toLowerCase()
 let hits=0,base=0,total=0
 for(let i=32;i<s.length;i++){
  const p=logits(s.slice(i-32,i))
  assert.ok(p.every(Number.isFinite))
  hits+=Number(model[0][p.indexOf(Math.max(...p))]===s[i])
  const row=seen.get(s.slice(i-2,i))
  base+=Number((row?[...row].sort((a,b)=>b[1]-a[1])[0][0]:' ')===s[i])
  total++
 }
 console.log({hits,base,total})
 assert.ok(hits/total>.25)
}
assert.match(predict('what is '),/^what is .+\?$/)
assert.equal(predict('private unknown text'),'')
assert.equal(predict('pyth'),'python na enna?')
assert.equal(predict('mach'),'machine learning na enna?')
assert.equal(predict('pyth'),predict('PYTH'))
assert.ok(predict('python p').startsWith('python p'))
