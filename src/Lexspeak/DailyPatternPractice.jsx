import React,{useMemo,useState} from 'react';
import {Volume2} from 'lucide-react';
import {practicePatterns} from './patternPractice';
import VoiceAnswer from './VoiceAnswer';
import './dailyPatternPractice.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const normal=s=>String(s||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();

// The learner explicitly presses a listening control for new sentences. Existing
// custom audio wins; the existing device voice is allowed when no clip exists.
export function PatternHear({text,speak}) {
  const [failed,setFailed]=useState(false);
  return <span className="dpp-hear"><button type="button" className="ls-secondary" onClick={()=>{setFailed(false);speak?.(text,undefined,()=>setFailed(true),undefined,true);}} aria-label={'শুনুন: '+text}><Volume2 size={16}/> শুনুন</button>{failed&&<small role="alert">অডিও চালু হয়নি। ইংরেজি ডিভাইস কণ্ঠ বা ব্রাউজারের সাউন্ড সেটিংস পরীক্ষা করুন।</small>}</span>;
}

function Example({row,speak}) {
  return <div className="dpp-example"><div><strong lang="en">{row.example}</strong><p>{row.translationBn}</p></div><PatternHear text={row.example} speak={speak}/></div>;
}
function CardHeading({p,i}) {
  return <><small className="dpp-number">প্যাটার্ন {bn(i+1)}</small><h3 lang="en">{p.displayPattern}</h3></>;
}
function LearnCard({p,i,speak}) {
  return <article className="ls-exercise-card dpp-card">
    {p.displayPattern===p.formula?<small className="dpp-number">প্যাটার্ন {bn(i+1)}</small>:<CardHeading {...{p,i}}/>}
    <div className="dpp-block"><h4>কখন বলবেন?</h4><p>{p.trigger}</p></div>
    <div className="dpp-block dpp-formula"><h4>সহজ ফর্মুলা</h4><p>{p.formula}</p></div>
    <div className="dpp-block"><h4>৩টি উদাহরণ</h4>{p.examples.map(r=><Example key={r.example} row={r} speak={speak}/>)}</div>
    <div className="dpp-block"><h4>এখনই বলুন · ৩টি ইঙ্গিত</h4>
      {(p.drillFrame.prefix||p.drillFrame.suffix)&&<p className="dpp-frame" lang="en">{p.drillFrame.prefix} <b>____</b> {p.drillFrame.suffix}</p>}
      <div className="dpp-chunks">{p.drillWords.map(r=><details key={r.example} className="dpp-chunk"><summary lang="en">{r.chunk}</summary><Example row={r} speak={speak}/></details>)}</div>
    </div>
    <div className="dpp-tip"><h4>স্মার্ট টিপ</h4><p>{p.smartTip}</p></div>
  </article>;
}

