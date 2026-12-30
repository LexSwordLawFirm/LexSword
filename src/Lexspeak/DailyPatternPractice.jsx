import {GrammarField} from "./GrammarField";
import React,{useMemo,useState} from 'react';
import {Volume2} from 'lucide-react';
import {practicePatterns} from './patternPractice';
import {storyPatternContext} from './lessonStoryContent';
import {patternListeningLayout,requiredForPattern} from './patternListeningLayout';
import VoiceAnswer from './VoiceAnswer';
import { audioEvidence } from './recording';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { patternKey } from './dailyMaterial';
import { preparePackedAudio } from './audioPack';
import audioIndex from './audioIndex.json';
import patternAudioIndex from './patternAudioIndex.json';
import SituationPatternLesson from './SituationPatternLesson';
import './dailyPatternPractice.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const normal=s=>String(s||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();

function SituationPatternLessons({material=[],speak,compact=false}) {
  const scenes=material.filter(item=>item?.scene&&item.pattern&&((item.examples||[]).length));
  if(!scenes.length)return null;
  return <section className="dpp-situation-lessons" aria-label="আজকের তিনটি পরিস্থিতির প্যাটার্ন">
    <header><h3>আজকের পরিস্থিতির প্যাটার্ন ও বাক্য</h3>
      <p>প্রতিটি পরিস্থিতিতে কী বলতে হবে, কোন গঠন ব্যবহার করবেন এবং নিজের তথ্য বসিয়ে কীভাবে বাক্য তৈরি করবেন—তা শিখুন।</p>
    </header>
    {scenes.map((scene,i)=><details key={scene.id||i} className="ls-exercise-card dpp-card" open={i===0}>
      <summary><b>{scene.title||`পরিস্থিতি ${bn(i+1)}`}</b> · <span lang="en">{scene.pattern}</span></summary>
      <SituationPatternLesson scene={{...scene,lines:scene.examples}} speak={speak} compact={compact}/>
    </details>)}
  </section>;
}

// The learner explicitly presses a listening control for new sentences. Existing
// custom audio wins; the existing device voice is allowed when no clip exists.
export function PatternHear({text,speak}) {
  const [failed,setFailed]=useState(false);
  return <span className="dpp-hear"><button type="button" className="ls-secondary" onClick={()=>{setFailed(false);speak?.(text,undefined,()=>setFailed(true),undefined,true);}} aria-label={'শুনুন: '+text}><Volume2 size={16}/> শুনুন</button>{failed&&<small role="alert">অডিও চালু হয়নি। ইংরেজি ডিভাইস কণ্ঠ বা ব্রাউজারের সাউন্ড সেটিংস পরীক্ষা করুন।</small>}</span>;
}

