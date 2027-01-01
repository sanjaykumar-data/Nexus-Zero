import {study} from './study.js'
import {choose} from './decoder.js'
import {everyday} from './everyday.js'
import topics from './topics.js'
const ta=s=>/[\u0b80-\u0bff]/u.test(s)
const words=s=>s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]
const ignored=new Set('what is are a an the to me please do you tell about explain define how can my in simple words meaning என்ன என்றால் பற்றி சொல்லு கூறு ஒரு எனக்கு விளக்கவும்'.split(' '))
const keys=s=>words(s).filter(w=>!ignored.has(w))
const samples=topics.flatMap(([patterns],intent)=>patterns.split('|').map(text=>({intent,x:new Set(keys(text))}))).filter(r=>r.x.size)
const freq=new Map()
for(const {x} of samples)for(const k of x)freq.set(k,(freq.get(k)||0)+1)
const weight=k=>1+Math.log((1+samples.length)/(1+(freq.get(k)||0)))
const size=a=>[...a].reduce((s,w)=>s+weight(w)**2,0)
const lookup=new Map()
for(const sample of samples){
 sample.norm=size(sample.x)
 for(const token of sample.x){
  if(!lookup.has(token))lookup.set(token,[])
  lookup.get(token).push(sample)
 }
}
// Alternative descriptions for the local vector index, aligned to topic IDs.
const descriptions=[
 '',
 'learn patterns from training data|predict from past examples',
 'machines simulate human intelligence|computers perform intelligent tasks',
 'high training accuracy poor test performance|memorizes training data',
 'programming language for automation and scripting',
 'language to query database tables|select rows from tables',
 'extract insights from data using statistics',
 'true positives false positives false negatives',
 'offline pdf assistant',
 'predict continuous values using straight line',
 'connected artificial neurons with weights',
 'learn from labeled examples|training with known answers',
 'learn patterns without labels|group unlabeled data',
 'predict categories from inputs|தரவை வகைகளாக பிரிப்பது',
 'neural networks with many layers',
 'store and organize structured information',
 'step by step procedure to solve a problem',
 'manage hardware resources and processes',
 'computers store temporary data|temporary working memory for programs',
 'execute computer instructions',
 'parallel graphics processing',
 'connected sensors and devices',
 'sum divided by count',
 'middle number after sorting|middle value sorted list',
 'square root of variance',
 'plants make food using sunlight|தாவரங்கள் உணவு தயாரிக்கின்றன',
 'objects fall to earth|planets stay in orbit',
 'relationship between voltage current resistance',
 'rent computing resources over internet',
 'predict next token|predict next word in text'
]
const fillers=new Set('na naa enna pathi sollu sollunga ethuku ethukku edhuku use panrom tamil la pls explain வேலை செய்கிறது எதுக்கு பயன்படுது சொல்லுங்க எப்படி எதற்கு பயன்படும் சொல்லுங்கள்'.split(' '))
const normalizeQuery=s=>words(s).filter(w=>!fillers.has(w)).join(' ')
const stop=new Set('which and used from after by find makes does did with for of using on it as'.split(' '))
function concepts(s){
 return new Set(keys(s).filter(w=>!stop.has(w)).map(w=>w.replace('labelled','labeled').replace(/^(learn|predict|manage|execute)s$/,'$1')))
}
const vectors=descriptions.flatMap((s,id)=>s.split('|').map(x=>[id,concepts(x)]))
function related(s){
 const x=concepts(s)
 if(x.size<2||x.size>12)return -1
 let best=0,second=0,id=-1
 for(const [i,y] of vectors){
  const n=[...y].filter(k=>x.has(k)).length
  if(n<2)continue
  const score=n/Math.sqrt(x.size*y.size)
  if(score>best){
   if(i!==id)second=best
   id=i;best=score
  }else if(i!==id)second=Math.max(second,score)
 }
 return best>=.78&&best-second>.08?id:-1
}

