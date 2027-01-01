import {mkdirSync,copyFileSync,cpSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['index.html','library.js']) copyFileSync(file,'dist/'+file)
for(const file of ['build/pdf.min.mjs','build/pdf.worker.min.mjs','cmaps','standard_fonts','wasm','LICENSE']) cpSync('node_modules/pdfjs-dist/'+file,'dist/'+file,{recursive:true})
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
for(const file of ['ui.js','features.js','weights.js','neural.js','language.js','voice.js','rank.js','vault.js','evidence.js'])copyFileSync(file,'dist/'+file)
const assets={}
for(const dir of ['cmaps','standard_fonts','wasm']){
 for(const name of readdirSync('dist/'+dir)){
  const path='/'+dir+'/'+name
  assets[path]=readFileSync('dist'+path).toString('base64')
 }
}
writeFileSync('dist/assets.json',JSON.stringify(assets))
writeFileSync('dist/sw.js',readFileSync('sw.js','utf8').replace('__VERSION__',randomUUID()))
