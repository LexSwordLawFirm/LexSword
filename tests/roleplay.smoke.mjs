import assert from 'node:assert/strict';
import fs from 'node:fs';
import {roleOf,roleWordCount,turnWindow,turnMinimum,fullMinimum,fullMaximum,minRoleSeconds} from '../src/Lexspeak/rolePlayRules.js';
import {playRolePlayLine} from '../src/Lexspeak/rolePlayAudio.js';
import {stopAudio} from '../src/Lexspeak/audioSession.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const data=read('../src/Lexspeak/dailyRolePlayData.json'),articles=read('../src/Lexspeak/articleNarratives.json'),catalog=read('../src/Lexspeak/contextVocabularyData.json');
const sql=fs.readFileSync(new URL('../sql/01_roleplay_progress.sql',import.meta.url),'utf8');
assert.equal(data.length,180);
const seen=new Set(),bands=[];
let count=0;
for(const [i,{day,title,lines}] of data.entries()){
 assert.equal(day,i+1);
 assert.equal(title,articles[i].title);
 assert.equal(lines.length,4+2*Math.floor(i/30));
 assert.ok(!seen.has(lines.slice(0,4).join('|')));
 seen.add(lines.slice(0,4).join('|'));
 assert.ok(lines.every(x=>typeof x==='string'&&x.trim().length>3));
 assert.ok(lines.every(x=>turnWindow(x)>turnMinimum(x)));
 assert.equal(roleOf(0),'A');assert.equal(roleOf(1),'B');
 assert.ok(fullMaximum(lines)>fullMinimum(lines));
 for(let j=0;j<(lines.length-4)/2;j++){
   const follow=catalog[i].generation.at(j-(lines.length-4)/2);
   assert.equal(lines[4+j*2],follow.question);assert.equal(lines[5+j*2],follow.starter);
 }
 assert.ok(sql.includes(`(${day},${lines.length/2},${minRoleSeconds(lines,'A')},${minRoleSeconds(lines,'B')},${fullMinimum(lines)},${fullMaximum(lines)})`));
 bands[Math.floor(i/30)]=(bands[Math.floor(i/30)]||0)+lines.reduce((n,x)=>n+roleWordCount(x),0);
 count+=lines.length;
}
assert.ok(bands.every((n,i)=>i===0||n>bands[i-1]));
const root=new URL('../public/lexspeak/roleplay/',import.meta.url);
for(let g=1;g<=18;g++){
 const file=fs.readFileSync(new URL(`voice-${String(g).padStart(2,'0')}.bin`,root));
 const len=file.readUInt32LE(0),index=JSON.parse(file.subarray(4,len+4).toString());
 const days=data.slice((g-1)*10,g*10);
 assert.equal(Object.keys(index).length,days.reduce((n,d)=>n+d.lines.length,0));
 let last=0;
 for(const d of days)for(let j=0;j<d.lines.length;j++){
   const [offset,bytes]=index[d.day+':'+j];
   assert.equal(offset,last);assert.ok(bytes>1000);
   const mp3=file.subarray(4+len+offset,4+len+offset+bytes);
   assert.equal(mp3.length,bytes);
   assert.ok(mp3[0]===0xff||mp3.subarray(0,3).toString()==='ID3');
   last=offset+bytes;
 }
 assert.equal(last+4+len,file.length);
}
console.log('PASS: 180 article-matched scripts; '+count+' alternating lines, 18 complete prerecorded packs, SQL thresholds and increasing band word totals: '+bands.join(', '));

// Browser APIs are mocked; the unavailable AI module intentionally exercises
// the custom and device fallback, as well as cancellation and error handling.
let failCustom=false,failDevice=false,deviceCount=0;
globalThis.fetch=async path=>new Response(fs.readFileSync(new URL(String(path).split('/').at(-1),root)));
globalThis.Audio=class {
 play(){queueMicrotask(()=>{if(failCustom)this.onerror?.();else {this.onplaying?.();this.onended?.();}});return Promise.resolve();}
 pause(){}removeAttribute(){}load(){}
};
globalThis.window={
 SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},
 speechSynthesis:{getVoices:()=>[{name:'Device',lang:'en-US',default:true,localService:true}],cancel(){},speak(u){deviceCount++;queueMicrotask(()=>{if(failDevice)u.onerror?.({error:'synthesis-failed'});else {u.onstart?.();u.onend?.({elapsedTime:1});}});}},
};
async function play(index){
 const sources=[];
 const result=await new Promise(resolve=>playRolePlayLine({day:1,index,text:data[0].lines[index],speed:.9,onSource:x=>sources.push(x),done:()=>resolve('done'),failed:()=>resolve('failed'),interrupted:()=>resolve('interrupted')}));
 return {sources,result};
}
assert.deepEqual(await play(0),{sources:['AI ভয়েস','কাস্টম ভয়েস'],result:'done'});
failCustom=true;
assert.deepEqual(await play(1),{sources:['AI ভয়েস','কাস্টম ভয়েস','ডিভাইস ভয়েস'],result:'done'});
assert.equal(deviceCount,1);
failDevice=true;
assert.equal((await play(2)).result,'failed');
let completed=0,interrupted=0;
playRolePlayLine({day:1,index:3,text:data[0].lines[3],done:()=>completed++,failed:()=>completed++,interrupted:()=>interrupted++});
stopAudio();
await new Promise(resolve=>setTimeout(resolve,30));
assert.equal(completed,0);assert.equal(interrupted,1);
console.log('PASS: mocked browser fallback order AI → custom → device; all-fail and cancellation do not complete turns.');
