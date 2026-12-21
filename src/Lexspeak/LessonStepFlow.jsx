import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Volume2, Mic, CheckCircle2, Lock, ChevronRight, RotateCcw, PenLine, Headphones, Sparkles } from 'lucide-react';

const STEPS = [
  { key:'understand', label:'শিখুন', en:'LEARN', icon:BookOpen },
  { key:'recall', label:'রিকল', en:'RECALL', icon:RotateCcw },
  { key:'speak', label:'মুখে বলুন', en:'SPEAK', icon:Mic },
  { key:'fill', label:'শূন্যস্থান', en:'FILL', icon:PenLine },
  { key:'mcq', label:'সঠিক উত্তর', en:'CHOOSE', icon:CheckCircle2 },
  { key:'writing', label:'লিখুন', en:'WRITE', icon:PenLine },
  { key:'quiz', label:'কুইজ', en:'QUIZ', icon:Headphones },
  { key:'speaking', label:'Speaking Studio', en:'SPEAKING TEST', icon:Mic }
];

const normalise = (s='') => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s']/gu,'').replace(/\s+/g,' ').trim();

function explainPattern(pattern, lesson, index) {
  const p=String(pattern||'').toLowerCase();
  if(p.includes('need to')) return 'কোনো কাজ করা প্রয়োজন বা দরকার বোঝাতে need to ব্যবহার হয়। গঠন: I/You/We/They + need to + verb-এর মূল রূপ। He/She/It হলে needs to হয়। যেমন: I need to go; He needs to stay. Need to-এর পরে goes/going নয়, go-এর মতো base verb বসে।';
  if(p.includes('would like to')) return 'ভদ্রভাবে কোনো কাজ করার ইচ্ছা বা অনুরোধ জানাতে would like to ব্যবহার হয়। গঠন: Subject + would like to + verb-এর মূল রূপ। সব subject-এর সঙ্গে would একই থাকে: I would like to go; He would like to stay. Would likes to বলা ভুল।';
  if(p.includes('have to')) return 'কোনো নিয়ম, দায়িত্ব বা পরিস্থিতির কারণে কাজটি করতেই হয় বোঝাতে have to ব্যবহার হয়। He/She/It-এর সঙ্গে has to হয়; এরপর verb-এর মূল রূপ বসে।';
  if(p.includes('must')) return 'জোরালো বাধ্যবাধকতা বা প্রয়োজন বোঝাতে must + base verb ব্যবহার হয়। Must-এর পরে to বসে না এবং he/she/it-এর সঙ্গে musts হয় না।';
  if(p.includes('should')) return 'পরামর্শ বা উচিত বোঝাতে should + base verb ব্যবহার হয়। সব subject-এর সঙ্গে should একই থাকে; এরপর verb-এর মূল রূপ বসে।';
  if(p.includes('can')) return 'সক্ষমতা বা অনুমতি বোঝাতে can + base verb ব্যবহার হয়। Can-এর পরে to বা verb-এর s বসে না।';
  if(p.includes('i am') || p.includes('you are') || p.includes('he is')) return 'পরিচয়, অবস্থা বা অবস্থান বোঝাতে be verb ব্যবহার হয়। I-এর সঙ্গে am, he/she/it-এর সঙ্গে is এবং you/we/they-এর সঙ্গে are বসে।';
  if(p.includes('do you') || p.includes('does he')) return 'Present Simple-এ প্রশ্ন করতে Do/Does subject-এর আগে বসে। Does-এর পরে মূল verb ব্যবহার করতে হয়: Does he work?';
  return lesson.patternExplanations?.[index] || lesson.rule_bn || lesson.rule || 'এই Pattern-টি কখন ব্যবহার হয় তা উদাহরণ দেখে বুঝুন।';
}

