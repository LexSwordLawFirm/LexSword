import React, { useEffect, useMemo, useRef, useState } from 'react';
import { englishSupabase as supabase } from './englishSupabaseClient';
import { ArrowLeft, BookOpen, CheckCircle2, Lock, LogOut, Mic, Play, RotateCcw, Volume2, Award, CalendarDays, MessageCircle, Shield, Sparkles } from 'lucide-react';

const COURSE = [
  { month: 1, title: 'Foundation & confidence', units: [
    ['Start speaking today', 'Introduce yourself; greetings; classroom phrases.', 'I am an advocate. I work in Dhaka. I want to improve my English.'],
    ['Build sentences', 'Subject + verb + object; affirmative, negative and questions.', 'I read the file. / I do not read the file. / Do you read the file?'],
    ['Everyday conversation', 'Polite requests, introductions, directions and small talk.', 'Could you please help me? Would you mind repeating that?'],
    ['Core grammar in use', 'Be, have, do; present simple and present continuous.', 'I am preparing a case. I have a meeting today.'],
  ]},
  { month: 2, title: 'Fluency building blocks', units: [
    ['Past and future', 'Past simple, future forms and time expressions.', 'The court heard the matter yesterday. I will call you tomorrow.'],
    ['Question power', 'Wh- questions, follow-up questions and clarification.', 'What happened next? Could you explain the reason?'],
    ['Word families', 'Learn words through roots, prefixes, suffixes and context.', 'act, action, active, actively; decide, decision.'],
    ['Connect ideas', 'Because, although, however, therefore, first/then/finally.', 'The witness was absent; therefore, the hearing was adjourned.'],
  ]},
  { month: 3, title: 'Real-world speaking', units: [
    ['Telephone & appointments', 'Open, manage and close a phone conversation.', 'May I speak to Mr Rahman? I am calling to confirm the appointment.'],
    ['Explain a problem', 'Describe events in sequence and ask for a solution.', 'The document was submitted, but the acknowledgement has not arrived.'],
    ['Listening & shadowing', 'Listen, chunk, imitate rhythm, stress and intonation.', 'Please take a seat. We will begin in a moment.'],
    ['Speak for two minutes', 'Organise a short talk with opening, points and closing.', 'Today I would like to explain the main issue.'],
  ]},
  { month: 4, title: 'English for legal practice', units: [
    ['Client interview', 'Ask open questions, clarify facts and show empathy.', 'Could you tell me what happened from the beginning?'],
    ['Courtroom language I', 'Address the court, make submissions and seek permission.', 'May it please the Court. With your Lordship’s permission…'],
    ['Courtroom language II', 'Examination, objection, evidence and procedural vocabulary.', 'I respectfully object to the question as leading.'],
    ['Legal explanation', 'Explain procedure and risk in plain English.', 'The next step is to file a written objection within the prescribed time.'],
  ]},
  { month: 5, title: 'Professional performance', units: [
    ['Negotiation', 'State positions, make proposals and reach agreement.', 'Would you be willing to consider an alternative proposal?'],
    ['Professional presentation', 'Structure, signposting, emphasis and Q&A.', 'There are three issues I wish to address.'],
    ['Debate & reasoning', 'Agree, disagree, qualify and support a position.', 'I see your point; however, the available evidence suggests…'],
    ['Advanced accuracy', 'Conditionals, passive voice, reported speech and hedging.', 'If the order had been served, we would have filed the response.'],
  ]},
  { month: 6, title: 'Fluency & mastery', units: [
    ['Spontaneous speaking', 'Think in English using idea groups, not word-by-word translation.', 'Give a clear 90-second response to an unfamiliar question.'],
    ['Complex legal role-play', 'Client conference, negotiation and mock hearing.', 'Summarise facts, identify issues and propose next steps.'],
    ['Listening under pressure', 'Different accents, fast speech and clarification strategies.', 'I am sorry, could you repeat the last point more slowly?'],
    ['Final professional assessment', 'Integrated speaking, listening, vocabulary and practical task.', 'Deliver a five-minute case summary followed by questions.'],
  ]},
];

