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
 await new Promise(resolve=>setTimeout(resolve,5))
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
assert.match(await send('what is python'),/programming/)
assert.match(await send('தமிழில்'),/நிரலாக்க/)
assert.match(await send('20 * 12'),/240/)
$('pdfmode').click()
assert.equal($('chat').children.length,0)
const vault=await import('./library.js')
await vault.unlock('test passphrase only',true)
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
