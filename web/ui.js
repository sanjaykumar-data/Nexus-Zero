import {everyday} from './everyday.js'

const $=id=>document.getElementById(id)
const statusText=t=>$('status').textContent=t
const node=(tag,t)=>{let n=document.createElement(tag);n.textContent=t;return n}
let docs=[],revision=0
import {api,memory,appendChat,readThread,deleteThread,threads} from './library.js'
import {predict,reply,loadFile,unload,greeting} from './assistant.js'
let thread=null,saved=0
let privateMode=false,general=false, history=[],running
function halt(){
 running?.abort()
 window.speechSynthesis?.cancel()
}

function reset(){
 document.getElementById("latest").hidden=true
 thread=null;saved=0
 document.querySelectorAll(".thread.selected").forEach(row=>row.classList.remove("selected"))
 $('hint').hidden=true
 halt()
 history=[]

 revision++;$('chat').replaceChildren();$('hero').hidden=false;$('send').disabled=false
 $('query').value='';resizeComposer();$('source').textContent=$('body').textContent='';statusText('')
}
function render(){
 $('files').replaceChildren();$('count').textContent='LIBRARY  /  '+docs.length
 $('sample').hidden=$('drop').hidden=general||!!docs.length
 $('title').textContent=docs.length?'What would you like to find?':'Explore your documents'
 $('intro').textContent=docs.length?'Use “quotes” to find an exact phrase. Select a result to read its page.':'Search PDFs, text and Markdown on this device. Open Vault first to keep your files.'
 if(general)describe()
 if(!docs.length)$('files').append(node('p','No files added yet.'))
 for(let d of docs){
  let row=node('div',''),b=node('button',d.name),del=node('button','×')
  row.className='row';b.title=d.name+' · '+d.pages+' pages'
  if($('scope').value===d.id)b.className='active'
  b.onclick=()=>{if(general)switchMode(false);$('scope').value=d.id;render();$('side').classList.remove('open');$('query').focus()}
  del.setAttribute('aria-label','Remove '+d.name)
  del.onclick=async()=>{if(confirm('Remove '+d.name+' and clear this conversation?')){
   try{await api('/library/'+d.id,{method:'DELETE'});reset();await refresh()}catch(e){statusText(e.message)}
  }}
  row.append(b,del);$('files').append(row)
 }
}
async function refresh(){
 const data=await api('/library');docs=data.docs
 let old=$('scope').value
 $('scope').replaceChildren(new Option('All documents',''),...docs.map(d=>new Option(d.name,d.id)))
 if(docs.some(d=>d.id===old))$('scope').value=old
 render()
}
for(let id of ['add','drop','plus'])$(id).onclick=()=>$('pick').click()
$('menu').onclick=()=>{
 if(window.matchMedia('(max-width:740px)').matches)$('side').classList.toggle('open')
 else document.body.classList.toggle('fold')
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')$('side').classList.remove('open')
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
  e.preventDefault();document.body.classList.remove('fold');$('side').classList.add('open');$('filter').focus()
 }
})
document.addEventListener('click',e=>{
 if(!e.target.closest('#side,#menu'))$('side').classList.remove('open')
})
$('close').onclick=()=>$('side').classList.remove('open')
$('scope').onchange=render;$('reset').onclick=reset
$('sample').onclick=async()=>{
 const bytes=Uint8Array.from(atob('JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDggMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgNyAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNCAwIG9iago8PAovQ29udGVudHMgOSAwIFIgL01lZGlhQm94IFsgMCAwIDU5NS4yNzU2IDg0MS44ODk4IF0gL1BhcmVudCA3IDAgUiAvUmVzb3VyY2VzIDw8Ci9Gb250IDEgMCBSIC9Qcm9jU2V0IFsgL1BERiAvVGV4dCAvSW1hZ2VCIC9JbWFnZUMgL0ltYWdlSSBdCj4+IC9Sb3RhdGUgMCAvVHJhbnMgPDwKCj4+IAogIC9UeXBlIC9QYWdlCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9QYWdlTW9kZSAvVXNlTm9uZSAvUGFnZXMgNyAwIFIgL1R5cGUgL0NhdGFsb2cKPj4KZW5kb2JqCjYgMCBvYmoKPDwKL0F1dGhvciAoYW5vbnltb3VzKSAvQ3JlYXRpb25EYXRlIChEOjIwMjcwMTAxMTEzNTMyKzA1JzAwJykgL0NyZWF0b3IgKGFub255bW91cykgL0tleXdvcmRzICgpIC9Nb2REYXRlIChEOjIwMjcwMTAxMTEzNTMyKzA1JzAwJykgL1Byb2R1Y2VyIChSZXBvcnRMYWIgUERGIExpYnJhcnkgLSBcKG9wZW5zb3VyY2VcKSkgCiAgL1N1YmplY3QgKHVuc3BlY2lmaWVkKSAvVGl0bGUgKHVudGl0bGVkKSAvVHJhcHBlZCAvRmFsc2UKPj4KZW5kb2JqCjcgMCBvYmoKPDwKL0NvdW50IDIgL0tpZHMgWyAzIDAgUiA0IDAgUiBdIC9UeXBlIC9QYWdlcwo+PgplbmRvYmoKOCAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCAxMTQKPj4Kc3RyZWFtCkdhcFFoMEU9RiwwVVxIM1RccE5ZVF5RS2s/dGM+SVAsO1cjVTFeMjNpaFBFTV8/Q1c0S0lTaTo6YlhnXjpeRzBDY3U/Kjg4MWkhLjohRzFjYT1nMTwuYShMO2YyTiR0O0AoWU9rdSRAPyE3LUU5U0h+PmVuZHN0cmVhbQplbmRvYmoKOSAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCAxMzcKPj4Kc3RyZWFtCkdhcEBFWW1TPzUmLV9yWWBLWmY4aFQ/IywnazFhYjVHNEsvRV5DNnJAYz8ybE1FSTg4KG5NO0lhY0E/dDc2K1RWM01IaDo+c3JUPmcyKCpwQmNmPGdKQm1NJ0VnQ290alBrRFZmczJGazsjUDlxTy43RkpZTkJFXHA/MzAsXkszNkI5SCJyXH4+ZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgMTAKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDYxIDAwMDAwIG4gCjAwMDAwMDAwOTIgMDAwMDAgbiAKMDAwMDAwMDE5OSAwMDAwMCBuIAowMDAwMDAwNDAyIDAwMDAwIG4gCjAwMDAwMDA2MDUgMDAwMDAgbiAKMDAwMDAwMDY3MyAwMDAwMCBuIAowMDAwMDAwOTM0IDAwMDAwIG4gCjAwMDAwMDA5OTkgMDAwMDAgbiAKMDAwMDAwMTIwMyAwMDAwMCBuIAp0cmFpbGVyCjw8Ci9JRCAKWzxjNjMxZTg0MjYwZmZkZTU0NjY1OTdjYWIwMDdiMzQwNz48YzYzMWU4NDI2MGZmZGU1NDY2NTk3Y2FiMDA3YjM0MDc+XQolIFJlcG9ydExhYiBnZW5lcmF0ZWQgUERGIGRvY3VtZW50IC0tIGRpZ2VzdCAob3BlbnNvdXJjZSkKCi9JbmZvIDYgMCBSCi9Sb290IDUgMCBSCi9TaXplIDEwCj4+CnN0YXJ0eHJlZgoxNDMwCiUlRU9GCg=='),c=>c.charCodeAt(0))
 await upload([new File([bytes],'Turbine study.pdf',{type:'application/pdf'})])
 if(docs.length)$('query').value='What was the turbine efficiency?'
}
async function upload(files){
 if(general)switchMode(false)
 $('side').classList.remove('open')
 let errors=[]
 for(let f of files){
  statusText('Indexing '+f.name+'…')
  try{await api('/library?name='+encodeURIComponent(f.name),{method:'PUT',body:f})}
  catch(e){errors.push(f.name+' · '+e.message)}
 }
 try{await refresh();statusText(errors.join(' · ')||'Ready to search');$('query').focus()}catch(e){statusText(e.message)}
}
$('pick').onchange=e=>{upload([...e.target.files]);e.target.value=''}
document.ondragover=e=>{e.preventDefault();$('ask').classList.add('drag')}
document.ondragleave=()=>$('ask').classList.remove('drag')
document.ondrop=e=>{e.preventDefault();$('ask').classList.remove('drag');upload([...e.dataTransfer.files])}
$('ask').onsubmit=async e=>{
 e.preventDefault()
 if(!$('query').value.trim())return
 if($('send').disabled||running)return
 const q=$('query').value.trim()
 const direct=everyday(q,new Date(),history)
 if(!general&&(!docs.length||greeting(q)||direct?.source==='Device clock')){
  $('engine').value='lite'
  switchMode(true,true)
 }
 const version=++revision
 $('hint').hidden=true
 $('send').disabled=true;statusText('Searching on this device…')
 try{
  if(general){
   const engine=greeting(q)?'lite':$('engine').value
   const control=new AbortController()
   running=control
   const a=node('article',''),response=node('p','…')
   const label=direct?.source||(engine==='lite'?'Nexus Lite':$('engine').selectedOptions[0].textContent)
   a.append(node('h2',q),node('small',label),response)
   $('hero').hidden=true;$('chat').append(a);a.scrollIntoView()
   $('stop').hidden=false;$('engine').disabled=$('choose').disabled=true
   statusText('Working locally…')
   try{
    let nextPaint=0
    const result=direct??await reply(engine,q,history,control.signal,part=>{
     const now=performance.now()
     if(now>=nextPaint){
      response.textContent=part
      nextPaint=now+50
     }
    })
    if(version!==revision||control.signal.aborted){response.textContent='Stopped';return}
    history.push({...result,q})
    response.textContent=result.text
    addActions(a,result)
    a.append(speaker(result.text))
    reuse(a,q,result.text)
    if($('query').value.trim()===q)$('query').value=''
    resizeComposer();statusText('');$('query').focus()
    if(!$('temporary').checked){
     try{
      thread??=crypto.randomUUID()
      await appendChat(thread,history[0].q,history.slice(saved),saved)
      if(version===revision){saved=history.length;chatNotice()}
      refreshChats()
     }catch{
      if(version===revision)$('saving').textContent='Not saved · Check browser storage or reopen this chat if changed in another tab.'
     }
    }
   }catch(e){
    response.textContent=control.signal.aborted?'Stopped':'Could not answer. '+e.message
   }finally{
    if(running===control){
     running=null;$('stop').hidden=true;$('engine').disabled=$('choose').disabled=false;statusText('')
    }
   }
   return
  }
  const started=performance.now()
  const result=await api('/search?'+new URLSearchParams({q,doc:$('scope').value}))
  if(version!==revision)return
  $('hero').hidden=true
  const a=node('article','');a.append(node('h2',q))
  if(result.answer){
   const line=node('p',result.answer)
   if(result.quoted)line.className='quote'
   a.append(node('small',result.label||(result.quoted?'NEXUS EVIDENCE 4 · DIRECT QUOTE':'NEXUS EVIDENCE 4')),line,speaker(result.answer))
  }
  a.append(node('small',Math.round(performance.now()-started)+' ms · '))
  a.append(node('small',result.hits.length?'SOURCE PASSAGES':'No matches. Try another keyword or broaden your search.'))
  result.hits.forEach((h,i)=>{
   let b=node('button','['+(i+1)+']  '+h.name+'  ·  Page '+h.page+'  ↗')
   b.className='hit';b.append(node('p',h.body))
   b.onclick=async()=>{
    try{let page=await api('/page/'+h.doc+'/'+h.page)
     $('source').textContent=h.name+' · Page '+h.page;$('body').textContent=page.text;$('reader').showModal();$('reader').scrollTop=0
    }catch(e){statusText(e.message)}
   };a.append(b)
  })
  $('chat').append(a);a.scrollIntoView();if($('query').value.trim()===q)$('query').value='';statusText('')
 }catch(e){if(version===revision)statusText(e.message)}
 finally{if(version===revision)$('send').disabled=false}
}
switchMode(true)
refresh().catch(()=>statusText('PDF storage unavailable. Offline chat is still available.'))

