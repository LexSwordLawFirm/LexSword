import {GrammarField} from "./GrammarField";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Mic, Volume2, ArrowRight } from 'lucide-react';
import { patternLesson, patternTaskState } from './patternLearning';
import { audioEvidence } from './recording';
import { stopAudio } from './audioSession';
import VoiceAnswer from './VoiceAnswer';
import './patternLearning.css';

const explain = e=>{
  const m=e?.message||'';
  if(/schema cache|lexspeak_learning_v2/i.test(m))return 'নতুন প্যাটার্ন শেখার SQL আপডেট চালিয়ে পাঠটি আবার খুলুন।';
  if(/another recording|out of order|progress changed|Open the current first step/i.test(m))return 'সার্ভারের অগ্রগতির সঙ্গে মিলছে না। আবার লোড করুন।';
  if(/Reload recorded work|Mastery tasks pending/i.test(m))return 'পুরোনো বাধ্যতামূলক চর্চার যাচাইয়ে সমস্যা হচ্ছে।';
  if(/pattern progress mismatch|কারিকুলাম মেলেনি/i.test(m))return 'সার্ভারের পাঠ ও ওয়েবসাইটের নতুন সংস্করণ মিলছে না।';
  if(/too short|too quiet|silent|length/i.test(m))return 'স্বাভাবিক কণ্ঠে সম্পূর্ণ বাক্য বলে আবার রেকর্ড করুন।';
  if(/fresh recording/i.test(m))return 'এই শব্দ দিয়ে নতুন করে রেকর্ড করুন।';
  return m||'রেকর্ড সেভ হয়নি। আবার চেষ্টা করুন।';
};
const bn = n => String(n).replace(/\d/g,i=>'০১২৩৪৫৬৭৮৯'[i]);
function Hear({speak,text}) {
  const [problem,setProblem]=useState(false);
  return <span className="pl-hear"><button type="button" className="fp-hear ls-teach-audio" onClick={()=>{
    setProblem(false);speak(text,undefined,()=>setProblem(true),undefined,true);
  }}><span lang="en">{text}</span><Volume2 size={17} aria-hidden="true"/></button>{problem&&<small role="alert">অডিও চালানো যায়নি। আবার চেষ্টা করুন।</small>}</span>;
}
export function PatternExamples({day,speak}) {
  const course=useMemo(()=>patternLesson(day),[day]);
  return <div className="pl-examples">
    {course.groups.map((g,p)=><article key={p} className="pl-card">
      <h3>প্যাটার্ন {bn(p+1)}: <span lang="en">{g.pattern}</span></h3>
      <p className="pl-rule">{g.hint}</p>
      <ol className="pl-lines">{g.examples.map((r,i)=><li key={i}><Hear text={r.en} speak={speak}/><span>{r.bn}</span></li>)}</ol>
    </article>)}
    <article className="pl-card"><h3>শব্দ ও অর্থ</h3><div className="pl-vocab">{course.words.map(r=><div key={r.word}><Hear text={r.word} speak={speak}/><span>{r.meaning}</span></div>)}</div></article>
  </div>;
}

