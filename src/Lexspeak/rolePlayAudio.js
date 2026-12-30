import {startAudio} from './audioSession.js';
import {playBrowserVoice} from './browserVoice.js';

// This audio owns a single cancellable browser-voice session.
// No late callback can advance a turn after cancellation.
export function playRolePlayLine({day,index,text,speed=.85,done,failed,interrupted,onSource,onClip,preparedBlob,audioElement,managedSession=false,fast=false}){
 let live=true,release,stopDevice,generation=0;
 function clear(){
   stopDevice?.();stopDevice=null;
 }
 function finish(callback){if(!live)return;live=false;generation++;release?.();clear();callback?.();}
 const cancel=()=>finish(interrupted);
 if(!managedSession)release=startAudio(cancel);
 if(live){onSource?.('উন্নত ব্রাউজার / Android ভয়েস');
   stopDevice=playBrowserVoice(text,speed,()=>finish(()=>{onClip?.({device:true,text,rate:speed,source:'device'});done?.();}),()=>finish(failed));}
 return cancel;
}