function intentOf(text){
 const x=new Set(keys(text))
 let winner=-1,score=0
 if(!x.size)return -1
 const norm=size(x),matches=new Map()
 for(const token of x)for(const row of lookup.get(token)||[]){
  matches.set(row,(matches.get(row)||0)+weight(token)**2)
 }
 for(const [row,overlap] of matches){
  const cosine=overlap/Math.sqrt(norm*row.norm)
  if(cosine>score){score=cosine;winner=row.intent}
 }
 if(score>=.67)return winner
 const input=[...x].join(' ')
 if(input.length>=5&&input.length<60){
  const near=new Set()
  for(const row of samples){
   const target=[...row.x].join(' ')
   if(Math.abs(target.length-input.length)>1)continue
   let i=0
   while(i<input.length&&target[i]===input[i])i++
   const a=input.slice(i),b=target.slice(i)
   if(a.slice(1)===b||a===b.slice(1)||a.slice(1)===b.slice(1)||
     (a[0]===b[1]&&a[1]===b[0]&&a.slice(2)===b.slice(2)))near.add(row.intent)
  }
  if(near.size===1)return [...near][0]
 }
 return -1
}
function summarize(text){
 const sentences=text.split(/(?<=[.!?।])\s+|\n+/u).filter(Boolean)
 const counts=new Map()
 const terms=sentences.map(s=>[...new Set(keys(s))])
 for(const row of terms)for(const k of row)counts.set(k,(counts.get(k)||0)+1)
 const score=row=>row.reduce((n,k)=>n+counts.get(k),0)/Math.sqrt(1+row.length)
 return sentences.map((s,i)=>({s,i,score:score(terms[i])})).sort((a,b)=>b.score-a.score).slice(0,Math.min(3,Math.max(1,Math.ceil(sentences.length/3)))).sort((a,b)=>a.i-b.i).map(r=>r.s).join(' ')
}
export function greeting(text){
 const value=text.normalize('NFC').trim().replace(/[\s!?.👋🙂😊🙏\uFE0F]+$/gu,'')
 return /^(?:hi+|hai+|he+y+|hello+|vanakkam|வணக்கம்|ஹாய்|ஹை|ஹலோ|ஹலோ)(?:\s+(?:nexus(?: zero)?|there|bro))?$/iu.test(value)
}
export function localAnswer(text,history=[]){
 const direct=everyday(text,new Date(),history)
 if(direct)return direct
 const tamil=ta(text)
 const q=text.trim()
 if(greeting(q))return {text:tamil||/^vanakkam/i.test(q)?'வணக்கம்! நான் Nexus Zero. இன்று என்ன உதவி வேண்டும்?':'Hi! I’m Nexus Zero. What would you like to learn today?'}
 const last=history.at(-1)
 const lesson=study(words(q).join(' '),last,tamil)
 if(lesson)return lesson
 const pair=q.replace(/^(?:compare|difference between|ஒப்பிடு) /i,'').replace(/(?: ஒப்பிடு| வித்தியாசம்)?[?]*$/,'').split(/ (?:vs\.?|and|versus|மற்றும்) /i)
 if(pair.length===2){
  const ids=pair.map(intentOf)
  if(ids.every(id=>id>0)&&ids[0]!==ids[1])return {text:ids.map((id,i)=>pair[i]+' — '+topics[id][tamil?2:1]).join('\n\n')}
 }
 const stats=q.match(/^(mean|average|median|sum|சராசரி|மத்திய மதிப்பு|கூட்டுத்தொகை)\s*[:：]?\s+([-+.\d,\s]+)$/i)
 if(stats){
  const values=stats[2].trim().split(/[,\s]+/).map(Number)
  if(values.every(Number.isFinite)){
   const n=values.length,kind=stats[1].toLowerCase()
   values.sort((a,b)=>a-b)
   const total=values.reduce((a,b)=>a+b,0)
   const result=['sum','கூட்டுத்தொகை'].includes(kind)?total:['median','மத்திய மதிப்பு'].includes(kind)?(values[(n-1)>>1]+values[n>>1])/2:total/n
   if(Number.isFinite(result))return {text:kind+' = '+Number(result.toPrecision(12)),number:result}
  }
 }
 const calc=q.replace(/^(?:calculate|கணக்கிடு)\s*:?\s*/i,'').replace(/₹|ரூபாய்/g,'').trim().replace(/^ans\b/i,m=>Number.isFinite(last?.number)?String(last.number):m)
 const match=calc.match(/^([+-]?\d+(?:\.\d+)?)\s*(\+|-|\*|×|x|\/|÷|% of)\s*([+-]?\d+(?:\.\d+)?)\s*=?$/i)
 if(match){
  const [,l,op,r]=match,a=Number(l),b=Number(r)
  const result=({'+':a+b,'-':a-b,'*':a*b,'×':a*b,x:a*b,'/':a/b,'÷':a/b,'% of':a*b/100})[op.toLowerCase()]
  return {number:result,text:Number.isFinite(result)?calc.replace(/=$/,'')+' = '+Number(result.toPrecision(12)):'Cannot calculate this value.'}
 }
 const body=q.match(/^(?:summarize|summarise|சுருக்கம்)\s*[:：]\s*([\s\S]+)/i)
 if(body)return {text:summarize(body[1])}
 const example=/^(?:(?:show|give) (?:me )?(?:an? )?)?example[s]?|^(?:உதாரணம்|எடுத்துக்காட்டு)/i.test(q)
 const repeat=/^(?:in tamil|in english|தமிழில்|ஆங்கிலத்தில்|explain in tamil|explain in english)/i.test(q)
 const topic=q.replace(/^(?:in tamil|in english|தமிழில்|ஆங்கிலத்தில்|explain in tamil|explain in english)\s+/i,'').replace(/\s+(?:in tamil|in english|தமிழில்|ஆங்கிலத்தில்)$/i,'')
 const cleanTopic=normalizeQuery(topic)
 let detected=intentOf(topic)
 if(detected<0&&cleanTopic!==topic)detected=intentOf(cleanTopic)
 if(detected<0)detected=related(cleanTopic)
 if(detected<0)detected=tolerant(cleanTopic)
 const colloquial=/^(தமிழ்ல சொல்லு|தமிழ்ல சொல்லுங்க|tamil la sollu|english la sollu|தமிழில் சொல்லுங்கள்)[?.!]*$/i.test(q)
 const intent=detected>=0?detected:(example||repeat||colloquial?last?.intent:-1)
 if(intent==null||intent<0)return {text:tamil?'இது என் உள்ளமைந்த பாடங்களில் இல்லை. Python, SQL அல்லது இயந்திரக் கற்றல் பற்றிக் கேட்கலாம். மற்ற கேள்விகளுக்கு உள்ளூர் GGUF மாதிரியைத் தேர்வு செய்யவும்.':'I don’t have that answer in Lite. I can check dates, convert units, look up countries and elements, explain study topics and summarize text. Select a local GGUF model for open-ended chat.'}
 const useTamil=Boolean(/in tamil|தமிழில்|tamil la|\b(na|naa|sollu|sollunga|ethukku|kudu)\b/i.test(q)||(!/in english|ஆங்கிலத்தில்/i.test(q)&&(tamil||example&&last?.tamil)))
 const language=/english la|in english|ஆங்கிலத்தில்/i.test(q)?false:useTamil
 const showExample=example||((repeat||colloquial)&&last?.intent===intent&&last?.showExample)
 if((repeat||colloquial)&&last?.both&&intent===last.intent)return {text:topics[intent][language?2:1]+'\n\n'+topics[intent][language?4:3],intent,tamil:language,both:true,showExample:true}
 return {text:topics[intent][(showExample?3:1)+(language?1:0)],intent,tamil:language,showExample:!!showExample}
}
import {capabilities, plan, openModel, fitConversation} from './engines.js'
let runtime, settings
export async function unload(){
 const old=runtime
 runtime=settings=undefined
 if(old)await old.exit()
}
export async function loadFile(file,profile=plan(capabilities())){
 if(!file||file.size>1.8e9||file.size<24||await file.slice(0,4).text()!=='GGUF')throw Error('Choose a single GGUF chat model under 1.8 GB.')
 await unload()
 const {Wllama}=await import('./runtime.js')
 const loaded=await openModel(()=>new Wllama({default:new URL('wllama.wasm',location.href).href}),file,profile)
 runtime=loaded.instance
 settings=loaded.settings
 return settings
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
 const request=await fitConversation(runtime,settings,messages[0],text,history,signal)
 let out=''
 await runtime.createChatCompletion({messages:request.messages,stream:true,abortSignal:signal,max_tokens:request.maxTokens,temperature:0.35,onData:chunk=>{
  out+=chunk.choices?.[0]?.delta?.content||''
  if(!signal.aborted)write(out)
 }})
 if(!out.trim())throw Error('No reply. Try a shorter question or start a new chat.')
 return {text:out}
}

