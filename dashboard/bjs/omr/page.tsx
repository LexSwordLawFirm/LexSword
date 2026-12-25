'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function BjsOMRMode() {
  const [allQuestions, setAllQuestions] = useState<any[]>([]);
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPlan, setUserPlan] = useState('Free');
  const [dynamicSubjects, setDynamicSubjects] = useState<string[]>([]);
  
  const [examState, setExamState] = useState<'selection' | 'subject_select' | 'instructions' | 'active' | 'result'>('selection');
  const [examMode, setExamMode] = useState<'subject' | 'full'>('full');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [score, setScore] = useState<number>(0);
  const [stats, setStats] = useState({ correct: 0, wrong: 0, skipped: 0, totalAttempted: 0 });
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [timeTaken, setTimeTaken] = useState<number>(0);
  const [totalTimeLimit, setTotalTimeLimit] = useState<number>(0);

  const [isConfirming, setIsConfirming] = useState(false);
  // --- নতুন: ব্যাক বাটন ট্র্যাক করার স্টেট ---
  const [showExitWarning, setShowExitWarning] = useState(false);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
        const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
        const supabaseUrl = rawUrl.trim().replace(/\/$/, '');
        const anonKey = rawKey.trim();
        const token = localStorage.getItem('lexamgo_token'); 
        const userId = localStorage.getItem('lexamgo_userid');

        if (!supabaseUrl || !anonKey || !token || !userId) { setLoading(false); return; }

        const profileRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}`, { headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` } });
        const profileData = await profileRes.json();
        setUserPlan(profileData[0]?.plan_name || 'Free');

        let allFetchedData: any[] = [];
        const limit = 1000;

        // ১. BJS টেবিল থেকে প্রশ্ন ফেচ করা
        let bjsOffset = 0;
        let keepBjsFetching = true;
        while (keepBjsFetching) {
          const response = await fetch(`${supabaseUrl}/rest/v1/bjs_questions?select=*&is_theory=eq.false&limit=${limit}&offset=${bjsOffset}`, { headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` } });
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
          const response = await fetch(`${supabaseUrl}/rest/v1/questions?select=*&is_theory=eq.false&limit=${limit}&offset=${bcOffset}`, { headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` } });
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            allFetchedData = [...allFetchedData, ...data];
            if (data.length < limit) keepBcFetching = false;
            else bcOffset += limit;
          } else { keepBcFetching = false; }
        }

        const processedData = allFetchedData.map((q: any) => {
          let cAns = q.correct_answer ? q.correct_answer.toString().trim().toLowerCase() : '';
          let correctKey = 'unknown';
          
          if (['option_a', 'option_b', 'option_c', 'option_d'].includes(cAns)) correctKey = cAns;
          else if (['a', 'b', 'c', 'd'].includes(cAns)) correctKey = `option_${cAns}`;
          else if (['ক', 'খ', 'গ', 'ঘ'].includes(cAns)) {
            const mapBnToEn: Record<string, string> = { 'ক': 'option_a', 'খ': 'option_b', 'গ': 'option_c', 'ঘ': 'option_d' };
            correctKey = mapBnToEn[cAns];
          } else {
            correctKey = ['option_a', 'option_b', 'option_c', 'option_d'].find(
              k => q[k] && q[k].toString().trim().toLowerCase() === cAns
            ) || 'unknown';
          }
          return { ...q, correctKey, cleanQuestion: q.question ? q.question.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '') : '' };
        });

        setAllQuestions(processedData);
        setDynamicSubjects(Array.from(new Set(processedData.map((q: any) => q.subject).filter(Boolean))) as string[]);
        setLoading(false);
      } catch (error: any) { setLoading(false); }
    }
    fetchQuestions();
  }, []);

  useEffect(() => {
    if (examState !== 'active' || timeLeft === null || timeLeft <= 0) return;
    const timerId = setTimeout(() => {
      if (timeLeft - 1 <= 0) { executeSubmit(); } 
      else { setTimeLeft(timeLeft - 1); }
    }, 1000);
    return () => clearTimeout(timerId);
  }, [timeLeft, examState]);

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

  const generateQuestionSet = (mode: 'subject' | 'full', subjectStr: string) => {
    let finalQuestions: any[] = [];

    if (mode === 'full') {
      // --- BJS এর জন্য স্পেশাল সিলেকশন লজিক (৬০ আইন, ৪০ সাধারণ) ---
      const generalKeywords = ['বাংলা', 'ইংরেজি', 'english', 'গণিত', 'math', 'বিজ্ঞান', 'science', 'সাধারণ জ্ঞান', 'বাংলাদেশ', 'আন্তর্জাতিক', 'দৈনন্দিন', 'সাধারণ'];
      
      const isGeneral = (subjectName: string) => {
         if (!subjectName) return false;
         const lower = subjectName.toLowerCase();
         return generalKeywords.some(k => lower.includes(k));
      };

      const lawQs = allQuestions.filter(q => !isGeneral(q.subject));
      const genQs = allQuestions.filter(q => isGeneral(q.subject));

      let seenQuestions: number[] = JSON.parse(localStorage.getItem('lexamgo_bjs_omr_seen_qs') || '[]');

      // লজিক: আইন থেকে ৬০টি এবং সাধারণ থেকে ৪০টি
      const lawCount = 60;
      const genCount = 40;

      const selectQuestions = (pool: any[], count: number) => {
         let unseen = pool.filter(q => !seenQuestions.includes(q.id)).sort(() => 0.5 - Math.random());
         let seen = pool.filter(q => seenQuestions.includes(q.id)).sort(() => 0.5 - Math.random());
         
         if (unseen.length >= count) return unseen.slice(0, count);
         return [...unseen, ...seen.slice(0, count - unseen.length)];
      };

      const selectedLaw = selectQuestions(lawQs, lawCount);
      const selectedGen = selectQuestions(genQs, genCount);

      finalQuestions = [...selectedLaw, ...selectedGen];
      
      const newSeenIds = finalQuestions.map(q => q.id);
      seenQuestions = Array.from(new Set([...seenQuestions, ...newSeenIds]));
      localStorage.setItem('lexamgo_bjs_omr_seen_qs', JSON.stringify(seenQuestions));

      finalQuestions = finalQuestions.sort(() => 0.5 - Math.random());
      
    } else {
      let filtered = allQuestions.filter(q => q.subject === subjectStr || !q.subject); 
      finalQuestions = [...filtered].sort(() => 0.5 - Math.random()).slice(0, 50);
    }

    setExamQuestions(finalQuestions);
    setTotalTimeLimit(finalQuestions.length * 36); 
    setExamState('instructions');
  };

  const startExam = () => {
    setExamState('active');
    setTimeLeft(totalTimeLimit); 
    setSelectedAnswers({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelect = (questionId: number, optKey: string) => {
    if (examState !== 'active' || selectedAnswers[questionId]) return; 
    setSelectedAnswers({ ...selectedAnswers, [questionId]: optKey });
  };

  const requestSubmit = () => setIsConfirming(true);

  const executeSubmit = async () => {
    let correct = 0; let wrong = 0; let attempted = 0;
    
    examQuestions.forEach(q => {
      const ansKey = selectedAnswers[q.id];
      if (ansKey) {
        attempted += 1;
        if (ansKey === q.correctKey) correct += 1;
        else wrong += 1;
      }
    });

    const totalScore = correct - (wrong * 0.25);
    const skipped = examQuestions.length - attempted;
    const timeUsed = totalTimeLimit - (timeLeft || 0);

    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';

    if (token && userId) {
      try {
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results`, {
          method: 'POST',
          headers: { 
            'apikey': rawKey.trim(), 
            'Authorization': `Bearer ${token}`, 
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            user_id: userId,
            exam_type: examMode === 'full' ? 'BJS: পূর্ণাঙ্গ মডেল টেস্ট (OMR)' : (selectedSubject ? `BJS: ${selectedSubject} (OMR)` : 'BJS: বিষয়ভিত্তিক পরীক্ষা (OMR)'),
            total_questions: examQuestions.length,
            correct_answers: correct,
            wrong_answers: wrong,
            obtained_score: totalScore,
            time_taken: timeUsed
          })
        });

        const wrongQIds: number[] = [];
        examQuestions.forEach(q => {
          const ansKey = selectedAnswers[q.id];
          if (ansKey && ansKey !== q.correctKey) {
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

      } catch (err) {
        console.error("Save error:", err);
      }
    }
    
    setStats({ correct, wrong, skipped, totalAttempted: attempted });
    setScore(totalScore);
    setTimeTaken(timeUsed);
    setExamState('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${toBn(m.toString().padStart(2, '0'))}:${toBn(s.toString().padStart(2, '0'))}`;
  };

  // --- নতুন যোগ করা ফাংশন: নিরাপদে পরীক্ষা থেকে বের হওয়ার জন্য ---
  const handleForceExit = () => {
    setShowExitWarning(false);
    setExamState('selection'); // State পরিবর্তন করে ব্রাউজার অ্যালার্ট রিমুভ করা
    
    setTimeout(() => {
      window.location.href = '/lexexam/dashboard/bjs';
    }, 150);
  };
  // ----------------------------------------------------------------

  if (loading) return <div className="min-h-screen bg-[#0a1914] flex items-center justify-center text-[#d4af37] text-2xl font-bold animate-pulse font-kalpurush">ডেটাবেজ সিঙ্ক হচ্ছে...</div>;
  const planFeatures = getUserPlanFeatures(userPlan, 'BJS_MCQ');
  if (!planFeatures.canAccessOMR) {
    return (
      <div className="min-h-screen bg-[#0a1914] text-gray-200 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-[#0e241c] p-10 rounded-3xl shadow-xl max-w-lg text-center border border-[#16362a]">
          <div className="text-6xl mb-6">🔒</div>
          <h2 className="text-3xl font-bold text-[#d4af37] mb-4">OMR মোড লক করা আছে</h2>
          <p className="text-gray-400 mb-8 font-medium">ফ্রি প্ল্যানে OMR শিট ব্যবহারের সুবিধা নেই। রিয়েল পরীক্ষার অভিজ্ঞতা পেতে প্যাকেজ আপগ্রেড করুন.</p>
          <Link href="/#pricing" className="inline-block px-8 py-3 bg-[#d4af37] text-[#0a1914] font-bold rounded-xl hover:scale-105 transition-transform">প্যাকেজ দেখুন</Link>
        </div>
      </div>
    );
  }

  const containerClass = examState === 'active' 
    ? 'h-screen flex flex-col bg-[#0a1914] text-gray-200 font-kalpurush relative overflow-hidden' 
    : 'min-h-screen bg-[#0a1914] text-gray-200 font-kalpurush relative';

  return (
    <div className={containerClass}>
      
      {isConfirming && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e241c] border border-[#16362a] rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-2xl font-bold text-[#d4af37] mb-2">খাতা জমা দেবেন?</h3>
            <p className="text-gray-400 mb-8 font-medium">আপনি কি নিশ্চিতভাবে পরীক্ষা শেষ করে খাতা জমা দিতে চান?</p>
            <div className="flex gap-4">
              <button onClick={() => setIsConfirming(false)} className="flex-1 py-3 bg-[#122c24] text-gray-400 font-bold rounded-xl hover:bg-[#16362a] transition-colors">ফিরে যান</button>
              <button onClick={() => { setIsConfirming(false); executeSubmit(); }} className="flex-1 py-3 bg-[#d4af37] text-[#0a1914] font-bold rounded-xl hover:scale-105 transition-transform shadow-md">হ্যাঁ, জমা দিন</button>
            </div>
          </div>
        </div>
      )}

      {/* --- নতুন যোগ করা কোড: কাস্টম এক্সিট ওয়ার্নিং মডাল (ডার্ক থিম অনুযায়ী) --- */}
      {showExitWarning && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e241c] rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl border border-red-900/50">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto text-red-500 mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <h3 className="text-2xl font-bold text-red-500 mb-2">সতর্কতা!</h3>
            <p className="text-gray-400 mb-8 font-medium">আপনি কি পরীক্ষা থেকে বের হতে চান? বের হলে বর্তমান উত্তরগুলো সেভ হবে না এবং পরীক্ষাটি বাতিল হয়ে যাবে।</p>
            <div className="flex gap-4">
              <button onClick={() => setShowExitWarning(false)} className="flex-1 py-3 bg-[#122c24] text-gray-300 font-bold rounded-xl hover:bg-[#16362a] transition-colors shadow-md">না, পরীক্ষা দেব</button>
              <button onClick={handleForceExit} className="flex-1 py-3 bg-red-900/20 text-red-400 font-bold rounded-xl hover:bg-red-900/40 transition-colors border border-red-900/50">হ্যাঁ, বের হবো</button>
            </div>
          </div>
        </div>
      )}
      {/* -------------------------------------------------------------------- */}

      {examState === 'active' && timeLeft !== null && (
        <div className="z-40 bg-[#0e241c] border-b border-[#16362a] py-3 shadow-[0_4px_15px_rgba(0,0,0,0.5)] shrink-0">
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8 flex justify-between items-center">
            <span className="text-white font-bold hidden sm:inline text-lg">BJS OMR: {examMode === 'full' ? 'পূর্ণাঙ্গ মডেল টেস্ট' : selectedSubject}</span>
            <div className={`flex items-center gap-2 px-5 py-1.5 rounded-full border ${timeLeft < 60 ? 'bg-red-900/20 border-red-500 text-red-400 animate-pulse' : 'bg-[#122c24] border-[#d4af37] text-[#d4af37]'}`}>
              <span className="text-xl font-bold tracking-widest tabular-nums">{formatTime(timeLeft)}</span>
            </div>
            <button onClick={requestSubmit} className="px-6 py-1.5 bg-[#d4af37] text-[#0a1914] font-bold rounded-full hover:scale-105 transition-transform shadow-[0_0_10px_rgba(212,175,55,0.4)]">খাতা জমা দিন</button>
          </div>
        </div>
      )}

      <div className={`${examState === 'active' ? 'flex-1 overflow-hidden' : 'max-w-[1400px] mx-auto px-4 lg:px-8 py-16'}`}>
        
        {examState === 'selection' && (
          <div className="max-w-4xl mx-auto text-center animate-fadeIn">
            <h1 className="text-4xl font-bold text-[#d4af37] mb-4">BJS ওএমআর (OMR) পরীক্ষার ধরন নির্বাচন করুন</h1>
            <p className="text-gray-400 mb-12">আপনি কি নির্দিষ্ট কোনো বিষয়ের উপর পরীক্ষা দিতে চান, নাকি পূর্ণাঙ্গ মডেল টেস্ট?</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <button onClick={() => { setExamMode('subject'); setExamState('subject_select'); }} className="bg-[#0e241c] p-10 rounded-3xl border border-[#16362a] hover:border-[#d4af37] hover:shadow-[0_0_30px_rgba(212,175,55,0.1)] transition-all group">
                <div className="text-5xl mb-6">📚</div>
                <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-[#d4af37] transition-colors">বিষয়ভিত্তিক পরীক্ষা</h3>
                <p className="text-gray-400 text-sm">সিলেবাস অনুযায়ী নির্দিষ্ট যেকোনো আইনের উপর অধ্যায়ভিত্তিক প্রস্তুতি যাচাই করুন।</p>
              </button>
              <button onClick={() => { setExamMode('full'); generateQuestionSet('full', ''); }} className="bg-[#0e241c] p-10 rounded-3xl border border-[#16362a] hover:border-[#d4af37] hover:shadow-[0_0_30px_rgba(212,175,55,0.1)] transition-all group relative overflow-hidden">
                <div className="absolute inset-0 bg-[#d4af37]/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="text-5xl mb-6 relative z-10">🏆</div>
                <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-[#d4af37] transition-colors relative z-10">পূর্ণাঙ্গ মডেল টেস্ট</h3>
                <p className="text-gray-400 text-sm relative z-10">সকল বিষয় মিলিয়ে স্বয়ংক্রিয়ভাবে জেনারেট করা ১০০ মার্কের রিয়েল-টাইম মডেল টেস্ট।</p>
              </button>
            </div>
            <Link href="/dashboard/bjs" className="inline-block mt-8 text-gray-500 hover:text-white transition-colors">BJS ড্যাশবোর্ডে ফিরে যান</Link>
          </div>
        )}

        {examState === 'subject_select' && (
          <div className="max-w-4xl mx-auto animate-fadeIn">
            <div className="flex items-center gap-4 mb-8 border-b border-[#16362a] pb-6">
              <button onClick={() => setExamState('selection')} className="text-[#d4af37] hover:text-white">&larr; ফিরে যান</button>
              <h2 className="text-3xl font-bold text-white">বিষয় নির্বাচন করুন</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {dynamicSubjects.length > 0 ? dynamicSubjects.map((subject, idx) => (
                <button key={idx} onClick={() => { setSelectedSubject(subject); generateQuestionSet('subject', subject); }} className="p-6 bg-[#0e241c] rounded-xl border border-[#16362a] hover:border-[#d4af37] hover:bg-[#122c24] transition-all text-left group">
                  <h3 className="text-lg font-bold text-gray-300 group-hover:text-[#d4af37]">{subject}</h3>
                </button>
              )) : <p className="text-gray-500 col-span-full text-center py-4">কোনো বিষয় পাওয়া যায়নি।</p>}
            </div>
          </div>
        )}

        {examState === 'instructions' && (
          <div className="max-w-3xl mx-auto animate-fadeIn">
            <div className="p-8 bg-[#0e241c] rounded-3xl border border-[#d4af37]/30 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
              <h2 className="text-3xl font-bold text-[#d4af37] mb-2 text-center">BJS পরীক্ষার নির্দেশিকা</h2>
              <p className="text-center text-gray-400 mb-8 border-b border-[#16362a] pb-6">
                মোড: {examMode === 'full' ? 'পূর্ণাঙ্গ মডেল টেস্ট' : `বিষয়ভিত্তিক (${selectedSubject})`}
              </p>
              
              <div className="bg-[#122c24] p-6 rounded-2xl border border-[#16362a] mb-8">
                <ul className="space-y-4 text-gray-300 text-lg font-medium leading-relaxed">
                  <li className="flex items-start gap-3"><span className="text-[#d4af37] font-bold text-xl">১.</span> <div><strong className="text-white">সময় বন্টন:</strong> আপনার জন্য মোট {toBn(examQuestions.length)}টি প্রশ্ন নির্ধারণ করা হয়েছে। আপনাকে মোট {toBn(Math.ceil(totalTimeLimit / 60))} মিনিট সময় দেওয়া হবে। নিচে বাটনে ক্লিক করার সাথে সাথেই টাইমার চালু হয়ে যাবে।</div></li>
                  <li className="flex items-start gap-3"><span className="text-[#d4af37] font-bold text-xl">২.</span> <div><strong className="text-white">লক সিস্টেম:</strong> ওএমআর শিটে একবার কোনো বৃত্ত ভরাট করলে তা সাথে সাথে লক হয়ে যাবে এবং পরিবর্তন করা যাবে না।</div></li>
                  <li className="flex items-start gap-3"><span className="text-[#d4af37] font-bold text-xl">৩.</span> <div><strong className="text-white">নেগেটিভ মার্কিং:</strong> প্রতিটি সঠিক উত্তরের জন্য ১ নম্বর পাবেন এবং প্রতিটি ভুল উত্তরের জন্য ০.২৫ নম্বর কাটা হবে।</div></li>
                  <li className="flex items-start gap-3"><span className="text-[#d4af37] font-bold text-xl">৪.</span> <div><strong className="text-white">ফলাফল:</strong> নির্ধারিত সময় শেষ হওয়ার সাথে সাথে খাতা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে এবং বিস্তারিত রেজাল্ট দেখতে পাবেন।</div></li>
                </ul>
              </div>
              
              <button onClick={startExam} className="w-full py-4 text-xl font-bold text-[#0a1914] bg-[#d4af37] rounded-xl hover:scale-[1.02] transition-transform shadow-[0_10px_20px_rgba(212,175,55,0.2)]">
                আমি প্রস্তুত, পরীক্ষা শুরু করুন
              </button>
              <button onClick={() => setExamState('selection')} className="w-full mt-4 py-3 text-gray-400 hover:text-white transition-colors text-sm">বাতিল করুন</button>
            </div>
          </div>
        )}

        {examState === 'active' && (
          <div className="h-full max-w-[1400px] mx-auto px-4 lg:px-8 py-4 lg:py-8 flex flex-col lg:flex-row gap-6 lg:gap-10 animate-fadeIn">
            
            {/* Question Container */}
            <div className="flex-1 lg:w-1/2 bg-[#0e241c] rounded-2xl border border-[#16362a] p-4 lg:p-8 shadow-[8px_8px_20px_#05100c] h-[45%] lg:h-auto lg:max-h-full overflow-y-auto custom-scrollbar">
              <h2 className="text-xl font-bold text-[#d4af37] mb-6 text-center border-b border-[#16362a] pb-4 sticky top-0 bg-[#0e241c] z-10">প্রশ্নপত্র</h2>
              <div className="space-y-8 pb-4">
                {examQuestions.map((q, index) => {
                  const hasAnswered = !!selectedAnswers[q.id];
                  return (
                    <div id={`q-${index}`} key={`q-${q.id}`} className={`pb-6 border-b border-[#16362a]/50 last:border-0 transition-opacity ${hasAnswered ? 'opacity-60' : 'opacity-100'}`}>
                      <p className="text-white text-lg leading-relaxed mb-4">
                        <span className="font-bold text-[#d4af37] mr-2">{toBn(index + 1)}.</span>{q.cleanQuestion}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-400">
                        <div><span className="font-bold text-gray-500 mr-1">(ক)</span> {q.option_a}</div>
                        <div><span className="font-bold text-gray-500 mr-1">(খ)</span> {q.option_b}</div>
                        <div><span className="font-bold text-gray-500 mr-1">(গ)</span> {q.option_c}</div>
                        <div><span className="font-bold text-gray-500 mr-1">(ঘ)</span> {q.option_d}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* OMR Container */}
            <div className="flex-1 lg:w-1/2 bg-[#ffd1dc] rounded-2xl p-4 lg:p-10 shadow-[8px_8px_20px_#05100c] h-[55%] lg:h-auto lg:max-h-full flex flex-col relative overflow-hidden border border-black/10">
              <div className="text-center mb-6 lg:mb-10 border-b-4 border-black/80 pb-4 lg:pb-6 relative shrink-0">
                <h2 className="text-2xl lg:text-3xl font-black text-black tracking-widest uppercase">OMR Answer Sheet</h2>
                <p className="text-black/70 font-bold mt-1 lg:mt-2 text-sm lg:text-base">LexamGo BJS • {examMode === 'full' ? 'Model Test' : 'Subject Test'}</p>
                <div className="absolute top-0 right-0 w-12 h-12 lg:w-16 lg:h-16 border-4 border-black/80 rounded-full flex items-center justify-center opacity-70">
                  <span className="text-black/80 font-bold text-[10px] lg:text-xs transform -rotate-45">SEAL</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 lg:pr-4 pb-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 lg:gap-x-12 gap-y-4 lg:gap-y-6">
                  {examQuestions.map((q, index) => (
                    <div key={`omr-${q.id}`} className="flex items-center justify-between bg-white/50 p-2 lg:p-2.5 rounded-xl border border-black/10">
                      <span className="font-bold text-black text-lg lg:text-xl w-6 lg:w-8 text-right pr-2 lg:pr-3 border-r-2 border-black/30 shrink-0">{toBn(index + 1)}</span>
                      <div className="flex gap-2 lg:gap-3 pl-2 lg:pl-3 w-full justify-between sm:justify-start">
                        {[
                          { label: 'ক', key: 'option_a' }, { label: 'খ', key: 'option_b' },
                          { label: 'গ', key: 'option_c' }, { label: 'ঘ', key: 'option_d' }
                        ].map((opt) => {
                          const isSelected = selectedAnswers[q.id] === opt.key;
                          const hasAnswered = !!selectedAnswers[q.id];
                          const bubbleClass = isSelected 
                            ? "w-8 h-8 lg:w-9 lg:h-9 rounded-full border-[3px] border-black bg-black text-transparent flex items-center justify-center shadow-inner shrink-0" 
                            : "w-8 h-8 lg:w-9 lg:h-9 rounded-full border-[3px] border-black/60 flex items-center justify-center text-xs lg:text-sm font-bold text-black/60 cursor-pointer hover:bg-black/10 transition-colors bg-transparent shrink-0";
                          return (
                            <button key={opt.key} disabled={hasAnswered} onClick={() => { document.getElementById(`q-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); handleSelect(q.id, opt.key); }} className={bubbleClass}>
                              {!isSelected && opt.label}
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
        )}

        {examState === 'result' && (
          <div className="max-w-5xl mx-auto animate-fadeIn">
            <div className="text-center mb-10">
              <h1 className="text-4xl font-bold text-white mb-2">পরীক্ষা সম্পন্ন হয়েছে!</h1>
              <p className="text-gray-400">আপনার বিস্তারিত পারফরম্যান্স রিপোর্ট নিচে দেওয়া হলো</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
              <div className="bg-[#0e241c] p-6 rounded-2xl border border-[#16362a] text-center col-span-2 lg:col-span-2 flex flex-col justify-center shadow-[0_0_20px_rgba(212,175,55,0.15)]">
                <p className="text-gray-400 text-sm mb-2">সর্বমোট প্রাপ্ত নম্বর</p>
                <p className={`text-5xl font-black ${score < 0 ? 'text-red-400' : 'text-[#d4af37]'}`}>{toBn(score.toFixed(2))}</p>
              </div>
              <div className="bg-[#122c24] p-5 rounded-2xl border border-[#16362a] text-center">
                <p className="text-gray-400 text-xs mb-1">মোট প্রশ্ন</p>
                <p className="text-2xl font-bold text-white">{toBn(examQuestions.length)}</p>
              </div>
              <div className="bg-[#122c24] p-5 rounded-2xl border border-green-900/50 text-center">
                <p className="text-gray-400 text-xs mb-1">সঠিক উত্তর</p>
                <p className="text-2xl font-bold text-green-400">{toBn(stats.correct)}</p>
              </div>
              <div className="bg-[#122c24] p-5 rounded-2xl border border-red-900/50 text-center">
                <p className="text-gray-400 text-xs mb-1">ভুল উত্তর</p>
                <p className="text-2xl font-bold text-red-400">{toBn(stats.wrong)}</p>
              </div>
              <div className="bg-[#122c24] p-5 rounded-2xl border border-[#16362a] text-center">
                <p className="text-gray-400 text-xs mb-1">উত্তর দেননি</p>
                <p className="text-2xl font-bold text-gray-300">{toBn(stats.skipped)}</p>
              </div>
              <div className="bg-[#122c24] p-5 rounded-2xl border border-[#16362a] text-center col-span-2 lg:col-span-6 flex justify-between items-center px-10">
                <p className="text-gray-400">সময় লেগেছে: <strong className="text-white text-xl ml-2 tabular-nums">{formatTime(timeTaken)}</strong></p>
                <button onClick={() => { setExamState('selection'); setScore(0); setSelectedAnswers({}); }} className="px-6 py-2 bg-[#d4af37] text-black font-bold rounded-lg hover:bg-white transition-colors">
                  নতুন পরীক্ষা দিন
                </button>
              </div>
            </div>

            <div className="bg-[#0e241c] rounded-3xl p-8 border border-[#16362a]">
              <h3 className="text-2xl font-bold text-[#d4af37] mb-8 border-b border-[#16362a] pb-4">উত্তরপত্র পর্যালোচনা</h3>
              <div className="space-y-8">
                {examQuestions.map((q, index) => {
                  const userAns = selectedAnswers[q.id];
                  const isCorrect = userAns === q.correctKey;
                  const isSkipped = !userAns;

                  return (
                    <div key={q.id} className="pb-6 border-b border-[#16362a] last:border-0">
                      <p className="text-white text-lg mb-4">
                        <span className="font-bold text-gray-500 mr-2">{toBn(index + 1)}.</span>{q.cleanQuestion}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          {[
                            { label: 'ক', key: 'option_a' }, { label: 'খ', key: 'option_b' },
                            { label: 'গ', key: 'option_c' }, { label: 'ঘ', key: 'option_d' }
                          ].map(opt => {
                            let bg = 'bg-[#0a1914] text-gray-400 border-[#16362a]';
                            if (opt.key === q.correctKey) bg = 'bg-green-900/20 text-green-400 border-green-800 font-bold ring-1 ring-green-500';
                            else if (userAns === opt.key && !isCorrect) bg = 'bg-red-900/20 text-red-400 border-red-800 line-through';
                            
                            return (
                              <div key={opt.key} className={`p-3 rounded-lg border text-sm ${bg}`}>
                                ({opt.label}) {q[opt.key]}
                              </div>
                            );
                          })}
                        </div>
                        <div className="bg-[#0a1914] p-4 rounded-xl border border-[#16362a] self-start">
                          <p className="text-xs text-gray-500 mb-1">স্ট্যাটাস:</p>
                          <p className={`font-bold ${isSkipped ? 'text-gray-400' : (isCorrect ? 'text-green-400' : 'text-red-400')}`}>
                            {isSkipped ? 'উত্তর দেননি' : (isCorrect ? 'সঠিক উত্তর (+১)' : 'ভুল উত্তর (-০.২৫)')}
                          </p>
                          {q.explanation && (
                            <div className="mt-3 pt-3 border-t border-[#16362a]">
                              <p className="text-xs text-gray-500 mb-1">ব্যাখ্যা:</p>
                              <p className="text-sm text-gray-300">{q.explanation}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="text-center mt-10 pb-10">
              <Link href="/dashboard/bjs" className="inline-block text-[#d4af37] border-b border-[#d4af37] hover:text-white hover:border-white transition-colors pb-1">BJS ড্যাশবোর্ডে ফিরে যান</Link>
            </div>
          </div>
        )}

      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.5); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(128,128,128,0.8); }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}} />
    </div>
  );
}
