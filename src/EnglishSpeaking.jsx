import React, { useEffect, useMemo, useRef, useState } from 'react';
import { englishSupabase as supabase } from './englishSupabaseClient';
import './Lexspeak/lexspeak-fonts.css';
import './Lexspeak/lexspeak-ui.css';
import { LESSONS, MONTHS, PASS_MARK } from './Lexspeak/lexspeakCurriculum';
import { buildDailySpeakingTasks, scoreTranscript, buildRoleplayScenarios } from './Lexspeak/lexspeakOfflineEngine';
import {
  ArrowLeft, BookOpen, Lock, LogOut, Mic, MicOff, Volume2, CalendarDays,
  MessageCircle, Shield, Users, BookMarked, ChevronRight, Check, X, Play, RotateCcw
} from 'lucide-react';

const QUIZ = [
  { q:'Choose the clearest sentence.', options:['I explain now this.','I would like to explain this point.','I am explain this point.'], answer:1, why:'Use a natural complete sentence.' },
  { q:'Which phrase politely asks someone to repeat?', options:['Say again.','Could you please repeat that?','You repeat it.'], answer:1, why:'This is a polite and natural request.' },
  { q:'The document was missing; ___, we requested another copy.', options:['therefore','although','unless'], answer:0, why:'Therefore introduces a result.' },
  { q:'Which response is professionally polite?', options:['You are wrong.','I see your point; however, I have a different view.','No, stop.'], answer:1, why:'Acknowledge the other view before disagreeing.' },
  { q:'A clear spoken answer should normally contain:', options:['Unrelated details','A point and supporting explanation','Only difficult words'], answer:1, why:'A supported point is easier to follow.' }
];

const cx = (...v) => v.filter(Boolean).join(' ');
const todayISO = () => new Date().toISOString().slice(0,10);
const periodKey = (type) => {
  const d = new Date();
  if (type === 'weekly') {
    const lastSunday = new Date(d);
    lastSunday.setDate(d.getDate() - d.getDay());
    const x = new Date(Date.UTC(lastSunday.getFullYear(), lastSunday.getMonth(), lastSunday.getDate()));
    const day = x.getUTCDay() || 7;
    x.setUTCDate(x.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((x - yearStart) / 86400000) + 1) / 7);
    return `${x.getUTCFullYear()}-W${String(week).padStart(2,'0')}`;
  }
  const lastDay = new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  const target = d.getDate()===lastDay ? d : new Date(d.getFullYear(),d.getMonth()-1,1);
  return `${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}`;
};
const isSunday = () => new Date().getDay() === 0;
const isMonthEnd = () => { const d=new Date(); return d.getDate()===new Date(d.getFullYear(),d.getMonth()+1,0).getDate(); };

