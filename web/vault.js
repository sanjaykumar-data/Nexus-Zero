const enc=new TextEncoder()
export async function derive(password,salt){
 const seed=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(key,id,data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},key,enc.encode(JSON.stringify(data)))
 return {id,iv,body}
}
export async function unseal(key,{id,iv,body}){
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},key,body)
 return JSON.parse(new TextDecoder().decode(raw))
}
