import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,CheckCircle2,Headphones,Lightbulb,Lock,Mic,RefreshCw,Volume2} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {vocabularyDay} from './contextVocabulary';
import {scientificContent,practiceTitles,scientificScenario} from './scientificPractice';
import {inspectGrammar} from './grammarEngine';
import {stopAudio} from './audioSession';
import StudioRecorder from './StudioRecorder';
import './scientificPractice.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const valid=(s,day,step)=>s?.version===1&&s.day===day&&s.step===step&&Number.isInteger(s.position)&&Number.isInteger(s.total)&&s.position>=0&&s.position<=s.total&&Array.isArray(s.deck)&&s.ready===(s.position===s.total);
const labels={1:['স্মৃতি থেকে চাংক'],2:['শুনে উত্তর','শুনে নিজে বলুন'],5:['সঠিক চাংক','নিজের বাক্য','মুখে বলুন'],7:['গল্প বলুন · প্রথমবার','একই গল্প · দ্বিতীয়বার','একই গল্প · তৃতীয়বার','বাস্তব পরিস্থিতি · উত্তর','বাস্তব পরিস্থিতি · পাল্টা প্রশ্ন']};
function Hint({children,title='প্রয়োজনে সূত্র দেখুন'}){return <details className="lssci-hint"><summary><Lightbulb size={16}/>{title}</summary><div>{children}</div></details>;}
function ModelAudio({text,speak}){const [busy,setBusy]=useState(false),[error,setError]=useState(false);const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 return <><button type="button" className="lssci-secondary" disabled={busy} onClick={()=>{setBusy(true);setError(false);speak(text,()=>{if(alive.current)setBusy(false);},()=>{if(alive.current){setBusy(false);setError(true);}});}}><Volume2 size={16}/>{busy?'শুনছেন…':'শুনুন'}</button>{error&&<small role="alert">অডিও চালু হয়নি। পুনরায় চেষ্টা করুন।</small>}</>;
}
export default function ScientificPractice({day,step,uid,speak,onStatus,optional=false}){
 const cfg=useMemo(()=>scientificContent(day),[day]);const lesson=vocabularyDay(day);const scenario=scientificScenario(day);
 const [state,setState]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[playing,setPlaying]=useState(false);
 const [answer,setAnswer]=useState(''),[grammar,setGrammar]=useState(null),[feedbackCount,setFeedbackCount]=useState(0),[prepared,setPrepared]=useState(false);
 const lock=useRef(false),gen=useRef(0),audioToken=useRef(0),statusRef=useRef(onStatus),latest=useRef(null);statusRef.current=onStatus;
 const request=async(action='get',payload={})=>{
  if(lock.current)return null;
  lock.current=true;const g=gen.current;setBusy(true);setError('');
  try{
   const p_payload=action==='get'?{}:{position:latest.current?.position,...payload};
   const {data,error:err}=await supabase.rpc('lexspeak_scientific_v1',{p_day:day,p_step:step,p_action:action,p_payload});
   if(g!==gen.current)return null;
   if(err)throw err;if(!valid(data,day,step))throw Error('Unexpected practice response');
   const changed=latest.current?.position!==data.position;
   latest.current=data;setState(data);
   if(changed){setAnswer('');setGrammar(null);setFeedbackCount(0);setPrepared(false);setPlaying(false);}
   statusRef.current?.({day,step,ready:data.ready,done:data.position,total:data.total});
   return data;
  }catch(e){if(g===gen.current)setError('চর্চা সেভ/লোড হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন। '+(e.message||''));return null;}
  finally{if(g===gen.current){lock.current=false;setBusy(false);}}
 };
 useEffect(()=>{gen.current++;lock.current=false;latest.current=null;setState(null);setAnswer('');setPrepared(false);statusRef.current?.({day,step,ready:false});request();
  return()=>{gen.current++;audioToken.current++;lock.current=false;stopAudio();};
 },[day,step,uid]);
 const pos=state?.position??0;
 const listen=lesson.items[cfg.listen.index],write=lesson.items[cfg.write.index];
 const memory=step===1&&state?.deck[pos];const item=memory?vocabularyDay(memory[0])?.items[memory[1]]:null;
 const play=async()=>{
  if(playing||busy)return;setPlaying(true);const g=gen.current,token=++audioToken.current;
  const begun=await request('begin');if(!begun||g!==gen.current||token!==audioToken.current){if(g===gen.current&&token===audioToken.current)setPlaying(false);return;}
  speak(listen.example,async()=>{if(g!==gen.current||token!==audioToken.current)return;await request('heard');if(g===gen.current&&token===audioToken.current)setPlaying(false);},
   ()=>{if(g===gen.current&&token===audioToken.current){setPlaying(false);setError('অডিও সম্পূর্ণ শোনা যায়নি। আবার শুনুন।');}});
 };
 const cancelPlay=()=>{audioToken.current++;stopAudio();setPlaying(false);};
 const submit=async val=>{const next=await request('answer',{answer:String(val)});if(next?.result==='retry')setAnswer('');};
 const prepare=async()=>{const s=await request('begin');if(s)setPrepared(true);};
 const record=ev=>request('record',{pcm:ev.pcm,reviewed:ev.reviewed});
 const smallMin=day<=30?3:5;
 const min=step===7?(pos<3?cfg.targets[pos]:pos===3?(day<=30?5:day<=90?12:20):(day<=30?3:day<=90?8:12)):smallMin;
 const max=step===7&&pos<3?min+10:Math.max(30,min+15);
 const recorder=()=> <div className="lssci-record">
  <p className="lssci-muted">অন্তত {bn(min)} সেকেন্ড বলুন, নিজের রেকর্ড শুরু থেকে শেষ পর্যন্ত শুনে সেভ করুন।</p>
  {!prepared?<button type="button" className="lssci-primary" disabled={busy||playing} onClick={prepare}><Mic size={17}/> রেকর্ডের জন্য প্রস্তুত</button>:
  <StudioRecorder key={day+':'+step+':'+pos} minimum={min} maximum={max} busy={busy} onPass={record}/>}
 </div>;
 const field=(placeholder,lang='en')=><input type="text" lang={lang} autoComplete="off" spellCheck={false} value={answer} maxLength={500}
 onChange={e=>{setAnswer(e.target.value);setGrammar(null);}} placeholder={placeholder} aria-label={placeholder} disabled={busy} />;
 const retry=state?.failures>0;
 const checkSentence=()=>{
  const issues=inspectGrammar(answer);
  if(issues.length){setGrammar({text:answer,issues});setFeedbackCount(n=>n+1);return;}
  submit(answer);
 };
 const beginText=()=>{
  if(cfg.support>=2)return <p>গল্পের শুরু, কী ঘটেছিল এবং শেষে কী শিখলেন—সহজ ইংরেজিতে বলুন। একটি ছোট বাক্য দিয়ে শুরু করে বলতেই থাকুন।</p>;
  return <p lang="en">Retell the story in your own words: beginning, what happened, and what you learned. Do not read the article.</p>;
 };
 return <section className="lssci" aria-label={practiceTitles[step]}>
  <header className="lssci-head"><span className="lssci-icon">{step===2?<Headphones size={23}/>:step===7?<Mic size={23}/>:<Lightbulb size={23}/>}</span>
   <div><h3>{practiceTitles[step]}</h3><p>দিন {bn(day)} · {state?bn(state.position)+'/'+bn(state.total)+' সম্পন্ন':'লোড হচ্ছে'}</p></div>
   <span className="lssci-tag">{state?.ready?'সম্পন্ন':optional?'পুনরায় চর্চা':'বাধ্যতামূলক'}</span></header>
  {state&&<progress className="lssci-progress" max={Math.max(1,state.total)} value={state.ready?Math.max(1,state.total):pos}/>}
  {error&&<div className="lssci-error" role="alert">{error}<button className="lssci-secondary" type="button" disabled={busy||playing} onClick={()=>request()}><RefreshCw size={15}/> আবার লোড</button></div>}
  {!state&&!error&&<p role="status">চর্চা প্রস্তুত হচ্ছে…</p>}
  {state?.ready&&<div className="lssci-success"><CheckCircle2 size={28}/><div><strong>{step===1&&!state.total?'আজ অতিরিক্ত রিভিশন নেই':'চর্চা সম্পন্ন'}</strong><p>সার্ভারে সেভ হয়েছে। {step===1&&state.due>0?'বাকি '+bn(state.due)+'টি নির্ধারিত কার্ড পরবর্তী সেশনে অগ্রাধিকার পাবে।':''}</p></div></div>}
  {state&&!state.ready&&<div className="lssci-body" key={pos}>
   <h4>{labels[step][step===1?0:pos]}</h4>
   {step===1&&item&&<>
    <small>পাঠ {bn(memory[0])} · {bn(pos+1)}/{bn(state.total)}</small>
    <div className="lssci-prompt">{cfg.support>=2?item.meaning:item.gap?.includes('__')?item.gap:'Recall the chunk.'}</div>
    {cfg.support<2&&<Hint title="বাংলা অর্থ (সহায়তা)">{item.meaning}</Hint>}
    <p>আগে মুখে মনে করুন। তারপর ইংরেজি চাংক লিখুন।</p>
    {field('English chunk…')}
    {retry&&<div className="lssci-feedback">আবার চেষ্টা করুন। সূত্র: {item.word.split(' ').map(w=>w[0]+'…').join(' ')}{state.failures>=2&&<><p lang="en">{item.word}</p><ModelAudio text={item.word} speak={speak}/><small>উত্তরটি মনে করে নিজে লিখুন।</small></>}</div>}
    <button type="button" className="lssci-primary" disabled={busy||!answer.trim()} onClick={()=>submit(answer)}>যাচাই <ArrowRight size={16}/></button>
   </>}
   {step===1&&!item&&<p role="alert">চাংক লোড হয়নি। পেজ রিফ্রেশ করুন।</p>}
   {step===2&&<>
    {pos===0?<><p>{cfg.listen.meaningMode?'লেখা না দেখে সম্পূর্ণ অডিও শুনে সঠিক বাংলা অর্থ বেছে নিন।':'Listen without the transcript. Which expression did you hear?'}</p>
     <button type="button" className="lssci-primary" disabled={busy||playing} onClick={play}><Headphones size={19}/>{playing?'শুনছেন…':state.heard?'আবার শুনুন':'অডিও শুনুন'}</button>{playing&&<button type="button" className="lssci-secondary" onClick={cancelPlay}>থামান</button>}
     {!state.heard&&<small className="lssci-muted"><Lock size={14}/> সম্পূর্ণ শোনার পরে উত্তর খুলবে।</small>}
     {state.heard&&<div className="lssci-options">{cfg.listen.options.map((o,i)=><button key={i} type="button" disabled={busy||playing} onClick={()=>submit(i)}>{o}</button>)}</div>}
     {retry&&<div className="lssci-feedback">পুরো বাক্যটি মন দিয়ে আবার শুনুন। {state.failures>=2&&<>সঠিক উত্তর: <b>{cfg.listen.options[cfg.listen.correct]}</b>। পুনরায় শুনে নিজেই নির্বাচন করুন।</>}</div>}
    </>:<>
     <div className="lssci-prompt" lang="en">{listen.example}</div>
     {cfg.support>=2?<p>{listen.translation}</p>:<Hint title="অর্থ দেখুন">{listen.translation}</Hint>}
     <p>{day<=60?'এবার লেখা দেখে সম্পূর্ণ শুনুন, তারপর নিজে একই বাক্য বলুন।':'Listen with the transcript, then say the sentence and explain what you understood in your own English.'}</p>
     {!prepared&&<button type="button" className="lssci-secondary" disabled={busy||playing} onClick={play}><Volume2 size={16}/>{playing?'শুনছেন…':state.heard?'✓ আবার শুনুন':'নমুনা শুনুন'}</button>}
     {playing&&<button type="button" className="lssci-secondary" onClick={cancelPlay}>থামান</button>}{state.heard&&recorder()}
    </>}
   </>}
   {step===5&&<>
    {pos===0?<><div className="lssci-prompt" lang="en">{write.gap?.includes('__')?write.gap:'Recall the expression.'}</div>
     {cfg.support>=2?<p>{write.translation}</p>:<Hint title="বাংলা সূত্র">{write.meaning}</Hint>}
     {field('Missing English chunk…')}
     {retry&&<div className="lssci-feedback">সূত্র: {write.word.split(' ').map(w=>w[0]+'…').join(' ')}{state.failures>=2&&<><p lang="en">{write.word}</p><ModelAudio text={write.example} speak={speak}/></>}</div>}
     <button type="button" className="lssci-primary" disabled={busy||!answer.trim()} onClick={()=>submit(answer)}>যাচাই <ArrowRight size={16}/></button>
    </>:pos===1?<><div className="lssci-prompt"><span lang="en">{write.word}</span></div>
     <p>{cfg.support>=2?'কল্পনা করুন, আপনি বন্ধুকে গল্পের মতো একটি ঘটনা বলছেন। এই চাংক দিয়ে নিজের একটি সহজ বাক্য লিখুন। অন্তত ৩টি ইংরেজি শব্দ ব্যবহার করুন।':'Write a new sentence about your life or the situation. Use the expression and at least five English words.'}</p>
     {cfg.support>=2&&<Hint><p>{write.meaning}</p><p lang="en">{cfg.pattern}</p><p lang="en">{write.example}</p></Hint>}
     {cfg.support===1&&<Hint><p lang="en">{cfg.pattern}</p></Hint>}
     {field('Write your own sentence…')}
     {grammar&&grammar.text===answer&&<div className="lssci-feedback"><strong>একবার নিজে সংশোধন করুন</strong>
       {grammar.issues.map((e,i)=><p key={i}><mark>{e.original}</mark> · {e.message}{feedbackCount>=2&&<b> → {e.replacement}</b>}</p>)}
       {feedbackCount>=2&&<button type="button" className="lssci-secondary" disabled={busy} onClick={()=>submit(answer)}>পরামর্শ পর্যালোচনা করেছি · যাচাই</button>}
       <small>নিয়মভিত্তিক পরামর্শ পূর্ণাঙ্গ ব্যাকরণ মূল্যায়ন নয়। অর্থভেদে সঠিক বাক্যেও পরামর্শ আসতে পারে।</small>
      </div>}
     {retry&&<p className="lssci-feedback">লক্ষ্য চাংকটি হুবহু ব্যবহার করুন এবং ন্যূনতম শব্দসংখ্যা পূরণ করুন।</p>}
     <button className="lssci-primary" type="button" disabled={busy||!answer.trim()} onClick={checkSentence}>বাক্য যাচাই <ArrowRight size={16}/></button>
    </>:<><p>আপনার লেখা বাক্যটি নিজের কণ্ঠে বলুন।</p><div className="lssci-prompt" lang="en">{state.ownText||write.word}</div>{recorder()}</>}
   </>}
   {step===7&&<>
    {pos<3?<><div className="lssci-count"><strong>{clock(min)}</strong><span>{bn(pos+1)}/৩ · একই গল্প, কম সময়</span></div>
     <div className="lssci-prompt">{cfg.title}</div>{beginText()}
     {pos===0&&cfg.support>0&&<Hint title="গল্প মনে করার সূত্র"><div className="lssci-tags">{cfg.hints.slice(0,cfg.support===3?5:cfg.support===2?3:2).map((r,i)=><span key={i}>{r.word}{cfg.support===3?' · '+r.meaning:''}</span>)}</div>{cfg.support>=2&&<p lang="en">{cfg.pattern}</p>}</Hint>}
     {pos>0&&<p className="lssci-muted">এবার নোট বা মডেল বাক্য নেই। আগের বক্তব্যটির মূল ধারণা ধরে রাখুন।</p>}
    </>:<>
     <small>{cfg.title}</small><div className="lssci-prompt" lang="en">{pos===3?scenario.first:scenario.follow}</div>
     {cfg.support>=2&&<p>{pos===3?scenario.firstBn:scenario.followBn}</p>}
     {cfg.support>0&&<Hint title="বক্তব্য শুরু করতে সাহায্য">{pos===3?scenario.start:scenario.next}{cfg.support>=2&&<p>নিজের উত্তর দিন, পুরো নমুনা মুখস্থ নয়।</p>}</Hint>}
     {!prepared&&<ModelAudio text={pos===3?scenario.first:scenario.follow} speak={speak}/>}
    </>}
    {recorder()}
   </>}
  </div>}
  <footer className="lssci-foot">AI ছাড়া যাচাই: লিখিত নির্দিষ্ট উত্তর, সময়, অডিও সিগন্যাল ও প্লেব্যাক। কণ্ঠের অর্থ ও উচ্চারণ স্বয়ংক্রিয়ভাবে বিচার করা হয় না।</footer>
 </section>;
}

export function ScientificPracticeReview(props){
 const [open,setOpen]=useState(false);
 return <details className="lf-extra" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>নতুন দক্ষতা চর্চা · ঐচ্ছিক পুনরালোচনা</summary>
  {open&&<ScientificPractice {...props} optional/>}
 </details>;
}