function VerifiedExample({row,speak,day,itemKey,onSentenceHeard,children}) {
  const [stage,setStage]=useState(0),[busy,setBusy]=useState(false),[playState,setPlayState]=useState(''),[error,setError]=useState('');
  const [counts,setCounts]=useState({completed:0,total:0});
  const [loaded,setLoaded]=useState(false);
  React.useEffect(()=>{
    let live=true;
    const clip=(Object.hasOwn(audioIndex,row.example)&&audioIndex[row.example])||(Object.hasOwn(patternAudioIndex,row.example)&&patternAudioIndex[row.example]);
    if(clip)preparePackedAudio(clip).catch(()=>{});
    supabase.rpc('lexspeak_example_practice_v1',{p_scope:String(day),p_item:itemKey,p_action:null})
      .then(({data,error:err})=>{if(!live)return;if(err)throw err;setStage(Number(data?.stage)||0);setCounts({completed:Number(data?.completed)||0,total:Number(data?.total)||0});setLoaded(true);})
      .catch(err=>{if(live){setError(err?.message||'অনুশীলনের অবস্থা লোড হয়নি।');setLoaded(true);}});
    return ()=>{live=false;};
  },[day,itemKey,row.example]);
  const listen=()=>{
    if(busy||!loaded)return;
    setBusy(true);setPlayState('loading');setError('');
    speak?.(row.example,async()=>{
      setPlayState('saving');
      try{
        // One completed playback fulfils the original core-row listening too,
        // when this exact sentence is also a required lesson row.
        onSentenceHeard?.();
        if(stage>=1){setPlayState('');return;}
        const {data,error:err}=await supabase.rpc('lexspeak_example_practice_v1',{p_scope:String(day),p_item:itemKey,p_action:{heard:true}});
        if(err)throw err;
        setStage(Number(data?.stage)||1);setCounts({completed:Number(data?.completed)||0,total:Number(data?.total)||0});setPlayState('');
      }catch(e){setError(e?.message||'শোনা সম্পন্ন সেভ হয়নি। আবার শুনুন।');setPlayState('');}
      finally{setBusy(false);}
    },()=>{setError('অডিও শেষ পর্যন্ত চালানো যায়নি। আবার চেষ্টা করুন।');setPlayState('');setBusy(false);},undefined,()=>setPlayState('playing'));
  };
  const saveRecording=async clip=>{
    if(busy)return;
    setBusy(true);setError('');
    try{
      const pcm=await audioEvidence(clip.blob);
      const {data,error:err}=await supabase.rpc('lexspeak_example_practice_v1',{
        p_scope:String(day),p_item:itemKey,p_action:{played:true,pcm}
      });
      if(err)throw err;
      setStage(Number(data?.stage)||2);setCounts({completed:Number(data?.completed)||0,total:Number(data?.total)||0});
    }catch(e){setError(e?.message||'রেকর্ড যাচাই করে সেভ করা যায়নি।');}
    finally{setBusy(false);}
  };
  return <div className="dpp-example dpp-verified-example">
    <div className="dpp-example-copy"><strong lang="en">{row.example}</strong><p>{row.translationBn}</p>{row.situation&&<small className="dpp-situation">পরিস্থিতি: {row.situation}</small>}{children}</div>
    <div className="dpp-verified-actions">
      <button type="button" className="ls-secondary" onClick={listen} disabled={!loaded||busy}>
        <Volume2 size={16}/>{busy?(playState==='loading'?'অডিও লোড হচ্ছে…':playState==='playing'?'অডিও চলছে…':'শোনা সংরক্ষণ হচ্ছে…'):stage>=1?'✓ শুনেছেন · আবার শুনুন':'প্রথমে সম্পূর্ণ শুনুন'}
      </button>
      {stage>=1&&stage<2&&<div className="dpp-record-step"><p>এবার বাক্যটি নিজে বলুন, রেকর্ডটি সংরক্ষণ করুন এবং নিজের রেকর্ড সম্পূর্ণ শুনুন।</p>
        <fieldset disabled={busy}><VoiceAnswer key={itemKey} recordOnly value={{}} onChange={()=>{}} onRecordStart={()=>setError('')} minPlaybackRatio={0.995} maxRecordSeconds={30} onReviewed={saveRecording}/></fieldset>
      </div>}
      {stage>=2&&<p className="ls-correct-box" role="status">✓ শুনেছেন, নিজে রেকর্ড করেছেন এবং নিজের রেকর্ড শুনেছেন। {counts.completed}/{counts.total}টি উদাহরণ সম্পন্ন।</p>}
      {error&&<p className="ls-error-box" role="alert">{error}</p>}
      {!loaded&&<small>সার্ভারের অগ্রগতি যাচাই হচ্ছে…</small>}
    </div>
  </div>;
}
function Example({row,speak}) {
  return <div className="dpp-example"><div><strong lang="en">{row.example}</strong><p>{row.translationBn}</p>{row.situation&&<small className="dpp-situation">পরিস্থিতি: {row.situation}</small>}</div><PatternHear text={row.example} speak={speak}/></div>;
}
function CardHeading({p,i}) {
  return <><small className="dpp-number">প্যাটার্ন {bn(i+1)}</small><h3 lang="en">{p.displayPattern}</h3></>;
}
function LearnCard({p,i,speak,day,required,requiredItems,renderRequiredRow,onRequiredHeard}) {
  const layout=patternListeningLayout(p,requiredItems);
  return <article className="ls-exercise-card dpp-card" data-pattern-id={p.id}>
    {p.displayPattern===p.formula?<small className="dpp-number">প্যাটার্ন {bn(i+1)}</small>:<CardHeading {...{p,i}}/>}
    <div className="dpp-block"><h4>কখন ও কেন বলবেন?</h4><p>{p.introduction||p.trigger}</p></div>
    <div className="dpp-block dpp-formula"><h4>সহজ সূত্র</h4><p>{p.formula}</p></div>
    <div className="dpp-block"><h4>জীবনের ৩টি চেনা মুহূর্ত</h4>
      {layout.examples.map(({row,required:matches})=><VerifiedExample
        key={row.example} row={row} speak={speak} day={day}
        itemKey={`${p.id}:${Math.max(0,p.examples.findIndex(x=>x.example===row.example))}`}
        onSentenceHeard={matches.length&&onRequiredHeard?()=>onRequiredHeard(matches):undefined}>
        {matches.map(item=>renderRequiredRow?.(item,{embedded:true,sharedListen:!!onRequiredHeard}))}
      </VerifiedExample>)}
    </div>
    <div className="dpp-block"><h4>এখনই বলুন · {bn(layout.drills.length)}টি ইঙ্গিত</h4>
      {(p.drillFrame.prefix||p.drillFrame.suffix)&&<p className="dpp-frame" lang="en">{p.drillFrame.prefix} <b>____</b> {p.drillFrame.suffix}</p>}
      <div className="dpp-chunks">{layout.drills.map(({row:r,showExample},j)=><details key={j} className="dpp-chunk"><summary lang="en">{r.chunk}</summary><PatternHear text={r.chunk} speak={speak}/>{showExample?<Example row={r} speak={speak}/>:<small>পূর্ণ নমুনাটি এই প্যাটার্নের বাক্যের তালিকায় আছে।</small>}</details>)}</div>
    </div>
    {(layout.remaining.length>0||required)&&<div className="dpp-block"><h4>মূল পাঠের বাকি বাধ্যতামূলক বাক্য</h4>{layout.remaining.map(item=>renderRequiredRow(item))}{required}</div>}
  </article>;
}