// Character trigram counts and a prefix index trained only on bundled questions.
const counts=new Map(),prefixes=new Map()
for(const [aliases] of topics.slice(1)){
 for(const alias of aliases.split('|')){
  const term=keys(alias).join(' ')
  if(!term||/^(why|who|learn|use) /.test(term))continue
  const q=ta(term)?term+' என்றால் என்ன?':'what is '+term+'?'
  for(let i=0;i<q.length;i++){
   const ctx=q.slice(Math.max(0,i-2),i)
   if(!counts.has(ctx))counts.set(ctx,new Map())
   const row=counts.get(ctx)
   row.set(q[i],(row.get(q[i])||0)+1)
   if(i>=3){
    const start=q.slice(0,i)
    if(!prefixes.has(start))prefixes.set(start,new Set())
    prefixes.get(start).add(q[i])
   }
  }
 }
}
// Only cache paths in the bundled question trie, never arbitrary typing.
const completionCache=new Map()
export function predict(prefix){
 let s=prefix.trimStart().normalize().toLowerCase()
 if(s.length>=3&&!ta(s)&&!prefixes.has(s)&&prefixes.has('what is '+s)){
  let term=predict('what is '+s).slice(8,-1)
  for(let i=s.length;i<term.length;i++){
   if(term[i]===' '&&prefixes.get('what is '+term.slice(0,i))?.has('?')){
    term=term.slice(0,i)
    break
   }
  }
  return term+' na enna?'
 }
 if(!prefixes.has(s))return ''
 const path=[]
 while(prefixes.has(s)){
  if(completionCache.has(s)){s=completionCache.get(s);break}
  path.push(s)
  const row=counts.get(s.slice(-2))
  s+=choose(s,prefixes.get(s),row)
 }
 for(const p of path)completionCache.set(p,s)
 return s
}

import weights53 from './coeff.js'
import {features} from './match.js'
const targets=samples.map(r=>[[...r.x].join(' '),r.intent]).filter(([t,id])=>id&&t.length>=7)
function tolerant(text){
 const q=keys(text).join(' ')
 if(q.length<6||q.length>48)return -1
 const scores=new Map()
 for(const [target,id] of targets){
  if(Math.abs(q.length-target.length)>2||q.split(' ').length!==target.split(' ').length)continue
  const f=features(q,target)
  if(f[0]<.70)continue
  const logit=f.reduce((sum,v,i)=>sum+weights53[i+1]*v,weights53[0])
  scores.set(id,Math.max(scores.get(id)??-Infinity,logit))
 }
 const [first,second]=[...scores].sort((a,b)=>b[1]-a[1])
 return first&&first[1]>1.5&&(!second||first[1]-second[1]>1)?first[0]:-1
}