$('dismiss').onclick=()=>$('reader').close()
if('serviceWorker' in navigator){
 const label=$('offline')
 label.textContent='Saving offline…'
 const startedControlled=!!navigator.serviceWorker.controller
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(startedControlled){
   $('update').textContent='Reload update'
   $('update').onclick=()=>{if(confirm('Reload to update? Temporary PDFs and chat in this tab will close.'))location.reload()}
   statusText('New version ready. Use Reload update when finished.')
  }
 })
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(async reg=>{
   const pending=reg.installing
   if(pending)pending.addEventListener('statechange',()=>{
     if(pending.state==='redundant')label.textContent='Cache failed'
   })
   await navigator.serviceWorker.ready
   label.textContent='Offline ready';if(navigator.serviceWorker.controller)setTimeout(auditCache,0)
 }).catch(()=>label.textContent='Cache failed')
}

function switchMode(chat,keep=false){
 if(chat===general)return; document.getElementById('pdfTools').hidden=chat
 const draft=$('query').value
 if(!keep)reset()
 else {history=[];thread=null;saved=0;halt()}
 $('starters').hidden=!chat
 general=chat
 $('mem').hidden=!chat||!privateMode
 chatNotice()
 $('query').value=draft
 $('send').setAttribute('aria-label',chat?'Send message':'Search')
 $('query').setAttribute('aria-label',chat?'Message':'Question')
 $('pdfmode').classList.toggle('active',!chat)
 $('general').classList.toggle('active',chat)
 $('general').setAttribute('aria-pressed',String(chat))
 $('pdfmode').setAttribute('aria-pressed',String(!chat))
 $('scope').hidden=$('plus').hidden=chat
 $('modelbar').hidden=!chat;$('query').maxLength=chat?3000:500
 $('query').placeholder=chat?'Message Nexus Zero…':'Ask a question in English or Tamil…'
 render()
 if(chat)describe()
}
function describe(){
 const mode=$('engine').value
 $('starters').hidden=mode!=='lite'
 $('title').textContent=mode==='lite'?'How can I help?':'Offline chat'
 $('intro').textContent=mode==='lite'?'Ask in English, தமிழ் or Tanglish. Your chat stays on this device.':mode==='file'?'Choose a trusted GGUF chat file under 1.8 GB. It stays on this device for this tab.':'Uses the language model already installed by your browser.'
 $('choose').hidden=mode!=='file'
}
$('pdfmode').onclick=()=>switchMode(false)
$('general').onclick=()=>switchMode(true)
$('engine').onchange=async()=>{
 reset();describe()
 if($('engine').value!=='file'){
  activeModel='';$('choose').textContent='Load GGUF';await unload().catch(()=>{})
 }
}
$('choose').onclick=()=>$('gguf').click()
$('gguf').onchange=async()=>{
 const file=$('gguf').files[0];$('gguf').value=''
 if(!file)return
 $('engine').disabled=$('choose').disabled=$('send').disabled=true
 reset();$('send').disabled=true
 statusText('Loading model on this device…')
 try{
  const result=await loadFile(file,currentProfile())
  activeModel=[file.name,result.name,result.threads+' CPU thread(s)',result.context+' tokens',result.gpu?'GPU requested':'CPU',result.fallback?'Fallback active':''].filter(Boolean).join(' · ')
  $('choose').textContent='Replace GGUF'
  statusText('Ready · '+activeModel)
 }
 catch(e){await unload().catch(()=>{});activeModel='';$('choose').textContent='Load GGUF';$('engine').value='lite';describe();statusText(e.message+' Nexus Lite is active.')}
 finally{$('engine').disabled=$('choose').disabled=$('send').disabled=false}
}
$('stop').onclick=halt
globalThis.LanguageModel?.availability?.().then(state=>{if(state==='available')$('engine').add(new Option('Browser AI','browser'))}).catch(()=>{})
$('update').onclick=async()=>{
 try{
  const reg=await navigator.serviceWorker.getRegistration()
  if(!reg)throw Error()
  statusText('Checking for updates…')
  await reg.update()
  const worker=reg.installing||reg.waiting
  if(!worker){statusText('Update check complete. Reopen the page to use the cached version.');return}
  statusText('Saving new version…')
  worker.addEventListener('statechange',()=>{
    if(worker.state==='activated')statusText('Update saved. Reload to apply.')
    if(worker.state==='redundant')statusText('Update failed. Previous version retained.')
  })
 }catch{statusText('Connect to the internet to check for updates.')}
}

