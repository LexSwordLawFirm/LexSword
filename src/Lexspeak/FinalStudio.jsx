import React, { useRef, useState } from 'react';
import { Check, Eye, EyeOff, Mic } from 'lucide-react';
import { Hear } from './TeachingLesson';
import { PatternExamples } from './PatternLearning';
import TimedRolePlay from './TimedRolePlay';
import VoiceAnswer from './VoiceAnswer';
import { stopAudio } from './audioSession';
import { contexts } from './masteryModel';
import { normal } from './lexspeakCurriculum';
import { inspectStudioClip, studioClock, studioSeconds } from './studioRules';
import './studio.css';

const unique = (xs) => [...new Set(xs.filter(Boolean))];
const criteria = ['স্পষ্ট উচ্চারণ','সাবলীলতা','সঠিক বাক্য','শেখা শব্দ ও বিষয়বস্তু'];
export function SituationRevision({ ctx, scenes, book }) {
  if (!scenes?.length || !book) return null;
  const seenLines = new Set([
    ...ctx.l.rows.map(r=>r.en), ...ctx.course.examples.map(r=>r.en),
    ...ctx.course.dialogue.flatMap(d=>[...d.lines,d.model]),
    ctx.l.partner,ctx.l.model
  ].filter(Boolean).map(normal));
  const seenGlosses = new Set([...ctx.l.rows,...ctx.course.words].map(r=>normal(r.word)+'|'+r.meaning.trim()));
  const newLines = (lines) => unique(lines).filter(line=>{
    const k=normal(line); if(seenLines.has(k))return false; seenLines.add(k); return true;
  });
  const newWords = (words) => words.filter(([w,b])=>{
    const k=normal(w)+'|'+b.trim(); if(seenGlosses.has(k))return false; seenGlosses.add(k); return true;
  });
  return <section className="ls-teach">
    <h3>তিন পরিস্থিতিতে শেখা ভাষা</h3>
    {scenes.map((g,i)=>{
      const d=book.dialogs?.[i];
      const words=newWords(g.words||[]);
      // A dialogue is a complete conversational unit: keep its full sequence,
      // even when an individual line has already been heard in a different context.
      (d?.dialog||[]).forEach(line=>seenLines.add(normal(line)));
      const samples=newLines([...(g.lines||[]),...(g.chunks||[])]);
      const variants=newLines([...(d?.style||[]),...(d?.surprise||[])]);
      return <article className="ls-teach-card ls-teach-pattern ls-teach-situation" data-situation={i} key={i}>
        <h3>{contexts[i]}</h3><p>{g.task}</p><strong lang="en">{g.pattern}</strong>
        {!!words.length&&<div className="st-wordgrid">{words.map(([w,b],j)=><div key={j}><Hear text={w} speak={ctx.speak}/><span>{b}</span></div>)}</div>}
        {samples.map((line,j)=><Hear key={j} text={line} speak={ctx.speak}/>)}
        {!!d?.dialog?.length&&<><h4>সংলাপ</h4><div className="fp-chat">{d.dialog.map((line,j)=><div key={j} className={j%2?'fp-right':''}><b>{j%2?'B':'A'}</b><Hear text={line} speak={ctx.speak}/></div>)}</div>
          {d.meaning&&<p><b>সংলাপের বাংলা সূত্র:</b> {d.meaning}</p>}</>}
        {!!variants.length&&<><h4>পাল্টা প্রশ্ন ও ভদ্র ভাষা</h4>{variants.map((line,j)=><Hear key={j} text={line} speak={ctx.speak}/>)}</>}
      </article>;
    })}
    <article className="ls-teach-card ls-teach-vocab"><h3>শব্দপরিবার</h3><p>{book.family}</p>
      {book.tip && !ctx.l.patternExplanations.includes(book.tip) && <p>{book.tip}</p>}
      {!!book.stems?.length && <p>{book.stems.join(" · ")}</p>}
      {newLines([book.reply,book.follow,book.close]).map(line=><Hear key={line} text={line} speak={ctx.speak}/>)}
    </article>
  </section>;
}

