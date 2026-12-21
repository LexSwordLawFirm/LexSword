import React, { useEffect, useMemo, useRef, useState } from 'react';
import { englishSupabase as supabase } from './englishSupabaseClient';
import './Lexspeak/lexspeak-fonts.css';
import './Lexspeak/lexspeak-ui.css';
import { LESSONS, MONTHS, PASS_MARK, TRACKS, getTrackForDay } from './Lexspeak/lexspeakCurriculum';
import { scoreTranscript } from './Lexspeak/lexspeakOfflineEngine';
import LessonStepFlow from './Lexspeak/LessonStepFlow';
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
  const [placementLevel,setPlacementLevel] = useState('beginner');
  const [placementAnswers,setPlacementAnswers] = useState({});
  const [placementSpeaking,setPlacementSpeaking] = useState('');
  const [placementSpeakingScores,setPlacementSpeakingScores] = useState({clarity:0,fluency:0,accuracy:0,interaction:0});
  const [placementResult,setPlacementResult] = useState(null);
  const [reviewType,setReviewType] = useState('weekly');
  const [revealedRecall,setRevealedRecall] = useState({});
  const [dailySpeakingRubric,setDailySpeakingRubric] = useState({clarity:0,fluency:0,accuracy:0,taskCompletion:0});
  const [progress,setProgress] = useState({});
  const [stepProgress,setStepProgress] = useState({});
  const [dayUnlocks,setDayUnlocks] = useState({});
  const [activeStep,setActiveStep] = useState(0);
  const [lockUserId,setLockUserId] = useState('');
  const [lockDay,setLockDay] = useState(1);
  const [lockBusy,setLockBusy] = useState(false);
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
  const reviewQuiz = useMemo(()=>{const span=reviewType==='monthly'?30:7;const pool=LESSONS.filter(l=>l.day<=activeDay&&progress[l.day]?.passed).slice(-span);if(!pool.length)return QUIZ.map((q,i)=>({...q,source_day:0,source_question_index:i}));const indexes=[0,Math.floor((pool.length-1)*.25),Math.floor((pool.length-1)*.5),Math.floor((pool.length-1)*.75),pool.length-1];return indexes.map((ix,i)=>{const source=pool[ix];const qi=(activeDay+i)%source.quiz.length;return {...source.quiz[qi],source_day:source.day,source_question_index:qi};});},[activeDay,reviewType,progress]);
  const spacedReviewLessons = useMemo(()=>LESSONS.filter(l=>l.day<activeDay&&progress[l.day]?.passed&&[1,3,7,14,30,60].includes(activeDay-l.day)),[activeDay,progress]);
  const doneCount = Object.values(stepProgress).filter(keys=>['understand','recall','speak','fill','mcq','writing','quiz','speaking'].every(k=>(keys||[]).includes(k))).length;
  const tasks = useMemo(()=>lesson?.practice || [],[lesson]);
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
    const initResult=await supabase.rpc('lexspeak_initialize_path_v2');
    if(initResult.error) console.warn('LexSpeak path initialisation:',initResult.error.message);
    const [p,a,r,v,vp,l,sp,un,rv] = await Promise.all([
      supabase.from('english_learning_day_progress').select('*').eq('user_id',uid),
      supabase.from('english_learning_attendance').select('*').eq('user_id',uid).order('study_date',{ascending:false}).limit(90),
      supabase.from('english_learning_assessment_attempts').select('*').eq('user_id',uid).order('attempted_at',{ascending:false}),
      supabase.from('english_learning_vocabulary').select('*').order('headword').limit(500),
      supabase.from('english_learning_vocabulary_progress').select('*').eq('user_id',uid),
      supabase.from('english_learning_lessons').select('*').eq('is_published',true),
      supabase.from('english_learning_step_progress').select('day_number,step_key,completed_at').eq('user_id',uid),
      supabase.from('english_learning_day_unlocks').select('day_number,manually_locked,unlocked_at').eq('user_id',uid),
      supabase.from('english_learning_review_results_v2').select('*').eq('user_id',uid).order('attempted_at',{ascending:false})
    ]);
    const map={}; (p.data||[]).forEach(x=>map[x.day_number]=x);
    const vmap={}; (vp.data||[]).forEach(x=>vmap[x.vocabulary_id]=x);
    const lmap={}; (l.data||[]).forEach(x=>{
      const marked=String(x.rule_text||'').startsWith('[LEXSPEAK_ADMIN_EDIT]');
      if(!marked) return;
      lmap[x.day_number]={title:x.title,objective:x.objective,rule:String(x.rule_text||'').replace(/^\\[LEXSPEAK_ADMIN_EDIT\\]\\s*/,''),examples:x.examples};
    });
    const smap={}; (sp.data||[]).forEach(x=>{if(!smap[x.day_number])smap[x.day_number]=[];smap[x.day_number].push(x.step_key);});
    const umap={}; (un.data||[]).forEach(x=>umap[x.day_number]={unlocked:!!x.unlocked_at,manually_locked:!!x.manually_locked});
    const mergedAttempts=[...(r.data||[]),...(rv.data||[])];
    setProgress(map);setAttendance(a.data||[]);setAttempts(mergedAttempts);setVocab(v.data||[]);setVocabProgress(vmap);setLessonOverrides(lmap);
    setStepProgress(smap);setDayUnlocks(umap);
    const startDay=Number(session?.user?.user_metadata?.lexspeak_start_day||1);
    const order=['understand','recall','speak','fill','mcq','writing','quiz','speaking'];
    const isDayComplete=(day)=>order.every(k=>(smap[day]||[]).includes(k));
    const firstAvailableIncomplete=LESSONS.find(item=>item.day>=startDay&&umap[item.day]?.unlocked&&!umap[item.day]?.manually_locked&&!isDayComplete(item.day));
    const selectedDay=firstAvailableIncomplete?.day||startDay;
    setActiveDay(selectedDay);
    const done=smap[selectedDay]||[];
    const firstStep=order.findIndex(k=>!done.includes(k));
    setActiveStep(firstStep<0?order.length-1:firstStep);
  };

  const loadAdminData = async () => {
    if(!isAdmin) return;
    const [p,g,a,v,s,r,rr,rv] = await Promise.all([
      supabase.from('english_learning_profiles').select('*').order('created_at',{ascending:false}),
      supabase.from('english_learning_day_progress').select('*').order('updated_at',{ascending:false}),
      supabase.from('english_learning_attendance').select('*').order('study_date',{ascending:false}).limit(1000),
      supabase.from('english_learning_vocabulary').select('*').order('headword').limit(1000),
      supabase.from('english_learning_speaking_submissions').select('*').order('created_at',{ascending:false}).limit(1000),
      supabase.from('english_learning_assessment_attempts').select('*').order('attempted_at',{ascending:false}).limit(1000),
      supabase.from('english_learning_roleplay_submissions').select('*').order('created_at',{ascending:false}).limit(1000),
      supabase.from('english_learning_review_results_v2').select('*').order('attempted_at',{ascending:false}).limit(1000)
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
  const analyseSpeech = async (taskNumber=selectedTask) => {
    const result=scoreTranscript(transcript,lesson?.examples?.[0]||'');
    setFluency(result);
    if(session?.user) {
      const {error}=await supabase.rpc('lexspeak_save_speaking',{p_day:activeDay,p_task:taskNumber,p_transcript:transcript,p_duration:0,p_word_count:result.wordCount,p_fluency:result.fluency,p_rating:taskNumber===2?Math.round(Object.values(dailySpeakingRubric).reduce((a,v)=>a+Number(v||0),0)/4):3,p_feedback:{...result,self_assessment:taskNumber===2?dailySpeakingRubric:null}});
      if(error) { setNotice(error.message); return false; }
      setNotice('Speaking practice saved to your account.');
      return true;
    }
    return false;
  };
  const submitDailyQuiz = async () => {
    if([1,2,3,4,5].some(i=>answers[i]===undefined)) { setNotice('সব ৫টি প্রশ্নের উত্তর দিন।'); return; }
    setBusy(true);
    const payload=[1,2,3,4,5].map(i=>Number(answers[i]));
    const {data,error}=await supabase.rpc('lexspeak_submit_daily_quiz_v2',{p_day:activeDay,p_answers:payload});
    if(error) setNotice(error.message);
    else {
      setQuizResult(data);
      setNotice(data.passed?'অভিনন্দন! ৮০% বা তার বেশি পেয়েছেন। পরবর্তী ধাপ খুলে গেছে।':'৮০% পাস নম্বর প্রয়োজন। ভুলগুলোর ব্যাখ্যা পড়ে আবার চেষ্টা করুন।');
      if(data.passed) await completeLearningStep('quiz',{score:data.score,answers:payload});
      await loadLearnerData();
    }
    setBusy(false);
  };
  const completeLearningStep = async (stepKey,payload={}) => {
    if(stepKey==='speaking' && dueWeekly && !attempts.some(a=>a.assessment_type==='weekly'&&a.period_key===periodKey('weekly')&&a.passed)) {
      setNotice('পরবর্তী দিন আনলক করার আগে এই সপ্তাহের Weekly Recall Review পাস করুন। Reviews ট্যাবে যান।'); return false;
    }
    if(stepKey==='speaking' && dueMonthly && !attempts.some(a=>a.assessment_type==='monthly'&&a.period_key===monthTarget&&a.passed)) {
      setNotice('পরবর্তী দিন আনলক করার আগে Monthly Recall Review পাস করুন। Reviews ট্যাবে যান।'); return false;
    }
    const {data,error}=await supabase.rpc('lexspeak_complete_step_v2',{
      p_day:activeDay,p_step_key:stepKey,p_payload:payload
    });
    if(error) { setNotice(error.message); return false; }
    setStepProgress(v=>({...v,[activeDay]:Array.from(new Set([...(v[activeDay]||[]),stepKey]))}));
    const stepOrder=['understand','recall','speak','fill','mcq','writing','quiz','speaking'];
    const nextIndex=stepOrder.indexOf(stepKey)+1;
    if(nextIndex<stepOrder.length) setActiveStep(nextIndex);
    else { setActiveStep(stepOrder.length-1); setNotice(`Day ${activeDay} সম্পন্ন। ${activeDay<180?`Day ${activeDay+1} আনলক হয়েছে।`:'১৮০ দিনের কোর্স সম্পন্ন হয়েছে।'}`); }
    await loadLearnerData();
    return true;
  };

  const setManualDayLock = async (locked) => {
    if(!lockUserId || !lockDay || Number(lockDay)<1 || Number(lockDay)>180) { setNotice('Learner এবং Day 1–180 নির্বাচন করুন।'); return; }
    setLockBusy(true);
    const {error}=await supabase.rpc('lexspeak_admin_set_day_lock_v2',{
      p_user_id:lockUserId,p_day:Number(lockDay),p_locked:locked
    });
    if(error) setNotice(error.message);
    else { setNotice(locked?`Day ${lockDay} ম্যানুয়ালি Lock করা হয়েছে।`:`Day ${lockDay} Unlock করা হয়েছে।`); await loadAdminData(); }
    setLockBusy(false);
  };

  const submitReview = async (type) => {
    if([1,2,3,4,5].some(i=>answers[i]===undefined)) { setNotice('Review-এর সব প্রশ্নের উত্তর দিন।'); return; }
    setBusy(true);
    const vals=[1,2,3,4,5].map(i=>Number(answers[i]));
    const days=reviewQuiz.map(q=>Number(q.source_day||0));
    const questionIndexes=reviewQuiz.map(q=>Number(q.source_question_index||0));
    const {data,error}=await supabase.rpc('lexspeak_submit_review_v2',{p_type:type,p_answers:vals,p_days:days,p_question_indexes:questionIndexes});
    if(error) setNotice(error.message);
    else { setQuizResult(data); setNotice(data.passed?'Review passed. পরবর্তী ধাপ/Day এগোতে পারবেন।':'Review pass হয়নি। ভুলগুলোর ব্যাখ্যা পড়ে আবার চেষ্টা করুন।'); await loadLearnerData(); }
    setBusy(false);
  };
  const markTaskDone = async (taskNumber=selectedTask) => {
    const task = tasks.find(t=>t.number===taskNumber);
    const words = transcript.trim().split(/\s+/).filter(Boolean).length;
    const minimum = taskNumber===1 ? 8 : 22;
    if(taskNumber > 2) { setNotice('ঐচ্ছিক অনুশীলন বাধ্যতামূলক Lesson completion-এ গণনা হবে না।'); return; }
    if(words < minimum) { setNotice(`এই কাজটি সম্পন্ন করতে অন্তত ${minimum}টি spoken/transcribed word দিন। শুধু বাটন চাপলে সম্পন্ন হবে না।`); return; }
    if(taskNumber===2 && Object.values(dailySpeakingRubric).reduce((a,v)=>a+Number(v||0),0)<12){setNotice('Speaking Test-এর চারটি rubric-এ নিজেকে ০–৫ নম্বর দিন; মোট অন্তত ১২/২০ প্রয়োজন।');return;}
    const saved=await analyseSpeech(taskNumber); if(!saved) return;
    const {error:rpcError}=await supabase.rpc('lexspeak_mark_task_done',{p_day:activeDay,p_task:taskNumber});
    if(rpcError) setNotice(rpcError.message);
    else { setNotice(`${task?.type || 'Speaking task'} সম্পন্ন হয়েছে।`); if(taskNumber===1){setTranscript('');setFluency(null);setSelectedTask(2);} await loadLearnerData(); }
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
      title:editLesson.title,objective:editLesson.objective,rule_text:`[LEXSPEAK_ADMIN_EDIT] ${editLesson.rule_text}`,updated_at:new Date().toISOString()
    }).eq('day_number',editDay);
    if(error) setNotice(error.message); else { setLessonOverrides(v=>({...v,[editDay]:{title:editLesson.title,objective:editLesson.objective,rule:editLesson.rule_text}})); setNotice('Lesson content updated.'); }
  };
  const unlockAllowed = async (day) => {
    const {data,error}=await supabase.rpc('lexspeak_can_access_day_v2',{p_day:day});
    if(error) { setNotice(error.message); return false; }
    return !!data;
  };
  const chooseLesson = async (day) => {
    const allowed=await unlockAllowed(day);
    if(!allowed) { setNotice('এই Day এখনো আনলক হয়নি অথবা Admin ম্যানুয়ালি Lock করেছেন।'); return; }
    setActiveDay(day); setAnswers({}); setQuizResult(null); setTranscript(''); setSelectedTask(1);
    setDailySpeakingRubric({clarity:0,fluency:0,accuracy:0,taskCompletion:0}); setTab('learn');
    const keys=stepProgress[day]||[];
    const order=['understand','recall','speak','fill','mcq','writing','quiz','speaking'];
    const first=order.findIndex(k=>!keys.includes(k));
    setActiveStep(first<0?order.length-1:first);
  };

  const placementBanks = {
    beginner: [
      {q:'I ___ a law student.',o:['am','is','are'],a:0},
      {q:'She ___ in Dhaka.',o:['live','lives','living'],a:1},
      {q:'___ you ready?',o:['Is','Are','Am'],a:1},
      {q:'I do not ___ coffee.',o:['likes','liking','like'],a:2},
      {q:'There ___ two files on the desk.',o:['is','are','am'],a:1},
      {q:'Yesterday, we ___ the client.',o:['meet','met','meeting'],a:1},
      {q:'Could you ___ that again, please?',o:['repeat','repeats','repeating'],a:0},
      {q:'I am interested ___ English.',o:['on','at','in'],a:2},
      {q:'Which is the polite request?',o:['Give me the file.','Could I have the file, please?','You give file.'],a:1},
      {q:'Choose the correct sentence.',o:['He does not work here.','He do not works here.','He not work here.'],a:0}
    ],
    intermediate: [
      {q:'When I arrived, the meeting ___.',o:['already started','had already started','has already start'],a:1},
      {q:'I have worked here ___ 2022.',o:['for','since','during'],a:1},
      {q:'If I had more time, I ___ another example.',o:['will give','would give','gave'],a:1},
      {q:'The report ___ yesterday.',o:['was submitted','submitted','has submit'],a:0},
      {q:'She asked me where I ___.',o:['live','lived','do live'],a:1},
      {q:'Although the evidence was limited, ___.',o:['we explained the limitation','because we explained','but we explained'],a:0},
      {q:'The proposal depends ___ the available evidence.',o:['of','on','at'],a:1},
      {q:'Which phrase politely qualifies disagreement?',o:['You are completely wrong.','I see your point; however…','That is nonsense.'],a:1},
      {q:'A clear recommendation should include:',o:['a recommendation and a reason','only a strong adjective','unrelated background'],a:0},
      {q:'Which is a suitable follow-up question?',o:['Could you give a specific example?','What?','Why you say?'],a:0},
      {q:'The witness said that she ___ the document.',o:['had seen','has saw','did seen'],a:0},
      {q:'Which sequence is clearest?',o:['Result, first, cause','First, next, finally','Finally, because, first'],a:1}
    ],
    advanced: [
      {q:'A concise oral submission should normally begin with:',o:['a long background story','the issue and the proposition','an unrelated quotation'],a:1},
      {q:'Which phrase appropriately qualifies uncertain evidence?',o:['The evidence proves everything.','On the material presently available…','There is no possible doubt.'],a:1},
      {q:'Which sentence distinguishes a precedent?',o:['The cases are different in every way.','The material facts differ because…','The judge was wrong.'],a:1},
      {q:'Which is the clearest rule-to-fact structure?',o:['Rule, material fact, application, conclusion','Conclusion repeated four times','Facts without a legal issue'],a:0},
      {q:'A professional response to a judicial question should:',o:['ignore the question','answer directly, explain briefly, then return to the submission','repeat the opening statement'],a:1},
      {q:'Which phrase makes a careful concession?',o:['I accept that point; however…','That point is irrelevant.','I refuse to discuss it.'],a:0},
      {q:'Which question is best for a controlled cross-examination?',o:['Tell us everything about your life.','You signed the document on 12 May, correct?','Why are you always careless?'],a:1},
      {q:'Which is the best neutral witness question?',o:['You were dishonest, weren’t you?','What happened after you arrived?','You agree with me, correct?'],a:1},
      {q:'Which phrase states the relief precisely?',o:['Please do something.','For those reasons, I invite the court to grant the application.','This matter is very important.'],a:1},
      {q:'A strong rebuttal should address:',o:['the opponent’s strongest relevant point','the opponent personally','an unrelated weakness'],a:0},
      {q:'Which phrase best signals a distinction?',o:['Not only…, but also…','With respect, I would distinguish…','I do not care.'],a:1},
      {q:'Which is an ethical client assurance?',o:['I guarantee you will win.','I can explain the options and risks, but cannot guarantee an outcome.','The court must agree with us.'],a:1},
      {q:'Which structure supports an impromptu response?',o:['Point, reason, example, point','Adjective, adjective, adjective','Conclusion only'],a:0},
      {q:'Which statement separates fact from opinion?',o:['In my view, the date is verified.','The record shows the date; my inference is…','Everyone knows it happened.'],a:1},
      {q:'When explaining an authority, you should:',o:['state its principle and explain its relevance','read the case name only','claim it decides every issue'],a:0},
      {q:'Which ending is most effective?',o:['Repeat every fact again.','State the precise conclusion or relief sought.','Introduce a new unrelated issue.'],a:1}
    ]
  };
  const placementConfig = {
    beginner:{label:'Beginner',marks:50,pass:42,minWritten:30,minSpeaking:10,minutes:25,startDay:1},
    intermediate:{label:'Intermediate',marks:60,pass:56,minWritten:42,minSpeaking:14,minutes:30,startDay:61},
    advanced:{label:'Advanced',marks:80,pass:75,minWritten:60,minSpeaking:15,minutes:40,startDay:121}
  };
  const submitPlacement = async () => {
    const bank=placementBanks[placementLevel];
    if(Object.keys(placementAnswers).length!==bank.length || !placementSpeaking.trim()) {
      setNotice('সব প্রশ্নের উত্তর এবং Speaking response পূরণ করুন।'); return;
    }
    const mcq=bank.reduce((sum,q,i)=>sum+(Number(placementAnswers[i])===q.a?1:0),0);
    const written=Math.round(mcq/bank.length*placementConfig[placementLevel].marks);
    const words=placementSpeaking.trim().split(/\s+/).filter(Boolean).length;
    const cfg=placementConfig[placementLevel];
    const minimumWords=placementLevel==='beginner'?30:placementLevel==='intermediate'?60:100;
    if(words<minimumWords){setNotice(`Speaking sample-এ অন্তত ${minimumWords}টি English word প্রয়োজন।`);return;}
    const speakingRubric=Object.values(placementSpeakingScores).reduce((sum,v)=>sum+Number(v||0),0);
    const total=written+speakingRubric;
    const threshold=cfg.pass;
    const passed=total>=threshold && written>=cfg.minWritten && speakingRubric>=cfg.minSpeaking;
    const startDay=passed?placementConfig[placementLevel].startDay:1;
    const {error}=await supabase.auth.updateUser({data:{
      lexspeak_placement_level:passed?placementLevel:'beginner',
      lexspeak_start_day:startDay,
      lexspeak_placement_score:total,
      lexspeak_placement_at:new Date().toISOString()
    }});
    if(error) { setNotice(error.message); return; }
    setPlacementResult({written,speakingRubric,total,passed,startDay,threshold,words});
    if(passed){await supabase.rpc('lexspeak_initialize_path_v2');await loadLearnerData();setActiveDay(startDay);setAnswers({});setQuizResult(null);setActiveStep(0);} setNotice(passed?'Placement result saved. আপনার recommended pathway নির্ধারিত হয়েছে।':'এই পরীক্ষার pass mark হয়নি। Beginner pathway দিয়ে শুরু করার পর আবার পরীক্ষা দিতে পারবেন।');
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
          {[['learn','My Learning',BookOpen],['practice','Speaking Lab',Mic],['review','Reviews',CalendarDays],['vocabulary','Vocabulary',BookMarked],['placement','Placement Test',Shield],...(isAdmin?[['admin','Admin Dashboard',Shield]]:[])].map(([id,label,Icon])=><button key={id} onClick={()=>{if(id==='practice'&&!(stepProgress[activeDay]||[]).includes('quiz')){setNotice('প্রথমে আজকের বাধ্যতামূলক ধাপগুলো এবং Quiz সম্পন্ন করুন। তারপর Speaking Studio খুলবে।');return;}setTab(id);}} className={cx('flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold',tab===id?'bg-slate-900 text-white shadow':'bg-white border text-slate-600')}><Icon size={17}/>{label}</button>)}
        </div>
        {notice&&<div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 p-3 flex justify-between gap-3 text-sm">{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
        {tab==='learn'&&<div className="lexspeak-learning-layout">
          <details className="lexspeak-course-mobile">
            <summary><span><b>আপনার Course Path</b><small>{doneCount}/180 lessons · Day {activeDay}</small></span><span className="lexspeak-mobile-progress">{Math.round(doneCount/180*100)}%</span></summary>
            <div className="lexspeak-mobile-course-body">
              {TRACKS.map(track=><section key={track.id} className="mb-4">
                <p className="text-xs uppercase tracking-wide font-bold text-slate-500 mb-2">{track.label} · Day {track.startDay}–{track.endDay}</p>
                <div className="grid grid-cols-8 gap-1">{LESSONS.filter(l=>l.day>=track.startDay&&l.day<=track.endDay).map(l=>{
                  const passed=progress[l.day]?.passed;
                  const startDay=Number(session?.user?.user_metadata?.lexspeak_start_day||1);
                  const locked=(dayUnlocks[l.day]?.manually_locked===true)||(!passed&&l.day>=startDay&&!dayUnlocks[l.day]?.unlocked);
                  return <button key={l.day} onClick={()=>chooseLesson(l.day)} className={cx('lexspeak-day-button',passed?'is-passed':l.day===activeDay?'is-active':locked?'is-locked':'is-open')}>{passed?<Check size={13}/>:locked?<Lock size={12}/>:l.day}</button>;
                })}</div>
              </section>)}
            </div>
          </details>
          <aside className="lexspeak-course-sidebar">
            <div className="flex justify-between items-center"><h2 className="font-bold">Your Course</h2><span className="text-xs text-slate-500">{doneCount}/180</span></div>
            <div className="h-2 bg-slate-100 rounded-full my-3 overflow-hidden"><div className="h-full bg-amber-400" style={{width:`${doneCount/180*100}%`}}/></div>
            {TRACKS.map(track=><div key={track.id} className="mb-5">
              <p className="text-xs uppercase tracking-wider font-bold text-slate-400 mb-1">{track.label} · {track.startDay}–{track.endDay}</p>
              <p className="text-xs text-slate-500 mb-2">{track.title}</p>
              <div className="grid grid-cols-5 gap-1">{LESSONS.filter(l=>l.day>=track.startDay&&l.day<=track.endDay).map(l=>{
                const passed=progress[l.day]?.passed;
                const startDay=Number(session?.user?.user_metadata?.lexspeak_start_day||1);
                const exempt=l.day<startDay;
                const locked=(dayUnlocks[l.day]?.manually_locked===true)||(!passed&&!exempt&&!dayUnlocks[l.day]?.unlocked);
                return <button key={l.day} onClick={()=>chooseLesson(l.day)} title={`Day ${l.day}: ${l.title}`} className={cx('lexspeak-day-button',passed?'is-passed':exempt?'is-exempt':l.day===activeDay?'is-active':locked?'is-locked':'is-open')}>{passed?<Check size={13}/>:exempt?<span>✓</span>:locked?<Lock size={12}/>:l.day}</button>;
              })}</div>
            </div>)}
          </aside>
          <main className="lexspeak-lesson-main space-y-5">
            <section className="lexspeak-lesson-hero">
              <div className="text-amber-300 text-xs font-bold tracking-[.18em]">{lesson.level.toUpperCase()} · DAY {lesson.day} / 180</div>
              <h1 className="text-2xl md:text-3xl font-bold mt-2">{lesson.title}</h1>
              <p className="text-slate-200 mt-2 leading-7">{lesson.objective}</p>
              <div className="flex gap-2 mt-4 flex-wrap"><span className="lexspeak-hero-pill">{lesson.focus}</span><span className="lexspeak-hero-pill">{progress[activeDay]?.passed?'Rule quiz passed':'Rule quiz · 80% required'}</span><span className="lexspeak-hero-pill">Speaking {Math.min(2,Number(progress[activeDay]?.speaking_tasks_done||0))}/2</span></div>
            </section>
            <LessonStepFlow
              lesson={lesson}
              previousLesson={activeDay>1?LESSONS[activeDay-2]:null}
              activeStep={activeStep}
              setActiveStep={setActiveStep}
              completedSteps={stepProgress[activeDay]||[]}
              onCompleteStep={completeLearningStep}
              onSpeak={speak}
              onStartSpeech={()=>{setTranscript('');startRecognition();}}
              onStopSpeech={stopRecognition}
              speechTranscript={transcript}
              setSpeechTranscript={setTranscript}
              dailyQuiz={dailyQuiz}
              answers={answers}
              setAnswers={setAnswers}
              quizResult={quizResult}
              clearQuizResult={()=>setQuizResult(null)}
              submitDailyQuiz={submitDailyQuiz}
              busy={busy}
              speakingTasksDone={Number(progress[activeDay]?.speaking_tasks_done||0)}
              onOpenSpeaking={()=>{setSelectedTask(1);setTab('practice');}}
            />
          </main>
        </div>}
        {tab==='placement'&&<section className="lexspeak-placement-page">
          <div className="lexspeak-lesson-hero"><span className="text-amber-300 text-xs font-bold tracking-widest">LEXSpeak · ENTRY ASSESSMENT</span><h1 className="text-3xl font-bold mt-2">আপনার উপযুক্ত Level নির্ধারণ করুন</h1><p className="text-slate-200 mt-2">Beginner থেকে শুরু করা বাধ্যতামূলক নয়। আগে নিজের বর্তমান দক্ষতার সঙ্গে মিলিয়ে একটি Placement Test দিন।</p></div>
          <div className="lexspeak-placement-card">
            <label className="font-bold">কোন স্তরের পরীক্ষা দেবেন?</label>
            <div className="grid sm:grid-cols-3 gap-2 mt-3">{Object.entries(placementConfig).map(([key,v])=><button key={key} onClick={()=>{setPlacementLevel(key);setPlacementAnswers({});setPlacementSpeakingScores({clarity:0,fluency:0,accuracy:0,interaction:0});setPlacementResult(null);}} className={cx('lexspeak-placement-level',placementLevel===key?'is-selected':'')}><b>{v.label}</b><span>{v.marks} written marks</span><small>{v.minutes} minutes</small></button>)}</div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">Pass mark: <b>{placementConfig[placementLevel].pass}/{placementConfig[placementLevel].marks+20}</b> (written test + 4-part self-rated speaking rubric)</div>
            {placementBanks[placementLevel].map((q,i)=><div key={i} className="py-3 border-b"><p className="font-semibold">{i+1}. {q.q}</p><div className="grid sm:grid-cols-3 gap-2 mt-2">{q.o.map((o,j)=><button key={j} onClick={()=>{setPlacementAnswers(a=>({...a,[i]:j}));setPlacementResult(null);}} className={cx('lexspeak-answer text-left p-3 rounded-lg border',placementAnswers[i]===j?'is-selected':'')}>{String.fromCharCode(65+j)}. {o}</button>)}</div></div>)}
            <div className="mt-4"><label className="font-bold">Speaking sample · 60–90 seconds</label><p className="text-sm text-slate-500 mt-1">নিজের অভিজ্ঞতা, মতামত বা পেশাগত বিষয় নিয়ে ইংরেজিতে লিখিত Transcript দিন। সম্ভব হলে মাইক্রোফোনে বলে Transcript তৈরি করুন।</p><textarea value={placementSpeaking} onChange={e=>{setPlacementSpeaking(e.target.value);setPlacementResult(null);}} rows={5} className="w-full border rounded-xl p-3 mt-2" placeholder="Type or dictate your English speaking response…"/>
              <div className="grid sm:grid-cols-2 gap-3 mt-3">{[['clarity','Clarity · বক্তব্য কতটা পরিষ্কার'],['fluency','Fluency · কতটা সাবলীল'],['accuracy','Accuracy · বাক্য কতটা সঠিক'],['interaction','Interaction · প্রশ্নের উত্তর ও প্রসঙ্গ']].map(([key,label])=><label key={key} className="text-sm font-semibold">{label}<select value={placementSpeakingScores[key]} onChange={e=>setPlacementSpeakingScores(v=>({...v,[key]:Number(e.target.value)}))} className="block w-full border rounded-lg p-2 mt-1">{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>)}</div>
              <p className="text-xs text-slate-500 mt-2">এই ২০ নম্বর শিক্ষার্থীর নিজের rubric rating। Advanced placement চূড়ান্ত করতে পরে live oral assessment/পরীক্ষকের যাচাই প্রয়োজন।</p></div>
            <button onClick={submitPlacement} className="lexspeak-primary-button mt-4">পরীক্ষা জমা দিন ও ফলাফল দেখুন</button>
            {placementResult&&<div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 p-4"><b>{placementResult.passed?'পরীক্ষায় উত্তীর্ণ':'এই স্তরের pass mark হয়নি'}</b><p className="text-sm mt-1">Written: {placementResult.written} · Speaking indicator: {placementResult.speakingRubric}/20 · Total: {placementResult.total} · Required: {placementResult.threshold}</p><p className="text-sm mt-2">{placementResult.passed?`Recommended start: Day ${placementResult.startDay}. Speaking অংশটি আপনার self-assessment; এটি স্বাধীন পরীক্ষকের মূল্যায়ন বা CEFR certification নয়।`:'Beginner pathway দিয়ে শুরু করে পরে আবার পরীক্ষা দিন।'}</p>{placementResult.passed&&<button onClick={()=>{setActiveDay(placementResult.startDay);setTab('learn');}} className="lexspeak-primary-button mt-3">প্রস্তাবিত Level শুরু করুন</button>}</div>}
          </div>
        </section>}
        {tab==='practice'&&<div className="lexspeak-speaking-studio">
          <section className="lexspeak-speaking-header"><div><span className="lexspeak-step-label">DAY {activeDay} · {lesson.level.toUpperCase()}</span><h1 className="text-2xl md:text-3xl font-bold mt-1">Speaking Studio</h1><p className="text-slate-600 mt-2">আজকের Lesson: <b>{lesson.title}</b>। এই Studio-তে অন্য কোনো দিনের বা অন্য বিষয়ের Prompt থাকবে না।</p></div><div className="lexspeak-speaking-progress"><b>{Math.min(2,Number(progress[activeDay]?.speaking_tasks_done||0))}/2</b><span>Mandatory tasks</span></div></section>
          <div className="lexspeak-speaking-grid">
            <section className="lexspeak-speaking-card">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><span className="lexspeak-step-label">MANDATORY 01</span><h2 className="text-xl font-bold mt-1">Warm-up</h2></div><span className="lexspeak-required-pill">Required · 1–2 min</span></div>
              <p className="text-slate-700 leading-7 mt-3">{lesson.warmup}</p>
              <div className="lexspeak-target-note"><b>আজকের ভাষা ব্যবহার করুন</b><p>{lesson.chunks?.join(' · ')}</p></div>
              <div className="lexspeak-audio-actions"><button onClick={()=>speak(lesson.examples.join(' '))} className="lexspeak-secondary-button"><Volume2 size={17}/> Model শুনুন</button><button onPointerDown={startRecognition} onPointerUp={stopRecognition} onPointerLeave={()=>{if(recording) stopRecognition();}} className={cx('lexspeak-record-button',recording?'is-recording':'')}><Mic size={17}/>{recording?'বলুন…':'Hold to speak'}</button><button onClick={startRecorder} className="lexspeak-secondary-button"><MicOff size={17}/> Record audio</button><button onClick={stopRecorder} className="lexspeak-secondary-button">Stop</button></div>
              <p className="text-xs text-slate-500 mt-2">{speechStatus}</p>
              <textarea value={transcript} onChange={e=>setTranscript(e.target.value)} rows={4} className="lexspeak-transcript mt-3" placeholder="আপনার বলা ইংরেজি এখানে Transcript হিসেবে আসবে। চাইলে নিজেও লিখতে পারেন।"/>
              <div className="flex flex-wrap gap-2 mt-3"><button onClick={()=>analyseSpeech(1)} className="lexspeak-success-button">Analyse & Save</button><button onClick={()=>{setTranscript('');setFluency(null);}} className="lexspeak-secondary-button"><RotateCcw size={16}/> আবার বলুন</button><button onClick={()=>markTaskDone(1)} disabled={Number(progress[activeDay]?.speaking_tasks_done||0)>=1} className="lexspeak-primary-button">{Number(progress[activeDay]?.speaking_tasks_done||0)>=1?'Warm-up completed':'Warm-up সম্পন্ন করুন'}</button></div>
              {fluency&&<div className="lexspeak-feedback"><b>Practice indicator: {fluency.fluency}/100</b><p>{fluency.wordCount} words · {fluency.uniqueWords} unique words · {fluency.fillerCount} fillers</p><small>এটি Transcript-ভিত্তিক অনুশীলন সূচক; উচ্চারণের স্বয়ংক্রিয় নির্ভুল মূল্যায়ন নয়।</small></div>}
              <audio ref={audioRef} controls className="w-full mt-3"/>
            </section>
            <section className="lexspeak-speaking-card">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><span className="lexspeak-step-label">MANDATORY 02</span><h2 className="text-xl font-bold mt-1">Speaking Test</h2></div><span className="lexspeak-required-pill">Required · 60–120 sec</span></div>
              <p className="text-slate-700 leading-7 mt-3">{lesson.speakingTest}</p>
              <div className="lexspeak-test-rubric"><b>নিজের বক্তব্য যাচাই করুন</b><ul><li>আজকের target pattern অন্তত ২ বার ব্যবহার করেছি।</li><li>বিষয় থেকে সরে যাইনি এবং পূর্ণ বাক্য বলেছি।</li><li>একটি কারণ, উদাহরণ বা প্রাসঙ্গিক তথ্য দিয়েছি।</li><li>শেষে বক্তব্যটি পরিষ্কারভাবে শেষ করেছি।</li></ul></div>
              <div className="grid sm:grid-cols-2 gap-3 mt-3">{[['clarity','Clarity'],['fluency','Fluency'],['accuracy','Accuracy'],['taskCompletion','আজকের Task সম্পন্ন']].map(([key,label])=><label key={key} className="text-sm font-semibold">{label} · ০–৫<select value={dailySpeakingRubric[key]} onChange={e=>setDailySpeakingRubric(v=>({...v,[key]:Number(e.target.value)}))} className="block w-full border rounded-lg p-2 mt-1 bg-white">{[0,1,2,3,4,5].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>)}</div>
              <p className="text-xs text-slate-500 mt-2">Self-assessment rubric; এটি স্বয়ংক্রিয় pronunciation বা examiner score নয়।</p>
              <div className="lexspeak-audio-actions"><button onClick={()=>speak(lesson.speakingTest)} className="lexspeak-secondary-button"><Volume2 size={17}/> Test instruction শুনুন</button><button onPointerDown={startRecognition} onPointerUp={stopRecognition} onPointerLeave={()=>{if(recording) stopRecognition();}} className={cx('lexspeak-record-button',recording?'is-recording':'')}><Mic size={17}/>{recording?'বলুন…':'Hold to speak'}</button></div>
              <textarea value={transcript} onChange={e=>setTranscript(e.target.value)} rows={5} className="lexspeak-transcript mt-3" placeholder="আপনার Speaking Test-এর বক্তব্য লিখুন বা Speech Recognition দিয়ে বলুন…"/>
              <div className="flex flex-wrap gap-2 mt-3"><button onClick={()=>analyseSpeech(2)} className="lexspeak-success-button">Analyse & Save</button><button onClick={()=>markTaskDone(2)} disabled={Number(progress[activeDay]?.speaking_tasks_done||0)<1||Number(progress[activeDay]?.speaking_tasks_done||0)>=2} className="lexspeak-primary-button">{Number(progress[activeDay]?.speaking_tasks_done||0)>=2?'Speaking Test completed':Number(progress[activeDay]?.speaking_tasks_done||0)<1?'আগে Warm-up সম্পন্ন করুন':'Speaking Test জমা দিন'}</button></div>
              <p className="text-xs text-slate-500 mt-2">Speaking Test-এর জন্য অন্তত ২২টি transcript word প্রয়োজন। Transcript length fluency practice indicator; একে উচ্চারণ বা CEFR score হিসেবে দেখানো হবে না।</p>
            </section>
          </div>
          <section className="lexspeak-speaking-cta">
            <div><span className="lexspeak-step-label">FINAL MASTERY CHECK</span><h3 className="font-bold mt-1">আজকের Speaking ধাপ সম্পন্ন করুন</h3><p className="text-sm text-slate-600 mt-1">Warm-up ও Speaking Test—দুটিই সম্পন্ন হলে Day Complete করতে পারবেন।</p></div>
            <button onClick={async()=>{const ok=await completeLearningStep('speaking',{tasksCompleted:2});if(ok)setTab('learn');}} disabled={Number(progress[activeDay]?.speaking_tasks_done||0)<2} className="lexspeak-primary-button">Day Complete <Check size={16}/></button>
          </section>
          <section className="lexspeak-optional-card"><div><span className="lexspeak-step-label">OPTIONAL · SAME LESSON ONLY</span><h3 className="font-bold text-lg mt-1">আরও অনুশীলন করতে চান?</h3><p className="text-sm text-slate-600">সবগুলোই আজকের একই বিষয়কে ঘিরে। এগুলো বাধ্যতামূলক নয়।</p></div><div className="grid md:grid-cols-3 gap-2 mt-3">{tasks.filter(t=>t.number>2).map(t=><button key={t.number} onClick={()=>{setSelectedTask(t.number);setTranscript('');setNotice(t.prompt);}} className="lexspeak-optional-task"><b>{t.type}</b><span>{t.prompt}</span></button>)}</div></section>
        </div>}
        {tab==='review'&&<div className="grid md:grid-cols-2 gap-5">
          <section className="bg-white border rounded-2xl p-5">
            <h2 className="text-xl font-bold">Review Centre</h2>
            <p className="text-sm text-slate-500 mt-1">Weekly review প্রতি রবিবার এবং Monthly review মাসের শেষ দিনে বাধ্যতামূলক। মিস হলে review due থাকবে। Pass mark 80%।</p>
            <div className="mt-4 space-y-3">
              <div className="border rounded-xl p-4 bg-blue-50/60"><b>Weekly Review · Sunday</b><p className="text-sm text-slate-500">{dueWeekly?'Due now':'Not due / already passed'}</p><button disabled={!dueWeekly} onClick={()=>{setReviewType('weekly');setAnswers({});setQuizResult(null);}} className="mt-2 lexspk-review-button">Weekly review শুরু করুন</button></div>
              <div className="border rounded-xl p-4 bg-violet-50/60"><b>Monthly Review · Last day of month</b><p className="text-sm text-slate-500">{dueMonthly?'Due now':'Not due / already passed'}</p><button disabled={!dueMonthly} onClick={()=>{setReviewType('monthly');setAnswers({});setQuizResult(null);}} className="mt-2 lexspk-review-button">Monthly review শুরু করুন</button></div>
            </div>
          </section>
          <section className="bg-white border rounded-2xl p-5">
            <div className="flex justify-between gap-2 items-center flex-wrap"><div><h3 className="font-bold">Review Quiz</h3><p className="text-xs text-slate-500 mt-1">{reviewType==='weekly'?'সাম্প্রতিক ৭ দিনের পাঠ':'সাম্প্রতিক ৩০ দিনের পাঠ'} থেকে প্রশ্ন</p></div><span className="text-xs font-bold rounded-full bg-amber-100 text-amber-900 px-3 py-1">{reviewType==='weekly'?'Weekly':'Monthly'} · 80%</span></div>
            {reviewQuiz.map((q,i)=><div key={i} className="border-b py-3"><p className="text-sm font-medium">{i+1}. {q.q}</p><div className="grid gap-1 mt-2">{q.options.map((o,j)=><button key={j} onClick={()=>setAnswers(a=>({...a,[i+1]:j}))} className={cx('text-left text-sm p-3 rounded-lg border',answers[i+1]===j?'bg-amber-50 border-amber-400':'')}>{String.fromCharCode(65+j)}. {o}</button>)}</div></div>)}
            <button disabled={busy||(reviewType==='weekly'?!dueWeekly:!dueMonthly)} onClick={()=>submitReview(reviewType)} className="lexspeak-primary-button mt-4">Review জমা দিন</button>
            {quizResult&&<p className="mt-3 text-sm font-bold">{quizResult.score}% · {quizResult.passed?'Review passed':'আবার চেষ্টা করুন'}</p>}
          </section>
        </div>}
        {tab==='vocabulary'&&<div className="bg-white border rounded-2xl p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Contextual Vocabulary</h2><p className="text-sm text-slate-500">শব্দ, Word Family, অর্থ এবং বাস্তব বাক্যে ব্যবহার</p></div><input value={vocabQuery} onChange={e=>setVocabQuery(e.target.value)} placeholder="Search vocabulary…" className="border rounded-lg p-2"/></div><div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">{vocab.filter(v=>`${v.headword} ${v.simple_meaning} ${v.context_area}`.toLowerCase().includes(vocabQuery.toLowerCase())).map(v=><article key={v.id} className="border rounded-xl p-4"><b>{v.headword}</b><span className="text-xs text-amber-700 ml-2">{v.part_of_speech}</span><p className="text-sm mt-1">{v.simple_meaning}</p><p className="text-xs text-slate-500 mt-2">{(v.word_family||[]).join(' · ')}</p><p className="text-sm italic mt-2">“{v.context_sentence}”</p><div className="flex flex-wrap items-center gap-2 mt-3"><button onClick={()=>speak(v.headword)} className="text-amber-700 text-xs">Listen</button><span className="text-[10px] text-slate-400">Recall rating:</span>{[1,3,5].map(r=><button key={r} onClick={()=>reviewVocabulary(v.id,r)} className="border rounded px-2 py-1 text-[10px]">{r===1?'Again':r===3?'Good':'Easy'}</button>)}<span className="text-[10px] text-emerald-700">{vocabProgress[v.id]?.familiarity?`Level ${vocabProgress[v.id].familiarity}`:''}</span></div></article>)}</div>{vocab.length===0&&<p className="text-sm text-slate-500 mt-5">Vocabulary entries Admin যোগ করলে এখানে দেখা যাবে।</p>}</div>}
        {tab==='admin'&&isAdmin&&<div className="space-y-5">
          <div className="grid sm:grid-cols-4 gap-3">{[['Learners',totalLearners,Users],['Lessons passed',adminProgress.filter(p=>p.passed).length,BookOpen],['Speaking submissions',adminSpeaking.length,Mic],['Role-play records',adminRoleplays.length,MessageCircle],['Review attempts',adminAttempts.length,CalendarDays],['Attendance records',adminAttendance.length,CalendarDays],['Vocabulary',vocab.length,BookMarked]].map(([label,val,Icon])=><div key={label} className="bg-white border rounded-2xl p-4"><Icon className="text-amber-600"/><p className="text-2xl font-bold mt-2">{val}</p><p className="text-xs text-slate-500">{label}</p></div>)}</div>
          <section className="ls-admin-lock-panel">
            <div><span className="ls-eyebrow">ADMIN CONTROL</span><h2 className="text-xl font-bold mt-1">Learner Day Lock / Unlock</h2><p className="text-sm text-slate-500 mt-1">একজন নির্দিষ্ট শিক্ষার্থীর নির্দিষ্ট Day ম্যানুয়ালি Lock বা Unlock করুন।</p></div>
            <div className="grid md:grid-cols-[1fr_150px_auto_auto] gap-3 mt-4">
              <select value={lockUserId} onChange={e=>setLockUserId(e.target.value)} className="ls-select"><option value="">শিক্ষার্থী নির্বাচন করুন</option>{adminProfiles.map(p=><option key={p.user_id} value={p.user_id}>{p.display_name||p.email} · {p.email}</option>)}</select>
              <input type="number" min="1" max="180" value={lockDay} onChange={e=>setLockDay(e.target.value)} className="ls-input" aria-label="Day number"/>
              <button disabled={lockBusy||!lockUserId} onClick={()=>setManualDayLock(true)} className="ls-danger-button">ম্যানুয়ালি Lock</button>
              <button disabled={lockBusy||!lockUserId} onClick={()=>setManualDayLock(false)} className="ls-primary">Unlock</button>
            </div>
          </section>
          <section className="bg-white border rounded-2xl p-5"><div className="flex justify-between flex-wrap gap-3"><h2 className="text-xl font-bold">Learner Performance</h2><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search learners…" className="border rounded-lg p-2"/></div><div className="overflow-x-auto mt-4"><table className="w-full text-sm"><thead><tr className="text-left border-b"><th className="p-2">Learner</th><th className="p-2">Lessons</th><th className="p-2">Progress</th><th className="p-2">Attendance</th><th className="p-2">Avg quiz</th><th className="p-2">Speaking</th><th className="p-2">Reviews passed</th></tr></thead><tbody>{filteredProfiles.map(p=>{const rows=adminProgress.filter(x=>x.user_id===p.user_id);const passed=rows.filter(x=>x.passed).length;const avg=rows.length?Math.round(rows.reduce((s,x)=>s+(x.quiz_score||0),0)/rows.length):0;const speaking=adminSpeaking.filter(x=>x.user_id===p.user_id).length;const reviews=adminAttempts.filter(x=>x.user_id===p.user_id&&x.passed).length;return <tr key={p.user_id} className="border-b"><td className="p-2"><b>{p.display_name||'Learner'}</b><p className="text-xs text-slate-500">{p.email}</p></td><td className="p-2">{passed}/180</td><td className="p-2"><div className="h-2 bg-slate-100 rounded w-24"><div className="h-2 bg-emerald-500 rounded" style={{width:`${passed/180*100}%`}}/></div></td><td className="p-2">{adminAttendance.filter(x=>x.user_id===p.user_id).length} days</td><td className="p-2">{avg}%</td><td className="p-2">{speaking}</td><td className="p-2">{reviews}</td></tr>})}</tbody></table></div></section>
          <div className="grid lg:grid-cols-2 gap-5"><section className="bg-white border rounded-2xl p-5"><h3 className="font-bold mb-3">Add Vocabulary</h3><form onSubmit={saveVocab} className="space-y-2">{[['headword','Word'],['part_of_speech','Part of speech'],['simple_meaning','Simple meaning'],['word_family','Word family (comma separated)'],['context_sentence','Context sentence'],['context_area','Context area']].map(([k,label])=><input key={k} required className="w-full border rounded-lg p-2" placeholder={label} value={vocabForm[k]} onChange={e=>setVocabForm(v=>({...v,[k]:e.target.value}))}/>)}<select value={vocabForm.level} onChange={e=>setVocabForm(v=>({...v,level:e.target.value}))} className="w-full border rounded-lg p-2"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select><button className="bg-slate-900 text-white px-4 py-2 rounded-lg">Save vocabulary</button></form></section>
          <section className="bg-white border rounded-2xl p-5"><h3 className="font-bold mb-3">Edit Course Lesson</h3><select value={editDay} onChange={e=>{const d=Number(e.target.value);setEditDay(d);const l={...LESSONS[d-1],...(lessonOverrides[d]||{})};setEditLesson({title:l.title,objective:l.objective,rule_text:l.rule});}} className="w-full border rounded-lg p-2 mb-2">{LESSONS.map(l=><option key={l.day} value={l.day}>Day {l.day} · {l.title}</option>)}</select><form onSubmit={saveLesson} className="space-y-2"><input className="w-full border rounded-lg p-2" value={editLesson?.title||LESSONS[editDay-1].title} onChange={e=>setEditLesson(v=>({...v,title:e.target.value}))}/><textarea rows="2" className="w-full border rounded-lg p-2" value={editLesson?.objective||LESSONS[editDay-1].objective} onChange={e=>setEditLesson(v=>({...v,objective:e.target.value}))}/><textarea rows="4" className="w-full border rounded-lg p-2" value={editLesson?.rule_text||LESSONS[editDay-1].rule} onChange={e=>setEditLesson(v=>({...v,rule_text:e.target.value}))}/><button className="bg-slate-900 text-white px-4 py-2 rounded-lg">Update lesson</button></form></section></div>
        </div>}
      </div>
    </div>
  );
}
