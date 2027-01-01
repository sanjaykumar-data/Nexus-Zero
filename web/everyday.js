import {tools} from './skills.js'
import {countries,elements} from './catalog.js'
const tamil=/[\u0b80-\u0bff]/
const clean=s=>s.normalize('NFC').toLowerCase().replace(/[’']s\b/g,'').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
const tanglish=/\b(?:innaiku|inniku|innaiki|iniku|innaikku|innaki|indru|ippo|ippa|enna|mani|naalaiku|nethu|sollu|thethi|thedhi|neram)\b/
const relative=/today|tomorrow|yesterday|இன்று|இன்றைய|இன்னைக்கு|இன்னிக்கி|இன்னைக்கி|நாளை|நாளைக்கு|நேற்று|நேத்து|innaiku|inniku|innaiki|iniku|innaikku|innaki|indru|naalaiku|nethu/
export function clock(question,now=new Date()){
 const s=clean(question).replace(/என்ன(?:ன்னு|ங்க|து|ப்பா)?$/u,' என்ன').replace(/\s+/g,' ').trim()
 .replace(/\b(?:inaiku|iniki|inniki|innaik(i|u)|innakki|innikku|innaikki|inaikku|innaikkuu)\b/g,'innaiku')
 .replace(/இன்னைக்கு|இன்னிக்கி|இன்னைக்கி|இன்னிக்கீ|இன்னிக்கு/gu,'இன்று')
 .replace(/என்னதேதி|என்னடேட்/gu,'என்ன தேதி')
 const delta=s.match(/^(?:(?:what (?:will be|is) (?:the )?date |date )?(?:in|after) (\d{1,4}) days(?: from today)?|(\d{1,4}) days (ago|from today|later)|(\d{1,4}) (?:நாட்கள்|நாள்) (பிறகு|கழித்து|முன்பு|முன்)(?: என்ன தேதி| தேதி என்ன)?)$/u)
 if(!s||s.length>145||/["“”]/.test(question)||(!delta&&/\d/.test(question))||/^(summari|compare|சுருக்கம்|ஒப்பிடு)/.test(s))return null
 const ta=tamil.test(s)||tanglish.test(s)
 const time=/\b(time|mani|neram|clock)\b|மணி|நேரம்|டைம்/.test(s)
 const date=/\b(date|day|thedhi|thethi|kilamai|kizhamai|naal)\b|தேதி|திகதி|கிழமை|நாள்|டேட்/.test(s)
 const onlyDate=relative.test(s)
 const allowed=/^(?:hi|hey|hello|nexus|zero|what|whats|which|is|it|the|of|now|current|please|tell|give|show|me|and|time|date|day|today|todays|tomorrow|yesterday|week|month|year|right|local|in|india|indian|ist|tamil|english|clock|can|you|for|ennanga|enaku|enakku|pls|plz|enna|ennaiku|innaiku|inniku|innaiki|iniku|innaikku|innaki|indru|ippo|ippa|ippozhuthu|naalaiku|nethu|sollu|sollunga|mani|thethi|thedhi|neram|kilamai|kizhamai|naal|ஹாய்|வணக்கம்|என்ன|எது|எந்த|எவ்வளவு|எத்தனை|இன்று|இன்றைய|இன்னைக்கு|இன்னிக்கி|இன்னைக்கி|நாளை|நாளைக்கு|நேற்று|நேத்து|இப்போ|இப்ப|இப்பொழுது|இப்போது|தற்போது|தற்போதைய|தேதி|திகதி|கிழமை|நாள்|டேட்|டைம்|நேரம்|மணி|வாரம்|மாதம்|வருடம்|ஆண்டு|இந்த|இந்திய|இந்தியாவில்|சொல்|சொல்லு|சொல்லுங்க|சொல்லுங்கள்|தமிழில்|மற்றும்|என்னன்னு|என்னங்க|என்னது|என்னோட|என்னடா|என்னைக்கு|இப்போதைய|கூறு|காட்டு|எத்தன|எவ்வளவு|எப்படி)$/
 if(!delta&&!s.split(' ').every(w=>allowed.test(w)))return null
 if(!delta&&!date&&!time&&!onlyDate&&!/\b(month|year)\b|மாதம்|வருடம்|ஆண்டு/.test(s))return null
 const local=ta?'ta-IN':'en-IN'
 const zone=/\b(india|indian|ist)\b|இந்திய/.test(s)?'Asia/Kolkata':Intl.DateTimeFormat().resolvedOptions().timeZone.replace('Asia/Calcutta','Asia/Kolkata')
 const shift=delta?Number(delta[1]||delta[2]||delta[4])*(/ago|முன்பு|முன்/.test(s)?-1:1):/tomorrow|நாளை|naalaiku/.test(s)?1:/yesterday|நேற்று|நேத்து|nethu/.test(s)?-1:0
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now).map(p=>[p.type,p.value]))
 const day=new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day+shift))
 const result=[]
 if(!time||date||onlyDate)result.push(new Intl.DateTimeFormat(local,{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(day))
 if(time&&!shift)result.push(new Intl.DateTimeFormat(local,{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).format(now))
 return result.join(' · ')+' ('+zone+')'
}
const aliases=new Map()
function add(name,row){if(name)aliases.set(clean(name),row)}
let names
try{names=new Intl.DisplayNames(['ta'],{type:'region'})}catch{}
for(const row of countries){
 const [code,name]=row
 add(name,row)
 if(names&&/^[A-Z]{2}$/.test(code))add(names.of(code),row)
 if(code==='IN')for(const k of ['இந்தியாவின்','இந்தியா','இந்தியாவுக்கு','india','indhiya'])add(k,row)
 if(code==='US')for(const k of ['USA','United States','America','அமெரிக்கா','அமெரிக்காவின்'])add(k,row)
 if(code==='GB')add('United Kingdom',row)
}
const ordered=[...aliases.keys()].filter(Boolean).sort((a,b)=>b.length-a.length)
const elementNames={'தங்கம்':'gold','தங்கத்தின்':'gold','வெள்ளி':'silver','இரும்பு':'iron','ஆக்சிஜன்':'oxygen','ஆக்ஸிஜன்':'oxygen','ஹைட்ரஜன்':'hydrogen','கார்பன்':'carbon','ஆக்சிஜனின்':'oxygen','இரும்பின்':'iron'}
const units={
 km:['m',1000],m:['m',1],cm:['m',.01],mm:['m',.001],ft:['m',.3048],inches:['m',.0254],miles:['m',1609.344],
 kg:['g',1000],g:['g',1],mg:['g',.001],lb:['g',453.59237],l:['l',1],ml:['l',.001],
 days:['s',86400],hours:['s',3600],minutes:['s',60],seconds:['s',1]}
export function everyday(question,now=new Date(),history=[]){
 const tool=tools(question,now,history);if(tool)return tool
 const q=question.trim().normalize('NFC'),s=clean(q),ta=tamil.test(s)||tanglish.test(s)
 if(!q||q.length>200||/^(summari|compare|சுருக்கம்|ஒப்பிடு)/.test(s))return null
 const chat=conversation(s,history);if(chat)return chat
 const result=clock(q,now)
 if(result)return {text:result,source:'Device clock'}
 const conversion=q.match(/^(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*°?([a-z]+)\s+(?:to|in|into)\s+°?([a-z]+)\s*[?]?$/i)
 if(conversion){
  const n=Number(conversion[1]),a=conversion[2].toLowerCase(),b=conversion[3].toLowerCase()
  let value
  if(a==='c'&&b==='f')value=n*1.8+32
  else if(a==='f'&&b==='c')value=(n-32)/1.8
  else if(units[a]&&units[b]&&units[a][0]===units[b][0])value=n*units[a][1]/units[b][1]
  if(Number.isFinite(value))return {text:n+' '+a+' = '+Number(value.toPrecision(10))+' '+b,number:value,source:'Unit conversion'}
 }
 if(/\b(capital|currency|continent|region|thala nagaram|thalainagaram)\b|தலைநகர|நாணய|கண்டம்/.test(s)){
  const padded=' '+s+' '
  let country=ordered.find(k=>padded.includes(' '+k+' ')||tamil.test(k)&&s.startsWith(k+'வின் '))
  if(!country&&s.split(' ').every(k=>/^(what|is|its|the|and|how|about|currency|capital|region|continent|அதன்|நாணயம்|தலைநகரம்|என்ன)$/u.test(k)))country=history.at(-1)?.country
  if(country){
   const [code,name,city,currency,region]=aliases.get(country)
   const cash=/currency|நாணய/.test(s),area=/continent|region|கண்டம்/.test(s)
   const label=cash?(ta?'நாணயக் குறியீடு':'Currency'):area?(ta?'பகுதி':'Region'):(ta?'தலைநகரம்':'Capital')
   const field=cash?currency:area?region:city
   if(field)return {text:(ta&&names?names.of(code):name)+' · '+label+' — '+field,source:'Offline country table',country,field:cash?'currency':area?'region':'capital'}
  }
 }
 if(/\b(atomic|element|symbol|periodic|chemical)\b|அணு|தனிம|குறியீடு/.test(s)){
  const tokens=s.split(' ').map(t=>elementNames[t]||t)
  const number=s.match(/(?:atomic number|element|அணு எண்)\s+(\d+)$/)
  const i=number?Number(number[1])-1:elements.findIndex(([name])=>tokens.includes(name.toLowerCase()))
  const index=i>=0?i:elements.findIndex(([,symbol])=>q.split(/[^a-zA-Z]+/).includes(symbol))
  if(elements[index]){
   const [name,symbol,mass]=elements[index]
   return {text:name+' ('+symbol+') · '+(ta?'அணு எண்':'Atomic number')+' '+(index+1)+' · '+(ta?'அணு நிறை':'Atomic mass')+' ≈ '+mass+' u',source:'Offline periodic table'}
  }
 }
 if(/\b(weather|news|live score|stock price)\b|வானிலை|செய்திகள்/.test(s)&&/today|now|current|latest|live|இன்று|இப்போ|இன்னைக்கு|தற்போதைய|innaiku|inniku/.test(s))return {text:ta?'இதற்கு நேரடித் தகவல் தேவை. இணையமின்றி என்னால் சரிபார்க்க முடியாது.':'I cannot verify this live information offline.',source:'Offline'}
 return null
}

import verses from './verses.js'
const normalized=verses.map(clean)
function conversation(s,history){
 const last=history.at(-1)
 const ta=tamil.test(s)||/^(epdi|eppadi|nalla|nandri|enna|vanakkam|appo)/.test(s)
 const answer=(en,tn)=>({text:ta?tn:en,source:'Nexus Lite'})
 if(/^(hi |hello |ஹாய் |வணக்கம் )?(how are you( doing)?|how s it going|எப்படி இருக்க(ீங்க|ீங்கப்பா|ிறாய்|ிறீர்கள்|ே|ா)?|நல்லா இருக்கியா|ep+p?adi iruk(k)?(a|inga)|epdi iruka|epdi irukka|நலமா)$/.test(s))
  return answer('I’m ready to chat. How’s your day going?','பேசத் தயாரா இருக்கேன். உங்க நாள் எப்படி போகுது?')
 if(/^(i m (good|fine)|i am (good|fine)|நல்லா இருக்கேன்|nalla iruken|nalla irukken)$/.test(s))
  return answer('Good to hear! What are you working on today?','சந்தோஷம்! இன்னைக்கு என்ன வேலை பண்ணிட்டு இருக்கீங்க?')
 if(/^(thanks( a lot)?|thank you( so much)?|நன்றி|ரொம்ப நன்றி|nandri)$/.test(s))return answer('You’re welcome!','மகிழ்ச்சி!')
 if(/^(bye|goodbye|see you|போயிட்டு வரேன்)$/.test(s))return answer('Take care!','போயிட்டு வாங்க!')
 if(/^(help|what can you do|என்ன செய்ய முடியும்|உன்னால என்ன பண்ண முடியும்|enna panna mudiyum)$/.test(s))return answer('Try “capital of Japan”, “currency?”, “Kural 1”, “explain gravity” or “(18+2)*5”. For free-form writing, select Local GGUF.','“ஜப்பான் தலைநகரம்”, “அதன் நாணயம்”, “குறள் 1”, “ஒளிச்சேர்க்கை என்றால் என்ன” அல்லது “(18+2)*5” என்று கேளுங்கள்.')
 const verse=i=>i>=0&&i<verses.length?{text:'குறள் '+(i+1)+'\n'+verses[i],verse:i,source:'திருவள்ளுவர் · திருக்குறள்'}:answer('Choose a number from 1 to 1330.','1 முதல் 1330 வரை ஒரு எண்ணைக் கொடுங்கள்.')
 const match=s.match(/^(?:திருக்?குறள்|குறள்|thirukkural|tirukkural|kural) (?:(?:எண்|number|no) )?(\d+)(?: சொல்லு)?$/)
 if(match)return verse(Number(match[1])-1)
 if(last?.verse!=null&&/^(next|previous|அடுத்து|அடுத்தது|முந்தையது|அடுத்த குறள்)$/.test(s))return verse(last.verse+(/^(previous|முந்தையது)$/.test(s)?-1:1))
 const search=s.match(/^(?:குறள் தேடு |kural search |திருக்குறள் தேடு )(.+)$|^(.+) வரும் குறள் எது$/)
 if(search){
  const term=search[1]||search[2]
  const hits=normalized.flatMap((v,i)=>v.includes(term)?[i]:[])
  if(!hits.length)return answer('No matching couplet.','இந்தச் சொற்றொடர் கிடைக்கவில்லை.')
  if(hits.length===1)return verse(hits[0])
  return {text:hits.length+' முடிவுகள் · முதல் '+Math.min(5,hits.length)+'\n'+hits.slice(0,5).map(i=>verse(i).text).join('\n\n'),source:'திருக்குறள்'}
 }
 const key=s.replace(/^(?:what about|how about|and|அப்போ|அப்ப|appo|tell me about|where is|பற்றி சொல்லு) /,'').replace(/ பற்றி சொல்லு$/,'')
 const row=aliases.get(key)
 if(row){
  const [code,label,capital,currency,region]=row
  const field=last?.field
  const data={capital,currency,region}
  const labels=ta?{capital:'தலைநகரம்',currency:'நாணயம்',region:'பகுதி'}:{capital:'Capital',currency:'Currency',region:'Region'}
  const fields=field?[field]:Object.keys(data)
  return {text:(ta&&names?names.of(code):label)+'\n'+fields.filter(f=>data[f]).map(f=>labels[f]+' — '+data[f]).join('\n'),country:key,field,source:'Offline country table'}
 }
}