// Existing completed lessons may be read again without touching their saved result.
export default function PatternLearning({ctx,scope,request,current,onStatus,onReady}) {
  const course=useMemo(()=>patternLesson(ctx.day),[ctx.day]);
  const total=course.exercises.length;
  const [remote,setRemote]=useState(null),[busy,setBusy]=useState(current),[error,setError]=useState(''),[technical,setTechnical]=useState('');
  const [show,setShow]=useState(null),[confirmed,setConfirmed]=useState(null);
  const lifetime=useRef(0), locked=useRef(false), position=useRef(0);
  const statusRef=useRef(onStatus), readyRef=useRef(onReady);
  statusRef.current=onStatus;readyRef.current=onReady;
  position.current=remote?.completed||0;
  const active=current ? (show??remote?.completed??0) : total;
  const done=current && remote?.completed===total;
  const clearError=()=>{setError('');setTechnical('');};
  const reportError=e=>{
    setError(explain(e));
    setTechnical([e?.code,e?.message].filter(Boolean).join(' · '));
  };
  function validate(r) {
    if(!r||!Number.isInteger(r.completed)||r.completed<0||r.completed>total||r.total!==total)throw new Error('পাঠের সেভ করা অগ্রগতি ও কারিকুলাম মেলেনি।');
    return r;
  }
  async function load() {
    const token=lifetime.current;
    if(locked.current)return;
    locked.current=true;setBusy(true);clearError();
    try {
      const r=validate(await request(scope,0,{learning:null}));
      if(token===lifetime.current){setRemote(r);setShow(null);setConfirmed(null);}
    }catch(e){if(token===lifetime.current)reportError(e);}
    finally{if(token===lifetime.current){locked.current=false;setBusy(false);}}
  }
  useEffect(()=>{
    lifetime.current++;locked.current=false;
    if(current){setRemote(null);setShow(null);setConfirmed(null);load();}
    return ()=>{lifetime.current++;locked.current=false;stopAudio();};
  },[scope,current]);
  useEffect(()=>{
    if(!current)return;
    statusRef.current({step:0,ready:done,label:done?'সব প্যাটার্নের রেকর্ড সম্পন্ন':error?'রেকর্ডের অগ্রগতি যাচাই করা যায়নি — আবার লোড করুন।':remote?'নিজের বাক্য · '+bn(remote.completed)+'/'+bn(total):'রেকর্ডের অগ্রগতি লোড হচ্ছে…'});
    if(done)readyRef.current?.();
  },[current,done,remote?.completed,total,error]);
  async function accept(clip,index) {
    if(locked.current || !current || index!==position.current) return;
    const token=lifetime.current;
    locked.current=true;setBusy(true);clearError();
    try {
      const pcm=await audioEvidence(clip.blob);
      if(token!==lifetime.current)return;
      const r=validate(await request(scope,0,{learning:{index,pcm,reviewed:true}}));
      if(token!==lifetime.current)return;
      if(r.completed!==index+1)throw new Error('অগ্রগতি অন্য ট্যাবে বদলেছে। পুনরায় লোড করুন।');
      position.current=r.completed;
      setRemote(r);setShow(index);setConfirmed(index);
      ctx.onClip?.(clip);
    }catch(e){
      if(token===lifetime.current)reportError(e);
    }finally{if(token===lifetime.current){locked.current=false;setBusy(false);}}
  }

  return <section className="pl-lesson">
    <PatternExamples day={ctx.day} speak={ctx.speak}/>
    <article className="pl-card pl-practice" aria-label="নিজের বাক্য তৈরি">
      <header className="pl-progress">
        <div>
          <h3>নিজের বাক্য তৈরি করুন</h3>
          <p>প্রতিটি প্যাটার্নের নিচের তিনটি শব্দ আলাদাভাবে ব্যবহার করে তিনটি নিজের বাক্য বলুন। সম্পূর্ণ রেকর্ড শুনে সেভ হলে পরের শব্দ দিয়ে বাক্য বলার সুযোগ খুলবে।</p>
        </div>
        {current&&<strong>{remote?bn(remote.completed):'—'}/{bn(total)}</strong>}
      </header>
      {current&&<progress value={remote?.completed||0} max={total} aria-label="রেকর্ডের অগ্রগতি"/>}
      {current&&error&&<div className="m4-warning pl-error" role="alert">
        <p>{error}</p>
        <button type="button" className="ls-secondary" onClick={load} disabled={busy}>অগ্রগতি আবার লোড করুন</button>
        {technical&&<details><summary>সার্ভারের ত্রুটির বিস্তারিত</summary><p className="pl-technical" lang="en">{technical}</p></details>}
      </div>}
      {current&&!remote&&!error&&<p role="status">রেকর্ডের অগ্রগতি লোড হচ্ছে… শব্দগুলো এখনই পড়তে ও শুনতে পারবেন।</p>}
      {current&&!remote&&<p className="pl-pending">নিচে সব শব্দ ও অর্থ দেওয়া আছে। সার্ভার অগ্রগতি নিশ্চিত করলে রেকর্ডের বাটন খুলবে।</p>}
      {!current&&<p>আগের পাঠের শব্দগুলো দিয়ে আবার নিজের বাক্য বানিয়ে চর্চা করুন।</p>}
      {course.groups.map((g,p)=><section className="pl-group" key={p}>
        <h4>প্যাটার্ন {bn(p+1)}: <span lang="en">{g.pattern}</span></h4>
        <p className="pl-cue-instruction">এই প্যাটার্নে ব্যবহার করার জন্য তিনটি শব্দ</p>
        {g.cues.map((cue,i)=>{
          const index=p*3+i,taskState=patternTaskState(current,remote,index,active);
          const finished=taskState==='finished',available=taskState==='active';
          return <div key={index} className={'pl-task pl-'+taskState}>
            <div className="pl-taskhead">
              <div className="pl-cue-word">
                <span className="pl-cue-number">{bn(i+1)}.</span>
                <Hear text={cue.word} speak={ctx.speak}/>
                <span className="pl-cue-meaning">{cue.meaning}</span>
              </div>
              {current&&remote&&<span>{finished?<><Check size={16}/> সম্পন্ন</>:available?<><Mic size={16}/> এখন বলুন</>:<><Lock size={15}/> লক</>}</span>}
            </div>
            {finished&&confirmed===index&&<div className="pl-done" role="status"><b>✓ রেকর্ড সম্পূর্ণ শুনেছেন ও সেভ হয়েছে।</b>{remote.completed<total&&<button type="button" className="ls-primary" onClick={()=>{setConfirmed(null);setShow(null);}}>পরের বাক্য <ArrowRight size={16}/></button>}</div>}
            {available&&<div className="pl-activecontent">
              <p><b lang="en">{g.pattern}</b> · <b lang="en">{cue.word}</b> দিয়ে নিজের বাক্য বলুন।</p>
              <details><summary>প্রয়োজনে নমুনা দেখুন</summary><Hear text={cue.model} speak={ctx.speak}/><p>নমুনার পরিস্থিতি বা তথ্য বদলে নিজের মতো বলুন।</p></details>
              <fieldset disabled={busy}><VoiceAnswer key={index} recordOnly value={{}} onChange={()=>{}} minPlaybackRatio={0.995} maxRecordSeconds={60}
                onRecordStart={clearError} onReviewed={clip=>accept(clip,index)}/></fieldset>
              {busy&&<p role="status">রেকর্ড যাচাই ও সেভ হচ্ছে…</p>}
            </div>}
          </div>;
        })}
      </section>)}
      {done&&<p className="ls-correct-box" role="status"><Check size={18}/> সব {bn(total)}টি বাক্য রেকর্ড ও শোনা সম্পন্ন। নিচের বাটন দিয়ে পরের ধাপে যান।</p>}
    </article>
  </section>;
}

