import {mkdirSync,copyFileSync,cpSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['index.html','library.js']) copyFileSync(file,'dist/'+file)
for(const file of ['build/pdf.min.mjs','build/pdf.worker.min.mjs','cmaps','standard_fonts','wasm','LICENSE']) cpSync('node_modules/pdfjs-dist/'+file,'dist/'+file,{recursive:true})
