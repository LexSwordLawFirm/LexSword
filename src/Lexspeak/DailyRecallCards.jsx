import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Layers, RotateCcw, Lock } from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { vocabularyDay } from './contextVocabulary';
import { dailyRecallCards, validRecallState } from './dailyRecall';
import './dailyRecall.css';

const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

export default function DailyRecallCards({ day, uid, current, onStatus }) {
  const cards = useMemo(() => dailyRecallCards(day, vocabularyDay(day)), [day]);
  const total = cards.length;
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0), locked = useRef(false), latestStatus = useRef(onStatus);
  latestStatus.current = onStatus;
  const reduced = useReducedMotion();

  const report = next => {
    setState(next);
    if (current) latestStatus.current?.({
      step: 5, day, ready: next.ready, doneCount: next.position, totalCount: total,
      label: next.ready ? 'সব ফ্ল্যাশকার্ড সম্পন্ন।' : 'সব কার্ডের উত্তর দেখে পরের কার্ডে যান।',
    });
  };
  async function request(action, index = null) {
    if (locked.current || !total) return;
    const version = generation.current;
    locked.current = true;
    setBusy(true); setError('');
    try {
      const { data, error: err } = await supabase.rpc('lexspeak_flashcards_v2', {
        p_day: day, p_action: action, p_index: index,
      });
      if (version !== generation.current) return;
      if (err) throw err;
      if (!validRecallState(data, day, total)) throw Error('Flashcard catalog mismatch');
      report(data);
    } catch (e) {
      if (version === generation.current) {
        setError('কার্ডের অগ্রগতি সেভ বা লোড হয়নি। সংযোগ ও ফ্ল্যাশকার্ড SQL পরীক্ষা করে আবার চেষ্টা করুন। (' + (e?.message || '') + ')');
      }
    } finally {
      if (version === generation.current) { locked.current = false; setBusy(false); }
    }
  }
  function resetReview() {
    setBusy(false); setError('');
    report({ day, position: 0, total, revealed: false, ready: false });
  }
  useEffect(() => {
    generation.current++; locked.current = false; setState(null);
    if (current) {
      latestStatus.current?.({ day, step: 5, ready: false, doneCount: 0, totalCount: total, label: 'ফ্ল্যাশকার্ড লোড হচ্ছে।' });
      request('get');
    } else resetReview();
    return () => { generation.current++; locked.current = false; };
  }, [day, uid, current, total]);

  const advance = () => {
    if (busy || !state?.revealed || state.ready) return;
    if (current) request('next', state.position);
    else {
      const position = state.position + 1;
      report({ ...state, position, revealed: false, ready: position === total });
    }
  };
  const reveal = () => {
    if (busy || !state || state.ready || state.revealed) return;
    if (current) request('reveal', state.position);
    else report({ ...state, revealed: true });
  };
  const card = state && cards[state.position];
  const chunkCount = vocabularyDay(day)?.items?.length || 0;
  const patterns = total - chunkCount;
  return <section className="ls-recall" aria-label="ফ্ল্যাশকার্ডে স্মৃতি থেকে অনুশীলন">
    <header className="ls-recall-head">
      <span className="ls-recall-icon"><Layers size={23}/></span>
      <div><h3>ফ্ল্যাশকার্ড</h3><p>দিন {bn(day)} · {bn(chunkCount)}টি চাংক ও {bn(Math.max(0, patterns))}টি প্যাটার্ন</p></div>
      <span className="ls-recall-tag">{current ? 'বাধ্যতামূলক' : 'পুনরায় চর্চা'}</span>
    </header>
    {!total ? <p role="alert">এই দিনের সম্পূর্ণ ফ্ল্যাশকার্ড পাওয়া যায়নি।</p> : <>
      <p className="ls-recall-instruction">বাংলা দেখে আগে উত্তর না দেখেই ইংরেজি মুখে বলার চেষ্টা করুন। তারপর কার্ডে চাপ দিয়ে ইংরেজি মিলিয়ে নিন এবং পরের কার্ডে যান।</p>
      {error && <div className="ls-recall-error" role="alert">{error}
        <button className="ls-recall-secondary" type="button" disabled={busy} onClick={() => request('get')}>আবার লোড করুন</button>
      </div>}
      {state ? <>
        <div className="ls-recall-metrics">
          <span>চাংক <b>{bn(Math.min(chunkCount, state.position))}/{bn(chunkCount)}</b></span>
          <span>প্যাটার্ন <b>{bn(Math.max(0, state.position-chunkCount))}/{bn(patterns)}</b></span>
        </div>
        <progress className="ls-recall-progress" value={state.position} max={total} aria-label="সম্পন্ন ফ্ল্যাশকার্ড"/>
        {state.ready ? <div className="ls-recall-success" role="status">
          <CheckCircle2 size={38}/><h4>সব {bn(total)}টি ফ্ল্যাশকার্ড সম্পন্ন!</h4>
          <p>{current ? 'সব বাধ্যতামূলক অংশ সম্পন্ন হলে নিচের সেভ বাটন দিয়ে পরের ধাপে যান।' : 'আপনার পূর্বের পাঠের ফল অক্ষুণ্ণ আছে।'}</p>
          {!current && <button type="button" className="ls-recall-secondary" onClick={resetReview}><RotateCcw size={17}/> আবার অনুশীলন</button>}
        </div> : <div className="ls-recall-deck">
          <div className="ls-recall-meta"><span>{card.kind === 'vocabulary' ? 'চাংক / কথ্য expression' : 'প্যাটার্নের বাক্য'}</span><strong>কার্ড {bn(state.position + 1)} / {bn(total)}</strong></div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={card.id} className="ls-recall-slide"
              initial={reduced ? {opacity: 0} : {opacity: 0, x: 38, scale: .97}}
              animate={{opacity: 1, x: 0, scale: 1}}
              exit={reduced ? {opacity: 0} : {opacity: 0, x: -38, scale: .96}}
              transition={{duration: reduced ? 0 : .24}}>
              <button type="button" aria-label={state.revealed ? 'ইংরেজি উত্তর: '+card.answer : 'বাংলা: '+card.prompt+'; ইংরেজি উত্তর দেখুন'}
                className={'ls-recall-card' + (state.revealed ? ' is-revealed' : '')}
                disabled={busy || state.revealed || !!error} onClick={reveal}>
                <motion.div className="ls-recall-face"
                  key={state.revealed ? 'back' : 'front'}
                  initial={reduced ? {opacity: 1} : {rotateY: -85, opacity: 0}}
                  animate={{rotateY: 0, opacity: 1}}
                  transition={{duration: reduced ? 0 : .32}}>
                  <small>{state.revealed ? 'ইংরেজি উত্তর' : 'বাংলা অর্থ / বাক্য'}</small>
                  <strong lang={state.revealed ? 'en' : 'bn'}>{state.revealed ? card.answer : card.prompt}</strong>
                  {state.revealed ? <><span lang="bn">{card.prompt}</span>{card.pattern && <span lang="en" className="ls-recall-pattern">{card.pattern}</span>}</>
                    : <span className="ls-recall-tap"><RotateCcw size={16}/> মুখে বলুন · কার্ডে চাপ দিয়ে উত্তর দেখুন</span>}
                </motion.div>
              </button>
            </motion.div>
          </AnimatePresence>
          <button type="button" className="ls-recall-next" disabled={busy || !state.revealed || !!error} onClick={advance}>
            {busy ? 'অপেক্ষা করুন…' : state.position === total - 1 ? 'সম্পন্ন করুন' : 'পরের কার্ড'}
            {!state.revealed ? <Lock size={17}/> : <ArrowRight size={18}/>}
          </button>
        </div>}
      </> : !error && <p role="status">ফ্ল্যাশকার্ড লোড হচ্ছে…</p>}
    </>}
  </section>;
}
