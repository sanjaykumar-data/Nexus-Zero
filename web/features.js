const stop=new Set('the of is a an please tell me about this document were was has have did do can you what how where why when which in for and to does it are who much many on at from by according report per as be been will எது என்ன எப்போது எங்கு எங்கே எவ்வளவு யார் எப்படி எந்த'.split(' '))
const alias=new Map()
for(const group of ['cost price fee கட்டணம் விலை','deadline due கடைசி','revenue sales வருவாய்','efficiency திறன் செயல்திறன்','duration length காலம்','location site இடம்','capacity கொள்ளளவு','temperature வெப்பநிலை','year ஆண்டு','total மொத்தம்','date தேதி','start begin தொடக்கம்','result outcome முடிவு']){
 const [key,...others]=group.split(' ')
 for(const term of others)alias.set(term,key)
}
function root(t){
 if(alias.has(t))return alias.get(t)
 if(t.length>5&&t.endsWith('s')&&!t.endsWith('ss'))return t.slice(0,-1)
 return t
}
export const terms=text=>[...new Set((text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]).filter(w=>!stop.has(w)).map(root))]
export function query(q){
 const keys=terms(q)
 const numeric=/how (many|much|long)|when|percent|year|cost|price|fee|date|capacity|efficiency|temperature|rate|amount|எவ்வளவு|எப்போது|தேதி|கட்டணம்|திறன்/i.test(q)
 return {keys,numeric,raw:q}
}
export function features({keys,numeric},sentence){
 const s=terms(sentence), matches=keys.filter(w=>s.includes(w))
 const n=matches.length, indexes=matches.map(k=>s.indexOf(k))
 const adjacent=indexes.filter((i,j)=>j&&i===indexes[j-1]+1).length
 const value=/\d/.test(sentence)
 return [n/Math.max(1,keys.length),Math.min(n,4)/4,n/Math.max(1,s.length),
   adjacent/Math.max(1,keys.length-1), Number(numeric&&value),Number(numeric&&!value),
   Number(/\?|unknown|not (?:available|reported|specified|given)|pending|unavailable|தெரியவில்லை|குறிப்பிடப்படவில்லை/i.test(sentence)),
   Number(/\b(?:is|was|reached|equals|at|on|in|by|are|were|will|uses|located|costs)\b|[:=]|ஆகும்|உள்ளது|நடைபெறும்|சதவீதம்/i.test(sentence)),
   Number(s.length<=1),Number(value)]
}

export function neuralFeatures(spec,body,base){
 const words=terms(body)
 const q=spec.raw.toLowerCase()
 const years=/\b(?:1[0-9]{3}|20\d\d)\b/.test(body)
 const capitals=body.match(/\b[A-Z][a-z]+/g)||[]
 const stems=w=>w.replace(/(ing|ion|ed|es|er|al|s)$/,'').slice(0,6)
 const roots=new Set(words.filter(w=>w.length>3).map(stems))
 const match=spec.keys.filter(k=>roots.has(stems(k))).length
 const ordered=spec.keys.map(k=>words.indexOf(k)).filter(i=>i>=0)
 const range=ordered.length?Math.max(...ordered)-Math.min(...ordered)+1:1
 const many=/how (many|much)|number|percent|amount/.test(q)
 return [...base,Math.min(words.length/40,2),Math.min(spec.keys.length/12,2),
  match/Math.max(1,spec.keys.length),ordered.length/range,
  Number(years),Number(/when|year|date/.test(q)),Number(many),
  Number(/\bwho\b|whose/.test(q)),Number(/where|city|country/.test(q)),
  Number(/why|how did/.test(q)),Math.min(capitals.length/6,2),
  Number(/\d/.test(body.replace(/\b(?:1[0-9]{3}|20\d\d)\b/g,''))),
  Number(/%|percent/i.test(body)),Number(/because|due to|since/.test(body)),
  Number(/\b(in|at|near) [A-Z]/.test(body)),Number(/\bby [A-Z]/.test(body))]
}
