import {startAudio} from './audioSession.js';
import {playNaturalBrowserVoice,createRoleVoiceSession} from './browserVoice.js';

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

// Pre-rendered Kokoro first, then native speech, then emergency MP3.
// Never load or run a model from a conversation turn.
// Native output is not exposed as PCM by Web Speech; remember its exact
// voice descriptor for the conversation's replay.
export function playRolePlayLine({day,index,text,speed=.9,done,failed,interrupted,onSource,onClip,audioElement,managedSession=false,fast=false,voiceSession,voicePreference,preparedBlob}){
 let live=true,release,stopVoice,player,url,timer,generation=0;
 function clear(){
   clearTimeout(timer);timer=null;
   const a=player;player=null;
   if(a){a.onended=a.onerror=a.onplaying=null;try{a.pause();a.removeAttribute('src');a.load();}catch{}}
   if(url){URL.revokeObjectURL(url);url=null;}
   stopVoice?.();stopVoice=null;
 }
 function finish(callback){if(!live)return;live=false;generation++;release?.();clear();callback?.();}
 const cancel=()=>finish(interrupted);
 if(!managedSession)release=startAudio(cancel);
 function custom(){
   if(!live)return;
   const token=++generation;clear();onSource?.('কাস্টম ভয়েস (বিকল্প)');
   const valid=()=>live&&generation===token;
   const reject=()=>{if(valid())finish(failed);};
   if(!Number.isInteger(day)||!Number.isInteger(index)){reject();return;}
   timer=setTimeout(reject,fast?1200:15000);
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
 function native(){
   if(!live)return;clear();
 const token=++generation,valid=()=>live&&generation===token;
 stopVoice=playNaturalBrowserVoice(text,speed,voice=>{
   if(valid())finish(()=>{onClip?.({device:true,voice,text,rate:speed,source:'device',day,index});done?.();});
 },()=>{if(valid())custom();},{
   session:voiceSession||createRoleVoiceSession(),preferred:voicePreference,
   onStarted:voice=>{if(valid())onSource?.(voice.source==='natural'?'ন্যাচারাল ভয়েস':voice.source==='google'?'Google ভয়েস':'ডিভাইস ভয়েস');}
 });

 }
 function prepared(){
   if(!live)return;
   const token=++generation;clear();const valid=()=>live&&generation===token;
   const reject=()=>{if(valid())native();};
   try{
     url=URL.createObjectURL(preparedBlob);player=audioElement||new Audio();player.src=url;
     player.defaultPlaybackRate=player.playbackRate=1;player.preservesPitch=true;
     let began=false;
     player.onplaying=()=>{if(!valid()||began)return;began=true;clearTimeout(timer);onSource?.('Kokoro AI ভয়েস');timer=setTimeout(reject,Math.max(30000,text.split(/\s+/).length*1800+10000));};
     player.onerror=reject;
     player.onended=()=>{if(valid())began?finish(()=>{onClip?.({blob:preparedBlob,rate:1,source:'AI'});done?.();}):reject();};
     timer=setTimeout(reject,650);
     player.play()?.catch(reject);
   }catch{reject();}
 }
 if(preparedBlob?.size)queueMicrotask(prepared);else native();
 return cancel;
}