import {vaultExists,unlock} from './library.js'
import {read,listen} from './voice.js'
function speaker(text){
 const b=node('button','Read aloud')
 b.className='dim';b.onclick=()=>read(text,statusText)
 return b
}
$('mic').onclick=()=>listen($('language').value,text=>{
 $('query').value=text.slice(0,$('query').maxLength);statusText('Review the transcript before searching.')
},statusText)
$('draft').onclick=async()=>{
 const q=$('query').value.trim(),v=revision
 if(!docs.length||!q)return statusText('Add a text file or PDF and type the opening word or two.')
 try{
  const {completion}=await api('/complete?'+new URLSearchParams({q,doc:$('scope').value}))
  if(v!==revision)return
  if(!completion)return statusText('No continuation found. Try words from the document.')
  $('hero').hidden=true
  const a=node('article','')
  a.append(node('small','LOCAL WORD MODEL · GENERATED TEXT, CHECK AGAINST SOURCE'),node('p',q+' '+completion),speaker(q+' '+completion))
  $('chat').append(a);a.scrollIntoView();statusText('')
 }catch(e){statusText(e.message)}
}
let lockedTimer,create=false
function lock(){
 halt()
 window.speechSynthesis?.cancel()
 document.body.replaceChildren()
 location.reload()
}
function activity(){
 if(privateMode){clearTimeout(lockedTimer);lockedTimer=setTimeout(lock,300000)}
}
for(const type of ['pointerdown','keydown','scroll'])document.addEventListener(type,activity,{passive:true})
addEventListener('pagehide',()=>{if(privateMode)document.body.replaceChildren()})
addEventListener('pageshow',e=>{if(e.persisted&&privateMode)location.reload()})
$('lock').onclick=async()=>{
 if(privateMode)return lock()
 try{
  create=!(await vaultExists())
  $('vaultTitle').textContent=create?'Create encrypted vault':'Unlock vault'
  $('details').textContent='New chats and PDFs here are encrypted. Previous local chats stay outside the vault. Auto-lock after 5 minutes of inactivity.'
  $('problem').textContent=''
  $('repeat').hidden=!create;$('repeat').required=create
  $('unlockBtn').textContent=create?'Create vault':'Unlock'
  $('safe').showModal()
 }catch{statusText('Browser storage unavailable.')}
}
$('cancel').onclick=()=>$('safe').close()
$('safe').onclose=()=>$('unlock').reset()
$('unlock').onsubmit=async e=>{
 e.preventDefault()
 if(create&&$('secret').value!==$('repeat').value){$('problem').textContent='Passphrases differ.';return}
 $('unlockBtn').disabled=true
 try{
  await unlock($('secret').value,create)
  window.speechSynthesis?.cancel()
  privateMode=true;$('threads').replaceChildren();$('filter').value='';chatNotice();refreshChats();activity();$('safe').close();$('lock').textContent='Lock vault'
  $('policy').textContent='Vault open · Encrypted storage · Auto-lock after 5 minutes.'
  switchMode(false);reset();docs=[];render();await refresh()
 }catch(err){$('problem').textContent=err.message}
 finally{$('unlockBtn').disabled=false}
}

