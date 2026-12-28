import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight, CheckCircle2, Clock3, Mic, Eye} from 'lucide-react';
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {exampleParts} from './contextVocabulary';
import './modernLesson.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const phaseNames=['র‍্যাপিড ফায়ার','গল্পে শূন্যস্থান','নিজের জীবনে প্রয়োগ'];
const valid=(s,day,n)=>s?.version===2&&s.day===day&&s.total===n&&typeof s.read==='boolean'&&
 Number.isInteger(s.rapid)&&s.rapid>=0&&s.rapid<=n&&Array.isArray(s.stuck)&&s.stuck.every(i=>Number.isInteger(i)&&i>=0&&i<s.rapid)&&
 Number.isInteger(s.cloze)&&s.cloze>=0&&s.cloze<=6&&Number.isInteger(s.generation)&&s.generation>=0&&s.generation<=6&&
 s.ready===(s.read&&s.rapid===n&&s.cloze===6&&s.generation===6);

export function useOralChunkProgress({day,uid,lesson,enabled}) {
 const [state,setState]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const token=useRef(0),lock=useRef(false);
 const total=lesson?.items?.length||0;
 async function act(action='get',index=null,extra={}) {
  if(lock.current||!enabled||!total)return false;
  const current=token.current;lock.current=true;setBusy(true);setError('');
  try{
   const {data,error:err}=await supabase.rpc('lexspeak_oral_chunks_v2',{p_day:day,p_action:action,p_index:index,p_payload:extra});
   if(current!==token.current)return false;
   if(err)throw err;
   if(!valid(data,day,total))throw Error('Oral practice response mismatch');
   setState(data);return true;
  }catch(e){if(current===token.current)setError('অগ্রগতি সেভ হয়নি। আবার চেষ্টা করুন। ('+(e?.message||'')+')');return false;}
  finally{if(current===token.current){lock.current=false;setBusy(false);}}
 }
 useEffect(()=>{
  token.current++;lock.current=false;setState(null);setBusy(enabled);setError('');
  if(enabled)act();
  return()=>{token.current++;lock.current=false;};
 },[day,uid,enabled,total]);
 return {state,busy,error,act};
}

