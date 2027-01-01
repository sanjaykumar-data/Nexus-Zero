import fs from 'node:fs'
import {features,neuralFeatures,query} from './features.js'
// Fictional notices. Each template carries a named field and an explicit answer.
const places='ஈரோடு சென்னை சேலம் கோவை மதுரை திருச்சி கரூர் கடலூர் நெல்லை தஞ்சை நீலகிரி நாமக்கல் திருப்பூர் காஞ்சிபுரம் வேலூர் கிருஷ்ணகிரி திண்டுக்கல் புதுக்கோட்டை தருமபுரி கன்னியாகுமரி'.split(' ')
const topics='அறிவியல் கணினி இலக்கியம் தமிழ் விளையாட்டு இசை கணிதம் இயற்பியல் வேதியியல் பொறியியல் ஆராய்ச்சி ஓவியம் வரலாறு தொழில்நுட்பம் தரவியல் கல்வி வேளாண்மை மின்னியல் சுற்றுச்சூழல் வானியல்'.split(' ')
const events='விழா மாநாடு பயிற்சி பட்டறை கண்காட்சி கருத்தரங்கு போட்டி வகுப்பு முகாம் கூட்டம்'.split(' ')
const fields=[
 ['கட்டணம்','எவ்வளவு','ரூபாய்'],['காலம்','எவ்வளவு','நாட்கள்'],['தேதி','என்ன','மார்ச்'],
 ['இடம்','எங்கே','அரங்கம்'],['மாணவர்கள்','எத்தனை','பேர்'],['நேரம்','என்ன','மணி'],
 ['விண்ணப்பங்கள்','எத்தனை','பதிவுகள்'],['பரிசு','எவ்வளவு','ரூபாய்'],['வயது','என்ன','ஆண்டுகள்'],['இருக்கைகள்','எத்தனை','இடங்கள்']]
const f=fs.openSync(process.argv[2],'w')
let n=0
for(const p of places)for(const t of topics)for(const e of events){
 const title=p+' '+t+' '+e
 const rows=fields.map(([field,,unit],i)=>title+' '+field+' '+(1+(n/3+i*7)%(i===2?28:i===5?12:100))+' '+unit+' ஆகும்.')
 for(const [i,[field,question]] of fields.entries()){
  for(const q of [title+' '+field+' '+question+'?',field+' பற்றிய '+title+' தகவல் என்ன?',p+' '+e+' '+t+' '+field+' தெரிவிக்கவும்']){
   const spec=query(q),vec=s=>neuralFeatures(spec,s,features(spec,s))
   const x=vec(rows[i]),b=Buffer.alloc(26*4*3)
   const negative=[rows[(i+1)%10],rows[(i+4)%10],title+' '+field+' இன்னும் குறிப்பிடப்படவில்லை.']
   negative.forEach((s,j)=>{
    const v=vec(s)
    for(let k=0;k<26;k++)b.writeFloatLE(x[k]-v[k],(26*j+k)*4)
   })
   fs.writeSync(f,b);n++
  }
 }
}
fs.closeSync(f)
console.log({generated:n,comparisons:n*3})
