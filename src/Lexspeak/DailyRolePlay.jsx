import React,{useEffect,useRef,useState} from 'react';
import {Mic,Square,Check,Volume2,Play,Headphones,RotateCcw,ArrowRight} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {startAudio,stopAudio} from './audioSession';
import {playRolePlayLine,prepareRolePlayAudio} from './rolePlayAudio';
import {suspendRolePlayAIVoice,whisperClip} from './voiceAI';
import {createRoleVoiceSession} from './browserVoice';
import {preloadRoleVoice} from './roleVoicePreload';
import {roleOf,roleForRun,cycleForRun,turnWindowMs,minVoicedMs,createRoleTurnDetector,ROLE_SAMPLE_MS,REQUIRED_RUNS,REQUIRED_CYCLES} from './rolePlayRules';
import {inspectRoleSegment,openRoleMic,primeRolePlayback,createRoleVoiceMonitor,recordRoleSegment,replayRoleConversation} from './rolePlayRecorder';
import {GrammarField} from './GrammarField';
import scripts from './dailyRolePlayData.json';
import './dailyRolePlay.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const validProgress=s=>s&&Number.isInteger(s.completed)&&s.completed>=0&&s.completed<=REQUIRED_RUNS&&s.ready===(s.completed===REQUIRED_RUNS);
const roleLabel=r=>r==='A'?'Alex':'Sam';

// Original, code-rendered character portraits; no third-party assets or network.
function Portrait({role}){
 return <div className={'rp-portrait rp-portrait-'+role.toLowerCase()} aria-hidden="true">
  <div className="rp-portrait-halo"/><div className="rp-shoulders"/><div className="rp-shirt"/><div className="rp-neck"/>
  <div className="rp-ear rp-ear-left"/><div className="rp-ear rp-ear-right"/>
  <div className="rp-face"><div className="rp-brow rp-brow-left"/><div className="rp-brow rp-brow-right"/><div className="rp-eye rp-eye-left"/><div className="rp-eye rp-eye-right"/><div className="rp-nose"/><div className="rp-smile"/></div>
  <div className="rp-hair"/><div className="rp-hair-fringe"/>
 </div>;
}

// Isolate the dialogue from the recording countdown renders. Scroll the list
// only, never the outer page, and never fight a manual gesture.
const Dialogue=React.memo(function Dialogue({lines,learner,current,active}){
 const listRef=useRef(null),follow=useRef(true),expectedScroll=useRef(null);
 function pause(){if(active){follow.current=false;expectedScroll.current=null;}}
 function scrollCurrent(){
   const list=listRef.current,el=list?.children[current];
   if(!el||current<0)return;
   const box=list.getBoundingClientRect(),row=el.getBoundingClientRect();
   const top=row.top-box.top+list.scrollTop-list.clientTop;
   let target=list.scrollTop;
   if(top<target+12||top+el.offsetHeight>target+list.clientHeight-12)target=top-20;
   target=Math.max(0,Math.min(target,list.scrollHeight-list.clientHeight));
   if(Math.abs(target-list.scrollTop)>1){
     expectedScroll.current=target;
     list.scrollTop=target;
     expectedScroll.current=list.scrollTop;
   }
 }
 React.useLayoutEffect(()=>{follow.current=true;expectedScroll.current=null;},[active]);
 React.useLayoutEffect(()=>{if(active&&follow.current)scrollCurrent();},[active,current]);
 function onScroll(){
   const list=listRef.current;if(!active||!list)return;
   if(expectedScroll.current!==null&&Math.abs(list.scrollTop-expectedScroll.current)<=2){expectedScroll.current=null;return;}
   pause();
 }
 return <>
   {active&&<button type="button" className="rp-return-current" onClick={()=>{follow.current=true;expectedScroll.current=null;scrollCurrent();}}>চলমান বাক্যে ফিরুন ↓</button>}
   <ol ref={listRef} tabIndex={0} className="rp-dialogue" aria-label="প্রবন্ধভিত্তিক সংলাপ"
     onPointerDown={pause} onTouchStart={pause} onWheel={pause} onScroll={onScroll}
     onKeyDown={e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))pause();}}>
     {lines.map((line,i)=>{
       const mine=roleOf(i)===learner,isCurrent=active&&current===i;
       return <li key={i} className={isCurrent?'rp-line-active':''} data-own={mine} aria-current={isCurrent?'step':undefined}><b>{mine?'ME':roleLabel(roleOf(i))}:</b><span lang="en">{line}</span>{isCurrent&&<span className="rp-line-indicator">{mine?<Mic size={16}/>:<Volume2 size={16}/>}</span>}</li>;
     })}
   </ol>
 </>;
});

