import LearningGuide from "./LearningGuide";
import React, {useEffect,useRef,useState} from 'react';
import {BookOpen,Check,Eye,EyeOff,Mic,Volume2,RotateCcw,Play} from 'lucide-react';
import {stopAudio} from './audioSession';
import {useSituationAudio} from './situationAudio';
import StudioRecorder from './StudioRecorder';
import VoiceAnswer from './VoiceAnswer';
import { dailyMaterial } from './dailyMaterial';
import { DailyPatternPractice } from './DailyPatternPractice';
import { LessonPart } from './FocusedLesson';
import {studioSeconds,studioClock} from './studioRules';
import './studio.css';
import { writingTarget } from './writingRules';

const criteria=['স্পষ্ট উচ্চারণ','সাবলীলতা','সঠিক বাক্য','শেখা শব্দ ও বিষয়বস্তু'];
const stageNames=['নিজের বক্তব্য','স্বমূল্যায়ন','ভূমিকা A','ভূমিকা B','সম্পূর্ণ সংলাপ'];
const contexts=['দৈনন্দিন জীবন','ভ্রমণ','কর্মক্ষেত্র'];
const unique=(items,key)=>[...new Map(items.filter(Boolean).map(x=>[key(x),x])).values()];
const strings=items=>unique(items.filter(x=>typeof x==='string'&&x.trim()),x=>x.trim().toLowerCase());
function Line({text,meaning,play}) {
  return <div className="st-line"><div><strong lang="en">{text}</strong>{meaning&&<span>{meaning}</span>}</div>{play&&<button type="button" className="st-audio" onClick={()=>play(text)} aria-label={'শুনুন: '+text}><Volume2 size={18}/></button>}</div>;
}
function Words({items,play}) {
  return <div className="st-words">{items.map(([w,b],i)=><Line key={i} text={w} meaning={b} play={play}/>)}</div>;
}
function Dialog({lines,play,own='both'}) {
  return <div className="st-dialog">{lines.map((line,i)=>{
    const role=i%2?'B':'A';
    return <div key={i} className="st-turn" data-role={role} data-own={own==='both'||own===role}><span>{role}</span><Line text={line} play={play}/></div>;
  })}</div>;
}

function responseSeconds(line) {
  const words=String(line||'').trim().split(/\s+/).filter(Boolean).length;
  return Math.min(15,Math.max(5,Math.ceil(words*0.5+2.2)));
}
function TimedRolePlay({lines,role,audio,onComplete,busy}) {
  const [started,setStarted]=useState(false),[index,setIndex]=useState(0),[spokenMs,setSpokenMs]=useState(0);
  const [reviewed,setReviewed]=useState(false),[turnSeconds,setTurnSeconds]=useState(0),[error,setError]=useState('');
  const onCompleteRef=useRef(onComplete);onCompleteRef.current=onComplete;
  const learnerTurn=(index%2)===(role==='A'?0:1);
  const current=lines[index];
  useEffect(()=>{
    if(!started||!current||busy||learnerTurn)return;
    let cancelled=false;
    if(!audio?.ready){setError('অডিও প্রস্তুত হচ্ছে…');return;}
    setError('');
    audio.play(current,()=>{if(!cancelled)setIndex(v=>v+1);},undefined,()=>{if(!cancelled)setError('অডিও চালানো যায়নি। আবার চেষ্টা করুন।');});
    return()=>{cancelled=true;audio?.stop?.();};
  },[started,index,current,learnerTurn,audio?.ready,busy]);
  useEffect(()=>{
    if(index>=lines.length&&lines.length)onCompleteRef.current?.(spokenMs);
  },[index,lines.length,spokenMs]);
  if(!lines.length)return <p className="st-note">এই দিনের সংলাপ পাওয়া যায়নি।</p>;
  if(!started)return <div className="st-role-ready"><div className="st-role-ready-icon"><Play size={25} fill="currentColor"/></div><div className="st-role-ready-copy"><strong>আপনি প্রস্তুত হলে শুরু করুন</strong><span>শুরু করার আগে নিজের ভূমিকা বুঝে নিন। আপনার প্রতিটি উত্তরে নতুন রেকর্ড করতে হবে এবং সম্পূর্ণ রেকর্ড শুনে তারপর এগোনো যাবে। অন্য পক্ষের অডিও নিজে থেকে বাজবে।</span></div><button type="button" className="st-role-start" disabled={busy} onClick={()=>setStarted(true)}><Play size={17} fill="currentColor"/> রোল-প্লে শুরু</button></div>;
  if(index>=lines.length)return <p className="st-success"><Check size={18}/> ভূমিকা {role} সম্পন্ন হয়েছে।</p>;
  return <div className="st-role-live" aria-live="polite">
    <p><b>সংলাপ {index+1}/{lines.length}</b> · আপনার ভূমিকা {role}</p>
    {learnerTurn?
      <div className="st-role-prompt">
        <small>এখন আপনি বলুন · ভূমিকা {role}</small>
        <strong lang="en">{current}</strong>
        <p>নমুনা শুনে অথবা নিজের ভাষায় স্বাভাবিকভাবে উত্তর দিন। কমপক্ষে ২ সেকেন্ডের রেকর্ড এবং সম্পূর্ণ Playback প্রয়োজন।</p>
        <VoiceAnswer key={role+':'+index} recordOnly onRecordStart={()=>{setReviewed(false);setTurnSeconds(0);setError('');}} onReviewed={clip=>{
          const seconds=Number(clip?.seconds||0);
          if(seconds<2){setReviewed(false);setError('অন্তত ২ সেকেন্ড কথা বলে আবার রেকর্ড করুন।');return;}
          setTurnSeconds(seconds);setReviewed(true);setError('');
        }}/>
        {error&&<p className="m4-warning" role="alert">{error}</p>}
        <button type="button" className="st-primary" disabled={!reviewed||busy} onClick={()=>{setSpokenMs(v=>v+turnSeconds*1000);setReviewed(false);setTurnSeconds(0);setIndex(v=>v+1);}}><Check size={17}/> পরের সংলাপ</button>
      </div>:
      <div className="st-role-prompt st-role-listen"><small>অন্য পক্ষের কথা শুনুন</small><strong>অডিও বাজছে…</strong>{error&&<p role="status">{error}</p>}</div>}
    {error&&audio?.error&&<p className="m4-warning" role="alert">{audio.error} <button type="button" className="fp-link" onClick={audio.reload}>অডিও রিলোড</button></p>}
    <p className="st-note">প্রতিটি নিজের উত্তরের জন্য নতুন রেকর্ড ও সম্পূর্ণ Playback বাধ্যতামূলক।</p>
  </div>;
}
function bnSeconds(n){return String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);}

