import LearningGuide from "./LearningGuide";
import React, {useEffect,useRef,useState} from 'react';
import {BookOpen,Check,Eye,EyeOff,Mic,Volume2,RotateCcw} from 'lucide-react';
import {stopAudio} from './audioSession';
import {useSituationAudio} from './situationAudio';
import StudioRecorder from './StudioRecorder';
import {studioSeconds,studioClock} from './studioRules';
import './studio.css';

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
function Revision({ctx,scenes,book,play}) {
  const {l,course,speak}=ctx;
  const words=unique([...l.rows,...course.words],r=>r.word.toLowerCase()+'|'+r.meaning).map(r=>[r.word,r.meaning]);
  const examples=unique([...l.rows,...course.examples,...(course.bridge?[course.bridge]:[])],r=>r.en.trim().toLowerCase());
  const otherPatterns=unique(course.examples.filter(r=>r.pattern&&!l.patterns.includes(r.pattern)),r=>r.pattern);
  const extra=strings([l.cue,l.partner,l.model,course.scene?.reply,course.scene?.follow,course.scene?.close,...(Array.isArray(l.chunks)?l.chunks.filter(t=>!l.patterns.includes(t)):[])]);
  return <div className="st-revision">
    <section className="st-card">
      <h4>বাক্যের প্যাটার্ন</h4><p>{l.rule}</p>
      <div className="st-pattern-grid">{l.patterns.map((p,i)=><div key={i} className="st-pattern"><strong lang="en">{p}</strong><p>{l.patternExplanations?.[i]}</p>{l.rows.filter(r=>r.p===i).map(r=><Line key={r.en} text={r.en} meaning={r.bn} play={speak}/>)}</div>)}
      {otherPatterns.map(r=><div className="st-pattern" key={r.pattern}><strong lang="en">{r.pattern}</strong></div>)}</div>
    </section>
    <section className="st-card"><h4>শেখা বাক্য ও উদাহরণ</h4><div className="st-list">{examples.map(r=><Line key={r.en} text={r.en} meaning={r.bn} play={speak}/>)}</div></section>
    <section className="st-card"><h4>শেখা শব্দ</h4><p>বক্তব্যে আজকের প্রথম দশটি মূল শব্দ অবশ্যই ব্যবহার করুন।</p><Words items={words} play={speak}/></section>
    <section className="st-card"><h4>ব্যবহারের পার্থক্য ও কথোপকথন</h4>{course.contrast&&<><Line text={course.contrast[0]} play={speak}/><Line text={course.contrast[1]} play={speak}/><p>{course.contrast[2]}</p></>}
      {course.dialogue.map((d,i)=><div key={i} className="st-dialog-section"><h5>{d.role||'সংলাপ'}</h5><Dialog lines={d.lines} play={speak}/>{d.model&&<Line text={d.model} play={speak}/>}</div>)}
      {extra.map(t=><Line key={t} text={t} play={speak}/>)}
    </section>
    {scenes.map((g,i)=>{const d=book?.dialogs?.[i];return <section className="st-card" key={i}>
      <h4>{contexts[i]||'পরিস্থিতি'}</h4><div className="st-pattern"><strong lang="en">{g.pattern}</strong><p>{g.task}</p></div>
      {(g.lines||[]).map((t,j)=><Line key={j} text={t} play={play}/>)}
      <h5>শব্দ ও চাংক</h5><Words items={g.words||[]} play={play}/>{(g.chunks||[]).map(t=><Line key={t} text={t} play={play}/>)}
      {!!d?.dialog?.length&&<><h5>সংলাপ</h5><Dialog lines={d.dialog} play={play}/>{d.meaning&&<p>{d.meaning}</p>}</>}
      {strings([...(d?.style||[]),...(d?.surprise||[])]).map(t=><Line key={t} text={t} play={play}/>)}
    </section>;})}
    {!!book&&<section className="st-card"><h4>শব্দপরিবার ও বাড়তি ভাষা</h4><p>{book.family}</p><p>{book.tip}</p>{strings([...(book.stems||[]),book.reply,book.follow,book.close]).map(t=><Line key={t} text={t} play={play}/>)}</section>}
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
  const [hidden,setHidden]=useState(false),[active,setActive]=useState(false),[ratings,setRatings]=useState({});
  const api=useRef(mastery);api.current=mastery;
  const onStatusRef=useRef(onStatus);onStatusRef.current=onStatus;
  const alive=useRef(false),locked=useRef(false);
  const audio=useSituationAudio(day,speed);
  const play=t=>audio.ready?audio.play(t):ctx.speak(t);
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
        if(['a','b','both'].includes(action?.task))ctx.onClip?.({seconds:action.seconds});
      }
      if(action?.task==='retry_speech')setHidden(true);
      if(action?.task==='restart')setHidden(false);
    }catch(e){if(alive.current)setError(e.message||'স্টুডিও সেভ হয়নি।');}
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
  const speechWords=Math.max(10,day===180?60:day>120?30:day>60?16:8);
  return <section className="ls-studio" aria-label="আজকের স্পিকিং স্টুডিও">
    <header className="st-header"><div><h2>স্পিকিং স্টুডিও</h2><p>দিন {day} · {l.title}</p></div><div className="st-target"><Mic size={20}/><strong>{minimum/60} মিনিট</strong><span>ন্যূনতম বক্তব্য</span></div></header>
    {!current&&<p className="st-success"><Check size={18}/> এই দিনটি আগে সম্পন্ন হয়েছে। এখন পুরো স্টুডিও আবার চর্চা করুন; আগের ফলাফল ও কোর্সের অগ্রগতি অপরিবর্তিত থাকবে।</p>}
    <LearningGuide title="স্টুডিও কীভাবে সম্পন্ন করবেন" steps={["দিনের শেখা সব ভাষা পড়ুন; ‘সব লুকান’ চাপুন।", "আজকের দশটি মূল শব্দ ব্যবহার করে অন্তত "+minimum/60+" মিনিট বলুন। পুরো রেকর্ড শুনে বলা অংশ লিখুন।","চারটি মানদণ্ডে নিজেকে ১–৫ নম্বর দিন।","A, B ও সম্পূর্ণ সংলাপ আলাদা রেকর্ডে শেষ করুন।"]} unlock={current?"স্বমূল্যায়নে ১২/২০ এবং তিনটি রোল-প্লে যাচাই হলে দিন সম্পন্ন করার বাটন ব্যবহার করুন।":"পুনর্চর্চা আলাদাভাবে সেভ হবে; আগের ফল অক্ষুণ্ণ থাকবে।"} benefit="নোট ছাড়া কথা বলার দক্ষতা ও বাস্তব কথোপকথনের আত্মবিশ্বাস বাড়ে।"/>
    <ol className="st-steps">{stageNames.map((name,i)=><li key={name} data-done={stage>i} data-active={stage===i}><span>{stage>i?<Check size={16}/>:i+1}</span>{name}</li>)}</ol>
    <div className="st-revision-head"><div><h3><BookOpen size={21}/> দিনের পূর্ণ রিভিশন</h3><p>{hidden?'রিভিশনের সব লেখা লুকানো আছে।':'বক্তব্য দেওয়ার আগে শেখা সব বাক্য, শব্দ, প্যাটার্ন ও চাংক আবার পড়ে নিন।'}</p></div><button type="button" className="st-secondary" disabled={active||busy} aria-expanded={!hidden} onClick={()=>{stopAudio();setHidden(h=>!h);}}>{hidden?<Eye size={18}/>:<EyeOff size={18}/>} {hidden?'সব দেখুন':'সব লুকান'}</button></div>
    {!hidden&&<><Revision ctx={ctx} scenes={state?.scenes||scenes||[]} book={state?.book||book} play={play}/><button type="button" className="st-primary" disabled={active||busy} onClick={()=>{stopAudio();setHidden(true);}}><EyeOff size={18}/> পড়া শেষ · সব লুকান</button></>}
    {error&&<div className="m4-warning" role="alert">{error} <button type="button" className="st-secondary" onClick={()=>send()} disabled={busy||active}>অগ্রগতি আবার লোড করুন</button></div>}
    {audio.error&&!hidden&&<p className="st-note">{audio.error} <button type="button" className="fp-link" onClick={audio.reload}>অডিও আবার লোড করুন</button></p>}
    {busy&&<p role="status" className="st-note">স্টুডিওর অগ্রগতি সেভ / লোড হচ্ছে…</p>}
    {state&&stage===0&&<article className="st-card st-action"><h3>নিজের বক্তব্য রেকর্ড করুন</h3><p>আজকের শেখা প্যাটার্ন, বাক্য ও শব্দ ব্যবহার করে নোট ছাড়া নিজের মতো ইংরেজিতে অন্তত <b>{minimum/60} মিনিট</b> একটানা বলুন। মুখস্থ পড়ার পরিবর্তে নিজের বাক্য তৈরি করুন।</p>
      {!hidden&&<p className="st-note">প্রথমে রিভিশন পড়ে ‘সব লুকান’ চাপুন। তারপর রেকর্ড শুরু হবে।</p>}<div hidden={!hidden}><StudioRecorder minimum={minimum} maximum={minimum+60} requireText core={l.rows.map(r=>r.word)} minWords={speechWords} busy={busy} onActivity={setActive} onPass={ev=>send({task:'speech',notesHidden:true,...ev})}/></div>
      <small>রেকর্ডের সংকুচিত শব্দ-নমুনা সার্ভারে সময় ও শব্দের উপস্থিতি যাচাইয়ের জন্য পাঠানো হয়; মূল অডিও ডাটাবেজে রাখা হয় না।</small>
    </article>}
    {state&&stage>=1&&<p className="st-success"><Check size={19}/> বক্তব্যের রেকর্ড ও পুনরায় শোনা সম্পন্ন · {studioClock(state.seconds)}</p>}
    {state&&stage===1&&<article className="st-card st-action"><h3>নিজের বক্তব্য মূল্যায়ন করুন</h3><p>রেকর্ড শুনে নিজের দক্ষতা বিচার করুন। ১ = উন্নতি প্রয়োজন, ৩ = মোটামুটি, ৫ = স্পষ্ট ও স্বচ্ছন্দ।</p>
      {criteria.map((label,i)=><div className="st-rating" key={label}><span>{label}</span><div role="group" aria-label={label}>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-pressed={ratings[i]===n} onClick={()=>setRatings(r=>({...r,[i]:n}))} disabled={busy}>{n}</button>)}</div></div>)}
      <div className="st-rating-total"><strong>{total}/20</strong><span>পাস: ১২/২০</span></div>
      <div className="st-actions"><button type="button" className="st-primary" disabled={busy||total<12||criteria.some((_,i)=>!ratings[i])} onClick={()=>send({task:'rate',rating:ratings})}>মূল্যায়ন সেভ করুন</button><button type="button" className="st-secondary" disabled={busy} onClick={()=>send({task:'retry_speech'})}><RotateCcw size={17}/> আবার বক্তব্য রেকর্ড করুন</button></div>
    </article>}
    {state&&stage>=2&&stage<5&&<article className="st-card st-action"><h3>{role==='both'?'সম্পূর্ণ রোল-প্লে':'রোল-প্লে · '+role+'-এর ভূমিকা'}</h3><p>{role==='both'?'A ও B দুজনের ভূমিকায় সম্পূর্ণ সংলাপটি শুরু থেকে শেষ পর্যন্ত বলুন।':'সংলাপটি পড়ে নিন। অন্য পক্ষের লাইনটি সংকেত হিসেবে দেখে নিজের '+role+'-এর সব লাইন ক্রমানুসারে বলুন।'}</p>
      <LearningGuide compact steps={[role==="both"?"A ও B উভয়ের কথা বলুন।":"শুধু "+role+"-এর সব কথা ক্রমানুসারে বলুন।","অন্তত "+roleMin+" সেকেন্ড রেকর্ড করে পুরোটা শুনুন।", ...(role==="both"?["নিজের বলা অংশ ইংরেজিতে লিখুন।"]:[])]} unlock="রেকর্ড যাচাই ও সেভ হলে পরের অংশ খুলবে।" benefit="কথোপকথনে পালা বদল ও স্বাভাবিক উত্তর দেওয়ার অভ্যাস হয়."/><Dialog lines={lines} own={role} play={active?null:play}/>
      <StudioRecorder key={role} minimum={roleMin} maximum={180} requireText={role==='both'} minWords={Math.max(day<=10?2:day<=60?4:6,Math.ceil(roleWords*.5))} busy={busy} onActivity={setActive} onPass={ev=>send({task:role.toLowerCase(),...ev})}/>
    </article>}
    {state&&stage===5&&<div className="st-complete"><Check size={26}/><div><h3>{current?'আজকের স্টুডিও সম্পন্ন':'স্টুডিও পুনর্চর্চা সম্পন্ন'}</h3><p>{current?'বক্তব্য, স্বমূল্যায়ন এবং তিনটি রোল-প্লে সেভ হয়েছে। নিচে ‘দিন সম্পন্ন করুন’ চাপুন।':'বক্তব্য, স্বমূল্যায়ন ও তিনটি রোল-প্লে আলাদা করে সেভ হয়েছে। আগের অর্জিত ফলাফল অক্ষুণ্ণ আছে।'}</p></div></div>}
    {!current&&state&&stage===5&&<button type="button" className="st-primary" disabled={busy||active} onClick={()=>{stopAudio();send({task:'restart'});}}><RotateCcw size={18}/> আবার স্টুডিও শুরু করুন</button>}
  </section>;
}
