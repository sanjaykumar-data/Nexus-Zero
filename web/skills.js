const zones=new Map((Intl.supportedValuesOf?.('timeZone')||[]).map(z=>[z.split('/').pop().replaceAll('_',' ').toLowerCase(),z]))
for(const city of ['india','chennai','kolkata','delhi','mumbai','erode','bengaluru','சென்னை','இந்தியா'])zones.set(city,'Asia/Kolkata')
for(const [city,z] of Object.entries({'லண்டன்':'Europe/London','டோக்கியோ':'Asia/Tokyo','சிங்கப்பூர்':'Asia/Singapore','துபாய்':'Asia/Dubai',utc:'UTC'}))zones.set(city,z)
export function tools(input,now,history){
 const q=input.trim().normalize().replace(/[?!.]+$/,'').trim()
 const ta=/[\u0b80-\u0bff]/.test(q)
 if(q.includes("=")){const equation=linear(q,ta);if(equation)return equation}
 const city=q.match(/^(?:(?:what(?:'s| is) (?:the )?)?(?:current )?time (?:is it )?in (.+)|(.+?)(?:யில்|வில்|ல்)? (?:இப்போது |இப்போ )?(?:நேரம் என்ன|மணி என்ன|என்ன மணி|time))$/i)
 if(city){
  const place=(city[1]||city[2]).toLowerCase()
  const zone=zones.get(place)
  return {source:'World clock',text:zone?zone+' · '+new Intl.DateTimeFormat(ta?'ta-IN':'en-IN',{timeZone:zone,dateStyle:'medium',timeStyle:'short'}).format(now):ta?'நகரம் கிடைக்கவில்லை.':'Unknown time zone. Try time in London.'}
 }
 const name=q.match(/^(?:my name is|என் பெயர்|என் பேரு) ([\p{L}\p{M} .'-]{1,55})$/iu)?.[1]
 if(name&&name!=='என்ன')return {name,text:ta?'வணக்கம், '+name+'!':'Hi, '+name+'!'}
 if(/^(what(?: is|'s) my name|என் (பெயர்|பேரு) என்ன)$/i.test(q)){
  const found=history.slice().reverse().find(x=>x.name)?.name
  return {text:found||(ta?'இந்த உரையாடலில் பெயர் கிடைக்கவில்லை.':'I don’t have your name in this chat.')}
 }
 const expr=spokenMath(q)
 if(expr.length>180||!/^([0-9.+*/^()\s-]|ans)+$/.test(expr)||!/[+*/^()-]/.test(expr))return
 const tokens=expr.match(/ans|\d*\.\d+|\d+|\S/g)||[]
 let i=0
 const steps=[],fmt=x=>Number(x.toPrecision(12))
 function parse(min){
  const t=tokens[i++]
  let a
  if(t==='('){a=parse(0);if(tokens[i++]!==')')throw Error()}
  else if(t==='-'||t==='+')a=(t==='-'?-1:1)*parse(3)
  else a=t==='ans'?history.at(-1)?.number:Number(t)
  if(!Number.isFinite(a))throw Error()
  while(true){
   const op=tokens[i],p={'+':1,'-':1,'*':2,'/':2,'^':3}[op]
   if(!p||p<min)return a
   i++
   const b=parse(op==='^'?p:p+1)
   const n=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?a/b:a**b
   if(!Number.isFinite(n))throw Error()
   steps.push((a<0?'('+fmt(a)+')':fmt(a))+' '+op+' '+fmt(b)+' = '+fmt(n))
   a=n
  }
 }
 try{
  const number=parse(0)
  if(i!==tokens.length)throw Error()
  return {number,text:steps.join('\n')||String(number),source:'Calculator'}
 }catch{return {text:ta?'கணக்கைச் சரிபார்க்கவும்.':'Check the expression, previous answer or division by zero.'}}
}

// Integer coefficients only. Keep the exact fraction for non-integral answers.
function linear(input,ta){
 const s=input.toLowerCase().replace(/^(solve|தீர்க்கவும்|தீர்வு)\s*:?\s*/,'').replace(/\s+/g,'')
 const m=s.match(/^([+-]?\d{0,6})x([+-]\d{1,6})?=([+-]?\d{1,6})$/)
 if(!m)return
 const a=Number(m[1]==='-'?'-1':m[1]==='+'||!m[1]?'1':m[1]),b=Number(m[2]||0),c=Number(m[3])
 const source='Algebra'
 if(!a)return {source,text:b===c?(ta?'எல்லா மதிப்புகளும் பொருந்தும்.':'All real numbers solve this equation.'):(ta?'தீர்வு இல்லை.':'No solution.')}
 const n=c-b,number=n/a
 const move=b?(ta?'இருபுறமும் ':'On both sides, ')+(b>0?(ta?'கழிக்கவும் ':'subtract '):(ta?'கூட்டவும் ':'add '))+Math.abs(b)+'\n':''
 const value=n%a?(a<0?-n:n)+'/'+Math.abs(a)+' ≈ '+Number(number.toPrecision(9)):String(number)
 return {source,number,text:move+a+'x = '+n+'\n'+(ta?'இருபுறமும் வகுக்கவும் ':'Divide both sides by ')+a+'\nx = '+value}
}

function spokenMath(input){
 let s=input.toLowerCase().replace(/[௦-௯]/g,c=>String(c.charCodeAt(0)-0xbe6))
  .replace(/^(?:please\s+)?(?:calculate|solve|what is|what's|கணக்கிடு|கூட்டு|இது)\s*:?\s*/,'')
  .replace(/(?:எவ்வளவு|எவ்ளோ|என்ன|சொல்லு|எவளோ|evlo|enna|answer|=)\s*$/,'').trim()
 const command=s.match(/^(multiply|add|divide|subtract|மல்டிப்ளை|மல்டிபிளை|பெருக்கு|மல்டிப்லை)\s+/)
 if(command)s=s.slice(command[0].length)
 const digits={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,ஒன்று:1,இரண்டு:2,ரெண்டு:2,மூன்று:3,நான்கு:4,ஐந்து:5,ஆறு:6,ஏழு:7,எட்டு:8,ஒன்பது:9,பத்து:10}
 s=s.replace(/[\p{L}\p{M}]+/gu,w=>Object.hasOwn(digits,w)?String(digits[w]):w)
 if(command){
  const op=command[1]
  if(op==='subtract'&&/^\d+(?:\.\d+)? from \d+(?:\.\d+)?$/.test(s))return s.split(' from ').reverse().join('-')
  const symbol=op==='add'?'+':op==='divide'?'/':op==='subtract'?'-':'*'
  s=s.replace(/\s+(?:and|by|with|மற்றும்)\s+|,\s*/g,symbol)
 }
 return s.replace(/multiplied by|multiply by|multiply|times|into|மல்டிப்ளை|மல்டிபிளை|பெருக்கல்|பெருக்கு|இன்டு|×|✕/g,'*')
 .replace(/divided by|divide by|divide|வகுத்தல்|வகுத்து|÷/g,'/')
 .replace(/plus|பிளஸ்|ப்ளஸ்|கூட்டல்|கூட்டு/g,'+')
 .replace(/minus|மைனஸ்|கழித்தல்|−/g,'-')
 .replace(/(\d|\))\s*x\s*(?=[(\d])/g,'$1*')
 .replace(/(\d|\))\s*\(/g,'$1*(').trim()
}
