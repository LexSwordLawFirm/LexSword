'use client';
import { useEffect, useState, useRef } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);
const bnToEnMap: Record<string, string> = { 'ক': 'option_a', 'খ': 'option_b', 'গ': 'option_c', 'ঘ': 'option_d' };

export default function BjsLiveNationalTest() {
  const [examState, setExamState] = useState<'loading' | 'waiting' | 'guidelines' | 'active' | 'result' | 'leaderboard'>('loading');
  const [questions, setQuestions] = useState<any[]>([]);
  const [userPlan, setUserPlan] = useState('Free');
  
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const selectedAnswersRef = useRef<Record<string, string>>({});
  
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [countdown, setCountdown] = useState<string>('');
  
  const [liveSettings, setLiveSettings] = useState({ start: new Date(), end: new Date(), type: 'full', count: 100 });
  const [score, setScore] = useState({ total: 0, obtained: 0, correct: 0, wrong: 0, skipped: 0, timeTaken: 0, attempted: 0 });

  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  
  const [isExamOngoing, setIsExamOngoing] = useState(false);
  const [liveParticipantCount, setLiveParticipantCount] = useState(0);

  useEffect(() => {
    async function initLiveExam() {
      try {
        const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
        const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
        const token = localStorage.getItem('lexamgo_token');
        const userId = localStorage.getItem('lexamgo_userid');

        if (!token) { window.location.href = '/lexexam/login'; return; }

        const profileRes = await fetch(`${rawUrl.trim()}/rest/v1/profiles?id=eq.${userId}`, { headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }});
        const profileData = await profileRes.json();
        const plan = profileData[0]?.plan_name || 'Free';
        setUserPlan(plan);

        if (plan === 'Free') { setExamState('guidelines'); return; }

        let allFetchedData: any[] = [];
        const limit = 1000;

        // ১. BJS টেবিল থেকে প্রশ্ন ফেচ করা
        let bjsOffset = 0;
        let keepBjsFetching = true;
        while (keepBjsFetching) {
          const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/bjs_questions?select=*&limit=${limit}&offset=${bjsOffset}`, { headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }});
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            allFetchedData = [...allFetchedData, ...data];
            if (data.length < limit) keepBjsFetching = false;
            else bjsOffset += limit;
          } else { keepBjsFetching = false; }
        }

        // ২. বার কাউন্সিল টেবিল থেকে প্রশ্ন ফেচ করা
        let bcOffset = 0;
        let keepBcFetching = true;
        while (keepBcFetching) {
          const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/questions?select=*&limit=${limit}&offset=${bcOffset}`, { headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }});
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            allFetchedData = [...allFetchedData, ...data];
            if (data.length < limit) keepBcFetching = false;
            else bcOffset += limit;
          } else { keepBcFetching = false; }
        }
        
        const nonTheoryData = allFetchedData.filter((q: any) => !q.is_theory);
        
        const processedData = nonTheoryData.map((q: any) => {
          let cAns = q.correct_answer ? q.correct_answer.toString().trim().toLowerCase() : '';
          let correctKey = ['option_a', 'option_b', 'option_c', 'option_d'].find(k => q[k] && q[k].toString().trim().toLowerCase() === cAns) || cAns;
          if (['ক', 'খ', 'গ', 'ঘ'].includes(cAns)) correctKey = bnToEnMap[cAns as string] || 'unknown';
          if (['a', 'b', 'c', 'd'].includes(cAns)) correctKey = `option_${cAns}`;
          return { ...q, correctKey, cleanQuestion: q.question ? q.question.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '') : '' };
        });

        const settingsRes = await fetch(`${rawUrl.trim()}/rest/v1/live_exam_settings?id=eq.1`, { headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }});
        const settingsData = await settingsRes.json();
        
        const now = new Date();
        const nowTime = now.getTime();
        
        let sTime = new Date(); sTime.setHours(22, 0, 0, 0);
        let eTime = new Date(); eTime.setHours(23, 0, 0, 0);
        let eType = 'full';
        let eCount = 100;

        let useAdmin = false;
        if (settingsData && settingsData.length > 0) {
          const adminStart = new Date(settingsData[0].start_time);
          const adminEnd = new Date(settingsData[0].end_time);
          if (nowTime <= adminEnd.getTime() + (3 * 60 * 60 * 1000)) {
            sTime = adminStart;
            eTime = adminEnd;
            eType = settingsData[0].exam_type || 'full';
            eCount = settingsData[0].question_count || 100;
            useAdmin = true;
          }
        }

        if (!useAdmin) {
          if (nowTime > eTime.getTime() + (3 * 60 * 60 * 1000)) {
            sTime.setDate(sTime.getDate() + 1);
            eTime.setDate(eTime.getDate() + 1);
          }
        }

        setLiveSettings({ start: sTime, end: eTime, type: eType, count: eCount });

        let finalQuestions: any[] = [];
        
        if (eType === 'full') {
          // --- BJS এর জন্য স্পেশাল সিলেকশন লজিক (৬০ আইন, ৪০ সাধারণ) ---
          const generalKeywords = ['বাংলা', 'ইংরেজি', 'english', 'গণিত', 'math', 'বিজ্ঞান', 'science', 'সাধারণ জ্ঞান', 'বাংলাদেশ', 'আন্তর্জাতিক', 'দৈনন্দিন', 'সাধারণ'];
          
          const isGeneral = (subjectName: string) => {
             if (!subjectName) return false;
             const lower = subjectName.toLowerCase();
             return generalKeywords.some(k => lower.includes(k));
          };

          let shuffledDB = [...processedData].sort(() => 0.5 - Math.random());
          const lawQs = shuffledDB.filter(q => !isGeneral(q.subject));
          const genQs = shuffledDB.filter(q => isGeneral(q.subject));

          const lawCount = 60;
          const genCount = 40;

          const selectedLaw = lawQs.slice(0, lawCount);
          const selectedGen = genQs.slice(0, genCount);

          finalQuestions = [...selectedLaw, ...selectedGen];

          if (finalQuestions.length < eCount) {
             const usedIds = new Set(finalQuestions.map((q: any) => q.id));
             const remaining = shuffledDB.filter((q: any) => !usedIds.has(q.id));
             const deficit = eCount - finalQuestions.length;
             finalQuestions = [...finalQuestions, ...remaining.slice(0, deficit)];
          }
        } else {
          const subjectQs = processedData.filter((q: any) => q.subject === eType);
          finalQuestions = subjectQs.sort(() => 0.5 - Math.random()).slice(0, eCount);
          if (finalQuestions.length === 0) finalQuestions = processedData.sort(() => 0.5 - Math.random()).slice(0, eCount);
        }

        setQuestions(finalQuestions.sort(() => 0.5 - Math.random()));

        const lastSubmitted = localStorage.getItem('lexamgo_bjs_live_submitted');
        
        if (lastSubmitted === sTime.toISOString()) {
          setExamState('leaderboard');
        } else if (nowTime < sTime.getTime()) {
          setExamState('waiting');
        } else if (nowTime >= sTime.getTime() && nowTime <= eTime.getTime()) {
          setExamState('guidelines');
        } else {
          setExamState('leaderboard');
        }

      } catch (error) { setExamState('guidelines'); }
    }
    initLiveExam();
  }, []);

  useEffect(() => {
    let countInterval: any;
    
    const fetchParticipantCount = async () => {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      const liveExamName = liveSettings.type === 'full' ? 'BJS: জাতীয় মেধা যাচাই (মডেল টেস্ট)' : `BJS: জাতীয় মেধা যাচাই (${liveSettings.type})`;
      const startTimeISO = liveSettings.start.toISOString();

      try {
        const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?exam_type=eq.${encodeURIComponent(liveExamName)}&created_at=gte.${startTimeISO}`, {
          method: 'HEAD',
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Prefer': 'count=exact' }
        });
        const count = res.headers.get('content-range')?.split('/')[1];
        if (count) setLiveParticipantCount(Number(count));
      } catch (e) {}
    };

    if (examState === 'active') {
      fetchParticipantCount();
      countInterval = setInterval(fetchParticipantCount, 10000);
    }
    return () => clearInterval(countInterval);
  }, [examState, liveSettings]);

  useEffect(() => {
    if (examState === 'loading' || userPlan === 'Free') return;
    
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const endTime = liveSettings.end.getTime();
      
      setIsExamOngoing(now < endTime);
      
      if (examState === 'waiting') {
        const diff = liveSettings.start.getTime() - now;
        if (diff <= 0) { setExamState('guidelines'); } 
        else {
          const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
          const m = Math.floor((diff / 1000 / 60) % 60);
          const s = Math.floor((diff / 1000) % 60);
          setCountdown(`${toBn(h)} ঘণ্টা ${toBn(m)} মিনিট ${toBn(s)} সেকেন্ড`);
        }
      } 
      else if (examState === 'active') {
        const remaining = Math.floor((endTime - now) / 1000);
        if (remaining <= 0) {
          setTimeLeft(0); 
          submitExam(); 
          clearInterval(interval);
        } else {
          setTimeLeft(remaining);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [examState, liveSettings, userPlan]);

  useEffect(() => {
    let interval: any;
    if (examState === 'leaderboard') {
      fetchLeaderboard();
      interval = setInterval(fetchLeaderboard, 10000);
    }
    return () => clearInterval(interval);
  }, [examState, liveSettings]);

  // --- নতুন যোগ করা কোড: কাস্টম ব্যাক বাটন ও রিফ্রেশ প্রোটেকশন ---
  useEffect(() => {
    if (examState !== 'active') return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ''; 
    };

    const handlePopState = (e: PopStateEvent) => {
      setShowExitWarning(true);
      window.history.pushState(null, '', window.location.href);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.history.pushState(null, '', window.location.href);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [examState]);
  // -------------------------------------------------------------

  const fetchLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      
      const liveExamName = liveSettings.type === 'full' ? 'BJS: জাতীয় মেধা যাচাই (মডেল টেস্ট)' : `BJS: জাতীয় মেধা যাচাই (${liveSettings.type})`;
      const startTimeISO = liveSettings.start.toISOString();

      const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?select=*,profiles(full_name,plan_name)&exam_type=eq.${encodeURIComponent(liveExamName)}&created_at=gte.${startTimeISO}`, {
        headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (Array.isArray(data)) {
        const uniqueUsers = new Map();
        data.forEach((item: any) => {
           if (item.profiles) {
               if(!uniqueUsers.has(item.user_id) || uniqueUsers.get(item.user_id).score < item.obtained_score) {
                   uniqueUsers.set(item.user_id, {
                       score: item.obtained_score,
                       time_taken: item.time_taken,
                       profiles: item.profiles
                   });
               }
           }
        });
        
        const sortedLeaderboard = Array.from(uniqueUsers.values()).sort((a: any, b: any) => {
          if (b.score !== a.score) return b.score - a.score;
          return a.time_taken - b.time_taken;
        });
        
        setLeaderboardData(sortedLeaderboard);
      } else {
        setLeaderboardData([]);
      }
    } catch (error) { console.error(error); }
    setLoadingLeaderboard(false);
  };

  const [isConfirming, setIsConfirming] = useState(false);
  // --- নতুন: ব্যাক বাটন ট্র্যাক করার স্টেট ---
  const [showExitWarning, setShowExitWarning] = useState(false);

  const startLiveExam = () => {
    const remaining = Math.floor((liveSettings.end.getTime() - new Date().getTime()) / 1000);
    if (remaining > 0) {
      setTimeLeft(remaining);
      setExamState('active');
      window.scrollTo(0,0);
    } else {
      setExamState('leaderboard');
    }
  };

  const handleSelect = (questionId: string, optKey: string) => {
    if (examState !== 'active' || selectedAnswersRef.current[questionId]) return; 
    
    const newAnswers = { ...selectedAnswersRef.current, [questionId]: optKey };
    selectedAnswersRef.current = newAnswers;
    setSelectedAnswers(newAnswers);
  };

  const requestSubmit = () => setIsConfirming(true);

  const submitExam = async () => {
    let correct = 0; let wrong = 0; let attempted = 0;
    
    const currentAnswers = selectedAnswersRef.current;
    
    questions.forEach(q => {
      const ans = currentAnswers[q.id];
      if (ans) {
        attempted++;
        if (ans === q.correctKey) correct++;
        else wrong++;
      }
    });
    
    const obtained = correct - (wrong * 0.25);
    const skipped = questions.length - attempted;
    const totalDuration = Math.floor((liveSettings.end.getTime() - liveSettings.start.getTime()) / 1000);
    const timeTaken = totalDuration - (timeLeft || 0); 
    
    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';

    if (token && userId) {
      try {
        const liveExamName = liveSettings.type === 'full' ? 'BJS: জাতীয় মেধা যাচাই (মডেল টেস্ট)' : `BJS: জাতীয় মেধা যাচাই (${liveSettings.type})`;
        
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results`, {
          method: 'POST',
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            exam_type: liveExamName,
            total_questions: questions.length,
            correct_answers: correct,
            wrong_answers: wrong,
            obtained_score: obtained,
            time_taken: timeTaken
          })
        });

        const wrongQIds: number[] = [];
        questions.forEach(q => {
          const ans = currentAnswers[q.id];
          if (ans && ans !== q.correctKey) {
            wrongQIds.push(q.id);
          }
        });

        if (wrongQIds.length > 0) {
          const mistakeData = wrongQIds.map(qId => ({ user_id: userId, question_id: qId }));
          await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_mistakes`, {
            method: 'POST',
            headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body: JSON.stringify(mistakeData)
          });
        }
      } catch (err) { console.error('Save Error:', err); }
    }

    localStorage.setItem('lexamgo_bjs_live_submitted', liveSettings.start.toISOString());

    setScore({ total: questions.length, obtained, correct, wrong, skipped, timeTaken, attempted });
    setExamState('result'); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${toBn(h)}:${toBn(m.toString().padStart(2, '0'))}:${toBn(s.toString().padStart(2, '0'))}`;
    return `${toBn(m.toString().padStart(2, '0'))}:${toBn(s.toString().padStart(2, '0'))}`;
  };

  const formatMinutes = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${toBn(m.toString().padStart(2, '0'))}:${toBn(s.toString().padStart(2, '0'))}`;
  };

  // --- নতুন যোগ করা ফাংশন: নিরাপদে পরীক্ষা থেকে বের হওয়ার জন্য ---
  const handleForceExit = () => {
    setShowExitWarning(false);
    setExamState('loading'); // State পরিবর্তন করে ব্রাউজার অ্যালার্ট রিমুভ করা
    
    setTimeout(() => {
      window.location.href = '/lexexam/dashboard/bjs';
    }, 150);
  };
  // ----------------------------------------------------------------

  if (examState === 'loading') return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center text-[#1e3a8a] text-2xl font-bold animate-pulse font-kalpurush">সার্ভারের সাথে সংযুক্ত হচ্ছে...</div>;

  const planFeatures = getUserPlanFeatures(userPlan, 'BJS_MCQ');
  if (!planFeatures.canAccessLiveExam) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-white p-10 rounded-3xl shadow-xl max-w-lg text-center border border-slate-200">
          <div className="text-6xl mb-6">🔒</div>
          <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">প্যাকেজ আপগ্রেড প্রয়োজন</h2>
          <p className="text-slate-600 mb-8 font-medium leading-relaxed">
            দুঃখিত, ফ্রি অ্যাকাউন্টে "জাতীয় মেধা যাচাই" বা লাইভ পরীক্ষায় অংশগ্রহণ করার সুবিধা নেই। দয়া করে প্রিমিয়াম প্যাকেজ কিনে রিয়েল-টাইম মেধা যাচাইয়ে অংশ নিন।
          </p>
          <Link href="/#pricing" className="inline-block px-8 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl shadow-md hover:scale-105 transition-transform">প্যাকেজ দেখুন</Link>
          <div className="mt-4"><Link href="/dashboard/bjs" className="text-blue-600 hover:underline font-bold text-sm">BJS ড্যাশবোর্ডে ফিরে যান</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 py-10 px-4 md:px-8 font-kalpurush relative">
      
      {isConfirming && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-2xl font-black text-[#1e3a8a] mb-2">খাতা জমা দেবেন?</h3>
            <p className="text-slate-500 mb-8 font-medium">আপনি কি নিশ্চিতভাবে পরীক্ষা শেষ করে খাতা জমা দিতে চান?</p>
            <div className="flex gap-4">
              <button onClick={() => setIsConfirming(false)} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors">ফিরে যান</button>
              <button onClick={() => { setIsConfirming(false); submitExam(); }} className="flex-1 py-3 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl hover:bg-yellow-500 transition-colors shadow-md">হ্যাঁ, জমা দিন</button>
            </div>
          </div>
        </div>
      )}

      {/* --- নতুন যোগ করা কোড: কাস্টম এক্সিট ওয়ার্নিং মডাল --- */}
      {showExitWarning && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl border border-red-200">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto text-red-500 mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <h3 className="text-2xl font-black text-red-600 mb-2">সতর্কতা!</h3>
            <p className="text-slate-600 mb-8 font-medium">আপনি কি পরীক্ষা থেকে বের হতে চান? বের হলে বর্তমান উত্তরগুলো সেভ হবে না এবং পরীক্ষাটি বাতিল হয়ে যাবে।</p>
            <div className="flex gap-4">
              <button onClick={() => setShowExitWarning(false)} className="flex-1 py-3 bg-[#1e3a8a] text-white font-bold rounded-xl hover:bg-blue-800 transition-colors shadow-md">না, পরীক্ষা দেব</button>
              <button onClick={handleForceExit} className="flex-1 py-3 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-100 transition-colors border border-red-200">হ্যাঁ, বের হবো</button>
            </div>
          </div>
        </div>
      )}
      {/* ---------------------------------------------------- */}

      <div className="max-w-[1400px] mx-auto">

        {examState === 'waiting' && (
          <div className="max-w-2xl mx-auto mt-20 text-center animate-fadeIn bg-white p-12 rounded-[3rem] shadow-xl border border-blue-100">
            <div className="text-6xl mb-6">⏳</div>
            <h1 className="text-4xl font-black text-[#1e3a8a] mb-4">পরীক্ষা এখনো শুরু হয়নি!</h1>
            <p className="text-slate-600 text-lg mb-8 font-medium">BJS জাতীয় মেধা যাচাই লাইভ মডেল টেস্টের নির্ধারিত সময় এখনো হয়নি। অনুগ্রহ করে অপেক্ষা করুন।</p>
            <div className="bg-blue-50 border border-blue-200 py-6 px-10 rounded-2xl inline-block">
              <p className="text-sm font-bold text-blue-800 mb-2 uppercase tracking-widest">পরীক্ষা শুরু হতে বাকি</p>
              <p className="text-3xl font-black text-[#1e3a8a] tabular-nums">{countdown}</p>
            </div>
            <div className="mt-10"><Link href="/dashboard/bjs" className="text-blue-600 font-bold hover:underline">BJS ড্যাশবোর্ডে ফিরে যান</Link></div>
          </div>
        )}

        {examState === 'guidelines' && (
          <div className="max-w-3xl mx-auto animate-fadeIn mt-6">
            <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-blue-100 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#1e3a8a] to-[#fbbf24]"></div>
              <div className="flex justify-center mb-6">
                <span className="bg-red-600 text-white px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest animate-pulse flex items-center gap-2 shadow-md">
                  <span className="w-2.5 h-2.5 bg-white rounded-full"></span> Live Now
                </span>
              </div>
              <h1 className="text-3xl font-black text-[#1e3a8a] mb-6 text-center">BJS জাতীয় মেধা যাচাই: লাইভ মডেল টেস্ট</h1>
              
              <div className="bg-blue-50 p-5 md:p-8 rounded-2xl border border-blue-100 mb-8">
                <h3 className="text-[#1e3a8a] font-black text-lg mb-4 border-b border-blue-200 pb-2">জরুরি দিকনির্দেশনা</h3>
                <ul className="space-y-4 text-slate-700 text-sm md:text-base font-medium leading-relaxed">
                  <li className="flex items-start gap-3"><span className="text-[#fbbf24] font-black">১.</span> <div><strong className="text-slate-800">সময় বন্টন:</strong> আপনার জন্য মোট {toBn(questions.length)}টি প্রশ্ন নির্ধারণ করা হয়েছে। এই পরীক্ষাটি ঠিক <strong className="text-red-600">{new Date(liveSettings.end).toLocaleTimeString('bn-BD', {hour: '2-digit', minute:'2-digit'})}</strong> টায় স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে। আপনি এখন প্রবেশ করলে অবশিষ্ট সময়টুকু পাবেন।</div></li>
                  <li className="flex items-start gap-3"><span className="text-[#fbbf24] font-black">২.</span> <div><strong className="text-slate-800">লক সিস্টেম:</strong> একবার কোনো উত্তর নির্বাচন করলে তা সাথে সাথে লক হয়ে যাবে এবং পরিবর্তন করা যাবে না।</div></li>
                  <li className="flex items-start gap-3"><span className="text-[#fbbf24] font-black">৩.</span> <div><strong className="text-slate-800">নেগেটিভ মার্কিং:</strong> প্রতিটি সঠিক উত্তরের জন্য ১ নম্বর এবং প্রতিটি ভুল উত্তরের জন্য ০.২৫ নম্বর কাটা হবে।</div></li>
                  <li className="flex items-start gap-3"><span className="text-[#fbbf24] font-black">৪.</span> <div><strong className="text-slate-800">ফলাফল:</strong> পরীক্ষা শেষ হওয়ার সাথে সাথে বিস্তারিত রেজাল্ট ও লাইভ লিডারবোর্ড প্রকাশিত হবে।</div></li>
                </ul>
              </div>

              <div className="text-center">
                <button onClick={startLiveExam} className="w-full py-4 bg-[#1e3a8a] text-white font-black text-lg md:text-xl rounded-xl hover:-translate-y-1 transition-transform shadow-md">পরীক্ষায় প্রবেশ করুন</button>
                <Link href="/dashboard/bjs" className="block mt-6 text-slate-500 hover:text-[#1e3a8a] font-bold transition-colors">ফিরে যান</Link>
              </div>
            </div>
          </div>
        )}

    {examState === 'active' && (
          <>
            <div className="animate-fadeIn lg:pb-0 pb-[36vh]">
              {/* Header */}
              <div className="sticky top-0 z-40 bg-white border-b border-slate-200 py-3 lg:py-4 shadow-sm -mx-4 px-4 md:-mx-8 md:px-8 mb-4 lg:mb-8">
                <div className="max-w-[1400px] mx-auto flex justify-between items-center">
                  <div className="flex items-center gap-2 lg:gap-3">
                    <span className="bg-red-600 w-2.5 h-2.5 lg:w-3 lg:h-3 rounded-full animate-pulse"></span>
                    <span className="text-[#1e3a8a] font-black text-sm lg:text-lg">লাইভ পরীক্ষা...</span>
                    <span className="ml-1 lg:ml-2 bg-blue-100 text-blue-800 text-[10px] lg:text-xs font-bold px-2 lg:px-3 py-1 lg:py-1.5 rounded-full shadow-inner border border-blue-200 whitespace-nowrap">
                      অংশগ্রহণকারী: {toBn(liveParticipantCount)} জন
                    </span>
                  </div>
                  <div className={`flex items-center px-4 py-1.5 lg:px-6 lg:py-2.5 rounded-xl border-2 ${timeLeft && timeLeft < 300 ? 'bg-red-50 border-red-500 text-red-600 animate-pulse' : 'bg-blue-50 border-[#1e3a8a] text-[#1e3a8a]'}`}>
                    <span className="text-lg lg:text-2xl font-black tracking-widest tabular-nums">{formatTime(timeLeft)}</span>
                  </div>
                  <button onClick={requestSubmit} className="px-6 py-2.5 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl hover:bg-yellow-500 transition-colors shadow-md hidden sm:block">খাতা জমা দিন</button>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start relative">
                
                {/* Questions List */}
                <div className="w-full lg:w-[65%] space-y-4 lg:space-y-6">
                  {questions.map((q, index) => {
                    const hasAnswered = !!selectedAnswers[q.id];
                    return (
                      <div key={`q-${q.id}`} id={`q-${index}`} className={`bg-white p-5 lg:p-8 rounded-2xl lg:rounded-3xl border shadow-sm transition-all ${hasAnswered ? 'border-blue-200 bg-slate-50/50' : 'border-slate-200 hover:border-blue-300'}`}>
                        <div className="mb-3 lg:mb-4">
                          {q.subject && <span className="text-[10px] text-[#1e3a8a] bg-blue-50 font-black tracking-wider uppercase px-2.5 py-1 rounded-md border border-blue-100">{q.subject}</span>}
                        </div>
                        <p className={`text-base lg:text-lg font-bold leading-relaxed mb-5 lg:mb-6 ${hasAnswered ? 'text-slate-600' : 'text-slate-800'}`}>
                          <span className="font-black text-[#1e3a8a] mr-2">{toBn(index + 1)}.</span>{q.cleanQuestion}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4 text-sm font-medium">
                          {['a', 'b', 'c', 'd'].map((opt, i) => {
                            const label = ['ক', 'খ', 'গ', 'ঘ'][i];
                            const optKey = `option_${opt}`;
                            const isSelected = selectedAnswers[q.id] === optKey;
                            
                            let bgClass = 'bg-white border-slate-200 text-slate-700 hover:border-[#1e3a8a]';
                            let iconClass = 'border-slate-300 text-slate-400 bg-white';

                            if (isSelected) {
                              bgClass = 'bg-blue-50 border-blue-500 shadow-inner text-blue-900';
                              iconClass = 'bg-[#1e3a8a] border-[#1e3a8a] text-white';
                            } else if (hasAnswered) {
                              bgClass = 'bg-slate-50 border-slate-100 text-slate-400 opacity-60';
                            }

                            return (
                              <button key={optKey} onClick={() => handleSelect(q.id, optKey)} disabled={hasAnswered} className={`text-left flex items-start p-3 lg:p-4 rounded-xl border transition-all ${bgClass} ${hasAnswered ? 'cursor-default' : ''}`}>
                                <span className={`w-5 h-5 flex shrink-0 items-center justify-center rounded-full border text-[10px] mr-3 font-black transition-colors ${iconClass}`}>{label}</span>
                                <span className="leading-snug">{q[optKey]}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop OMR Sheet */}
                <div className="hidden lg:block w-full lg:w-[35%] shrink-0 sticky top-24 z-40 h-max">
                  <div className="bg-white rounded-3xl shadow-md border border-slate-200 p-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    <div className="text-center mb-6 border-b-2 border-slate-100 pb-4">
                      <h2 className="text-2xl font-black text-[#1e3a8a] uppercase tracking-widest">OMR Sheet</h2>
                      <p className="text-slate-500 font-bold mt-1 text-sm">BJS Live National Exam</p>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-4 gap-y-3">
                      {questions.map((q, index) => (
                        <div key={`omr-desk-${q.id}`} className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <span className="font-black text-[#1e3a8a] text-xl w-8 text-right pr-2 border-r-2 border-slate-300">{toBn(index + 1)}</span>
                          <div className="flex gap-2 pl-2">
                            {['option_a', 'option_b', 'option_c', 'option_d'].map((optKey) => {
                              const isSelected = selectedAnswers[q.id] === optKey;
                              const hasAnswered = !!selectedAnswers[q.id];
                              const label = optKey === 'option_a' ? 'ক' : optKey === 'option_b' ? 'খ' : optKey === 'option_c' ? 'গ' : 'ঘ';
                              const bubbleClass = isSelected ? "w-7 h-7 rounded-full border-2 border-[#1e3a8a] bg-[#1e3a8a] text-transparent flex items-center justify-center shadow-inner" : "w-7 h-7 rounded-full border-2 border-slate-300 flex items-center justify-center text-[9px] font-bold text-slate-400 cursor-pointer hover:border-[#1e3a8a] transition-all bg-white";
                              return (
                                <button key={optKey} disabled={hasAnswered} onClick={() => { document.getElementById(`q-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); handleSelect(q.id, optKey); }} className={bubbleClass}>
                                  {!isSelected && label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* FIXED: Mobile OMR Sheet - Outside animate-fadeIn to bypass CSS transform issue */}
            <div className="lg:hidden fixed bottom-0 left-0 w-full z-[100] bg-white rounded-t-3xl shadow-[0_-15px_30px_rgba(0,0,0,0.2)] border-t border-slate-200 flex flex-col h-[35vh]">
              <div className="p-3 border-b border-slate-100 text-center shrink-0 bg-slate-50 rounded-t-3xl relative flex justify-between items-center px-5">
                <div className="w-1/4"></div>
                <div className="w-2/4 text-center">
                  <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-1.5"></div>
                  <h2 className="text-xs font-black text-[#1e3a8a] uppercase tracking-widest">OMR Sheet</h2>
                </div>
                <div className="w-1/4 text-right">
                  <button onClick={requestSubmit} className="bg-[#fbbf24] text-[#1e3a8a] px-3 py-1.5 rounded-lg font-black shadow-sm hover:scale-105 active:scale-95 transition-transform text-[10px] uppercase">জমা দিন</button>
                </div>
              </div>
              <div className="overflow-y-auto p-4 custom-scrollbar pb-6 flex-1">
                <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                  {questions.map((q, index) => (
                    <div key={`omr-mob-${q.id}`} className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                      <span className="font-black text-[#1e3a8a] text-sm w-5 text-right pr-1.5 border-r border-slate-200">{toBn(index + 1)}</span>
                      <div className="flex gap-1 pl-1.5">
                        {['option_a', 'option_b', 'option_c', 'option_d'].map((optKey) => {
                          const isSelected = selectedAnswers[q.id] === optKey;
                          const hasAnswered = !!selectedAnswers[q.id];
                          const label = optKey === 'option_a' ? 'ক' : optKey === 'option_b' ? 'খ' : optKey === 'option_c' ? 'গ' : 'ঘ';
                          const bubbleClass = isSelected ? "w-6 h-6 rounded-full border-2 border-[#1e3a8a] bg-[#1e3a8a] text-transparent flex items-center justify-center shadow-inner" : "w-6 h-6 rounded-full border-2 border-slate-300 flex items-center justify-center text-[8px] font-bold text-slate-400 cursor-pointer hover:border-[#1e3a8a] transition-all bg-slate-50";
                          return (
                            <button key={optKey} disabled={hasAnswered} onClick={() => { document.getElementById(`q-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); handleSelect(q.id, optKey); }} className={bubbleClass}>
                              {!isSelected && label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
        {examState === 'result' && (
          <div className="max-w-4xl mx-auto animate-fadeIn mt-6">
            <div className="bg-white p-8 md:p-12 rounded-[2.5rem] shadow-xl border border-blue-100">
              <div className="text-center mb-10 border-b border-slate-100 pb-8">
                <h1 className="text-4xl font-black text-[#1e3a8a] mb-3">পরীক্ষা সম্পন্ন হয়েছে!</h1>
                <p className="text-slate-500 font-bold">আপনার বিস্তারিত পারফরম্যান্স রিপোর্ট নিচে দেওয়া হলো</p>
              </div>

              <div className="bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] p-8 rounded-3xl text-center text-white shadow-lg mb-8 relative overflow-hidden">
                <div className="absolute top-[-50%] left-[-10%] w-64 h-64 bg-white opacity-5 rounded-full"></div>
                <p className="text-blue-200 font-bold uppercase tracking-widest text-sm mb-2 relative z-10">সর্বমোট প্রাপ্ত নম্বর</p>
                <p className="text-6xl font-black text-[#fbbf24] relative z-10 tabular-nums">{toBn(score.obtained.toFixed(2))}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-center">
                  <p className="text-slate-500 text-xs font-bold uppercase mb-1">মোট প্রশ্ন</p>
                  <p className="text-2xl font-black text-slate-800">{toBn(score.total)}</p>
                </div>
                <div className="bg-green-50 p-5 rounded-2xl border border-green-200 text-center">
                  <p className="text-green-600 text-xs font-bold uppercase mb-1">সঠিক উত্তর</p>
                  <p className="text-2xl font-black text-green-700">{toBn(score.correct)}</p>
                </div>
                <div className="bg-red-50 p-5 rounded-2xl border border-red-200 text-center">
                  <p className="text-red-500 text-xs font-bold uppercase mb-1">ভুল উত্তর</p>
                  <p className="text-2xl font-black text-red-600">{toBn(score.wrong)}</p>
                </div>
                <div className="bg-blue-50 p-5 rounded-2xl border border-blue-200 text-center">
                  <p className="text-blue-600 text-xs font-bold uppercase mb-1">উত্তর দিয়েছেন</p>
                  <p className="text-2xl font-black text-blue-700">{toBn(score.attempted)}</p>
                </div>
                <div className="bg-slate-100 p-5 rounded-2xl border border-slate-300 text-center">
                  <p className="text-slate-500 text-xs font-bold uppercase mb-1">উত্তর দেননি</p>
                  <p className="text-2xl font-black text-slate-700">{toBn(score.skipped)}</p>
                </div>
                <div className="bg-yellow-50 p-5 rounded-2xl border border-yellow-200 text-center">
                  <p className="text-yellow-600 text-xs font-bold uppercase mb-1">সময় লেগেছে</p>
                  <p className="text-2xl font-black text-yellow-700 tabular-nums">{formatMinutes(score.timeTaken)}</p>
                </div>
              </div>

              <div className="flex justify-center gap-4">
                <button onClick={() => { setExamState('leaderboard'); window.scrollTo(0,0); }} className="px-8 py-3 bg-[#1e3a8a] text-white font-bold rounded-xl shadow-md hover:-translate-y-1 transition-transform">লাইভ লিডারবোর্ড দেখুন</button>
              </div>
            </div>

            <div className="mt-12 space-y-6">
              <h2 className="text-2xl font-black text-[#1e3a8a] mb-6 text-center border-b border-slate-200 pb-4">উত্তরপত্র পর্যালোচনা</h2>
              {questions.map((q, index) => {
                const userAns = selectedAnswers[q.id];
                const isCorrect = userAns === q.correctKey;
                
                let borderColor = 'border-slate-200';
                if (userAns) {
                  borderColor = isCorrect ? 'border-green-400 bg-green-50/30' : 'border-red-400 bg-red-50/30';
                }

                return (
                  <div key={`review-${q.id}`} className={`bg-white p-6 rounded-3xl border-2 shadow-sm ${borderColor}`}>
                    <h3 className="text-lg font-bold text-slate-800 mb-4 leading-relaxed">
                      <span className="text-[#1e3a8a] font-black mr-2">{toBn(index + 1)}.</span>{q.cleanQuestion}
                    </h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                      {['a', 'b', 'c', 'd'].map((opt, i) => {
                        const label = ['ক', 'খ', 'গ', 'ঘ'][i];
                        const optKey = `option_${opt}`;
                        let optClass = 'bg-slate-50 border-slate-200 text-slate-600';
                        
                        if (q.correctKey === optKey) optClass = 'bg-green-100 border-green-500 text-green-800 font-bold';
                        else if (userAns === optKey && !isCorrect) optClass = 'bg-red-100 border-red-500 text-red-800 font-bold line-through';

                        return (
                          <div key={optKey} className={`flex items-start p-3 rounded-xl border text-sm ${optClass}`}>
                            <span className="mr-2 opacity-70 font-black">({label})</span><span>{q[optKey]}</span>
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                        <span className="text-[#1e3a8a] text-xs font-black uppercase tracking-widest block mb-1">ব্যাখ্যা:</span>
                        <p className="text-slate-700 text-sm font-medium">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {examState === 'leaderboard' && (
          <div className="max-w-4xl mx-auto animate-fadeIn mt-10 text-center pb-20">
            <h1 className="text-4xl md:text-5xl font-black text-[#1e3a8a] mb-4">BJS জাতীয় মেধা তালিকা</h1>
            <p className="text-slate-500 text-lg font-bold mb-10">
              {isExamOngoing ? 'লাইভ আপডেট হচ্ছে...' : 'চূড়ান্ত ফলাফল'}
            </p>
            
            {/* FIXED: পরীক্ষা শেষ হওয়ার আগে জমা দিলে এই ওয়ার্নিং মডাল দেখাবে */}
            {isExamOngoing && (
               <div className="bg-amber-50 border border-amber-200 p-6 md:p-8 rounded-3xl mb-8 shadow-sm text-left">
                  <div className="flex items-center gap-3 mb-3">
                     <span className="relative flex h-4 w-4">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500"></span>
                     </span>
                     <h3 className="text-xl md:text-2xl font-black text-amber-700">পরীক্ষা এখনো চলছে!</h3>
                  </div>
                  <p className="text-amber-800 font-medium leading-relaxed">
                    পরীক্ষা শেষ হতে এখনো <strong className="text-amber-900 bg-amber-200 px-2 py-0.5 rounded">{toBn(Math.ceil((liveSettings.end.getTime() - new Date().getTime()) / 60000))} মিনিট</strong> বাকি আছে। 
                    এখন পর্যন্ত যারা খাতা জমা দিয়েছেন, শুধু তাদের স্কোর দেখাচ্ছে। পরীক্ষা শেষ হলে স্বয়ংক্রিয়ভাবে সবার খাতা জমা হয়ে যাবে এবং চূড়ান্ত ও পূর্ণাঙ্গ লিডারবোর্ড প্রদর্শিত হবে। ততক্ষণ পর্যন্ত অপেক্ষা করুন।
                  </p>
               </div>
            )}

            <div className="bg-white rounded-[2rem] border border-blue-100 shadow-xl p-6 md:p-10">
              <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-4">
                 <span className="font-bold text-slate-500">{isExamOngoing ? 'লাইভ আপডেট...' : 'পূর্ণাঙ্গ তালিকা'}</span>
                 <span className="bg-blue-50 text-[#1e3a8a] font-black px-4 py-1.5 rounded-full text-sm border border-blue-100">
                    মোট প্রতিযোগী: {toBn(leaderboardData.length)} জন
                 </span>
              </div>

              {loadingLeaderboard ? (
                <div className="py-10 text-[#1e3a8a] font-bold text-xl animate-pulse">ডেটা লোড হচ্ছে...</div>
              ) : leaderboardData.length === 0 ? (
                <div className="py-10 text-slate-500 font-bold text-lg">এখনো কোনো প্রতিযোগী পরীক্ষা শেষ করেনি।</div>
              ) : (
                <div className="space-y-4">
                  {leaderboardData.map((user, index) => (
                    <div key={index} className={`flex justify-between items-center p-5 rounded-2xl border transition-all ${index === 0 ? 'bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] border-blue-800 shadow-lg' : index === 1 ? 'bg-blue-50 border-blue-200' : index === 2 ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-100 hover:border-blue-100'}`}>
                      <div className="flex items-center gap-4 md:gap-6">
                        <span className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center font-black rounded-full shadow-sm text-lg ${index === 0 ? 'bg-[#fbbf24] text-[#1e3a8a]' : 'bg-white text-[#1e3a8a] border border-blue-100'}`}>
                          {toBn(index + 1)}
                        </span>
                        <div className={`font-bold text-base md:text-xl flex items-center gap-2 ${index === 0 ? 'text-white' : 'text-slate-800'}`}>
                          <span>{user.profiles?.full_name || 'অজানা প্রতিযোগী'}</span>
                          {getUserPlanFeatures(user.profiles?.plan_name, 'BJS_MCQ').hasPremiumBadge && (
                            <span className="text-[10px] bg-[#fbbf24] text-[#1e3a8a] px-2 py-0.5 rounded-full font-black uppercase tracking-wider shadow-sm border border-yellow-300">প্রিমিয়াম</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-xl md:text-2xl font-black tabular-nums ${index === 0 ? 'text-[#fbbf24]' : 'text-green-600'}`}>
                          {toBn(user.score.toFixed(2))} <span className={`text-xs md:text-sm font-medium ${index === 0 ? 'text-blue-100' : 'text-slate-500'}`}>নম্বর</span>
                        </p>
                        <p className={`text-xs font-bold mt-1 tabular-nums ${index === 0 ? 'text-blue-200' : 'text-slate-400'}`}>
                          সময়: {formatMinutes(user.time_taken)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link href="/dashboard/bjs" className="inline-block mt-10 px-10 py-4 bg-[#fbbf24] text-[#1e3a8a] rounded-xl font-black text-xl hover:scale-105 transition-transform shadow-md">BJS ড্যাশবোর্ডে ফিরে যান</Link>
            </div>
          </div>
        )}

      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      `}} />
    </div>
  );
}