$('query').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){
  e.preventDefault();if(!$('send').disabled)$('send').click()
 }
}
$('summary').onclick=()=>{
 if(!docs.length)return statusText('Add a PDF first.')
 if($('query').value.trim())return statusText('Clear the question before requesting key passages.')
 $('query').value='Summary';$('ask').requestSubmit()
}
$('compare').onclick=()=>{
 if(docs.length<2)return statusText('Add at least two PDFs to compare.')
 $('scope').value='';render()
 const text=$('query').value.trim()
 if(!/^compare:/i.test(text))$('query').value='Compare: '+text
 $('query').focus()
 statusText('Enter a topic after Compare: and send.')
}

$('query').addEventListener('input',()=>{
 resizeComposer()
 const suggestion=general&&$('engine').value==='lite'?predict($('query').value):''
 $('hint').hidden=!suggestion
 $('hint').textContent=suggestion
})
$('hint').onclick=()=>{
 $('query').value=$('hint').textContent
 $('hint').hidden=true
 $('query').focus()
}
for(const action of ['save','restore','forget']){
 $(action).onclick=async()=>{
  if(!general||!privateMode||$('send').disabled)return
  const version=revision
  try{
   if(action==='forget'&&!confirm('Delete the saved chat? The current screen stays open.'))return
   if(action==='save'&&history.length&&(await memory('restore')).length&&!confirm('Replace your saved chat?'))return
   if(version!==revision)return
   const turns=await memory(action,history)
   if(version!==revision)return
   if(action==='restore'){
    if(!turns.length)return statusText('No saved chat.')
    if(history.length&&!confirm('Replace the current conversation?'))return
    reset()
    history=turns
    $('hero').hidden=true
    for(const turn of turns){
     const a=node('article','')
     a.append(node('h2',turn.q),node('small','Saved chat'),node('p',turn.text))
     $('chat').append(a)
    }
    $('chat').lastChild.scrollIntoView()
   }
   statusText({restore:'Chat restored',save:'Chat saved in Vault',forget:'Saved chat removed'}[action])
  }catch(e){statusText(e.message)}
 }
}
let listVersion=0
async function refreshChats(){
 const current=++listVersion
 try{
  const items=await threads()
  if(current!==listVersion)return
  const box=$('threads'),fragment=document.createDocumentFragment()
  const filter=$('filter').value.trim().toLowerCase()
  const today=new Date(),yesterday=new Date()
  yesterday.setDate(today.getDate()-1)
  let previous=''
  for(const item of items){
   let hit=-1
   if(!item.title.toLowerCase().includes(filter)){
    if(filter.length<2)continue
    const turns=await readThread(item.id)
    if(current!==listVersion)return
    hit=turns.findIndex(t=>(t.q+' '+t.text).toLowerCase().includes(filter))
    if(hit<0)continue
   }
   const date=new Date(item.time).toDateString()
   const group=date===today.toDateString()?'Today':date===yesterday.toDateString()?'Yesterday':'Earlier'
   if(previous!==group){
    const heading=node('div',group);heading.className='period'
    fragment.append(heading);previous=group
   }
   const row=node('div',''),open=node('button',item.title),del=node('button','×')
   row.className='thread'+(item.id===thread?' selected':'')
   if(hit>=0)open.append(node('small',' · Message '+(hit+1)))
   open.title=item.title+' · '+new Date(item.time).toLocaleString()
   del.setAttribute('aria-label','Delete chat '+item.title)
   open.onclick=async()=>{
    if($('send').disabled||running)return
    const v=revision
    try{
     const turns=await readThread(item.id)
     if(v!==revision||!turns.length)return
     if(!general)switchMode(true)
     reset();thread=item.id;history=turns;saved=turns.length
     $('temporary').checked=false;chatNotice()
     $('hero').hidden=true
     for(const turn of turns){
      const a=node('article','')
      a.append(node('h2',turn.q),node('small',turn.source||'Saved chat'),node('p',turn.text),speaker(turn.text))
      addActions(a,turn)
      reuse(a,turn.q,turn.text)
      $('chat').append(a)
     }
     $('side').classList.remove('open')
     const target=hit>=0?$('chat').children[hit]:$('chat').lastChild
     target?.scrollIntoView({block:'center'})
     if(hit>=0)target?.classList.add('matched')
     $('query').focus();refreshChats()
    }catch{statusText('Could not open this chat.')}
   }
   del.onclick=async()=>{
    if(running||!confirm('Permanently delete this conversation from this browser?'))return
    try{await deleteThread(item.id);if(thread===item.id)reset();await refreshChats()}
    catch{statusText('Could not delete this chat.')}
   }
   row.append(open,del);fragment.append(row)
  }
  box.replaceChildren(fragment)
  if(!box.children.length)box.append(node('small',filter?'No matching chats':'No saved conversations'))
 }catch{if(current===listVersion)$('threads').textContent='History unavailable in this browser.'}
}
function chatNotice(){
 $('saving').textContent=$('temporary').checked?'Temporary · Not saved':privateMode?'Autosave · Encrypted vault':'Autosave · This browser · Unencrypted'
}
$('temporary').onchange=()=>{
 if(running||history.length&&!confirm('Start a new conversation? Saved chats will remain in history.')){
  $('temporary').checked=!$('temporary').checked;return
 }
 reset();chatNotice();refreshChats()
}
$('newChat').onclick=()=>{
 if(!general)switchMode(true)
 reset();chatNotice();refreshChats();$('side').classList.remove('open');$('query').focus()
}
let pendingSearch
$('filter').oninput=()=>{
 ++listVersion;clearTimeout(pendingSearch)
 pendingSearch=setTimeout(refreshChats,180)
}
chatNotice()
refreshChats()