function ReviewRecorder({ minimum, maximum, onPass, onStart, onStop, label, words, busy }) {
  const [error,setError]=useState(''), [checking,setChecking]=useState(false), [evidence,setEvidence]=useState(null);
  const [length,setLength]=useState(null), [transcript,setTranscript]=useState('');
  const [started,setStarted]=useState(null),[elapsed,setElapsed]=useState(0);
  React.useEffect(()=>{if(started===null)return;const id=setInterval(()=>setElapsed(Math.floor((Date.now()-started)/1000)),250);return()=>clearInterval(id);},[started]);
  const generation=useRef(0);
  const normalized=transcript.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]/g,' ').split(/\s+/);
  const missing=(words||[]).filter(w=>!normalized.includes(w.toLowerCase()));
  return <div className="st-record">
    <h4><Mic size={18}/> {label}</h4>
    <p>অন্তত <strong>{studioClock(minimum)}</strong> মিনিট:সেকেন্ড রেকর্ড করুন। তারপর শুরু থেকে শেষ পর্যন্ত শুনুন।</p>
    <fieldset disabled={busy}><VoiceAnswer recordOnly value={{}} onChange={()=>{}} maxRecordSeconds={maximum} minPlaybackRatio={0.98}
      onRecordStart={()=>{generation.current++;setEvidence(null);setChecking(false);setLength(null);setError('');setElapsed(0);setStarted(null);onStart?.();}}
      onRecordActive={()=>setStarted(Date.now())}
      onRecordEnd={()=>{setStarted(null);onStop?.();}}
      onRecordingComplete={clip=>setLength(clip.seconds)}
      onReviewed={async clip=>{
        const token=++generation.current;
        setChecking(true);setError('');setEvidence(null);
        try {
          const ev=await inspectStudioClip(clip.blob);
          if(token!==generation.current)return;
          setLength(ev.seconds);
          if(ev.seconds<minimum){setError('সময় পূর্ণ হয়নি। নতুন করে অন্তত '+studioClock(minimum)+' রেকর্ড করুন।');return;}
          setEvidence(ev);
        } catch(e){if(token===generation.current)setError(e.message||'রেকর্ড যাচাই করা যায়নি।');}
        finally{if(token===generation.current)setChecking(false);}
      }}/></fieldset>
    {started!==null&&<div className="st-duration"><progress max={minimum} value={Math.min(elapsed,minimum)}/><b>{studioClock(elapsed)} / {studioClock(minimum)} · {elapsed>=minimum?"সময় পূর্ণ":"বলতে থাকুন"}</b></div>}
    {length!=null && <div className="st-duration"><progress max={minimum} value={Math.min(length,minimum)}/><b>{studioClock(length)} / {studioClock(minimum)}</b></div>}
    {checking && <p role="status">রেকর্ডের সময় ও শব্দ যাচাই হচ্ছে…</p>}
    {error && <p className="m4-warning" role="alert">{error}</p>}
    {evidence && <>
      <p className="st-ok"><Check size={16}/> রেকর্ড শুনেছেন ও সময়ের লক্ষ্য পূরণ হয়েছে</p>
      <p>রেকর্ডে যা বলেছেন তার একটি সত্যনিষ্ঠ ইংরেজি অংশ লিখুন (ব্যক্তিগত তথ্য বাদ দিন)। {words?.length ? 'দিনের দশটি মূল শব্দ অন্তর্ভুক্ত করুন।' : 'নিজের বলা সংলাপটি লিখুন।'}</p>
      <textarea className="ls-textarea" value={transcript} maxLength={3000} onChange={e=>setTranscript(e.target.value)} rows={4}/>
      {!!missing.length && <p>এখনও মেলেনি: {missing.join(', ')}</p>}
      <button type="button" className="fp-pill" disabled={busy||!transcript.trim()||!!missing.length} onClick={()=>onPass({...evidence,text:transcript.trim()})}>রেকর্ড ও লেখা জমা দিন</button>
    </>}
  </div>;
}

