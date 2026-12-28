import React,{useEffect,useRef,useState} from 'react';
import {Check,CheckCircle2,ChevronRight,Headphones,Lock,Pause,RotateCcw,Volume2} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {stopAudio} from './audioSession';
import {audioEvidence} from './recording';
import VoiceAnswer from './VoiceAnswer';
import {practicePatterns} from './patternPractice';
import {storyContent} from './lessonStoryContent';
import {FocusBlock} from './FocusedLesson';
import './patternShadowing.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const countDone=(g,stages)=>g.examples.filter(r=>stages[r.id]===3).length;
function errorText(e){
 const m=String(e?.message||e||'');
 if(/catalog mismatch|schema cache|Could not find|lexspeak_pattern_shadow_v1/i.test(m))return 'আজকের প্যাটার্ন SQL (০২) সফলভাবে চালিয়ে আবার লোড করুন।';
 if(/too short|too long|quiet|silent|length|Invalid recording/i.test(m))return 'রেকর্ডটি সম্পূর্ণ হয়নি বা শব্দ যথেষ্ট স্পষ্ট নয়। আবার রেকর্ড করে পুরোটা শুনুন।';
 if(/New recording required/i.test(m))return 'এই রেকর্ড আগে ব্যবহৃত হয়েছে। নতুন করে বলুন।';
 if(/Listen/i.test(m))return 'আগের শোনার চর্চা সম্পন্ন করুন।';
 return 'চর্চা সেভ বা লোড হয়নি। আবার চেষ্টা করুন।'+(m?' ('+m+')':'');
}
function valid(data,day){
 const expected=practicePatterns(day);
 if(data?.day!==day||!Array.isArray(data.groups)||!data.stages||data.groups.length!==expected.length)return false;
 if(data.groups.some((g,i)=>g.kind!=='pattern'||g.id!==expected[i].id||!g.title||g.examples?.length!==3||
   g.examples.some((r,j)=>r.id!==g.id+':'+j||r.text!==expected[i].examples[j].example||![0,1,2,3].includes(data.stages[r.id]))))return false;
 const items=data.groups.flatMap(g=>g.examples);
 return new Set(items.map(r=>r.id)).size===items.length&&items.length===data.total&&
   items.filter(r=>data.stages[r.id]===3).length===data.done&&data.ready===(data.done===data.total);
}
function Stage({num,label,done,active}){
 return <span className={'sps-stage '+(done?'done':active?'active':'')}><span>{done?<Check size={13}/>:bn(num)}</span>{label}</span>;
}
export default function PatternShadowing({day,speak,onStatus,current=true}){
 const [snapshot,setSnapshot]=useState(null),[playing,setPlaying]=useState(null),[busy,setBusy]=useState(false),[issue,setIssue]=useState(''),[reviewed,setReviewed]=useState(null);
 const generation=useRef(0),lock=useRef(false),audioToken=useRef(0),status=useRef(onStatus);status.current=onStatus;
 const request=async(item=null,action=null)=>{
  if(lock.current)return;const gen=generation.current;lock.current=true;setBusy(true);setIssue('');
  try{
   const {data,error}=await supabase.rpc('lexspeak_pattern_shadow_v1',{p_day:day,p_item:item,p_action:action});
   if(gen!==generation.current)return;if(error)throw error;
   if(!valid(data,day))throw Error('catalog mismatch');
   setSnapshot(data);if(action?.op==='replay')setReviewed(null);
   status.current?.({day,ready:data.ready,total:data.total,done:data.done,coreReady:data.coreReady});
   return data;
  }catch(e){if(gen===generation.current){setIssue(errorText(e));if(!snapshot)status.current?.({day,ready:false});}}
  finally{if(gen===generation.current){lock.current=false;setBusy(false);}}
 };
 useEffect(()=>{generation.current++;lock.current=false;status.current?.({day,ready:false});request();return()=>{generation.current++;audioToken.current++;lock.current=false;stopAudio();};},[day]);
 if(!snapshot)return <section className="sps-panel" aria-label="আজকের প্যাটার্ন শ্যাডোয়িং"><div className="sps-heading"><Headphones size={23}/><h3>আজকের প্যাটার্ন শ্যাডোয়িং</h3></div><p role="status">{issue||'অগ্রগতি লোড হচ্ছে…'}</p>{issue&&<button type="button" className="sps-secondary" disabled={busy} onClick={()=>request()}><RotateCcw size={17}/> আবার লোড করুন</button>}</section>;
 const pendingGroup=snapshot.groups.find(g=>countDone(g,snapshot.stages)<3);
 const pendingRow=pendingGroup?.examples.find(r=>snapshot.stages[r.id]!==3);
 const audio=(r,advance)=>{
  if(busy||lock.current)return;
  if(playing===r.id){audioToken.current++;stopAudio();setPlaying(null);return;}
  audioToken.current++;stopAudio();const token=++audioToken.current;
  const st=snapshot.stages[r.id],op=advance&&current&&r.id===pendingRow?.id&&st<2?(st===0?'slow':'natural'):null;
  setPlaying(r.id);setIssue('');
  speak(r.text,()=>{if(token!==audioToken.current)return;setPlaying(null);if(op)request(r.id,{op});},()=>{if(token===audioToken.current){setPlaying(null);setIssue('অডিও পুরো শোনা যায়নি। আবার শুনুন।');}},op==='slow'?.8:1);
 };
 const saveRecording=async(r)=>{
  if(!reviewed||busy||lock.current||playing||reviewed.id!==r.id||r.id!==pendingRow?.id||snapshot.stages[r.id]!==2)return;
  const gen=generation.current;lock.current=true;setBusy(true);setIssue('');
  try{const pcm=await audioEvidence(reviewed.clip.blob);if(gen!==generation.current)return;lock.current=false;await request(r.id,{op:'replay',played:true,pcm});}
  catch(e){if(gen===generation.current)setIssue(errorText(e));}
  finally{if(gen===generation.current){lock.current=false;setBusy(false);}}
 };
 const rowModel=(r,advance)=><div className="sps-example-head"><div className="lf-shadow-text"><strong lang="en">{r.text}</strong>{r.bn&&<p>{r.bn}</p>}</div><button type="button" className={'sps-audio '+(playing===r.id?'playing':'')} aria-label={'শুনুন: '+r.text} disabled={busy} onClick={()=>audio(r,advance)}>{playing===r.id?<Pause size={22}/>:<Volume2 size={22}/>}<span>{playing===r.id?'বন্ধ':'শুনুন'}</span></button></div>;
 const renderActive=r=>{
  const st=snapshot.stages[r.id],now=playing===r.id;
  return <article className="sps-example active">
    {rowModel(r,true)}
    <div className="sps-guided">
      <div className="sps-stages"><Stage num={1} label="ধীরে শুনুন" done={st>=1} active={st===0}/><Stage num={2} label="ছন্দে বলুন" done={st>=2} active={st===1}/><Stage num={3} label="নিজে যাচাই" done={st===3} active={st===2}/></div>
      {st<2?<><p>{st===0?'অর্থ বুঝে শব্দের জোর ও বিরতিতে মন দিন।':'স্বাভাবিক গতিতে অডিওর সামান্য পেছন থেকে একই ছন্দে বলুন।'}</p><button type="button" className="sps-primary" disabled={busy} onClick={()=>audio(r,true)}>{now?<Pause size={17}/>:<Volume2 size={17}/>} {now?'অডিও বন্ধ করুন':st===0?'ধীরে শুনুন · ০.৮×':'স্বাভাবিক গতিতে শুনুন ও বলুন · ১×'}</button></>:<>
       <p>নিজের কণ্ঠে বাক্যটি বলুন। সম্পূর্ণ রেকর্ড শুনে শব্দ, জোর ও ছন্দ মিলিয়ে নিন।</p>
       <small className="sps-help">রেকর্ডের দৈর্ঘ্য ও শব্দের উপস্থিতি যাচাইয়ের জন্য সংক্ষিপ্ত অডিও সার্ভারে পাঠানো হয়; অডিও ফাইল সেখানে রাখা হয় না।</small>
       <fieldset disabled={busy||!!playing}><VoiceAnswer key={r.id} recordOnly value={{}} onChange={()=>{}} shadowReplay onRecordStart={()=>{setReviewed(null);setIssue('');}} onReviewed={clip=>setReviewed({id:r.id,clip})}/></fieldset>
       <button type="button" className="sps-primary" disabled={!reviewed||reviewed.id!==r.id||busy||!!playing} onClick={()=>saveRecording(r)}><Check size={17}/> সেভ করুন</button>
      </>}
    </div>
  </article>;
 };
 return <section className="sps-panel" aria-label="আজকের প্যাটার্ন শ্যাডোয়িং">
  <header className="sps-head"><div className="sps-heading"><span className="sps-icon"><Headphones size={23}/></span><div><h3>আজকের প্যাটার্ন শ্যাডোয়িং</h3><p>দিন {bn(day)} · {bn(snapshot.groups.length)}টি প্যাটার্ন · প্রতিটিতে ৩টি বাক্য</p></div></div><span className={'sps-status '+(snapshot.ready?'done':'')}>{snapshot.ready?<CheckCircle2 size={16}/>:<Lock size={14}/>} {current?(snapshot.ready?'সম্পন্ন':'বাধ্যতামূলক'):'পুনরালোচনা'}</span></header>
  {current&&<><div className="sps-progress"><span>সম্পন্ন বাক্য</span><strong>{bn(snapshot.done)}/{bn(snapshot.total)}</strong><progress value={snapshot.done} max={snapshot.total}/></div><p className="sps-help">“{storyContent(day)?.title || 'আজকের গল্প'}” পাঠের চাংকের পর আজ শেখা প্যাটার্নের নির্ধারিত তিনটি করে বাক্য শুনে বলুন। একটি বাক্য শেষ হলে পরেরটি নিজে খুলবে।</p></>}
  {snapshot.groups.map((g,i)=>{
   const gd=countDone(g,snapshot.stages)===3;
   if(!current)return <details className="lf-extra" key={g.id}><summary>{g.title}</summary>{g.examples.map(r=><div className="sps-example" key={r.id}>{rowModel(r,false)}</div>)}</details>;
   if(!gd&&g.id!==pendingGroup?.id)return null;
   return <FocusBlock key={g.id} id={'shadow-'+g.id} title={g.title} done={gd} active={!gd&&g.id===pendingGroup?.id} detail={'প্যাটার্ন '+bn(i+1)+' · '+bn(countDone(g,snapshot.stages))+'/৩'}>
    {g.examples.map((r,j)=>{
     const rd=snapshot.stages[r.id]===3;
     if(!rd&&r.id!==pendingRow?.id)return null;
     return <FocusBlock key={r.id} id={'shadow-'+r.id} title={'বাক্য '+bn(j+1)} done={rd} active={!rd&&r.id===pendingRow?.id}>{rd?rowModel(r,false):renderActive(r)}</FocusBlock>;
    })}
   </FocusBlock>;
  })}
  {issue&&<div className="sps-error" role="alert">{issue} <button type="button" className="sps-secondary" disabled={busy} onClick={()=>request()}>আবার লোড</button></div>}
  {current&&snapshot.ready&&<div className="sps-success"><CheckCircle2 size={20}/> আজকের সব প্যাটার্নের তিনটি করে বাক্য সম্পন্ন।</div>}
 </section>;
}