function Revision({ctx,scenes,book,play}) {
  const {l,course,speak,day}=ctx;
  // Keep today's Studio learning separate from the spaced-revision system.
  // The general teaching builder intentionally recycles older material.
  const todayOnly=items=>(items||[]).filter(item=>item&&Number(item.day??day)===Number(day));
  const words=unique([...(course.story?.rows||[]),...l.rows,...todayOnly(course.words)],r=>r.word.toLowerCase()+'|'+r.meaning).map(r=>[r.word,r.meaning]);
  const examples=unique([...(course.story?.rows||[]),...l.rows,...todayOnly(course.examples)],r=>r.en.trim().toLowerCase());
  const extra=strings([l.cue,l.partner,l.model,course.scene?.reply,course.scene?.follow,course.scene?.close,...(Array.isArray(l.chunks)?l.chunks.filter(t=>!l.patterns.includes(t)):[])]);
  const material=ctx.materialState?.data?ctx.material:dailyMaterial(day,{day,scenes:scenes.map((s,i)=>({...s,meanings:s.gaps,dialogue:book?.dialogs?.[i]?.dialog}))});
  return <div className="st-revision">
    <LessonPart title="আজকের প্যাটার্ন রিভিশন"><DailyPatternPractice day={day} step={7} speak={speak} material={material} sceneSpeak={ctx.sceneSpeak||play}/></LessonPart>
    <LessonPart title="আজকের গল্প ও শেখা প্যাটার্নের বাক্য"><div className="st-list">{examples.map(r=><Line key={r.en} text={r.en} meaning={r.bn} play={speak}/>)}</div></LessonPart>
    <LessonPart title="শেখা শব্দ"><Words items={words} play={speak}/></LessonPart>
    <LessonPart title="ব্যবহারের পার্থক্য ও কথোপকথন">{course.contrast&&<><Line text={course.contrast[0]} play={speak}/><Line text={course.contrast[1]} play={speak}/><p>{course.contrast[2]}</p></>}
      {course.dialogue.map((d,i)=><div key={i} className="st-dialog-section"><h5>{d.role||'সংলাপ'}</h5><Dialog lines={d.lines} play={speak}/>{d.model&&<Line text={d.model} play={speak}/>}</div>)}
      {extra.map(t=><Line key={t} text={t} play={speak}/>)}
    </LessonPart>
    {scenes.map((g,i)=>{const d=book?.dialogs?.[i];return <LessonPart key={i} title={(contexts[i]||'পরিস্থিতি')+" · অতিরিক্ত সংলাপের নির্দেশনা"}>{d?.meaning&&<p>{d.meaning}</p>}
      {strings([...(d?.style||[]),...(d?.surprise||[])]).map(t=><Line key={t} text={t} play={play}/>)}
    </LessonPart>;})}
    {!!book&&<LessonPart title="শব্দপরিবার ও বাড়তি ভাষা"><p>{book.family}</p><p>{book.tip}</p>{strings([...(book.stems||[]),book.reply,book.follow,book.close]).map(t=><Line key={t} text={t} play={play}/>)}</LessonPart>}
  </div>;
}

