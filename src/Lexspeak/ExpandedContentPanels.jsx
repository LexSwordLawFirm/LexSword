import React, { useMemo, useState } from 'react';
import { Volume2, Search, ChevronDown, BookOpen } from 'lucide-react';
import { readingPassageFor } from './readingPassages';
import { searchPatterns, patternsForDay } from './patternLibrary';
import { searchVocabulary } from './vocabularyMaster';

export function DailyReading({ day, speak }) {
  const passage = useMemo(() => readingPassageFor(day), [day]);
  if (!passage) return null;
  return <details className="ls-step-panel ls-reading-panel">
    <summary className="flex items-center gap-2"><BookOpen size={18}/> আজকের Reading · Day {day}</summary>
    <div className="mt-3 space-y-3">
      <div className="flex items-start justify-between gap-3"><div><b>{passage.title}</b><p className="text-sm text-slate-500">{passage.level} · {passage.objective}</p></div>
        <button className="ls-secondary" type="button" onClick={()=>speak?.(passage.readAloud)}><Volume2 size={16}/> শুনুন</button></div>
      <p className="leading-8" lang="en">{passage.passage}</p>
      <div className="grid gap-2">{passage.questions.map((q,i)=><details key={i} className="rounded-lg border p-3"><summary>{i+1}. {q.question}</summary><p className="mt-2 text-sm text-slate-600">Model guide: {q.answer}</p></details>)}</div>
      <small className="text-slate-500">প্রথমে নিজে পড়ুন, তারপর অডিও শুনুন। শেষে প্রশ্নগুলোর উত্তর নিজের ভাষায় বলুন।</small>
    </div>
  </details>;
}


function patternTeachingTips(p) {
  const structure=String(p.structure||p.pattern||'').trim();
  const tips=[
    'প্রথমে গঠনটি ধীরে পড়ুন। বাক্যের শব্দগুলোর ক্রম ঠিক রাখুন।',
    p.meaningBn,
  ];
  if(/[.…]/.test(structure)) tips.push('গঠনের … চিহ্নের জায়গায় উপযুক্ত ব্যক্তি, বস্তু, কাজ বা তথ্য বসান।');
  if(/\bV1\b|base verb|মূল ক্রিয়া/i.test(structure)) tips.push('V1 বা মূল ক্রিয়া মানে verb-এর সাধারণ রূপ—যেমন go, work, study। এর সঙ্গে অকারণে -s বা -ing যোগ করবেন না।');
  if(/V-ing|gerund/i.test(structure)) tips.push('V-ing মানে verb-এর শেষে -ing যোগ করা রূপ—যেমন read → reading, speak → speaking।');
  if(/not|never|neither/i.test(structure)) tips.push('না-বোধক অংশটি কোথায় বসেছে খেয়াল করুন। not-কে ভুল জায়গায় বসাবেন না।');
  if(/\?|what|where|when|who|how|do you|is you/i.test(structure)) tips.push('প্রশ্ন হলে প্রশ্নের শব্দ ও helping verb-এর অবস্থান লক্ষ্য করুন; উদাহরণটি প্রশ্নের স্বাভাবিক সুরে বলুন।');
  if(/and|but|or|both|either|neither/i.test(structure)) tips.push('দুই পাশে একই ধরনের শব্দ বা বাক্যাংশ রাখুন, যাতে বাক্যের গঠন সমান থাকে।');
  tips.push('উদাহরণটি শুনে বাংলা অর্থ মিলিয়ে নিন। তারপর একই গঠন রেখে নিজের পরিচিত শব্দ বসিয়ে নতুন বাক্য বলুন।');
  return [...new Set(tips.filter(Boolean))];
}