export function DailyPatternPanel({day,speak,requiredRows,renderRequiredRow,renderRequired,onRequiredHeard,material=[],sceneSpeak}) {
  const patterns=useMemo(()=>practicePatterns(day),[day]);
  if(!patterns.length&&!material.some(item=>item?.scene&&item.pattern))return null;
  return <section id={'daily-patterns-'+day} className="ls-step-panel dpp" aria-label="আজকের প্যাটার্ন">
    <header><h2>আজকের Sentence Patterns</h2><p>দিন {bn(day)} · {bn(new Set(patterns.map(p=>patternKey(p.displayPattern||p.pattern)).filter(Boolean)).size)}টি প্যাটার্ন</p><p>উদাহরণগুলো শুনে বলুন। ইঙ্গিতের শব্দ বা চাংক দিয়ে নিজের বাক্য বলুন; দরকার হলে নমুনা খুলুন। মূল পাঠের বাধ্যতামূলক বাক্যগুলো সম্পূর্ণ শুনুন। নতুন বাক্যের জন্য ডিভাইসের ইংরেজি কণ্ঠ ব্যবহৃত হতে পারে।</p></header>
    <SituationPatternLessons material={material} speak={sceneSpeak||speak}/>
    <div className="dpp-grid">{patterns.map((p,i)=><LearnCard key={p.id} {...{p,i,speak,day,renderRequiredRow,onRequiredHeard}} requiredItems={requiredRows?requiredForPattern(p,requiredRows):[]} required={requiredRows?null:renderRequired?.(p)}/>)}</div>
  </section>;
}

