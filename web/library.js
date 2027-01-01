import {evaluate} from './evidence.js'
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
  const task=pdfjs.getDocument({data,cMapUrl:'/cmaps/',cMapPacked:true,standardFontDataUrl:'/standard_fonts/',wasmUrl:'/wasm/',isEvalSupported:false,useWorkerFetch:true})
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
  const q=p.get('q')
  return evaluate(docs.filter(d=>!scope||scope===d.id),q)
}