export default function EnglishSpeaking({ onBack }) {
  // LexSpeak has its own Supabase auth storage. It must never inherit or overwrite
  // the LexSword client/admin portal session.
  const [session,setSession] = useState(null);
  const [authMode,setAuthMode] = useState('signin');
  const [authBusy,setAuthBusy] = useState(false);
  const [authError,setAuthError] = useState('');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [displayName,setDisplayName] = useState('');
  const [profile,setProfile] = useState(null);
  const [isAdmin,setIsAdmin] = useState(false);
  const [tab,setTab] = useState('learn');
  const [progress,setProgress] = useState({});
  const [lessonOverrides,setLessonOverrides] = useState({});
  const [attendance,setAttendance] = useState([]);
  const [attempts,setAttempts] = useState([]);
  const [activeDay,setActiveDay] = useState(1);
  const [answers,setAnswers] = useState({});
  const [quizResult,setQuizResult] = useState(null);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [search,setSearch] = useState('');
  const [adminProfiles,setAdminProfiles] = useState([]);
  const [adminProgress,setAdminProgress] = useState([]);
  const [adminAttendance,setAdminAttendance] = useState([]);
  const [adminSpeaking,setAdminSpeaking] = useState([]);
  const [adminAttempts,setAdminAttempts] = useState([]);
  const [adminRoleplays,setAdminRoleplays] = useState([]);
  const [vocab,setVocab] = useState([]);
  const [vocabProgress,setVocabProgress] = useState({});
  const [vocabForm,setVocabForm] = useState({headword:'',part_of_speech:'',simple_meaning:'',word_family:'',context_sentence:'',context_area:'legal',level:'beginner'});
  const [editDay,setEditDay] = useState(1);
  const [editLesson,setEditLesson] = useState({title:LESSONS[0].title,objective:LESSONS[0].objective,rule_text:LESSONS[0].rule});
  const [recording,setRecording] = useState(false);
  const [transcript,setTranscript] = useState('');
  const [speechStatus,setSpeechStatus] = useState('');
  const [fluency,setFluency] = useState(null);
  const [selectedTask,setSelectedTask] = useState(1);
  const [roleplayIndex,setRoleplayIndex] = useState(0);
  const [roleplayInput,setRoleplayInput] = useState('');
  const [roleplayReply,setRoleplayReply] = useState('');
  const [vocabQuery,setVocabQuery] = useState('');
  const recognitionRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);

  const baseLesson = LESSONS[activeDay-1];
  const lesson = {...baseLesson, ...(lessonOverrides[activeDay]||{})};
  const dailyQuiz = lesson.quiz || baseLesson.quiz || [];
  const doneCount = Object.values(progress).filter(p=>p?.passed).length;
  const tasks = useMemo(()=>buildDailySpeakingTasks(lesson?.title,activeDay),[lesson,activeDay]);
  const scenarios = useMemo(()=>buildRoleplayScenarios(),[]);
  const completedTasks = progress[activeDay]?.speaking_tasks_done || 0;
  const nextDay = Math.min(180, Math.max(1, doneCount+1));
  const weeklySunday = new Date(); weeklySunday.setDate(weeklySunday.getDate()-weeklySunday.getDay()); const weeklyStart = new Date(weeklySunday); weeklyStart.setDate(weeklySunday.getDate()-6); const hasWeeklyActivity = attendance.some(a=>{const d=new Date(a.study_date+'T00:00:00');return d>=weeklyStart&&d<=weeklySunday;}); const dueWeekly = hasWeeklyActivity && !attempts.some(a=>a.assessment_type==='weekly' && a.period_key===periodKey('weekly') && a.passed);
  const nowForMonth = new Date(); const prevMonthDate = new Date(nowForMonth.getFullYear(),nowForMonth.getMonth()-1,1); const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth()+1).padStart(2,'0')}`; const currentMonthKey = `${nowForMonth.getFullYear()}-${String(nowForMonth.getMonth()+1).padStart(2,'0')}`;
  const prevMonthActivity = attendance.some(a=>String(a.study_date||'').startsWith(prevMonthKey));
  const prevMonthPassed = attempts.some(a=>a.assessment_type==='monthly'&&a.period_key===prevMonthKey&&a.passed);
  const currentMonthActivity = attendance.some(a=>String(a.study_date||'').startsWith(currentMonthKey));
  const currentMonthPassed = attempts.some(a=>a.assessment_type==='monthly'&&a.period_key===currentMonthKey&&a.passed);
  const monthTarget = prevMonthActivity&&!prevMonthPassed ? prevMonthKey : currentMonthKey;
  const dueMonthly = (prevMonthActivity&&!prevMonthPassed) || (isMonthEnd()&&currentMonthActivity&&!currentMonthPassed);

  useEffect(()=>{
    let alive=true;
    supabase.auth.getSession().then(({data})=>{ if(alive) setSession(data.session || null); });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>{
      if(alive) setSession(nextSession || null);
    });
    return ()=>{ alive=false; subscription.unsubscribe(); };
  },[]);
  useEffect(()=>{
    if(!session?.user) return;
    let live=true;
    (async()=>{
      setBusy(true);
      const u=session.user;
      const {data: prof} = await supabase.from('english_learning_profiles').upsert({
        user_id:u.id,email:u.email,display_name:u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0]
      },{onConflict:'user_id'}).select().single();
      const {data:admin} = await supabase.from('english_learning_admins').select('user_id').eq('user_id',u.id).maybeSingle();
      if(!live) return;
      setProfile(prof || {user_id:u.id,email:u.email});
      setIsAdmin(!!admin);
      await loadLearnerData(u.id);
      setBusy(false);
    })();
    return ()=>{live=false;};
  },[session?.user?.id]);

  const loadLearnerData = async (uid=session?.user?.id) => {
    if(!uid) return;
    const [p,a,r,v,vp,l] = await Promise.all([
      supabase.from('english_learning_day_progress').select('*').eq('user_id',uid),
      supabase.from('english_learning_attendance').select('*').eq('user_id',uid).order('study_date',{ascending:false}).limit(90),
      supabase.from('english_learning_assessment_attempts').select('*').eq('user_id',uid).order('attempted_at',{ascending:false}),
      supabase.from('english_learning_vocabulary').select('*').order('headword').limit(500),
      supabase.from('english_learning_vocabulary_progress').select('*').eq('user_id',uid),
      supabase.from('english_learning_lessons').select('*').eq('is_published',true)
    ]);
    const map={}; (p.data||[]).forEach(x=>map[x.day_number]=x);
    const vmap={}; (vp.data||[]).forEach(x=>vmap[x.vocabulary_id]=x);
    const lmap={}; (l.data||[]).forEach(x=>{
      const marked=String(x.rule_text||'').startsWith('[LEXSPEAK_ADMIN_EDIT]');
      // Day 1-2 are curated in the code; ignore the old generic DB seed rows.
      if(x.day_number<=2 && !marked) return;
      lmap[x.day_number]={title:x.title,objective:x.objective,rule:String(x.rule_text||'').replace(/^\[LEXSPEAK_ADMIN_EDIT\]\s*/,'') ,examples:x.examples};
    });
    setProgress(map); setAttendance(a.data||[]); setAttempts(r.data||[]); setVocab(v.data||[]); setVocabProgress(vmap); setLessonOverrides(lmap);
    const firstUnpassed=LESSONS.find(item=>!map[item.day]?.passed);
    if(firstUnpassed) setActiveDay(firstUnpassed.day);
  };

  const loadAdminData = async () => {
    if(!isAdmin) return;
    const [p,g,a,v,s,r,rr] = await Promise.all([
      supabase.from('english_learning_profiles').select('*').order('created_at',{ascending:false}),
      supabase.from('english_learning_day_progress').select('*').order('updated_at',{ascending:false}),
      supabase.from('english_learning_attendance').select('*').order('study_date',{ascending:false}).limit(1000),
      supabase.from('english_learning_vocabulary').select('*').order('headword').limit(1000),
      supabase.from('english_learning_speaking_submissions').select('*').order('created_at',{ascending:false}).limit(1000),
      supabase.from('english_learning_assessment_attempts').select('*').order('attempted_at',{ascending:false}).limit(1000),
      supabase.from('english_learning_roleplay_submissions').select('*').order('created_at',{ascending:false}).limit(1000)
    ]);
    setAdminProfiles(p.data||[]); setAdminProgress(g.data||[]); setAdminAttendance(a.data||[]); setVocab(v.data||[]);
    setAdminSpeaking(s.data||[]); setAdminAttempts(r.data||[]); setAdminRoleplays(rr.data||[]);
  };
  useEffect(()=>{ if(tab==='admin' && isAdmin) loadAdminData(); },[tab,isAdmin]);

  const signInOrUp = async (e) => {
    e.preventDefault(); setAuthBusy(true); setAuthError('');
    try {
      if(authMode==='signup') {
        const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:displayName}}});
        if(error) throw error;
        if(data.session) {
          await supabase.from('english_learning_profiles').upsert({user_id:data.user.id,email,display_name:displayName},{onConflict:'user_id'});
          setSession(data.session);
          setNotice('Account created. You can start learning.');
        } else setNotice('Registration received. Check your email to confirm your account, then sign in.');
      } else {
        const {data,error}=await supabase.auth.signInWithPassword({email,password});
        if(error) throw error;
        setSession(data.session);
      }
    } catch(err) { setAuthError(err.message || 'Authentication failed.'); }
    finally { setAuthBusy(false); }
  };

  const signOut = async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); setIsAdmin(false); };
  const speak = (text) => {
    if(!('speechSynthesis' in window)) { setSpeechStatus('এই ব্রাউজারে Text-to-Speech নেই।'); return; }
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang='en-US'; utterance.rate=0.88;
    const voices=window.speechSynthesis.getVoices();
    const englishVoices=voices.filter(v=>/^en(-|_)/i.test(v.lang));
    const maleVoice=englishVoices.find(v=>/male|david|mark|daniel|james|guy|alex|fred|tom/i.test(v.name));
    utterance.voice=maleVoice || englishVoices.find(v=>/en-US/i.test(v.lang)) || englishVoices[0] || null;
    window.speechSynthesis.speak(utterance);
  };
  const startRecognition = () => {
    const SR=window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SR) { setSpeechStatus('এই ব্রাউজারে Speech Recognition নেই। Chrome-এ চেষ্টা করুন অথবা Recording ব্যবহার করুন।'); return; }
    const rec=new SR(); rec.lang='en-US'; rec.continuous=true; rec.interimResults=true;
    rec.onresult=(e)=>{ let t=''; for(let i=0;i<e.results.length;i++) t+=e.results[i][0].transcript+' '; setTranscript(t.trim()); };
    rec.onerror=(e)=>setSpeechStatus(`Speech recognition: ${e.error}`);
    rec.onend=()=>setRecording(false);
    recognitionRef.current=rec; rec.start(); setRecording(true); setSpeechStatus('বলুন—আপনার কথা Transcript-এ দেখা যাবে।');
  };
  const stopRecognition = () => { recognitionRef.current?.stop(); setRecording(false); };
  const startRecorder = async () => {
    if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setSpeechStatus('এই ব্রাউজারে Audio Recording সমর্থিত নয়।'); return; }
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const recorder=new MediaRecorder(stream); chunksRef.current=[];
      recorder.ondataavailable=e=>{if(e.data.size) chunksRef.current.push(e.data);};
      recorder.onstop=()=>{ const blob=new Blob(chunksRef.current,{type:recorder.mimeType||'audio/webm'}); if(audioRef.current) audioRef.current.src=URL.createObjectURL(blob); stream.getTracks().forEach(t=>t.stop()); };
      recorder.start(); recorderRef.current=recorder; setRecording(true); setSpeechStatus('Recording চলছে। কথা শেষ হলে Stop চাপুন।');
    } catch(e) { setSpeechStatus('Microphone permission দিন এবং HTTPS/localhost ব্যবহার করুন।'); }
  };
  const stopRecorder = () => { recorderRef.current?.stop(); setRecording(false); };
  const analyseSpeech = async () => {
    const result=scoreTranscript(transcript,lesson?.examples?.[0]||'');
    setFluency(result);
    if(session?.user) {
      const {error}=await supabase.rpc('lexspeak_save_speaking',{p_day:activeDay,p_task:selectedTask,p_transcript:transcript,p_duration:0,p_word_count:result.wordCount,p_fluency:result.fluency,p_rating:3,p_feedback:result});
      if(error) setNotice(error.message); else setNotice('Speaking practice saved to your account.');
    }
  };
  const submitDailyQuiz = async () => {
    if(Object.keys(answers).length!==5) { setNotice('সব ৫টি প্রশ্নের উত্তর দিন।'); return; }
    setBusy(true);
    const payload=[1,2,3,4,5].map(i=>Number(answers[i]));
    const {data,error}=await supabase.rpc('lexspeak_submit_daily_quiz',{p_day:activeDay,p_answers:payload});
    if(error) setNotice(error.message);
    else { setQuizResult(data); setNotice(data.passed?'অভিনন্দন! আপনি উত্তীর্ণ হয়েছেন। পরবর্তী Lesson খুলে গেছে।':'৮০% পাস নম্বর প্রয়োজন। আবার চেষ্টা করুন।'); await loadLearnerData(); }
    setBusy(false);
  };
  const submitReview = async (type) => {
    const vals=[1,2,3,4,5].map(i=>Number(answers[i]));
    if(vals.some(v=>!Number.isFinite(v))) { setNotice('Review-এর সব প্রশ্নের উত্তর দিন।'); return; }
    setBusy(true);
    const {data,error}=await supabase.rpc('lexspeak_submit_review',{p_type:type,p_answers:vals});
    if(error) setNotice(error.message);
    else { setQuizResult(data); setNotice(data.passed?'Review passed. Next lessons can be unlocked.':'Review pass হয়নি। আবার চেষ্টা করুন।'); await loadLearnerData(); }
    setBusy(false);
  };
  const markTaskDone = async () => {
    const {data,error}=await supabase.from('english_learning_day_progress').select('speaking_tasks_done').eq('user_id',session.user.id).eq('day_number',activeDay).maybeSingle();
    const count=Math.min(20,(data?.speaking_tasks_done||0)+1);
    // Speaking task completion is recorded through the speaking RPC as well; this progress field is updated by admin-safe RPC below.
    const {error:rpcError}=await supabase.rpc('lexspeak_mark_task_done',{p_day:activeDay,p_task:selectedTask});
    if(error || rpcError) setNotice((error||rpcError).message);
    else { setNotice('Practice marked complete.'); await loadLearnerData(); }
  };
  const reviewVocabulary = async (id, rating) => {
    const days = rating <= 1 ? 1 : rating === 2 ? 3 : rating === 3 ? 7 : rating === 4 ? 14 : 30;
    const next = new Date(); next.setDate(next.getDate()+days);
    const {error}=await supabase.from('english_learning_vocabulary_progress').upsert({
      user_id:session.user.id,vocabulary_id:id,familiarity:rating,
      last_reviewed_at:new Date().toISOString(),next_review_at:next.toISOString()
    },{onConflict:'user_id,vocabulary_id'});
    if(error) setNotice(error.message);
    else { setVocabProgress(v=>({...v,[id]:{familiarity:rating,next_review_at:next.toISOString()}})); setNotice(`Word review saved. Next review in ${days} day(s).`); }
  };
  const saveVocab = async (e) => {
    e.preventDefault();
    const {error}=await supabase.from('english_learning_vocabulary').insert({
      headword:vocabForm.headword.trim(),part_of_speech:vocabForm.part_of_speech,
      simple_meaning:vocabForm.simple_meaning,word_family:vocabForm.word_family.split(',').map(x=>x.trim()).filter(Boolean),
      context_sentence:vocabForm.context_sentence,context_area:vocabForm.context_area,level:vocabForm.level
    });
    if(error) setNotice(error.message); else { setVocabForm({headword:'',part_of_speech:'',simple_meaning:'',word_family:'',context_sentence:'',context_area:'legal',level:'beginner'}); await loadAdminData(); setNotice('Vocabulary entry saved.'); }
  };
  const saveLesson = async (e) => {
    e.preventDefault();
    const {error}=await supabase.from('english_learning_lessons').update({
      title:editLesson.title,objective:editLesson.objective,rule_text:editDay<=2?`[LEXSPEAK_ADMIN_EDIT] ${editLesson.rule_text}`:editLesson.rule_text,updated_at:new Date().toISOString()
    }).eq('day_number',editDay);
    if(error) setNotice(error.message); else { setLessonOverrides(v=>({...v,[editDay]:{title:editLesson.title,objective:editLesson.objective,rule:editLesson.rule_text}})); setNotice('Lesson content updated.'); }
  };
  const unlockAllowed = async (day) => {
    const {data,error}=await supabase.rpc('lexspeak_can_access_day',{p_day:day});
    if(error) { setNotice(error.message); return false; }
    return !!data;
  };
  const chooseLesson = async (day) => {
    const allowed=await unlockAllowed(day);
    if(!allowed) { setNotice('এই Lesson এখনো Locked। আগের Lesson পাস করুন এবং প্রয়োজনীয় Review সম্পন্ন করুন।'); return; }
    setActiveDay(day); setAnswers({}); setQuizResult(null); setTab('learn');
  };
  const filteredProfiles=adminProfiles.filter(p=>`${p.email||''} ${p.display_name||''}`.toLowerCase().includes(search.toLowerCase()));
  const totalLearners=adminProfiles.length;

  if(!session?.user) return (
    <div className="lexspeak-root min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-300 mb-8"><ArrowLeft size={18}/> LexSword-এ ফিরে যান</button>
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div><div className="text-amber-400 font-bold tracking-[.25em] text-xs">LEXSPEAK · PRACTICAL ENGLISH ACADEMY</div><h1 className="text-4xl md:text-6xl font-bold mt-4">Speak clearly.<br/><span className="text-amber-400">Think confidently.</span></h1><p className="text-slate-300 mt-5 leading-7">ছয় মাসের structured English course—দৈনন্দিন কথোপকথন থেকে professional ও courtroom English পর্যন্ত।</p><div className="grid grid-cols-3 gap-3 mt-8">{[['180','দিন'],['20','Daily Practice'],['80%','Pass Mark']].map(x=><div className="bg-white/5 rounded-xl p-4" key={x[0]}><b className="text-2xl text-amber-300">{x[0]}</b><p className="text-xs text-slate-400">{x[1]}</p></div>)}</div></div>
          <form onSubmit={signInOrUp} className="bg-white text-slate-900 rounded-2xl p-6 md:p-8 shadow-2xl">
            <div className="flex gap-2 mb-6"><button type="button" onClick={()=>setAuthMode('signin')} className={cx('flex-1 py-3 rounded-lg font-bold',authMode==='signin'?'bg-slate-900 text-white':'bg-slate-100')}>Sign In</button><button type="button" onClick={()=>setAuthMode('signup')} className={cx('flex-1 py-3 rounded-lg font-bold',authMode==='signup'?'bg-slate-900 text-white':'bg-slate-100')}>Sign Up</button></div>
            {authMode==='signup'&&<input className="w-full border rounded-lg p-3 mb-3" placeholder="আপনার নাম" value={displayName} onChange={e=>setDisplayName(e.target.value)} required/>}
            <input className="w-full border rounded-lg p-3 mb-3" type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} required/>
            <input className="w-full border rounded-lg p-3 mb-4" type="password" minLength="6" placeholder="Password (minimum 6 characters)" value={password} onChange={e=>setPassword(e.target.value)} required/>
            {authError&&<p className="text-red-600 text-sm mb-3">{authError}</p>}{notice&&<p className="text-emerald-700 text-sm mb-3">{notice}</p>}
            <button disabled={authBusy} className="w-full bg-amber-500 hover:bg-amber-400 rounded-lg p-3 font-bold disabled:opacity-50">{authBusy?'Please wait…':authMode==='signin'?'Enter Academy':'Create learner account'}</button>
            <p className="text-xs text-slate-500 mt-4">একই Supabase Project-এর আলাদা Academy session ব্যবহার হবে। Admin account-ও একই সঙ্গে Learner হিসেবে কাজ করবে।</p>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lexspeak-root min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-slate-950 text-white sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 grid place-items-center font-black">LS</div><div><b className="tracking-widest">LEXSPEAK</b><p className="text-[10px] text-slate-400">PRACTICAL ENGLISH ACADEMY</p></div></div>
          <div className="hidden sm:block text-right"><p className="text-sm">{profile?.display_name||session.user.email}</p><p className="text-[10px] text-slate-400">{isAdmin?'SUPER ADMIN · LEARNER':'LEARNER'}</p></div>
          <div className="flex gap-2"><button onClick={onBack} className="border border-white/20 rounded-lg px-3 py-2 text-xs">LexSword</button><button onClick={signOut} className="bg-white/10 rounded-lg p-2" title="Sign out"><LogOut size={17}/></button></div>
        </div>
      </header>
      <div className="lexspeak-content max-w-7xl mx-auto p-4 md:p-6">
        <div className="lexspeak-tabs flex flex-wrap gap-2 mb-6">
          {[['learn','My Learning',BookOpen],['practice','Speaking Lab',Mic],['review','Reviews',CalendarDays],['vocabulary','Vocabulary',BookMarked],...(isAdmin?[['admin','Admin Dashboard',Shield]]:[])].map(([id,label,Icon])=><button key={id} onClick={()=>setTab(id)} className={cx('flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold',tab===id?'bg-slate-900 text-white shadow':'bg-white border text-slate-600')}><Icon size={17}/>{label}</button>)}
        </div>
        {notice&&<div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 p-3 flex justify-between gap-3 text-sm">{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
        {tab==='learn'&&<div className="grid lg:grid-cols-[300px_1fr] gap-5">
          <aside className="lexspeak-course-sidebar bg-white rounded-2xl border p-4 h-fit"><div className="flex justify-between items-center"><h2 className="font-bold">Your Course</h2><span className="text-xs text-slate-500">{doneCount}/180</span></div><div className="h-2 bg-slate-100 rounded-full my-3 overflow-hidden"><div className="h-full bg-amber-400" style={{width:`${doneCount/180*100}%`}}/></div>{MONTHS.map((m,mi)=><div key={m} className="mb-4"><p className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-2">Month {mi+1} · {m}</p><div className="grid grid-cols-5 gap-1">{LESSONS.filter(l=>l.month===mi+1).map(l=>{const passed=progress[l.day]?.passed;const locked=l.day>1&&!passed&&!progress[l.day-1]?.passed;return <button key={l.day} onClick={()=>chooseLesson(l.day)} title={`Day ${l.day}: ${l.title}`} className={cx('h-9 rounded-lg text-xs font-bold',passed?'bg-emerald-100 text-emerald-700':l.day===activeDay?'bg-slate-900 text-white':locked?'bg-slate-100 text-slate-400':'bg-amber-100 text-amber-800')}>{passed?<Check size={13} className="mx-auto"/>:locked?<Lock size={12} className="mx-auto"/>:l.day}</button>})}</div></div>)}</aside>
          <main className="lexspeak-lesson-main space-y-5">
            <section className="bg-gradient-to-r from-slate-950 to-slate-800 text-white rounded-2xl p-6 md:p-8"><div className="text-amber-300 text-xs font-bold tracking-[.2em]">DAY {lesson.day} · MONTH {lesson.month} · {lesson.level.toUpperCase()}</div><h1 className="text-3xl font-bold mt-2">{lesson.title}</h1><p className="text-slate-300 mt-2">{lesson.objective}</p><div className="flex gap-3 mt-5 flex-wrap"><span className="bg-white/10 px-3 py-2 rounded-lg text-sm">{completedTasks}/20 practice tasks</span><span className="bg-white/10 px-3 py-2 rounded-lg text-sm">{progress[activeDay]?.passed?'Quiz passed':'Quiz required · 80%'}</span></div></section>
            <section className="grid md:grid-cols-2 gap-4"><article className="lexspeak-rule-card bg-white border rounded-2xl p-5"><h3 className="font-bold flex gap-2 items-center"><BookOpen size={18}/> Today’s rule</h3><p className="text-slate-600 leading-7 mt-3">{lesson.rule}</p>{lesson.rule_bn&&<p className="bn-text text-slate-700 leading-8 mt-3 p-3 rounded-xl bg-blue-50/80">{lesson.rule_bn}</p>}</article><article className="lexspeak-listen-card bg-white border rounded-2xl p-5"><h3 className="font-bold flex gap-2 items-center"><Volume2 size={18}/> Listen and repeat</h3>{lesson.examples.map((x,i)=><div className="flex gap-2 items-center justify-between border-b last:border-0 py-2" key={i}><div className="min-w-0"><p className="text-sm font-semibold">{x}</p>{lesson.exampleTranslations?.[i]&&<p className="bn-text text-sm text-slate-600 mt-1">{lesson.exampleTranslations[i]}</p>}</div><button onClick={()=>speak(x)} className="lexspeak-icon-button" aria-label="শুনুন"><Play size={17}/></button></div>)}</article></section>
            <section className="lexspeak-quiz-card bg-white border rounded-2xl p-5" aria-labelledby="daily-rule-quiz-title"><div className="flex flex-wrap items-center justify-between gap-2 mb-3"><div><p className="text-xs font-bold tracking-wider text-amber-700">STEP 03 · CHECK YOUR UNDERSTANDING</p><h3 id="daily-rule-quiz-title" className="font-bold mt-1">আজকের নিয়মের কুইজ</h3></div><span className="rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-bold">Pass mark {PASS_MARK}%</span></div><p className="text-sm text-slate-600 mb-2">শুধু আজকের শেখা নিয়ম থেকেই প্রশ্ন করা হয়েছে। প্রতিটি প্রশ্নের উত্তর নির্বাচন করে জমা দিন।</p>{dailyQuiz.map((q,i)=><div key={i} className="border-b py-3"><p className="font-semibold text-sm mb-2">{i+1}. {q.q}</p><div className="grid md:grid-cols-3 gap-2">{q.options.map((o,j)=><button type="button" key={j} onClick={()=>{setAnswers(a=>({...a,[i+1]:j}));setQuizResult(null);}} className={cx('lexspeak-answer text-left text-sm p-3 rounded-lg border',answers[i+1]===j?'is-selected':'')}>{String.fromCharCode(65+j)}. {o}</button>)}</div>{quizResult&&<div className={cx('mt-2 rounded-xl p-3 text-sm',answers[i+1]===q.answer?'bg-emerald-50 text-emerald-800':'bg-rose-50 text-rose-800')}><b>{answers[i+1]===q.answer?'সঠিক উত্তর।':'সঠিক উত্তর: '+q.options[q.answer]}</b><p className="mt-1">{q.why}</p></div>}</div>)}<div className="flex flex-wrap items-center gap-3 mt-4"><button disabled={busy} onClick={submitDailyQuiz} className="lexspeak-primary-button disabled:opacity-50">{busy?'পরীক্ষা হচ্ছে…':'কুইজ জমা দিন'}</button>{quizResult&&<span className="text-sm font-bold">{quizResult.score}% · {quizResult.passed?'উত্তীর্ণ':'আবার চেষ্টা করুন'}</span>}</div></section>
<section className="lexspeak-practice-section bg-white border rounded-2xl p-5"><div className="flex justify-between items-center"><h3 className="font-bold">Speaking Studio · ২০টি অনুশীলন</h3><span className="text-xs text-slate-500">Daily practice</span></div><div className="grid md:grid-cols-2 gap-2 mt-4">{tasks.map(t=><button key={t.id} onClick={()=>{setSelectedTask(t.number);setTab('practice');}} className="lexspeak-practice-card text-left border rounded-xl p-3 hover:border-amber-400"><span className="text-[10px] text-amber-700 font-bold">{String(t.number).padStart(2,'0')} · {t.type}</span><p className="text-sm mt-1">{t.prompt}</p></button>)}</div></section>
          </main>
        </div>}
        {tab==='practice'&&<div className="grid lg:grid-cols-2 gap-5">
          <section className="bg-white border rounded-2xl p-5"><p className="text-xs text-amber-700 font-bold">SPEAKING LAB · DAY {activeDay}</p><h2 className="text-2xl font-bold mt-2">{tasks[selectedTask-1]?.type}</h2><p className="text-slate-600 mt-2">{tasks[selectedTask-1]?.prompt}</p><div className="flex flex-wrap gap-2 mt-5"><button onClick={()=>speak(tasks[selectedTask-1]?.prompt)} className="lexspeak-secondary-button flex gap-2 items-center"><Volume2 size={17}/> Listen</button><button onPointerDown={startRecognition} onPointerUp={stopRecognition} onPointerLeave={()=>{if(recording) stopRecognition();}} className={cx('lexspeak-record-button flex gap-2 items-center select-none touch-none',recording?'is-recording':'')}><Mic size={17}/>{recording?'Release to stop':'Hold to speak'}</button><button onClick={startRecorder} className="border px-4 py-3 rounded-xl flex gap-2 items-center"><MicOff size={17}/> Record audio</button><button onClick={stopRecorder} className="border px-4 py-3 rounded-xl">Stop recording</button></div><p className="text-xs text-slate-500 mt-3">{speechStatus}</p><textarea value={transcript} onChange={e=>setTranscript(e.target.value)} rows={5} className="w-full border rounded-xl p-3 mt-4" placeholder="Your speech transcript appears here. You can also type it for self-review."/><div className="flex gap-2 mt-3"><button onClick={analyseSpeech} className="lexspeak-success-button">Analyse & Save</button><button onClick={()=>{setTranscript('');setFluency(null);}} className="border px-4 py-3 rounded-xl"><RotateCcw size={16}/></button><button onClick={markTaskDone} className="lexspeak-primary-button">অনুশীলন সম্পন্ন</button></div>{fluency&&<div className="mt-4 rounded-xl bg-emerald-50 p-4"><b>Practice fluency score: {fluency.fluency}/100</b><p className="text-sm mt-1">{fluency.wordCount} words · {fluency.uniqueWords} unique words · {fluency.fillerCount} fillers</p><p className="text-xs text-slate-600 mt-2">এটি Transcript-ভিত্তিক practice indicator, বৈজ্ঞানিক pronunciation diagnosis নয়।</p></div>}<audio ref={audioRef} controls className="w-full mt-3"/></section>
          <section className="bg-white border rounded-2xl p-5"><h2 className="text-xl font-bold">Guided Role-play</h2><p className="text-sm text-slate-500 mt-1">API-free scripted conversation partner</p><div className="mt-4 bg-slate-50 rounded-xl p-4"><p className="text-xs text-amber-700 font-bold">{scenarios[roleplayIndex]?.category}</p><h3 className="font-bold mt-1">{scenarios[roleplayIndex]?.title}</h3><p className="text-sm mt-2">{scenarios[roleplayIndex]?.opening}</p><p className="text-sm mt-2 text-slate-500">Your task: {scenarios[roleplayIndex]?.task}</p><button onClick={()=>speak(scenarios[roleplayIndex]?.opening)} className="text-amber-700 text-sm mt-3 flex gap-2"><Volume2 size={16}/> Listen to partner</button></div><textarea value={roleplayInput} onChange={e=>setRoleplayInput(e.target.value)} className="w-full border rounded-xl p-3 mt-3" rows={4} placeholder="Write or dictate your response..."/><button onClick={async()=>{const text=roleplayInput.trim();const feedback=text.length>80?'Good response. Try to make your point more concise, then support it with a reason and an example.':'Try adding a clear point, one reason and a specific example. Ask a follow-up question to continue the conversation.';setRoleplayReply(feedback);if(text){const {error}=await supabase.rpc('lexspeak_save_roleplay',{p_scenario_id:scenarios[roleplayIndex].id,p_prompt:scenarios[roleplayIndex].task,p_response:text,p_feedback:feedback});if(error)setNotice(error.message);else setNotice('Role-play response saved.');}}} className="mt-2 bg-slate-900 text-white px-4 py-3 rounded-xl">Check & save response</button>{roleplayReply&&<div className="bg-amber-50 rounded-xl p-3 mt-3 text-sm">{roleplayReply}</div>}<button onClick={()=>{setRoleplayIndex((roleplayIndex+1)%scenarios.length);setRoleplayInput('');setRoleplayReply('');}} className="mt-3 border rounded-xl px-4 py-2">Next scenario <ChevronRight size={16}/></button></section>
        </div>}
        {tab==='review'&&<div className="grid md:grid-cols-2 gap-5"><section className="bg-white border rounded-2xl p-5"><h2 className="text-xl font-bold">Review Centre</h2><p className="text-sm text-slate-500 mt-1">Weekly review is due every Sunday; monthly review is due on the final day. Missed reviews remain due. 80% required.</p><div className="mt-4 space-y-3"><div className="border rounded-xl p-4"><b>Weekly Review · Sunday</b><p className="text-sm text-slate-500">{dueWeekly?'Due now':'Not due / already passed'}</p><button disabled={!dueWeekly} onClick={()=>submitReview('weekly')} className="mt-2 bg-slate-900 text-white rounded-lg px-4 py-2 disabled:opacity-40">Submit weekly review</button></div><div className="border rounded-xl p-4"><b>Monthly Review · Last day of month</b><p className="text-sm text-slate-500">{dueMonthly?'Due now':'Not due / already passed'}</p><button disabled={!dueMonthly} onClick={()=>submitReview('monthly')} className="mt-2 bg-slate-900 text-white rounded-lg px-4 py-2 disabled:opacity-40">Submit monthly review</button></div></div></section><section className="bg-white border rounded-2xl p-5"><h3 className="font-bold mb-3">Review Quiz</h3>{QUIZ.map((q,i)=><div key={i} className="border-b py-3"><p className="text-sm font-medium">{i+1}. {q.q}</p><div className="grid gap-1 mt-2">{q.options.map((o,j)=><button key={j} onClick={()=>setAnswers(a=>({...a,[i+1]:j}))} className={cx('text-left text-sm p-2 rounded-lg border',answers[i+1]===j?'bg-amber-50 border-amber-400':'')}>{o}</button>)}</div></div>)}</section></div>}
        {tab==='vocabulary'&&<div className="bg-white border rounded-2xl p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Contextual Vocabulary</h2><p className="text-sm text-slate-500">শব্দ, Word Family, অর্থ এবং বাস্তব বাক্যে ব্যবহার</p></div><input value={vocabQuery} onChange={e=>setVocabQuery(e.target.value)} placeholder="Search vocabulary…" className="border rounded-lg p-2"/></div><div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">{vocab.filter(v=>`${v.headword} ${v.simple_meaning} ${v.context_area}`.toLowerCase().includes(vocabQuery.toLowerCase())).map(v=><article key={v.id} className="border rounded-xl p-4"><b>{v.headword}</b><span className="text-xs text-amber-700 ml-2">{v.part_of_speech}</span><p className="text-sm mt-1">{v.simple_meaning}</p><p className="text-xs text-slate-500 mt-2">{(v.word_family||[]).join(' · ')}</p><p className="text-sm italic mt-2">“{v.context_sentence}”</p><div className="flex flex-wrap items-center gap-2 mt-3"><button onClick={()=>speak(v.headword)} className="text-amber-700 text-xs">Listen</button><span className="text-[10px] text-slate-400">Recall rating:</span>{[1,3,5].map(r=><button key={r} onClick={()=>reviewVocabulary(v.id,r)} className="border rounded px-2 py-1 text-[10px]">{r===1?'Again':r===3?'Good':'Easy'}</button>)}<span className="text-[10px] text-emerald-700">{vocabProgress[v.id]?.familiarity?`Level ${vocabProgress[v.id].familiarity}`:''}</span></div></article>)}</div>{vocab.length===0&&<p className="text-sm text-slate-500 mt-5">Vocabulary entries Admin যোগ করলে এখানে দেখা যাবে।</p>}</div>}
        {tab==='admin'&&isAdmin&&<div className="space-y-5">
          <div className="grid sm:grid-cols-4 gap-3">{[['Learners',totalLearners,Users],['Lessons passed',adminProgress.filter(p=>p.passed).length,BookOpen],['Speaking submissions',adminSpeaking.length,Mic],['Role-play records',adminRoleplays.length,MessageCircle],['Review attempts',adminAttempts.length,CalendarDays],['Attendance records',adminAttendance.length,CalendarDays],['Vocabulary',vocab.length,BookMarked]].map(([label,val,Icon])=><div key={label} className="bg-white border rounded-2xl p-4"><Icon className="text-amber-600"/><p className="text-2xl font-bold mt-2">{val}</p><p className="text-xs text-slate-500">{label}</p></div>)}</div>
          <section className="bg-white border rounded-2xl p-5"><div className="flex justify-between flex-wrap gap-3"><h2 className="text-xl font-bold">Learner Performance</h2><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search learners…" className="border rounded-lg p-2"/></div><div className="overflow-x-auto mt-4"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="p-2">Learner</th><th className="p-2">Lessons</th><th className="p-2">Progress</th><th className="p-2">Attendance</th><th className="p-2">Avg quiz</th><th className="p-2">Speaking</th><th className="p-2">Reviews passed</th></tr></thead><tbody>{filteredProfiles.map(p=>{const rows=adminProgress.filter(x=>x.user_id===p.user_id);const passed=rows.filter(x=>x.passed).length;const avg=rows.length?Math.round(rows.reduce((s,x)=>s+(x.quiz_score||0),0)/rows.length):0;const speaking=adminSpeaking.filter(x=>x.user_id===p.user_id).length;const reviews=adminAttempts.filter(x=>x.user_id===p.user_id&&x.passed).length;return <tr key={p.user_id} className="border-b"><td className="p-2"><b>{p.display_name||'Learner'}</b><p className="text-xs text-slate-500">{p.email}</p></td><td className="p-2">{passed}/180</td><td className="p-2"><div className="h-2 bg-slate-100 rounded w-24"><div className="h-2 bg-emerald-500 rounded" style={{width:`${passed/180*100}%`}}/></div></td><td className="p-2">{adminAttendance.filter(x=>x.user_id===p.user_id).length} days</td><td className="p-2">{avg}%</td><td className="p-2">{speaking}</td><td className="p-2">{reviews}</td></tr>})}</tbody></table></div></section>
          <div className="grid lg:grid-cols-2 gap-5"><section className="bg-white border rounded-2xl p-5"><h3 className="font-bold mb-3">Add Vocabulary</h3><form onSubmit={saveVocab} className="space-y-2">{[['headword','Word'],['part_of_speech','Part of speech'],['simple_meaning','Simple meaning'],['word_family','Word family (comma separated)'],['context_sentence','Context sentence'],['context_area','Context area']].map(([k,label])=><input key={k} required className="w-full border rounded-lg p-2" placeholder={label} value={vocabForm[k]} onChange={e=>setVocabForm(v=>({...v,[k]:e.target.value}))}/>)}<select value={vocabForm.level} onChange={e=>setVocabForm(v=>({...v,level:e.target.value}))} className="w-full border rounded-lg p-2"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select><button className="bg-slate-900 text-white px-4 py-2 rounded-lg">Save vocabulary</button></form></section>
          <section className="bg-white border rounded-2xl p-5"><h3 className="font-bold mb-3">Edit Course Lesson</h3><select value={editDay} onChange={e=>{const d=Number(e.target.value);setEditDay(d);const l={...LESSONS[d-1],...(lessonOverrides[d]||{})};setEditLesson({title:l.title,objective:l.objective,rule_text:l.rule});}} className="w-full border rounded-lg p-2 mb-2">{LESSONS.map(l=><option key={l.day} value={l.day}>Day {l.day} · {l.title}</option>)}</select><form onSubmit={saveLesson} className="space-y-2"><input className="w-full border rounded-lg p-2" value={editLesson?.title||LESSONS[editDay-1].title} onChange={e=>setEditLesson(v=>({...v,title:e.target.value}))}/><textarea rows="2" className="w-full border rounded-lg p-2" value={editLesson?.objective||LESSONS[editDay-1].objective} onChange={e=>setEditLesson(v=>({...v,objective:e.target.value}))}/><textarea rows="4" className="w-full border rounded-lg p-2" value={editLesson?.rule_text||LESSONS[editDay-1].rule} onChange={e=>setEditLesson(v=>({...v,rule_text:e.target.value}))}/><button className="bg-slate-900 text-white px-4 py-2 rounded-lg">Update lesson</button></form></section></div>
        </div>}
      </div>
    </div>
  );
}