// Extra examples on three-pattern days recur in later activities. These short
// exercises are deliberately practice-only (the installed v3 question keys are immutable).
export function PatternRecap({day,step,speak}) {
  const source=step===1?Math.max(1,day-1):day;
  const examples=useMemo(()=>patternLesson(source).groups.flatMap(g=>g.examples.filter(r=>r.supplemental)),[source]);
  if(!examples.length||step<1||step>6)return null;
  return <details className="pl-card pl-recap" key={source+'-'+step}>
    <summary>শেখা বাড়তি উদাহরণ থেকে পুনর্চর্চা · দিন {bn(source)}</summary>
    <p>শুধু শেখা বাক্য ও শব্দ। এই বাড়তি চর্চা মূল পরীক্ষার নম্বর বদলাবে না।</p>
    {examples.map((r,i)=><RecapItem key={r.en} row={r} {...{i,step,speak,examples}}/>)}
  </details>;
}
function RecapItem({row:r,step,speak,examples,i}) {
  const [value,setValue]=useState(''),[checked,setChecked]=useState(false);
  const clean=t=>String(t||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
  const choice=step===4||step===6;
  const answer=step===1||step===3?r.word:r.en;
  const gap=r.en.replace(new RegExp('\\b'+r.word+'\\b','i'),'____');
  const alternatives=[r.en,examples[(i+1)%examples.length].en,examples[(i+2)%examples.length].en];
  const options=alternatives.slice(i%3).concat(alternatives.slice(0,i%3));
  const correct=clean(answer)===clean(value);
  return <div className="pl-recapitem">
    {step===2?<><Hear text={r.en} speak={speak}/><p>{r.bn}</p><VoiceAnswer recordOnly value={{}} onChange={()=>{}} minPlaybackRatio={0.995} onReviewed={()=>setChecked(true)}/>{checked&&<p className="ls-correct-box">✓ রেকর্ড সম্পূর্ণ শুনেছেন।</p>}</>:
      <><p><b>{step===1?r.meaning:step===3?gap:r.bn}</b></p>{step===3&&<p>{r.bn}</p>}
      {choice?<div className="pl-options">{options.map(t=><button type="button" key={t} className={'ls-option '+(value===t?'is-selected':'')} onClick={()=>{setValue(t);setChecked(true);}}>{t}</button>)}</div>:<>
        <GrammarField className="ls-input" aria-label="ইংরেজি উত্তর" grammarEnabled={step!==1&&step!==3&&!correct} value={value} lang="en" onChange={e=>{setValue(e.target.value);setChecked(false);}}/>
        <button type="button" className="ls-secondary" disabled={!value.trim()} onClick={()=>setChecked(true)}>মিলিয়ে দেখুন</button></>}
      {checked&&<p className={correct?'ls-correct-box':'ls-error-box'}>{correct?'✓ সঠিক':'নমুনা: '+answer}</p>}</>}
  </div>;
}
