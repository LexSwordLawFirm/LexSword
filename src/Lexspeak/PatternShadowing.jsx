import React,{useEffect,useRef,useState} from 'react';
import {Check,CheckCircle2,ChevronRight,Headphones,Lock,Pause,RotateCcw,Volume2} from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { stopAudio } from './audioSession';
import { audioEvidence } from './recording';
import VoiceAnswer from './VoiceAnswer';
import './patternShadowing.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const countDone=(group,stages)=>group.examples.filter(r=>stages[r.id]===3).length;
const errorText=e=>{
 const m=String(e?.message||e||'');
 if(/schema cache|Could not find|lexspeak_pattern_shadow_v1/i.test(m))return 'নতুন শ্যাডোয়িংয়ের SQL ০১–০৭ সম্পন্ন হয়েছে কি না যাচাই করুন।';
 if(/too short|too long|quiet|silent|length|Invalid recording/i.test(m))return 'রেকর্ডটি খুব ছোট, দীর্ঘ অথবা অস্পষ্ট। বাক্যটি স্বাভাবিক কণ্ঠে আবার বলে সম্পূর্ণ রেকর্ড শুনুন।';
 if(/New recording required/i.test(m))return 'এই রেকর্ড আগে ব্যবহৃত হয়েছে। নতুন করে নিজের কণ্ঠে বলুন।';
 if(/Listen/i.test(m))return 'আগের শোনার অনুশীলনটি সম্পূর্ণ করে আবার চেষ্টা করুন।';
 return 'চর্চার অগ্রগতি সেভ হয়নি। সংযোগ দেখে আবার চেষ্টা করুন।'+(m?' ('+m+')':'');
};
function valid(data,day){
 if(data?.day!==day||!Array.isArray(data.groups)||!data.groups.length||!data.stages)return false;
 const items=data.groups.flatMap(g=>Array.isArray(g.examples)?g.examples:[]);
 if(data.groups.some(g=>!g.id||!g.title||g.examples?.length!==3))return false;
 if(items.some(r=>!r.id||!r.text||![0,1,2,3].includes(data.stages[r.id])))return false;
 return new Set(items.map(r=>r.id)).size===items.length&&items.length===data.total&&
   items.filter(r=>data.stages[r.id]===3).length===data.done&&data.ready===(data.done===data.total);
}
function firstPending(data){
 const group=data.groups.find(g=>countDone(g,data.stages)<3)||data.groups[0];
 return {group:group.id,item:group.examples.find(r=>data.stages[r.id]!==3)?.id||group.examples[0].id};
}
function Stage({num,label,done,active}){
 return <span className={'sps-stage '+(done?'done':active?'active':'')}><span>{done?<Check size={13}/>:bn(num)}</span>{label}</span>;
}
export default function PatternShadowing({day,speak,sceneSpeak,onStatus,current=true}){
 const [snapshot,setSnapshot]=useState(null),[selected,select]=useState(null),[playing,setPlaying]=useState(null);
 const [busy,setBusy]=useState(false),[issue,setIssue]=useState(''),[reviewed,setReviewed]=useState(null);
 const generation=useRef(0),requestLock=useRef(false),audioToken=useRef(0),status=useRef(onStatus);
 status.current=onStatus;
 const request=async(item=null,action=null)=>{
   if(requestLock.current)return;
   const gen=generation.current;requestLock.current=true;setBusy(true);setIssue('');
   try{
     const {data,error}=await supabase.rpc('lexspeak_pattern_shadow_v1',{p_day:day,p_item:item,p_action:action});
     if(gen!==generation.current)return;
     if(error)throw error;
     if(!valid(data,day))throw Error('Invalid shadowing progress');
     setSnapshot(data);
     select(old=>old&&data.groups.some(g=>g.id===old.group&&g.examples.some(r=>r.id===old.item))?old:firstPending(data));
     if(action?.op==='replay')setReviewed(null);
     status.current?.({day,ready:data.ready,total:data.total,done:data.done,coreReady:data.coreReady});
     return data;
   }catch(e){if(gen===generation.current)setIssue(errorText(e));}
   finally{if(gen===generation.current){requestLock.current=false;setBusy(false);}}
 };
 useEffect(()=>{
   generation.current++;requestLock.current=false;status.current?.({day,ready:false});request();
   return()=>{generation.current++;audioToken.current++;requestLock.current=false;stopAudio();};
 },[day]);
 const choose=(group,item)=>{
   if(busy||requestLock.current)return;
   audioToken.current++;stopAudio();setPlaying(null);setReviewed(null);setIssue('');
   select({group:group.id,item:(item||group.examples.find(r=>snapshot.stages[r.id]!==3)||group.examples[0]).id});
 };
 if(!snapshot)return <section className="sps-panel" aria-label="প্যাটার্ন শ্যাডোয়িং">
   <div className="sps-heading"><Headphones size={23}/><h3>প্রতিটি প্যাটার্নে শ্যাডোয়িং</h3></div>
   <p role="status">{issue||'শ্যাডোয়িংয়ের অগ্রগতি লোড হচ্ছে…'}</p>
   {issue&&<button type="button" className="sps-secondary" disabled={busy} onClick={()=>request()}><RotateCcw size={17}/> আবার লোড করুন</button>}
 </section>;
 const group=snapshot.groups.find(g=>g.id===selected?.group)||snapshot.groups[0];
 const row=group.examples.find(r=>r.id===selected?.item)||group.examples[0];
 const stage=snapshot.stages[row.id];
 const audio=(g,r,preview=false)=>{
   if(busy||requestLock.current)return;
   if(playing?.id===r.id){audioToken.current++;stopAudio();setPlaying(null);return;}
   if(selected?.item!==r.id)choose(g,r);else {audioToken.current++;stopAudio();}
   const token=++audioToken.current;
   const state=snapshot.stages[r.id]||0;
   const op=current&&!preview&&state<2?(state===0?'slow':'natural'):null;
   const rate=op==='slow'?.8:1;
   setIssue('');setPlaying({id:r.id,op});
   const finish=()=>{
      if(token!==audioToken.current)return;
      setPlaying(null);
      if(op)request(r.id,{op});
   };
   const fail=()=>{if(token!==audioToken.current)return;setPlaying(null);setIssue('অডিও সম্পূর্ণ চালানো যায়নি। আবার শুনুন।');};
   (g.kind==='scene'?sceneSpeak||speak:speak)(r.text,finish,fail,rate);
 };
 const saveRecording=async()=>{
   if(!reviewed||busy||requestLock.current||playing||reviewed.id!==row.id||stage!==2)return;
   const gen=generation.current;
   requestLock.current=true;setBusy(true);setIssue('');
   try{
     const pcm=await audioEvidence(reviewed.clip.blob);
     if(gen!==generation.current)return;
     requestLock.current=false;
     await request(row.id,{op:'replay',played:true,pcm});
   }catch(e){if(gen===generation.current)setIssue(errorText(e));}
   finally{if(gen===generation.current){requestLock.current=false;setBusy(false);}}
 };
 const next=()=>{
   const pending=snapshot.groups.flatMap(g=>g.examples.map(r=>({g,r}))).find(({r})=>snapshot.stages[r.id]!==3);
   if(pending)choose(pending.g,pending.r);
 };
 return <section className="sps-panel" aria-label="প্যাটার্ন শ্যাডোয়িং">
   <header className="sps-head">
     <div className="sps-heading"><span className="sps-icon"><Headphones size={23}/></span><div><h3>প্রতিটি প্যাটার্নে শ্যাডোয়িং</h3><p>{bn(snapshot.groups.length)}টি প্যাটার্ন · প্রতিটিতে ৩টি বাক্য</p></div></div>
     <span className={'sps-status '+(snapshot.ready?'done':'')}>{snapshot.ready?<CheckCircle2 size={16}/>:<Lock size={14}/>} {snapshot.ready?'সম্পন্ন':'বাধ্যতামূলক'}</span>
   </header>
   <div className="sps-progress"><span>সম্পন্ন বাক্য</span><strong>{bn(snapshot.done)}/{bn(snapshot.total)}</strong><progress value={snapshot.done} max={snapshot.total}/></div>
   <p className="sps-help">প্রথমে ধীরে শুনুন, তারপর স্বাভাবিক ছন্দে অডিওর একটু পেছন থেকে মুখে বলুন। শেষে নিজে রেকর্ড করে শুনে মিলিয়ে নিন।</p>
   <div className="sps-groups" aria-label="প্যাটার্ন তালিকা">
     {snapshot.groups.map((g,i)=><button type="button" key={g.id} className={'sps-group '+(g.id===group.id?'active':'')} aria-pressed={g.id===group.id} disabled={busy} onClick={()=>choose(g)}>
       <span><small>{g.kind==='scene'?['দৈনন্দিন','ভ্রমণ','কর্মক্ষেত্র'][g.sceneIndex]||'পরিস্থিতি':g.kind==='topic'?'বাস্তব বিষয়':'প্যাটার্ন '+bn(i+1)}</small><strong>{g.title}</strong></span><span className={'sps-group-count '+(countDone(g,snapshot.stages)===3?'done':'')}>{countDone(g,snapshot.stages)===3?<Check size={15}/>:null}{bn(countDone(g,snapshot.stages))}/৩</span>
     </button>)}
   </div>
   <div className="sps-example-list">
     {group.examples.map((r,i)=>{
       const st=snapshot.stages[r.id],active=row.id===r.id,now=playing?.id===r.id;
       return <article key={r.id} className={'sps-example '+(active?'active':'')}>
         <div className="sps-example-head">
           <button type="button" className="sps-sentence" aria-pressed={active} disabled={busy} onClick={()=>choose(group,r)}><small>বাক্য {bn(i+1)} · {st===3?'সম্পন্ন':st===2?'রেকর্ড বাকি':st===1?'স্বাভাবিক গতিতে শুনুন':'ধীরে শোনা বাকি'}</small><strong lang="en">{r.text}</strong>{r.bn&&<span lang="bn">{r.bn}</span>}</button>
           <button type="button" className={'sps-audio '+(now?'playing':'')} aria-label={now?'অডিও বন্ধ করুন':'শুনুন: '+r.text} title={now?'বন্ধ করুন':'অডিও শুনুন'} disabled={busy} onClick={()=>audio(group,r)}>
             {now?<Pause size={22}/>:<Volume2 size={22}/>}<span>{now?'বন্ধ':'শুনুন'}</span>
           </button>
         </div>
         {active&&<div className="sps-guided">
           <div className="sps-stages">
             <Stage num={1} label="ধীরে শুনুন" done={st>=1} active={st===0}/><Stage num={2} label="ছন্দে বলুন" done={st>=2} active={st===1}/><Stage num={3} label="নিজে যাচাই" done={st===3} active={st===2}/>
           </div>
           {st<2&&<><p>{st===0?'অর্থ বুঝে শব্দের জোর ও বিরতিতে মন দিন।':'স্বাভাবিক গতিতে শুনে বক্তার একটু পরপর একই ছন্দে বলুন।'}</p>
             <button type="button" className="sps-primary" disabled={busy} onClick={()=>audio(group,r)}>{now?<Pause size={17}/>:<Volume2 size={17}/>} {now?'অডিও বন্ধ করুন':st===0?'ধীরে শুনুন · ০.৮×':'স্বাভাবিক গতিতে শুনুন ও বলুন · ১×'}</button></>}
           {st===2&&<><p>এবার অডিও বন্ধ হলে নিজের কণ্ঠে স্বাভাবিক গতিতে বলুন। রেকর্ডটি পুরো শুনে ছন্দ, জোর ও শব্দের ক্রম মিলিয়ে নিন।</p><small className="sps-help">রেকর্ডের দৈর্ঘ্য ও শব্দের উপস্থিতি যাচাইয়ের জন্য সংক্ষিপ্ত অডিও সার্ভারে পাঠানো হয়; অডিও ফাইলটি সেখানে রাখা হয় না।</small>
             <fieldset disabled={busy||!!playing}><VoiceAnswer key={r.id} recordOnly value={{}} onChange={()=>{}} shadowReplay onRecordStart={()=>{setReviewed(null);setIssue('');}} onReviewed={clip=>setReviewed({id:r.id,clip})}/></fieldset>
             <button type="button" className="sps-primary" disabled={!reviewed||reviewed.id!==r.id||busy||!!playing} onClick={saveRecording}><Check size={17}/> শুনে মিলিয়েছি · সেভ করুন</button></>}
           {st===3&&<div className="sps-success"><CheckCircle2 size={18}/> এই বাক্যের শোনা, অনুকরণ ও নিজের রেকর্ড যাচাই সম্পন্ন।</div>}
         </div>}
       </article>;
     })}
   </div>
   {issue&&<div className="sps-error" role="alert">{issue} <button type="button" className="sps-secondary" disabled={busy} onClick={()=>request()}>অগ্রগতি আবার লোড করুন</button></div>}
   {snapshot.ready?<div className="sps-success"><CheckCircle2 size={20}/> সব প্যাটার্নের তিনটি করে বাক্য সম্পন্ন। আপনার অগ্রগতি সেভ হয়েছে।</div>:<button type="button" className="sps-secondary" disabled={busy} onClick={next}>বাকি বাক্যে যান <ChevronRight size={17}/></button>}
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
