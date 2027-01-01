function transaction(mode, action){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('nexus-zero-web',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('docs',{keyPath:'id'})
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result, tx=db.transaction('docs',mode)
      const request=action(tx.objectStore('docs'))
      tx.oncomplete=()=>{db.close();resolve(request.result)}
      tx.onabort=()=>{db.close();reject(tx.error)}
    }
  })
}
async function index(file){
  if(file.size>25*1024*1024)throw Error('Choose a PDF under 25 MB.')
  const data=await file.arrayBuffer()
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('')
  if(await transaction('readonly',s=>s.getKey(id)))throw Error('Already in your library.')
  const pdfjs=await import('./build/pdf.min.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc='/build/pdf.worker.min.mjs'
  const task=pdfjs.getDocument({data,cMapUrl:'/cmaps/',cMapPacked:true,standardFontDataUrl:'/standard_fonts/',wasmUrl:'/wasm/',isEvalSupported:false})
  const pages=[]
  try{
    const pdf=await task.promise
    if(pdf.numPages>400)throw Error('Maximum 400 pages per PDF.')
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i)
      const content=await page.getTextContent()
      pages.push(content.items.map(item=>item.str).join(' ').replace(/\s+/g,' ').trim())
      page.cleanup()
    }
  }finally{await task.destroy()}
  if(!pages.some(Boolean))throw Error('No text found. Use OCR first.')
  return transaction('readwrite',s=>s.add({id,name:file.name,pages,time:Date.now()}))
}

const stop=new Set('the of is a an what how where why when which in for and to does it this are'.split(' '))
const tokens=text=>text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]
export function rank(docs,q){
  const terms=[...new Set(tokens(q).filter(t=>!stop.has(t)))].slice(0,24)
  if(!terms.length)throw Error('Include a topic, name or number.')
  const hits=[]
  for(const doc of docs)doc.pages.forEach((text,i)=>{
    const words=tokens(text)
    const freq=new Map()
    for(const w of words)freq.set(w,(freq.get(w)||0)+1)
    const score=terms.reduce((n,t)=>n+Math.min(freq.get(t)||0,4)**0.5,0)
    if(!score)return
    const start=words.findIndex(w=>terms.includes(w))
    const body=text.split(/\s+/).slice(Math.max(0,start-12),start+80).join(' ')
    hits.push({score,doc:doc.id,name:doc.name,page:i+1,body})
  })
  return hits.sort((a,b)=>b.score-a.score).slice(0,5)
}
export async function api(url,options={}){
  const {pathname,searchParams:p}=new URL(url,location.origin)
  if(options.method==='PUT')return index(options.body)
  if(options.method==='DELETE')return transaction('readwrite',s=>s.delete(pathname.split('/')[2]))
  if(pathname.startsWith('/page/')){
    const [,,id,n]=pathname.split('/')
    const doc=await transaction('readonly',s=>s.get(id))
    if(!doc)throw Error('Document removed. Refresh the page.')
    return {text:doc.pages[n-1]}
  }
  const docs=await transaction('readonly',s=>s.getAll())
  if(pathname==='/library')return {docs:docs.sort((a,b)=>b.time-a.time).map(d=>({...d,pages:d.pages.length}))}
  const scope=p.get('doc')
  return {hits:rank(docs.filter(d=>!scope||scope===d.id),p.get('q'))}
}