function buildWritingItems(patterns, lesson, examples) {
  const tasks=[];
  patterns.forEach((pattern,pi)=>{
    const p=String(pattern||'').toLowerCase();
    let prompts=[];
    if(p.includes('need to')) prompts=[
      ['আমার এখন বাড়ি যাওয়া প্রয়োজন।','I need to go home now.'],
      ['তার আজ পড়াশোনা করা প্রয়োজন।','He needs to study today.'],
      ['তাদের একটি বাইক কেনা প্রয়োজন।','They need to buy a bike.']
    ];
    else if(p.includes('would like to')) prompts=[
      ['আমি এখন যেতে চাই।','I would like to go now.'],
      ['তিনি এক কাপ চা নিতে চান।','He would like to have a cup of tea.'],
      ['আমরা বিষয়টি আলোচনা করতে চাই।','We would like to discuss the matter.']
    ];
    else if(p.includes('hello') || p.includes('good morning')) prompts=[
      ['কাউকে হ্যালো বলে অভিবাদন জানান।','Hello!'],
      ['সকালে কাউকে সুপ্রভাত জানান।','Good morning!'],
      ['কাউকে বিদায় জানান।','Goodbye!']
    ];
    else if(p.includes('my name is')) prompts=[
      ['আমার নাম রাফি।','My name is Rafi.'],
      ['আমি একজন শিক্ষার্থী।','I am a student.'],
      ['আপনার সঙ্গে পরিচিত হয়ে ভালো লাগল।','Nice to meet you.']
    ];
    else {
      const e0=examples[pi]||examples[0]||String(pattern);
      const e1=examples[(pi+1)%Math.max(1,examples.length)]||e0;
      const e2=examples[(pi+2)%Math.max(1,examples.length)]||e0;
      prompts=[
        [`আজকের Pattern ব্যবহার করে নিজের সম্পর্কে একটি বাক্য লিখুন। (${pattern})`,e0],
        [`আজকের Pattern ব্যবহার করে পরিবার বা বন্ধুর বিষয়ে একটি বাক্য লিখুন। (${pattern})`,e1],
        [`আজকের Pattern ব্যবহার করে কাজ, পড়াশোনা বা পেশাগত পরিস্থিতিতে একটি বাক্য লিখুন। (${pattern})`,e2]
      ];
    }
    prompts.forEach((x,si)=>tasks.push({pattern,patternIndex:pi,number:si+1,prompt:x[0],answer:x[1]}));
  });
  return tasks;
}

