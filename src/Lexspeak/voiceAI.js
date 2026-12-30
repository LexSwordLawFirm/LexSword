// Independent voice model. Heavy synthesis runs in a dedicated module worker,
// never on the recording/scrolling UI thread. Keep at most one outstanding job.
let worker,ready=false,loading,loadFailedAt=0,inference,request,sequence=0;
let transcriber, transcriberLoading;
let voiceState={phase:'idle',progress:null};
const listeners=new Set();
function publish(next){voiceState=next;for(const fn of listeners)fn(next);}
export function watchAIVoice(fn){listeners.add(fn);fn(voiceState);return()=>listeners.delete(fn);}
function resetWorker(error,phase='error'){
 const pending=request;request=null;
 clearTimeout(pending?.timer);
 worker?.terminate();worker=null;ready=false;
 if(phase==='error')loadFailedAt=Date.now();
 pending?.reject(error);
 publish({phase,progress:null});
}
function getWorker(){
 if(worker)return worker;
 const instance=new Worker(new URL('./voiceAI.worker.js',import.meta.url),{type:'module'});
 worker=instance;
 instance.onmessage=({data})=>{
   if(worker!==instance||request?.id!==data.id)return;
   if(Number.isFinite(data.progress)){publish({phase:'loading',progress:data.progress});return;}
   const job=request;request=null;clearTimeout(job.timer);
   if(data.error)job.reject(Error(data.error));else job.resolve(data.blob||true);
 };
 instance.onerror=()=>{if(worker===instance)resetWorker(Error('Voice worker failed'));};
 instance.onmessageerror=()=>{if(worker===instance)resetWorker(Error('Voice worker response failed'));};
 return instance;
}
function runWorker(type,payload,timeout){
 if(request)return Promise.reject(Error('Voice worker busy'));
 return new Promise((resolve,reject)=>{
   let instance;
   try{instance=getWorker();}catch(e){reject(e);return;}
   const id=++sequence;
   request={id,type,resolve,reject,timer:setTimeout(()=>resetWorker(Error('Voice worker timed out')),timeout)};
   try{instance.postMessage({id,type,...payload});}catch(e){resetWorker(e);}
 });
}
export function prepareAIVoice(retry=false){
 if(ready)return Promise.resolve(true);
 if(loading)return loading;
 if(!retry&&Date.now()-loadFailedAt<60000)return Promise.reject(Error('Voice unavailable'));
 publish({phase:'loading',progress:null});
 const job=runWorker('load',{},180000).then(()=>{
   ready=true;publish({phase:'loaded',progress:100});return true;
 }).catch(error=>{
   if(voiceState.phase!=='idle')resetWorker(error);
   throw error;
 }).finally(()=>{if(loading===job)loading=null;});
 loading=job;return job;
}
// Role-play must never start or wait for a cold model during recording.
// The normal lesson audio/settings can prepare the model outside role-play.
export function suspendColdAIVoice(){
 if(request?.type==='load')resetWorker(Error('Cold voice deferred during role-play'),'idle');
}
// Native role-play does not need the large model at all. Free even a warm
// worker before microphone capture/replay; other lesson audio can reload it.
export function suspendRolePlayAIVoice(){
 if(worker)resetWorker(Error('AI worker released for native role-play'),'idle');
}
// A role preflight may reuse an already loaded model, but no running
// synthesis is allowed to carry across the microphone boundary.
export function roleVoiceModelReady(){return ready;}
export async function waitForVoiceIdle(){if(inference)await inference.catch(()=>{});}
async function naturalClip(text,gender,rate){
 if(!ready||inference)throw Error('AI voice not available immediately');
 const job=runWorker('generate',{text,gender,rate},6000);
 inference=job;
 try{return await job;}finally{if(inference===job)inference=null;}
}
// Only pre-synthesize with a ready worker. No model download or job queue.
export async function primeAIVoice(text,rate,gender='female'){
 if(!ready)return null;
 try{return await naturalClip(text,gender,rate);}catch{return null;}
}
export function playAIVoice(text,rate,done,failed,onStarted,gender='female',options={}){
 let active=true,player,url,timer,started=false;
 const cleanup=()=>{clearTimeout(timer);if(player){player.onended=player.onerror=player.onplaying=null;try{player.pause();player.removeAttribute('src');player.load();}catch{}player=null;}if(url){URL.revokeObjectURL(url);url=null;}};
 const settle=callback=>{if(!active)return;active=false;cleanup();callback?.();};
 const cancel=()=>settle();
 const reject=()=>settle(failed);
 const words=String(text).trim().split(/\s+/).length;
 if(!options.preparedBlob&&((options.readyOnly&&!ready)||inference||(!ready&&loading))){
   queueMicrotask(reject);return cancel;
 }
 timer=setTimeout(reject,options.maxStartMs??(ready?Math.min(6000,3000+words*100):4500));
 (async()=>{
   if(!options.preparedBlob&&!ready)await prepareAIVoice();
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
 })().catch(reject);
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