export default function DailyRolePlay(props){
 return <RolePlay key={props.uid+':'+props.day} {...props}/>;
}
function RolePlay({day,uid,speed=.9,onStatus}){
 const script=scripts[day-1],lines=script?.lines||[];
 const [progress,setProgress]=useState(0),[local,setLocal]=useState(0),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[saveError,setSaveError]=useState('');
 const [phase,setPhase]=useState('idle'),[index,setIndex]=useState(-1),[remaining,setRemaining]=useState(0),[source,setSource]=useState(''),[error,setError]=useState('');
 const [recording,setRecording]=useState(null),[listened,setListened]=useState(false),[saved,setSaved]=useState([]),[reviewIndex,setReviewIndex]=useState(-1),[reviewing,setReviewing]=useState(false),[reviewRole,setReviewRole]=useState(null);
 const [extra,setExtra]=useState(false),[extraCount,setExtraCount]=useState(0);
 const [voicePrep,setVoicePrep]=useState(null),[voiceNotice,setVoiceNotice]=useState('');
 const [transcript,setTranscript]=useState(''),[transcribing,setTranscribing]=useState(false),[transcriptError,setTranscriptError]=useState('');
 const root=useRef(null),alive=useRef(false),taskRef=useRef(null),recRef=useRef(null),recordingRef=useRef(null),replay=useRef(null),rpcRef=useRef(null),timer=useRef(null),tick=useRef(null),vadTimer=useRef(null),finishRef=useRef(null),pending=useRef([]),confirmed=useRef(0),syncLock=useRef(false),pass=useRef(onStatus),transcriptionJob=useRef(0);
 pass.current=onStatus;
 const completed=Math.max(progress,local),ordinal=extra?extraCount+1:Math.min(REQUIRED_RUNS,completed+1);
 const expected=roleForRun(ordinal),running=['preparing','permission','learner','partner','checking','retry','partner-error','transition'].includes(phase);
 const learner=(reviewing&&reviewRole)||recording?.role||taskRef.current?.role||expected;
 const active=running&&index>=0?roleOf(index):reviewing&&reviewIndex>=0?roleOf(reviewIndex):null;
 const done=progress===REQUIRED_RUNS,locallyDone=completed===REQUIRED_RUNS;
 const displayedCompleted=extra?extraCount:completed;
 function publish(n){
   if(!alive.current||!Number.isInteger(n))return;
   confirmed.current=Math.max(confirmed.current,n);
   setProgress(confirmed.current);setLocal(prev=>Math.max(prev,confirmed.current));
   pass.current?.({day,ready:confirmed.current===REQUIRED_RUNS,done:confirmed.current,total:REQUIRED_RUNS});
 }
 async function rpc(action='get',payload={}){
   if(rpcRef.current){
     if(action==='get'||rpcRef.current.action!=='get')return null;
     rpcRef.current.controller.abort();rpcRef.current=null;
   }
   const controller=new AbortController(),op={controller,action};rpcRef.current=op;
   const timeout=setTimeout(()=>controller.abort(),10000);
   if(alive.current){setSaveError('');setLoading(action==='get');}
   try{
     const {data,error}=await supabase.rpc('lexspeak_roleplay_cycles_v1',{p_day:day,p_action:action,p_payload:payload}).abortSignal(controller.signal);
     if(error)throw error;
     if(!validProgress(data))throw Error('Invalid role-play response');
     if(!alive.current||rpcRef.current!==op||controller.signal.aborted)return null;
     publish(data.completed);return data;
   }catch(e){
     if(alive.current&&rpcRef.current===op)setSaveError(/lexspeak_roleplay_cycles_v1|schema cache/i.test(e?.message||'')?'নতুন রোল-প্লে SQL আপডেট চালু হয়নি। প্রশাসককে জানিয়ে আবার চেষ্টা করুন।':'সার্ভারে অগ্রগতি সেভ/লোড করা যায়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
     return null;
   }finally{
     clearTimeout(timeout);if(rpcRef.current===op){rpcRef.current=null;if(alive.current)setLoading(false);}
   }
 }
 async function sync(){
   if(syncLock.current||!alive.current)return;
   syncLock.current=true;setSaving(true);
   try{
     while(pending.current.length&&alive.current){
       const item=pending.current[0];
       if(confirmed.current>=item.ordinal){pending.current.shift();continue;}
       const result=await rpc('complete',item);
       if(!result||result.completed<item.ordinal)break;
       pending.current.shift();
     }
   }finally{syncLock.current=false;if(alive.current)setSaving(false);}
 }
 function clearTimers(){clearTimeout(timer.current);clearInterval(tick.current);clearInterval(vadTimer.current);timer.current=tick.current=vadTimer.current=null;finishRef.current=null;}
 function discardTask(render=true,message=''){
   const task=taskRef.current;taskRef.current=null;clearTimers();
   task?.preloadAbort?.abort();task?.release?.();task?.cancelVoice?.();if(task?.audio){try{task.audio.pause();task.audio.removeAttribute('src');task.audio.load();}catch{}}recRef.current?.cancel();recRef.current=null;
   task?.monitor?.close();task?.stream?.getTracks().forEach(t=>t.stop());
   if(render&&alive.current){setPhase('idle');setIndex(-1);setRemaining(0);setSource('');setVoicePrep(null);setError(message);}
 }
 function stopReview(){
   const cancel=replay.current;replay.current=null;cancel?.();
   if(alive.current){setReviewing(false);setReviewIndex(-1);}
 }
 useEffect(()=>{
   alive.current=true;pass.current?.({day,ready:false,done:0,total:REQUIRED_RUNS});rpc();
   prepareRolePlayAudio(day).catch(()=>{});
   const pause=()=>{if(document.hidden){if(taskRef.current)discardTask(true,'পৃষ্ঠা বদলানোর কারণে অনুশীলন থেমেছে। আবার শুরু করুন।');stopReview();}};
   const collapse=e=>{const d=e.target;if(d?.tagName==='DETAILS'&&!d.open&&root.current&&d.contains(root.current)){if(taskRef.current)discardTask(true,'টগল বন্ধ করায় অনুশীলন থেমেছে। আবার শুরু করুন।');stopReview();}};
   document.addEventListener('visibilitychange',pause);document.addEventListener('toggle',collapse,true);
   return()=>{alive.current=false;transcriptionJob.current++;rpcRef.current?.controller.abort();rpcRef.current=null;discardTask(false);stopReview();document.removeEventListener('visibilitychange',pause);document.removeEventListener('toggle',collapse,true);};
 },[]);
 const taskValid=(t,i)=>alive.current&&taskRef.current===t&&t.index===i;
 async function prepareVoice(t,manual){
   const controller=t.preloadAbort=new AbortController();
   const out=await preloadRoleVoice({day,lines,role:t.role,speed,signal:controller.signal,manual,budgetMs:manual?60000:10000,
     onProgress:info=>{if(alive.current&&taskRef.current===t)setVoicePrep(info);}});
   if(alive.current&&taskRef.current===t){
     setVoicePrep(null);
     setVoiceNotice(out.clips.size===out.total?'AI ভয়েস সম্পূর্ণ প্রস্তুত':out.clips.size
       ?'AI ভয়েস '+bn(out.clips.size)+'/'+bn(out.total)+' প্রস্তুত; বাকি বাক্যে ব্রাউজার/ডিভাইস ভয়েস।'
       :'AI ভয়েস প্রস্তুত হয়নি; উন্নত ব্রাউজার/ডিভাইস ভয়েস ব্যবহার হবে।');
   }
   return out;
 }
 async function prepareOnly(){
   if(taskRef.current||recordingRef.current||saving||transcribing||reviewing)return;
   stopAudio();stopReview();setError('');setVoiceNotice('');setVoicePrep(null);setPhase('preparing');setIndex(-1);
   const t={role:expected,manual:true,index:-1};taskRef.current=t;
   t.release=startAudio(()=>discardTask(true,'ভয়েস প্রস্তুতি বন্ধ হয়েছে।'));
   try{await prepareVoice(t,true);}finally{
     if(alive.current&&taskRef.current===t){discardTask(false);setPhase('idle');}
   }
 }

 async function begin(){
   if(taskRef.current||recordingRef.current||saving||transcribing||(!extra&&locallyDone)||extraCount===REQUIRED_RUNS&&extra)return;
   stopAudio();stopReview();setError('');setIndex(-1);setVoiceNotice('');setVoicePrep(null);setPhase('preparing');
   const t={role:expected,ordinal,extra,index:-1,segments:[],spoken:0,turns:0,partner:0,release:null,cancelVoice:null,stream:null,audio:null,monitor:null,voiceSession:createRoleVoiceSession()};
   taskRef.current=t;t.release=startAudio(()=>discardTask(true,'অনুশীলন বন্ধ হয়েছে। আবার শুরু করুন।'));
   try{
     t.audio=primeRolePlayback();t.monitor=createRoleVoiceMonitor();
     const result=await prepareVoice(t,false);
     if(taskRef.current!==t||!alive.current)return;
     t.prepared=result.clips;setPhase('permission');
     t.stream=await openRoleMic();
     if(taskRef.current!==t||!alive.current){t.stream.getTracks().forEach(x=>x.stop());return;}
     t.monitor?.attach(t.stream);
     t.stream.getAudioTracks()[0]?.addEventListener('ended',()=>{if(taskRef.current===t)discardTask(true,'মাইক্রোফোন বন্ধ হয়েছে। আবার শুরু করুন।');},{once:true});
     advance(t,0);
   }catch(e){if(taskRef.current===t)discardTask(true,e?.message||'মাইক্রোফোনের অনুমতি পরীক্ষা করুন।');}
 }
 function advance(t,i){
   if(taskRef.current!==t||!alive.current)return;
   clearTimers();t.index=i;setIndex(i);setSource('');setRemaining(0);setError('');
   if(i>=lines.length){
     if(t.turns!==lines.length/2||t.partner!==lines.length/2||t.segments.length!==lines.length){
       discardTask(true,'সংলাপ সম্পূর্ণ হয়নি। আবার শুরু করুন।');return;
     }
     const clip={ordinal:t.ordinal,role:t.role,extra:t.extra,segments:t.segments,seconds:Math.round(t.spoken/1000),turns:t.turns,duration:t.segments.reduce((n,s)=>n+(s.durationMs||0),0)};
     recordingRef.current=clip;setRecording(clip);setListened(false);setIndex(-1);discardTask(false);setPhase('review');return;
   }
   if(roleOf(i)===t.role){recordTurn(t,i);return;}
   setPhase('partner');
   let part,startedAt=performance.now();
   t.cancelVoice=playRolePlayLine({day,index:i,text:lines[i],speed,managedSession:true,fast:true,audioElement:t.audio,voiceSession:t.voiceSession,preparedBlob:t.prepared?.get(i),
     onSource:s=>{if(taskValid(t,i))setSource(s);},
     onClip:s=>{part=s;},
     done:()=>{
       if(!taskValid(t,i))return;t.cancelVoice=null;
       if(!part){setPhase('partner-error');setError('অপর পক্ষের অডিও পাওয়া যায়নি। আবার চালান।');return;}
       t.segments.push({...part,text:lines[i],durationMs:Math.round(performance.now()-startedAt)});t.partner++;
       setPhase('transition');timer.current=setTimeout(()=>advance(t,i+1),70);
     },
     failed:()=>{if(taskValid(t,i)){t.cancelVoice=null;setPhase('partner-error');setError('ব্রাউজার ও বিকল্প ভয়েস চালানো যায়নি। আবার চালান।');}},
     interrupted:()=>{if(taskValid(t,i)){t.cancelVoice=null;setPhase('partner-error');setError('সঙ্গীর অডিও থেমেছে। আবার চালান।');}}
   });
 }
 function recordTurn(t,i){
   if(!taskValid(t,i))return;
   clearTimers();setError('');const duration=turnWindowMs(lines[i],day,speed);
   let rec;
   try{rec=recordRoleSegment(t.stream);}catch(e){setPhase('retry');setError('মাইক্রোফোন রেকর্ডিং শুরু হয়নি। আবার চেষ্টা করুন।');return;}
   recRef.current=rec;const from=performance.now(),detector=createRoleTurnDetector(lines[i]);let finished=false;
   async function finishTurn(){
     if(finished||!taskValid(t,i))return;finished=true;
     const elapsed=performance.now()-from,live=detector.evidence();
     clearTimers();setRemaining(0);setPhase('checking');
     try{
       const blob=await rec.finish();if(!taskValid(t,i))return;
       recRef.current=null;
       // Most turns are validated from the live mic samples. Decode only if
       // the analyser is unavailable or evidence is insufficient (quiet mic).
       const ev=live.voicedMs>=minVoicedMs(lines[i])
         ?{durationMs:Math.round(elapsed),voicedMs:live.voicedMs}
         :await inspectRoleSegment(blob);
       if(!taskValid(t,i))return;
       if(ev.voicedMs<minVoicedMs(lines[i]))throw Error('বাক্যটিতে যথেষ্ট কণ্ঠস্বর ধরা পড়েনি। আবার বলুন।');
       t.segments.push({blob,rate:1,source:'learner',text:lines[i],durationMs:ev.durationMs});t.turns++;t.spoken+=ev.durationMs;
       setPhase('transition');timer.current=setTimeout(()=>advance(t,i+1),70);
     }catch(e){if(taskValid(t,i)){rec.cancel();recRef.current=null;setPhase('retry');setError(e.message||'কণ্ঠস্বর যাচাই করা যায়নি। আবার বলুন।');}}
   }
   finishRef.current=finishTurn;setRemaining(duration);setPhase('learner');
   tick.current=setInterval(()=>{if(taskValid(t,i))setRemaining(Math.max(0,duration-(performance.now()-from)));},250);
   if(t.monitor)vadTimer.current=setInterval(()=>{
     if(!taskValid(t,i)||finished)return;
     const now=performance.now();
     if(detector.sample(t.monitor.read(),now))finishTurn();
   },ROLE_SAMPLE_MS);
   timer.current=setTimeout(finishTurn,duration);
 }
 function listen(clip,required=false){
   if(!clip||taskRef.current)return;
   stopReview();suspendRolePlayAIVoice();if(required)setListened(false);
   setError('');setReviewRole(clip.role);setReviewing(true);setReviewIndex(0);
   replay.current=replayRoleConversation({segments:clip.segments,onIndex:setReviewIndex,
     done:()=>{replay.current=null;if(alive.current){setReviewing(false);setReviewIndex(-1);if(required&&recordingRef.current===clip)setListened(true);}},
     failed:()=>{replay.current=null;if(alive.current){setReviewing(false);setReviewIndex(-1);setError('রেকর্ড প্লে হয়নি। আবার শুরু থেকে শুনুন।');}},
     interrupted:()=>{replay.current=null;if(alive.current){setReviewing(false);setReviewIndex(-1);}}
   });
 }
 async function accept(){
   const clip=recordingRef.current;
   if(!clip||!listened||reviewing||saving)return;
   setSaved(old=>[...old,clip]);recordingRef.current=null;setRecording(null);setListened(false);setPhase('idle');setIndex(-1);
   if(clip.extra){setExtraCount(clip.ordinal);return;}
   // Recording/playback completion is local evidence. Only the RPC confirms
   // the mandatory course gate. In case of a network failure, retry in order.
   if(clip.ordinal>confirmed.current&&!pending.current.some(p=>p.ordinal===clip.ordinal)){
     pending.current.push({ordinal:clip.ordinal,role:clip.role,turns:clip.turns,partner_turns:lines.length/2,heard:lines.length,seconds:clip.seconds,reviewed:true});
   }
   setLocal(prev=>Math.max(prev,clip.ordinal));await sync();
 }
 function retryRole(){
   stopReview();recordingRef.current=null;setRecording(null);setListened(false);setPhase('idle');setIndex(-1);setError('');
 }
 // Grammar is optional and uses the learner's recorded voice, not partner
 // audio. Transcribe the existing turns—never ask for a second recording.
 async function transcribe(){
   const clip=recordingRef.current||saved.at(-1);
   if(!clip||transcribing)return;
   const id=++transcriptionJob.current;setTranscribing(true);setTranscriptError('');
   try{
     const phrases=[];
     for(const segment of clip.segments.filter(s=>s.source==='learner')){
       const phrase=await whisperClip(segment.blob);
       if(!alive.current||id!==transcriptionJob.current)return;
       if(phrase)phrases.push(phrase);
     }
     if(alive.current&&id===transcriptionJob.current){setTranscript(phrases.join(' '));if(!phrases.length)setTranscriptError('স্পষ্ট ইংরেজি লেখা পাওয়া যায়নি। চাইলে নিজে লিখুন।');}
   }catch{if(alive.current&&id===transcriptionJob.current)setTranscriptError('AI লেখা তৈরি হয়নি। নিজে লিখে গ্রামার চর্চা করতে পারেন।');}
   finally{if(alive.current&&id===transcriptionJob.current)setTranscribing(false);}
 }
 if(!script||lines.length<20)return <p role="alert">আজকের রোল-প্লে পাওয়া যায়নি।</p>;
 const finished=extra?extraCount===REQUIRED_RUNS:locallyDone;
 return <section ref={root} className="rp-card rp-conversation" aria-label="আজকের রোল-প্লে">
   <header className="rp-heading"><div><p className="rp-kicker">দিন {bn(day)} · কথোপকথন</p><h3>{script.title}</h3></div><span className="rp-count">{bn(lines.length/2)} + {bn(lines.length/2)} বাক্য</span></header>
   <div className="rp-cycles" aria-label="তিনটি চক্রের অগ্রগতি">{Array.from({length:REQUIRED_CYCLES},(_,i)=><div key={i} className="rp-cycle">
     <b>চক্র {bn(i+1)}</b>{['A','B'].map((r,j)=>{const pos=i*2+j+1;return <span key={r} data-done={pos<=displayedCompleted} data-next={pos===displayedCompleted+1}>{pos<=displayedCompleted?<Check size={14}/>:null}{r}</span>;})}
   </div>)}</div>
   <p className="rp-guide">একবার মাইক্রোফোন চাপুন। নিজের বাক্য শেষ করে একটু থামলেই সঙ্গী নিজে কথা বলবে। প্রয়োজনে বলা শেষ চাপুন। পুরো কথোপকথন শুনে পরের ভূমিকা নিন। হেডফোন ব্যবহার করলে ভালো শোনা যায়।</p>
   <div className="rp-people" aria-label="ভূমিকা নির্বাচন">{['A','B'].map(role=><button type="button" key={role} className="rp-person" aria-pressed={learner===role} data-talking={active===role} disabled={running||!!recording||reviewing||saving||finished||role!==expected}
      onClick={()=>{setError('');if(role===expected&&!running&&!recording)root.current?.querySelector('button.rp-mic')?.focus();}}>
      <Portrait role={role}/><span className="rp-person-name">{roleLabel(role)} <small>· {role}</small></span>
      <span className="rp-person-label">{active===role?(role===learner?'আপনার পালা':'কথা বলছে'):role===learner?(finished?'সম্পন্ন':'আপনি'):'কথার সঙ্গী'}</span>
      {learner===role&&!finished&&<span className="rp-person-check"><Check size={18}/></span>}
   </button>)}</div>
   <div className="rp-readout">
     {running? <><span>{phase==='preparing'?'AI ভয়েস প্রস্তুত হচ্ছে…':phase==='permission'?'মাইক্রোফোন প্রস্তুত হচ্ছে…':phase==='learner'?'এখন আপনার পালা':phase==='checking'?'কণ্ঠস্বর যাচাই হচ্ছে…':phase==='retry'?'বাক্যটি আবার বলুন':phase==='partner-error'?'সঙ্গীর অডিও থেমেছে':phase==='partner'?'সঙ্গীর পালা':'পরের পালা…'}</span>{index>=0&&index<lines.length&&<b>{bn(index+1)}/{bn(lines.length)}</b>}{phase==='learner'&&<strong className="rp-timer" aria-live="off">{bn((remaining/1000).toFixed(1))} সেকেন্ড</strong>}</>:reviewing?<><span>রেকর্ড শোনা চলছে</span><b>{bn(reviewIndex+1)}/{bn(lines.length)}</b></>:recording?<><span>ভূমিকা {recording.role} · রেকর্ড প্রস্তুত</span><b>{listened?'শোনা সম্পন্ন':'সম্পূর্ণ শুনুন'}</b></>:<><span>{finished?'তিনটি চক্র সম্পন্ন':('চক্র '+bn(cycleForRun(ordinal))+' · আপনার ভূমিকা '+expected)}</span><b>{finished?'✓':bn(displayedCompleted)+'/'+bn(REQUIRED_RUNS)}</b></>}
   </div>
   {phase==='learner'&&<progress className="rp-turn-progress" max={turnWindowMs(lines[index],day,speed)} value={remaining} aria-label="বলার বাকি সময়"/>}{reviewing&&<progress className="rp-turn-progress rp-review-progress" max={lines.length} value={Math.max(0,reviewIndex)} aria-label="রেকর্ড শোনার অগ্রগতি"/>}
   <Dialogue lines={lines} learner={learner} current={reviewing?reviewIndex:index} active={running||reviewing}/>
   {phase==='preparing'&&<small className="rp-note">{voicePrep?.stage==='model'?'AI মডেল লোড হচ্ছে…':voicePrep?bn(voicePrep.ready)+'/'+bn(voicePrep.total)+' অডিও প্রস্তুত':'অডিও ক্যাশ যাচাই হচ্ছে…'} · {taskRef.current?.manual?'সর্বোচ্চ ৬০ সেকেন্ড':'সর্বোচ্চ ১০ সেকেন্ড'}</small>}
   {voiceNotice&&phase!=='preparing'&&!reviewing&&<small className="rp-note">{voiceNotice}</small>}
   {source&&running&&phase==='partner'&&<small className="rp-note">{source}</small>}
   {error&&<p className="rp-error" role="alert">{error}</p>}
   <div className="rp-controlbar">
     {running?<><span className="rp-controllabel">{phase==='learner'?'রেকর্ড হচ্ছে':phase==='partner'?'সঙ্গীর কথা চলছে':'অনুশীলন চলছে'}</span>
        <button type="button" className="rp-mic rp-stop" onClick={()=>discardTask(true,'অনুশীলন থামানো হয়েছে। আবার শুরু করুন।')} aria-label="রেকর্ড বন্ধ করুন"><Square size={24} fill="currentColor"/></button>
        <span className="rp-control-status">{phase==='preparing'&&!taskRef.current?.manual?<button type="button" className="rp-secondary" onClick={()=>taskRef.current?.preloadAbort?.abort()}>এখন শুরু</button>:phase==='retry'?<button type="button" className="rp-secondary" onClick={()=>{const t=taskRef.current;if(t)recordTurn(t,t.index);}}>আবার বলুন</button>:phase==='partner-error'?<button className="rp-secondary" type="button" onClick={()=>{const t=taskRef.current;if(t){t.voiceSession=createRoleVoiceSession();advance(t,t.index);}}}>আবার চালান</button>:phase==='learner'?<button type="button" className="rp-secondary" onClick={()=>finishRef.current?.()}>বলা শেষ</button>:<span>{bn(Math.min(index+1,lines.length))}/{bn(lines.length)}</span>}</span></>
     :recording?<><span className="rp-controllabel">{listened?'শোনা সম্পন্ন':'কথোপকথন শুনুন'}</span>
       <button type="button" className={'rp-mic '+(reviewing?'rp-stop':'')} aria-label={reviewing?'শোনা বন্ধ করুন':'রেকর্ড শুনুন'} onClick={()=>reviewing?stopReview():listen(recording,true)}>{reviewing?<Square size={24} fill="currentColor"/>:<Play size={26} fill="currentColor"/>}</button>
       <span className="rp-control-status">{reviewing?bn(reviewIndex+1)+'/'+bn(lines.length):<Headphones size={22}/>}</span></>
     :reviewing?<><span className="rp-controllabel">সংরক্ষিত রেকর্ড শুনছেন</span><button type="button" className="rp-mic rp-stop" aria-label="শোনা বন্ধ করুন" onClick={stopReview}><Square size={24} fill="currentColor"/></button><span className="rp-control-status">{bn(reviewIndex+1)}/{bn(lines.length)}</span></>:finished?<><span className="rp-controllabel">অনুশীলন সম্পন্ন</span><span className="rp-mic rp-finished"><Check size={27}/></span><span className="rp-control-status">৩/৩</span></>
     :<><span className="rp-controllabel">রেকর্ড শুরু করুন</span><button type="button" className="rp-mic" disabled={saving||reviewing||transcribing} onClick={begin} aria-label={'ভূমিকা '+expected+' রেকর্ড শুরু করুন'}><Mic size={29}/></button><span className="rp-control-status">{expected}</span></>}
   </div>
   {!running&&!recording&&!reviewing&&!finished&&<button type="button" className="rp-secondary" disabled={saving||transcribing} onClick={prepareOnly}>AI ভয়েস আগে প্রস্তুত করুন</button>}
   {recording&&<div className="rp-review-actions">{recording.segments.some(s=>s.device)&&<p className="rp-note">ব্রাউজার ভয়েস সরাসরি রেকর্ড করা যায় না; পুনরায় শোনার সময় একই কণ্ঠ (উপলব্ধ থাকলে) ব্যবহার হবে। আপনার নিজের রেকর্ড অপরিবর্তিত থাকবে।</p>}
     <button type="button" className="rp-secondary" disabled={reviewing||saving} onClick={retryRole}><RotateCcw size={16}/> আবার এই ভূমিকা</button>
     <button type="button" className="rp-primary" disabled={!listened||reviewing||saving} onClick={accept}>শোনা শেষ · {recording.ordinal===REQUIRED_RUNS?'সম্পন্ন করুন':'পরের ভূমিকা'} <ArrowRight size={16}/></button>
   </div>}
   {loading&&<small className="rp-note" role="status">সার্ভারের অগ্রগতি লোড হচ্ছে…</small>}
   {saveError&&<div className="rp-error" role="alert">{saveError} <button type="button" className="rp-secondary" disabled={saving||loading||running||reviewing} onClick={()=>pending.current.length?sync():rpc()}>আবার চেষ্টা করুন</button></div>}
   {!extra&&completed>progress&&<p className="rp-pending" role="status">{saving?'অগ্রগতি সেভ হচ্ছে…':'চর্চা শোনা হয়েছে; সার্ভারে সেভ বাকি। পৃষ্ঠা ছাড়ার আগে সেভ করুন।'} <button type="button" className="rp-secondary" disabled={saving||running||reviewing} onClick={sync}>আবার সেভ</button></p>}
   {done&&<p className="rp-success" role="status"><Check size={20}/> A → B তিনটি চক্রের সব রেকর্ড শোনা ও অগ্রগতি সার্ভারে সেভ হয়েছে।</p>}
   {finished&&done&&!recording&&!running&&!reviewing&&<button type="button" className="rp-secondary" onClick={()=>{setExtra(true);setExtraCount(0);setError('');}}>আরও তিন চক্র চর্চা করুন</button>}
   {saved.length>0&&<details className="rp-saved"><summary>এই সেশনের রেকর্ডিং ({bn(saved.length)})</summary>{saved.map((clip,i)=><div className="rp-saved-row" key={i}><span>চক্র {bn(cycleForRun(clip.ordinal))} · ভূমিকা {clip.role}</span><button type="button" className="rp-secondary" disabled={running||reviewing||!!recording} onClick={()=>listen(clip)}><Play size={15}/> শুনুন</button></div>)}<small>রেকর্ডগুলো এই পৃষ্ঠায় থাকে; সার্ভারে শুধু চর্চার অগ্রগতি সেভ হয়।</small></details>}
   {(recording||saved.length>0)&&<details className="rp-grammar"><summary>AI ট্রান্সক্রিপশন ও গ্রামার (ঐচ্ছিক)</summary><button type="button" className="rp-secondary" disabled={transcribing||running||reviewing} onClick={transcribe}>{transcribing?'AI লেখা তৈরি করছে…':'নিজের রেকর্ড থেকে লেখা তৈরি করুন'}</button>{transcriptError&&<small role="status">{transcriptError}</small>}<GrammarField as="textarea" value={transcript} onChange={e=>setTranscript(e.target.value)} rows={4} aria-label="নিজের বলা ইংরেজি" placeholder="নিজের ইংরেজি লেখা মিলিয়ে সংশোধন করুন।"/></details>}
   <small className="rp-note">কথা শেষ হলে স্বয়ংক্রিয়ভাবে পরের পালা শুরু হয়; বাক্যের দৈর্ঘ্য অনুযায়ী সর্বোচ্চ সময় থাকে। রেকর্ডে কণ্ঠস্বর ধরা পড়েছে কি না যাচাই হয়; শব্দে-শব্দে উচ্চারণের নম্বর নয়।</small>
 </section>;
}
