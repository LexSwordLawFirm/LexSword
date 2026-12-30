import assert from 'node:assert/strict';
import fs from 'node:fs';
import {roleOf,roleForRun,cycleForRun,roleWordCount,turnWindowMs,turnMinimum,minRoleSeconds,minVoicedMs,REQUIRED_RUNS} from '../src/Lexspeak/rolePlayRules.js';
import {playRolePlayLine} from '../src/Lexspeak/rolePlayAudio.js';
import {recordRoleSegment,inspectRoleSegment,replayRoleConversation} from '../src/Lexspeak/rolePlayRecorder.js';
import {stopAudio} from '../src/Lexspeak/audioSession.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const data=read('../src/Lexspeak/dailyRolePlayData.json'),articles=read('../src/Lexspeak/articleNarratives.json'),catalog=read('../src/Lexspeak/contextVocabularyData.json');
const sql=fs.readFileSync(new URL('../sql/04_roleplay_three_cycles.sql',import.meta.url),'utf8');
assert.equal(data.length,180);
assert.deepEqual(Array.from({length:REQUIRED_RUNS},(_,i)=>roleForRun(i+1)),['A','B','A','B','A','B']);
assert.deepEqual(Array.from({length:REQUIRED_RUNS},(_,i)=>cycleForRun(i+1)),[1,1,2,2,3,3]);
assert.match(sql,/ordinal>progress\.completed\+1/);
assert.match(sql,/completed=6/);
assert.match(sql,/heard<>req\.turns\*2/);
assert.match(sql,/p_payload->'reviewed'/);
let count=0;const bands=[];
for(const [i,d] of data.entries()){
 assert.equal(d.day,i+1);assert.equal(d.title,articles[i].title);
 assert.equal(d.lines.length,2*(10+Math.floor(i/45)));
 assert.ok(d.lines.filter((_,j)=>roleOf(j)==='A').length>=10);
 assert.ok(d.lines.filter((_,j)=>roleOf(j)==='B').length>=10);
 assert.ok(d.lines.every(x=>typeof x==='string'&&x.trim().length>3));
 assert.equal(new Set(d.lines).size,d.lines.length);
 if(i>0)for(const g of catalog[i].generation){assert.ok(d.lines.includes(g.question));assert.ok(d.lines.includes(g.starter));}
 assert.ok(d.lines.every(x=>turnWindowMs(x,d.day,.9)>turnMinimum(x)*1000));
 assert.ok(d.lines.every(x=>turnWindowMs(x,d.day,.9)>=minVoicedMs(x)));
 assert.ok(sql.includes(`(${d.day},${d.lines.length/2},${minRoleSeconds(d.lines,'A')},${minRoleSeconds(d.lines,'B')})`));
 bands[Math.floor(i/30)]=(bands[Math.floor(i/30)]||0)+d.lines.reduce((n,x)=>n+roleWordCount(x),0);
 count+=d.lines.length;
}
assert.ok(bands.every((n,i)=>i===0||n>bands[i-1]));
assert.ok(turnWindowMs('Are you ready?',1)<turnWindowMs('Why did you decide to take a short break after the meeting?',1));
assert.ok(turnWindowMs('Why did you decide to take a short break after the meeting?',1)>turnWindowMs('Why did you decide to take a short break after the meeting?',180));
const root=new URL('../public/lexspeak/roleplay/',import.meta.url);
for(let g=1;g<=18;g++){
 const raw=fs.readFileSync(new URL(`voice-${String(g).padStart(2,'0')}.bin`,root));
 const len=raw.readUInt32LE(0),idx=JSON.parse(raw.subarray(4,len+4).toString()),days=data.slice((g-1)*10,g*10);
 assert.equal(Object.keys(idx).length,days.reduce((n,d)=>n+d.lines.length,0));
 let last=0;
 for(const d of days)for(let i=0;i<d.lines.length;i++){
   const [offset,bytes]=idx[d.day+':'+i];assert.equal(offset,last);assert.ok(bytes>1000);
   const mp3=raw.subarray(4+len+offset,4+len+offset+bytes);assert.equal(mp3.length,bytes);
   assert.ok(mp3[0]===0xff||mp3.subarray(0,3).toString()==='ID3');last=offset+bytes;
 }
 assert.equal(last+4+len,raw.length);
}
console.log('PASS: 180 article-matched scripts, '+count+' lines, 18 complete voice packs, 6 sequential reviewed runs and increasing lesson word totals:',bands.join(', '));
let failCustom=false,failDevice=false,deviceCount=0;
globalThis.fetch=async path=>new Response(fs.readFileSync(new URL(String(path).split('/').at(-1).split('?')[0],root)));
globalThis.Audio=class {play(){queueMicrotask(()=>{if(failCustom)this.onerror?.();else {this.onplaying?.();this.onended?.();}});return Promise.resolve();}pause(){}removeAttribute(){}load(){}};
globalThis.window={SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},speechSynthesis:{getVoices:()=>[{name:'Device',lang:'en-US',default:true,localService:true}],cancel(){},speak(u){deviceCount++;queueMicrotask(()=>{if(failDevice)u.onerror?.({error:'synthesis-failed'});else {u.onstart?.();u.onend?.({elapsedTime:1});}});}}};
async function play(i){
 const sources=[];let clip;
 const result=await new Promise(resolve=>playRolePlayLine({day:1,index:i,text:data[0].lines[i],speed:.9,onSource:s=>sources.push(s),onClip:s=>clip=s,done:()=>resolve('done'),failed:()=>resolve('failed'),interrupted:()=>resolve('interrupted')}));
 return {sources,result,clip};
}
let result=await play(0);assert.deepEqual(result.sources,['AI ভয়েস','কাস্টম ভয়েস']);assert.equal(result.result,'done');assert.equal(result.clip.source,'custom');assert.ok(result.clip.blob.size>1000);
const original=result.clip;
failCustom=true;result=await play(1);assert.deepEqual(result.sources,['AI ভয়েস','কাস্টম ভয়েস','ডিভাইস ভয়েস']);assert.equal(result.result,'done');assert.equal(result.clip.device,true);assert.equal(deviceCount,1);
const device=result.clip;
failDevice=true;assert.equal((await play(2)).result,'failed');
let completed=0,interrupted=0;
playRolePlayLine({day:1,index:3,text:data[0].lines[3],done:()=>completed++,failed:()=>completed++,interrupted:()=>interrupted++});
stopAudio();await new Promise(r=>setTimeout(r,30));assert.equal(completed,0);assert.equal(interrupted,1);
failCustom=failDevice=false;
const indices=[];
const combined=await new Promise(resolve=>replayRoleConversation({segments:[{...original,source:'learner'},original,device,{...original,source:'learner'}],onIndex:i=>indices.push(i),done:()=>resolve('done'),failed:()=>resolve('failed')}));
assert.equal(combined,'done');assert.deepEqual(indices,[0,1,2,3]);
let stopped=0,finished=0;
replayRoleConversation({segments:[original,original],done:()=>finished++,interrupted:()=>stopped++});stopAudio();await new Promise(r=>setTimeout(r,260));
assert.equal(stopped,1);assert.equal(finished,0);
globalThis.MediaRecorder=class{static isTypeSupported(){return true;}constructor(){this.mimeType='audio/webm';this.state='inactive';}start(){this.state='recording';}stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob(['recorded'])});this.onstop?.();});}};
const segment=recordRoleSegment({});const blob=await segment.finish();assert.ok(blob.size>0);
globalThis.OfflineAudioContext=class{async decodeAudioData(){return{sampleRate:16000,duration:2,getChannelData:()=>new Float32Array(32000).fill(.1)};}};
const evidence=await inspectRoleSegment(blob);assert.equal(evidence.voicedMs,2000);assert.equal(evidence.durationMs,2000);
console.log('PASS: mocked AI→custom→device, actual clip retention, complete ordered two-speaker replay, cancellation, mic blob and voice evidence.');
