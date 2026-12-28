import RecordControls from "./RecordControls";
import {GrammarField} from "./GrammarField";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Volume2, CheckCircle2, ArrowRight, ChevronLeft, RotateCcw, Lock, Unlock, ChevronDown } from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { stopAudio } from './audioSession';
import { CV_STEP_LABELS, vocabularyDay, vocabularyQuestion, validVocabularyState, articleParts, exampleParts } from './contextVocabulary';
import { practicePatterns } from './patternPractice';
import './contextVocabulary.css';
import ArticleReadingClock, { useArticleReadingClock } from './ArticleReadingClock';
import OralChunkPractice, {useOralChunkProgress,StorySection} from './OralChunkPractice';
import './modernLesson.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
function errorMessage(error) {
  const m=String(error?.message||'');
  if(/schema cache|Could not find the function|cv_chunk_catalog|query returned no rows|lexspeak_context_chunks_v2/i.test(m))
    return 'চাংক আপডেটের SQL ফাইলগুলো সম্পূর্ণ হয়েছে কি না দেখুন। তারপর আবার লোড করুন।';
  if(/Context vocabulary introduction pending|Chunk introduction pending/i.test(m))return 'প্রথম ধাপের গল্প, তিনটি মৌখিক চর্চা ও চাংক পরীক্ষা আগে শেষ করুন।';
  if(/Oral practice pending/i.test(m))return 'তিনটি মৌখিক অনুশীলন সম্পন্ন করুন।';
  if(/Reading timer pending/i.test(m))return 'নির্ধারিত পড়ার সময় সম্পূর্ণ না হলে পরীক্ষা শুরু করা যাবে না।';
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
    speak(item.standalone ? item.example : [item.word,item.example],
      ()=>setAudio(a=>a.index===index?{index,status:'done'}:a),
      ()=>setAudio(a=>a.index===index?{index,status:'error'}:a));
  };
  return <div className="lscv-article">
    <div className="lscv-reading">
      <div className="lscv-article-heading"><BookOpen size={20} aria-hidden="true"/><h3>{lesson.title}</h3></div>
      {articleParts(lesson).map((section,i)=><StorySection key={i} lesson={lesson} section={section}/>)}
    </div>
    <details className="lscv-details ls2-examples"><summary>{bn(lesson.items.length)}টি চাংকের অডিও ও উদাহরণ</summary>
    <div className="lscv-examples">
      {lesson.items.map((item,i)=><article key={i} className={'lscv-example lscv-color-'+(i%5)}>
        <div className="lscv-example-main">
          <div className="lscv-word-label"><strong lang="en">{item.word}</strong><span>{item.meaning}</span></div>
          <HighlightedExample item={item}/>
          <small>{item.translation}</small>
          {audio.index===i&&audio.status==='error'&&<small role="alert">অডিও চালু হয়নি। আবার শুনতে চাপুন।</small>}
        </div>
        <button type="button" className="lscv-icon-btn" onClick={()=>play(item,i)} aria-label={'চাংক ও নমুনা শুনুন: '+item.word}>
          {audio.index===i&&audio.status==='done'?<CheckCircle2 size={19}/>:<Volume2 size={19}/>}
        </button>
      </article>)}
    </div>
    </details>
  </div>;
}
function Prompt({question:q,step}) {
  if(q.kind==='b2e') return <>
    <small>{step===7?'প্রথমে মুখে বলুন, তারপর ইংরেজি লিখুন':'বাংলা অর্থ দেখে আজ শেখা নির্দিষ্ট পুরো চাংক মুখে বলুন ও লিখুন'}</small>
    <h3 lang="bn">{q.item.meaning}</h3>
  </>;
  if(q.kind==='choice') return <>
    <small>তিনটি বাংলা অর্থের মধ্যে সঠিকটি বেছে নিন</small>
    <h3 lang="en">{q.item.word}</h3>
    <HighlightedExample item={q.item}/>
  </>;
  return <>
    <small>{q.kind==='listen'?'অডিওটি পুরো শুনুন, একইভাবে বলুন, তারপর ফাঁকা চাংক লিখুন':'বাক্যের ফাঁকা অংশে শেখা পুরো ইংরেজি চাংক লিখুন'}</small>
    <h3 lang="en">{q.item.gap}</h3>
    {q.item.standalone&&<><small>সম্পূর্ণ কথ্য expression দিয়ে ফাঁকা উত্তরটি পূরণ করুন।</small>{q.item.gapContext&&<p className="lscv-muted">গল্পের প্রসঙ্গ: {q.item.gapContext}</p>}</>}
    <p>অর্থের ইঙ্গিত: <b>{q.item.meaning}</b></p>
  </>;
}
function RoundResults({lesson,snapshot}) {
  const correct=snapshot.results.filter(r=>r.correct).length;
  return <div className="lscv-results" aria-live="polite">
    <div className={'lscv-result-top '+(snapshot.passed?'lscv-success':'lscv-warn')}>
      <div><strong>{snapshot.passed?'সব চাংক আয়ত্তের পরীক্ষা সম্পন্ন':'ভুলগুলো দেখে আবার মনে করুন'}</strong>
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

// Sentence construction uses the same indexed words as the first step's article.
export const sentenceTokens = value => (String(value ?? '').toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) || []);
export function validTargetSentence(text, target, standalone=false) {
  const tokens=sentenceTokens(text), wanted=sentenceTokens(target);
  return (tokens.length>=3 || (standalone && tokens.length===2 && wanted.length===2)) && wanted.length>=2 && tokens.some((_,i)=>wanted.every((word,j)=>tokens[i+j]===word));
}
export function validSentencePair(one,two,target,standalone=false) {
  const a=sentenceTokens(one),b=sentenceTokens(two);
  return a.length>=2&&b.length>=2&&a.join(' ')!==b.join(' ')&&(validTargetSentence(one,target,standalone)||validTargetSentence(two,target,standalone));
}
export function detectWritingWords(entries,text) {
  return entries.filter(({item})=>validTargetSentence(text,item.word,item.standalone));
}
export function completedSentenceIndices(items, rows) {
  return new Set((rows||[]).filter(r=>{
    const item=items[Number(r.item_index)];
    return item&&r.recorded===true&&sentenceTokens(r.target_word).join(' ')===sentenceTokens(item.word).join(' ')&&validSentencePair(r.sentence_one,r.sentence_two,item.word,item.standalone)
      &&items.some(w=>validTargetSentence(r.sentence_one,w.word,w.standalone))&&items.some(w=>validTargetSentence(r.sentence_two,w.word,w.standalone));
  }).map(r=>Number(r.item_index)));
}
function SentenceBuilder({day,uid,onStatus,optional=false}) {
  const lesson=vocabularyDay(day);
  const items=lesson?.items||[];
  const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [loaded,setLoaded]=useState(false),[retry,setRetry]=useState(0);
  const [revealed,setRevealed]=useState({}),[draft,setDraft]=useState({one:'',two:''});
  const [recording,setRecording]=useState(false),[starting,setStarting]=useState(false),[audioUrl,setAudioUrl]=useState(''),[played,setPlayed]=useState(false);
  const [elapsed,setElapsed]=useState(0);const startedAt=useRef(0),endedAt=useRef(0);
  const recorder=useRef(null),streamRef=useRef(null),clip=useRef(''),generation=useRef(0),alive=useRef(false),savingRef=useRef(false),startingRef=useRef(null),coverage=useRef(0);
  const status=useRef(onStatus);status.current=onStatus;
  const patterns=useMemo(()=>practicePatterns(day),[day]);
  const completed=completedSentenceIndices(items,rows);
  const remaining=items.map((item,index)=>({item,index})).filter(x=>!completed.has(x.index));
  const {one='',two=''}=draft;
  const firstMatches=detectWritingWords(remaining,one),secondMatches=detectWritingWords(remaining,two);
  const matchedIndices=new Set([...firstMatches,...secondMatches].map(x=>x.index));
  const matches=remaining.filter(x=>matchedIndices.has(x.index));
  const pairValid=firstMatches.length>0&&secondMatches.length>0&&sentenceTokens(one).join(' ')!==sentenceTokens(two).join(' ');
  const savedPairCount=new Set(rows.filter(r=>completed.has(Number(r.item_index))).map(r=>JSON.stringify([sentenceTokens(r.sentence_one).join(' '),sentenceTokens(r.sentence_two).join(' ')]))).size;
  const blocked=starting||recording||saving;
  const total=items.length;
  const report=(data)=>{
    const done=completedSentenceIndices(items,data).size;
    if(!optional)status.current?.({day,step:5,ready:total===(day===6?31:30)&&done===total,done,total,phase:done===total?'done':'sentence-practice'});
  };
  const releaseClip=()=>{
    if(clip.current)URL.revokeObjectURL(clip.current);
    clip.current='';coverage.current=0;
  };
  const invalidateClip=()=>{generation.current++;releaseClip();setAudioUrl('');setPlayed(false);setElapsed(0);};
  useEffect(()=>{
    alive.current=true;let live=true;
    setLoading(true);setLoaded(false);setError('');
    if(!optional)status.current?.({day,step:5,ready:false,done:0,total,phase:'sentence-practice'});
    (async()=>{
      try{
        const {data,error:e}=await supabase.rpc('lexspeak_chunk_sentences_v2',{p_day:day,p_action:'get',p_payload:{}});
        if(e)throw e;
        if(!Array.isArray(data))throw Error('Invalid chunk practice response');
        if(live){setRows(data);setLoaded(true);report(data||[]);}
      }catch(e){if(live)setError('অনুশীলনের অগ্রগতি লোড হয়নি। আবার চেষ্টা করুন। '+(e?.message||''));}
      finally{if(live)setLoading(false);}
    })();
    return ()=>{
      live=false;alive.current=false;generation.current++;
      try{if(recorder.current?.state==='recording')recorder.current.stop();}catch{}
      streamRef.current?.getTracks?.().forEach(t=>t.stop());releaseClip();
    };
  },[day,uid,retry]);
  useEffect(()=>{if(!recording)return;const timer=setInterval(()=>setElapsed(Math.floor(((endedAt.current||performance.now())-startedAt.current)/1000)),200);return()=>clearInterval(timer);},[recording]);
  const updateDraft=(key,value)=>{
    if(blocked||!loaded)return;
    invalidateClip();setDraft(prev=>({...prev,[key]:value}));
    setError('');
  };
  const startRecording=async()=>{
    if(!pairValid||blocked||startingRef.current||!loaded)return;
    const request={};startingRef.current=request;setStarting(true);invalidateClip();setError('');endedAt.current=0;
    const g=generation.current;let stream;
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('এই ব্রাউজারে অডিও রেকর্ডিং সমর্থিত নয়।');
      stopAudio();
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!alive.current||g!==generation.current){stream.getTracks().forEach(t=>t.stop());return;}
      streamRef.current=stream;
      const mr=new MediaRecorder(stream),chunks=[];
      recorder.current=mr;
      mr.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
      mr.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop());
        if(!alive.current||g!==generation.current)return;
        setRecording(false);setElapsed(Math.max(0,Math.floor(((endedAt.current||performance.now())-startedAt.current)/1000)));
        const blob=new Blob(chunks,{type:mr.mimeType||'audio/webm'});
        if(!blob.size){setError('রেকর্ডিং পাওয়া যায়নি। আবার রেকর্ড করুন।');return;}
        releaseClip();clip.current=URL.createObjectURL(blob);setAudioUrl(clip.current);setPlayed(false);
      };
      mr.onerror=()=>{stream.getTracks().forEach(t=>t.stop());if(alive.current&&g===generation.current){invalidateClip();setRecording(false);setError('রেকর্ডিং ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');}};
      startedAt.current=performance.now();mr.start();setRecording(true);
      stream.getAudioTracks?.()[0]?.addEventListener('ended',()=>{if(mr.state==='recording')mr.stop();},{once:true});
    }catch(e){stream?.getTracks().forEach(t=>t.stop());if(alive.current&&g===generation.current)setError(e?.message||'মাইক্রোফোন চালু করা যায়নি।');}
    finally{if(alive.current&&startingRef.current===request){startingRef.current=null;setStarting(false);}}
  };
  const stopRecording=()=>{if(startingRef.current){startingRef.current=null;generation.current++;setStarting(false);return;}if(recorder.current?.state==='recording'){endedAt.current=performance.now();recorder.current.stop();}};
  const trackPlayback=e=>{
    const t=e.currentTarget.currentTime;
    if(t<=coverage.current+1.5)coverage.current=Math.max(coverage.current,t);
  };
  const seekPlayback=e=>{
    if(e.currentTarget.currentTime>coverage.current+0.4){coverage.current=0;setPlayed(false);e.currentTarget.currentTime=0;}
  };
  const finishPlayback=e=>{
    const audio=e.currentTarget,end=Number.isFinite(audio.duration)?audio.duration:audio.currentTime;
    if(end>0&&coverage.current>=end-0.5)setPlayed(true);
    else {setPlayed(false);setError('রেকর্ডিং শুরু থেকে শেষ পর্যন্ত শুনুন।');}
  };
  const saveItem=async()=>{
    if(!loaded||!pairValid||!matches.length||!audioUrl||!played||blocked||savingRef.current)return;
    savingRef.current=true;setSaving(true);setError('');
    try{
      // Server derives all matching chunks from the versioned catalog; old
      // vocabulary sentence rows are untouched.
      const {data,error:e}=await supabase.rpc('lexspeak_chunk_sentences_v2',{
        p_day:day,p_action:'save',p_payload:{one:one.trim(),two:two.trim(),recorded:true}
      });
      if(e)throw e;if(!alive.current)return;
      if(!Array.isArray(data))throw Error('Invalid chunk practice response');
      const next=data;
      const saved=completedSentenceIndices(items,next);
      setRows(next);setRevealed(prev=>{const n={...prev};saved.forEach(index=>delete n[index]);return n;});
      setDraft({one:'',two:''});invalidateClip();report(next);
    }catch(e){if(alive.current)setError('অনুশীলন সেভ হয়নি। আবার চেষ্টা করুন। '+(e?.message||''));}
    finally{savingRef.current=false;if(alive.current)setSaving(false);}
  };
  if(total!==(day===6?31:30))return <p role="alert" className="lscv-error">এই দিনের চাংকের তালিকা সম্পূর্ণ পাওয়া যায়নি।</p>;
  return <section className="lscv-shell lscv-builder" aria-label="বাংলা অর্থ থেকে বাক্য তৈরি">
    <header className="lscv-header lscv-builder-header">
      <span className="lscv-header-icon"><BookOpen size={25} aria-hidden="true"/></span>
      <div><span className="lscv-kicker">দিন {bn(day)} · ধাপ ৬</span><h3>নিজের মতো করে ইংরেজি বাক্য তৈরি করুন</h3></div>
      <span className="lscv-tag">{optional?'পুনরায় চর্চা':'বাধ্যতামূলক'}</span>
    </header>
    <div className="lscv-builder-instructions">
      <p className="lscv-instruction">“{lesson.articleTitle || lesson.title}” গল্পের শেখানো চাংকগুলো দিয়ে নিজের অভিজ্ঞতা বা গল্পের ঘটনা নিয়ে লিখুন। আজকের শেখানো প্যাটার্ন ব্যবহার করতে পারেন, অথবা নিজের মতো লিখতে পারেন। প্রতিটি বাক্যে আজকের অবশিষ্ট তালিকার অন্তত একটি সম্পূর্ণ চাংক ব্যবহার করুন। সাধারণ বাক্যে অন্তত ৩টি শব্দ; শেখানো দুই-শব্দের স্বয়ংসম্পূর্ণ expression-ও গ্রহণযোগ্য। এক বা একাধিক মিল স্বয়ংক্রিয়ভাবে শনাক্ত হবে।</p>
      <ol className="lscv-builder-flow" aria-label="অনুশীলনের নিয়ম">
        <li><span>১</span> দুটি আলাদা বাক্য লিখুন</li><li><span>২</span> শনাক্ত চাংক দেখুন</li><li><span>৩</span> রেকর্ড করে শুনুন</li><li><span>৪</span> সেভ করে আবার লিখুন</li>
      </ol>
    </div>
    <div className="lscv-pattern-bank">
      <h4>প্রথম ধাপে শেখা সব প্যাটার্ন</h4>
      <div className="lscv-pattern-grid">{patterns.map((p)=><article key={p.id} className="lscv-pattern-card"><b lang="en">{p.displayPattern||p.pattern}</b><small>{p.smartTip||p.meaningBn||p.trigger}</small></article>)}</div>
    </div>
    <div className="lscv-builder-progress" aria-live="polite">
      <div className="lscv-progress-heading"><div><small>চাংক সম্পন্ন</small><b>{bn(completed.size)}<span>/{bn(total)}</span></b></div><div className="lscv-progress-count"><small>বাক্য সম্পন্ন</small><b>{bn(savedPairCount*2)}<span>টি</span></b></div></div>
      <progress aria-label="সম্পন্ন চাংকের অগ্রগতি" value={completed.size} max={total}/>
      <small>বাকি {bn(remaining.length)}টি · প্রতি চেষ্টায় দুটি বাক্য ও রেকর্ডিং</small>
    </div>
    {loading&&<p className="lscv-loading">আপনার আগের অগ্রগতি লোড হচ্ছে…</p>}
    {error&&<p role="alert" className="lscv-error">{error}{!loaded&&!loading&&<button type="button" className="lscv-link" onClick={()=>setRetry(x=>x+1)}>আবার লোড করুন</button>}</p>}
    {loaded&&remaining.length>0&&<>
      <details className="lscv-wordbank lscv-wordbank-toggle">
        <summary className="lscv-wordbank-summary">
          <span className="lscv-wordbank-symbol"><BookOpen size={20} aria-hidden="true"/></span>
          <span className="lscv-wordbank-summary-text"><strong>অবশিষ্ট চাংকের তালিকা</strong><small><span className="lscv-toggle-closed">প্রয়োজনে তালিকা খুলুন</span><span className="lscv-toggle-open">তালিকা লুকান</span></small></span>
          <span className="lscv-wordbank-count">{bn(remaining.length)}টি বাকি</span><ChevronDown className="lscv-toggle-chevron" size={20} aria-hidden="true"/>
        </summary>
        <div className="lscv-wordbank-content">
          <p className="lscv-muted">চাংক নির্বাচন করতে হবে না। ইংরেজি মনে না পড়লে সংশ্লিষ্ট তালা খুলুন। সেভ হলে শনাক্ত চাংক তালিকা থেকে সরে যাবে।</p>
          <div className="lscv-wordbank-grid">
            {remaining.map(({item,index})=><div key={index} className={'lscv-wordcard'+(matchedIndices.has(index)?' is-detected':'')}>
              <div className="lscv-word-label-static">{matchedIndices.has(index)&&<CheckCircle2 size={16} aria-label="শনাক্ত হয়েছে"/>}<span>{item.meaning}</span></div>
              <button type="button" className="lscv-wordreveal" aria-label={(revealed[index]?'ইংরেজি লুকান: ':'ইংরেজি দেখুন: ')+item.meaning} aria-expanded={!!revealed[index]} disabled={blocked} onClick={()=>setRevealed(prev=>({...prev,[index]:!prev[index]}))}>{revealed[index]?<Unlock size={15}/>:<Lock size={15}/>} {revealed[index]?'লুকান':'ইংরেজি'}</button>
              {revealed[index]&&<strong className="lscv-revealed" lang="en">{item.word}</strong>}
            </div>)}
          </div>
        </div>
      </details>
      <div className="lscv-editor">
        {[['one',one,'১',firstMatches],['two',two,'২',secondMatches]].map(([key,value,num,found])=><div className="lscv-sentence-field" key={key}>
          <div className="lscv-input-label">বাক্য {num} লিখুন<GrammarField aria-label={'বাক্য '+num+' লিখুন'} value={value} disabled={blocked} onChange={e=>updateDraft(key,e.target.value)} placeholder="Write your own English sentence…" lang="en" autoComplete="off" maxLength={500}/></div>
          <small className={found.length?'lscv-success-text':'lscv-muted'}>{found.length?'✓ '+bn(found.length)+'টি চাংক শনাক্ত হয়েছে · '+bn(sentenceTokens(value).length)+'টি ইংরেজি শব্দ':'অবশিষ্ট তালিকার একটি পূর্ণ চাংক ব্যবহার করুন; সাধারণ বাক্যে অন্তত ৩টি শব্দ (স্বয়ংসম্পূর্ণ ছোট expression ব্যতিক্রম)।'}</small>
          {found.length>0&&<div className="lscv-detected-chips" aria-label={'বাক্য '+num+'-এ শনাক্ত চাংক'}>{found.map(({item,index})=><span key={index} lang="en"><CheckCircle2 size={14} aria-hidden="true"/>{item.word}</span>)}</div>}
        </div>)}
        <div className="lscv-match-summary" role="status"><CheckCircle2 size={19} aria-hidden="true"/><div><strong>{bn(matches.length)}টি অনন্য চাংক শনাক্ত</strong><small>{matches.length?'রেকর্ড করে সম্পূর্ণ শুনে সেভ করলে এই চাংকগুলো তালিকা থেকে সরে যাবে।':'বাক্য লেখার সঙ্গে সঙ্গে মিল এখানে দেখা যাবে।'}</small></div></div>
        {!!one&&!!two&&sentenceTokens(one).join(' ')===sentenceTokens(two).join(' ')&&<p role="alert" className="lscv-error">দুটি বাক্য আলাদা হতে হবে।</p>}
        <div className="lscv-record-panel"><b>নিজের কণ্ঠে দুটি বাক্য রেকর্ড করুন</b><p>{pairValid?'দুটি বাক্য জোরে বলুন। রেকর্ড শেষ করে সম্পূর্ণ শুনুন।':'প্রথমে দুটি বাক্যের লেখার যাচাই সম্পন্ন করুন।'}</p>
          <div className="lscv-record-actions"><RecordControls active={starting||recording} recording={recording} disabled={!pairValid||saving} onStart={startRecording} onStop={stopRecording} seconds={elapsed}/>
          {audioUrl&&<audio key={audioUrl} controls preload="metadata" src={audioUrl} onTimeUpdate={trackPlayback} onSeeking={seekPlayback} onEnded={finishPlayback} onError={()=>{setPlayed(false);setError('রেকর্ডিং শোনা যাচ্ছে না। আবার রেকর্ড করুন।');}}/>}</div>
          {audioUrl&&<small className={played?'lscv-success-text':'lscv-muted'}>{played?'✓ সম্পূর্ণ রেকর্ডিং শোনা হয়েছে।':'সম্পূর্ণ রেকর্ডিং শুনে নিন।'}</small>}
        </div>
        <button type="button" className="lscv-primary lscv-submit" disabled={blocked||!pairValid||!played||!audioUrl} onClick={saveItem}>{saving?'সেভ হচ্ছে…':matches.length?bn(matches.length)+'টি সেভ করুন':'সম্পন্ন করুন'} <CheckCircle2 size={18}/></button>
        </div>
    </>}
    {loaded&&!remaining.length&&<div className="lscv-result-top lscv-success"><div><strong>দিন {bn(day)}-এর {bn(total)}টি চাংক সম্পন্ন!</strong><p>সব {bn(total)}টি চাংকের বাক্য ও রেকর্ডিং অনুশীলন সম্পন্ন হয়েছে।</p></div><CheckCircle2 size={28}/></div>}
  </section>;
}