export function StepCompletionChecklist({items,busy,notice}){
 const done=items.filter(i=>i.done).length,all=done===items.length;
 return <section className="sps-checklist" aria-label="পরবর্তী ধাপের শর্ত" aria-live="polite">
   <header className="sps-head"><div className="sps-heading"><span className={'sps-icon '+(all?'success':'')}>{all?<CheckCircle2 size={23}/>:<Lock size={21}/>}</span><div><h3>{all?'পরবর্তী ধাপের জন্য প্রস্তুত':'এগিয়ে যাওয়ার আগে যা বাকি'}</h3><p>{bn(done)}/{bn(items.length)}টি শর্ত সম্পন্ন</p></div></div><span className={'sps-status '+(all?'done':'')}>{all?'আনলক':'বাকি '+bn(items.length-done)}</span></header>
   <progress value={done} max={items.length}/>
   <div className="sps-check-rows">{items.map(item=><div key={item.id} className={'sps-check-row '+(item.done?'done':'')}>
     <span className="sps-check-icon">{item.done?<Check size={17}/>:<Lock size={16}/>}</span><div><strong>{item.title}</strong><p>{item.detail}</p></div>
     {item.done?<span className="sps-check-label">সম্পন্ন</span>:item.go?<button type="button" className="sps-secondary" onClick={item.go} disabled={busy}>চর্চায় যান <ChevronRight size={16}/></button>:<span className="sps-check-label">বাকি</span>}
   </div>)}</div>
   <p className="sps-help">{all?'সব শর্ত পূরণ হয়েছে। নিচে সেভ করে এগিয়ে যান।':'বাকি কাজের পাশে “চর্চায় যান” চাপুন। সব শর্ত পূরণ হলেই সেভ/জমা দেওয়ার বাটন সক্রিয় হবে।'}</p>
   {notice&&<p className="sps-error" role="alert">{notice}</p>}
 </section>;
}