export default function FinalStudio(props) {
  // A course completion or mode switch must not carry state between sessions.
  return <StudioFlow key={String(props.scope)+':'+(props.current?'official':'replay')} {...props}/>;
}
function StudioFlow({ctx,scope,mastery,scenes,book,speed,current,onStatus}) {
  const {day,l}=ctx;
  const minimum=studioSeconds(day);
  const [state,setState]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState('');
  const [hidden,setHidden]=useState(false),[active,setActive]=useState(false),[ratings,setRatings]=useState({}),[dialogHidden,setDialogHidden]=useState(true);
  const api=useRef(mastery);api.current=mastery;
  const onStatusRef=useRef(onStatus);onStatusRef.current=onStatus;
  const alive=useRef(false),locked=useRef(false);
  const audio=useSituationAudio(day,speed);
  const play=t=>audio.play(t);
  async function send(action=null) {
    if(locked.current)return;
    locked.current=true;setBusy(true);setError('');
    try {
      const r=await api.current(scope,7,current?{studio:action}:{studioReplay:action});
      if(!alive.current)return;
      if(!r||!Number.isInteger(r.stage)||r.stage<0||r.stage>5||!Array.isArray(r.dialog)||r.dialog.length<2||!Array.isArray(r.scenes)||r.scenes.length!==3||!r.book)throw Error('স্টুডিওর তথ্য অসম্পূর্ণ। আবার লোড করুন।');
      setState(r);setRatings(r.rating||{});
      // Repeat sessions never update the official day-completion gate or coach score.
      if(current){
        onStatusRef.current?.(r);
        if(action?.task==='speech')ctx.onClip?.({seconds:r.seconds});
        if(['a','b'].includes(action?.task))ctx.onClip?.({seconds:(action.spokenMs||0)/1000});
        if(action?.task==='both')ctx.onClip?.({seconds:action.seconds||0});
      }
      if(action?.task==='retry_speech')setHidden(true);
      if(action?.task==='restart')setHidden(false);
    }catch(e){if(alive.current)setError(!current&&/Complete the official Studio before replay/i.test(e.message||'')?'এই দিনের পুরোনো স্টুডিও রিপ্লে রেকর্ড নেই। নিচের প্রথম পাঠের রোল-প্লে আলাদাভাবে অনুশীলন করতে পারবেন।':e.message||'স্টুডিও সেভ হয়নি।');}
    finally{locked.current=false;if(alive.current)setBusy(false);}
  }
  useEffect(()=>{alive.current=true;send();return()=>{alive.current=false;};},[scope,current]); // stable mount per lesson and mode
  const stage=state?.stage??0;
  const total=criteria.reduce((sum,_,i)=>sum+Number(ratings[i]||0),0);
  const role=stage===2?'A':stage===3?'B':'both';
  const lines=state?.dialog||book?.dialogs?.[0]?.dialog||[];
  const ownLines=lines.filter((_,i)=>role==='both'||i%2===(role==='A'?0:1));
  const roleWords=ownLines.join(' ').trim().split(/\s+/).filter(Boolean).length;
  const roleMin=Math.max(3,Math.ceil(roleWords*.32));
  const speechWords=writingTarget(day).minWords;
  return <section className="ls-studio" aria-label="আজকের স্পিকিং স্টুডিও">
    <header className="st-header"><div><h2>স্পিকিং স্টুডিও</h2><p>দিন {day} · {l.title}</p></div><div className="st-target"><Mic size={20}/><strong>{minimum/60} মিনিট</strong><span>ন্যূনতম বক্তব্য</span></div></header>
    {!current&&<p className="st-success"><Check size={18}/> এই দিনটি আগে সম্পন্ন হয়েছে। এখন পুরো স্টুডিও আবার চর্চা করুন; আগের ফলাফল ও কোর্সের অগ্রগতি অপরিবর্তিত থাকবে।</p>}
    <LearningGuide title="স্টুডিও কীভাবে সম্পন্ন করবেন" steps={["দিনের শেখা সব ভাষা পড়ুন; ‘সব লুকান’ চাপুন।", "আজকের গল্পের বিষয়, চাংক, প্যাটার্ন ও অন্তত তিনটি নির্ধারিত মূল শব্দ ব্যবহার করে নোট ছাড়া অন্তত "+minimum/60+" মিনিট স্বাভাবিকভাবে বলুন এবং পুরো রেকর্ড শুনুন। তারপর নিজের বক্তব্যের সংক্ষিপ্ত ইংরেজি লিখিত রূপ দিন।","চারটি মানদণ্ডে নিজেকে ১–৫ নম্বর দিন।","ভূমিকা A ও B-তে নির্দিষ্ট সময়ে কথা বলুন; অন্য পক্ষের অডিও শুনুন। শেষে পুরো সংলাপ লুকিয়ে একবার রেকর্ড করে শুনুন।"]} unlock={current?"স্বমূল্যায়নে ১২/২০, সময়ভিত্তিক A/B কথোপকথন এবং সম্পূর্ণ সংলাপের রেকর্ড যাচাই হলে দিন সম্পন্ন হবে।":"পুনর্চর্চা এই সেশনে সম্পন্ন হবে; আগের কোর্স অগ্রগতি অপরিবর্তিত থাকবে।"} benefit="নোট ছাড়া কথা বলার দক্ষতা ও বাস্তব কথোপকথনের আত্মবিশ্বাস বাড়ে।"/>
    <ol className="st-steps">{stageNames.map((name,i)=><li key={name} data-done={stage>i} data-active={stage===i}><span>{stage>i?<Check size={16}/>:i+1}</span>{name}</li>)}</ol>
    <div className="st-revision-head"><div><h3><BookOpen size={21}/> দিনের পূর্ণ রিভিশন</h3>{hidden&&<p>রিভিশনের সব লেখা লুকানো আছে।</p>}</div><button type="button" className="st-secondary" disabled={active||busy} aria-expanded={!hidden} onClick={()=>{stopAudio();setHidden(h=>!h);}}>{hidden?<Eye size={18}/>:<EyeOff size={18}/>} {hidden?'সব দেখুন':'সব লুকান'}</button></div>
    {!hidden&&<><Revision ctx={ctx} scenes={state?.scenes||scenes||[]} book={state?.book||book} play={play}/><button type="button" className="st-primary" disabled={active||busy} onClick={()=>{stopAudio();setHidden(true);}}><EyeOff size={18}/> পড়া শেষ</button></>}
    {error&&<div className="m4-warning" role="alert">{error} <button type="button" className="st-secondary" onClick={()=>send()} disabled={busy||active}>আবার লোড</button></div>}
    {audio.error&&!hidden&&<p className="st-note">{audio.error} <button type="button" className="fp-link" onClick={audio.reload}>অডিও রিলোড</button></p>}
    {busy&&<p role="status" className="st-note">স্টুডিওর অগ্রগতি সেভ / লোড হচ্ছে…</p>}
    {state&&stage===0&&<article className="st-card st-action"><h3>নিজের বক্তব্য রেকর্ড করুন</h3><p>আজকের “{ctx.course.story?.title || l.title}” গল্পের মূল ঘটনা, শিক্ষা ও আপনার অভিজ্ঞতা নিয়ে নোট ছাড়া বলুন। আজকের চাংক, শেখা প্যাটার্ন এবং নির্ধারিত মূল শব্দ ব্যবহার করুন।</p>
      {!hidden&&<p className="st-note">প্রথমে রিভিশন পড়ে ‘সব লুকান’ চাপুন। তারপর রেকর্ড শুরু হবে।</p>}<div hidden={!hidden}><StudioRecorder minimum={minimum} maximum={minimum+60} requireText core={l.rows.map(r=>r.word)} minWords={speechWords} busy={busy} onActivity={setActive} onPass={ev=>send({task:'speech',notesHidden:true,...ev})}/></div>
      <small>রেকর্ডের সংকুচিত শব্দ-নমুনা সার্ভারে সময় ও শব্দের উপস্থিতি যাচাইয়ের জন্য পাঠানো হয়; মূল অডিও ডাটাবেজে রাখা হয় না।</small>
    </article>}
    {state&&stage>=1&&<p className="st-success"><Check size={19}/> বক্তব্যের রেকর্ড ও পুনরায় শোনা সম্পন্ন · {studioClock(state.seconds)}</p>}
    {state&&stage===1&&<article className="st-card st-action"><h3>নিজের বক্তব্য মূল্যায়ন করুন</h3><p>রেকর্ড শুনে নিজের দক্ষতা বিচার করুন। ১ = উন্নতি প্রয়োজন, ৩ = মোটামুটি, ৫ = স্পষ্ট ও স্বচ্ছন্দ।</p>
      {criteria.map((label,i)=><div className="st-rating" key={label}><span>{label}</span><div role="group" aria-label={label}>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-pressed={ratings[i]===n} onClick={()=>setRatings(r=>({...r,[i]:n}))} disabled={busy}>{n}</button>)}</div></div>)}
      <div className="st-rating-total"><strong>{total}/20</strong><span>পাস: ১২/২০</span></div>
      <div className="st-actions"><button type="button" className="st-primary" disabled={busy||total<12||criteria.some((_,i)=>!ratings[i])} onClick={()=>send({task:'rate',rating:ratings})}>মূল্যায়ন সেভ করুন</button><button type="button" className="st-secondary" disabled={busy} onClick={()=>send({task:'retry_speech'})}><RotateCcw size={17}/> আবার রেকর্ড</button></div>
    </article>}
    {state&&stage>=2&&stage<4&&<article className="st-card st-action">
      <h3>রোল-প্লে · ভূমিকা {role}</h3>
      <p>{role==='A'?'আপনি A-এর সংলাপ বলবেন। প্রতিটি A বাক্যের পর B-এর অডিও নিজে থেকে বাজবে।':'আপনি B-এর সংলাপ বলবেন। প্রতিটি A বাক্য অডিওতে বাজবে, তারপর আপনার উত্তর বলার সময় পাবেন।'}</p>
      <p>প্রতিটি নিজের বাক্যের জন্য নতুন রেকর্ড করতে হবে। রেকর্ডটি পুরো শুনে যাচাই না করলে পরের সংলাপ খুলবে না।</p>
      <TimedRolePlay key={role+':'+day+':'+current} lines={lines} role={role} audio={audio} busy={busy} onComplete={spokenMs=>send({task:role.toLowerCase(),timed:false,recorded:true,spokenMs})}/>
      {busy&&<p role="status" className="st-note">ভূমিকা সেভ হচ্ছে…</p>}
    </article>}
    {state&&stage===4&&<article className="st-card st-action">
      <h3>সম্পূর্ণ সংলাপ · মুখস্থ বলুন</h3>
      <p>এবার A ও B—দুই পক্ষের পুরো সংলাপ নিজে বলুন। সংলাপটি লুকানো থাকবে। রেকর্ড করে শুরু থেকে শেষ পর্যন্ত শুনলে ধাপ সম্পন্ন হবে।</p>
      <button type="button" className="st-secondary" disabled={active||busy} onClick={()=>setDialogHidden(v=>!v)}>{dialogHidden?'সংলাপ দেখুন':'সংলাপ লুকান'}</button>
      {!dialogHidden&&<><Dialog lines={lines} play={play}/><p className="st-note">রেকর্ড শুরু করার আগে সংলাপটি আবার লুকিয়ে নিন।</p></>}
      {dialogHidden&&<StudioRecorder minimum={roleMin} maximum={180} requireText={false} busy={busy} onActivity={setActive} onPass={ev=>send({task:'both',dialogHidden:true,...ev})}/>}
    </article>}
    {state&&stage===5&&<div className="st-complete"><Check size={26}/><div><h3>{current?'আজকের স্টুডিও সম্পন্ন':'স্টুডিও পুনর্চর্চা সম্পন্ন'}</h3><p>{current?'বক্তব্য, স্বমূল্যায়ন এবং তিনটি রোল-প্লে সেভ হয়েছে। নিচে ‘দিন সম্পন্ন করুন’ চাপুন।':'বক্তব্য, স্বমূল্যায়ন ও তিনটি রোল-প্লে আলাদা করে সেভ হয়েছে। আগের অর্জিত ফলাফল অক্ষুণ্ণ আছে।'}</p></div></div>}
    {!current&&state&&stage===5&&<button type="button" className="st-primary" disabled={busy||active} onClick={()=>{stopAudio();send({task:'restart'});}}><RotateCcw size={18}/> আবার শুরু</button>}
  </section>;
}
