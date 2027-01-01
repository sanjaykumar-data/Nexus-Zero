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
