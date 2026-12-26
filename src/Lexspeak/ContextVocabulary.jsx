import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Volume2, CheckCircle2, ArrowRight, ChevronLeft, RotateCcw } from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { stopAudio } from './audioSession';
import { CV_STEP_LABELS, vocabularyDay, vocabularyQuestion, validVocabularyState, articleParts, exampleParts } from './contextVocabulary';
import './contextVocabulary.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
function errorMessage(error) {
  const m=String(error?.message||'');
  if(/schema cache|Could not find the function|cv30_catalog|query returned no rows|lexspeak_context_vocab_v2/i.test(m))
    return 'Vocabulary আপডেটের SQL ০১–০৭ সম্পূর্ণ হয়েছে কি না দেখুন। তারপর আবার লোড করুন।';
  if(/Context vocabulary introduction pending/i.test(m))return 'প্রথম ধাপের রঙিন অনুচ্ছেদ ও দুই দিকের লিখিত পরীক্ষা আগে শেষ করুন।';
  if(/Read the whole article/i.test(m))return 'পুরো অনুচ্ছেদ ও উদাহরণ পড়ে তারপর পরীক্ষা শুরু করুন।';
  if(/Answer every vocabulary/i.test(m))return 'প্রতিটি প্রশ্নের উত্তর লিখুন বা নির্বাচন করুন।';
  if(/Listen to each/i.test(m))return 'প্রতিটি নমুনা শেষ পর্যন্ত শুনুন।';
  if(/progress changed/i.test(m))return 'অন্য ট্যাবে অগ্রগতি বদলেছে। আবার লোড করুন।';
  if(/Lesson locked|Review due|Review changed/i.test(m))return 'পাঠের লক বা রিভিউ বাকি আছে। কোর্স রিলোড করুন।';
  return 'চর্চা সেভ হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'+(m?' ('+m+')':'');
}
function HighlightedExample({item}) {
  return <span lang="en" className="lscv-example-text">
    {exampleParts(item.example,item.word).map((p,i)=>p.highlight?<strong key={i}>{p.text}</strong>:<React.Fragment key={i}>{p.text}</React.Fragment>)}
  </span>;
}
function Article({lesson,speak}) {
  const [audio,setAudio]=useState({index:-1,status:''});
  const play=(item,index)=>{
    setAudio({index,status:'playing'});
    speak(item.example,
      ()=>setAudio(a=>a.index===index?{index,status:'done'}:a),
      ()=>setAudio(a=>a.index===index?{index,status:'error'}:a));
  };
  return <div className="lscv-article">
    <div className="lscv-reading">
      <div className="lscv-article-heading"><BookOpen size={20} aria-hidden="true"/><h3>{lesson.title}</h3></div>
      {lesson.paragraph.split(/\n\s*\n/).map((paragraph,sectionIndex)=><p key={sectionIndex} className="lscv-paragraph" lang="bn" style={sectionIndex?{marginTop:"1.15em"}:undefined}>
        {articleParts({...lesson,paragraph}).map((part,i)=>part.item?
          <span key={i} className={'lscv-inline lscv-color-'+(part.index%5)}>
            <strong lang="en">{part.item.word}</strong> <span>({part.item.meaning})</span>
          </span>:<React.Fragment key={i}>{part.text}</React.Fragment>)}
      </p>)}
    </div>
    <h4 className="lscv-subheading">শব্দগুলো বাস্তব বাক্যে</h4>
    <div className="lscv-examples">
      {lesson.items.map((item,i)=><article key={i} className={'lscv-example lscv-color-'+(i%5)}>
        <div className="lscv-example-main">
          <div className="lscv-word-label"><strong lang="en">{item.word}</strong><span>{item.meaning}</span></div>
          <HighlightedExample item={item}/>
          <small>{item.translation}</small>
          {audio.index===i&&audio.status==='error'&&<small role="alert">অডিও চালু হয়নি। আবার শুনতে চাপুন।</small>}
        </div>
        <button type="button" className="lscv-icon-btn" onClick={()=>play(item,i)} aria-label={'নমুনা শুনুন: '+item.word}>
          {audio.index===i&&audio.status==='done'?<CheckCircle2 size={19}/>:<Volume2 size={19}/>}
        </button>
      </article>)}
    </div>
  </div>;
}
function Prompt({question:q,step}) {
  if(q.kind==='b2e') return <>
    <small>{step===7?'প্রথমে মুখে বলুন, তারপর ইংরেজি লিখুন':'আজ শেখা নির্দিষ্ট ইংরেজি শব্দ বা চাংক লিখুন'}</small>
    <h3 lang="bn">{q.item.meaning}</h3>
  </>;
  if(q.kind==='e2b'||q.kind==='choice') return <>
    <small>{q.kind==='choice'?'তিনটি বাংলা অর্থের মধ্যে সঠিকটি বেছে নিন':'আজকের প্রাসঙ্গিক বাংলা অর্থ লিখুন'}</small>
    <h3 lang="en">{q.item.word}</h3>
    <HighlightedExample item={q.item}/>
  </>;
  return <>
    <small>{q.kind==='listen'?'অডিওটি পুরো শুনুন, একইভাবে বলুন, তারপর ফাঁকা শব্দ লিখুন':'বাক্যের ফাঁকা অংশে শেখা নির্দিষ্ট ইংরেজি শব্দ লিখুন'}</small>
    <h3 lang="en">{q.item.gap}</h3>
    <p>অর্থের ইঙ্গিত: <b>{q.item.meaning}</b></p>
  </>;
}
function RoundResults({lesson,snapshot}) {
  const correct=snapshot.results.filter(r=>r.correct).length;
  return <div className="lscv-results" aria-live="polite">
    <div className={'lscv-result-top '+(snapshot.passed?'lscv-success':'lscv-warn')}>
      <div><strong>{snapshot.passed?'সব শব্দ আয়ত্তের পরীক্ষা সম্পন্ন':'ভুলগুলো দেখে আবার মনে করুন'}</strong>
      <p>এই চেষ্টায় সঠিক {bn(correct)}/{bn(snapshot.results.length)} · ভুল {bn(snapshot.results.length-correct)}টি</p></div>
      {snapshot.passed?<CheckCircle2 size={29}/>:<RotateCcw size={25}/>}
    </div>
    <div className="lscv-stat-grid">
      <div><small>প্রথম রাউন্ডে মোট সঠিক</small><strong>{snapshot.firstCorrect==null?'—':bn(snapshot.firstCorrect)}/{bn(snapshot.total)}</strong></div>
      <div><small>এ পর্যন্ত সঠিক</small><strong>{bn(snapshot.mastered)}/{bn(snapshot.total)}</strong></div>
      <div><small>ভুল বাকি</small><strong>{bn(snapshot.pending.length)}</strong></div>
    </div>
    {!!snapshot.results.length&&<div className="lscv-answer-results">
      {snapshot.results.map(r=>{
        const q=vocabularyQuestion(lesson,r.id,snapshot.round);
        if(!q)return null;
        const prompt=q.english?q.item.meaning:q.item.word;
        return <article key={r.id} className={'lscv-answer-row '+(r.correct?'is-right':'is-wrong')}>
          <div className="lscv-answer-heading"><b>{prompt}</b><span>{r.correct?'✓ সঠিক':'× ভুল'}</span></div>
          <p>আপনার উত্তর: <b lang={q.english?'en':'bn'}>{r.given}</b></p>
          <p>শেখানো উত্তর: <b lang={q.english?'en':'bn'}>{r.expected}</b></p>
          {!r.correct&&<><HighlightedExample item={q.item}/><small>{q.item.translation}</small></>}
        </article>;
      })}
    </div>}
  </div>;
}
function ActiveVocabulary({day,step,uid,speak,onStatus,optional=false,catchup=false,onContinue}) {
  const lesson=vocabularyDay(day);
  const [snapshot,setSnapshot]=useState(null);
  const [busy,setBusy]=useState(true),[error,setError]=useState('');
  const [answers,setAnswers]=useState({}),[heard,setHeard]=useState({});
  const [index,setIndex]=useState(0),[checked,setChecked]=useState(false),[wait,setWait]=useState(0);
  const [audioError,setAudioError]=useState('');
  const generation=useRef(0), inFlight=useRef(false), top=useRef(null), input=useRef(null);
  const status=useRef(onStatus);status.current=onStatus;
  const request=async(action='get',payload={})=>{
    if(inFlight.current)return;
    const g=generation.current;
    inFlight.current=true;setBusy(true);setError('');
    if(action!=='get')stopAudio();
    try{
      const {data,error:err}=await supabase.rpc('lexspeak_context_vocab_v2',{
        p_day:day,p_step:step,p_action:action,p_payload:payload,
      });
      if(g!==generation.current)return;
      if(err)throw err;
      if(!validVocabularyState(data,day,step))throw Error('Invalid vocabulary response');
      setSnapshot(data);setWait(Math.max(0,Math.min(90,Number(data.waitSeconds)||0)));
      if(action==='get'||action==='start'||action==='retry'){
        setAnswers({});setHeard({});setIndex(0);setAudioError('');
      }
      status.current?.({day,step,ready:data.passed===true,done:data.mastered,total:data.total,phase:data.phase});
      if(catchup&&action==='get'&&data.passed===true)onContinue?.();
      if(action!=='get')requestAnimationFrame(()=>top.current?.scrollIntoView({block:'start',behavior:'smooth'}));
    }catch(e){
      if(g===generation.current)setError(errorMessage(e));
    }finally{
      if(g===generation.current){inFlight.current=false;setBusy(false);}
    }
  };
  useEffect(()=>{
    generation.current++;inFlight.current=false;
    if(!optional)status.current?.({day,step,ready:false});
    request('get');
    return ()=>{generation.current++;inFlight.current=false;stopAudio();};
  },[day,step,uid]);
  useEffect(()=>{
    if(snapshot?.phase!=='study'||wait<=0)return;
    const id=setTimeout(()=>setWait(w=>Math.max(0,w-1)),1000);
    return ()=>clearTimeout(id);
  },[snapshot?.phase,wait]);
  
  if(!lesson)return <p role="alert" className="lscv-error">এই দিনের Vocabulary পাঠ পাওয়া যায়নি।</p>;
  const pending=snapshot?.phase==='test'?snapshot.pending:[];
  const currentId=pending[index];
  const q=currentId?vocabularyQuestion(lesson,currentId,snapshot.round):null;
  const answered=id=>Boolean(String(answers[id]||'').trim())&&(!id.endsWith(':listen')||heard[id]);
  const completed=pending.filter(answered).length;
  const allAnswered=pending.length>0&&completed===pending.length;
  const changeIndex=i=>{stopAudio();setAudioError('');setIndex(i);};
  const setAnswer=value=>setAnswers(a=>({...a,[currentId]:value}));
  const play=()=>{
    setAudioError('');
    const g=generation.current,id=currentId;
    speak(q.item.example,()=>{if(g===generation.current)setHeard(h=>({...h,[id]:true}));},
      ()=>{if(g===generation.current)setAudioError('নমুনা চালু হয়নি। আবার শুনুন।');});
  };
  const submit=()=>{if(!allAnswered||busy)return;request('submit',{
    round:snapshot.round,
    answers:Object.fromEntries(pending.map(id=>[id,String(answers[id]).trim()])),
    heard:pending.filter(id=>heard[id]),
  });};
  return <section className="lscv-shell" ref={top} aria-label="প্রসঙ্গভিত্তিক শব্দ শেখা">
    <header className="lscv-header">
      <span className="lscv-header-icon"><BookOpen size={23}/></span>
      <div><span className="lscv-kicker">দিন {bn(day)} · Vocabulary in Context</span>
      <h3>{step===0?'গল্প ও প্রসঙ্গে শব্দ শিখুন':CV_STEP_LABELS[step]}</h3></div>
      <span className="lscv-tag">{snapshot?.passed?'সম্পন্ন':optional?'ঐচ্ছিক রিভিশন':'বাধ্যতামূলক'}</span>
    </header>
    {catchup&&<p className="lscv-instruction">আগেই এই দিনের কয়েকটি ধাপ শেষ করেছেন। সম্প্রসারিত ৩০ শব্দের পাঠ ও বাকি পরীক্ষা শেষ করুন; আগের সম্পন্ন ধাপ এবং সঠিক উত্তর সংরক্ষিত থাকবে।</p>}
    {error&&<div role="alert" className="lscv-error">{error} <button className="lscv-link" type="button" disabled={busy} onClick={()=>request('get')}>আবার লোড করুন</button></div>}
    {!snapshot&&<div className="lscv-loading" role="status">{busy?'চর্চা লোড হচ্ছে…':'চর্চা চালু করতে আবার লোড করুন।'}</div>}
    {snapshot?.phase==='study'&&<>
      <p className="lscv-instruction">গল্পের প্রতিটি বাক্যের রঙিন শব্দ বা কথ্য চাংক ও বাংলা অর্থ পড়ুন। ৩০টি উদাহরণ দেখুন, অডিও শুনুন ও মুখে বলুন। পরীক্ষায় বাংলা অর্থ দেখে ইংরেজি লিখবেন; ইংরেজি শব্দ দেখে তিনটি বাংলা অর্থের মধ্যে সঠিকটি বেছে নেবেন। পরীক্ষা শুরু করলে অনুচ্ছেদ ও উত্তরগুলো আড়াল হবে।</p>
      <Article lesson={lesson} speak={speak}/>
      {snapshot.mastered>0&&<p className="lscv-muted">আগের পরীক্ষায় আয়ত্ত করা {bn(snapshot.mastered)}টি উত্তর সংরক্ষিত আছে। এখন বাকি {bn(snapshot.pending.length)}টি উত্তর দিন।</p>}
      <label className="lscv-confirm"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/> আমি সম্পূর্ণ গল্প ও {bn(lesson.items.length)}টি উদাহরণ পড়েছি।</label>
      <button type="button" className="lscv-primary" disabled={busy||!checked||wait>0} onClick={()=>request('start',{read:true})}>
        {busy?'অপেক্ষা করুন…':wait>0?'পড়ার সময় · '+bn(wait)+' সেকেন্ড':'না দেখে '+bn(snapshot.pending.length)+' প্রশ্নের পরীক্ষা শুরু করুন'} <ArrowRight size={18}/>
      </button>
    </>}
    {snapshot?.phase==='test'&&q&&<>
      <div className="lscv-test-progress"><span>{snapshot.round>1?'ভুলের পুনঃপরীক্ষা':'মনে করে উত্তর দিন'} · চেষ্টা {bn(snapshot.round)}</span><b>{bn(completed)}/{bn(pending.length)} উত্তর</b></div>
      <progress className="lscv-progress" value={completed} max={pending.length}/>
      <div className="lscv-question">
        <div className="lscv-q-number">প্রশ্ন {bn(index+1)}/{bn(pending.length)}</div>
        <Prompt question={q} step={step}/>
        {q.kind==='listen'&&<>
          <button type="button" className="lscv-secondary" disabled={busy} onClick={play}><Volume2 size={18}/> {heard[currentId]?'✓ সম্পূর্ণ শোনা হয়েছে · আবার শুনুন':'নমুনা শুনুন'}</button>
          {audioError&&<p className="lscv-error" role="alert">{audioError}</p>}
        </>}
        {q.kind==='choice'?<div className="lscv-options" role="group" aria-label="বাংলা অর্থ">
          {q.options.map(option=><button type="button" key={option} className={answers[currentId]===option?'selected':''} aria-pressed={answers[currentId]===option} disabled={busy} onClick={()=>setAnswer(option)}>{option}</button>)}
        </div>:<label className="lscv-input-label">{q.english?'ইংরেজি উত্তর':'বাংলা অর্থ'}
          <input key={currentId} ref={input} type="text" lang={q.english?'en':'bn'} autoComplete="off" autoCorrect="off" spellCheck={false}
            maxLength={200} value={answers[currentId]||''} disabled={busy||(q.kind==='listen'&&!heard[currentId])}
            placeholder={q.english?'ইংরেজিতে লিখুন…':'বাংলায় লিখুন…'} onChange={e=>setAnswer(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&answered(currentId)){e.preventDefault();if(index<pending.length-1)changeIndex(index+1);}}}/>
        </label>}
      </div>
      <div className="lscv-test-nav">
        <button type="button" className="lscv-secondary" disabled={busy||index===0} onClick={()=>changeIndex(index-1)}><ChevronLeft size={17}/> আগের প্রশ্ন</button>
        <span>{bn(index+1)} / {bn(pending.length)}</span>
        <button type="button" className="lscv-primary" disabled={busy||index===pending.length-1||!answered(currentId)} onClick={()=>changeIndex(index+1)}>পরের প্রশ্ন <ArrowRight size={17}/></button>
      </div>
      <div className="lscv-question-dots" aria-label="প্রশ্নের তালিকা">
        {pending.map((id,i)=><button type="button" key={id} aria-label={'প্রশ্ন '+bn(i+1)+(answered(id)?', উত্তর হয়েছে':'')} className={(i===index?'current ':'')+(answered(id)?'answered':'')} disabled={busy} onClick={()=>changeIndex(i)}>{bn(i+1)}</button>)}
      </div>
      <button type="button" className="lscv-primary lscv-submit" disabled={busy||!allAnswered} onClick={submit}>{busy?'যাচাই হচ্ছে…':'সব উত্তর যাচাই করুন'} <CheckCircle2 size={19}/></button>
      {!allAnswered&&<small className="lscv-muted">সব প্রশ্নের উত্তর না দিলে জমা দেওয়া যাবে না।</small>}
    </>}
    {snapshot?.phase==='review'&&<>
      <RoundResults lesson={lesson} snapshot={snapshot} step={step}/>
      <p className="lscv-instruction">ভুল উত্তরগুলো এখন ভালো করে পড়ুন। পুনঃপরীক্ষায় এগুলো আড়াল হবে এবং শুধু ভুল প্রশ্নগুলো আবার আসবে।</p>
      <button type="button" className="lscv-primary" disabled={busy} onClick={()=>request('retry',{round:snapshot.round})}><RotateCcw size={18}/> ভুল {bn(snapshot.pending.length)}টি প্রশ্নের পুনঃপরীক্ষা</button>
    </>}
    {snapshot?.phase==='done'&&<>
      <div className="lscv-result-top lscv-success"><div><strong>✓ {bn(snapshot.total)}/{bn(snapshot.total)} সঠিক · Vocabulary সম্পন্ন</strong><p>প্রথম রাউন্ড শেষে {bn(snapshot.firstCorrect??snapshot.total)}/{bn(snapshot.total)} সঠিক · মোট চেষ্টা {bn(snapshot.round)}।</p></div><CheckCircle2 size={28}/></div>
      <details className="lscv-details"><summary>সর্বশেষ ফলাফল দেখুন</summary><RoundResults lesson={lesson} snapshot={snapshot} step={step}/></details>
      {step===0&&<details className="lscv-details"><summary>অনুচ্ছেদ ও উদাহরণ আবার পড়ুন</summary><Article lesson={lesson} speak={speak}/></details>}
      {catchup?<button type="button" className="lscv-primary" onClick={onContinue}>বর্তমান ধাপের Vocabulary চর্চায় যান <ArrowRight size={18}/></button>:!optional&&<p className="lscv-muted">এবার নিচের পুরোনো বাধ্যতামূলক চর্চাগুলো শেষ করুন।</p>}
    </>}
  </section>;
}
function CurrentVocabulary(props) {
  const [introDone,setIntroDone]=useState(props.step===0);
  // A learner who began the day before this upgrade must study the article
  // once before the vocabulary in a later current step is tested.
  if(!introDone&&props.step>0)return <ActiveVocabulary key="intro" {...props} step={0}
    catchup onStatus={v=>props.onStatus?.({...v,step:props.step,ready:false,catchup:true})} onContinue={()=>setIntroDone(true)}/>;
  return <ActiveVocabulary key={'current-'+props.step} {...props}/>;
}
export default function ContextVocabulary({current,...props}) {
  const [open,setOpen]=useState(false);
  if(current)return <CurrentVocabulary {...props}/>;
  // Already-completed steps are grandfathered; learners may voluntarily practise.
  return <section className="lscv-optional">
    {!open?<button type="button" className="lscv-secondary" onClick={()=>setOpen(true)}><BookOpen size={18}/> এই সম্পন্ন ধাপের Vocabulary রিভিশন খুলুন</button>
      :<ActiveVocabulary {...props} optional/>}
  </section>;
}