export function DailyPatternPanel({ day }) {
  const items = useMemo(() => patternsForDay(day), [day]);
  if (!items.length) return <section className="ls-step-panel"><b>আজকের Sentence Patterns</b><p className="text-sm text-rose-700">এই দিনের Pattern কনটেন্ট পাওয়া যায়নি।</p></section>;
  return <section className="ls-step-panel" aria-label={`Day ${day} sentence patterns`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="font-bold text-lg">আজকের Sentence Patterns</h2><p className="text-sm text-slate-500">Day {day} · {items.length}টি নির্ধারিত Pattern</p></div>
      <span className="text-xs rounded-full px-3 py-1 bg-emerald-50 text-emerald-800">আজকের পাঠ</span>
    </div>
    <p className="text-sm text-slate-600 mt-2">প্রতিটি Pattern-এর গঠন ও অর্থ বুঝুন, উদাহরণ শুনুন, তারপর একই কাঠামো ব্যবহার করে নিজের বাক্য তৈরি করুন।</p>
    <div className="grid gap-3 mt-3">{items.map((p,i)=><article key={p.id} className="ls-exercise-card">
      <div className="flex items-center justify-between gap-2"><small className="font-semibold tracking-wide text-slate-500">PATTERN {String(i+1).padStart(2,'0')}</small><small className="text-slate-500">{p.level}</small></div>
      <h3 className="font-bold text-lg mt-1" lang="en">{p.pattern}</h3>
      {p.structure && <p className="text-xs text-slate-500">Structure: {p.structure}</p>}
      <p className="mt-2">{p.meaningBn}</p>
      <div className="rounded-lg border border-slate-200 bg-white p-3 mt-3">
        <b className="text-sm">সহজভাবে ধাপে ধাপে শিখুন</b>
        <ol className="list-decimal pl-5 mt-2 space-y-1 text-sm leading-7">{patternTeachingTips(p).map((tip,j)=><li key={j}>{tip}</li>)}</ol>
      </div>
      <div className="rounded-lg bg-slate-50 p-3 mt-2 space-y-2">
        {(p.examples?.length?p.examples:[{example:p.example,translationBn:p.translationBn}]).map((ex,j)=><div key={j}><p className="font-semibold" lang="en">{ex.example}</p><p className="text-sm text-slate-600">{ex.translationBn}</p></div>)}
      </div>
    </article>)}</div>
  </section>;
}

export function PatternLibraryPanel() {
  const [query,setQuery]=useState(''); const [offset,setOffset]=useState(0);
  const result=searchPatterns(query,30,offset);
  return <details className="ls-step-panel"><summary className="flex items-center gap-2"><Search size={17}/> Pattern Library · ৭০০টি</summary>
    <div className="mt-3"><input className="ls-input w-full" value={query} onChange={e=>{setQuery(e.target.value);setOffset(0)}} placeholder="Pattern, structure বা বাংলা অর্থ খুঁজুন"/>
      <div className="grid gap-2 mt-3">{result.items.map(p=><article key={p.id} className="ls-exercise-card"><b>{p.pattern}</b><p>{p.meaningBn}</p><p lang="en">{p.example}</p><small>{p.translationBn}</small></article>)}</div>
      <div className="flex items-center justify-between mt-3"><small>{result.total?offset+1:0}–{Math.min(offset+30,result.total)} / {result.total}</small><div className="flex gap-2"><button className="ls-secondary" disabled={!offset} onClick={()=>setOffset(Math.max(0,offset-30))}>আগে</button><button className="ls-secondary" disabled={offset+30>=result.total} onClick={()=>setOffset(offset+30)}>আরও</button></div></div>
    </div></details>;
}

export function VocabularyMasterPanel({ speak, onReview }) {
  const [query,setQuery]=useState(''); const [offset,setOffset]=useState(0);
  const result=searchVocabulary(query,40,offset);
  return <section className="ls-step-panel"><h2 className="text-xl font-bold">Vocabulary Master · ৫,০০০ শব্দরূপ</h2>
    <p className="text-sm text-slate-600 mb-3">মূল শব্দ, বহুবচন, ক্রিয়ার রূপ ও word-family forms একসঙ্গে সাজানো হয়েছে।</p>
    <input className="ls-input w-full mb-3" value={query} onChange={e=>{setQuery(e.target.value);setOffset(0)}} placeholder="ইংরেজি শব্দ বা বাংলা অর্থ খুঁজুন"/>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{result.items.map(w=><article className="ls-exercise-card" key={w.word}><small>{w.partOfSpeech} · মূল শব্দ: {w.lemma}</small><button className="flex items-center gap-2" onClick={()=>speak?.(w.word)}><Volume2 size={16}/><b>{w.word}</b></button><p>{w.meaningBn}</p><p lang="en" className="text-sm">{w.example}</p><small>{w.formNote}</small><button className="ls-secondary mt-2" onClick={()=>onReview?.(w.word)}>রিভিউতে রাখুন</button></article>)}</div>
    <div className="flex items-center justify-between mt-4"><small>{result.total?offset+1:0}–{Math.min(offset+40,result.total)} / {result.total}</small><div className="flex gap-2"><button className="ls-secondary" disabled={!offset} onClick={()=>setOffset(Math.max(0,offset-40))}>আগে</button><button className="ls-secondary" disabled={offset+40>=result.total} onClick={()=>setOffset(offset+40)}>আরও</button></div></div>
  </section>;
}