// The full lesson lives in DailyPatternPanel, never in a second rule deck.
export function PatternLessonLink({day,children}) {
  return <button type="button" className="fp-link" onClick={()=>document.getElementById('daily-patterns-'+day)?.scrollIntoView({block:'start'})}>{children||'আজকের প্যাটার্ন ও বাক্য শুনুন ↑'}</button>;
}

// Preparation retains active exercises, without a second rule or model deck.
export const preparationPatternSteps=Object.freeze([0,8,9,2,10,5,1,11]);
export function PreparationPatterns({day,index,speak}) {
  const step=preparationPatternSteps[index];
  return step===0||step===8
    ? <PatternLessonLink day={day}/>
    : <DailyPatternPractice day={day} step={step} speak={speak} compact/>;
}
export function DailyPatternRules({day}) {
  return <PatternLessonLink day={day}/>;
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
  10:'প্রতিটি প্যাটার্নের কথাটি A বা B-এর উক্তি হিসেবে বলুন। প্রশ্ন হলে নিজের উত্তর দিন; বিবৃতি হলে একটি স্বাভাবিক প্রতিক্রিয়া বলুন।',
  11:'প্রতিটি প্যাটার্নের তিনটি ইঙ্গিত দিয়ে নতুন বাক্য বানিয়ে লিখুন ও রেকর্ড করুন।',
  7:'আজকের সব প্যাটার্ন থেকে তিনটি করে উদাহরণ মনে করুন। পরে নোট লুকিয়ে নিজের বক্তব্যে গঠনগুলো ব্যবহার করুন।',
};
const headings={1:'প্যাটার্ন রিকল',2:'প্যাটার্ন শ্যাডোয়িং',3:'প্যাটার্ন শূন্যস্থান',4:'সঠিক বাক্য বাছুন',5:'প্যাটার্ন দিয়ে লিখুন ও বলুন',6:'প্যাটার্ন কুইজ',7:'প্যাটার্ন রিভিশন',8:'প্যাটার্ন উদাহরণ',9:'প্যাটার্নের শব্দ ও চাংক',10:'সংলাপে সব প্যাটার্ন',11:'বাস্তব প্রয়োগে সব প্যাটার্ন'};