// Curated annotation appears once beside the exact Bengali phrase; legacy
// formulaic utterances use an aligned full English model with the target bolded.
export function StoryLine({item,blank=false,reveal=false}) {
 const answer=<strong className="ls2-inline-chunk" lang="en">{item.word}</strong>;
 if(item.story){
  const [before,after]=item.story.split('@');
  return <>{before.trimEnd()} {blank&&!reveal?<span className="ls2-cloze-blank" aria-label="ইংরেজি চাংক বলুন">________</span>:<>({answer})</>}{after}</>;
 }
 const parts=exampleParts(item.example,item.word);
 return <><span>{item.translation}</span> <span className="ls2-model" lang="en">({parts.map((p,i)=>p.highlight?(blank&&!reveal?<span key={i} className="ls2-cloze-blank">________</span>:<strong className="ls2-inline-chunk" key={i}>{p.text}</strong>):<React.Fragment key={i}>{p.text}</React.Fragment>)})</span></>;
}
function NarrativeChunk({item,gloss,blank,reveal}) {
 return <span className="ls2-chunk-pair"><span className="ls2-inline-bn" lang="bn">{gloss||item.meaning}</span>{' '}<span className="ls2-inline-en-wrap">({blank&&!reveal
   ?<span className="ls2-cloze-blank" aria-label="ইংরেজি চাংক বলুন">________</span>
   :<strong className="ls2-inline-chunk" lang="en">{item.word}</strong>})</span></span>;
}
export function StorySection({lesson,section,blank=false,reveal=false}) {
 if(typeof section.narrative==='string'){
  const parts=section.narrative.split(/(\[\[\d+(?:\|[^\]]+)?\]\])/g);
  return <section className="ls2-story-section" style={{borderTop:0,paddingTop:0}}>
   <p className="ls2-story-paragraph" lang="bn">{parts.map((part,i)=>{
    const marker=part.match(/^\[\[(\d+)(?:\|([^\]]+))?\]\]$/);
    const item=marker&&lesson.items[Number(marker[1])];
    return item?<NarrativeChunk key={i} item={item} gloss={marker[2]} blank={blank} reveal={reveal}/>:<React.Fragment key={i}>{part}</React.Fragment>;
   })}</p>
   {blank&&section.recallExtra?.length>0&&<p className="ls2-story-paragraph" lang="bn">
    অতিরিক্ত পুনরালোচনা: {section.recallExtra.map(i=><NarrativeChunk key={i} item={lesson.items[i]} blank={blank} reveal={reveal}/>)}
   </p>}
  </section>;
 }
 return <section className="ls2-story-section">
  <h4>{section.title}</h4>
  {section.preface&&!blank&&<p className="ls2-story-intro">{section.preface}</p>}
  <p className="ls2-story-paragraph" lang="bn">{section.indices.map((index,i)=><React.Fragment key={index}>{i>0?' ':''}<StoryLine item={lesson.items[index]} blank={blank} reveal={reveal}/></React.Fragment>)}</p>
 </section>;
}
export default function OralChunkPractice({lesson,oral,onComplete}) {
 const {state,busy,error,act}=oral;
 const reduced=useReducedMotion();
 const [seconds,setSeconds]=useState(3),[started,setStarted]=useState(false),[decision,setDecision]=useState(null);
 const [reveal,setReveal]=useState(false),[confirmed,setConfirmed]=useState(false);
 const deadline=useRef(0),decisionRef=useRef(null);
 const n=lesson.items.length;
 const phase=state?.rapid<n?0:state?.cloze<6?1:state?.generation<6?2:3;
 const position=phase===0?state?.rapid:phase===1?state?.cloze:state?.generation;
 useEffect(()=>{setSeconds(3);setStarted(false);setDecision(null);decisionRef.current=null;setReveal(false);setConfirmed(false);},[lesson.day,phase,position]);
 useEffect(()=>{
  if(phase!==0||!started||decision!==null)return;
  const tick=()=>{
   const left=Math.max(0,Math.ceil((deadline.current-performance.now())/1000));setSeconds(left);
   if(left===0&&decisionRef.current===null){decisionRef.current=true;setDecision(true);}
  };
  tick();const t=setInterval(tick,80);return()=>clearInterval(t);
 },[phase,position,started,decision]);
 const start=()=>{deadline.current=performance.now()+3000;setSeconds(3);setStarted(true);};
 const choose=missed=>{if(!started||decisionRef.current!==null)return;const late=performance.now()>=deadline.current;decisionRef.current=missed||late;setDecision(missed||late);};
 if(!state)return <p role="status">মৌখিক চর্চা লোড হচ্ছে…</p>;
 if(!state.read)return null;
 const current=phase===0?lesson.items[position]:null;
 const exercise=phase===2?lesson.generation[position]:null;
 const done=state.ready;
 return <section className="ls2-oral" aria-label="বাধ্যতামূলক মৌখিক চাংক চর্চা">
  <div className="ls2-oral-head"><span className="ls2-icon"><Mic size={22}/></span><div><h3>মুখে বলার অনুশীলন</h3><p>স্পষ্ট স্বরে জোরে বলুন। লিখতে হবে না।</p></div></div>
  <div className="ls2-stages">{phaseNames.map((name,i)=><div key={name} className={phase>i?'done':phase===i?'active':''}><span>{phase>i?<CheckCircle2 size={16}/>:bn(i+1)}</span><b>{name}</b></div>)}</div>
  {error&&<div className="lscv-error" role="alert">{error} <button type="button" className="lscv-link" disabled={busy} onClick={()=>act('get')}>রিলোড</button></div>}
  {phase===0&&current&&<>
   <div className="ls2-meta"><span>লক্ষ্য ৪ মিনিট · প্রতি চাংক ৩ সেকেন্ড</span><b>{bn(position+1)}/{bn(n)}</b></div>
   <progress className="lscv-progress" value={position} max={n}/>
   <p>বাংলা দেখে উত্তর না দেখেই ইংরেজি জোরে বলুন। আটকে গেলে টিক দিন। সময় পেরিয়ে গেলে কার্ডটি আবার চর্চার তালিকায় থাকবে।</p>
   <AnimatePresence mode="wait" initial={false}><motion.div key={position} initial={reduced?false:{opacity:0,x:25}} animate={{opacity:1,x:0}} exit={reduced?{opacity:0}:{opacity:0,x:-25}} transition={{duration:reduced?0:.18}} className="ls2-rapid-card">
    {!started?<><small>প্রস্তুত হলে শুরু করুন</small><button type="button" className="lscv-primary" onClick={start} disabled={busy}>শুরু <Clock3 size={17}/></button></>:
    <><div className="ls2-countdown" aria-label="অবশিষ্ট সেকেন্ড">{bn(seconds)}s</div><h3 lang="bn">{current.meaning}</h3>
     {decision!==null?<><strong lang="en" className="ls2-answer">{current.word}</strong><p>{decision?'✓ আবার চর্চার তালিকা':'উত্তর মিলিয়ে জোরে বলুন'}</p>
     <button type="button" className="lscv-primary" disabled={busy} onClick={()=>act('rapid',position,{spoken:true,stuck:decision})}>পরেরটি <ArrowRight size={17}/></button></>
     :<div className="ls2-actions"><button type="button" className="lscv-secondary" onClick={()=>choose(true)}>আটকে গেছি ✓</button><button type="button" className="lscv-primary" onClick={()=>choose(false)}>বলেছি <CheckCircle2 size={16}/></button></div>}</>}
   </motion.div></AnimatePresence>
   <small>{bn(state.stuck.length)}টি চাংক পুনরায় চর্চার তালিকায়</small>
  </>}
  {phase===1&&<>
   <div className="ls2-meta"><span>লক্ষ্য ৫ মিনিট · মুখে শূন্যস্থান পূরণ</span><b>{bn(position+1)}/৬</b></div>
   <progress className="lscv-progress" value={position} max={6}/>
   <p>প্রতিটি শূন্যস্থানের পাশের বাংলা অর্থ ও গল্পের প্রসঙ্গ দেখে পুরো ইংরেজি চাংক মুখে বসিয়ে একটানা পড়ুন।</p>
   <StorySection lesson={lesson} section={lesson.storySections[position]} blank reveal={reveal}/>
   {!reveal?<button type="button" className="lscv-primary" onClick={()=>setReveal(true)} disabled={busy}>বলেছি · উত্তর মিলাই <Eye size={17}/></button>:<>
    <label className="lscv-confirm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> সব শূন্যস্থানের চাংক জোরে বলেছি ও মিলিয়ে নিয়েছি।</label>
    <button type="button" className="lscv-primary" disabled={busy||!confirmed} onClick={()=>act('cloze',position,{spoken:true})}>পরের অংশ <ArrowRight size={17}/></button>
   </>}
  </>}
  {phase===2&&exercise&&<>
   <div className="ls2-meta"><span>লক্ষ্য ৫ মিনিট · নিজের বাক্য তৈরি</span><b>{bn(position+1)}/৬</b></div>
   <progress className="lscv-progress" value={position} max={6}/>
   <p>নিজের বাস্তব জীবন বা একটি সম্ভাব্য পরিস্থিতি নিয়ে ২–৩টি পূর্ণ ইংরেজি বাক্য জোরে বলুন। নিচের চাংকগুলো ব্যবহার করুন; পরস্পরবিরোধী বিকল্প হলে আলাদা সম্ভাব্য পরিস্থিতি বলুন।</p>
   <div className="ls2-generation-card"><h3 lang="en">{exercise.question}</h3><p>ব্যবহার করুন</p><div className="ls2-chips">{exercise.indices.map(i=><span key={i} lang="en">{lesson.items[i].word}</span>)}</div>{exercise.starter&&<details className="ls2-starter" key={position}><summary>প্রয়োজনে উদাহরণ শুরু দেখুন</summary><p lang="en">{exercise.starter}</p></details>}</div>
   <label className="lscv-confirm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> আমি ২–৩টি পূর্ণ বাক্য জোরে বলে নির্ধারিত চাংকগুলো ব্যবহার করেছি।</label>
   <button type="button" className="lscv-primary" disabled={busy||!confirmed} onClick={()=>act('generation',position,{spoken:true})}>{position===5?'সম্পন্ন করুন':'পরের প্রশ্ন'} <ArrowRight size={17}/></button>
  </>}
  {phase>0&&state.stuck.length>0&&<details className="ls2-stuck"><summary>{bn(state.stuck.length)}টি চিহ্নিত চাংক পুনরায় বলুন</summary>{state.stuck.map(i=><div key={i}><span>{lesson.items[i].meaning}</span><button className="lscv-secondary" type="button" onClick={e=>{const el=e.currentTarget.nextElementSibling;el.hidden=!el.hidden;}}><Eye size={16}/> উত্তর</button><strong hidden lang="en">{lesson.items[i].word}</strong></div>)}</details>}
  {done&&<div className="ls2-complete"><CheckCircle2 size={32}/><h4>তিনটি অনুশীলন সম্পন্ন</h4><p>এবার আগের চাংক যাচাইয়ের পরীক্ষায় যান।</p><button type="button" className="lscv-primary" disabled={busy} onClick={onComplete}>পরীক্ষা শুরু <ArrowRight size={18}/></button></div>}
 </section>;
}
