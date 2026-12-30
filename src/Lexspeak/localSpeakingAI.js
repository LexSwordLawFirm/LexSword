import {buildChatMessages,parseChatReply} from './chatSession.js';
// Conversation engines are loaded only on learner request. No learner-facing engine names.
let engine=null, loading=null, voice=null, voiceLoading=null, transcriber=null, transcriberLoading=null;
export const levelFor=day=>day<=30?{name:'Starter',words:3,support:3}:day<=60?{name:'Beginner',words:5,support:2}:day<=120?{name:'Intermediate',words:8,support:1}:{name:'Advanced',words:12,support:0};
export const words=text=>String(text).toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g)||[];
export const validReply=(text,day)=>words(text).length>=levelFor(day).words&&new Set(words(text)).size>=Math.ceil(levelFor(day).words*.6);
export const engineReady=()=>!!engine;
const failedEngines=new Set();
const errorText=e=>String(e?.message||e||'Unknown error').slice(0,240);
const diagnostic=(kind,stage,e)=>({kind,stage,error:errorText(e)});
export function resetConversation(skipCurrent=false){
 if(skipCurrent&&engine?.kind)failedEngines.add(engine.kind);
 try{engine?.close?.();}catch{}engine=null;
}
export const conversationKind=()=>engine?.kind||'';
function cpuEngine(progress,signal,kind='cpu'){
 const worker=new Worker(new URL('./lexSwordCpuWorker.js',import.meta.url),{type:'module'});
 let next=0,closed=false;
 const requests=new Map();
 const close=()=>{if(closed)return;closed=true;worker.terminate();for(const p of requests.values())p.reject(Error('Model stopped'));requests.clear();};
 worker.onmessage=({data})=>{const p=requests.get(data.id);if(!p)return;if(data.token){p.onToken?.(data.token);return;}if(Number.isFinite(data.progress)){p.progress?.(data.progress);return;}requests.delete(data.id);data.error?p.reject(Error(data.error)):p.resolve(data.result);};
 worker.onerror=()=>close();
 const request=(type,params={},onProgress,onToken)=>new Promise((resolve,reject)=>{
  if(closed){reject(Error('Model stopped'));return;}const id=++next;requests.set(id,{resolve,reject,progress:onProgress,onToken});worker.postMessage({id,type,...params});
 });
 return deadline(request('load',{model:kind==='lite'?'light':'standard'},progress),480000,signal,close).then(()=>({
  kind,close,prompt:async(messages,sig,{maxTokens=96,onToken}={})=>{
   const abort=()=>close();sig?.addEventListener('abort',abort,{once:true});
   try{check(sig);return await request('prompt',{messages,maxTokens},undefined,onToken);}finally{sig?.removeEventListener('abort',abort);}
  }
 })).catch(e=>{close();throw e;});
}
const aborted=()=>new DOMException('Cancelled','AbortError');
const check=signal=>{if(signal?.aborted)throw aborted();};
function deadline(p,ms,signal,onTimeout){
 return new Promise((resolve,reject)=>{
  let timer,done=false;
  const finish=(fn,v)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);fn(v);};
  const cancel=()=>{onTimeout?.();finish(reject,aborted());};
  if(signal?.aborted){cancel();return;}
  signal?.addEventListener('abort',cancel,{once:true});
  timer=setTimeout(()=>{onTimeout?.();finish(reject,Error('Timed out'));},ms);
  Promise.resolve(p).then(v=>finish(resolve,v),e=>finish(reject,e));
 });
}
// A ready badge represents a successful inference, not just a downloaded model.
const modes=['native','gpu','cpu','lite'];
const limit={native:90000,gpu:120000,cpu:240000,lite:180000};
async function probe(candidate,signal){
 const answer=await deadline(candidate.prompt([
  {role:'system',content:'You are LexSword, a friendly English conversation tutor. Answer naturally and briefly.'},
  {role:'user',content:'Hello! How are you?'}
 ],signal,{maxTokens:24}),limit[candidate.kind],signal,()=>candidate.close());
 check(signal);
 const text=String(answer||'').trim();
 if(words(text).length<2||/^hello[!. ,]*how are you[?!. ]*$/i.test(text)||/^(not working|error|undefined|null)$/i.test(text))throw Error('Model response verification failed');
 return candidate;
}
async function nativeEngine(progress,sig){
 if(!globalThis.LanguageModel)throw Error('Browser AI unavailable');
 const options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
 const a=await deadline(LanguageModel.availability(options),8000,sig);
 if(a==='unavailable')throw Error('Browser AI unavailable');
 const ctl=new AbortController(),cancel=()=>ctl.abort();sig.addEventListener('abort',cancel,{once:true});
 try{
  const session=await deadline(LanguageModel.create({...options,signal:ctl.signal,monitor(m){m.addEventListener('downloadprogress',e=>progress(Math.round(e.loaded*100)));}}),180000,sig,cancel);
  return {kind:'native',close:()=>session.destroy(),prompt:async(messages,signal,{maxTokens=96}={})=>{
   // A fresh clone prevents prior-day conversation history leaking into the current request.
   const clone=await session.clone({signal});try{return await clone.prompt(messages.map(m=>m.role.toUpperCase()+': '+m.content).join('\n'),{signal});}finally{clone.destroy();}
  }};
 }finally{sig.removeEventListener('abort',cancel);}
}
async function gpuEngine(progress,sig){
 if(!globalThis.navigator?.gpu)throw Error('WebGPU unavailable');
 const adapter=await deadline(navigator.gpu.requestAdapter(),8000,sig);if(!adapter)throw Error('GPU adapter unavailable');
 const lib=await import('@mlc-ai/web-llm');check(sig);
 const format=adapter.features.has('shader-f16')?'f16':'f32';
 const id='Qwen2.5-0.5B-Instruct-q4'+format+'_1-MLC';
 if(!lib.prebuiltAppConfig.model_list.some(m=>m.model_id===id))throw Error('Compatible GPU model unavailable');
 const worker=new Worker(new URL('./lexSwordChatWorker.js',import.meta.url),{type:'module'});
 const model=new lib.WebWorkerMLCEngine(worker,{initProgressCallback:r=>{if(!sig.aborted&&Number.isFinite(r.progress))progress(Math.round(r.progress*100));}});
 const cancel=()=>worker.terminate();sig.addEventListener('abort',cancel,{once:true});
 let onError;
 try{
  const workerError=new Promise((_,reject)=>{onError=()=>reject(Error('GPU worker did not start'));worker.addEventListener('error',onError,{once:true});});
  await deadline(Promise.race([model.reload(id,{context_window_size:4096}),workerError]),240000,sig,cancel);check(sig);
  return {kind:'gpu',close:cancel,prompt:async(messages,signal,{maxTokens=96,onToken}={})=>{
   const stop=()=>{try{model.interruptGenerate();}catch{}};signal?.addEventListener('abort',stop,{once:true});
   try{
    check(signal);const chunks=await model.chat.completions.create({messages,max_tokens:maxTokens,temperature:.25,frequency_penalty:.15,stream:true});
    let output='';for await(const chunk of chunks){check(signal);const t=chunk.choices[0]?.delta?.content||'';output+=t;if(t)onToken?.(t);}return output;
   }finally{signal?.removeEventListener('abort',stop);}
  }};
 }catch(e){cancel();throw e;}finally{worker.removeEventListener('error',onError);sig.removeEventListener('abort',cancel);}
}
export async function enableConversation(progress=()=>{},signal,{preference='auto',fresh=false}={}){
 signal=signal||new AbortController().signal;
 if(fresh){resetConversation();failedEngines.clear();}
 if(engine)return true;
 if(loading){try{await loading;}catch{}check(signal);if(engine)return true;}
 const failures=[];const report=(stage,kind,pct=null,error='')=>{if(!signal?.aborted)progress({stage,kind,pct,error,failures:[...failures]});};
 const factories={native:nativeEngine,gpu:gpuEngine,cpu:cpuEngine,lite:(progress,signal)=>cpuEngine(progress,signal,'lite')};
 const allowed=preference==='cpu'?['cpu','lite']:preference==='lite'?['lite']:modes;
 const order=allowed.filter(kind=>!failedEngines.has(kind));
 if(!order.length){for(const kind of allowed)failedEngines.delete(kind);order.push(...allowed);}
 const job=(async()=>{
  for(const kind of order){
   check(signal);let candidate;
   try{
    report('loading',kind);
    const adapter=await factories[kind](n=>report('loading',kind,n),signal);
    candidate=adapter;check(signal);report('testing',kind);
    await probe(candidate,signal);check(signal);
    engine=candidate;failedEngines.delete(kind);report('ready',kind,100);return true;
   }catch(e){
    try{candidate?.close();}catch{}
    check(signal);failedEngines.add(kind);failures.push(diagnostic(kind,candidate?'verification':'load',e));report('fallback',kind,null,errorText(e));
   }
  }
  throw Object.assign(Error('No AI engine passed the response test'),{failures});
 })();
 loading=job;
 try{return await job;}finally{if(loading===job)loading=null;}
}
export function opening(mode,lesson,day,scenario='open'){
 const prompts={
  story:'Let’s talk about today’s story. Tell me one thing you remember, in your own words.',
  retell:'Let’s retell today’s story together. Start with the first event. I will help only when you need it.',
  daily:'Let’s talk about everyday life. What has happened in your day so far?',
  travel:'Imagine we are planning a trip. Where would you like to go, and why?',
  shopping:'Let’s practise a shopping conversation. What would you like to buy today?',
  interview:'Welcome to your practice interview. Could you briefly introduce yourself?',
  phone:'Let’s practise a phone call. Imagine you are calling to ask for some information.',
  workplace:'Let’s practise a conversation at work. What task are you working on today?',
  open:'What would you like to talk about? You can choose any topic or ask me a question.'
 };
 if(mode==='lesson')return scenario==='retell'?'Hi! Let’s retell today’s story together. Start with one thing you remember.':day<=30?'Hi! Let’s talk about today’s reading. What do you remember from it?':prompts[scenario]||prompts.story;
 return scenario==='open'&&day<=30?'Hi! I’m LexSword. Take your time. What would you like to talk about today?':prompts[scenario]||prompts.open;
}
export async function converse({mode,history,reply,day,lesson,scenario='open',signal,onProgress=()=>{},onToken=()=>{},preference='auto'}){
 const messages=buildChatMessages({mode,history,reply,day,lesson,scenario,level:levelFor(day).name});
 // Retry automatically on a different engine when a live engine actually fails.
 // A malformed restricted reply is retried once with a simpler output instruction.
 let lastError;
 for(let attempt=0;attempt<4;attempt++){
  check(signal);
  if(!engine)await enableConversation(onProgress,signal,{preference});
  const active=engine,ctl=new AbortController(),abort=()=>ctl.abort();
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)ctl.abort();
  try{
   onProgress({stage:'generating',kind:active.kind});
   const ask=async(msgs)=>await deadline(active.prompt(msgs,ctl.signal,{maxTokens:mode==='lesson'?100:72,onToken}),limit[active.kind],ctl.signal,()=>{ctl.abort();active.close();});
   let raw=await ask(messages);check(ctl.signal);
   let result=parseChatReply(raw,mode,lesson?.articleTitle||'Today’s reading');
   if(!result&&mode==='lesson'){
    raw=await ask([{...messages[0],content:messages[0].content+'\nIMPORTANT: Start your answer with ANSWER: for an article-related message, or output OUTSIDE for anything else. Do not output JSON.'},...messages.slice(1)]);
    check(ctl.signal);result=parseChatReply(raw,mode,lesson?.articleTitle||'Today’s reading');
   }
   if(!result)throw Error('Model returned an unusable answer');
   return result;
  }catch(e){
   lastError=e;
   if(signal?.aborted){if(engine===active)resetConversation();throw e;}
   if(engine===active)resetConversation(true);
   onProgress({stage:'fallback',kind:active.kind,error:errorText(e)});
   if(preference==='lite'||active.kind==='lite')throw e;
  }finally{signal?.removeEventListener('abort',abort);}
 }
 throw lastError||Error('No AI answer');
}
export async function enableVoice(progress){
 if(voice)return;
 if(!voiceLoading)voiceLoading=(async()=>{const {KokoroTTS}=await import('kokoro-js');voice=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:x=>{if(Number.isFinite(x.progress))progress(Math.round(x.progress));}});})().finally(()=>{voiceLoading=null;});
 await voiceLoading;
}
export const voiceReady=()=>!!voice;
export async function naturalClip(text,gender='female'){
 if(!voice)throw Error('Voice unavailable');
 const audio=await voice.generate(text,{voice:gender==='male'?'am_michael':'af_heart',speed:.9});
 if(typeof audio.toBlob==='function')return audio.toBlob();
 throw Error('Audio not supported');
}
export async function whisperClip(blob,progress){
 if(!transcriber){if(!transcriberLoading)transcriberLoading=(async()=>{const {pipeline,env}=await import('@huggingface/transformers');const {setupOnnx}=await import('./onnxRuntime.js');setupOnnx(env);transcriber=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny.en',{device:'wasm',dtype:'q8',progress_callback:x=>{if(Number.isFinite(x.progress))progress(Math.round(x.progress));}});})().finally(()=>{transcriberLoading=null;});await transcriberLoading;}
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext,ctx=new AC();
 try{const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());const length=Math.ceil(decoded.duration*16000),offline=new OfflineAudioContext(1,length,16000),src=offline.createBufferSource();src.buffer=decoded;src.connect(offline.destination);src.start();const mono=await offline.startRendering();const result=await transcriber(mono.getChannelData(0));return String(result.text||'').trim();}finally{await ctx.close();}
}
