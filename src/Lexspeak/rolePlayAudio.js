import {startAudio} from './audioSession.js';
import {playAIVoice} from './voiceAI.js';
import {playBrowserVoice} from './browserVoice.js';

const cache=new Map();
export function prepareRolePlayAudio(day){
 const group=Math.ceil(day/10);
 if(cache.has(group))return cache.get(group);
 const promise=(async()=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
   let buffer;
   try{
     const path=(import.meta.env?.BASE_URL||'/')+'lexspeak/roleplay/voice-'+String(group).padStart(2,'0')+'.bin?v=3';
     const res=await fetch(path,{signal:controller.signal});
     if(!res.ok)throw Error('Custom voice unavailable');
     buffer=await res.arrayBuffer();
   }finally{clearTimeout(timer);}
   const length=new DataView(buffer).getUint32(0,true);
   if(length<2||length>65535||length+4>=buffer.byteLength)throw Error('Invalid role-play pack');
   const index=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,length)));
   return key=>{
     const entry=index[key];
     if(!Array.isArray(entry))throw Error('Custom voice missing');
     const [offset,size]=entry;
     if(!Number.isInteger(offset)||!Number.isInteger(size)||offset<0||size<1000||4+length+offset+size>buffer.byteLength)throw Error('Invalid role-play audio');
     return new Blob([new Uint8Array(buffer,4+length+offset,size)],{type:'audio/mpeg'});
   };
 })();
 cache.set(group,promise);
 if(cache.size>1)cache.delete(cache.keys().next().value);
 promise.catch(()=>{if(cache.get(group)===promise)cache.delete(group);});
 return promise;
}

// This audio owns a single cancellable session, including the background
// model attempt and the prerecorded clip. No late callback can advance a turn.
export function playRolePlayLine({day,index,text,speed=.9,done,failed,interrupted,onSource,onClip,preparedBlob,audioElement,managedSession=false,fast=false}){
 let live=true,release,stopAI,stopDevice,player,url,timer,generation=0;
 function clear(){
   clearTimeout(timer);
   const a=player;player=null;
   if(a){a.onended=a.onerror=a.onplaying=null;try{a.pause();a.removeAttribute('src');a.load();}catch{}}
   if(url){URL.revokeObjectURL(url);url=null;}
   stopAI?.();stopAI=null;stopDevice?.();stopDevice=null;
 }
 function finish(callback){if(!live)return;live=false;generation++;release?.();clear();callback?.();}
 const cancel=()=>finish(interrupted);
 if(!managedSession)release=startAudio(cancel);
 function device(){
   if(!live)return;generation++;clear();onSource?.('ডিভাইস ভয়েস');
   stopDevice=playBrowserVoice(text,speed,()=>finish(()=>{onClip?.({device:true,text,rate:speed,source:'device'});done?.();}),()=>finish(failed));
 }
 function custom(){
   if(!live)return;
   const token=++generation;clear();onSource?.('কাস্টম ভয়েস');
   const valid=()=>live&&generation===token;
   const reject=()=>{if(valid())device();};
   timer=setTimeout(reject,fast?900:15000);
   prepareRolePlayAudio(day).then(lookup=>{
     if(!valid())return;
     const blob=lookup(day+':'+index);
     url=URL.createObjectURL(blob);player=audioElement||new Audio();player.src=url;
     player.defaultPlaybackRate=player.playbackRate=speed;player.preservesPitch=true;
     player.onerror=reject;
     let started=false;
     player.onplaying=()=>{if(!valid()||started)return;started=true;clearTimeout(timer);timer=setTimeout(reject,Math.max(30000,text.split(/\s+/).length*1800+10000));};
     player.onended=()=>{if(valid())started?finish(()=>{onClip?.({blob,rate:speed,source:'custom'});done?.();}):reject();};
     player.play()?.catch(reject);
   }).catch(reject);
 }
 // Fast mode never launches a second synthesis at the turn boundary. The
 // ready AI clip has priority; otherwise start the already-loading custom pack.
 if(fast&&!preparedBlob){queueMicrotask(custom);return cancel;}
 onSource?.('AI ভয়েস');
 stopAI=playAIVoice(text,speed,()=>finish(done),custom,undefined,index%2?'female':'male',{preparedBlob,audioElement,readyOnly:fast,maxStartMs:fast?350:undefined,onClip:blob=>onClip?.({blob,rate:1,source:'AI'})});
 return cancel;
}
