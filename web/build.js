import {mkdirSync,copyFileSync,cpSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['index.html','library.js','studio.css','app.webmanifest','mark.svg']) copyFileSync(file,'dist/'+file)
for(const file of ['build/pdf.min.mjs','build/pdf.worker.min.mjs','cmaps','standard_fonts','wasm','LICENSE']) cpSync('node_modules/pdfjs-dist/'+file,'dist/'+file,{recursive:true})
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
for(const file of ['ui.js','search-instance.js','search-worker.js','assistant.js','engines.js','topics.js','skills.js','actions.js','study.js','match.js','tiny.js','decoder.js','coeff.js','everyday.js','catalog.js','features.js','weights.js','neural.js','language.js','voice.js','rank.js','vault.js','evidence.js'])copyFileSync(file,'dist/'+file)
const assets={}
for(const dir of ['cmaps','standard_fonts','wasm']){
 for(const name of readdirSync('dist/'+dir)){
  const path='/'+dir+'/'+name
  assets[path]=readFileSync('dist'+path).toString('base64')
 }
}
writeFileSync('dist/assets.json',JSON.stringify(assets))
writeFileSync('dist/sw.js',readFileSync('sw.js','utf8').replace('__VERSION__',randomUUID()).replace('__EXTRAS__',JSON.stringify(Object.keys(assets))))
const runtime='node_modules/@wllama/wllama/esm/'
copyFileSync(runtime+'index.js','dist/runtime.js')
copyFileSync(runtime+'wasm/wllama.wasm','dist/wllama.wasm')
console.log('Runtime sizes',readFileSync('dist/runtime.js').length,readFileSync('dist/wllama.wasm').length)
const runtimeModule=await import('./node_modules/@wllama/wllama/esm/index.js')
if(!runtimeModule.Wllama?.prototype?.createChatCompletion)throw Error('Chat interface missing')
await WebAssembly.compile(readFileSync('dist/wllama.wasm'))
console.log('PASS runtime export and wasm compilation')
// Ancient Tamil couplets only, transcribed at github.com/tk120404/thirukkural (thirukkural.json)
const verses=Array.from({length:10},(_,i)=>JSON.parse(readFileSync('k'+i+'.json','utf8'))).flat()
if(verses.length!==1330||new Set(verses).size!==1330)throw Error('Invalid Kural corpus')
writeFileSync('dist/verses.js','export default '+JSON.stringify(verses))
copyFileSync('dist/verses.js','verses.js')
const tamilFont='node_modules/@fontsource/noto-sans-tamil/'
copyFileSync(tamilFont+'files/noto-sans-tamil-tamil-400-normal.woff2','dist/tamil.woff2')
copyFileSync(tamilFont+'LICENSE','dist/tamil-license.txt')
for(const method of ['setCompat','loadModel','getModelMetadata','getNumThreads','tokenize','exit']){
 if(typeof runtimeModule.Wllama.prototype[method]!=='function')throw Error('Missing GGUF runtime method '+method)
}