function ActiveVocabulary({day,step,uid,speak,onStatus,optional=false,catchup=false,onContinue}) {
  const lesson=vocabularyDay(step===1?day-1:day);
  const [snapshot,setSnapshot]=useState(null);
  const [busy,setBusy]=useState(true),[error,setError]=useState('');
  const [answers,setAnswers]=useState({}),[heard,setHeard]=useState({});
  const [index,setIndex]=useState(0),[checked,setChecked]=useState(false),[wait,setWait]=useState(0);
  const [audioError,setAudioError]=useState('');
  const generation=useRef(0), inFlight=useRef(false), top=useRef(null), input=useRef(null);
  const oral=useOralChunkProgress({day,lesson,uid,enabled:step===0&&snapshot?.phase==='study'});
  const clock=useArticleReadingClock({day,lesson,uid,enabled:step===0&&snapshot?.phase==='study'&&!oral.state?.read});
  const status=useRef(onStatus);status.current=onStatus;
  const request=async(action='get',payload={})=>{
    if(inFlight.current || (step===0&&action==='start'&&(!oral.state?.ready||wait>0)))return;
    const g=generation.current;
    inFlight.current=true;setBusy(true);setError('');
    if(action!=='get')stopAudio();
    try{
      const {data,error:err}=await supabase.rpc(step===1?'lexspeak_previous_recall_v1':'lexspeak_context_chunks_v2',{
        p_day:day,p_step:step,p_action:action,p_payload:payload,
      });
      if(g!==generation.current)return;
      if(err)throw err;
      if(!validVocabularyState(data,day,step))throw Error('Invalid vocabulary response');
      setSnapshot(data);setWait(Math.max(0,Math.ceil(Number(data.waitSeconds)||0)));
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
  
  if(!lesson)return <p role="alert" className="lscv-error">এই দিনের চাংক পাঠ পাওয়া যায়নি।</p>;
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
    speak(q.item.standalone ? q.item.example : [q.item.word,q.item.example],()=>{if(g===generation.current)setHeard(h=>({...h,[id]:true}));},
      ()=>{if(g===generation.current)setAudioError('নমুনা চালু হয়নি। আবার শুনুন।');});
  };
  const submit=()=>{if(!allAnswered||busy)return;request('submit',{
    round:snapshot.round,
    answers:Object.fromEntries(pending.map(id=>[id,String(answers[id]).trim()])),
    heard:pending.filter(id=>heard[id]),
  });};
  return <section className="lscv-shell" ref={top} aria-label="প্রসঙ্গভিত্তিক চাংক শেখা">
    <header className="lscv-header">
      <span className="lscv-header-icon"><BookOpen size={23}/></span>
      <div><span className="lscv-kicker">দিন {bn(step===1?day-1:day)} · Lexical Chunks in Context</span>
      <h3>{step===0?'গল্প ও প্রসঙ্গে চাংক শিখুন':CV_STEP_LABELS[step]}</h3></div>
      <span className="lscv-tag">{snapshot?.passed?'সম্পন্ন':optional?'ঐচ্ছিক রিভিশন':'বাধ্যতামূলক'}</span>
    </header>
    {catchup&&<p className="lscv-instruction">আগেই এই দিনের কয়েকটি ধাপ শেষ করেছেন। নতুন সংস্করণের {bn(lesson.items.length)}টি চাংক ও তিনটি মৌখিক অনুশীলন শেষ করুন। আগের সম্পন্ন ধাপ ও ফলাফল অক্ষুণ্ণ থাকবে।</p>}
    {error&&<div role="alert" className="lscv-error">{error} <button className="lscv-link" type="button" disabled={busy} onClick={()=>request('get')}>আবার লোড করুন</button></div>}
    {!snapshot&&<div className="lscv-loading" role="status">{busy?'চর্চা লোড হচ্ছে…':'চর্চা চালু করতে আবার লোড করুন।'}</div>}
    {snapshot?.phase==='study'&&<>
      {oral.error&&!oral.state?.read&&<div className="lscv-error" role="alert">{oral.error} <button type="button" className="lscv-link" onClick={()=>oral.act('get')} disabled={oral.busy}>রিলোড</button></div>}
      {oral.state?.read?<OralChunkPractice lesson={lesson} oral={oral} onComplete={()=>request('start',{read:true})}/>:<>
        <p className="lscv-instruction">গল্পের প্রসঙ্গে {bn(lesson.items.length)}টি চাংক শিখুন। ইংরেজি অংশ স্পষ্ট স্বরে বলুন। পড়া শেষ হলে তিনটি মৌখিক অনুশীলন এবং আগের চাংক পরীক্ষা সম্পন্ন করুন।</p>
        <ArticleReadingClock clock={clock} legacyWait={wait}/>
        <Article lesson={lesson} speak={speak}/>
        <label className="lscv-confirm"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/> আমি সম্পূর্ণ গল্প ও {bn(lesson.items.length)}টি চাংক পড়েছি।</label>
        <button type="button" className="lscv-primary" aria-label="পড়া শেষ করে বাধ্যতামূলক মৌখিক অনুশীলন শুরু করুন" disabled={busy||oral.busy||!oral.state||!checked||!clock.ready||wait>0} onClick={()=>oral.act('read',null,{read:true})}>
          {!clock.ready||wait>0?<><Lock size={16}/> পড়া চলছে</>:'পড়া শেষ'} <ArrowRight size={18}/>
        </button>
      </>}
    </>}
    {snapshot?.phase==='test'&&q&&<>
      <div className="lscv-test-progress"><span>{snapshot.round>1?'ভুলের পুনঃপরীক্ষা':'মনে করে উত্তর দিন'} · চেষ্টা {bn(snapshot.round)}</span><b>{bn(completed)}/{bn(pending.length)} উত্তর</b></div>
      <progress className="lscv-progress" value={completed} max={pending.length}/>
      <div className="lscv-question">
        <div className="lscv-q-number">প্রশ্ন {bn(index+1)}/{bn(pending.length)}</div>
        <Prompt question={q} step={step}/>
        {q.kind==='listen'&&<>
          <button type="button" className="lscv-secondary" disabled={busy} onClick={play}><Volume2 size={18}/> {heard[currentId]?'✓ আবার শুনুন':'নমুনা শুনুন'}</button>
          {audioError&&<p className="lscv-error" role="alert">{audioError}</p>}
        </>}
        {q.kind==='choice'?<div className="lscv-options" role="group" aria-label="বাংলা অর্থ">
          {q.options.map(option=><button type="button" key={option} className={answers[currentId]===option?'selected':''} aria-pressed={answers[currentId]===option} disabled={busy} onClick={()=>setAnswer(option)}>{option}</button>)}
        </div>:<label className="lscv-input-label">ইংরেজি উত্তর
          <input key={currentId} ref={input} type="text" lang={q.english?'en':'bn'} autoComplete="off" autoCorrect="off" spellCheck={false}
            maxLength={200} value={answers[currentId]||''} disabled={busy||(q.kind==='listen'&&!heard[currentId])}
            placeholder="পুরো ইংরেজি চাংক লিখুন…" onChange={e=>setAnswer(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&answered(currentId)){e.preventDefault();if(index<pending.length-1)changeIndex(index+1);}}}/>
        </label>}
      </div>
      <div className="lscv-test-nav">
        <button type="button" className="lscv-secondary" disabled={busy||index===0} onClick={()=>changeIndex(index-1)}><ChevronLeft size={17}/> আগের</button>
        <span>{bn(index+1)} / {bn(pending.length)}</span>
        <button type="button" className="lscv-primary" disabled={busy||index===pending.length-1||!answered(currentId)} onClick={()=>changeIndex(index+1)}>পরের <ArrowRight size={17}/></button>
      </div>
      <div className="lscv-question-dots" aria-label="প্রশ্নের তালিকা">
        {pending.map((id,i)=><button type="button" key={id} aria-label={'প্রশ্ন '+bn(i+1)+(answered(id)?', উত্তর হয়েছে':'')} className={(i===index?'current ':'')+(answered(id)?'answered':'')} disabled={busy} onClick={()=>changeIndex(i)}>{bn(i+1)}</button>)}
      </div>
      <button type="button" className="lscv-primary lscv-submit" disabled={busy||!allAnswered} onClick={submit}>{busy?'যাচাই হচ্ছে…':'উত্তর যাচাই'} <CheckCircle2 size={19}/></button>
      {!allAnswered&&<small className="lscv-muted">সব প্রশ্নের উত্তর না দিলে জমা দেওয়া যাবে না।</small>}
    </>}
    {snapshot?.phase==='review'&&<>
      <RoundResults lesson={lesson} snapshot={snapshot} step={step}/>
      <p className="lscv-instruction">ভুল উত্তরগুলো এখন ভালো করে পড়ুন। পুনঃপরীক্ষায় এগুলো আড়াল হবে এবং শুধু ভুল প্রশ্নগুলো আবার আসবে।</p>
      <button type="button" className="lscv-primary" disabled={busy} onClick={()=>request('retry',{round:snapshot.round})}><RotateCcw size={18}/> পুনঃপরীক্ষা · {bn(snapshot.pending.length)}টি</button>
    </>}
    {snapshot?.phase==='done'&&<>
      <div className="lscv-result-top lscv-success"><div><strong>✓ {bn(snapshot.total)}/{bn(snapshot.total)} সঠিক · চাংক পরীক্ষা সম্পন্ন</strong><p>প্রথম রাউন্ড শেষে {bn(snapshot.firstCorrect??snapshot.total)}/{bn(snapshot.total)} সঠিক · মোট চেষ্টা {bn(snapshot.round)}।</p></div><CheckCircle2 size={28}/></div>
      <details className="lscv-details"><summary>সর্বশেষ ফলাফল দেখুন</summary><RoundResults lesson={lesson} snapshot={snapshot} step={step}/></details>
      {step===0&&<details className="lscv-details"><summary>অনুচ্ছেদ ও উদাহরণ আবার পড়ুন</summary><Article lesson={lesson} speak={speak}/></details>}
      {catchup?<button type="button" className="lscv-primary" onClick={onContinue}>চাংক চর্চা <ArrowRight size={18}/></button>:!optional&&<p className="lscv-muted">{step===1?'গতকালের গল্প ও প্যাটার্নের বাকি রিকল শেষ করুন।':'এবার নিচের পুরোনো বাধ্যতামূলক চর্চাগুলো শেষ করুন।'}</p>}
    </>}
  </section>;
}
function CurrentVocabulary(props) {
  const [introDone,setIntroDone]=useState(props.step===0);
  // A learner who began the day before this upgrade must study the article
  // once before the vocabulary in a later current step is tested.
  if(!introDone&&props.step>1)return <ActiveVocabulary key="intro" {...props} step={0}
    catchup onStatus={v=>props.onStatus?.({...v,step:props.step,ready:false,catchup:true})} onContinue={()=>setIntroDone(true)}/>;
  if(props.step===5)return <SentenceBuilder key={'sentence-builder-'+props.day+'-'+props.uid} day={props.day} uid={props.uid} onStatus={props.onStatus}/>;
  return <ActiveVocabulary key={'current-'+props.step} {...props}/>;
}
export default function ContextVocabulary({current,...props}) {
  const [open,setOpen]=useState(false);
  if(props.step===1 && props.day===1)return null;
  if(current)return <CurrentVocabulary {...props}/>;
  // Writing is shown directly on every completed day's sixth step, too.
  // Existing completion is preserved; re-practice does not gate an already-passed day.
  if(props.step===0)return <ActiveVocabulary {...props} optional/>;
  if(props.step===5)return <SentenceBuilder key={'optional-'+props.day+'-'+props.uid} day={props.day} uid={props.uid} optional/>;
  // Keep every other completed step's revision disclosure unchanged.
  return <section className="lscv-optional">
    {!open?<button type="button" className="lscv-secondary" onClick={()=>setOpen(true)}><BookOpen size={18}/> চাংক রিভিশন</button>
      :<ActiveVocabulary {...props} optional/>}
  </section>;
}