const questionBank = [
  { q: 'Choose the correct sentence.', options: ['She go to court every day.', 'She goes to court every day.', 'She going to court every day.'], answer: 1, why: 'With he/she/it in the present simple, add -s/-es to the verb.' },
  { q: 'Complete: “Could you ___ the document, please?”', options: ['send', 'sent', 'sending'], answer: 0, why: 'After could, use the base form of the verb.' },
  { q: 'Choose the best connector: “The witness was absent; ___, the hearing was adjourned.”', options: ['because', 'therefore', 'although'], answer: 1, why: 'Therefore introduces a result.' },
];

function makeLessons() {
  return COURSE.flatMap((m, mi) => m.units.map((u, ui) => ({
    id: `m${mi+1}-l${ui+1}`, month: mi+1, index: ui+1, title: u[0], explanation: u[1], example: u[2],
    content: [
      `Today’s goal: ${u[0].toLowerCase()}.`,
      `Understand the pattern: ${u[1]}`,
      `Say this aloud three times: ${u[2]}`,
      'Practice method: listen once, repeat slowly, repeat at natural speed, then make one new sentence of your own.',
      'Recall challenge: close the lesson and explain the pattern in your own words.'
    ].join('\n\n')
  })));
}
const LESSONS = makeLessons();

export default function EnglishSpeaking({ onBack, session, userRole, onLogout }) {
  const [authMode, setAuthMode] = useState('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [user, setUser] = useState(session?.user || null);
  const [profile, setProfile] = useState(null);
  const [progress, setProgress] = useState({});
  const [activeLesson, setActiveLesson] = useState(LESSONS[0]);
  const [answers, setAnswers] = useState({});
  const [quizDone, setQuizDone] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordUrl, setRecordUrl] = useState('');
  const [reviewMode, setReviewMode] = useState('');
  const [adminRows, setAdminRows] = useState([]);
  const [isEnglishAdmin, setIsEnglishAdmin] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const completed = Object.values(progress).filter(x => x?.completed).length;
  const unlocked = useMemo(() => LESSONS.filter((l, i) => i === 0 || LESSONS.slice(0, i).every(p => progress[p.id]?.completed)), [progress]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive && data.session?.user) { setUser(data.session.user); loadLearningData(data.session.user); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      if (nextSession?.user) { setUser(nextSession.user); loadLearningData(nextSession.user); }
      else { setUser(null); setProgress({}); setProfile(null); }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  async function loadLearningData(currentUser) {
    const { data: p } = await supabase.from('english_learning_profiles').upsert({
      user_id: currentUser.id,
      full_name: currentUser.user_metadata?.full_name || currentUser.email,
      email: currentUser.email
    }, { onConflict: 'user_id' }).select().single();
    const { data: rows } = await supabase.from('english_learning_progress').select('*').eq('user_id', currentUser.id);
    setProfile(p || null);
    const map = {};
    (rows || []).forEach(r => { map[r.lesson_id] = { completed: r.completed, score: r.quiz_score, updated_at: r.updated_at }; });
    setProgress(map);
    const { data: adminFlag } = await supabase.from('english_learning_admins').select('user_id').eq('user_id', currentUser.id).maybeSingle();
    const admin = Boolean(adminFlag);
    setIsEnglishAdmin(admin);
    if (admin) {
      const { data: adminData } = await supabase.from('english_learning_profiles').select('user_id,full_name,created_at');
      setAdminRows(adminData || []);
    }
  }

  async function handleAuth(e) {
    e.preventDefault(); setAuthBusy(true); setAuthError('');
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '');
    try {
      if (authMode === 'signup') {
        const fullName = String(fd.get('full_name') || '').trim();
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
        if (error) throw error;
        if (data.session) {
          setUser(data.user);
          await supabase.from('english_learning_profiles').upsert({ user_id: data.user.id, full_name: fullName, email });
          await loadLearningData(data.user);
        } else setAuthError('অ্যাকাউন্ট তৈরি হয়েছে। ইমেইল যাচাই করে আবার সাইন ইন করুন।');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setUser(data.user); await loadLearningData(data.user);
      }
    } catch (err) { setAuthError(err.message || 'প্রবেশ করা যায়নি।'); }
    finally { setAuthBusy(false); }
  }

  async function markComplete() {
    if (!user) return;
    const payload = { user_id: user.id, lesson_id: activeLesson.id, completed: true, quiz_score: 100, updated_at: new Date().toISOString() };
    const { error } = await supabase.from('english_learning_progress').upsert(payload, { onConflict: 'user_id,lesson_id' });
    if (error) { alert(`Progress save failed: ${error.message}`); return; }
    setProgress(prev => ({ ...prev, [activeLesson.id]: { completed: true, score: 100 } }));
  }

  async function submitQuiz() {
    const score = questionBank.reduce((n, q, i) => n + (Number(answers[i]) === q.answer ? 1 : 0), 0);
    setQuizDone(true);
    if (score === questionBank.length) await markComplete();
  }

  async function startRecording() {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('এই ব্রাউজারে voice recording সমর্থিত নয়। Chrome ব্যবহার করুন।');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream); recorderRef.current = recorder; chunksRef.current = [];
      recorder.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setRecordUrl(URL.createObjectURL(blob)); stream.getTracks().forEach(t => t.stop());
      };
      recorder.start(); setRecording(true);
    } catch (e) { alert(e.message || 'Microphone permission পাওয়া যায়নি।'); }
  }
  function stopRecording() {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    setRecording(false); clearTimeout(timerRef.current);
  }
  function speakExample() {
    if (!('speechSynthesis' in window)) return alert('Text-to-speech এই ব্রাউজারে নেই।');
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(activeLesson.example));
  }
  function beginHold() { if (!recording) startRecording(); }
  function endHold() { if (recording) stopRecording(); }

  const isAdmin = isEnglishAdmin;
  if (!user) return <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
    <header className="flex items-center justify-between px-6 py-5 bg-white border-b"><button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold"><ArrowLeft size={17}/> মূল ওয়েবসাইট</button><div className="font-black tracking-tight text-xl text-[#172a58]">LEX<span className="text-[#c5a059]">SPEAK</span></div></header>
    <main className="max-w-md mx-auto px-5 py-12"><div className="bg-white rounded-3xl shadow-xl border p-7">
      <div className="w-14 h-14 rounded-2xl bg-[#172a58] text-white grid place-items-center mb-5"><BookOpen/></div>
      <p className="text-xs tracking-[.2em] font-bold text-[#b28b48]">ENGLISH SPEAKING ACADEMY</p><h1 className="text-3xl font-black mt-2">{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h1><p className="text-slate-500 text-sm mt-2">আইনজীবী ও সাধারণ শিক্ষার্থীদের জন্য ৬ মাসের structured speaking course.</p>
      <div className="grid grid-cols-2 bg-slate-100 rounded-xl p-1 mt-6"><button onClick={()=>setAuthMode('signin')} className={`p-2 rounded-lg text-sm font-bold ${authMode==='signin'?'bg-white shadow':''}`}>Sign in</button><button onClick={()=>setAuthMode('signup')} className={`p-2 rounded-lg text-sm font-bold ${authMode==='signup'?'bg-white shadow':''}`}>Sign up</button></div>
      <form onSubmit={handleAuth} className="space-y-3 mt-5">{authMode==='signup'&&<input name="full_name" required placeholder="Your full name" className="w-full border rounded-xl p-3"/>}<input name="email" type="email" required placeholder="Email address" className="w-full border rounded-xl p-3"/><input name="password" type="password" minLength="8" required placeholder="Password (at least 8 characters)" className="w-full border rounded-xl p-3"/><button disabled={authBusy} className="w-full bg-[#172a58] text-white rounded-xl p-3 font-bold">{authBusy?'Please wait…':authMode==='signup'?'Create account':'Sign in securely'}</button></form>
      {authError&&<p className="text-sm text-rose-600 mt-4">{authError}</p>}<p className="text-xs text-slate-400 mt-5">আপনার শেখার অগ্রগতি Supabase-এ আপনার অ্যাকাউন্টের সঙ্গে সংরক্ষিত হবে।</p>
    </div></main>
  </div>;

  return <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b"><div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-[#172a58] text-white grid place-items-center"><BookOpen size={20}/></div><div><div className="font-black text-lg leading-tight">LEX<span className="text-[#c5a059]">SPEAK</span></div><div className="text-[9px] tracking-[.18em] text-slate-400 font-bold">PRACTICAL ENGLISH ACADEMY</div></div></div><div className="flex items-center gap-3"><span className="hidden sm:block text-xs text-slate-500">{user.email}</span><button onClick={async()=>{await supabase.auth.signOut();setUser(null);}} className="text-sm flex gap-2 items-center border rounded-lg px-3 py-2"><LogOut size={15}/> Sign out</button></div></div></header>
    <main className="max-w-7xl mx-auto p-4 md:p-8">
      <section className="rounded-3xl p-6 md:p-9 text-white bg-gradient-to-r from-[#172a58] to-[#315eb6] flex flex-col md:flex-row justify-between gap-5"><div><p className="text-xs tracking-[.2em] text-amber-300 font-bold">YOUR SIX-MONTH JOURNEY</p><h1 className="text-3xl md:text-4xl font-black mt-2">Speak clearly. Think confidently.</h1><p className="text-blue-100 mt-2 max-w-xl">প্রতিদিন অল্প অনুশীলন, spaced review, active recall, shadowing এবং বাস্তব role-play।</p></div><div className="bg-white/10 rounded-2xl p-5 min-w-44"><div className="text-sm text-blue-100">Course progress</div><div className="text-4xl font-black mt-1">{Math.round(completed/LESSONS.length*100)}%</div><div className="h-2 bg-white/20 rounded-full mt-3"><div className="h-2 bg-amber-300 rounded-full" style={{width:`${completed/LESSONS.length*100}%`}}/></div><div className="text-xs mt-2">{completed} / {LESSONS.length} lessons complete</div></div></section>
      <div className="grid lg:grid-cols-[280px_1fr] gap-6 mt-7">
        <aside className="space-y-4"><div className="bg-white border rounded-2xl p-5"><h2 className="font-extrabold">Learning path</h2><p className="text-xs text-slate-500 mt-1">আগের lesson complete ও quiz pass করলে পরেরটি unlock হবে।</p>{COURSE.map((m,i)=><div key={m.month} className="mt-4"><div className="text-xs font-extrabold text-[#315eb6]">MONTH {m.month} · {m.title}</div>{m.units.map((u,j)=>{const l=LESSONS[i*4+j], open=l.id===LESSONS[0].id||LESSONS.slice(0,LESSONS.indexOf(l)).every(x=>progress[x.id]?.completed);return <button key={l.id} disabled={!open} onClick={()=>{setActiveLesson(l);setAnswers({});setQuizDone(false);setReviewMode('');}} className={`w-full text-left text-sm mt-2 p-2.5 rounded-lg flex items-center gap-2 ${activeLesson.id===l.id?'bg-blue-50 text-blue-800 font-bold':open?'hover:bg-slate-50':'text-slate-300'}`}><span>{progress[l.id]?.completed?<CheckCircle2 size={15} className="text-emerald-600"/>:open?<BookOpen size={15}/>:<Lock size={14}/>}</span><span>{j+1}. {l.title}</span></button>})}</div>)}</div>
          {isAdmin&&<div className="bg-white border rounded-2xl p-5"><div className="flex gap-2 items-center font-bold"><Shield size={17}/> Admin overview</div><p className="text-xs text-slate-500 mt-2">Learning accounts visible to administrators: {adminRows.length}</p>{adminRows.slice(0,8).map(r=><p key={r.user_id} className="text-xs py-1 border-b">{r.full_name||r.user_id}</p>)}</div>}
        </aside>
        <div className="space-y-5">
          <section className="bg-white border rounded-2xl p-6 md:p-8"><div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs text-[#b28b48] font-bold tracking-widest">MONTH {activeLesson.month} · LESSON {activeLesson.index}</p><h2 className="text-2xl font-black mt-2">{activeLesson.title}</h2><p className="text-slate-500 mt-2">{activeLesson.explanation}</p></div><span className="h-10 px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-2"><Sparkles size={15}/> Learn → Practise → Recall</span></div>
            <div className="bg-slate-50 rounded-xl p-5 mt-6 whitespace-pre-line leading-7 text-sm">{activeLesson.content}<div className="mt-4 p-4 bg-white rounded-lg border-l-4 border-[#c5a059]"><strong>Model sentence</strong><p className="text-lg mt-1">{activeLesson.example}</p></div></div>
            <div className="flex flex-wrap gap-3 mt-5"><button onClick={speakExample} className="inline-flex gap-2 items-center rounded-xl border px-4 py-3 text-sm font-bold"><Volume2 size={17}/> Listen to model</button><button onClick={()=>setReviewMode(reviewMode==='roleplay'?'':'roleplay')} className="inline-flex gap-2 items-center rounded-xl border px-4 py-3 text-sm font-bold"><MessageCircle size={17}/> Role-play</button><button onClick={()=>setReviewMode(reviewMode==='shadow'?'':'shadow')} className="inline-flex gap-2 items-center rounded-xl bg-[#172a58] text-white px-4 py-3 text-sm font-bold"><Mic size={17}/> Shadowing practice</button></div>
            {reviewMode==='roleplay'&&<div className="mt-5 rounded-xl border bg-amber-50 p-5"><h3 className="font-bold">Role-play: Client conference</h3><p className="text-sm mt-2">You are the lawyer. A client says: “I received a notice but I do not understand what I should do.” Respond politely, ask two clarifying questions, then explain the next step in simple English.</p><textarea className="w-full mt-3 border rounded-lg p-3 min-h-24" placeholder="Write your response here…"/><p className="text-xs text-slate-500 mt-2">Practice aloud after preparing your response. This starter version does not use an AI examiner.</p></div>}
            {reviewMode==='shadow'&&<div className="mt-5 rounded-xl border p-5"><h3 className="font-bold">Hold to record · Shadowing</h3><p className="text-sm text-slate-500 mt-1">প্রথমে model শুনুন। তারপর button ধরে একই বাক্য বলুন। ছেড়ে দিলে recording বন্ধ হবে।</p><button onPointerDown={beginHold} onPointerUp={endHold} onPointerLeave={endHold} onPointerCancel={endHold} onContextMenu={e=>e.preventDefault()} className={`select-none touch-none mt-4 w-full md:w-auto rounded-xl px-8 py-5 font-bold text-white ${recording?'bg-rose-600':'bg-[#315eb6]'}`}><Mic className="inline mr-2"/>{recording?'Recording… release to stop':'Hold to speak'}</button>{recordUrl&&<audio controls src={recordUrl} className="block mt-4 w-full"/>}</div>}
          </section>
          <section className="bg-white border rounded-2xl p-6"><div className="flex justify-between gap-3"><div><h3 className="text-xl font-black">Quick mastery check</h3><p className="text-sm text-slate-500 mt-1">সব প্রশ্ন সঠিক হলে lesson complete হবে এবং পরের lesson খুলবে।</p></div><Award className="text-[#c5a059]"/></div>{questionBank.map((q,i)=><div key={i} className="mt-5"><p className="font-bold text-sm">{i+1}. {q.q}</p><div className="grid sm:grid-cols-3 gap-2 mt-2">{q.options.map((o,j)=><button key={o} onClick={()=>{setAnswers(a=>({...a,[i]:j}));setQuizDone(false);}} className={`text-left border rounded-lg p-3 text-sm ${answers[i]===j?'border-blue-500 bg-blue-50':''}`}>{o}</button>)}</div>{quizDone&&<p className="text-xs text-slate-500 mt-2">{q.why}</p>}</div>)}<button onClick={submitQuiz} disabled={Object.keys(answers).length!==questionBank.length} className="mt-5 bg-[#172a58] text-white px-5 py-3 rounded-xl text-sm font-bold disabled:opacity-40">Check answers</button>{quizDone&&<p className="inline-block ml-3 text-sm font-bold">{questionBank.every((q,i)=>answers[i]===q.answer)?'Passed — lesson unlocked!':'Not passed yet. Review the explanations and try again.'}</p>}</section>
          <section className="grid md:grid-cols-2 gap-4"><div className="bg-white border rounded-2xl p-5"><div className="flex gap-2 items-center font-bold"><CalendarDays size={18}/> Weekly review</div><p className="text-sm text-slate-500 mt-2">প্রতি সপ্তাহের নির্দিষ্ট দিন—রবিবার—সপ্তাহের সব lesson, vocabulary ও speaking task পুনরালোচনা করুন। Review quiz pass না করলে নতুন সপ্তাহের অগ্রগতি শুরু করবেন না।</p></div><div className="bg-white border rounded-2xl p-5"><div className="flex gap-2 items-center font-bold"><RotateCcw size={18}/> Monthly review</div><p className="text-sm text-slate-500 mt-2">প্রতি মাসের শেষ রবিবার পুরো মাসের পড়া, speaking sample ও cumulative test দিয়ে যাচাই করুন।</p></div></section>
        </div>
      </div>
    </main>
  </div>;
}
