import topics from './topics.js'
const ta=s=>/[\u0b80-\u0bff]/u.test(s)
const words=s=>s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]
const ignored=new Set('what is are a an the to me please do you tell about explain define how can my in simple words meaning என்ன என்றால் பற்றி சொல்லு கூறு ஒரு எனக்கு விளக்கவும்'.split(' '))
const keys=s=>words(s).filter(w=>!ignored.has(w))
const samples=topics.flatMap(([patterns],intent)=>patterns.split('|').map(text=>({intent,x:new Set(keys(text))}))).filter(r=>r.x.size)
const freq=new Map()
for(const {x} of samples)for(const k of x)freq.set(k,(freq.get(k)||0)+1)
const weight=k=>1+Math.log((1+samples.length)/(1+(freq.get(k)||0)))
function intentOf(text){
 const x=new Set(keys(text))
 let winner=-1,score=0
 if(!x.size)return -1
 const size=a=>[...a].reduce((s,w)=>s+weight(w)**2,0)
 for(const r of samples){
  const overlap=new Set([...x].filter(w=>r.x.has(w)))
  const cosine=size(overlap)/Math.sqrt(size(x)*size(r.x))
  if(cosine>score){score=cosine;winner=r.intent}
 }
 return score>=.67?winner:-1
}
function summarize(text){
 const sentences=text.split(/(?<=[.!?।])\s+|\n+/u).filter(Boolean)
 const counts=new Map()
 const terms=sentences.map(s=>[...new Set(keys(s))])
 for(const row of terms)for(const k of row)counts.set(k,(counts.get(k)||0)+1)
 const score=row=>row.reduce((n,k)=>n+counts.get(k),0)/Math.sqrt(1+row.length)
 return sentences.map((s,i)=>({s,i,score:score(terms[i])})).sort((a,b)=>b.score-a.score).slice(0,Math.min(3,Math.max(1,Math.ceil(sentences.length/3)))).sort((a,b)=>a.i-b.i).map(r=>r.s).join(' ')
}
export function localAnswer(text,history=[]){
 const tamil=ta(text)
 const q=text.trim()
 const last=history.at(-1)
 const match=q.match(/^([+-]?\d+(?:\.\d+)?)\s*(\+|-|\*|×|x|\/|÷|% of)\s*([+-]?\d+(?:\.\d+)?)\s*=?$/i)
 if(match){
  const [,l,op,r]=match,a=Number(l),b=Number(r)
  const result=({'+':a+b,'-':a-b,'*':a*b,'×':a*b,x:a*b,'/':a/b,'÷':a/b,'% of':a*b/100})[op.toLowerCase()]
  return {text:Number.isFinite(result)?q.replace(/=$/,'')+' = '+Number(result.toPrecision(12)):'Cannot calculate this value.'}
 }
 const body=q.match(/^(?:summarize|summarise|சுருக்கம்)\s*[:：]\s*([\s\S]+)/i)
 if(body)return {text:summarize(body[1])}
 const example=/^(?:(?:show|give) (?:me )?(?:an? )?)?example[s]?|^(?:உதாரணம்|எடுத்துக்காட்டு)/i.test(q)
 const repeat=/^(?:in tamil|in english|தமிழில்|ஆங்கிலத்தில்|explain in tamil|explain in english)/i.test(q)
 const intent=example||repeat?last?.intent:intentOf(q)
 if(intent==null||intent<0)return {text:tamil?'இது என் உள்ளமைந்த பாடங்களில் இல்லை. Python, SQL அல்லது இயந்திரக் கற்றல் பற்றிக் கேட்கலாம். மற்ற கேள்விகளுக்கு உள்ளூர் GGUF மாதிரியைத் தேர்வு செய்யவும்.':'I can explain Python, SQL, machine learning and a few related topics, calculate or summarize pasted text. Select a local GGUF model for open-ended chat.'}
 const useTamil=/in tamil|தமிழில்/i.test(q)||(!/in english|ஆங்கிலத்தில்/i.test(q)&&(tamil||example&&last?.tamil))
 return {text:topics[intent][(example?3:1)+(useTamil?1:0)],intent,tamil:useTamil}
}
let runtime
export async function unload(){
 const old=runtime
 runtime=undefined
 if(old)await old.exit()
}
export async function loadFile(file){
 if(!file||file.size>1.8e9||await file.slice(0,4).text()!=='GGUF')throw Error('Choose a single GGUF chat model under 1.8 GB.')
 await unload()
 const {Wllama}=await import('./runtime.js')
 const instance=new Wllama({default:new URL('wllama.wasm',location.href).href})
 instance.setCompat(null)
 try{
  await instance.loadModel([file],{n_threads:1,n_ctx:3072,n_gpu_layers:0})
  runtime=instance
 }catch(e){await instance.exit().catch(()=>{});throw Error('Could not load this model. Try a smaller GGUF chat model in a current desktop browser.')}
}
export async function reply(engine,text,history,signal,write){
 if(engine==='lite')return localAnswer(text,history)
 const messages=[{role:'system',content:'Answer concisely in the language of the user. You have no web or PDF access. Say when unsure.'}]
 for(const turn of history.slice(-4))messages.push({role:'user',content:turn.q.slice(-350)},{role:'assistant',content:turn.text.slice(-550)})
 messages.push({role:'user',content:text})
 if(engine==='browser'){
  const session=await LanguageModel.create({signal})
  try{return {text:await session.prompt(messages.map(m=>m.role+': '+m.content).join('\n'),{signal})}}
  finally{session.destroy()}
 }
 if(!runtime)throw Error('Choose a GGUF file first.')
 let out=''
 await runtime.createChatCompletion({messages,stream:true,abortSignal:signal,max_tokens:384,temperature:0.35,onData:chunk=>{
  out+=chunk.choices?.[0]?.delta?.content||''
  if(!signal.aborted)write(out)
 }})
 if(!out.trim())throw Error('No reply. Try a shorter question or start a new chat.')
 return {text:out}
}
