import React, { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { englishSupabase as supabase } from './englishSupabaseClient';
import './Lexspeak/lexspeak-fonts.css';
import './Lexspeak/lexspeak-ui.css';
import { LESSONS, TRACKS } from './Lexspeak/lexspeakCurriculum';
import audioIndex from './Lexspeak/audioIndex.json';
import { startAudio, stopAudio } from './Lexspeak/audioSession';
import VoiceAnswer from './Lexspeak/VoiceAnswer';
import { useFluency } from './Lexspeak/useFluency';
import LessonStepFlow from './Lexspeak/LessonStepFlow';
import {
  ArrowLeft,
  BookOpen,
  Mic,
  BookMarked,
  CalendarDays,
  Shield,
  Check,
  ChevronRight,
  ChevronDown,
  Lock,
  Volume2,
  LogOut,
  X,
  Play,
  MessageCircle,
  Scale,
} from 'lucide-react';
const cx = (...s) => s.filter(Boolean).join(' ');
const bn = (n) => n.toLocaleString('bn-BD');
const voiceRank = (v) =>
  Number(
    /\b(male|guy|ryan|david|mark|daniel|james|alex|fred|tom|christopher|andrew|brian|aaron|arthur|ravi|prabhat|george|rishi|oliver|eric|roger|reed|evan|nathan|stephen|liam|matthew|william)\b/i.test(
      v.name,
    ),
  ) *
    10 +
  Number(/natural|neural|enhanced|premium/i.test(v.name)) * 2 +
  Number(/^en-GB/i.test(v.lang));
function useAudio() {
  const [voices, list] = useState([]),
    [chosen, pick] = useState(''),
    [speed, rate] = useState(0.9),
    [audioNotice, status] = useState('');
  const job = useRef();
  useEffect(() => {
    const synth = window.speechSynthesis;
    const load = () =>
      list(
        (synth?.getVoices() || [])
          .filter((v) => /^en(-|_|$)/i.test(v.lang))
          .sort((a, b) => voiceRank(b) - voiceRank(a)),
      );
    load();
    synth?.addEventListener?.('voiceschanged', load);
    return () => {
      synth?.removeEventListener?.('voiceschanged', load);
      job.current?.cancel();
    };
  }, []);
  const selected = voices.find((v) => v.voiceURI === chosen);
  function speak(text, done, failed) {
    const synth = window.speechSynthesis;
    const clip = Object.prototype.hasOwnProperty.call(audioIndex, text) && audioIndex[text];
    const task = {};
    const live = () => job.current === task;
    const clearPlayer = () => {
      const player = task.player;
      if (!player) return;
      task.player = null;
      player.onended = player.onerror = player.onplaying = null;
      player.pause();
      player.removeAttribute('src');
      player.load();
    };
    task.cancel = () => {
      if (!live()) return;
      job.current = null;
      task.release();
      clearTimeout(task.timeout);
      clearPlayer();
      if (task.utterance) synth.cancel();
    };
    task.release = startAudio(task.cancel);
    job.current = task;
    status('');
    const finish = () => {
      if (!live()) return;
      task.cancel();
      done?.();
    };
    const fail = () => {
      if (!live()) return;
      task.cancel();
      status('অডিও চালানো যায়নি। সংযোগ ও সাউন্ড সেটিংস দেখে আবার চেষ্টা করুন।');
      failed?.();
    };
    const device = () => {
      if (!live() || task.utterance) return;
      clearTimeout(task.timeout);
      clearPlayer();
      if (!synth || !window.SpeechSynthesisUtterance) return fail();
      if (!selected && clip) status('ডিভাইসের ইংরেজি কণ্ঠ ব্যবহার হচ্ছে।');
      // A long interview is read sentence by sentence. A cancelled or stale
      // utterance must never finish another question or unlock its answers.
      const parts = text.length > 140 ? text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text] : [text];
      let index = 0;
      const playNext = () => {
        if (!live()) return;
        if (index === parts.length) return finish();
        try {
          const u = (task.utterance = new SpeechSynthesisUtterance(parts[index++]));
          const v = selected || voices[0];
          if (v) u.voice = v;
          u.lang = v?.lang || 'en-US';
          u.rate = speed;
          u.onend = () => {
            if (!live() || task.utterance !== u) return;
            clearTimeout(task.timeout);
            playNext();
          };
          u.onerror = () => { if (task.utterance === u) fail(); };
          task.timeout = setTimeout(fail, Math.max(25000, 160 * u.text.length / speed));
          synth.speak(u);
        } catch {
          fail();
        }
      };
      playNext();
    };
    if (selected || !clip) return device();
    try {
      const player = (task.player = new Audio());
      player.onended = finish;
      player.onerror = device;
      player.src = import.meta.env.BASE_URL + 'lexspeak/audio/' + clip + '.mp3';
      player.defaultPlaybackRate = player.playbackRate = speed;
      player.preservesPitch = true;
      task.timeout = setTimeout(device, 12000);
      player.onplaying = () => clearTimeout(task.timeout);
      player.play()?.catch(device);
    } catch {
      device();
    }
  }
  const settings = (
    <details className="ls3-settings">
      <summary>
        <span className="ls-sound-icon"><Volume2 size={19} /></span>
        <strong>কণ্ঠ ও গতি</strong>
        <span className="ls-audio-current">{selected?.name || 'পুরুষ কণ্ঠ'} · {speed}×</span>
        <ChevronDown size={17} className="ls-sound-arrow" />
      </summary>
      <div className="ls-audio-options">
        <label className="ls-voice-choice">
          কণ্ঠ
          <select aria-label="কণ্ঠ" className="ls-select" value={selected?.voiceURI || ''} onChange={(e) => {
            stopAudio();
            pick(e.target.value);
            status('');
          }}>
            <option value="">LexSpeak · পুরুষ কণ্ঠ (US)</option>
            {voices.map((v, i) => (
              <option key={i} value={v.voiceURI}>
                {v.name} · {v.lang}
              </option>
            ))}
          </select>
        </label>
        <label>
          গতি
          <select aria-label="গতি" className="ls-select" value={speed} onChange={(e) => {
            const next = Number(e.target.value);
            if (job.current?.player) job.current.player.playbackRate = next;
            rate(next);
          }}>
            {[0.65, 0.8, 0.9, 1, 1.1].map((x) => (
              <option key={x} value={x}>{x}×</option>
            ))}
          </select>
        </label>
        <button className="ls-preview" onClick={() => speak('Welcome to LexSpeak. Let us begin.')}>
          <Play size={15} fill="currentColor" /> শুনে দেখুন
        </button>
        <small className="col-span-full text-slate-600">নতুন সংলাপে ডিভাইসের ইংরেজি কণ্ঠ ব্যবহার হয়। তালিকায় থাকলে একই কথা US, UK বা অন্য উচ্চারণে শুনে দেখুন।</small>
      </div>
    </details>
  );
  return { settings, speak, audioNotice };
}
function Brand() {
  return (
    <div className="ls3-brand">
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M5 9Q5 4 11 4H37Q43 4 43 10V30Q43 36 37 36H23L11 44V36Q5 36 5 30Z" fill="#F4BD57" />
        <path
          d="M24 12V30M17 30H31M10 17L24 13L38 17M14 16L9 24Q14 29 19 24L14 16ZM34 16L29 24Q34 29 39 24L34 16Z"
          stroke="#10223B"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
      <div>
        LexSpeak<small>BY LEXSWORD</small>
      </div>
    </div>
  );
}
function Landing({ onBack }) {
  const [signup, toggle] = useState(false),
    [msg, set] = useState(''),
    [busy, wait] = useState(false);
  const dialog = useRef();
  const { speak, audioNotice } = useAudio();
  async function login(e) {
    e.preventDefault();
    wait(true);
    set('');
    const v = Object.fromEntries(new FormData(e.currentTarget));
    const creds = { email: v.email.trim(), password: v.password };
    try {
      const { data, error } = signup
        ? await supabase.auth.signUp({ ...creds, options: { data: { full_name: v.name.trim() } } })
        : await supabase.auth.signInWithPassword(creds);
      if (error) throw error;
      if (!data.session) set('ইমেইলের লিংক দিয়ে অ্যাকাউন্ট নিশ্চিত করে এখানে সাইন ইন করুন।');
    } catch (err) {
      set(
        /invalid login/i.test(err.message)
          ? 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।'
          : /not confirmed/i.test(err.message)
            ? 'আগে ইমেইলের লিংকে অ্যাকাউন্ট নিশ্চিত করুন।'
            : err.message,
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="lexspeak-root ls3-public">
      <div className="ls3-wrap">
        <header>
          <Brand />
          <button onClick={onBack}>
            <ArrowLeft size={16} /> LexSword
          </button>
        </header>
        <main>
          <div>
            <div className="ls3-tag">ENGLISH FOR LEGAL PRACTICE</div>
            <h1>
              Speak with
              <br />
              <em>confidence.</em>
            </h1>
            <p lang="bn">
              প্রথম পরিচয় থেকে আদালতের শুনানি। সহজ বাংলায় ইংরেজি শিখুন, শুনুন আর নিজের কণ্ঠে চর্চা করুন। আইনজীবী ও
              সাধারণ শিক্ষার্থীদের জন্য ১৮০ দিনের কোর্স।
            </p>
            <button className="ls3-start" onClick={() => dialog.current.showModal()}>
              শুরু করুন <ChevronRight size={19} />
            </button>
          </div>
          <aside>
            <div className="ls3-tag">
              LISTEN & REPEAT <span>DAY 51</span>
            </div>
            <div className="ls3-waves">
              {Array.from({ length: 47 }, (_, i) => (
                <i
                  key={i}
                  style={{ height: 6 + Math.round(56 * Math.sin(i * 0.28) ** 2 * Math.sin(i * 0.96) ** 2) }}
                />
              ))}
            </div>
            <h2>
              I <em>need to</em> learn English.
            </h2>
            <p>আমাকে ইংরেজি শিখতে হবে।</p>
            <button onClick={() => speak('I need to learn English.')}>
              <Play size={14} fill="currentColor" /> নমুনা শুনুন
            </button>
            {audioNotice && <p>{audioNotice}</p>}
            <footer>
              প্রয়োজন বোঝাতে <b>need to</b> এর পর কাজের মূল রূপটি বলুন।
            </footer>
          </aside>
        </main>
        <section>
          {[
            [BookOpen, 'শূন্য থেকে শুরু', 'অক্ষর থেকে বাক্য গঠন। প্রতিদিন দশটি শব্দ শুনে, লিখে আর বলে শিখুন।'],
            [
              MessageCircle,
              'কথোপকথনের স্টুডিও',
              'ফোনে কথা বলুন, মক্কেলের সাক্ষাৎকার নিন ও কাল্পনিক শুনানিতে যুক্তি দিন।',
            ],
            [
              CalendarDays,
              'মনে রাখার অনুশীলন',
              'আগের পাঠ মনে করুন। সাপ্তাহিক ও মাসিক রিভিউ দিয়ে নিজের অগ্রগতি দেখুন।',
            ],
          ].map(([I, t, d]) => (
            <article key={t}>
              <I size={24} />
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </section>
      </div>
      <dialog ref={dialog} className="ls3-dialog">
        <button aria-label="বন্ধ করুন" className="float-right" onClick={() => dialog.current.close()}>
          <X />
        </button>
        <Brand />
        <div className="grid grid-cols-2 gap-2 my-6">
          {['Sign In', 'Sign Up'].map((s, i) => (
            <button
              key={s}
              type="button"
              className={signup === !!i ? 'ls-primary' : 'ls-secondary'}
              onClick={() => {
                toggle(!!i);
                set('');
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={login} className="grid gap-4">
          {signup && (
            <label>
              নাম
              <input className="ls-input" name="name" autoComplete="name" required maxLength={100} />
            </label>
          )}
          <label>
            ইমেইল
            <input name="email" className="ls-input" type="email" autoComplete="email" required />
          </label>
          <label>
            পাসওয়ার্ড
            <input
              name="password"
              className="ls-input"
              type="password"
              minLength={6}
              autoComplete={signup ? 'new-password' : 'current-password'}
              required
            />
          </label>
          {msg && <p role="status">{msg}</p>}
          <button disabled={busy} className="ls-primary">
            {busy ? 'অপেক্ষা করুন…' : signup ? 'অ্যাকাউন্ট খুলুন' : 'সাইন ইন করুন'}
          </button>
          <p className="text-sm text-slate-600">
            LexSpeak-এর লগইন আলাদা। একই ইমেইলে আগে অ্যাকাউন্ট থাকলে তার পাসওয়ার্ড দিয়ে সাইন ইন করুন।
          </p>
        </form>
      </dialog>
    </div>
  );
}
// Listen to the existing LexSpeak client once. A menu click can render the
// already resolved screen immediately, even after leaving and returning.
let learner;
const listeners = new Set();
const readLearner = () => learner;
const subscribeLearner = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
  learner = session?.user || null;
  listeners.forEach((listener) => listener());
});
if (import.meta.hot) import.meta.hot.dispose(() => subscription.unsubscribe());

export default function EnglishSpeaking({ onBack }) {
  const user = useSyncExternalStore(subscribeLearner, readLearner);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);
  if (user === undefined) {
    return (
      <div className="lexspeak-root ls3-opening" aria-busy="true">
        <div className="ls3-wrap"><header><Brand /></header></div>
      </div>
    );
  }
  return user ? <Academy key={user.id} user={user} onBack={onBack} /> : <Landing onBack={onBack} />;
}
const firstOpen = (info) => LESSONS.find((l) => info.days[l.day]?.n !== 8)?.day ?? 181;
const hydrate = (l, info) => {
  const edit = info.catalog['lesson' + l.day];
  return edit
    ? {
        ...l,
        title: edit.title || l.title,
        objective: edit.objective || l.objective,
        rule: edit.rule || l.rule,
        custom: true,
      }
    : l;
};
function Academy({ user, onBack }) {
  const [info, load] = useState(),
    [tab, setTab] = useState('learn'),
    [notice, setNotice] = useState(''),
    [entry, open] = useState(),
    [status, mark] = useState(''),
    [serial, tick] = useState(0);
  const { speak, settings, audioNotice } = useAudio();
  const revision = useRef(0),
    pending = useRef(),
    timer = useRef(),
    queue = useRef(Promise.resolve()),
    loading = useRef(0),
    dirty = useRef(false);
  async function rpc(p_op, data = {}) {
    const { error, data: answer } = await supabase.rpc('lexspeak_v3', { p_op, p: { ...data, uid: user.id } });
    if (error) {
      const reason = error.message;
      if (/Review due|Review changed/i.test(reason)) throw new Error('রিভিউ বাকি আছে। রিলোড করে রিভিউ দিন।');
      if (/Progress changed/i.test(reason))
        throw new Error('অন্য ট্যাবে অগ্রগতি বদলেছে। সর্বশেষ কপি দেখতে পেজ রিফ্রেশ করুন।');
      if (/Say all ten words|Complete all ten items/i.test(reason))
        throw new Error('দশটি উত্তর যাচাই হয়নি। সঠিক লেখা ও সর্বশেষ LexSpeak SQL আপডেট পরীক্ষা করুন।');
      if (/Lesson locked/i.test(reason)) throw new Error('পাঠটি লক করা হয়েছে।');
      throw new Error(reason);
    }
    return answer;
  }
  const coach = useFluency(user.id, rpc);
  const key = (sc) => 'ls3:' + user.id + ':' + sc;
  const temp = (action, sc, s) => {
    try {
      return localStorage[action](key(sc), s);
    } catch {
      return null;
    }
  };
  const flush = () => {
    clearTimeout(timer.current);
    const doc = pending.current;
    if (!doc) return queue.current;
    pending.current = null;
    const send = async () => {
      const { scope, step, form, op, days } = doc;
      try {
        const result = await rpc(op, { scope, step, form, days, rev: revision.current });
        revision.current = result.rev;
        if (!pending.current) {
          temp('removeItem', scope);
          dirty.current = false;
          mark('✓ সেভ হয়েছে');
        } else temp('setItem', scope, JSON.stringify({ ...pending.current, rev: revision.current }));
        return result;
      } catch (err) {
        if (!pending.current && !/অন্য ট্যাবে|লক করা|রিভিউ বাকি/.test(err.message))
          pending.current = { ...doc, op: 'draft' };
        if (!pending.current) dirty.current = false;
        mark('সেভ হয়নি · পুনরায় চেষ্টা করুন');
        throw err;
      }
    };
    queue.current = queue.current.then(send, send);
    return queue.current;
  };
  const save = (op, step, form) => {
    const scope = entry.scope,
      days = info.due.find((x) => x.scope === scope)?.days;
    const doc = (pending.current = { scope, days, step, form, op });
    dirty.current = true;
    mark('সেভ হচ্ছে…');
    temp('setItem', scope, JSON.stringify({ ...doc, op: 'draft', rev: revision.current }));
    clearTimeout(timer.current);
    if (op === 'draft') {
      timer.current = setTimeout(() => flush().catch((err) => setNotice(err.message)), 480);
      return;
    }
    return flush();
  };
  async function show(dest = 'learn', requested) {
    stopAudio();
    const generation = ++loading.current;
    try {
      if (dirty.current) await flush();
      if (generation !== loading.current) return;
      const data = await rpc('init');
      if (generation !== loading.current) return;
      const first = firstOpen(data),
        day = requested ?? Math.min(180, first);
      let scope;
      if (dest === 'learn' || dest === 'practice') {
        if (data.due.length && (day >= first || (first === 181 && !requested))) {
          dest = 'review';
        } else if (data.profile.locks.includes(day) || day > first) {
          dest = 'learn';
          setNotice('পাঠটি লক করা আছে।');
        } else scope = String(day);
      }
      if (dest === 'review' && data.due.length) scope = data.due[0].scope;
      const record = scope ? await rpc('open', { scope }) : null;
      if (generation !== loading.current) return;
      if (record) {
        if (dest === 'practice' && record.n < 7) {
          setNotice('কুইজ পাসের পর স্টুডিও খুলবে।');
          dest = 'learn';
        }
        const cache = temp('getItem', scope);
        if (cache) {
          const doc = JSON.parse(cache);
          if (doc.rev === record.rev && doc.step === record.n && !record.finished) {
            record.forms[record.n] = doc.form;
            pending.current = doc;
            dirty.current = true;
            timer.current = setTimeout(() => flush().catch((err) => setNotice(err.message)), 400);
          } else if (doc.rev < record.rev) setNotice('সার্ভারে আরও নতুন অগ্রগতি আছে। সেই কপিটি দেখানো হচ্ছে।');
        }
        revision.current = record.rev;
      }
      coach.load(data.profile.prefs);
      load(data);
      setTab(dest);
      open(record);
      tick((n) => n + 1);
      mark('');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) {
      setNotice(err.message + ' · লোড না হলে সংযোগ ও Supabase সেটআপ পরীক্ষা করুন।');
    }
  }
  useEffect(() => {
    show();
    const warn = (e) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const hide = () => {
      if (document.hidden && dirty.current) flush().catch(() => {});
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('visibilitychange', hide);
    return () => {
      loading.current++;
      clearTimeout(timer.current);
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  const leave = async (logout) => {
    try {
      if (dirty.current) await flush();
      if (logout) {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error) throw error;
      } else onBack();
    } catch (err) {
      setNotice(err.message);
    }
  };
  const day = Number(entry?.scope) || 1;
  const refresh = async (full, res) => {
    if (full) {
      setNotice(
        tab === 'review'
          ? 'রিভিউ পাস করেছেন।'
          : day === 180
            ? 'অভিনন্দন! ১৮০ দিনের পাঠ শেষ। রিভিউ ট্যাবে বাকি কাজ দেখুন।'
            : 'অভিনন্দন! দিন ' + bn(day) + ' শেষ হয়েছে।',
      );
      await show('learn');
      return;
    }
    open((x) => ({ ...x, n: res.n, rev: res.rev }));
    load((x) => ({ ...x, days: { ...x.days, [day]: { ...x.days[day], n: res.n } } }));
  };
  const done = Object.values(info?.days || {}).filter((x) => x.n === 8).length;
  const lesson = info && hydrate(LESSONS[day - 1], info);
  const path = info && (
    <>
      <h2 className="font-bold">Course path · {done}/180</h2>
      <progress className="my-3 w-full" value={done} max="180" />
      {TRACKS.map((t) => (
        <div key={t.id} className="mb-4">
          <b>{t.label}</b>
          <p className="text-xs text-slate-500 mb-2">{t.title}</p>
          <div className="grid grid-cols-5 gap-1">
            {LESSONS.slice(t.startDay - 1, t.endDay).map((l) => {
              const id = l.day,
                passed = info.days[id]?.n === 8,
                locked =
                  id > firstOpen(info) || info.profile.locks.includes(id) || (!passed && info.due.length > 0);
              return (
                <button
                  className={
                    'lexspeak-day-button ' +
                    (locked ? 'is-locked' : day === id ? 'is-active' : passed ? 'is-passed' : 'is-open')
                  }
                  key={id}
                  title={id + ' · ' + l.title}
                  disabled={locked}
                  onClick={() => show('learn', id)}
                >
                  {id}
                  {locked ? <Lock size={10} /> : passed ? <Check size={11} /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
  return (
    <div className="lexspeak-root ls3-app min-h-screen bg-slate-50">
      <header className="bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 p-4">
          <Brand />
          <div className="hidden md:block text-sm truncate">
            {info?.profile.display_name || user.email} · {info?.admin ? 'Admin + Learner' : 'Learner'}
          </div>
          <div className="flex gap-4 ls-account">
            <button onClick={() => leave(false)}>LexSword</button>
            <button aria-label="Sign out" onClick={() => leave(true)}>
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>
      <div className="lexspeak-content max-w-7xl mx-auto px-3 md:px-6">
        {info && (
          <nav aria-label="LexSpeak" className="lexspeak-tabs flex gap-2 mb-4">
            {[
              ['learn', 'My Learning', BookOpen, 'পাঠ'],
              ['practice', 'Speaking Lab', Mic, 'স্টুডিও'],
              ['review', 'Reviews ' + (info.due.length || ''), CalendarDays, 'রিভিউ'],
              ['vocabulary', 'Vocabulary', BookMarked, 'শব্দ'],
              ['placement', 'Placement Test', Shield, 'লেভেল'],
              ...(info.admin ? [['admin', 'Admin', Scale, 'অ্যাডমিন']] : []),
            ].map(([t, s, I, short]) => (
              <button
                key={t}
                aria-label={s.trim()}
                aria-current={tab === t ? 'page' : undefined}
                className={
                  'flex gap-2 items-center ' + (tab === t ? 'bg-slate-900 text-white' : 'text-slate-600')
                }
                onClick={() => {
                  setNotice('');
                  show(t, t === 'practice' && tab === 'learn' ? day : undefined);
                }}
              >
                <I size={17} />
                <span className="ls-tab-full">{s}</span>
                <span className="ls-tab-short">{short}</span>
                {t === 'review' && info.due.length > 0 && <span className="ls-tab-badge">{info.due.length}</span>}
              </button>
            ))}
          </nav>
        )}
        {notice && (
          <div
            className="p-4 bg-amber-50 border rounded-xl mb-4 flex justify-between gap-4 break-words ls-alert"
            role="status"
          >
            <span>{notice}</span>
            <button
              onClick={() => {
                setNotice('');
                show();
              }}
            >
              রিলোড
            </button>
            <button aria-label="Close" onClick={() => setNotice('')}>
              <X size={16} />
            </button>
          </div>
        )}
        {!info ? (
          <div className="ls-course-wait" role="status">
            <BookOpen size={23} />
            {notice ? 'Supabase-এ lexspeak_v3.sql চালানো হয়েছে কি না নিশ্চিত করুন।' : 'আপনার পাঠ খুলছে…'}
          </div>
        ) : (
          <>
            <div className="ls-settings-row">
              {settings}
              {status && <button
                className="text-sm text-teal-800"
                onClick={() => flush().catch((e) => setNotice(e.message))}
              >
                {status}
              </button>}
            </div>
            {audioNotice && <p className="mb-3">{audioNotice}</p>}
            {coach.error && <button className="ls-secondary mb-3" onClick={coach.retry}>দক্ষতার হিসাব সেভ হয়নি। আবার চেষ্টা করুন</button>}
            {info.admin && !info.speakingPlan && ['learn','practice','review'].includes(tab) &&
             <p className="ls3-note mb-3">নতুন কুইজ চালু করতে ইংলিশ প্রজেক্টে আপডেটের SQL চালান। এখন আগের প্রশ্নগুলো সচল আছে।</p>}
            {(tab === 'learn' || tab === 'practice') && (
              <div className="lexspeak-learning-layout">
                <aside className="lexspeak-course-sidebar">{path}</aside>
                <details className="lexspeak-course-mobile" key={serial}>
                  <summary>কোর্সের পথ · {done}/180</summary>
                  <div className="lexspeak-mobile-course-body">{path}</div>
                </details>
                <main className="lexspeak-lesson-main space-y-5">
                  {entry ? (
                    <>
                      <section className="lexspeak-lesson-hero">
                        <div className="ls-day-label text-xs tracking-widest">
                          DAY {day} / 180 · {lesson.level.toUpperCase()}
                        </div>
                        <h1 className="text-3xl font-bold mt-2">{lesson.title}</h1>
                        <p className="mt-3">{lesson.objective}</p>
                        <p className="ls-day-meta text-sm mt-4">
                          ১০টি শব্দ · {bn(lesson.patterns.length)}টি প্যাটার্ন · ধাপ {bn(entry.n)}/৮ · পাস ৮০%
                        </p>
                      </section>
                      <LessonStepFlow
                        key={serial}
                        {...{ entry, lesson, save, speak, refresh, coach }}
                        edition={info.speakingPlan} today={info.today} frontier={Math.min(180,firstOpen(info))}
                        initialStep={tab === 'practice' ? 7 : undefined}
                      />
                    </>
                  ) : (
                    <p>এই পাঠটি অ্যাডমিন লক করেছেন।</p>
                  )}
                </main>
              </div>
            )}
            {tab === 'review' && (
              <div className="space-y-5 max-w-4xl mx-auto">
                <section className="ls-step-panel">
                  <h2 className="text-2xl font-bold">Review centre</h2>
                  <p>
                    ঢাকা সময় প্রতি রবিবার ও মাসের শেষ দিনে শেষ করা পাঠগুলোর রিভিউ দিন। বাকি রিভিউ থাকলে পরের দিন
                    বন্ধ থাকবে। একই দিনে আরও পাঠ শেষ করলে সেগুলোর প্রশ্ন যোগ হবে।
                  </p>
                  {info.due.length ? (
                    info.due.map((r) => (
                      <p key={r.scope} className="mt-2 text-amber-800">
                        {r.type === 'week' ? 'সপ্তাহ' : 'মাস'} · {r.deadline} · দিন {r.days.join(', ')}
                      </p>
                    ))
                  ) : (
                    <p className="ls-correct-box">এখন কোনো রিভিউ বাকি নেই।</p>
                  )}
                </section>
                {entry && (
                  <LessonStepFlow
                    key={serial}
                    {...{ entry, lesson, save, speak, refresh, coach }}
                    edition={info.speakingPlan} today={info.today} frontier={Math.min(180,firstOpen(info))}
                    review={info.due[0]}
                  />
                )}
                <section className="ls-step-panel">
                  <h3 className="font-bold">সাম্প্রতিক ফল</h3>
                  {info.history.map((h, i) => (
                    <p key={i}>
                      {h.scope.includes(':') ? h.scope : 'Day ' + h.scope} · {h.score}% ·{' '}
                      {h.passed ? 'পাস' : 'পুনরায় চেষ্টা'}
                    </p>
                  ))}
                </section>
              </div>
            )}
            {tab === 'placement' && <Placement {...{ rpc, setNotice, info }} />}
            {tab === 'vocabulary' && <Words {...{ info, rpc, speak, setNotice }} />}
            {tab === 'admin' && info.admin && <Admin {...{ rpc, info, setNotice }} />}
          </>
        )}
      </div>
    </div>
  );
}
function Words({ info, rpc, speak, setNotice }) {
  const [q, search] = useState(''),
    [progress, save] = useState(info.profile.prefs);
  const words = new Map();
  LESSONS.slice(0, Math.min(180, firstOpen(info))).forEach((l) =>
    l.rows.forEach((r) =>
      words.set(r.word, {
        headword: r.word,
        simple_meaning: r.meaning,
        context_sentence: r.en,
        context_area: 'Day ' + l.day,
      }),
    ),
  );
  Object.entries(info.catalog)
    .filter(([k]) => k.startsWith('word'))
    .forEach(([k, w]) => words.set(k, w));
  async function review(k, v) {
    const next = new Date(Date.now() + (v === 1 ? 1 : v === 3 ? 7 : 30) * 86400000);
    const f = { rating: v, date: next.toISOString().slice(0, 10) };
    try {
      await rpc('preference', { scope: 'v:' + k, form: f });
      save((old) => ({ ...old, ['v:' + k]: f }));
    } catch (e) {
      setNotice(e.message);
    }
  }
  return (
    <section className="ls-step-panel">
      <h2 className="text-xl font-bold">আমার শব্দভান্ডার · {words.size}</h2>
      <input
        type="search"
        className="ls-input mb-4"
        placeholder="শব্দ, অর্থ বা বাক্য খুঁজুন"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from(words)
          .filter(([, w]) => JSON.stringify(w).toLowerCase().includes(q.toLowerCase()))
          .map(([k, w]) => (
            <article className="ls-exercise-card" key={k}>
              <small>
                {w.context_area} · {w.part_of_speech}
              </small>
              <button className="flex items-center gap-2" onClick={() => speak(w.headword)}>
                <Volume2 size={18} />
                <b>{w.headword}</b> · {w.simple_meaning}
              </button>
              <p>{w.context_sentence}</p>
              <p>{w.word_family?.join?.(' · ')}</p>
              <div className="flex gap-2 my-3">
                {[1, 3, 5].map((v, i) => (
                  <button key={v} className="border px-2 rounded" onClick={() => review(k, v)}>
                    {['Again', 'Good', 'Easy'][i]}
                  </button>
                ))}
              </div>
              <small>{progress['v:' + k] && 'পরের চর্চা · ' + progress['v:' + k].date}</small>
            </article>
          ))}
      </div>
    </section>
  );
}
function Admin({ rpc, info, setNotice }) {
  const [members, set] = useState([]),
    [selected, select] = useState(''),
    [d, day] = useState(1),
    [edit, choose] = useState(1),
    [record, show] = useState(),
    [query, search] = useState('');
  const lesson = hydrate(LESSONS[edit - 1], info);
  async function load() {
    try {
      set(await rpc('admin'));
    } catch (e) {
      setNotice(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function action(op, locked) {
    try {
      const res = await rpc(op, { target: selected, scope: String(d), day: d, locked });
      if (op === 'inspect') show(res);
      else {
        await load();
        setNotice('লক আপডেট হয়েছে। পূর্বশর্ত আগের মতোই প্রযোজ্য।');
      }
    } catch (e) {
      setNotice(e.message);
    }
  }
  async function save(e, word) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (word) form.word_family = form.word_family.split(',').map((w) => w.trim());
    try {
      await rpc('edit', { scope: word ? 'word' + Date.now() : 'lesson' + edit, form });
      setNotice('সেভ হয়েছে। নতুন কপি দেখতে রিলোড করুন।');
      window.scrollTo(0, 0);
    } catch (err) {
      setNotice(err.message);
    }
  }
  return (
    <div className="space-y-4">
      <section className="ls-step-panel">
        <h2 className="text-xl font-bold">Learner performance · {members.length}</h2>
        <input
          type="search"
          value={query}
          className="ls-input"
          onChange={(e) => search(e.target.value)}
          placeholder="নাম বা ইমেইল"
        />
        <div className="overflow-auto">
          <table className="w-full text-left my-4">
            <thead>
              <tr>
                {['Learner', 'Days', 'Visits', 'Tests avg.', 'Reviews', 'Locks'].map((s) => (
                  <th key={s} className="p-2">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members
                .filter((m) => (m.display_name + ' ' + m.email).toLowerCase().includes(query.toLowerCase()))
                .map((m) => (
                  <tr className="border-t" key={m.uid}>
                    {[m.email, m.done, m.attendance, m.average, m.reviews, m.locks.join(', ')].map((s, i) => (
                      <td className="p-2" key={i}>
                        {s}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select
            aria-label="Learner"
            className="border p-2 max-w-full"
            value={selected}
            onChange={(e) => {
              select(e.target.value);
              show(null);
            }}
          >
            <option value="">শিক্ষার্থী বাছুন</option>
            {members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.email}
              </option>
            ))}
          </select>
          <label>
            Day{' '}
            <input
              className="p-2 border w-24"
              type="number"
              value={d}
              min={1}
              max={180}
              onChange={(e) => {
                day(+e.target.value);
                show(null);
              }}
            />
          </label>
          <button className="ls-primary" disabled={!selected} onClick={() => action('inspect')}>
            অগ্রগতি ও উত্তর
          </button>
          {[true, false].map((v) => (
            <button
              className="ls-secondary"
              key={String(v)}
              disabled={!selected || (v && selected === info.profile.uid)}
              onClick={() => action('lock', v)}
            >
              {v ? 'Lock' : 'Unlock'}
            </button>
          ))}
        </div>
        {record && (
          <div className="mt-3">
            <b>
              Day {d} · {record.entry?.n || 0}/8
            </b>
            {Object.entries(record.entry?.forms || {}).map(([k, f]) => (
              <details key={k}>
                <summary>Step {Number(k) + 1}</summary>
                {Object.values(f.a || {}).map((v, i) => (
                  <p key={i}>
                    {i + 1}. {v.text || JSON.stringify(v)}
                  </p>
                ))}
              </details>
            ))}
            <details>
              <summary>পরীক্ষার ফল</summary>
              {record.history?.map((h, i) => (
                <p key={i}>
                  {h.scope} · {h.score}% · {h.submitted.slice(0, 10)}
                </p>
              ))}
            </details>
          </div>
        )}
      </section>
      <div className="grid lg:grid-cols-2 gap-4">
        <section className="ls-step-panel">
          <h3 className="font-bold">পাঠ সম্পাদনা</h3>
          <select className="ls-select mb-3" value={edit} onChange={(e) => choose(+e.target.value)}>
            {LESSONS.map((l) => (
              <option value={l.day} key={l.day}>
                {l.day} · {l.title}
              </option>
            ))}
          </select>
          <form key={edit} onSubmit={(e) => save(e, false)}>
            {['title', 'objective', 'rule'].map((k) => (
              <label key={k}>
                {k}
                <textarea
                  className="ls-textarea"
                  name={k}
                  maxLength={1600}
                  required
                  defaultValue={lesson[k]}
                />
              </label>
            ))}
            <button className="ls-primary mt-4">সেভ করুন</button>
          </form>
        </section>
        <form className="ls-step-panel" onSubmit={(e) => save(e, true)}>
          <h3 className="font-bold">শব্দ যোগ করুন</h3>
          {[
            'headword',
            'part_of_speech',
            'simple_meaning',
            'word_family',
            'context_sentence',
            'context_area',
            'level',
          ].map((k) => (
            <input
              className="ls-input"
              name={k}
              placeholder={k.replaceAll('_', ' ')}
              key={k}
              required
              maxLength={300}
            />
          ))}
          <button className="ls-primary mt-4">সেভ করুন</button>
        </form>
      </div>
    </div>
  );
}
function Placement({ rpc, setNotice, info }) {
  const tab = 'placement';
  const [placementLevel, setPlacementLevel] = useState('beginner');
  const [placementAnswers, setPlacementAnswers] = useState({});
  const [placementSpeaking, setPlacementSpeaking] = useState('');
  const [placementSpeakingScores, setPlacementSpeakingScores] = useState({
    clarity: 0,
    fluency: 0,
    accuracy: 0,
    interaction: 0,
  });
  const [placementResult, setPlacementResult] = useState(info.profile.prefs.placement);
  const placementBanks = {
    beginner: [
      { q: 'I ___ a law student.', o: ['am', 'is', 'are'], a: 0 },
      { q: 'She ___ in Dhaka.', o: ['live', 'lives', 'living'], a: 1 },
      { q: '___ you ready?', o: ['Is', 'Are', 'Am'], a: 1 },
      { q: 'I do not ___ coffee.', o: ['likes', 'liking', 'like'], a: 2 },
      { q: 'There ___ two files on the desk.', o: ['is', 'are', 'am'], a: 1 },
      { q: 'Yesterday, we ___ the client.', o: ['meet', 'met', 'meeting'], a: 1 },
      { q: 'Could you ___ that again, please?', o: ['repeat', 'repeats', 'repeating'], a: 0 },
      { q: 'I am interested ___ English.', o: ['on', 'at', 'in'], a: 2 },
      {
        q: 'Which is the polite request?',
        o: ['Give me the file.', 'Could I have the file, please?', 'You give file.'],
        a: 1,
      },
      {
        q: 'Choose the correct sentence.',
        o: ['He does not work here.', 'He do not works here.', 'He not work here.'],
        a: 0,
      },
    ],
    intermediate: [
      {
        q: 'When I arrived, the meeting ___.',
        o: ['already started', 'had already started', 'has already start'],
        a: 1,
      },
      { q: 'I have worked here ___ 2022.', o: ['for', 'since', 'during'], a: 1 },
      { q: 'If I had more time, I ___ another example.', o: ['will give', 'would give', 'gave'], a: 1 },
      { q: 'The report ___ yesterday.', o: ['was submitted', 'submitted', 'has submit'], a: 0 },
      { q: 'She asked me where I ___.', o: ['live', 'lived', 'do live'], a: 1 },
      {
        q: 'Although the evidence was limited, ___.',
        o: ['we explained the limitation', 'because we explained', 'but we explained'],
        a: 0,
      },
      { q: 'The proposal depends ___ the available evidence.', o: ['of', 'on', 'at'], a: 1 },
      {
        q: 'Which phrase politely qualifies disagreement?',
        o: ['You are completely wrong.', 'I see your point; however…', 'That is nonsense.'],
        a: 1,
      },
      {
        q: 'A clear recommendation should include:',
        o: ['a recommendation and a reason', 'only a strong adjective', 'unrelated background'],
        a: 0,
      },
      {
        q: 'Which is a suitable follow-up question?',
        o: ['Could you give a specific example?', 'What?', 'Why you say?'],
        a: 0,
      },
      { q: 'The witness said that she ___ the document.', o: ['had seen', 'has saw', 'did seen'], a: 0 },
      {
        q: 'Which sequence is clearest?',
        o: ['Result, first, cause', 'First, next, finally', 'Finally, because, first'],
        a: 1,
      },
    ],
    advanced: [
      {
        q: 'A concise oral submission should normally begin with:',
        o: ['a long background story', 'the issue and the proposition', 'an unrelated quotation'],
        a: 1,
      },
      {
        q: 'Which phrase appropriately qualifies uncertain evidence?',
        o: [
          'The evidence proves everything.',
          'On the material presently available…',
          'There is no possible doubt.',
        ],
        a: 1,
      },
      {
        q: 'Which sentence distinguishes a precedent?',
        o: [
          'The cases are different in every way.',
          'The material facts differ because…',
          'The judge was wrong.',
        ],
        a: 1,
      },
      {
        q: 'Which is the clearest rule-to-fact structure?',
        o: [
          'Rule, material fact, application, conclusion',
          'Conclusion repeated four times',
          'Facts without a legal issue',
        ],
        a: 0,
      },
      {
        q: 'A professional response to a judicial question should:',
        o: [
          'ignore the question',
          'answer directly, explain briefly, then return to the submission',
          'repeat the opening statement',
        ],
        a: 1,
      },
      {
        q: 'Which phrase makes a careful concession?',
        o: ['I accept that point; however…', 'That point is irrelevant.', 'I refuse to discuss it.'],
        a: 0,
      },
      {
        q: 'Which question is best for a controlled cross-examination?',
        o: [
          'Tell us everything about your life.',
          'You signed the document on 12 May, correct?',
          'Why are you always careless?',
        ],
        a: 1,
      },
      {
        q: 'Which is the best neutral witness question?',
        o: [
          'You were dishonest, weren’t you?',
          'What happened after you arrived?',
          'You agree with me, correct?',
        ],
        a: 1,
      },
      {
        q: 'Which phrase states the relief precisely?',
        o: [
          'Please do something.',
          'For those reasons, I invite the court to grant the application.',
          'This matter is very important.',
        ],
        a: 1,
      },
      {
        q: 'A strong rebuttal should address:',
        o: ['the opponent’s strongest relevant point', 'the opponent personally', 'an unrelated weakness'],
        a: 0,
      },
      {
        q: 'Which phrase best signals a distinction?',
        o: ['Not only…, but also…', 'With respect, I would distinguish…', 'I do not care.'],
        a: 1,
      },
      {
        q: 'Which is an ethical client assurance?',
        o: [
          'I guarantee you will win.',
          'I can explain the options and risks, but cannot guarantee an outcome.',
          'The court must agree with us.',
        ],
        a: 1,
      },
      {
        q: 'Which structure supports an impromptu response?',
        o: ['Point, reason, example, point', 'Adjective, adjective, adjective', 'Conclusion only'],
        a: 0,
      },
      {
        q: 'Which statement separates fact from opinion?',
        o: [
          'In my view, the date is verified.',
          'The record shows the date; my inference is…',
          'Everyone knows it happened.',
        ],
        a: 1,
      },
      {
        q: 'When explaining an authority, you should:',
        o: [
          'state its principle and explain its relevance',
          'read the case name only',
          'claim it decides every issue',
        ],
        a: 0,
      },
      {
        q: 'Which ending is most effective?',
        o: [
          'Repeat every fact again.',
          'State the precise conclusion or relief sought.',
          'Introduce a new unrelated issue.',
        ],
        a: 1,
      },
    ],
  };
  const placementConfig = {
    beginner: {
      label: 'Beginner',
      marks: 50,
      pass: 42,
      minWritten: 30,
      minSpeaking: 10,
      minutes: 25,
      startDay: 1,
    },
    intermediate: {
      label: 'Intermediate',
      marks: 60,
      pass: 56,
      minWritten: 42,
      minSpeaking: 14,
      minutes: 30,
      startDay: 61,
    },
    advanced: {
      label: 'Advanced',
      marks: 80,
      pass: 75,
      minWritten: 60,
      minSpeaking: 15,
      minutes: 40,
      startDay: 121,
    },
  };
  const submitPlacement = async () => {
    const bank = placementBanks[placementLevel];
    if (Object.keys(placementAnswers).length !== bank.length || !placementSpeaking.trim()) {
      setNotice('সব প্রশ্নের উত্তর এবং Speaking response পূরণ করুন।');
      return;
    }
    const mcq = bank.reduce((sum, q, i) => sum + (Number(placementAnswers[i]) === q.a ? 1 : 0), 0);
    const written = Math.round((mcq / bank.length) * placementConfig[placementLevel].marks);
    const words = placementSpeaking.trim().split(/\s+/).filter(Boolean).length;
    const cfg = placementConfig[placementLevel];
    const minimumWords = placementLevel === 'beginner' ? 30 : placementLevel === 'intermediate' ? 60 : 100;
    if (words < minimumWords) {
      setNotice(`Speaking sample-এ অন্তত ${minimumWords}টি English word প্রয়োজন।`);
      return;
    }
    const speakingRubric = Object.values(placementSpeakingScores).reduce((sum, v) => sum + Number(v || 0), 0);
    const total = written + speakingRubric;
    const threshold = cfg.pass;
    const passed = total >= threshold && written >= cfg.minWritten && speakingRubric >= cfg.minSpeaking;
    const startDay = passed ? placementConfig[placementLevel].startDay : 1;
    const form = {
      written,
      speakingRubric,
      total,
      passed,
      startDay,
      threshold,
      words,
      placementLevel,
      placementAnswers,
      placementSpeaking,
      placementSpeakingScores,
    };
    try {
      await rpc('preference', { scope: 'placement', form });
      setPlacementResult(form);
    } catch (e) {
      setNotice(e.message);
    }
  };
  return (
    <>
      {tab === 'placement' && (
        <section className="lexspeak-placement-page">
          <div className="lexspeak-lesson-hero">
            <span className="text-amber-300 text-xs font-bold tracking-widest">
              LEXSpeak · ENTRY ASSESSMENT
            </span>
            <h1 className="text-3xl font-bold mt-2">আপনার উপযুক্ত Level নির্ধারণ করুন</h1>
            <p className="text-slate-200 mt-2">
              এই পরীক্ষা দক্ষতার ধারণা দেয়। কোর্সে সব ধাপ সবার জন্য বাধ্যতামূলক। আগে নিজের বর্তমান দক্ষতার সঙ্গে মিলিয়ে
              একটি Placement Test দিন।
            </p>
          </div>
          <div className="lexspeak-placement-card">
            <label className="font-bold">কোন স্তরের পরীক্ষা দেবেন?</label>
            <div className="grid sm:grid-cols-3 gap-2 mt-3">
              {Object.entries(placementConfig).map(([key, v]) => (
                <button
                  key={key}
                  onClick={() => {
                    setPlacementLevel(key);
                    setPlacementAnswers({});
                    setPlacementSpeakingScores({ clarity: 0, fluency: 0, accuracy: 0, interaction: 0 });
                    setPlacementResult(null);
                  }}
                  className={cx('lexspeak-placement-level', placementLevel === key ? 'is-selected' : '')}
                >
                  <b>{v.label}</b>
                  <span>{v.marks} written marks</span>
                  <small>{v.minutes} minutes</small>
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
              Pass mark:{' '}
              <b>
                {placementConfig[placementLevel].pass}/{placementConfig[placementLevel].marks + 20}
              </b>{' '}
              (written test + 4-part self-rated speaking rubric)
            </div>
            {placementBanks[placementLevel].map((q, i) => (
              <div key={i} className="py-3 border-b">
                <p className="font-semibold">
                  {i + 1}. {q.q}
                </p>
                <div className="grid sm:grid-cols-3 gap-2 mt-2">
                  {q.o.map((o, j) => (
                    <button
                      key={j}
                      onClick={() => {
                        setPlacementAnswers((a) => ({ ...a, [i]: j }));
                        setPlacementResult(null);
                      }}
                      className={cx(
                        'lexspeak-answer text-left p-3 rounded-lg border',
                        placementAnswers[i] === j ? 'is-selected' : '',
                      )}
                    >
                      {String.fromCharCode(65 + j)}. {o}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-4">
              <label className="font-bold">Speaking sample · 60–90 seconds</label>
              <p className="text-sm text-slate-500 mt-1">
                নিজের অভিজ্ঞতা, মতামত বা পেশাগত বিষয় নিয়ে বলুন। রেকর্ড শুনে অথবা সরাসরি ইংরেজিতে উত্তর লিখুন।
                রেকর্ড শুধু এই ধাপে থাকে। ‘কথা থেকে লেখা’ অনলাইনে চলতে পারে।
              </p>
              <VoiceAnswer
                value={{ text: placementSpeaking }}
                onChange={({ text }) => {
                  setPlacementSpeaking(text);
                  setPlacementResult(null);
                }}
              />
              <div className="grid sm:grid-cols-2 gap-3 mt-3">
                {[
                  ['clarity', 'Clarity · বক্তব্য কতটা পরিষ্কার'],
                  ['fluency', 'Fluency · কতটা সাবলীল'],
                  ['accuracy', 'Accuracy · বাক্য কতটা সঠিক'],
                  ['interaction', 'Interaction · প্রশ্নের উত্তর ও প্রসঙ্গ'],
                ].map(([key, label]) => (
                  <label key={key} className="text-sm font-semibold">
                    {label}
                    <select
                      value={placementSpeakingScores[key]}
                      onChange={(e) =>
                        setPlacementSpeakingScores((v) => ({ ...v, [key]: Number(e.target.value) }))
                      }
                      className="block w-full border rounded-lg p-2 mt-1"
                    >
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}/5
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                এই ২০ নম্বর শিক্ষার্থীর নিজের rubric rating। Advanced placement চূড়ান্ত করতে পরে live oral
                assessment/পরীক্ষকের যাচাই প্রয়োজন।
              </p>
            </div>
            <button onClick={submitPlacement} className="lexspeak-primary-button mt-4">
              পরীক্ষা জমা দিন ও ফলাফল দেখুন
            </button>
            {placementResult && (
              <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                <b>{placementResult.passed ? 'পরীক্ষায় উত্তীর্ণ' : 'এই স্তরের pass mark হয়নি'}</b>
                <p className="text-sm mt-1">
                  Written: {placementResult.written} · Speaking indicator: {placementResult.speakingRubric}/20
                  · Total: {placementResult.total} · Required: {placementResult.threshold}
                </p>
                <p className="text-sm mt-2">
                  {placementResult.passed
                    ? `Recommended level: Day ${placementResult.startDay}. Speaking অংশটি আপনার self-assessment; এটি স্বাধীন পরীক্ষকের মূল্যায়ন বা CEFR certification নয়।`
                    : 'Beginner pathway দিয়ে শুরু করে পরে আবার পরীক্ষা দিন।'}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}