export function DailyPatternPanel({day,speak}) {
  const patterns=useMemo(()=>practicePatterns(day),[day]);
  if(!patterns.length)return null;
  return <section className="ls-step-panel dpp" aria-label="আজকের প্যাটার্ন">
    <header><h2>আজকের Sentence Patterns</h2><p>দিন {bn(day)} · {bn(patterns.length)}টি প্যাটার্ন</p><p>উদাহরণগুলো শুনে বলুন। ইঙ্গিতের শব্দ বা চাংক দিয়ে নিজের বাক্য বলুন; দরকার হলে নমুনা খুলুন। নতুন বাক্যের জন্য ডিভাইসের ইংরেজি কণ্ঠ ব্যবহৃত হতে পারে।</p></header>
    <div className="dpp-grid">{patterns.map((p,i)=><LearnCard key={p.id} {...{p,i,speak}}/>)}</div>
  </section>;
}
const instructions={
  1:'বাংলা অর্থ দেখে ইংরেজি বাক্য মনে করুন। তারপর উত্তর খুলে শুনুন ও নিজের সঙ্গে মিলিয়ে নিন।',
  2:'প্রতিটি প্যাটার্নের তিনটি বাক্য শুনুন, অনুকরণ করে রেকর্ড করুন এবং নিজের রেকর্ড শুনুন।',
  3:'শূন্যস্থানে যে শব্দ বা চাংক বসবে তা লিখুন। প্রয়োজনে বাংলা অর্থ দেখে নিন।',
  4:'বাংলা অর্থ অনুযায়ী সঠিক ইংরেজি বাক্য বেছে নিন।',
  5:'প্রতিটি প্যাটার্নের তিনটি ইঙ্গিত দিয়ে নিজের বাক্য লিখুন ও মুখে বলুন। চাইলে নমুনার সঙ্গে মিলিয়ে নিন।',
  6:'ইংরেজি বাক্যের সঠিক বাংলা অর্থ নির্বাচন করুন। ভুল হলে বাক্যটি আবার শুনুন।',
  8:'প্রতিটি প্যাটার্নের তিনটি বাক্য শুনুন ও নিজে বলুন।',
  9:'প্যাটার্নে বসানোর শব্দ বা চাংকগুলো শুনে পুরো বাক্যে বলুন।',
  7:'আজকের সব প্যাটার্ন থেকে তিনটি করে উদাহরণ মনে করুন। পরে নোট লুকিয়ে নিজের বক্তব্যে গঠনগুলো ব্যবহার করুন।',
};
const headings={1:'প্যাটার্ন রিকল',2:'প্যাটার্ন শ্যাডোয়িং',3:'প্যাটার্ন শূন্যস্থান',4:'সঠিক বাক্য বাছুন',5:'প্যাটার্ন দিয়ে লিখুন ও বলুন',6:'প্যাটার্ন কুইজ',7:'প্যাটার্ন রিভিশন',8:'প্যাটার্ন উদাহরণ',9:'প্যাটার্নের শব্দ ও চাংক'};

