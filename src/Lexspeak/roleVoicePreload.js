// Prepare the exact Kokoro voice before the microphone opens. No inference
// survives the preparation deadline. Cache only one lesson/speed.
import {prepareAIVoice,primeAIVoice,suspendRolePlayAIVoice,roleVoiceModelReady,waitForVoiceIdle} from './voiceAI.js';

const PREFIX='lexspeak-role-kokoro-v1-';
const MAX_BYTES=24*1024*1024;
let memoryKey='',memory=new Map(),activePrep=null,cooldownUntil=0;
const hash=text=>{
 let h=2166136261;
 for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
 return (h>>>0).toString(36);
};
export function canPrepareRoleVoice(nav=globalThis.navigator,ready=roleVoiceModelReady(),manual=false){
 const ram=Number(nav?.deviceMemory),cores=Number(nav?.hardwareConcurrency);
 if((ram>0&&ram<4)||(cores>0&&cores<4))return false;
 if(ready)return true;
 if(nav?.connection?.saveData||nav?.onLine===false)return false;
 // Unknown/low-memory devices never automatically cold-load the heavy model.
 return ram>=4&&cores>=4 || (manual&&!ram&&cores>=4);
}
const speakRole=i=>i%2?'B':'A';
const cacheURL=(key,i)=>new URL('/__lexspeak_role_voice__/'+key+'/'+i,globalThis.location.origin).href;
function sizeOf(map){let n=0;for(const b of map.values())n+=b.size;return n;}

export function preloadRoleVoice({day,lines,role,speed,signal,budgetMs=10000,manual=false,onProgress}){
 const rate=Math.max(.65,Math.min(1.2,Number(speed)||.9));
 const key=PREFIX+day+'-'+rate+'-'+hash(JSON.stringify(lines));
 const needed=lines.map((_,i)=>i).filter(i=>speakRole(i)!==role);
 activePrep?.stop();
 if(memoryKey!==key){memoryKey=key;memory=new Map();}
 const clips=new Map(needed.filter(i=>memory.has(i)).map(i=>[i,memory.get(i)]));
 let stopped=false,timer,cache,resolveResult;
 const report=(stage)=>{if(!stopped)onProgress?.({ready:clips.size,total:needed.length,stage});};
 const result=new Promise(resolve=>{resolveResult=resolve;});
 const job={stop};
 activePrep=job;
 function stop(){
   if(stopped)return;stopped=true;clearTimeout(timer);
   signal?.removeEventListener('abort',stop);
   if(activePrep===job){activePrep=null;suspendRolePlayAIVoice();}
   resolveResult({clips:new Map(clips),total:needed.length});
 }
 const valid=()=>!stopped&&activePrep===job;
 if(signal?.aborted){stop();return result;}
 signal?.addEventListener('abort',stop,{once:true});
 timer=setTimeout(()=>{
   // No repeated cold starts immediately after a model failed to prepare.
   if(!manual&&!clips.size)cooldownUntil=Date.now()+60000;
   stop();
 },Math.max(1,budgetMs));
 (async()=>{
   report('cache');
   // CacheStorage is optional. A fully cached role needs no model or network.
   try{
     if(globalThis.caches&&globalThis.location?.origin){
       cache=await caches.open(key);if(!valid())return;
       for(const i of needed){
         if(clips.has(i))continue;
         const response=await cache.match(cacheURL(key,i));if(!valid())return;
         const blob=response&&await response.blob();if(!valid())return;
         if(blob?.size&&sizeOf(memory)+blob.size<=MAX_BYTES){memory.set(i,blob);clips.set(i,blob);}
       }
       // Delete obsolete voice caches only, not lesson/service-worker caches.
       caches.keys().then(names=>memoryKey===key?Promise.all(names.filter(n=>n.startsWith(PREFIX)&&n!==key).map(n=>caches.delete(n))):undefined).catch(()=>{});
     }
   }catch{}
   if(!valid())return;report('cache');
   if(clips.size===needed.length){stop();return;}
   if(!canPrepareRoleVoice(globalThis.navigator,roleVoiceModelReady(),manual)||(!manual&&Date.now()<cooldownUntil)){stop();return;}
   report('model');
   try{
     await prepareAIVoice(manual);if(!valid())return;
     await waitForVoiceIdle();if(!valid())return;
     for(const i of needed){
       if(!valid())return;
       if(clips.has(i))continue;
       report('synth');
       const blob=await primeAIVoice(lines[i],rate,i%2?'female':'male');
       if(!valid())return;
       if(!blob?.size||sizeOf(memory)+blob.size>MAX_BYTES)break;
       memory.set(i,blob);clips.set(i,blob);report('synth');
       // Don't wait on filesystem writes before starting the conversation.
       try{cache?.put(cacheURL(key,i),new Response(blob,{headers:{'Content-Type':blob.type||'audio/wav'}})).catch(()=>{});}catch{}
     }
   }catch{}
   if(valid()){
     if(!manual&&!clips.size)cooldownUntil=Date.now()+60000;
     stop();
   }
 })().catch(stop);
 return result;
}
