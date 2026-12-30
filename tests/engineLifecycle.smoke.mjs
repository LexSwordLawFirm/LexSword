import assert from 'node:assert/strict';
import {enableConversation,engineReady,conversationKind,resetConversation,converse} from '../src/Lexspeak/localSpeakingAI.js';
let nativeBehavior='bad',cpuBehavior='good',cpuProbeResolve,waitProbe=false;
globalThis.LanguageModel={
 availability:async()=>'available',
 create:async()=>({
  clone:async()=>({destroy(){},prompt:async text=>{
   if(text.includes('Hello! How are you?'))return nativeBehavior==='bad'?'NOT WORKING':"I'm doing well, thanks!";
   throw Error('Native generation error');
  }}),destroy(){}
 })
};
globalThis.Worker=class{
 postMessage({id,type,messages}){
  if(type==='load')queueMicrotask(()=>this.onmessage?.({data:{id,result:true}}));
  else if(type==='prompt'){
   const probe=messages.at(-1).content.includes('Hello! How are you?');
   const emit=()=>this.onmessage?.({data:{id,result:probe?(cpuBehavior==='good'?"I'm doing well, thanks!":'not working'):'Hello! How can I help you today?'}});
   if(probe&&waitProbe)cpuProbeResolve=emit;else queueMicrotask(emit);
  }
 }
 terminate(){}
};
const stages=[];waitProbe=true;
const load=enableConversation(e=>stages.push(e));
while(!cpuProbeResolve)await new Promise(r=>setTimeout(r,1));
assert.equal(engineReady(),false,'Downloading model does not qualify as ready');
cpuProbeResolve();await load;
assert.equal(engineReady(),true);
assert.equal(conversationKind(),'cpu');
assert(stages.some(e=>e.stage==='testing'&&e.kind==='native'));
assert(stages.some(e=>e.stage==='fallback'&&e.kind==='native'));
assert(stages.some(e=>e.stage==='ready'&&e.kind==='cpu'));
assert.match((await converse({mode:'free',history:[],reply:'Hello',day:1})).answer,/Hello/);
waitProbe=false;nativeBehavior='good';
await enableConversation(()=>{},undefined,{fresh:true});assert.equal(conversationKind(),'native');
const result=await converse({mode:'free',history:[],reply:'Hello',day:1});
assert.match(result.answer,/Hello/);assert.equal(conversationKind(),'cpu','Runtime failure must switch engine');
resetConversation();cpuBehavior='bad';
await assert.rejects(enableConversation(()=>{},undefined,{fresh:true,preference:'cpu'}));
assert.equal(engineReady(),false,'Failed inference must not show ready');
cpuBehavior='good';waitProbe=true;cpuProbeResolve=null;
const ctl=new AbortController();const cancelled=enableConversation(()=>{},ctl.signal,{fresh:true,preference:'cpu'});
while(!cpuProbeResolve)await new Promise(r=>setTimeout(r,1));
ctl.abort();await assert.rejects(cancelled);assert.equal(engineReady(),false);
console.log('PASS: no false-ready; verification failure fallback; live generation failure fallback; cancellation; failed-engine status.');
