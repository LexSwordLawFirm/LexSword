import React,{useEffect,useRef,useState} from 'react';
import {Mic,Square,Check,Volume2,Play,Clock} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {startAudio,stopAudio} from './audioSession';
import {playRolePlayLine,prepareRolePlayAudio} from './rolePlayAudio';
import {roleOf,turnWindow,turnMinimum,fullMinimum,fullMaximum,minRoleSeconds} from './rolePlayRules';
import {inspectStudioClip} from './studioRules';
import StudioRecorder from './StudioRecorder';
import {GrammarField} from './GrammarField';
import {whisperClip} from './voiceAI';
import scripts from './dailyRolePlayData.json';
import './dailyRolePlay.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const formats=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'];
const initial={a:false,b:false,full:false,ready:false};
const verified=s=>s&&typeof s.a==='boolean'&&typeof s.b==='boolean'&&typeof s.full==='boolean'&&typeof s.ready==='boolean'&&s.ready===(s.a&&s.b&&s.full);
export default function DailyRolePlay({day,uid,speed=.9,onStatus}){
 return <RolePlay key={uid+':'+day} {...{day,uid,speed,onStatus}}/>;
}
function RolePlay({day,uid,speed,onStatus}){
 const script=scripts[day-1],lines=script?.lines||[];
 const [progress,setProgress]=useState(initial),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[saveError,setSaveError]=useState('');
 const [selected,setSelected]=useState(null),[index,setIndex]=useState(-1),[phase,setPhase]=useState('idle'),[source,setSource]=useState(''),[remaining,setRemaining]=useState(0),[error,setError]=useState('');
 const [pending,setPending]=useState({}),[fullActive,setFullActive]=useState(false),[fullBlob,setFullBlob]=useState(null),[transcript,setTranscript]=useState(''),[transcribing,setTranscribing]=useState(false),[transcriptError,setTranscriptError]=useState('');
 const alive=useRef(false),run=useRef(null),capture=useRef(null),timer=useRef(),voice=useRef(null),request=useRef(null),status=useRef(onStatus),transcriptJob=useRef(0),progressRef=useRef(initial),pendingRef=useRef({}),syncing=useRef(false),cardRef=useRef(null);
 status.current=onStatus;
 const running=!!selected&&phase!=='idle'&&phase!=='role-done';
 const minimum=fullMinimum(lines),maximum=fullMaximum(lines);
 const hasPending=Object.keys(pending).length>0;
 const practiceDone={a:progress.a||!!pending.a,b:progress.b||!!pending.b,full:progress.full||!!pending.full};
 function state(s){
   if(!alive.current)return;
   // A late get never reopens a completed practice in the same mount.
   const merged={a:progressRef.current.a||s.a,b:progressRef.current.b||s.b,full:progressRef.current.full||s.full};
   merged.ready=merged.a&&merged.b&&merged.full;progressRef.current=merged;
   setProgress(merged);status.current?.({day,ready:merged.ready,done:Number(merged.a)+Number(merged.b)+Number(merged.full),total:3});
 }
 async function rpc(action='get',payload={}){
   if(request.current){
     if(action==='get'||request.current.action!=='get')return null;
     // A learner can practise while initial progress is loading. If they
     // finish before that read returns, prioritise their real save.
     request.current.abort();request.current=null;
   }
   const controller=new AbortController();controller.action=action;request.current=controller;
   const timeout=setTimeout(()=>controller.abort(),12000);
   if(alive.current){setSaveError('');setLoading(action==='get');}
   try{
     const {data,error}=await supabase.rpc('lexspeak_roleplay_v1',{p_day:day,p_action:action,p_payload:payload}).abortSignal(controller.signal);
     if(error)throw error;
     if(!verified(data))throw Error('Invalid role-play response');
     if(controller.signal.aborted||request.current!==controller)return null;
     state(data);return data;
   }catch(e){
     if(alive.current&&request.current===controller)setSaveError(/lexspeak_roleplay_v1|schema cache/i.test(e?.message||'')?'রোল-প্লের SQL আপডেট চালু হয়নি। প্রশাসককে জানিয়ে আবার চেষ্টা করুন।':'অগ্রগতি সার্ভারে সেভ/লোড করা যায়নি। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।');
     return null;
   }finally{
     clearTimeout(timeout);if(request.current===controller){request.current=null;if(alive.current)setLoading(false);}
   }
 }
 function stopCapture(){
   const job=capture.current;capture.current=null;
   if(job)job.cancel?.();
 }
 function stopRun(render=true){
   run.current=null;clearTimeout(timer.current);timer.current=null;
   stopCapture();const cancel=voice.current;voice.current=null;cancel?.();
   if(render&&alive.current){setSelected(null);setIndex(-1);setPhase('idle');setRemaining(0);setSource('');}
 }
 useEffect(()=>{
   alive.current=true;status.current?.({day,ready:false});rpc();
   prepareRolePlayAudio(day).catch(()=>{});
   const pause=()=>{if(document.hidden&&run.current){stopRun();setError('পৃষ্ঠা বদলানোর কারণে অনুশীলন থেমেছে। আবার ভূমিকা বেছে নিন।');}};
   const onCollapse=e=>{const d=e.target;if(d?.tagName==='DETAILS'&&!d.open&&cardRef.current&&d.contains(cardRef.current)&&run.current){stopRun();setError('টগল বন্ধ করায় অনুশীলন থেমেছে। আবার A অথবা B চাপুন।');}};
   document.addEventListener('visibilitychange',pause);document.addEventListener('toggle',onCollapse,true);
   return()=>{alive.current=false;transcriptJob.current++;document.removeEventListener('visibilitychange',pause);document.removeEventListener('toggle',onCollapse,true);request.current?.abort();request.current=null;stopRun(false);};
 },[]);
 function queuePending(key,payload){
   pendingRef.current={...pendingRef.current,[key]:payload};
   setPending(pendingRef.current);
 }
 function clearPending(key,payload){
   if(pendingRef.current[key]!==payload)return;
   const next={...pendingRef.current};delete next[key];pendingRef.current=next;
   if(alive.current)setPending(next);
 }
 // Keep practice independent of the network. Only verified server progress
 // reaches onStatus (the mandatory day-completion gate). Pending evidence is
 // retained on this page, and is saved in A, B, full order on retry.
 async function syncPending(){
   if(syncing.current||!alive.current)return;
   syncing.current=true;setSaving(true);
   try{
     for(const key of ['a','b','full']){
       const payload=pendingRef.current[key];
       if(!payload)continue;
       if(progressRef.current[key]){clearPending(key,payload);continue;}
       const saved=await rpc(key==='full'?'full':'role',payload);
       if(!alive.current||!saved?.[key])break;
       clearPending(key,payload);
     }
   }finally{syncing.current=false;if(alive.current)setSaving(false);}
 }
 async function persistRole(task){
   const payload={role:task.role,turns:task.turns,seconds:task.seconds};
   if(task.turns!==lines.length/2||task.seconds<minRoleSeconds(lines,task.role)){
     setError('পুরো ভূমিকা সম্পন্ন হয়নি। আবার শুরু করুন।');stopRun();return;
   }
   run.current=null;setSelected(null);setIndex(-1);setPhase('role-done');
   queuePending(task.role.toLowerCase(),payload);await syncPending();
 }
 function advance(task,i){
   if(run.current!==task||!alive.current)return;
   clearTimeout(timer.current);
   task.index=i;setIndex(i);setError('');setRemaining(0);setSource('');
   if(i>=lines.length){persistRole(task);return;}
   if(roleOf(i)===task.role){setPhase('your-turn');return;}
   setPhase('partner');
   voice.current=playRolePlayLine({
     day,index:i,text:lines[i],speed,
     onSource:s=>{if(run.current===task&&task.index===i)setSource(s);},
     done:()=>{if(run.current!==task||task.index!==i)return;voice.current=null;timer.current=setTimeout(()=>advance(task,i+1),600);},
     failed:()=>{if(run.current===task&&task.index===i){voice.current=null;setPhase('partner-error');setError('তিনটি ভয়েসই চালানো যায়নি। আবার অডিও চালান।');}},
     interrupted:()=>{if(run.current===task&&task.index===i){voice.current=null;setPhase('partner-error');setError('অডিও থেমেছে। অপর পক্ষের বাক্যটি আবার চালান।');}},
   });
 }
 function begin(role){
   if(saving||fullActive||run.current)return;
   stopRun(false);stopAudio();
   const task={role,index:0,turns:0,seconds:0};run.current=task;setSelected(role);
   advance(task,0);
 }
 async function mic(){
   const task=run.current;
   if(!task||capture.current||roleOf(task.index)!==task.role||phase!=='your-turn')return;
   if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder){
     setError('মাইক্রোফোন রেকর্ডিংয়ের জন্য HTTPS ও সমর্থিত ব্রাউজার প্রয়োজন।');return;
   }
   const i=task.index,line=lines[i],duration=turnWindow(line,speed);
   const job={chunks:[],active:true,finishing:false};capture.current=job;
   const valid=()=>alive.current&&run.current===task&&task.index===i&&capture.current===job&&job.active;
   const cleanup=()=>{clearTimeout(job.deadline);clearInterval(job.tick);job.release?.();job.stream?.getTracks().forEach(t=>t.stop());};
   job.cancel=()=>{
     if(!job.active)return;job.active=false;cleanup();
     if(job.rec){job.rec.ondataavailable=job.rec.onstop=job.rec.onerror=null;try{if(job.rec.state==='recording')job.rec.stop();}catch{}}
     if(capture.current===job){capture.current=null;if(run.current===task&&alive.current){setPhase('your-turn');setRemaining(0);setError('রেকর্ডিং থেমেছে। মাইক্রোফোন আবার চাপুন।');}}
   };
   job.finish=()=>{
     if(!valid()||job.finishing||job.rec?.state!=='recording')return;
     job.finishing=true;clearTimeout(job.deadline);clearInterval(job.tick);setRemaining(0);setPhase('checking');
     try{job.rec.stop();}catch{job.cancel();}
   };
   job.release=startAudio(job.cancel);
   setPhase('permission');setError('');
   try{
     job.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
     if(!valid()){job.stream.getTracks().forEach(t=>t.stop());return;}
     const fmt=formats.find(x=>MediaRecorder.isTypeSupported?.(x));
     const rec=job.rec=fmt?new MediaRecorder(job.stream,{mimeType:fmt}):new MediaRecorder(job.stream);
     rec.ondataavailable=e=>{if(e.data.size)job.chunks.push(e.data);};
     rec.onerror=()=>{job.cancel();if(run.current===task&&alive.current)setError('রেকর্ডিং ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');};
     rec.onstop=async()=>{
       cleanup();if(!valid())return;
       const blob=new Blob(job.chunks,{type:rec.mimeType||'audio/webm'});
       try{
         const evidence=await inspectStudioClip(blob);
         if(!valid())return;
         if(evidence.seconds<turnMinimum(line))throw Error('বাক্যের জন্য রেকর্ডিং খুব ছোট হয়েছে। আবার পুরো বাক্যটি বলুন।');
         job.active=false;capture.current=null;task.turns++;task.seconds+=evidence.seconds;
         setPhase('transition');timer.current=setTimeout(()=>advance(task,i+1),650);
       }catch(e){
         if(valid()){job.active=false;capture.current=null;setPhase('your-turn');setError(e.message||'পর্যাপ্ত কথা রেকর্ড হয়নি। আবার চেষ্টা করুন।');}
       }
     };
     rec.start(250);const start=performance.now();setRemaining(duration);setPhase('recording');
     job.tick=setInterval(()=>{if(valid())setRemaining(Math.max(0,Math.ceil(duration-(performance.now()-start)/1000)));},150);
     job.deadline=setTimeout(job.finish,duration*1000);
     job.stream.getAudioTracks()[0]?.addEventListener('ended',()=>{if(valid()&&!job.finishing)job.cancel();},{once:true});
   }catch(e){if(valid()){job.cancel();setError('মাইক্রোফোনের অনুমতি বা সংযোগ পরীক্ষা করে আবার চাপুন।');}}
 }
 async function saveFull(evidence){
   const completedA=progressRef.current.a||!!pendingRef.current.a;
   const completedB=progressRef.current.b||!!pendingRef.current.b;
   if(!completedA||!completedB||!evidence?.reviewed)return;
   queuePending('full',{seconds:evidence.seconds,reviewed:true});await syncPending();
 }
 async function transcribe(){
   if(!fullBlob||transcribing)return;
   const id=++transcriptJob.current;setTranscribing(true);setTranscriptError('');
   let timeout;
   try{
     const text=await Promise.race([whisperClip(fullBlob),new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('timeout')),120000))]);
     if(alive.current&&id===transcriptJob.current){setTranscript(text);if(!text)setTranscriptError('স্পষ্ট ইংরেজি লেখা পাওয়া যায়নি। চাইলে নিজে লিখতে পারবেন।');}
   }catch{if(alive.current&&id===transcriptJob.current)setTranscriptError('AI ট্রান্সক্রিপশন পাওয়া যায়নি। রেকর্ড শোনা এবং ব্যাকরণ চর্চা চালিয়ে যেতে পারবেন।');}
   finally{clearTimeout(timeout);if(alive.current&&id===transcriptJob.current)setTranscribing(false);}
 }
 if(!script||!lines.length)return <p role="alert">আজকের রোল-প্লে পাওয়া যায়নি।</p>;
 return <section ref={cardRef} className="rp-card" aria-label="আজকের রোল-প্লে">
   <header><p className="rp-kicker">দিন {bn(day)} · রোল-প্লে</p><h3>{script.title}</h3><p>আজকের প্রথম পাঠের বিষয় নিয়ে ইংরেজিতে কথা বলুন। A ও B উভয় ভূমিকা চর্চা করে শেষে সম্পূর্ণ সংলাপ নিজে রেকর্ড করে শুনুন।</p></header>
   <div className="rp-progress" aria-label="রোল-প্লের অগ্রগতি">
     {[['a','ভূমিকা A'],['b','ভূমিকা B'],['full','পুরো সংলাপ']].map(([key,label])=><span key={key} data-done={progress[key]} className={!progress[key]&&pending[key]?'rp-local':undefined}>{practiceDone[key]?<Check size={16}/>:<Clock size={15}/>} {label}{!progress[key]&&pending[key]?' · সেভ বাকি':''}</span>)}
   </div>
   {loading&&<p className="rp-note" role="status">সার্ভারের অগ্রগতি লোড হচ্ছে… চাইলে এখনই A অথবা B দিয়ে অনুশীলন শুরু করুন।</p>}
   {saveError&&<div className="rp-error" role="alert">{saveError} {!hasPending&&<button type="button" className="rp-secondary" disabled={saving||loading} onClick={()=>rpc()}>আবার লোড</button>}</div>}
   <div className="rp-actions">
     {['A','B'].map(role=><button type="button" className="rp-primary" key={role} aria-pressed={selected===role} disabled={running||saving||fullActive} onClick={()=>begin(role)}><Play size={19}/><span>আমি {role} · {practiceDone[role.toLowerCase()]?'আবার চর্চা':'শুরু করুন'}</span>{practiceDone[role.toLowerCase()]&&<Check size={16}/>}</button>)}
     {running&&<button type="button" className="rp-secondary" onClick={()=>stopRun()}><Square size={16}/> থামুন</button>}
   </div>
   {hasPending&&<div className="rp-pending" role="status"><p>{saving?'অগ্রগতি সেভ হচ্ছে…':'চর্চা সম্পন্ন হয়েছে; সার্ভারে সেভ বাকি। অন্য ভূমিকায় চর্চা করতে পারবেন। পৃষ্ঠা ছাড়ার আগে আবার সেভ করুন।'}</p><button type="button" className="rp-secondary" disabled={saving||running||fullActive} onClick={syncPending}>{saving?'সেভ হচ্ছে…':'অগ্রগতি আবার সেভ করুন'}</button></div>}
   {running&&<div className="rp-current" aria-live="polite">
     <div className="rp-current-top"><b>সংলাপ {bn(index+1)}/{bn(lines.length)}</b><span>{roleOf(index)===selected?'আপনার পালা':'অপর পক্ষের পালা'}</span></div>
     <p lang="en" className="rp-line">{lines[index]}</p>
     {phase==='your-turn'&&<><p className="rp-note">মাইক্রোফোন চাপুন। বাক্যের দৈর্ঘ্য অনুযায়ী {bn(turnWindow(lines[index],speed))} সেকেন্ড সময় পাবেন; তারপর অপর পক্ষ নিজে থেকে বলবে।</p><button type="button" className="rp-primary" onClick={mic}><Mic size={21}/> মাইক্রোফোন · বলুন</button></>}
     {phase==='permission'&&<p role="status">মাইক্রোফোনের অনুমতি নেওয়া হচ্ছে…</p>}
     {phase==='recording'&&<><p className="rp-recording"><Mic size={20}/> রেকর্ড হচ্ছে · {bn(remaining)} সেকেন্ড বাকি</p><progress max={turnWindow(lines[index],speed)} value={remaining}/><button type="button" className="rp-secondary" onClick={()=>capture.current?.finish()}><Square size={16}/> বলা শেষ</button></>}
     {phase==='checking'&&<p role="status">রেকর্ডের শব্দ ও সময় যাচাই হচ্ছে…</p>}
     {phase==='transition'&&<p role="status">পরের পালা শুরু হচ্ছে…</p>}
     {phase==='partner'&&<p className="rp-listening"><Volume2 size={20}/> অপর পক্ষের অডিও · {source}</p>}
     {phase==='partner-error'&&<button type="button" className="rp-primary" onClick={()=>{const task=run.current;if(task)advance(task,task.index);}}><Volume2 size={18}/> অডিও আবার চালান</button>}
     {error&&<p className="rp-error" role="alert">{error}</p>}
   </div>}
   {!running&&error&&<p className="rp-error" role="alert">{error}</p>}
   <div className="rp-script" aria-label="সম্পূর্ণ সংলাপ">
     <h4>সম্পূর্ণ সংলাপ</h4>
     <ol>{lines.map((line,i)=><li key={i} className={running&&index===i?'rp-active':''} aria-current={running&&index===i?'step':undefined}><b>{roleOf(i)}</b><span lang="en">{line}</span></li>)}</ol>
   </div>
   {practiceDone.a&&practiceDone.b&&!running&&<section className="rp-full">
     <h4>নিজে A ও B দুটো ভূমিকাতেই পুরো সংলাপ বলুন</h4><p>স্বাভাবিক কথার গতিতে শুরু থেকে শেষ পর্যন্ত রেকর্ড করুন। অন্তত {bn(minimum)} সেকেন্ডের রেকর্ড পুরোটা শুনে সেভ করুন।</p>
     <StudioRecorder key={day+':full'} minimum={minimum} maximum={maximum} busy={saving} onActivity={active=>{setFullActive(active);if(active){transcriptJob.current++;setFullBlob(null);setTranscript('');setTranscribing(false);setTranscriptError('');}}}
       onReviewedClip={blob=>{transcriptJob.current++;setFullBlob(blob);setTranscript('');setTranscribing(false);setTranscriptError('');}}
       onPass={saveFull}/>
     {fullBlob&&<details className="rp-grammar"><summary>AI ট্রান্সক্রিপশন ও গ্রামার চর্চা (ঐচ্ছিক)</summary>
       <button type="button" className="rp-secondary" disabled={transcribing||fullActive} onClick={transcribe}>{transcribing?'AI লেখা প্রস্তুত করছে…':'রেকর্ড থেকে ইংরেজি লেখা তৈরি করুন'}</button>
       {transcriptError&&<p className="rp-error" role="status">{transcriptError}</p>}
       <GrammarField as="textarea" rows={5} value={transcript} onChange={e=>setTranscript(e.target.value)} placeholder="নিজের বলা সংলাপ লিখুন বা AI এর লেখা মিলিয়ে সংশোধন করুন।" aria-label="নিজের সংলাপের লেখা"/>
     </details>}
   </section>}
   {!practiceDone.a||!practiceDone.b?<p className="rp-note">দুই ভূমিকাই চর্চা শেষ হলে সম্পূর্ণ সংলাপের রেকর্ডিং খুলবে।</p>:null}
   {practiceDone.a&&practiceDone.b&&practiceDone.full&&!progress.ready&&<p className="rp-pending">এই পৃষ্ঠায় সব চর্চা শেষ হয়েছে। দিনের বাধ্যতামূলক অগ্রগতির জন্য সার্ভারে সেভ করুন।</p>}
   {progress.ready&&<p className="rp-success" role="status"><Check size={18}/> দুই ভূমিকা ও সম্পূর্ণ রেকর্ড শোনা সার্ভারে সেভ হয়েছে।</p>}
   <small className="rp-note">এটি নির্ধারিত সংলাপের অনুশীলন। রেকর্ডে শব্দ ও সময় যাচাই হয়; শব্দে-শব্দে উচ্চারণের নির্ভুলতা নিশ্চিত করে না।</small>
 </section>;
}
