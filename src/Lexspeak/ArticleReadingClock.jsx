import React, { useEffect, useRef, useState } from 'react';
import { Clock, Lock, CheckCircle2 } from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { articleReadingSeconds } from './dailyRecall';
import './articleReadingClock.css';

const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const format = seconds => bn(Math.floor(seconds/60)) + ':' + bn(String(seconds%60).padStart(2,'0'));

export function useArticleReadingClock({ day, lesson, enabled, uid }) {
  const total = articleReadingSeconds(lesson);
  const [clock, setClock] = useState({ remaining: total, display: total, verified: false, error: '' });
  const [retry, setRetry] = useState(0);
  const sync = useRef(null);
  useEffect(() => {
    setClock({ remaining: total, display: total, verified: false, error: '' });
    if (!enabled) return;
    let alive = true, busy = false, started = false, remaining = total, at = 0;
    let visible = document.visibilityState === 'visible';
    const send = async (action) => {
      if (!alive || busy) return;
      busy = true;
      try {
        const { data, error } = await supabase.rpc('lexspeak_reading_clock_v2', { p_day: day, p_action: action });
        if (!alive) return;
        if (error) throw error;
        if (data?.day !== day || data?.total !== total || !Number.isInteger(data?.remaining) ||
            data.remaining < 0 || data.remaining > total) throw Error('Reading timer catalog mismatch');
        remaining = data.remaining; started = true; at = performance.now();
        setClock({ remaining, display: remaining, verified: true, error: '' });
      } catch (e) {
        if (alive) {
          started = false;
          setClock(c => ({...c, verified: false, error: 'পড়ার টাইমার সেভ বা লোড হয়নি। SQL ও সংযোগ পরীক্ষা করে আবার চেষ্টা করুন। (' + (e?.message || '') + ')'}));
        }
      } finally { busy = false; }
    };
    sync.current = () => setRetry(r => r+1);
    const visibility = () => {
      visible = document.visibilityState === 'visible';
      if (visible && remaining > 0 && started) { at = performance.now(); send('begin'); }
    };
    if (visible) send('begin');
    else started = false;
    document.addEventListener('visibilitychange', visibility);
    const id = setInterval(() => {
      if (!visible || remaining <= 0 || busy) return;
      if (!started) return; // explicit reload after a failed request
      const elapsed = Math.max(0, Math.floor((performance.now() - at)/1000));
      // Never show zero until the server confirms the full minimum.
      setClock(c => ({...c, display: Math.max(1, remaining-elapsed)}));
      if (elapsed >= Math.min(5, remaining)) send('tick');
    }, 250);
    // A page initially opened in the background starts only when visible.
    const startVisible = () => {
      if (document.visibilityState === 'visible' && !started && !busy && !at) send('begin');
    };
    document.addEventListener('visibilitychange', startVisible);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('visibilitychange', startVisible);
      sync.current = null;
    };
  }, [enabled, day, uid, total, retry]);
  return {...clock, total, ready: enabled && clock.verified && clock.remaining === 0,
    retry: () => sync.current?.()};
}

export default function ArticleReadingClock({ clock, legacyWait = 0 }) {
  const left = Math.max(clock.display, legacyWait);
  const ready = clock.ready && legacyWait === 0;
  return <aside className={'ls-reading-clock'+(ready?' is-ready':'')} aria-label="বাধ্যতামূলক পড়ার সময়">
    <div className="ls-reading-clock-line">
      <span className="ls-reading-clock-icon">{ready ? <CheckCircle2 size={21}/> : <Clock size={21}/>}</span>
      <div><b>{ready ? 'পড়ার নির্ধারিত সময় সম্পন্ন' : 'বাধ্যতামূলক পড়ার সময়'}</b><p>ন্যূনতম {format(clock.total)} মিনিট · আর্টিকেলের দৈর্ঘ্য অনুযায়ী</p></div>
      <strong className="ls-reading-clock-count" aria-label="অবশিষ্ট সময়">{format(left)}</strong>
    </div>
    <progress value={Math.max(0,clock.total-clock.display)} max={clock.total} aria-label="পড়ার সময়ের অগ্রগতি"/>
    {clock.error ? <div role="alert" className="ls-reading-clock-error">{clock.error} <button type="button" onClick={clock.retry}>আবার লোড করুন</button></div>
      : <small>{ready ? 'সম্পূর্ণ পড়া নিশ্চিত করে মৌখিক চর্চা শুরু করুন।' : <><Lock size={13}/> পৃষ্ঠা খোলা ও সক্রিয় রাখুন; সময় শেষ না হলে পড়া শেষ করা যাবে না।</>}</small>}
  </aside>;
}