function buildFillItems(lesson) {
  const patterns=(lesson.patterns||lesson.chunks||[]).map(x=>String(x).toLowerCase());
  if(patterns.some(x=>x.includes('need to'))) return [
    {prompt:'I ______ to go home now.',answer:'need',source:'I need to go home now.'},
    {prompt:'He ______ to stay here.',answer:'needs',source:'He needs to stay here.'},
    {prompt:'They need to ______ a bike.',answer:'buy',source:'They need to buy a bike.'}
  ];
  if(patterns.some(x=>x.includes('would like to'))) return [
    {prompt:'I would ______ to go now.',answer:'like',source:'I would like to go now.'},
    {prompt:'He would like to ______ a cup of tea.',answer:'have',source:'He would like to have a cup of tea.'},
    {prompt:'We ______ like to discuss the matter.',answer:'would',source:'We would like to discuss the matter.'}
  ];
  if(patterns.some(x=>x.includes('hello')||x.includes('good morning'))) return [
    {prompt:'______!',answer:'Hello',source:'Hello!'},
    {prompt:'Good ______!',answer:'morning',source:'Good morning!'},
    {prompt:'Goodbye means ______.',answer:'বিদায়',source:'Goodbye = বিদায়.'}
  ];
  const vocab=lesson.vocabulary||[];
  const examples=(lesson.examples||[]).slice(0,3);
  return examples.map((sentence,index)=>{
    const hit=vocab.find(v=>{
      const word=typeof v==='string'?v:v.word;
      return word&&sentence.toLowerCase().includes(String(word).toLowerCase());
    });
    const words=String(sentence).match(/[A-Za-z][A-Za-z'-]*/g)||[];
    const answer=hit?(typeof hit==='string'?hit:hit.word):(words.filter(w=>w.length>2).slice(-1)[0]||words[0]||'');
    const prompt=answer?String(sentence).replace(new RegExp(answer.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),'________'):String(sentence);
    return {prompt,answer,source:sentence,index};
  });
}

function buildMcqItems(lesson) {
  const patterns=(lesson.patterns||lesson.chunks||[]).map(x=>String(x).toLowerCase());
  if(patterns.some(x=>x.includes('need to'))) return [
    {q:'“আমার বইটি কেনা প্রয়োজন।” — সঠিক ইংরেজি কোনটি?',options:['I need to buy the book.','I buy to need book.','I like to buy book.'],answer:0,why:'Need to-এর পরে verb-এর মূল রূপ বসে: need to buy. “I buy to need” শব্দক্রম ভুল। “I like to buy” অর্থ আমি বই কিনতে পছন্দ করি; প্রয়োজন বোঝায় না।'},
    {q:'“তার এখানে থাকা প্রয়োজন।” — সঠিক বাক্য কোনটি?',options:['He needs to stay here.','He need to stays here.','He needs stay here.'],answer:0,why:'He/She/It-এর সঙ্গে needs to হয়। Needs to-এর পরে মূল verb stay বসে।'},
    {q:'“তাদের একটি বাইক কেনা প্রয়োজন।” — সঠিক বাক্য কোনটি?',options:['They need to buy a bike.','They needs to buy a bike.','They need buy to a bike.'],answer:0,why:'They-এর সঙ্গে need to হয়, needs to নয়। Need to-এর পরে buy-এর মতো base verb বসে।'}
  ];
  if(patterns.some(x=>x.includes('would like to'))) return [
    {q:'“আমি এখন যেতে চাই।” — সঠিক ইংরেজি কোনটি?',options:['I would like to go now.','I like would go now.','I would like going now.'],answer:0,why:'ভদ্র ইচ্ছা প্রকাশে would like to + base verb: would like to go.'},
    {q:'“তিনি এক কাপ চা নিতে চান।” — সঠিক বাক্য কোনটি?',options:['He would like to have a cup of tea.','He would likes to have tea.','He would like having to tea.'],answer:0,why:'Would-এর পরে like থাকে, likes নয়। Would like to-এর পরে base verb have বসে।'},
    {q:'“আমরা বিষয়টি আলোচনা করতে চাই।” — সঠিক বাক্য কোনটি?',options:['We would like to discuss the matter.','We would like discuss the matter.','We would likes to discuss the matter.'],answer:0,why:'Would like-এর পরে to + base verb লাগে: to discuss.'}
  ];
  const examples=lesson.examples||[];
  return [0,1,2].map(i=>({
    q:['আজকের Pattern-এর সঠিক ব্যবহার কোনটি?','কোন বাক্যটি সঠিক শব্দক্রম অনুসরণ করে?','কোন বাক্যটি দৈনন্দিন কথোপকথনে স্বাভাবিক?'][i],
    options:[examples[i]||examples[0]||'I am learning English.','I no understand the matter.','He are ready now.'],
    answer:0,
    why:`“${examples[i]||examples[0]}” আজকের পাঠের সঠিক Model Sentence। অন্য দুটি বাক্যে Grammar ও শব্দক্রমের ভুল আছে।`
  }));
}

export default function LessonStepFlow({
  lesson, previousLesson, activeStep, setActiveStep, completedSteps=[],
  onCompleteStep, onSpeak, onStartSpeech, onStopSpeech,
  speechTranscript, setSpeechTranscript, dailyQuiz=[], answers={}, setAnswers={},
  quizResult, clearQuizResult, submitDailyQuiz, busy, speakingTasksDone=0, onOpenSpeaking
}) {
  const [fillValues,setFillValues] = useState({});
  const [fillChecked,setFillChecked] = useState(false);
  const [mcqAnswers,setMcqAnswers] = useState({});
  const [mcqChecked,setMcqChecked] = useState(false);
  const [writingValues,setWritingValues] = useState({});
  const [revealedWriting,setRevealedWriting] = useState({});
  const [saving,setSaving] = useState(false);
  const [showRecallAnswer,setShowRecallAnswer] = useState(false);

  useEffect(()=>{
    setFillValues({}); setFillChecked(false); setMcqAnswers({}); setMcqChecked(false);
    setWritingValues({}); setRevealedWriting({}); setShowRecallAnswer(false);
  },[lesson.day]);

  const patterns = useMemo(()=>{
    const source = lesson.chunks?.length ? lesson.chunks : (lesson.patterns || []);
    return source.slice(0,3);
  },[lesson]);
  const vocab = lesson.vocabulary || [];
  const examples = lesson.examples || [];
  const fillItems = useMemo(()=>buildFillItems(lesson),[lesson]);
  const writingItems = useMemo(()=>buildWritingItems(patterns,lesson,examples),[lesson,patterns,examples]);
  const mcqItems = useMemo(()=>buildMcqItems(lesson),[lesson]);
  const completed = new Set(completedSteps);
  const firstIncomplete = STEPS.findIndex(s=>!completed.has(s.key));
  const unlockedCount = firstIncomplete < 0 ? STEPS.length : firstIncomplete + 1;
  const current = STEPS[activeStep] || STEPS[0];
  const isUnlocked = (i) => i < unlockedCount || completed.has(STEPS[i].key);
  const mark = async (key,payload={}) => {
    setSaving(true);
    try { await onCompleteStep(key,payload); }
    finally { setSaving(false); }
  };
  const fillOk = fillItems.length===3 && fillItems.every((x,i)=>normalise(fillValues[i])===normalise(x.answer));
  const mcqOk = mcqItems.length===3 && mcqItems.every((q,i)=>Number(mcqAnswers[i])===Number(q.answer));
  const writingReady = writingItems.length>0 && writingItems.every((_,i)=>String(writingValues[i]||'').trim().length>=3 && revealedWriting[i]);

  return <section className="ls-stepflow">
    <div className="ls-stepflow-head">
      <div><span className="ls-eyebrow">TODAY'S MASTERY PATH · DAY {lesson.day}</span><h2>ধাপে ধাপে শিখুন</h2><p>একটি ধাপ সম্পন্ন হলে পরের ধাপ খুলবে। সম্পন্ন ধাপ আবার অনুশীলন করতে পারবেন।</p></div>
      <div className="ls-step-counter"><b>{completed.size}/{STEPS.length}</b><span>ধাপ সম্পন্ন</span></div>
    </div>
    <div className="ls-stepper" role="list" aria-label="আজকের শেখার ধাপ">
      {STEPS.map((s,i)=>{
        const Icon=s.icon, done=completed.has(s.key), locked=!isUnlocked(i);
        return <button key={s.key} type="button" disabled={locked} onClick={()=>setActiveStep(i)} className={`ls-stepper-item ${done?'is-done':''} ${activeStep===i?'is-active':''} ${locked?'is-locked':''}`}>
          <span className="ls-stepper-icon">{done?<CheckCircle2 size={17}/>:locked?<Lock size={15}/>:<Icon size={16}/>}</span>
          <span className="ls-stepper-copy"><small>STEP {String(i+1).padStart(2,'0')}</small><b>{s.label}</b></span>
          {i<STEPS.length-1&&<ChevronRight className="ls-stepper-arrow" size={14}/>}
        </button>;
      })}
    </div>

    <div className="ls-step-panel">
      <div className="ls-step-panel-top"><span className="ls-step-number">STEP {String(activeStep+1).padStart(2,'0')}</span><span className="ls-step-en">{current.en}</span>{completed.has(current.key)&&<span className="ls-completed-pill"><CheckCircle2 size={13}/> সম্পন্ন</span>}</div>

      {activeStep===0&&<div className="space-y-5">
        <div><h3 className="ls-step-title">আজকের Language Pattern বুঝুন</h3><p className="ls-step-subtitle">প্রথমে কখন ব্যবহার করবেন বুঝুন। তারপর উদাহরণগুলো শুনুন ও নিজের জীবনের সঙ্গে মিলিয়ে নিন।</p></div>
        <div className="ls-explanation-box"><b>সহজ ব্যাখ্যা</b><p>{lesson.rule}</p><p className="ls-bangla">{lesson.rule_bn}</p></div>
        <div className="grid md:grid-cols-3 gap-3">
          {patterns.map((p,i)=><article className="ls-pattern-card" key={`${p}-${i}`}><span>LANGUAGE PATTERN {i+1}</span><h4>{p}</h4><p>{explainPattern(p,lesson,i)}</p></article>)}
        </div>
        <div><h4 className="font-bold text-base mb-3">Model Sentences · শুনুন ও বুঝুন</h4><div className="grid md:grid-cols-2 gap-2">{examples.slice(0,6).map((x,i)=><div className="ls-model-row" key={i}><div><b>{x}</b>{lesson.exampleTranslations?.[i]&&<p className="ls-bangla">{lesson.exampleTranslations[i]}</p>}</div><button type="button" onClick={()=>onSpeak(x)} aria-label="শুনুন"><Volume2 size={17}/></button></div>)}</div></div>
        <div><div className="flex items-center justify-between gap-2 mb-3"><h4 className="font-bold">আজকের ১০টি Vocabulary</h4><span className="ls-muted-tag">অর্থসহ · বাক্যে ব্যবহার করুন</span></div><div className="ls-vocab-grid">{vocab.slice(0,10).map((v,i)=>{const word=typeof v==='string'?v:v.word;const meaning=typeof v==='string'?'আজকের বিষয়ভিত্তিক শব্দ':v.meaning;return <div className="ls-vocab-item" key={`${word}-${i}`}><div><b>{word}</b><small>{meaning}</small></div><button type="button" onClick={()=>onSpeak(word)}><Volume2 size={15}/></button></div>;})}</div></div>
        <button className="ls-primary" disabled={saving||completed.has('understand')} onClick={()=>mark('understand',{viewed:true})}>{completed.has('understand')?'এই ধাপ সম্পন্ন':'বুঝেছি — পরের ধাপে যান'} <ChevronRight size={17}/></button>
      </div>}

      {activeStep===1&&<div className="space-y-4">
        <h3 className="ls-step-title">আগের দিনের পাঠ মনে করুন</h3>
        {previousLesson?<><p className="ls-step-subtitle">উত্তর না দেখে গতকালের বাক্যটি মুখে বলুন। তারপর চাইলে উত্তর খুলে মিলিয়ে নিন।</p><div className="ls-recall-card"><small>DAY {previousLesson.day} · {previousLesson.title}</small><p className="ls-bangla">গতকালের প্রথম Model Sentence মনে করে ইংরেজিতে বলুন।</p><div className="flex flex-wrap items-center gap-2 mt-3"><button className="ls-secondary" onClick={()=>setShowRecallAnswer(v=>!v)}>{showRecallAnswer?'উত্তর লুকান':'উত্তর দেখুন'}</button>{showRecallAnswer&&<><b className="self-center">{previousLesson.examples?.[0]}</b><button className="ls-secondary" onClick={()=>onSpeak(previousLesson.examples?.[0]||'')}>শুনুন <Volume2 size={15}/></button></>}</div></div></>:<div className="ls-recall-card"><b>Day 1 · প্রথম পাঠ</b><p>এটি প্রথম দিন। আগের দিনের পাঠ নেই। আজকের Greetings একবার মুখে বলুন।</p></div>}
        <button className="ls-primary" disabled={saving||completed.has('recall')} onClick={()=>mark('recall',{recalled:true})}>{completed.has('recall')?'রিকল সম্পন্ন':'রিকল সম্পন্ন — পরের ধাপে যান'} <ChevronRight size={17}/></button>
      </div>}

      {activeStep===2&&<div className="space-y-4">
        <h3 className="ls-step-title">এবার মুখে বলুন</h3><p className="ls-step-subtitle">প্রতিটি Pattern ব্যবহার করে জোরে বলুন। মাইক্রোফোন বাটনটি চেপে ধরে কথা বলুন; ছেড়ে দিলে রেকর্ডিং থামবে।</p>
        <div className="ls-speaking-targets">{examples.slice(0,4).map((x,i)=><div key={i}><span>{i+1}</span><b>{x}</b><button onClick={()=>onSpeak(x)}><Volume2 size={15}/></button></div>)}</div>
        <button type="button" className="ls-hold-button" onPointerDown={onStartSpeech} onPointerUp={onStopSpeech} onPointerLeave={onStopSpeech} onContextMenu={e=>e.preventDefault()}><Mic size={20}/> মাইক্রোফোন চেপে ধরে বলুন</button>
        <textarea className="ls-textarea" rows={3} value={speechTranscript} onChange={e=>setSpeechTranscript(e.target.value)} placeholder="আপনার বলা বাক্য এখানে আসবে। Speech Recognition না থাকলে নিজে লিখুন।"/>
        <p className="ls-hint">কমপক্ষে ৪টি শব্দের একটি বক্তব্য দিন। মাইক্রোফোন কাজ না করলে লিখে অনুশীলন করতে পারবেন।</p>
        <button className="ls-primary" disabled={saving||completed.has('speak')||speechTranscript.trim().split(/\s+/).filter(Boolean).length<4} onClick={()=>mark('speak',{transcript:speechTranscript})}>{completed.has('speak')?'Speaking practice সম্পন্ন':'বলেছি — পরের ধাপে যান'} <ChevronRight size={17}/></button>
      </div>}

      {activeStep===3&&<div className="space-y-4">
        <h3 className="ls-step-title">শূন্যস্থান পূরণ করুন</h3><p className="ls-step-subtitle">আজকের বাক্য থেকে শব্দ মনে করে নিজে লিখুন। তিনটি উত্তর সঠিক হলে পরের ধাপ খুলবে।</p>
        {fillItems.map((item,i)=><div className="ls-exercise-card" key={i}><label><b>{i+1}. {item.prompt}</b><input className="ls-input" value={fillValues[i]||''} onChange={e=>{setFillValues(v=>({...v,[i]:e.target.value}));setFillChecked(false);}} placeholder="শব্দটি লিখুন"/></label>{fillChecked&&<p className={normalise(fillValues[i])===normalise(item.answer)?'ls-correct':'ls-incorrect'}>{normalise(fillValues[i])===normalise(item.answer)?'সঠিক! ভালো করেছেন।':`সঠিক উত্তর: ${item.answer}`} — মূল বাক্য: {item.source}</p>}</div>)}
        <div className="flex flex-wrap gap-2"><button className="ls-secondary" onClick={()=>setFillChecked(true)}>উত্তর যাচাই করুন</button><button className="ls-primary" disabled={saving||completed.has('fill')||!fillOk} onClick={()=>mark('fill',{answers:fillValues})}>{completed.has('fill')?'ধাপ সম্পন্ন':'সব সঠিক — পরের ধাপে যান'} <ChevronRight size={17}/></button></div>
        {fillChecked&&!fillOk&&<p className="ls-hint">যে শব্দগুলো ভুল হয়েছে সেগুলো ঠিক করে আবার যাচাই করুন।</p>}
      </div>}

      {activeStep===4&&<div className="space-y-4">
        <h3 className="ls-step-title">সঠিক বাক্যটি বেছে নিন</h3><p className="ls-step-subtitle">ভুল উত্তর দিলে কেন ভুল তা দেখানো হবে। সঠিক উত্তর হলে নিয়মটি আবার বুঝিয়ে দেওয়া হবে।</p>
        {mcqItems.map((q,i)=><div className="ls-exercise-card" key={i}><b>{i+1}. {q.q}</b><div className="grid gap-2 mt-3">{q.options.map((o,j)=><button className={`ls-option ${mcqAnswers[i]===j?'is-selected':''}`} key={j} onClick={()=>{setMcqAnswers(v=>({...v,[i]:j}));setMcqChecked(false);}}>{String.fromCharCode(65+j)}. {o}</button>)}</div>{mcqChecked&&<div className={Number(mcqAnswers[i])===Number(q.answer)?'ls-correct-box':'ls-incorrect-box'}><b>{Number(mcqAnswers[i])===Number(q.answer)?'অভিনন্দন! সঠিক উত্তর।':'এটি সঠিক নয়।'}</b><p>{Number(mcqAnswers[i])===Number(q.answer)?(q.why||'এই বাক্যটি আজকের Pattern-এর সঠিক ব্যবহার।'):`সঠিক উত্তর: ${q.options[q.answer]}. ${q.why||'এখানে বাক্যের গঠন ও শব্দের ক্রম ঠিক রাখতে হবে।'}`}</p></div>}</div>)}
        <div className="flex flex-wrap gap-2"><button className="ls-secondary" onClick={()=>setMcqChecked(true)}>উত্তর যাচাই করুন</button><button className="ls-primary" disabled={saving||completed.has('mcq')||!mcqOk} onClick={()=>mark('mcq',{answers:mcqAnswers})}>{completed.has('mcq')?'ধাপ সম্পন্ন':'সব সঠিক — পরের ধাপে যান'} <ChevronRight size={17}/></button></div>
        {mcqChecked&&!mcqOk&&<p className="ls-hint">প্রতিটি প্রশ্নের ব্যাখ্যা পড়ে ভুল উত্তর পরিবর্তন করুন।</p>}
      </div>}

      {activeStep===5&&<div className="space-y-4">
        <h3 className="ls-step-title">প্রতিটি Pattern দিয়ে ৩টি করে বাক্য লিখুন</h3><p className="ls-step-subtitle">প্রতিটি Pattern-এর জন্য ৩টি বাংলা নির্দেশনা দেওয়া হয়েছে। আগে নিজে ইংরেজি বাক্য লিখুন। তারপর “উত্তর দেখুন” চাপলে Model Answer খুলবে।</p>
        {writingItems.map((item,i)=><div className="ls-exercise-card" key={i}><div className="text-xs font-extrabold tracking-wide text-indigo-700 mb-2">PATTERN {item.patternIndex+1} · SENTENCE {item.number}</div><label><b>{i+1}. {item.prompt}</b><textarea className="ls-textarea mt-2" rows={2} value={writingValues[i]||''} onChange={e=>setWritingValues(v=>({...v,[i]:e.target.value}))} placeholder="Write your English sentence here..."/></label><div className="flex flex-wrap items-center gap-2 mt-2"><button className="ls-secondary" onClick={()=>setRevealedWriting(v=>({...v,[i]:true}))}>উত্তর দেখুন</button>{revealedWriting[i]&&<div className="ls-model-answer"><b>একটি সঠিক Model Answer:</b> {item.answer}<p className="mt-1">{normalise(writingValues[i])===normalise(item.answer)?'আপনার বাক্য Model Answer-এর সঙ্গে মিলে গেছে। খুব ভালো!':'আপনার লেখা Model Answer থেকে আলাদা। বাক্যের গঠন, verb form এবং word order মিলিয়ে নিজের বাক্যটি সংশোধন করুন। Model Answer একটি নমুনা; একই অর্থের অন্য সঠিক বাক্যও হতে পারে।'}</p></div>}</div></div>)}
        <button className="ls-primary" disabled={saving||completed.has('writing')||!writingReady} onClick={()=>mark('writing',{answers:writingValues,revealed:revealedWriting})}>{completed.has('writing')?'Writing সম্পন্ন':'সব বাক্য লিখেছি ও Model Answer মিলিয়েছি'} <ChevronRight size={17}/></button>
      </div>}

      {activeStep===6&&<div className="space-y-4">
        <div><h3 className="ls-step-title">আজকের মিশ্র Quiz</h3><p className="ls-step-subtitle">Vocabulary, Pattern, sentence structure এবং listening—সব মিলিয়ে ৫টি প্রশ্ন। পাস নম্বর ৮০%।</p></div>
         {dailyQuiz.map((q,i)=><div className="ls-exercise-card" key={i}><b>{i+1}. {q.q}</b>{q.instructionBn&&<p className="ls-bangla">{q.instructionBn}</p>}{q.audioText&&<button className="ls-secondary mt-2" onClick={()=>onSpeak(q.audioText)}><Volume2 size={15}/> অডিও শুনুন</button>}<div className="grid sm:grid-cols-2 gap-2 mt-3">{q.options.map((o,j)=><button key={j} className={`ls-option ${answers[i+1]===j?'is-selected':''}`} onClick={()=>{setAnswers(a=>({...a,[i+1]:j}));clearQuizResult?.();}}>{String.fromCharCode(65+j)}. {o}</button>)}</div>{quizResult&&<div className={Number(answers[i+1])===Number(q.answer)?'ls-correct-box':'ls-incorrect-box'}><b>{Number(answers[i+1])===Number(q.answer)?'সঠিক উত্তর!':'সঠিক উত্তর: '+q.options[q.answer]}</b><p>{q.why}</p></div>}</div>)}
        <div className="flex flex-wrap items-center gap-3"><button className="ls-primary" disabled={busy||Object.keys(answers).filter(k=>Number(k)>=1&&Number(k)<=5).length!==5} onClick={submitDailyQuiz}>{busy?'পরীক্ষা হচ্ছে…':'Quiz জমা দিন ও ফলাফল দেখুন'}</button>{quizResult&&<span className="font-bold">{quizResult.score}% · {quizResult.passed?'উত্তীর্ণ':'আবার চেষ্টা করুন'}</span>}</div>
        {quizResult&&!quizResult.passed&&<p className="ls-hint">ভুল প্রশ্নের ব্যাখ্যা পড়ে আবার চেষ্টা করুন। পাস করলে Speaking Studio খুলবে।</p>}
      </div>}

      {activeStep===7&&<div className="space-y-4">
        <h3 className="ls-step-title">আজকের Speaking Studio</h3><p className="ls-step-subtitle">আজকের Pattern ব্যবহার করে Warm-up এবং Speaking Test—দুটিই সম্পন্ন করুন।</p>
        <div className="ls-speaking-status"><b>{Math.min(2,speakingTasksDone)}/2</b><span>Mandatory speaking tasks completed</span></div>
        <button className="ls-primary" onClick={onOpenSpeaking}>Speaking Studio খুলুন <ChevronRight size={17}/></button>
        <button className="ls-primary" disabled={saving||completed.has('speaking')||speakingTasksDone<2} onClick={()=>mark('speaking',{tasksCompleted:speakingTasksDone})}>{completed.has('speaking')?'দিন সম্পন্ন':'দুটি Speaking Task সম্পন্ন — Day Complete'} <CheckCircle2 size={17}/></button>
        {completed.size===STEPS.length&&<div className="ls-correct-box"><b><Sparkles size={17} className="inline"/> অভিনন্দন! আজকের সব ধাপ সম্পন্ন হয়েছে।</b><p>পরবর্তী দিনের পাঠ এখন আনলক হয়েছে।</p></div>}
      </div>}
    </div>
  </section>;
}
