// Independent voice model: no conversational LLM, chat worker or chat UI.
let voice, loading, loadFailedAt=0, inference;
let transcriber, transcriberLoading;
let voiceState={phase:'idle',progress:null};
const listeners=new Set();
function publish(next){voiceState=next;for(const fn of listeners)fn(next);}
export function watchAIVoice(fn){listeners.add(fn);fn(voiceState);return()=>listeners.delete(fn);}
export function prepareAIVoice(retry=false){
 if(voice)return Promise.resolve(voice);
 if(loading)return loading;
 if(!retry&&Date.now()-loadFailedAt<60000)return Promise.reject(Error('Voice unavailable'));
 publish({phase:'loading',progress:null});
 loading=(async()=>{
   const {env}=await import('@huggingface/transformers');
   const {setupOnnx}=await import('./onnxRuntime.js');
   setupOnnx(env);
   const {KokoroTTS}=await import('kokoro-js');
   voice=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
     dtype:'q8',device:'wasm',progress_callback:event=>{
       if(Number.isFinite(event.progress))publish({phase:'loading',progress:Math.max(0,Math.min(100,Math.round(event.progress)))});
     }
   });
   publish({phase:'loaded',progress:100});
   return voice;
 })().catch(error=>{loadFailedAt=Date.now();publish({phase:'error',progress:null});throw error;}).finally(()=>{loading=null;});
 return loading;
}
async function naturalClip(text,gender,rate){
 if(!voice||inference)throw Error('AI voice not available immediately');
 const job=(async()=>{
   const result=await voice.generate(text,{voice:gender==='male'?'am_michael':'af_heart',speed:Math.max(.65,Math.min(1.2,Number(rate)||.9))});
   if(typeof result.toBlob!=='function')throw Error('Audio unsupported');
   const blob=await result.toBlob();
   if(!blob?.size)throw Error('Empty AI audio');
   return blob;
 })();
 inference=job;
 try{return await job;}finally{if(inference===job)inference=null;}
}
// Pre-synthesize during the learner's previous turn. Never block a cold load.
export async function primeAIVoice(text, rate, gender='female'){
 if(!voice){prepareAIVoice().catch(()=>{});return null;}
 try{return await naturalClip(text,gender,rate);}catch{return null;}
}
// First attempt AI. Cold downloads continue in the background, while playback
// falls back promptly; a timed-out synthesis never starts a late audio player.
export function playAIVoice(text,rate,done,failed,onStarted,gender='female',options={}){
 let active=true,player,url,timer,started=false;
 const cleanup=()=>{clearTimeout(timer);if(player){player.onended=player.onerror=player.onplaying=null;try{player.pause();player.removeAttribute('src');player.load();}catch{}player=null;}if(url){URL.revokeObjectURL(url);url=null;}};
 const settle=(callback)=>{if(!active)return;active=false;cleanup();callback?.();};
 const cancel=()=>settle();
 const reject=()=>settle(failed);
 const words=String(text).trim().split(/\s+/).length;
 // Do not make the first lesson wait for a large model download. Once cached,
 // most clips can use AI immediately. The next line will retry AI automatically.
 const alreadyReady=!!voice;
 // Once a cold download is known to be running, subsequent turns do not
 // repeat the cold-start wait. They still try AI as soon as it becomes ready.
 if(!options.preparedBlob&&!alreadyReady&&loading){queueMicrotask(reject);return cancel;}
 timer=setTimeout(reject,options.maxStartMs??(alreadyReady?Math.min(14000,5000+words*200):4500));
 (async()=>{
   if(!options.preparedBlob&&!voice)await prepareAIVoice();
   if(!active)return;
   const blob=options.preparedBlob||await naturalClip(text,gender,rate);
   if(!active)return;
   url=URL.createObjectURL(blob);
   player=options.audioElement||new Audio();player.src=url;player.defaultPlaybackRate=player.playbackRate=1;player.preservesPitch=true;
   player.onplaying=()=>{
     if(!active||started)return;started=true;clearTimeout(timer);publish({phase:'ready',progress:100});
     timer=setTimeout(reject,Math.max(20000,words*1800+10000));onStarted?.();
   };
   player.onended=()=>started?settle(()=>{options.onClip?.(blob);done?.();}):reject();
   player.onerror=reject;
   await player.play();
 })().catch(()=>{if(voice&&voiceState.phase!=='ready')publish({phase:'error',progress:null});reject();});
 return cancel;
}
export async function whisperClip(blob,progress=()=>{}){
 if(!transcriber){
   if(!transcriberLoading)transcriberLoading=(async()=>{
     const {pipeline,env}=await import('@huggingface/transformers');
     const {setupOnnx}=await import('./onnxRuntime.js');setupOnnx(env);
     transcriber=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny.en',{
       device:'wasm',dtype:'q8',progress_callback:x=>{if(Number.isFinite(x.progress))progress(Math.round(x.progress));}
     });
   })().finally(()=>{transcriberLoading=null;});
   await transcriberLoading;
 }
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
 const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!AC||!Offline)throw Error('Audio decoding unavailable');
 const ctx=new AC();
 try{
   const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
   const offline=new Offline(1,Math.ceil(decoded.duration*16000),16000);
   const source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start();
   const mono=await offline.startRendering();
   const output=await transcriber(mono.getChannelData(0),{chunk_length_s:25,stride_length_s:4});
   return String(output.text||'').trim();
 }finally{await ctx.close();}
}