export default function FinalStudio({ctx, scope, mastery, scenes, book, speed, onStatus}) {
  const { day, l, course, speak, onClip }=ctx;
  const target=studioSeconds(day);
  const [state,setState]=useState(null), [busy,setBusy]=useState(true), [error,setError]=useState('');
  const [hidden,setHidden]=useState(false), [recording,setRecording]=useState(false);
  const [ratings,setRatings]=useState({}), [practiced,setPracticed]=useState(false);
  const api=useRef(mastery);api.current=mastery;
  const live=useRef(true);
  const lock=useRef(false);
  async function send(action=null) {
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try {
      const r=await api.current(scope,7,{studio:action});
      if(!live.current)return;
      if(!r||!Number.isInteger(r.stage))throw Error('Invalid studio response');
      setState(r);onStatus(r);
      if(r.rating)setRatings(r.rating);
      if(action){setPracticed(false);if(action.task==='speech')onClip?.({seconds:r.seconds});}
    }catch(e){if(live.current)setError(e.message||'স্টুডিও সেভ হয়নি।');}
    finally{lock.current=false;if(live.current)setBusy(false);}
  }
  React.useEffect(()=>{live.current=true;send();return()=>{live.current=false;};},[scope]);
  const stage=state?.stage??0;
  const total=criteria.reduce((s,_,i)=>s+Number(ratings[i]||0),0);
  const roleLines=(state?.dialog||book?.dialogs?.[0]?.dialog||course.dialogue[0]?.lines||[]).filter(Boolean);
  const role=stage===2?'A':stage===3?'B':'both';
  const ownLines=roleLines.filter((_,i)=>role==='both'||i%2===(role==='A'?0:1));
  const roleMin=Math.max(3,Math.ceil(ownLines.join(' ').split(/\s+/).length*.32));
  const recordingProps={onStart:()=>setRecording(true),onStop:()=>setRecording(false),busy};
  return <section className="fp ls-studio">
    <div className="st-header"><div><h2>আজকের স্পিকিং স্টুডিও</h2><p>দিন {day} · {l.title}</p></div><strong>{studioClock(target)}</strong></div>
    <div className="st-progress">{['রিভিশন','বক্তব্য','মূল্যায়ন','A','B','সম্পূর্ণ'].map((label,i)=><span key={label} data-done={i===0?(hidden||stage>0):stage>=i}>{(i===0?(hidden||stage>0):stage>=i)&&<Check size={14}/>} {label}</span>)}</div>
    <article className="ls-teach-card ls-teach-pattern">
      <div className="st-row"><h3>১. দিনের পূর্ণ রিভিশন</h3><button className="st-toggle" type="button" disabled={recording||busy} onClick={()=>{stopAudio();setHidden(!hidden);}} aria-expanded={!hidden}>{hidden?<Eye size={17}/>:<EyeOff size={17}/>} {hidden?'সব দেখুন':'সব লুকান'}</button></div>
      <div hidden={hidden}><p>সব শব্দ, বাক্য, গঠন ও সংলাপ পড়ুন ও শুনুন। প্রস্তুত হলে সব লুকান।</p><PatternExamples day={ctx.day} speak={ctx.speak}/><SituationRevision ctx={ctx} scenes={state?.scenes||scenes} book={state?.book||book}/></div>
      {hidden&&<p>রিভিশন লুকানো হয়েছে। স্মৃতি থেকে বলুন।</p>}
    </article>
    {error&&<p className="m4-warning" role="alert">{error} <button type="button" className="fp-link" disabled={busy} onClick={()=>send()}>অগ্রগতি আবার লোড করুন</button></p>}
    {busy&&<p role="status">সার্ভারে যাচাই হচ্ছে…</p>}
    {state&&stage===0&&<article hidden={!hidden} className="ls-teach-card ls-teach-vocab"><h3>২. নোট ছাড়া একটানা ইংরেজিতে বলুন</h3>
      <p>আজকের গঠন ও শব্দ দিয়ে নিজের বাক্য তৈরি করুন। অন্তত {target/60} মিনিট একটানা বলুন।</p>
      <small>অডিওর নিম্নমানের একটি অনুলিপি সময় ও শব্দ যাচাইয়ের জন্য সার্ভারে পাঠানো হবে; সেটি ডাটাবেজে রাখা হবে না।</small>
      <ReviewRecorder minimum={target} maximum={target+60} label="বক্তব্য রেকর্ড করুন" words={l.rows.map(r=>r.word)} {...recordingProps} onPass={ev=>send({task:'speech',...ev})}/>
    </article>}
    {stage>0&&<p className="st-ok"><Check size={16}/> বক্তব্য · {studioClock(state.seconds)} · রেকর্ড ও পুনরায় শোনা সম্পন্ন</p>}
    {stage===1&&<article className="ls-teach-card ls-teach-example"><h3>৩. নিজের বক্তব্য মূল্যায়ন করুন</h3><p>১ = উন্নতি প্রয়োজন, ৩ = মোটামুটি, ৫ = স্পষ্ট ও স্বচ্ছন্দ।</p>
      {criteria.map((c,i)=><label key={c} className="st-rate"><span>{c}</span><select value={ratings[i]||0} onChange={e=>setRatings(r=>({...r,[i]:Number(e.target.value)}))}>{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n||'বাছুন'}</option>)}</select></label>)}
      <b>{total}/20 · অন্তত ১২</b><button type="button" className="fp-pill" disabled={busy||total<12||criteria.some((_,i)=>!ratings[i])} onClick={()=>send({task:'rate',rating:ratings})}>মূল্যায়ন জমা দিন</button>
    </article>}
    {stage>=2&&<article className="ls-teach-card ls-teach-dialog"><h3>৪. তিনভাবে রোল-প্লে</h3>
      {stage>=3&&<p className="st-ok"><Check size={16}/> A সম্পন্ন</p>}
      {stage>=4&&<p className="st-ok"><Check size={16}/> B সম্পন্ন</p>}
      {stage===5?<p className="st-ok"><Check size={16}/> সম্পূর্ণ সংলাপ সম্পন্ন</p>:<>
        {role!=='both'&&<TimedRolePlay key={role} requiredRole={role} lines={roleLines} speak={speak} speed={speed} onComplete={()=>setPracticed(true)}/>}
        {(practiced||role==='both')&&<><h4>{role==='both'?'দুই ভূমিকায় সম্পূর্ণ সংলাপ বলুন':'নিজের '+role+' ভূমিকাটি আবার রেকর্ড করুন'}</h4>
          <div className="fp-chat">{ownLines.map((line,i)=><div key={i}><b>{role==='both'?(i%2?'B':'A'):role}</b><span lang="en">{line}</span></div>)}</div>
          <ReviewRecorder key={role} minimum={roleMin} maximum={180} label="সংলাপ রেকর্ড করুন" {...recordingProps} onPass={ev=>send({task:role.toLowerCase(),...ev})}/>
        </>}
      </>}
    </article>}
    {stage===5&&<p className="st-ok"><Check size={18}/> আজকের স্টুডিও সম্পন্ন। নিচে দিন সম্পন্ন করুন।</p>}
    <small>সময় ও শব্দের উপস্থিতি যাচাই হয়; উচ্চারণ ও বিষয়বস্তুর মূল্যায়ন নিজের।</small>
  </section>;
}
