export function listen(lang,done,notice){
 const Engine=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Engine||!('processLocally' in Engine.prototype)||!Engine.available){
   notice('No offline voice input in this browser. Please type instead.');return
 }
 const rec=new Engine()
 rec.lang=lang;rec.processLocally=true;rec.continuous=false
 rec.onresult=e=>done(e.results[0][0].transcript)
 rec.onerror=()=>notice('Local microphone unavailable. Check permission and offline language pack.')
 rec.onnomatch=()=>notice('No words recognized. Try again.')
 Engine.available({langs:[lang],processLocally:true}).then(state=>{
   if(state!=='available'){notice('Install the offline speech pack for '+lang+' in your browser, or type.');return}
   notice('Listening locally…');rec.start()
 }).catch(()=>notice('Offline dictation is unavailable on this device.'))
}
export function read(text,notice){
 const speech=window.speechSynthesis
 if(!speech)return notice('Speech output unavailable.')
 if(speech.speaking){speech.cancel();return}
 const lang=/[\u0b80-\u0bff]/.test(text)?'ta':'en'
 const voice=speech.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(lang))
 if(!voice)return notice('No installed local voice for '+lang+'.')
 const u=new SpeechSynthesisUtterance(text)
 u.voice=voice;u.lang=voice.lang
 u.onerror=()=>notice('Local reading stopped.')
 speech.speak(u)
}
