import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Lock, Timer, CheckCircle2, Play, ChevronRight } from 'lucide-react';
import { readingPassageFor } from './readingPassages';
import './timedArticleReading.css';

const bnDigits = value => String(value).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[Number(d)]);
const phases = ['bn', 'en', 'bn', 'en', 'bn', 'en'];
const words = value => String(value || '').trim().split(/\s+/).filter(Boolean).length;
function secondsFor(text, language) {
  const count = words(text);
  const wpm = language === 'bn' ? 115 : 145;
  return Math.max(15, Math.ceil((count / wpm) * 60) + 8);
}
function bengaliText(passage) {
  const examples = (passage?.translations || []).filter(Boolean);
  const lead = passage?.sceneMeaningBn ? [passage.sceneMeaningBn] : [];
  return [...lead, ...examples].join('। ').replace(/।।/g, '।') + (examples.length || lead.length ? '।' : '');
}
export default function TimedArticleReading({ day, form = {}, onChange, speak, title = 'আজকের আর্টিকেল পাঠ' }) {
  const article = useMemo(() => readingPassageFor(day), [day]);
  const bnText = useMemo(() => bengaliText(article), [article]);
  const enText = article?.passage || article?.readAloud || '';
  const saved = form.articleReading || {};
  const done = Array.isArray(saved.done) ? saved.done : [];
  const activeIndex = Math.min(5, done.length);
  const language = phases[activeIndex];
  const activeText = language === 'bn' ? bnText : enText;
  const duration = secondsFor(activeText, language);
  const [now, setNow] = useState(Date.now());
  const deadline = Number(saved.deadline) || 0;
  const started = !!saved.started && deadline > 0;
  const remaining = started ? Math.max(0, Math.ceil((deadline - now) / 1000)) : duration;
  const finished = done.length >= 6;

  useEffect(() => {
    if (!started || remaining <= 0) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [started, remaining]);

  useEffect(() => {
    setNow(Date.now());
  }, [deadline, activeIndex]);

  if (!article || !enText || !bnText) return null;
  const persist = patch => onChange?.({ articleReading: { ...saved, ...patch } });
  const start = () => {
    const until = Date.now() + duration * 1000;
    persist({ started: true, deadline: until });
    setNow(Date.now());
  };
  const completePhase = () => {
    if (!started || remaining > 0 || finished) return;
    const nextDone = [...done, activeIndex];
    persist({ done: nextDone, started: false, deadline: 0, completedAt: Date.now() });
  };
  const langLabel = language === 'bn' ? 'বাংলা' : 'English';
  const progress = Math.round((done.length / 6) * 100);
  return <section className="ls-timed-reading" aria-label={title}>
    <div className="ls-tr-head">
      <div className="ls-tr-icon"><BookOpen size={20}/></div>
      <div className="min-w-0"><h3>{title}</h3><p>একই পাঠ ৩ বার বাংলা ও ৩ বার ইংরেজিতে পড়ুন</p></div>
      <span className="ls-tr-count">{bnDigits(done.length)}/৬</span>
    </div>
    <div className="ls-tr-progress"><span style={{ width: `${progress}%` }}/></div>
    <div className="ls-tr-switches">
      <div className={'ls-tr-language ' + (language === 'bn' ? 'is-active' : 'is-locked')}>
        <span>{language === 'bn' ? <BookOpen size={15}/> : <Lock size={15}/>} বাংলা পাঠ</span>
        <small>{language === 'bn' ? 'এখন পড়ুন' : 'লক করা'}</small>
      </div>
      <div className={'ls-tr-language ' + (language === 'en' ? 'is-active' : 'is-locked')}>
        <span>{language === 'en' ? <BookOpen size={15}/> : <Lock size={15}/>} English reading</span>
        <small>{language === 'en' ? 'Read now' : 'Locked'}</small>
      </div>
    </div>
    {finished ? <div className="ls-tr-complete"><CheckCircle2 size={22}/><div><b>ছয়বার পাঠ সম্পন্ন!</b><p>বাংলা ৩ বার এবং ইংরেজি ৩ বার পড়া শেষ হয়েছে।</p></div></div> : <>
      <div className="ls-tr-meta"><span>পাঠ {bnDigits(activeIndex + 1)} · {langLabel}</span><span><Timer size={15}/> {started ? `বাকি ${bnDigits(remaining)} সেকেন্ড` : `সময় ${bnDigits(duration)} সেকেন্ড`}</span></div>
      <div className="ls-tr-article" lang={language === 'bn' ? 'bn' : 'en'}>
        <div className="ls-tr-article-title">{article.title}</div>
        <p>{activeText}</p>
      </div>
      <div className="ls-tr-actions">
        {!started ? <button type="button" className="ls-tr-start" onClick={start}><Play size={16}/> {language === 'bn' ? 'বাংলা পড়া শুরু করুন' : 'Start English reading'}</button> : <button type="button" className="ls-tr-start" disabled={remaining > 0} onClick={completePhase}><CheckCircle2 size={16}/> {remaining > 0 ? `পড়া শেষ · ${bnDigits(remaining)} সেকেন্ড অপেক্ষা করুন` : 'পড়া শেষ'}</button>}
        <button type="button" className="ls-tr-audio" onClick={() => speak?.(activeText)} aria-label="পাঠ শুনুন">শুনুন</button>
      </div>
      <p className="ls-tr-hint">{started ? remaining > 0 ? 'লেখাটি মনোযোগ দিয়ে জোরে পড়ুন। নির্ধারিত সময় শেষ হলে “পড়া শেষ” বাটন চালু হবে।' : 'সময় শেষ। পড়া সম্পন্ন করতে বাটনে চাপ দিন।' : 'শুরু করুন চাপলে টাইমার চলবে। অন্য ভাষার পাঠ এই রাউন্ডে লক থাকবে।'}</p>
    </>}
  </section>;
}
