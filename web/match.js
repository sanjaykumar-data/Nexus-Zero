export function features(a,b){
 const n=a.length,m=b.length
 let prev=Array.from({length:m+1},(_,j)=>j)
 for(let i=1;i<=n;i++){
  const next=[i]
  for(let j=1;j<=m;j++)next.push(Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1])))
  prev=next
 }
 const grams=s=>new Set([...s].slice(1).map((_,i)=>s.slice(i,i+2)))
 const x=grams(a),y=grams(b)
 const overlap=[...x].filter(k=>y.has(k)).length
 return [1-prev[m]/Math.max(m,n),2*overlap/(x.size+y.size||1),Math.min(n,m)/Math.max(n,m),Number(a[0]===b[0]),Number(a.at(-1)===b.at(-1)),Math.min(n,m,20)/20]
}
