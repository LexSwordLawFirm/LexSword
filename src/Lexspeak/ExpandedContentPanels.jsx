import React, { useMemo, useState } from 'react';
import { Volume2, Search, ChevronDown, BookOpen } from 'lucide-react';
import { storyContent } from './lessonStoryContent';
import { LESSONS } from './lexspeakCurriculum';
import { StorySection } from './OralChunkPractice';
import { searchPatterns } from './patternLibrary';
import { searchVocabulary, VOCABULARY_COUNT, VOCABULARY_TOTAL_COUNT } from './vocabularyMaster';

export function DailyReading({ day, speak }) {
  const passage = useMemo(() => {
    const story = storyContent(day);
    const lesson = LESSONS[day-1];
    if (!story || !lesson) return null;
    return {title:story.title,level:lesson.level,objective:lesson.objective,
      lesson:story.lesson,readAloud:story.rows.map(r=>r.en),
      questions:story.prompts.map(g=>({question:g.question,answer:g.starter}))};
  }, [day]);
  if (!passage) return null;
  return <details className="ls-step-panel ls-reading-panel">
    <summary className="flex items-center gap-2"><BookOpen size={18}/> আজকের Reading · Day {day}</summary>
    <div className="mt-3 space-y-3">
      <div className="flex items-start justify-between gap-3"><div><b>{passage.title}</b><p className="text-sm text-slate-500">{passage.level} · {passage.objective}</p></div>
        <button className="ls-secondary" type="button" onClick={()=>speak?.(passage.readAloud)}><Volume2 size={16}/> শুনুন</button></div>
      {passage.lesson.storySections.map((section,i)=><StorySection key={i} lesson={passage.lesson} section={section}/>)}
      <small>শুনুন বাটনে গল্পে শেখা চাংকের ইংরেজি উদাহরণগুলো শোনা যাবে।</small>
      <div className="grid gap-2">{passage.questions.map((q,i)=><details key={i} className="rounded-lg border p-3"><summary>{i+1}. {q.question}</summary><p className="mt-2 text-sm text-slate-600">Model guide: {q.answer}</p></details>)}</div>
      <small className="text-slate-500">প্রথমে নিজে পড়ুন, তারপর অডিও শুনুন। শেষে প্রশ্নগুলোর উত্তর নিজের ভাষায় বলুন।</small>
    </div>
  </details>;
}


export { DailyPatternPanel } from './DailyPatternPractice';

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
  return <section className="ls-step-panel"><h2 className="text-xl font-bold">Vocabulary Master · {VOCABULARY_COUNT.toLocaleString('bn-BD')} যাচাইকৃত শব্দ</h2>
    <p className="text-sm text-slate-600 mb-3">মোট {VOCABULARY_TOTAL_COUNT.toLocaleString('bn-BD')} এন্ট্রির মধ্যে কেবল যাচাইকৃত অর্থসহ শব্দ দেখানো হচ্ছে। যাচাই অসম্পূর্ণ শব্দ শিক্ষার্থীর তালিকায় দেখানো হয় না।</p>
    <input className="ls-input w-full mb-3" value={query} onChange={e=>{setQuery(e.target.value);setOffset(0)}} placeholder="ইংরেজি শব্দ বা বাংলা অর্থ খুঁজুন"/>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{result.items.map(w=><article className="ls-exercise-card" key={w.word}><small>{w.partOfSpeech} · মূল শব্দ: {w.lemma}</small><button className="flex items-center gap-2" onClick={()=>speak?.(w.word)}><Volume2 size={16}/><b>{w.word}</b></button><p>{w.meaningBn}</p><p lang="en" className="text-sm">{w.example}</p><small>{w.formNote}</small><button className="ls-secondary mt-2" onClick={()=>onReview?.(w.word)}>রিভিউতে রাখুন</button></article>)}</div>
    <div className="flex items-center justify-between mt-4"><small>{result.total?offset+1:0}–{Math.min(offset+40,result.total)} / {result.total}</small><div className="flex gap-2"><button className="ls-secondary" disabled={!offset} onClick={()=>setOffset(Math.max(0,offset-40))}>আগে</button><button className="ls-secondary" disabled={offset+40>=result.total} onClick={()=>setOffset(offset+40)}>আরও</button></div></div>
  </section>;
}