function Recall({r,speak}) {
  return <details className="dpp-exercise"><summary>{r.translationBn}</summary><Example row={r} speak={speak}/></details>;
}
function Shadow({r,speak}) {
  const [open,setOpen]=useState(false),[reviewed,setReviewed]=useState(false);
  return <div className="dpp-exercise"><Example row={r} speak={speak}/>
    <button type="button" className="ls-secondary" onClick={()=>setOpen(v=>!v)}>{reviewed?'✓ ':''}{open?'বন্ধ':'রেকর্ড করুন'}</button>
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
function Write({r,speak,prompt}) {
  const [value,put]=useState({}),[recorded,setRecorded]=useState(false),[open,setOpen]=useState(false);
  return <div className="dpp-exercise"><b lang="en">{r.chunk}</b>
    {prompt&&<p>{prompt}</p>}<PatternHear text={r.chunk} speak={speak}/>
    <GrammarField as="textarea"  rows={2} lang="en" className="ls-input dpp-text" aria-label={'নিজের বাক্য — '+r.chunk} value={value.text||''} onChange={e=>{put({text:e.target.value});setRecorded(false);}} placeholder="নিজের ইংরেজি বাক্য লিখুন…"/>
    <button type="button" className="ls-secondary" disabled={!String(value.text||'').trim()} onClick={()=>setOpen(v=>!v)}>{recorded?'✓ ':''}{open?'বন্ধ করুন':'বাক্য বলুন'}</button>
    {open&&<VoiceAnswer recordOnly value={{}} onChange={()=>{}} onRecordStart={()=>setRecorded(false)} onReviewed={()=>setRecorded(true)}/>}
    <details><summary>নমুনা বাক্য</summary><Example row={r} speak={speak}/></details>
  </div>;
}
export function DailyPatternPractice({day,step,speak,compact=false,material=[],sceneSpeak}) {
  const patterns=useMemo(()=>practicePatterns(day),[day]);
  const all=useMemo(()=>patterns.flatMap(p=>p.examples.map(r=>({...r,patternId:p.id}))),[patterns]);
  if((!patterns.length&&!material.some(item=>item?.scene&&item.pattern))||!instructions[step])return null;
  return <section className={'ls-step-panel dpp '+(compact?'dpp-compact':'')} aria-label={headings[step]}>
    <header><h2>{headings[step]} · {bn(new Set(patterns.map(p=>patternKey(p.displayPattern||p.pattern)).filter(Boolean)).size)}টি</h2><p>{instructions[step]}</p>{step!==7&&<small>অনুশীলনটি মূল সার্ভার-যাচাইয়ের অতিরিক্ত; নিচের বাধ্যতামূলক ধাপও সম্পন্ন করুন।</small>}</header>
    {compact ? <details className="m4-panel recall-reveal">
      <summary><b>পরিস্থিতিভিত্তিক প্যাটার্ন ও বাক্য</b><span className="recall-hint">আগে মনে করুন · খুলে দেখুন</span></summary>
      <div className="recall-reveal-body"><SituationPatternLessons material={material} speak={sceneSpeak||speak} compact={compact}/></div>
    </details> : <SituationPatternLessons material={material} speak={sceneSpeak||speak} compact={compact}/>}
    <div className="dpp-grid">{patterns.map((p,i)=>{
      const body=<>
        <p>{storyPatternContext(day,i,'')}</p>
        {[5,11].includes(step)&&p.formula!==p.displayPattern&&<p className="dpp-frame">{p.formula}</p>}
        {(step===7||step===8)?<>{p.examples.map(r=><Example key={r.example} row={r} speak={speak}/>)}{step===7&&<div className="dpp-chunks">{patternListeningLayout(p).drills.map(({row:r,showExample})=><div key={r.example} className="dpp-exercise"><b lang="en">{r.chunk}</b><PatternHear text={r.chunk} speak={speak}/>{showExample&&<Example row={r} speak={speak}/>}</div>)}</div>}</>:step===9?<>{p.drillWords.map(r=><div key={r.example} className="dpp-exercise"><b lang="en">{r.chunk}</b><PatternHear text={r.chunk} speak={speak}/><Example row={r} speak={speak}/></div>)}</>:
        (step===3?p.gapRows:[5,11].includes(step)?p.drillWords:p.examples).map((r,j)=>step===1?<Recall key={r.example} {...{r,speak}}/>:step===2?<Shadow key={r.example} {...{r,speak}}/>:step===3?<Gap key={r.example} {...{r,speak}}/>:[5,11].includes(step)?<Write key={r.example} {...{r,speak}}/>:step===10?<div key={r.example} className="dpp-exercise"><p>{r.example.endsWith("?")?"A-এর প্রশ্ন শুনুন; B হয়ে উত্তর বলুন।":"A-এর বক্তব্য শুনুন; B হয়ে প্রাসঙ্গিক প্রতিক্রিয়া বলুন।"}</p><Shadow r={r} speak={speak}/></div>:<Choice key={r.example} {...{r,all:all.filter(v=>v.patternId===p.id),i:i*3+j,step,speak}}/>)}
        {[5,11].includes(step)&&<details><summary>আগে শেখা তিনটি বাক্য আবার শুনুন</summary>{p.examples.map(r=><Example key={r.example} row={r} speak={speak}/>)}</details>}
      </>;
      if(step===1||compact) return <details className="ls-exercise-card dpp-card dpp-recall-pattern" key={p.id} data-pattern-id={p.id}>
        <summary><span className="dpp-number">প্যাটার্ন {bn(i+1)}</span><strong lang="en">{p.displayPattern}</strong><span className="recall-hint">মনে করুন · খুলে দেখুন</span></summary>
        <div className="recall-reveal-body">{body}</div>
      </details>;
      return <article className="ls-exercise-card dpp-card" key={p.id} data-pattern-id={p.id}>
        <CardHeading {...{p,i}}/>{body}
      </article>;
    })}</div>
  </section>;
}
