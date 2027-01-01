// Variable-order word model. Never persist token counts or completion text.
export class LocalLanguageModel{
 constructor(){
  this.transitions=new Map()
 }
 learn(text){
  const words=text.match(/[\p{L}\p{M}\p{N}]+|[.!?।]/gu)||[]
  let history=[]
  for(const word of words){
   if(/[.!?।]/u.test(word)){history=[];continue}
   for(let n=1;n<=Math.min(2,history.length);n++){
    const k=history.slice(-n).join(' ')
    if(!this.transitions.has(k))this.transitions.set(k,new Map())
    const freq=this.transitions.get(k)
    freq.set(word,(freq.get(word)||0)+1)
   }
   history.push(word.toLowerCase())
   if(history.length>2)history.shift()
  }
 }
 generate(prompt,limit=20){
  const context=(prompt.match(/[\p{L}\p{M}\p{N}]+/gu)||[]).map(w=>w.toLowerCase())
  const generated=[],seen=new Set()
  for(let i=0;i<limit;i++){
   const key=context.slice(-2).join(' ')
   if(seen.has(key))break
   seen.add(key)
   const choices=this.transitions.get(key)||this.transitions.get(context.at(-1))
   if(!choices)break
   let token='',best=0
   for(const [w,n] of choices)if(n>best){best=n;token=w}
   generated.push(token);context.push(token.toLowerCase())
  }
  return generated.join(' ')
 }
}