function Recall({r,speak}) {
  return <details className="dpp-exercise"><summary>{r.translationBn}</summary><Example row={r} speak={speak}/></details>;
}
function Shadow({r,speak}) {
  const [open,setOpen]=useState(false),[reviewed,setReviewed]=useState(false);
  return <div className="dpp-exercise"><Example row={r} speak={speak}/>
    <button type="button" className="ls-secondary" onClick={()=>setOpen(v=>!v)}>{reviewed?'✓ অনুশীলন হয়েছে · ':''}{open?'রেকর্ডার বন্ধ করুন':'নিজে রেকর্ড করুন'}</button>
    {open&&<VoiceAnswer recordOnly value={{}} onChange={()=>{}} onRecordStart={()=>setReviewed(false)} onReviewed={()=>setReviewed(true)}/>}
  </div>;
}
function Gap({r,speak}) {
  const [answer,setAnswer]=useState(''),[checked,setChecked]=useState(false);
  // Exact contiguous chunk from this very sentence; never a different row's cue.
  const text=r.example, chunk=r.chunk;
  const index=text.toLowerCase().indexOf(chunk.toLowerCase());
  const prompt=index>=0?text.slice(0,index)+'____'+text.slice(index+chunk.length):'____';
  const correct=normal(answer)===normal(chunk);
  return <div className="dpp-exercise"><b lang="en">{prompt}</b><p>{r.translationBn}</p>
    <div className="dpp-answer"><input className="ls-input" lang="en" aria-label="শূন্যস্থানের উত্তর" value={answer} onChange={e=>{setAnswer(e.target.value);setChecked(false);}}/><button type="button" className="ls-secondary" disabled={!answer.trim()} onClick={()=>setChecked(true)}>মিলিয়ে দেখুন</button></div>
    {checked&&<><p role="status" className={correct?'ls-correct-box':'ls-error-box'}>{correct?'✓ সঠিক':'নমুনা: '+chunk}</p><Example row={r} speak={speak}/></>}
  </div>;
}
export function practiceOptions(row,all,i,step) {
  const field=step===4?'example':'translationBn', other=step===4?'translationBn':'example';
  const alternatives=[...new Map(all.filter(v=>normal(v.example)!==normal(row.example)&&v[other]!==row[other]&&v[field]!==row[field]).map(v=>[v[field],v])).values()];
  const picks=[row,...alternatives.slice(0,2)];
  const offset=i%picks.length;
  return picks.slice(offset).concat(picks.slice(0,offset));
}
function Choice({r,all,i,step,speak}) {
  const [choice,setChoice]=useState(null);
  const field=step===4?'example':'translationBn',options=practiceOptions(r,all,i,step);
  const correct=choice===r[field];
  return <div className="dpp-exercise"><b lang={step===4?'bn':'en'}>{step===4?r.translationBn:r.example}</b>
    {step===6&&<PatternHear text={r.example} speak={speak}/>}
    <div className="dpp-choice">{options.map(v=><button type="button" key={v[field]} aria-pressed={choice===v[field]} className={'ls-option '+(choice===v[field]?'is-selected':'')} onClick={()=>setChoice(v[field])}>{v[field]}</button>)}</div>
    {choice!==null&&<><p role="status" className={correct?'ls-correct-box':'ls-error-box'}>{correct?'✓ সঠিক':'আবার চেষ্টা করুন।'}</p>{correct&&<Example row={r} speak={speak}/>}</>}
  </div>;
}
function Write({r,speak}) {
  const [value,put]=useState({}),[recorded,setRecorded]=useState(false),[open,setOpen]=useState(false);
  return <div className="dpp-exercise"><b lang="en">{r.chunk}</b>
    <textarea rows={2} lang="en" className="ls-input dpp-text" aria-label={'নিজের বাক্য — '+r.chunk} value={value.text||''} onChange={e=>{put({text:e.target.value});setRecorded(false);}} placeholder="নিজের ইংরেজি বাক্য লিখুন…"/>
    <button type="button" className="ls-secondary" disabled={!String(value.text||'').trim()} onClick={()=>setOpen(v=>!v)}>{recorded?'✓ রেকর্ড শুনেছেন · ':''}{open?'রেকর্ডার বন্ধ করুন':'একই বাক্য বলুন'}</button>
    {open&&<VoiceAnswer recordOnly value={{}} onChange={()=>{}} onRecordStart={()=>setRecorded(false)} onReviewed={()=>setRecorded(true)}/>}
    <details><summary>নমুনা বাক্য</summary><Example row={r} speak={speak}/></details>
  </div>;
}
export function DailyPatternPractice({day,step,speak,compact=false}) {
  const patterns=useMemo(()=>practicePatterns(day),[day]);
  const all=useMemo(()=>patterns.flatMap(p=>p.examples.map(r=>({...r,patternId:p.id}))),[patterns]);
  if(!patterns.length||!instructions[step])return null;
  return <section className={'ls-step-panel dpp '+(compact?'dpp-compact':'')} aria-label={headings[step]}>
    <header><h2>{headings[step]} · {bn(patterns.length)}টি</h2><p>{instructions[step]}</p>{step!==7&&<small>অনুশীলনটি মূল সার্ভার-যাচাইয়ের অতিরিক্ত; নিচের বাধ্যতামূলক ধাপও সম্পন্ন করুন।</small>}</header>
    <div className="dpp-grid">{patterns.map((p,i)=><article className="ls-exercise-card dpp-card" key={p.id}>
      <CardHeading {...{p,i}}/>
      {(step===7||step===8)?<><p>{p.formula}</p>{p.examples.map(r=><Example key={r.example} row={r} speak={speak}/>)}</>:step===9?<>{p.drillWords.map(r=><div key={r.example} className="dpp-exercise"><b lang="en">{r.chunk}</b><PatternHear text={r.chunk} speak={speak}/><Example row={r} speak={speak}/></div>)}</>:
      (step===3?p.gapRows:step===5?p.drillWords:p.examples).map((r,j)=>step===1?<Recall key={r.example} {...{r,speak}}/>:step===2?<Shadow key={r.example} {...{r,speak}}/>:step===3?<Gap key={r.example} {...{r,speak}}/>:step===5?<Write key={r.example} {...{r,speak}}/>:<Choice key={r.example} {...{r,all:all.filter(v=>v.patternId!==p.id),i:i*3+j,step,speak}}/>)}
      {step===5&&<details><summary>আগে শেখা তিনটি বাক্য আবার শুনুন</summary>{p.examples.map(r=><Example key={r.example} row={r} speak={speak}/>)}</details>}
    </article>)}</div>
  </section>;
}
