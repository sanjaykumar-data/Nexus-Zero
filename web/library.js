import {LocalLanguageModel} from './language.js'
import {runSearch,clearSearch} from './search-instance.js'
import {derive,seal,unseal} from './vault.js'
let key=null
const temporary=new Map()
const legacy='nexus-zero-web',secure='nexus-zero-vault'
function transaction(mode, action,dbName=legacy){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open(dbName,1)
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
const metadata=()=>transaction('readonly',s=>s.get('vault'),secure)
export async function vaultExists(){return !!(await metadata())}
export async function unlock(password,create){
 const meta=await metadata()
 if(create===!!meta)throw Error('Vault changed. Reopen this window.')
 const salt=meta?.salt||crypto.getRandomValues(new Uint8Array(16))
 const candidate=await derive(password,salt)
 if(meta){
  try{await unseal(candidate,meta)}catch{throw Error('Wrong passphrase or unreadable vault.')}
 }else{
  const check=await seal(candidate,'vault','Nexus Zero')
  await transaction('readwrite',s=>s.add({...check,salt}),secure)
 }
 clearSearch()
 key=candidate
 temporary.clear()
}
async function list(scope){
 if(scope){
  if(!/^[0-9a-f]{64}$/.test(scope))return []
  const mode=key
  const record=mode?await transaction('readonly',s=>s.get(scope),secure):temporary.get(scope)||await transaction('readonly',s=>s.get(scope))
  if(!record)return []
  return [mode?await unseal(mode,record):record]
 }
 if(!key)return [...temporary.values(),...await transaction('readonly',s=>s.getAll())]
 const records=await transaction('readonly',s=>s.getAll(),secure)
 return Promise.all(records.filter(r=>r.id!=='vault'&&r.id!=='chat-v1'&&(!scope||r.id===scope)).map(r=>unseal(key,r)))
}
async function index(file){
  if(file.size>25*1024*1024)throw Error('Choose a PDF under 25 MB.')
  const data=await file.arrayBuffer()
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('')
  const current=key; if((!key&&temporary.has(id))||await transaction('readonly',s=>s.getKey(id),key?secure:legacy))throw Error('Already in your library.')
  const pages=[]
  if(/\.(txt|md)$/i.test(file.name)){
   if(data.byteLength>1000000)throw Error('Text files must be under 1 MB.')
   let text
   try{text=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{throw Error('Choose a UTF-8 text file.')}
   if(text.includes('\0'))throw Error('Choose a plain text file.')
   for(let pos=0;pos<text.length;){
    let end=Math.min(text.length,pos+3000)
    if(end<text.length){
     let boundary=text.lastIndexOf('\n',end-1)
     if(boundary<pos+1600)boundary=text.lastIndexOf(' ',end-1)
     if(boundary>=pos+1600)end=boundary+1
     if(/[\uD800-\uDBFF]/.test(text[end-1]))end--
    }
    pages.push(text.slice(pos,end).trim())
    pos=end
   }
  }else{
  const pdfjs=await import('./build/pdf.min.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc='/build/pdf.worker.min.mjs'
  const task=pdfjs.getDocument({data,cMapUrl:'/cmaps/',cMapPacked:true,standardFontDataUrl:'/standard_fonts/',wasmUrl:'/wasm/',isEvalSupported:false,useWorkerFetch:true})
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
  }
  if(!pages.some(Boolean))throw Error('No text found. Use OCR first.')
  if(current!==key)throw Error('Storage changed. Add this file again.')
  const doc={id,name:file.name,pages,time:Date.now()}
  if(!key)temporary.set(id,doc)
  else{
   const encrypted=await seal(key,id,doc)
   await transaction('readwrite',s=>s.add(encrypted),secure)
  }
  if(doc.pages.length>1)runSearch([doc],null).catch(()=>{})
  return id

}

export async function api(url,options={}){
  const {pathname,searchParams:p}=new URL(url,location.origin)
  if(options.method==='PUT')return index(options.body)
  if(options.method==='DELETE'){
    const id=pathname.split('/')[2]
    if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid document.')
    clearSearch()
    if(!key&&temporary.delete(id))return
    return transaction('readwrite',s=>s.delete(id),key?secure:legacy)
  }
  if(pathname.startsWith('/page/')){
    const [,,id,n]=pathname.split('/')
    const mode=key
    const record=mode?await transaction('readonly',s=>s.get(id),secure):temporary.get(id)||await transaction('readonly',s=>s.get(id))
    const doc=mode&&record?await unseal(mode,record):record
    if(!doc)throw Error('Document removed. Refresh the page.')
    return {text:doc.pages[n-1]}
  }
  const scope=p.get('doc')
  const docs=await list(scope)
  if(pathname==='/library')return {docs:docs.sort((a,b)=>b.time-a.time).map(({id,name,pages,time})=>({id,name,pages:pages.length,time}))}
  const q=p.get('q')
  if(pathname==='/complete'){
    const lm=new LocalLanguageModel()
    let remaining=250000
    for(const d of docs.filter(d=>!scope||scope===d.id))for(const page of d.pages){
      if(remaining<=0)break
      lm.learn(page.slice(0,remaining));remaining-=page.length
    }
    return {completion:lm.generate(q)}
  }
  return runSearch(docs.filter(d=>!scope||scope===d.id),q)
}

export async function memory(action,turns=[]){
 const active=key,id='chat-v1'
 if(!active)throw Error('Open Vault before starting a chat.')
 if(action==='save'&&turns.length){
  const record=await seal(active,id,turns.slice(-30))
  return transaction('readwrite',s=>s.put(record),secure)
 }
 if(action==='restore'){
  const record=await transaction('readonly',s=>s.get(id),secure)
  return record?unseal(active,record):[]
 }
 if(action==='forget')return transaction('readwrite',s=>s.delete(id),secure)
 throw Error('Send a message first.')
}

// Separate stores for regular and encrypted chats. One indexed record per turn.
function chatDB(){
 return key?'nexus-chats-vault':'nexus-chats-local'
}
function range(prefix){
 return IDBKeyRange.bound(prefix,prefix+'\uffff')
}
export async function threads(){
 const active=key
 const rows=await transaction('readonly',s=>s.getAll(range('title/')),chatDB())
 const items=await Promise.all(rows.map(async r=>active?unseal(active,r):r.data))
 return items.sort((a,b)=>b.time-a.time)
}
export async function readThread(id){
 const active=key
 const rows=await transaction('readonly',s=>s.getAll(range('turn/'+id+'/')),chatDB())
 return Promise.all(rows.map(r=>active?unseal(active,r):r.data))
}
export async function deleteThread(id){
 return transaction('readwrite',s=>{
  s.delete('title/'+id)
  return s.delete(range('turn/'+id+'/'))
 },chatDB())
}
export async function appendChat(id,title,turns,existing){
 const active=key,db=chatDB(),time=Date.now()
 const pack=(id,data)=>active?seal(active,id,data):{id,data}
 const meta=await pack('title/'+id,{id,title:title.slice(0,100),time})
 const records=await Promise.all(turns.map((turn,i)=>pack('turn/'+id+'/'+String(existing+i).padStart(12,'0'),turn)))
 return transaction('readwrite',s=>{
  const count=s.count(range('turn/'+id+'/'))
  count.onsuccess=()=>{
   if(count.result!==existing){s.transaction.abort();return}
   for(const r of records)s.add(r)
   s.put(meta)
  }
  return count
 },db)
}