function resizeComposer(){
 const q=$('query')
 q.style.height='auto'
 q.style.height=Math.min(window.innerHeight*.24,Math.max(58,q.scrollHeight))+'px'
}
function fillPrompt(text){
 $('query').value=text
 $('hint').hidden=true
 resizeComposer()
 $('query').focus()
}
for(const b of document.querySelectorAll('[data-prompt]'))b.onclick=()=>fillPrompt(b.dataset.prompt)
function addActions(article,result){
 if(!result.intent)return
 const items=result.quiz?['A','B','C']:[result.tamil?'In English':'தமிழில்',...(!result.showExample?[result.tamil?'உதாரணம்':'Example']:[]),result.tamil?'கேள்வி கேள்':'Quiz me']
 for(const label of items){
  const b=node('button',label)
  b.className='quick'
  b.onclick=()=>{
   if(running||$('send').disabled||article!==$('chat').lastChild)return
   if($('query').value.trim())return statusText('Send or clear your draft first.')
   fillPrompt(label)
   $('send').click()
  }
  article.append(b)
 }
}

function reuse(a,q,text){
 const copy=node('button','Copy'),edit=node('button','Edit question')
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(text);copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1500)}
  catch{statusText('Select the answer text to copy it.')}
 }
 edit.onclick=()=>{
  if(running)return
  if($('query').value.trim()&&!confirm('Replace your draft with this question?'))return
  fillPrompt(q)
 }
 a.append(copy,edit)
}

