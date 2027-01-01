import fs from 'node:fs'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import 'fake-indexeddb/auto'
const {window}=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://localhost/'})
globalThis.window=window
for(const k of ['document','location','Option'])globalThis[k]=window[k]
globalThis.addEventListener=window.addEventListener.bind(window)
window.HTMLElement.prototype.scrollIntoView=()=>{}
await import('./ui.js')
const $=id=>document.getElementById(id)
assert.equal($('general').getAttribute('aria-pressed'),'true')
async function greet(input,method,expected){
 $('query').value=input
 if(method==='key')$('query').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
 else $('send').click()
 for(let i=0;i<200&&$("send").disabled;i++)await new Promise(resolve=>setTimeout(resolve,5))
 assert.match($('chat').lastChild.textContent,expected)
 assert.equal($('query').value,'')
 assert.equal($('send').disabled,false)
}
await greet('Hi','key',/Hi!/)
await greet('இன்னைக்கு டேட் என்ன?', 'key', /Device clock/)
await greet('today date', 'click', /Device clock/)
await greet('Capital of Japan','key',/Tokyo/)
$('pdfmode').click()
await greet('innaiku date enna','click',/Device clock/)
await greet('வணக்கம்','click',/வணக்கம்!/)
$('pdfmode').click()
await greet('hai 👋','click',/Hi!/)
$('pdfmode').click()
await greet('What is Python?','key',/programming/)
$('query').value='Hi'
$('pdfmode').click()
assert.equal($('query').value,'Hi')
$('general').click()

assert.equal($('modelbar').hidden,false)
async function send(q){
 $('query').value=q
 await $('ask').onsubmit({preventDefault(){}})
 return $('chat').lastChild.textContent
}
document.querySelector('[data-prompt]').click();assert.equal($('query').value,'What is a Transformer?')
assert.match(await send('what is python'),/programming/)
assert.match(await send('தமிழில்'),/நிரலாக்க/)
assert.match(await send('20 * 12'),/240/)
$('pdfmode').click()
assert.equal($('chat').children.length,0)
const vault=await import('./library.js')
const local=await vault.threads()
assert.ok(local.length>=3)
const group=local.find(t=>t.title==='what is python')
assert.equal((await vault.readThread(group.id)).length,3)
$('newChat').click()
await send('2 plus 2 plus 2 plus 2')
await new Promise(r=>setTimeout(r,30))
const recent=document.querySelector('.thread button')
assert.equal(recent.textContent,'2 plus 2 plus 2 plus 2')
$('newChat').click()
await recent.onclick()
assert.match(await send('ans times 3'),/24/)
 $('filter').value='8 * 3 = 24';$('filter').dispatchEvent(new window.Event('input'))
 await new Promise(r=>setTimeout(r,350))
 assert.match($('threads').textContent,/Message 2/)
 $('filter').value='';$('filter').dispatchEvent(new window.Event('input'))
$('temporary').checked=true
$('newChat').click()
const count=(await vault.threads()).length
await send('temporary test')
assert.equal((await vault.threads()).length,count)
await vault.unlock('test passphrase only',true)
assert.equal((await vault.threads()).length,0)
const long=Array.from({length:40},(_,i)=>({q:'test '+i,text:'reply'}))
await vault.appendChat('long','Private',long,0)
assert.deepEqual(await vault.readThread('long'),long)
await assert.rejects(vault.appendChat('long','Private',[long[0]],0))
await vault.deleteThread('long')
assert.equal((await vault.readThread('long')).length,0)
console.log('PASS local chat history, resume, temporary mode, 40 encrypted turns, stale edit and delete')
assert.equal(await vault.vaultExists(),true)
await assert.rejects(vault.unlock('wrong passphrase',false))
await vault.unlock('test passphrase only',false)
console.log('PASS UI modes, follow-up, arithmetic and vault metadata')
await vault.memory('save',Array.from({length:32},(_,number)=>({q:'test',number})))
const turns=await vault.memory('restore')
assert.equal(turns.length,30)
assert.equal(turns[0].number,2)
await vault.memory('forget')
assert.deepEqual(await vault.memory('restore'),[])
console.log('PASS vault chat save, restore, trim and delete')
const note=new File(['A blue solar panel produces electricity.\nதமிழ் குறிப்புகள்.'],'lesson.md')
const id=await vault.api('/library',{method:'PUT',body:note})
assert.match((await vault.api('/page/'+id+'/1')).text,/தமிழ்/)
await assert.rejects(vault.api('/library',{method:'PUT',body:note}))
await vault.api('/library/'+id,{method:'DELETE'})
console.log('PASS offline Markdown, Tamil, duplicate and delete')
$('profile').value='extended'
$('profile').dispatchEvent(new window.Event('change'))
assert.match($('profileInfo').textContent,/6144/)
$('profile').value='light'
$('profile').dispatchEvent(new window.Event('change'))
assert.equal($('useGpu').disabled,true)
console.log('PASS model settings DOM')
