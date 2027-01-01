import model from './actions.js'
import topics from './topics.js'
const [vocab,packed]=model
const W=packed.map(([scale,data])=>Float32Array.from(atob(data),c=>((c.charCodeAt(0)<<24)>>24)*scale))
function linear(x,w){
 const y=new Float32Array(w.length/x.length)
 for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++)y[j]+=x[i]*w[i*y.length+j]
 return y
}
function norm(x){
 const s=Math.sqrt(x.reduce((a,b)=>a+b*b,0)/16+1e-5)
 return x.map(v=>v/s)
}
function soft(x){
 const m=Math.max(...x),p=x.map(v=>Math.exp(v-m)),s=p.reduce((a,b)=>a+b)
 return p.map(v=>v/s)
}
const vocabulary=new Map(vocab.map((w,i)=>[w,i]))
export function classify(words){
 const ids=words.slice(-15).map(w=>vocabulary.get(w)??1).concat(2)
 let rows=ids.map((id,i)=>W[0].slice(id*16,id*16+16).map((v,j)=>v+W[1][(16-ids.length+i)*16+j]))
 for(const b of [2,6]){
  const qkv=rows.map(x=>linear(norm(x),W[b]))
  // Only the classification token feeds the output in the final layer.
  const start=b===6?rows.length-1:0
  rows=rows.slice(start).map((x,i)=>{
   const q=qkv[i+start].subarray(0,16)
   const alpha=soft(qkv.map(r=>q.reduce((s,a,j)=>s+a*r[16+j],0)/4))
   const h=new Float32Array(16)
   qkv.forEach((r,k)=>{for(let j=0;j<16;j++)h[j]+=alpha[k]*r[32+j]})
   const y=linear(h,W[b+1]).map((a,j)=>a+x[j])
   const f=linear(norm(y),W[b+2]).map(a=>Math.max(0,a))
   return linear(f,W[b+3]).map((a,j)=>a+y[j])
  })
 }
 const p=soft(Array.from(linear(norm(rows.at(-1)),W[10])))
 return Math.max(...p)>.65?p.indexOf(Math.max(...p)):-1
}
const names=['','Machine learning','AI','Overfitting','Python','SQL','Data science','Precision & recall','Nexus Zero','Linear regression','Neural network','Supervised learning','Unsupervised learning','Classification','Deep learning','Database','Algorithm','Operating system','RAM','CPU','GPU','IoT','Mean','Median','Standard deviation','Photosynthesis','Gravity','Ohm’s law','Cloud computing','Large language model',"API", "HTML", "CSS", "JavaScript", "Stack", "Queue", "Binary search", "Recursion", "Transformer", "Gradient descent", "ESP32", "TinyML"]
const terms=topics.flatMap(([a],id)=>a.split('|').concat(names[id].toLowerCase()).map(s=>[s.replace(/^(what is |explain |learn )/,'').replace(/ (meaning|என்றால் என்ன)$/,''),id])).filter(([k,id])=>k&&id).sort((a,b)=>b[0].length-a[0].length)
export function study(s,last,ta){
 if(last?.quiz&&/^(a|b|c|answer|பதில்)$/.test(s)){
  const good=s===last.quiz
  return {intent:last.intent,tamil:last.tamil,text:(last.tamil?(good?'சரி! ':'விடை '):(good?'Correct! ':'Answer '))+last.quiz.toUpperCase()+' · '+names[last.intent]+'\n'+topics[last.intent][last.tamil?2:1]}
 }
 if(!/example|sample|use case|quiz|test me|test pannu|ask me|உதாரண|எடுத்துக்காட்டு|வினா|கேள்வி|சோதனை|eduthukaattu|udharnam|kelvi|illustrat|practice|challenge/.test(s)||s.length>160)return
 const input=' '+s+' '
 const found=terms.find(([k])=>input.includes(' '+k+' '))
 const id=found?.[1]??last?.intent
 if(!id||!topics[id])return
 const words=(found?input.replace(' '+found[0]+' ',' topic '):s).trim().split(/ +/)
 for(let i=0;i<words.length;i++)if(words[i]==='mattum')words[i]='only'
 if(words.some(w=>!vocab.includes(w)&&!['an','me','just','only','one','real','world','simple','ஒரு','பற்றி','மட்டும்','காட்டு','சொல்லுங்க','la','kodu','kudu','oda','pls','too','also','it','the','more'].includes(w)))return
 const mode=classify(words.filter(w=>!['பற்றி','ஒரு'].includes(w)))
 const tamil=/in english|english la/.test(s)?false:!!(ta||/tamil|kudu|pannu|oda|mattum|kelvi|udharnam|eduthukaattu/.test(s)||(!found&&last?.tamil))
 const def=topics[id][tamil?2:1],example=topics[id][tamil?4:3]
 const quiz=/quiz|test me|test pannu|ask me|வினா|கேள்வி|சோதனை|kelvi|practice|challenge/.test(s)
 if(mode===3&&quiz){
  const opts=[1+(id+3)%(topics.length-1),1+(id+8)%(topics.length-1)],pos=Math.floor(Math.random()*3)
  opts.splice(pos,0,id)
  return {intent:id,tamil,quiz:'abc'[pos],text:(tamil?'இந்த உதாரணம் எந்தத் தலைப்புக்கு பொருந்தும்?':'Which concept does this example illustrate?')+'\n'+example+'\n'+opts.map((v,i)=>'ABC'[i]+') '+names[v]).join('\n')}
 }
 if(quiz||![1,2].includes(mode))return
 return {intent:id,tamil,showExample:true,both:mode===2,text:(mode===2?def+'\n\n':'')+example}
}
