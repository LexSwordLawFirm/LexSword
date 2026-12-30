import LearningGuide from "./Lexspeak/LearningGuide";
import { VocabularyMasterPanel } from './Lexspeak/ExpandedContentPanels';
import React, { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { englishSupabase as supabase } from './englishSupabaseClient';
import './Lexspeak/lexspeak-fonts.css';
import './Lexspeak/lexspeak-ui.css';
import './Lexspeak/natural-acquisition.css';
import { LESSONS, TRACKS } from './Lexspeak/lexspeakCurriculum';
import { practicePatterns } from './Lexspeak/patternPractice';
import audioIndex from './Lexspeak/audioIndex.json';
import patternAudioIndex from './Lexspeak/patternAudioIndex.json';
import { getPackedAudioUrl } from './Lexspeak/audioPack';
import { startAudio, stopAudio } from './Lexspeak/audioSession';
import { playBrowserVoice } from './Lexspeak/browserVoice';
import { playAIVoice, watchAIVoice, prepareAIVoice } from './Lexspeak/voiceAI';
import VoiceAnswer from './Lexspeak/VoiceAnswer';
import { useFluency } from './Lexspeak/useFluency';
import Admin from './Lexspeak/SpeakingAdmin';
import './Lexspeak/applied.css';
import MasteryReport from './Lexspeak/MasteryReport';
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
function useAudio() {
  const [speed, rate] = useState(0.85), [audioNotice, status] = useState('');
  const job = useRef();
  const [aiVoice,setAIVoice]=useState({phase:'idle',progress:null});
  useEffect(()=>watchAIVoice(setAIVoice),[]);
  useEffect(()=>()=>job.current?.cancel(),[]);
  function speak(text, done, failed, rateOverride, onStarted, previewFallback = false) {
    if (Array.isArray(text)) {
      const parts = text.map((part) => String(part || '').trim()).filter(Boolean);
      if (!parts.length) { failed?.(); return; }
      let index = 0;
      const playNext = () => index >= parts.length ? done?.() : speak(parts[index++], playNext, failed, rateOverride, index === 1 ? onStarted : undefined, previewFallback);
      playNext(); return;
    }
    const clip = (Object.hasOwn(audioIndex, text) && audioIndex[text]) ||
      (Object.hasOwn(patternAudioIndex, text) && patternAudioIndex[text]);
    const task = {}, live = () => job.current === task;
    let started=false;const reportStart=()=>{if(!started){started=true;if(typeof onStarted==='function')onStarted();}};
    const clearPlayer = () => {
      const player = task.player; if (!player) return;
      task.player = null; player.onended = player.onerror = player.onplaying = null;
      try { player.pause(); player.removeAttribute('src'); player.load(); } catch {}
    };
    task.cancel = () => {
      if (!live()) return;
      job.current = null;
      task.release();
      clearTimeout(task.timeout);
      clearPlayer();
      task.stopAI?.();
      task.stopVoice?.();
    };
    task.release = startAudio(task.cancel); job.current = task; status('');
    const finish = () => { if (!live()) return; task.cancel(); done?.(); };
    const fail = () => { if (!live()) return; task.cancel(); status('অডিও চালানো যায়নি। আবার চেষ্টা করুন।'); failed?.(); };
    const fallback = () => {
      if (!live() || task.usingVoice) return;
      task.usingVoice = true;
      clearTimeout(task.timeout);
      clearPlayer();
      task.stopVoice = playBrowserVoice(text, rateOverride || speed, finish, fail, reportStart);
    };
    const custom = () => {
      if (!live()) return;
      if (!clip) return fallback();
      task.timeout = setTimeout(fallback, 15000);
      getPackedAudioUrl(clip).then(url => {
        if (!live() || task.usingVoice) return;
        clearTimeout(task.timeout);
        const player = task.player = new Audio();
        player.onended = () => { if (!task.usingVoice) finish(); }; player.onerror = fallback; player.src = url;
        player.defaultPlaybackRate = player.playbackRate = rateOverride || speed; player.preservesPitch = true;
        task.timeout = setTimeout(fallback, 15000);
        player.onplaying = () => { clearTimeout(task.timeout); task.timeout=setTimeout(fallback,Math.max(60000,String(text).split(/\s+/).length*1800)); reportStart(); };
        player.play()?.catch(fallback);
      }).catch(fallback);
    };
    if (previewFallback) return fallback();
    task.stopAI=playAIVoice(text,rateOverride||speed,finish,custom,reportStart);

  }
  const settings = (
    <details className="ls3-settings">
      <summary><span className="ls-sound-icon"><Volume2 size={19} /></span><strong>কণ্ঠ ও গতি</strong><span className="ls-audio-current">অটো ভয়েস · {speed + '×'}</span><ChevronDown size={17} className="ls-sound-arrow" /></summary>
      <div className="ls-audio-options">
        <div className="ls-voice-choice" style={{gridColumn:'1/-1', minWidth:0, overflowWrap:'anywhere'}}><b>AI ভয়েস → কাস্টম ভয়েস → ডিভাইস ভয়েস</b><span role="status">{aiVoice.phase==='ready'?'AI ভয়েস প্রস্তুত':aiVoice.phase==='loaded'?'AI মডেল প্রস্তুত · অডিও পরীক্ষা বাকি':aiVoice.phase==='loading'?'AI ভয়েস প্রস্তুত হচ্ছে'+(aiVoice.progress==null?'':' · '+aiVoice.progress+'%'):aiVoice.phase==='error'?'AI ভয়েস পাওয়া যায়নি · বিকল্প ভয়েস চালু':'প্রথম অডিওতে AI ভয়েস প্রস্তুত হবে'}</span><button className="ls-preview" type="button" disabled={aiVoice.phase==='loading'||aiVoice.phase==='ready'} onClick={()=>prepareAIVoice(true).catch(()=>{})}>AI ভয়েস প্রস্তুত / আবার চেষ্টা</button></div>
        <label>অডিওর গতি<select aria-label="গতি" className="ls-select" value={speed} onChange={e => { const next=Number(e.target.value); if(job.current?.player)job.current.player.playbackRate=next; rate(next); }}>
          {[0.65,0.8,0.85,0.9,1,1.1].map(x=><option key={x} value={x}>{x}×</option>)}
        </select></label>
        <button className="ls-preview" type="button" onClick={() => speak('Welcome to LexSpeak. Let us begin.')}><Play size={15} fill="currentColor"/> শুনে দেখুন</button>
        <button className="ls-preview" type="button" style={{gridColumn:'1/-1',whiteSpace:'normal',minHeight:44,height:'auto',padding:'8px 12px'}} onClick={() => speak('Welcome to LexSpeak. Practice a little every day.', undefined, undefined, undefined, undefined, true)}><Volume2 size={16}/> ডিভাইস কণ্ঠ শুনুন</button>
        <small className="col-span-full" style={{lineHeight:1.65,overflowWrap:'anywhere'}}>
          AI মডেল প্রস্তুত না হলে বা অডিও ব্যর্থ হলে সংরক্ষিত কাস্টম অডিও, সেটিও ব্যর্থ হলে ডিভাইসের ইংরেজি কণ্ঠ স্বয়ংক্রিয়ভাবে চলবে। প্রথমবার AI ভয়েসের মডেল ডাউনলোড হতে সময় লাগতে পারে; ততক্ষণ বিকল্প ভয়েস ব্যবহার করা যাবে।
        </small>
        <div className="col-span-full" style={{minWidth:0,overflowWrap:'anywhere',borderTop:'1px solid currentColor',paddingTop:10,fontSize:'0.88rem',lineHeight:1.65}}>
          <b>ডিভাইসের ভয়েস পরিবর্তন করবেন যেভাবে</b>
          <ul style={{paddingInlineStart:'1.2em',margin:'8px 0',display:'grid',gap:7}}>
            <li><b>Android:</b> Settings → Accessibility → Text-to-speech output → Preferred engine / Language → English। ইঞ্জিনের Settings থেকে উপলব্ধ ভয়েস শুনে বেছে নিন।</li>
            <li><b>Windows:</b> Settings → Time &amp; language → Speech → Voices → English voice। প্রয়োজনে English voice data যোগ করুন।</li>
            <li><b>iPhone / iPad:</b> Settings → Accessibility → Read &amp; Speak (পুরোনো সংস্করণে Spoken Content) → Voices → English।</li>
            <li><b>Mac:</b> System Settings → Accessibility → Read &amp; Speak (বা Spoken Content) → System voice → English।</li>
          </ul>
          ভয়েস বদলে ব্রাউজার বন্ধ করে আবার খুলুন এবং বিকল্প কণ্ঠ শুনে দেখুন। ডিভাইসের সব ভয়েস সব ব্রাউজারে পাওয়া যায় না।

        </div>
      </div>
    </details>
  );
  return { settings, speak, audioNotice, speed };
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
// Special access is per learner and per day, never a completion marker.
const hasDayGrant = (info, day) => (info.adminUnlockedDays || []).includes(day);
const manuallyLocked = (info, day) => (info.profile.locks || []).includes(day);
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
  const { speak, settings, audioNotice, speed } = useAudio();
  const revision = useRef(0),
    pending = useRef(),
    timer = useRef(),
    queue = useRef(Promise.resolve()),
    loading = useRef(0),
    dirty = useRef(false);
  async function rpc(p_op, data = {}) {
    const p = { ...data, uid: user.id };
    // Review submissions can also be step zero, but stay on their original grader.
    const listening = p_op === 'submit' && p.step === 0 && /^[1-9][0-9]{0,2}$/.test(String(p.scope));
    const shadowing = p_op === 'submit' && p.step === 2 && /^[1-9][0-9]{0,2}$/.test(String(p.scope));
    const roleplay = p_op === 'submit' && p.step === 7 && /^[1-9][0-9]{0,2}$/.test(String(p.scope));
    const { error, data: answer } = listening
      ? await supabase.rpc('lexspeak_learn10', { p })
      : shadowing
        ? await supabase.rpc('lexspeak_shadow_finish_v1', { p })
        : roleplay
          ? await supabase.rpc('lexspeak_roleplay_submit_v1', { p })
          : await supabase.rpc('lexspeak_v3', { p_op, p });
    if (error) {
      const reason = error.message;
      if (roleplay && /lexspeak_roleplay_submit_v1|schema cache/i.test(reason)) throw new Error('রোল-প্লে সম্পন্ন করার জন্য আগের SQL ০১–০২ এবং নতুন SQL ০৪ চালিয়ে আবার সেভ করুন।');
      if (/Chunk vocabulary pending|Chunk introduction pending/i.test(reason))
        throw new Error('এই ধাপের সম্পূর্ণ চাংক পরীক্ষা আগে শেষ করুন।');
      if (/Flashcards pending/i.test(reason))
        throw new Error('দিনের সব চাংক ও আজকের সব প্যাটার্নের ফ্ল্যাশকার্ড সম্পন্ন করুন।');
      if (/Chunk sentence practice pending/i.test(reason))
        throw new Error('দিনের সব চাংকের নিজস্ব বাক্য ও রেকর্ডিং অনুশীলন সম্পন্ন করুন।');
      if (shadowing && /lexspeak_shadow_finish_v1|schema cache/i.test(reason))
        throw new Error('শ্যাডোয়িং আপডেটের SQL ০১–০৭ চালিয়ে আবার চেষ্টা করুন।');
      if (/Pattern shadowing pending/i.test(reason))
        throw new Error('প্রতিটি প্যাটার্নের বাকি বাক্যের শোনা, বলা ও রেকর্ড যাচাই সম্পন্ন করুন।');
      if (/Shadowing core pending/i.test(reason))
        throw new Error('মূল শ্যাডোয়িং চর্চার সার্ভার রেকর্ড এখনও সম্পন্ন নয়। মূল চর্চার অগ্রগতি আবার লোড করুন।');
      if (/Context vocabulary pending/i.test(reason))
        throw new Error('এই ধাপের Vocabulary পরীক্ষায় সবগুলো উত্তর সঠিক করে আবার সেভ করুন।');
      if (/Mastery tasks pending|Reload recorded work/.test(reason))
        throw new Error('বাধ্যতামূলক চর্চা শেষ করুন। অন্য ট্যাবে শেষ করলে পেজ রিফ্রেশ করুন।');
      if (listening && /lexspeak_learn10|schema cache/i.test(reason))
        throw new Error('প্রথম ধাপের জন্য এই আপডেটের SQL চালিয়ে আবার সেভ করুন।');
      if (listening && /Listen again: [0-9]+/.test(reason))
        throw new Error(reason.match(/[0-9]+/)[0]+' নম্বর বাক্যটি আবার শেষ পর্যন্ত শুনুন।');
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
  async function mastery(scope, step, action = null) {
    if (action?.dailyMaterial === true) {
      const {data,error}=await supabase.rpc('lexspeak_daily_material_v1',{p_day:Number(scope)});
      if(error){
        // The only exception is the immediately preceding teaching-only
        // warm-up for an explicitly granted day; the RPC verifies this.
        if(/Open the lesson first/i.test(error.message||'')){
          const warm=await supabase.rpc('lexspeak_admin_warmup_v1',{p_day:Number(scope)});
          if(!warm.error)return warm.data;
        }
        throw error;
      }
      return data;
    }
    const { data, error } = action && Object.prototype.hasOwnProperty.call(action, 'studioReplay')
      ? await supabase.rpc('lexspeak_studio_replay_v1', { p_scope: String(scope), p_action: action.studioReplay })
      : action && Object.prototype.hasOwnProperty.call(action, 'studio')
        ? await supabase.rpc('lexspeak_studio_v1', { p_scope: String(scope), p_action: action.studio })
        : await supabase.rpc('lexspeak_mastery', { p_scope: String(scope), p_step: step, p_action: action });
    if (error) throw error;
    return data;
  }
  async function practice(day, rating) {
    const { data, error } = await supabase.rpc('lexspeak_practice_v1', { p_day: day, p_rating: rating });
    if (error) throw error;
    return data;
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
  async function show(dest = 'learn', requested, {keepOnBlocked=false}={}) {
    stopAudio();
    const generation = ++loading.current;
    try {
      if (dirty.current) await flush();
      if (generation !== loading.current) return;
      const data = await rpc('init');
      if (generation !== loading.current) return;
      const first = firstOpen(data);
      let day = requested ?? Math.min(180, first);
      let scope;
      if (dest === 'learn' || dest === 'practice') {
        // An explicitly unlocked day remains accessible even if the regular
        // path is blocked by a review or a manual lock on a different day.
        if (requested == null && !hasDayGrant(data, day) &&
            (manuallyLocked(data, day) || (data.due.length && (day >= first || first === 181)))) {
          const granted = LESSONS.filter(l => hasDayGrant(data, l.day) && !manuallyLocked(data, l.day));
          const next = granted.find(l => data.days[l.day]?.n !== 8) || granted[0];
          if (next) day = next.day;
        }
        if (manuallyLocked(data, day)) {
          dest = 'learn';
          setNotice('পাঠটি লক করা আছে।');
        } else if (hasDayGrant(data, day)) {
          scope = String(day);
        } else if (data.due.length && (day >= first || (first === 181 && requested == null))) {
          dest = 'review';
        } else if (day > first) {
          dest = 'learn';
          setNotice('পাঠটি লক করা আছে।');
        } else scope = String(day);
      }
      if (dest === 'review' && data.due.length) scope = data.due[0].scope;
      if(keepOnBlocked&&dest==='learn'&&!scope){load(data);return;}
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
          : day === 180 && LESSONS.every(l => l.day === day || info.days[l.day]?.n === 8)
            ? 'অভিনন্দন! ১৮০ দিনের পাঠ শেষ। রিভিউ ট্যাবে বাকি কাজ দেখুন।'
            : 'অভিনন্দন! দিন ' + bn(day) + ' শেষ হয়েছে।',
      );
      if(tab==='review'){await show('learn');return;}
      if(res?.passed)open(x=>({...x,n:res.n,rev:res.rev}));
      await nextDay();
      return;
    }
    open((x) => ({ ...x, n: res.n, rev: res.rev }));
    load((x) => ({ ...x, days: { ...x.days, [day]: { ...x.days[day], n: res.n } } }));
  };
  // Completed Studio replay proceeds to the next chronological day, not the
  // first unfinished day. The ordinary access/review checks still apply.
  const nextDay=()=>day===180?show('review'):show('learn',day+1,{keepOnBlocked:true});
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
                  manuallyLocked(info, id) || (!hasDayGrant(info, id) &&
                    (id > firstOpen(info) || (!passed && info.due.length > 0)));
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
                          {bn(new Set(lesson.rows.map(row => row.word)).size)}টি মূল শব্দ · {bn(practicePatterns(day).length)}টি মূল কোর্সের প্যাটার্ন · ধাপ {bn(entry.n)}/৮ · পাস ৮০%
                        </p>
                      </section>
                      <LessonStepFlow
                        key={serial}
                        {...{ entry, lesson, save, speak, refresh, coach, practice, speed, mastery }} uid={user.id}
                        edition={info.speakingPlan} today={info.today} frontier={Math.min(180,firstOpen(info))}
                        nextDay={nextDay}
                        dayGuide={<LearningGuide compact title="দিনের পাঠের নিয়ম" steps={["প্রতিটি পাঠ ও চর্চা টগলে সাজানো। একটি অংশ খুললে একই স্তরের আগের অংশ বন্ধ হয়।","বর্তমান বাধ্যতামূলক কাজ শেষ হলে পরের কাজ নিজে খুলবে। সম্পন্ন অংশ আবার খুলে অনুশীলন করতে পারবেন।","সব শর্ত পূরণ করে সেভ বা জমা দিন। পরের ধাপের বাটনে চাপুন; শেষ ধাপ থেকে পরের দিনের পাঠে যান।"]} unlock="দিনের আটটি ধাপ পাস হলে পরের দিন খুলবে। নির্ধারিত রিভিউ বাকি থাকলে আগে রিভিউ করুন।" benefit="একবারে একটি অংশে মনোযোগ দিয়ে নিয়মিত চর্চা করুন।"/>}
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
                    প্রতি ৭ম পাঠের আগে আগের ৬টি পাঠ এবং প্রতি ৩০তম পাঠের আগে আগের ২৯টি পাঠের বাধ্যতামূলক রিভিউ দিন।
                    এটি ক্যালেন্ডারের তারিখের উপর নির্ভর করে না। সব নির্ধারিত কার্ড ও রিভিউ পরীক্ষা পাস হলে পরের পাঠ খুলবে।
                  </p>
                  {info.due.length ? (
                    info.due.map((r) => (
                      <p key={r.scope} className="mt-2 text-amber-800">
                        {r.type === 'week' ? 'সাপ্তাহিক' : 'মাসিক'} · {r.beforeDay ? 'দিন '+bn(r.beforeDay)+' শুরুর আগে' : r.deadline} · দিন {r.days.join(', ')}
                      </p>
                    ))
                  ) : (
                    <p className="ls-correct-box">এখন কোনো রিভিউ বাকি নেই।</p>
                  )}
                </section>
                {entry && (
                  <LessonStepFlow
                    key={serial}
                    {...{ entry, lesson, save, speak, refresh, coach, speed, mastery }} uid={user.id}
                    edition={info.speakingPlan} today={info.today} frontier={Math.min(180,firstOpen(info))}
                    review={info.due[0]}
                  />
                )}
                <MasteryReport uid={user.id} />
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
            {tab === 'vocabulary' && <VocabularyMasterPanel speak={speak} onReview={async (word) => { try { const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10); await rpc('preference', { scope: 'v:' + word, form: { rating: 3, date } }); setNotice('রিভিউতে যোগ হয়েছে: ' + word); } catch (e) { setNotice(e.message || 'রিভিউ সেভ হয়নি।'); } }} />}
            {tab === 'admin' && info.admin && <Admin rpc={rpc} info={info} hydrate={hydrate}
              onEdit={(key, value) => load(prev => ({ ...prev, catalog: { ...prev.catalog, [key]: value } }))} />}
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
      <LearningGuide compact steps={["শব্দ বা অর্থ খুঁজুন। স্পিকার চিহ্নে ট্যাপ করে শুনুন।","মনে না থাকলে Again, মনে থাকলে Good, সহজ হলে Easy বেছে নিন।"]} benefit="নিয়মিত পুনরাবৃত্তিতে শব্দ মনে থাকে।"/>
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
            <LearningGuide steps={["নিজের উপযুক্ত স্তর নির্বাচন করুন।","লিখিত প্রশ্নগুলোর উত্তর দিন।","চারটি স্পিকিং মানদণ্ডে নিজেকে মূল্যায়ন করে ফল দেখুন।"]} unlock="এটি দক্ষতা নির্ধারণের পরীক্ষা; কোর্সের বাধ্যতামূলক ধাপগুলো আলাদাভাবে শেষ করতে হবে।" benefit="বর্তমান ইংরেজি দক্ষতা সম্পর্কে ধারণা পাবেন।"/>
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