const bytesLabel=n=>n>=1000000?(n/1000000).toFixed(2)+' MB':(n/1000).toFixed(1)+' KB'
function connection(){
 $('network').textContent=navigator.onLine?'Browser reports online · Storage is local':'Browser reports offline · Storage is local'
}
addEventListener('online',connection)
addEventListener('offline',connection)
async function auditCache(){
 if($('verifyCache').disabled)return
 $('verifyCache').disabled=true
 $('audit').textContent='Checking local files…'
 let timer,channel
 try{
  const worker=navigator.serviceWorker?.controller
  if(!worker)throw Error('Open this page online and wait for installation, then reload.')
  const r=await new Promise((resolve,reject)=>{
   channel=new MessageChannel()
   timer=setTimeout(()=>reject(Error('No response. Check updates and reload.')),15000)
   channel.port1.onmessage=e=>resolve(e.data)
   worker.postMessage('offline-check',[channel.port2])
  })
  if(!r?.expected)throw Error('Could not read offline files. Check browser storage.')
  $('amount').textContent=bytesLabel(r.total)
  $('builtIn').textContent=bytesLabel(r.models)
  $('runtimeSize').textContent=bytesLabel(r.gguf)
  const ok=r.count===r.expected
  $('offline').textContent=ok?'Offline ready':'Incomplete'
  $('audit').textContent=r.count+' / '+r.expected+' files available'+(ok?' · Ready to use':' · Reconnect and check for updates.')
 }catch(e){
  $('audit').textContent=e.message
  for(const id of ['amount','builtIn','runtimeSize'])$(id).textContent='—'
 }finally{
  clearTimeout(timer);channel?.port1.close();$('verifyCache').disabled=false
 }
}
$('checkCache').onclick=()=>{
 connection();$('device').showModal()
 $('retain').hidden=!navigator.storage?.persist
 auditCache()
}
$('verifyCache').onclick=auditCache
$('exitDevice').onclick=()=>$('device').close()
$('retain').onclick=async()=>{
 try{
  const retained=await navigator.storage.persist()
  $('retained').textContent=retained?'Persistent storage granted. Clearing site data still deletes files.':'Browser declined. Keep a copy of important files.'
 }catch{$('retained').textContent='Storage persistence unavailable in this browser.'}
}
function updateJump(){
 const sc=$('scroll')
 $('latest').hidden=!$('hero').hidden||sc.scrollHeight-sc.scrollTop-sc.clientHeight<140
}
$('scroll').addEventListener('scroll',updateJump,{passive:true})
$('latest').onclick=()=>{
 $('scroll').scrollTop=$('scroll').scrollHeight
 updateJump()
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(updateJump).observe($('chat'))

import {capabilities, plan} from './engines.js'
import {classify} from './study.js'
import {logits} from './decoder.js'
const hardware=capabilities()
let activeModel=''
const currentProfile=()=>plan(hardware,$('profile').value,$('useGpu').checked)
function showBudget(){
 const selected=currentProfile()
 $('engineStatus').textContent=activeModel||'Nexus Lite is ready. A local GGUF model is optional.'
 $('wasmState').textContent=hardware.wasm?'WebAssembly available':'Unavailable'
 $('libraryBudget').textContent='Up to '+plan(hardware).docs+' files'
 $('profileInfo').textContent=selected.name+' · Up to '+selected.threads+' CPU thread(s) · '+selected.context+' context tokens · '+selected.output+' output tokens'
 $('useGpu').disabled=!hardware.gpu||selected.name==='light'
 $('gpuDetails').textContent=selected.name==='light'?'Light uses the CPU.':hardware.gpu?'Experimental. GPU support depends on the model and browser.':'GPU acceleration unavailable here. Use CPU mode.'
}
$('engine').querySelector('[value="file"]').disabled=!hardware.wasm
$('profile').onchange=showBudget
$('useGpu').onchange=showBudget
$('tune').onclick=()=>{showBudget();$('performance').showModal()}
$('exitPerformance').onclick=()=>$('performance').close()
$('runBenchmark').onclick=async()=>{
 const button=$('runBenchmark'),report=$('speedResult')
 button.disabled=true
 report.textContent='Testing local predictions…'
 try{
  const prompts=['what is machine','தமிழில் விளக்கு','explain how a database','ஒளிச்சேர்க்கை','what is a neural','கற்றல் என்றால்']
  const commands=['explain topic with example','topic உதாரணம்','quiz me on topic','topic பற்றி சொல்லு','topic salary','topic example kudu'].map(s=>s.split(' '))
  const results=[]
  for(let round=0;round<6;round++){
   await new Promise(resolve=>setTimeout(resolve,10))
   if(!$('performance').open)return
   const start=performance.now()
   for(let i=0;i<6;i++){
    if(!logits(prompts[i]).every(Number.isFinite))throw Error()
    classify(commands[i])
   }
   if(round)results.push((performance.now()-start)/6)
  }
  const median=results.sort((a,b)=>a-b)[2]
  report.textContent=median.toFixed(2)+' ms per pair · Median of five warm runs. Each pair predicts one character and one instruction type. GGUF speed is separate.'
 }catch{report.textContent='Speed test unavailable in this browser.'}
 finally{button.disabled=false}
}
