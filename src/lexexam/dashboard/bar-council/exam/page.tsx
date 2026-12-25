'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);
const shuffleQuestions = <T,>(items: T[]): T[] => {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const isMcqQuestion = (question: any) => question?.is_theory !== true && question?.is_theory !== 'true';
const normalizeChapterLabel = (value: any) => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();


// --- FIXED: ডাটাবেজের আসল নামের (সাল সহ) সাথে মিলিয়ে আবার আগের অবস্থায় ফিরিয়ে আনা হলো ---
const syllabusDistribution: Record<string, number> = {
  'দেওয়ানী কার্যবিধি, ১৯০৮': 20,
  'ফৌজদারী কার্যবিধি, ১৮৯৮': 20,
  'দন্ডবিধি, ১৮৬০': 20,
  'সাক্ষ্য আইন, ১৮৭২': 15,
  'সুনির্দিষ্ট প্রতিকার আইন, ১৮৭৭': 10,
  'তামাদি আইন, ১৯০৮': 10,
  'দ্য বাংলাদেশ লিগ্যাল প্র্যাকটিশনার্স অ্যান্ড বার কাউন্সিল অর্ডার, ১৯৭২': 5
};

export default function ExamPage() {
  const [examState, setExamState] = useState<'loading' | 'guidelines' | 'active' | 'result'>('loading');
  const [examMode, setExamMode] = useState<'standard' | 'omr'>('standard');
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState({ total: 0, obtained: 0, correct: 0, wrong: 0, attempted: 0, unattempted: 0, timeTaken: 0 });
  const [userPlan, setUserPlan] = useState('Free');
  
  const [isConfirming, setIsConfirming] = useState(false);
  const [quotaLocked, setQuotaLocked] = useState(false);
const [showExitWarning, setShowExitWarning] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [totalTimeLimit, setTotalTimeLimit] = useState<number>(0);
  const [examParams, setExamParams] = useState({ subject: '', chapter: '' });
  const planFeatures = getUserPlanFeatures(userPlan, 'BC_MCQ');
  // Database Backed Bookmark State
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      setExamParams({
        subject: searchParams.get('subject') || '',
        chapter: searchParams.get('chapter') || ''
      });
    }

    async function fetchExamData() {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const supabaseUrl = rawUrl.trim().replace(/\/$/, '');
      const anonKey = (import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '').trim();
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');

      if (!token || !userId) { window.location.href = '/lexexam/login'; return; }

      const apiHeaders = { 'apikey': anonKey, 'Authorization': `Bearer ${token}` };

      try {
        const profileRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}`, { headers: apiHeaders });
        const profileData = await profileRes.json();
        const plan = profileData[0]?.plan_name || 'Free';
        setUserPlan(plan);

        // Fetch Real-time Bookmarks
        const bookmarkRes = await fetch(`${supabaseUrl}/rest/v1/user_bookmarks?user_id=eq.${userId}&select=question_id`, { headers: apiHeaders });
        if (bookmarkRes.ok) {
          const bData = await bookmarkRes.json();
          setBookmarks(bData.map((b: any) => b.question_id.toString()));
        }

        if (plan === 'Free') {
          const lastExamStr = localStorage.getItem('lexamgo_free_exam_date');
          if (lastExamStr) {
            const diffDays = (Date.now() - parseInt(lastExamStr)) / (1000 * 60 * 60 * 24);
            if (diffDays < 7) {
              setQuotaLocked(true);
              setExamState('guidelines'); 
              return;
            }
          }
        }

        const searchParams = new URLSearchParams(window.location.search);
        const sub = searchParams.get('subject');
        const chap = searchParams.get('chapter');
        
        // --- Fetch All Questions with Pagination Loop to avoid 1000 limit ---
        let allFetchedQuestions: any[] = [];
        let offset = 0;
        const limit = 1000;
        let keepFetching = true;

        while (keepFetching) {
          let queryUrl = `${supabaseUrl}/rest/v1/questions?select=*&limit=${limit}&offset=${offset}`;
          if (sub) queryUrl += `&subject=eq.${encodeURIComponent(sub)}`;
          if (chap) queryUrl += `&chapter=eq.${encodeURIComponent(chap)}`;

          const response = await fetch(queryUrl, { headers: apiHeaders });
          const data = await response.json();

          if (Array.isArray(data) && data.length > 0) {
            allFetchedQuestions = [...allFetchedQuestions, ...data];
            if (data.length < limit) {
              keepFetching = false;
            } else {
              offset += limit;
            }
          } else {
            keepFetching = false;
          }
        }

        // অধ্যায়ের exact filter-এ কোনো row না এলে subject-এর প্রশ্ন এনে
        // Unicode/space normalization দিয়ে একই chapter label মিলিয়ে দেখা হবে।
        if (sub && chap && allFetchedQuestions.length === 0) {
          let fallbackOffset = 0;
          let keepFallbackFetching = true;
          const normalizedTargetChapter = normalizeChapterLabel(chap);
          while (keepFallbackFetching) {
            const fallbackUrl = `${supabaseUrl}/rest/v1/questions?select=*&subject=eq.${encodeURIComponent(sub)}&limit=${limit}&offset=${fallbackOffset}`;
            const fallbackResponse = await fetch(fallbackUrl, { headers: apiHeaders });
            const fallbackData = await fallbackResponse.json();
            if (Array.isArray(fallbackData) && fallbackData.length > 0) {
              allFetchedQuestions = [...allFetchedQuestions, ...fallbackData.filter((q: any) => normalizeChapterLabel(q.chapter) === normalizedTargetChapter)];
              if (fallbackData.length < limit) keepFallbackFetching = false;
              else fallbackOffset += limit;
            } else keepFallbackFetching = false;
          }
        }

        // Theory rows বাদ দিয়ে কেবল MCQ রাখা হবে; NULL is_theory-ও MCQ হিসেবে গণ্য।
        allFetchedQuestions = allFetchedQuestions.filter(isMcqQuestion);

        // --- 100 পর্যন্ত Random প্রশ্ন নির্বাচন ---
        let finalQuestions: any[] = [];
        const isFullModelTest = !sub && !chap;

        if (isFullModelTest) {
          // ১. সব ধরনের বানান এবং ইউনিকোড ভ্যারিয়েশন কভার করার জন্য keys অ্যারে ব্যবহার করা হলো
          const subjectKeywords = [
            { keys: ['দেওয়ানী', 'দেওয়ানী', 'দেওয়ানি', 'দেওয়ানি'], count: 20 },
            { keys: ['ফৌজদারী', 'ফৌজদারি'], count: 20 },
            { keys: ['দণ্ডবিধি', 'দন্ডবিধি'], count: 20 },
            { keys: ['সাক্ষ্য'], count: 15 },
            { keys: ['সুনির্দিষ্ট'], count: 10 },
            { keys: ['তামাদি'], count: 10 },
            { keys: ['বার কাউন্সিল', 'বারকাউন্সিল'], count: 5 }
          ];

          // ২. আগে পরীক্ষা দেওয়া প্রশ্নগুলোর ID লোকাল স্টোরেজ থেকে পড়া (যাতে বারবার একই প্রশ্ন না আসে)
          let seenQuestions: number[] = JSON.parse(localStorage.getItem('lexamgo_seen_qs') || '[]');

          subjectKeywords.forEach(sub => {
            // এই বিষয়ের সব প্রশ্ন ফিল্টার করা (একাধিক বানান চেক করবে)
            const subjectQs = allFetchedQuestions.filter((q: any) => {
               if (!q.subject) return false;
               return sub.keys.some(k => q.subject.includes(k));
            });
            
            // দেখা এবং না-দেখা প্রশ্নে ভাগ করা
            let unseenQs = subjectQs.filter((q: any) => !seenQuestions.includes(q.id));
            let seenQs = subjectQs.filter((q: any) => seenQuestions.includes(q.id));

            // শাফল (রেন্ডমাইজ) করা
            unseenQs = unseenQs.sort(() => 0.5 - Math.random());
            seenQs = seenQs.sort(() => 0.5 - Math.random());

            let selectedForSub: any[] = [];

            if (unseenQs.length >= sub.count) {
              // পর্যাপ্ত নতুন প্রশ্ন থাকলে
              selectedForSub = unseenQs.slice(0, sub.count);
            } else {
              // নতুন প্রশ্ন শেষ হয়ে গেলে, পুরোনো প্রশ্ন দিয়ে পূরণ করা
              const deficit = sub.count - unseenQs.length;
              selectedForSub = [...unseenQs, ...seenQs.slice(0, deficit)];
              
              // রিসেট লজিক: এই বিষয়ের সব প্রশ্ন দেখা শেষ, তাই আইডি মুছে ফেলা
              const subjectQIds = new Set(subjectQs.map((q: any) => q.id));
              seenQuestions = seenQuestions.filter((id: number) => !subjectQIds.has(id));
            }

            // চূড়ান্ত তালিকায় যোগ করা
            finalQuestions = [...finalQuestions, ...selectedForSub];
          });

          // ৩. নতুন নির্বাচিত ১০০টি প্রশ্নের ID লোকাল স্টোরেজে সেভ করা
          const newSeenIds = finalQuestions.map(q => q.id);
          seenQuestions = Array.from(new Set([...seenQuestions, ...newSeenIds]));
          localStorage.setItem('lexamgo_seen_qs', JSON.stringify(seenQuestions));

          // ৪. সবশেষে পুরো ১০০ প্রশ্ন একসাথে শাফল করা
          finalQuestions = shuffleQuestions(finalQuestions);
        } else {
          // নির্দিষ্ট আইন/বিষয়/অধ্যায়: নির্বাচিত subject + chapter-এর
          // সব MCQ থেকে সর্বোচ্চ ১০০টি প্রশ্ন Random নেওয়া হবে।
          // অধ্যায় নির্বাচন না থাকলে নির্বাচিত subject-এর সব MCQ ব্যবহার হবে।
          const eligibleQuestions = allFetchedQuestions.filter((q: any) => {
            if (sub && q.subject !== sub) return false;
            if (chap && normalizeChapterLabel(q.chapter) !== normalizeChapterLabel(chap)) return false;
            return isMcqQuestion(q);
          });
          finalQuestions = shuffleQuestions(eligibleQuestions).slice(0, 100);
        }

        const features = getUserPlanFeatures(plan, 'BC_MCQ');
        if (features.maxMCQPerExam !== Infinity) {
          finalQuestions = finalQuestions.slice(0, features.maxMCQPerExam);
        }

        const cleanData = finalQuestions.map((q: any) => {
          let rawAns = q.correct_answer ? q.correct_answer.toString().trim().toLowerCase() : '';
          let normAns = rawAns;
          
          if (rawAns === 'ক' || rawAns === 'option_a') normAns = 'a';
          else if (rawAns === 'খ' || rawAns === 'option_b') normAns = 'b';
          else if (rawAns === 'গ' || rawAns === 'option_c') normAns = 'c';
          else if (rawAns === 'ঘ' || rawAns === 'option_d') normAns = 'd';
          else if (rawAns.startsWith('option_')) normAns = rawAns.replace('option_', '');
          
          if (!['a','b','c','d'].includes(normAns)) {
            if (rawAns === q.option_a?.toString().toLowerCase()) normAns = 'a';
            else if (rawAns === q.option_b?.toString().toLowerCase()) normAns = 'b';
            else if (rawAns === q.option_c?.toString().toLowerCase()) normAns = 'c';
            else if (rawAns === q.option_d?.toString().toLowerCase()) normAns = 'd';
          }
          
          return { ...q, cleanQuestion: q.question ? q.question.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '') : '', correct_answer: normAns };
        });

        setQuestions(cleanData);

        const calculatedTimeInSeconds = cleanData.length * 36;
        setTotalTimeLimit(calculatedTimeInSeconds);
        setTimeLeft(calculatedTimeInSeconds);
        
        setExamState('guidelines');

      } catch (error) { 
        console.error(error); 
        setExamState('guidelines'); 
      }
    }
    fetchExamData();
  }, []);

  useEffect(() => {
    if (examState !== 'active' || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          executeSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [examState, timeLeft]);
// --- নতুন যোগ করা কোড: কাস্টম ব্যাক বাটন প্রোটেকশন ---
  useEffect(() => {
    if (examState !== 'active') return;

    // ১. রিফ্রেশ ঠেকানো (এটির ডিজাইন ব্রাউজার নিজে কন্ট্রোল করে)
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ''; 
    };

    // ২. কাস্টম ব্যাক বাটন লজিক
    const handlePopState = (e: PopStateEvent) => {
      // ব্যাক বাটন চাপলে আমাদের কাস্টম মডাল দেখাবে
      setShowExitWarning(true);
      // ব্যবহারকারীকে পেজেই আটকে রাখতে আবার history state পুশ করা হলো
      window.history.pushState(null, '', window.location.href);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    // পেজে ঢোকার সাথেই একটি হিস্ট্রি পুশ করছি, যাতে ব্যাক বাটন চাপলে popstate ফায়ার হয়
    window.history.pushState(null, '', window.location.href);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [examState]);
  // -------------------------------------------------------------
  // Sync bookmark to database
  const toggleBookmark = async (qId: string) => {
    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    
    if (!token || !userId) return;

    const apiHeaders = { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
    const isBookmarked = bookmarks.includes(qId);
    
    if (isBookmarked) {
      setBookmarks(bookmarks.filter(id => id !== qId));
    } else {
      setBookmarks([...bookmarks, qId]);
    }

    try {
      if (isBookmarked) {
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_bookmarks?user_id=eq.${userId}&question_id=eq.${qId}`, { method: 'DELETE', headers: apiHeaders });
      } else {
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_bookmarks`, {
          method: 'POST',
          headers: apiHeaders,
          body: JSON.stringify({ user_id: userId, question_id: parseInt(qId) })
        });
      }
    } catch (e) { console.error('Bookmark sync failed'); }
  };

  const startExam = (mode: 'standard' | 'omr') => {
    if (userPlan === 'Free') {
      localStorage.setItem('lexamgo_free_exam_date', Date.now().toString());
    }
    setExamMode(mode);
    setExamState('active');
  };

  const handleAnswerSelect = (qId: string, option: string) => {
    if (answers[qId] || examState !== 'active') return;
    setAnswers(prev => ({ ...prev, [qId]: option }));
  };

  const requestSubmit = () => setIsConfirming(true);

  const executeSubmit = () => {
    let correct = 0, wrong = 0, attempted = 0;
    questions.forEach(q => {
      const userAnswer = answers[q.id];
      if (userAnswer) {
        attempted += 1;
        if (userAnswer === q.correct_answer) correct += 1;
        else wrong += 1;
      }
    });

    const unattempted = questions.length - attempted;
    const obtained = correct - (wrong * 0.25);
    const timeTaken = totalTimeLimit - timeLeft;

    // --- Save Result & Mistakes to Database ---
    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';

    if (token && userId) {
      // ১. রেজাল্ট সেভ
      fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results`, {
        method: 'POST',
        headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          exam_type: examParams.chapter ? `${examParams.chapter} - পরীক্ষা` : (examParams.subject ? `${examParams.subject} - পরীক্ষা` : 'পূর্ণাঙ্গ মডেল টেস্ট'),
          total_questions: questions.length,
          correct_answers: correct,
          wrong_answers: wrong,
          obtained_score: obtained,
          time_taken: timeTaken
        })
      }).catch(err => console.error("Result save error:", err));

      // ২. ভুল উত্তর সেভ (আর্কাইভ)
      const wrongQIds: number[] = [];
      questions.forEach(q => {
        const userAnswer = answers[q.id];
        if (userAnswer && userAnswer !== q.correct_answer) {
          wrongQIds.push(q.id);
        }
      });

      if (wrongQIds.length > 0) {
        const mistakeData = wrongQIds.map(qId => ({ user_id: userId, question_id: qId }));
        fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_mistakes`, {
          method: 'POST',
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
          body: JSON.stringify(mistakeData)
        }).catch(err => console.error("Mistakes save error:", err));
      }
    }
    // ------------------------------------

    setScore({ total: questions.length, obtained, correct, wrong, attempted, unattempted, timeTaken });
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
    setShowExitWarning(false); // প্রথমে মডাল বন্ধ করবে
    setExamState('loading'); // examState পরিবর্তন করলে useEffect-এর cleanup কল হয়ে ডিফল্ট অ্যালার্ট রিমুভ হয়ে যাবে
    
    // ব্রাউজারকে অ্যালার্ট রিমুভ করার জন্য সামান্য সময় (১৫০ মিলিসেকেন্ড) দিয়ে তারপর ড্যাশবোর্ডে পাঠাবে
    setTimeout(() => {
      window.location.href = '/lexexam/dashboard';
    }, 150);
  };
  // ----------------------------------------------------------------
  if (examState === 'loading') return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center text-[#1e3a8a] text-2xl font-bold font-kalpurush animate-pulse">পরীক্ষা প্রস্তুত করা হচ্ছে...</div>;

  if (quotaLocked) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-white p-10 rounded-3xl shadow-xl max-w-lg text-center border border-slate-200">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto text-slate-400 mb-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">সপ্তাহের কোটা শেষ</h2>
          <p className="text-slate-600 mb-8 font-medium leading-relaxed">
            ফ্রি প্ল্যানে আপনি সপ্তাহে ১টি মাত্র মডেল টেস্ট দিতে পারবেন। আপনার কোটা শেষ হয়ে গেছে। আনলিমিটেড পরীক্ষা দিতে প্যাকেজ আপগ্রেড করুন।
          </p>
          <Link href="/#pricing" className="inline-block px-8 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl shadow-md hover:scale-105 transition-transform">
            প্যাকেজ দেখুন
          </Link>
          <div className="mt-4"><Link href="/dashboard" className="text-blue-600 hover:underline font-bold text-sm">ড্যাশবোর্ডে ফিরে যান</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 font-kalpurush relative">
      
      {isConfirming && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl border border-slate-200">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto text-[#1e3a8a] mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 019 9v.375M10.125 2.25A3.375 3.375 0 0113.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 013.375 3.375M9 15l2.25 2.25L15 12" /></svg>
            <h3 className="text-2xl font-black text-[#1e3a8a] mb-2">খাতা জমা দেবেন?</h3>
            <p className="text-slate-500 mb-8 font-medium">আপনি কি নিশ্চিতভাবে পরীক্ষা শেষ করে খাতা জমা দিতে চান?</p>
            <div className="flex gap-4">
              <button onClick={() => setIsConfirming(false)} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors">ফিরে যান</button>
              <button onClick={() => { setIsConfirming(false); executeSubmit(); }} className="flex-1 py-3 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl hover:bg-yellow-500 transition-colors shadow-md">হ্যাঁ, জমা দিন</button>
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
      <header className="bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] text-white p-5 md:p-6 sticky top-0 z-50 shadow-md flex justify-between items-center">
        <div>
          <Link href="/dashboard" className="text-blue-200 text-xs md:text-sm font-bold hover:text-white inline-flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
            ড্যাশবোর্ড
          </Link>
          <h1 className="text-lg md:text-2xl font-black mt-1">{examParams.chapter ? `${examParams.chapter} - পরীক্ষা` : (examParams.subject ? `${examParams.subject} - পরীক্ষা` : 'মডেল টেস্ট')}</h1>
        </div>
        {examState === 'active' && (
          <div className="flex items-center gap-4">
            <div className={`px-4 py-2 rounded-lg border font-bold tracking-widest tabular-nums text-sm md:text-lg flex items-center gap-1.5 ${timeLeft < 60 ? 'bg-red-500 border-red-500 text-white animate-pulse' : 'bg-blue-900/50 border-blue-400 text-white'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {formatTime(timeLeft)}
            </div>
            <button onClick={requestSubmit} className="bg-[#fbbf24] text-[#1e3a8a] px-4 md:px-6 py-2 rounded-xl font-black shadow-md hover:bg-yellow-400 hidden sm:block">
              খাতা জমা দিন
            </button>
          </div>
        )}
      </header>

      {/* Floating button only for Standard Mode on Mobile */}
      {examState === 'active' && examMode === 'standard' && (
        <div className="sm:hidden fixed bottom-4 right-4 z-[60]">
           <button onClick={requestSubmit} className="bg-[#fbbf24] text-[#1e3a8a] px-6 py-3 rounded-full font-black shadow-[0_5px_15px_rgba(0,0,0,0.3)] hover:scale-105 active:scale-95 transition-transform">
             খাতা জমা দিন
           </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-8">
        
        {examState === 'guidelines' && (
          <div className="max-w-3xl mx-auto animate-fadeIn mt-6">
            <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-blue-100 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-[#1e3a8a]"></div>
              
              <h1 className="text-3xl font-black text-[#1e3a8a] mb-6 text-center">পরীক্ষার দিকনির্দেশনা</h1>
              
              <div className="bg-blue-50 p-6 md:p-8 rounded-2xl border border-blue-100 mb-8">
                <ul className="space-y-5 text-slate-700 font-medium leading-relaxed text-base md:text-lg">
                  <li className="flex items-start gap-3">
                    <span className="text-[#1e3a8a] font-black mt-1">১.</span> 
                    <div><strong className="text-slate-800">সময় বন্টন:</strong> আপনার জন্য মোট <strong className="text-[#1e3a8a]">{toBn(questions.length)}টি</strong> প্রশ্ন নির্ধারণ করা হয়েছে। আপনাকে মোট <strong className="text-red-600">{formatTime(totalTimeLimit)} মিনিট</strong> সময় দেওয়া হবে। নিচে বাটনে ক্লিক করার সাথে সাথেই টাইমার চালু হয়ে যাবে।</div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[#1e3a8a] font-black mt-1">২.</span> 
                    <div><strong className="text-slate-800">লক সিস্টেম:</strong> একবার কোনো উত্তর নির্বাচন করলে তা সাথে সাথে <strong className="text-red-600">লক</strong> হয়ে যাবে। উত্তর পরিবর্তন করার কোনো সুযোগ থাকবে অ্যাকাউন্টে।</div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[#1e3a8a] font-black mt-1">৩.</span> 
                    <div><strong className="text-slate-800">নেগেটিভ মার্কিং:</strong> প্রতিটি সঠিক উত্তরের জন্য ১ নম্বর পাবেন এবং প্রতিটি ভুল উত্তরের জন্য <strong className="text-red-600">০.২৫ নম্বর</strong> কাটা হবে।</div>
                  </li>
                  {userPlan === 'Free' && (
                    <li className="flex items-start gap-3 text-red-600 bg-red-50 p-4 rounded-xl border border-red-200 mt-6 shadow-inner">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 shrink-0 mt-0.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                      <div className="text-sm">ফ্রি প্ল্যানে আপনি সপ্তাহে ১টি (সর্বোচ্চ ২০টি প্রশ্নের) মডেল টেস্ট দিতে পারবেন এবং OMR সুবিধা পাবেন না।</div>
                    </li>
                  )}
                </ul>
              </div>

              {questions.length === 0 ? (
                <div className="text-center p-6 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-red-600 font-bold">এই ক্যাটাগরিতে কোনো প্রশ্ন পাওয়া যায়নি।</p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button onClick={() => startExam('standard')} className="px-8 py-4 bg-[#1e3a8a] text-white font-black rounded-xl shadow-[0_10px_20px_rgba(30,58,138,0.2)] hover:-translate-y-1 transition-transform">
                    সাধারণ পরীক্ষা শুরু করুন
                  </button>
                  <button onClick={() => startExam('omr')} disabled={!planFeatures.canAccessOMR} className={`px-8 py-4 font-black rounded-xl border-2 transition-all flex items-center justify-center gap-2 ${!planFeatures.canAccessOMR ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' : 'bg-white text-[#1e3a8a] border-[#1e3a8a] hover:bg-blue-50 shadow-sm hover:-translate-y-1'}`}>
  {!planFeatures.canAccessOMR ? (
    <><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg> OMR মোড (লকড)</>
  ) : 'OMR শিট সহ পরীক্ষা দিন'}
</button>
                </div>
              )}
            </div>
          </div>
        )}

        {examState === 'active' && (
          <div className={`flex flex-col lg:flex-row gap-8 items-start relative animate-fadeIn ${examMode === 'omr' ? 'pb-[40vh] lg:pb-0' : ''}`}>
            
            <div className={`w-full ${examMode === 'omr' ? 'lg:w-[65%]' : 'max-w-4xl mx-auto'} space-y-6`}>
              {questions.map((q, index) => {
                const hasAnswered = !!answers[q.id];
                return (
                  <div key={q.id} id={`q-${index}`} className={`bg-white p-6 md:p-8 rounded-3xl border shadow-sm transition-all ${hasAnswered ? 'border-blue-200 bg-slate-50/50' : 'border-slate-200 hover:border-blue-300'}`}>
                    <div className="mb-4">
                      {q.subject && <span className="text-[10px] text-[#1e3a8a] bg-blue-50 font-black tracking-wider uppercase px-3 py-1 rounded-md border border-blue-100">{q.subject}</span>}
                    </div>
                    <h3 className={`text-lg font-bold mb-6 leading-relaxed ${hasAnswered ? 'text-slate-600' : 'text-slate-800'}`}>
                      <span className="text-[#1e3a8a] font-black mr-2">{toBn(index + 1)}.</span>{q.cleanQuestion}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {['a', 'b', 'c', 'd'].map((opt, i) => {
                        const label = ['ক', 'খ', 'গ', 'ঘ'][i];
                        const optKey = `option_${opt}`;
                        const isSelected = answers[q.id] === opt;
                        
                        let bgClass = 'bg-white border-slate-200 text-slate-700 hover:border-[#1e3a8a]';
                        let iconClass = 'border-slate-300 text-slate-400 bg-white';

                        if (isSelected) {
                          bgClass = 'bg-blue-50 border-blue-500 shadow-inner text-blue-900';
                          iconClass = 'bg-[#1e3a8a] border-[#1e3a8a] text-white';
                        } else if (hasAnswered) {
                          bgClass = 'bg-slate-50 border-slate-100 text-slate-400 opacity-60';
                        }

                        return (
                          <button key={optKey} onClick={() => handleAnswerSelect(q.id, opt)} disabled={hasAnswered} className={`text-left flex items-start p-4 rounded-xl border text-sm transition-all ${bgClass} ${hasAnswered ? 'cursor-default' : ''}`}>
                            <span className={`w-5 h-5 flex shrink-0 items-center justify-center rounded-full border text-[10px] mr-3 font-black transition-colors ${iconClass}`}>{label}</span>
                            <span className="font-medium leading-snug">{q[optKey]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {examMode === 'omr' && (
              <div className="w-full lg:w-[35%] shrink-0 fixed bottom-0 left-0 right-0 z-[100] lg:sticky lg:top-24 lg:z-40 h-max">
                <div className="bg-white lg:rounded-3xl rounded-t-[2rem] shadow-[0_-15px_40px_rgba(0,0,0,0.15)] lg:shadow-md border-t-2 border-blue-100 lg:border border-slate-200 p-4 lg:p-6 max-h-[45vh] lg:max-h-[80vh] overflow-y-auto custom-scrollbar">
                  <div className="flex justify-between items-center mb-4 lg:mb-6 border-b border-slate-100 pb-3">
                    <h2 className="text-lg lg:text-xl font-black text-[#1e3a8a] uppercase tracking-widest">OMR Sheet</h2>
                    <button onClick={requestSubmit} className="lg:hidden bg-[#fbbf24] text-[#1e3a8a] px-4 py-1.5 rounded-lg font-bold text-sm shadow-sm">জমা দিন</button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-x-4 gap-y-3 pb-4">
                    {questions.map((q, index) => (
                      <div key={`omr-${q.id}`} className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-100">
                        <span className="w-6 text-center font-black text-slate-400 text-sm border-r border-slate-200 pr-1">{toBn(index + 1)}</span>
                        <div className="flex gap-1.5 pl-1.5">
                          {['a', 'b', 'c', 'd'].map(opt => {
                            const isSelected = answers[q.id] === opt;
                            const hasAnswered = !!answers[q.id];
                            return (
                              <button
                                key={opt}
                                disabled={hasAnswered}
                                onClick={() => {
                                  document.getElementById(`q-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  handleAnswerSelect(q.id, opt);
                                }}
                                className={`w-7 h-7 rounded-full border-2 text-[9px] font-bold flex items-center justify-center transition-all ${isSelected ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white' : hasAnswered ? 'border-slate-200 text-slate-300 bg-white cursor-default' : 'border-slate-300 text-slate-400 bg-white hover:border-[#1e3a8a]'}`}
                              >
                                {opt === 'a' ? 'ক' : opt === 'b' ? 'খ' : opt === 'c' ? 'গ' : 'ঘ'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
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
                  <p className="text-2xl font-black text-slate-700">{toBn(score.unattempted)}</p>
                </div>
                <div className="bg-yellow-50 p-5 rounded-2xl border border-yellow-200 text-center">
                  <p className="text-yellow-600 text-xs font-bold uppercase mb-1">সময় লেগেছে</p>
                  <p className="text-2xl font-black text-yellow-700 tabular-nums">{formatTime(score.timeTaken)}</p>
                </div>
              </div>

              <div className="flex justify-center gap-4">
                <button onClick={() => window.location.reload()} className="px-8 py-3 bg-[#1e3a8a] text-white font-bold rounded-xl shadow-md hover:-translate-y-1 transition-transform">নতুন পরীক্ষা দিন</button>
                <Link href="/dashboard" className="px-8 py-3 bg-white text-[#1e3a8a] border-2 border-[#1e3a8a] font-bold rounded-xl shadow-sm hover:bg-blue-50 transition-colors">ড্যাশবোর্ড</Link>
              </div>
            </div>

            <div className="mt-12 space-y-6">
              <h2 className="text-2xl font-black text-[#1e3a8a] mb-6 text-center border-b border-slate-200 pb-4">উত্তরপত্র পর্যালোচনা</h2>
              {questions.map((q, index) => {
                const userAnswer = answers[q.id];
                const isCorrect = userAnswer === q.correct_answer;
                const isBookmarked = bookmarks.includes(q.id.toString());
                
                let borderColor = 'border-slate-200';
                if (userAnswer) {
                  borderColor = isCorrect ? 'border-green-400 bg-green-50/30' : 'border-red-400 bg-red-50/30';
                }

                return (
                  <div key={`review-${q.id}`} className={`bg-white p-6 rounded-3xl border-2 shadow-sm ${borderColor} relative group`}>
                    
                    {/* --- Bookmark Button inside Review --- */}
                    <button 
                      onClick={() => toggleBookmark(q.id.toString())}
                      className={`absolute top-6 right-6 p-2 rounded-xl transition-all border ${isBookmarked ? 'bg-yellow-50 border-yellow-200 text-yellow-500 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-yellow-500 hover:bg-yellow-50/50'}`}
                      title={isBookmarked ? "গুরুত্বপূর্ণ তালিকা থেকে সরান" : "গুরুত্বপূর্ণ তালিকায় রাখুন"}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={isBookmarked ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2.5} className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                      </svg>
                    </button>

                    <div className="flex items-center gap-2 mb-2 pr-10 flex-wrap">
                      {q.subject && <span className="text-[10px] text-[#1e3a8a] bg-blue-50 font-black uppercase px-2.5 py-0.5 rounded border border-blue-100">{q.subject}</span>}
                      {q.is_common && <span className="text-[10px] text-green-700 bg-green-50 font-black uppercase px-2.5 py-0.5 rounded border border-green-100">বিগত কমন {q.common_in_year && `(${q.common_in_year})`}</span>}
                    </div>

                    <h3 className="text-lg font-bold text-slate-800 mb-4 leading-relaxed pr-10">
                      <span className="text-[#1e3a8a] font-black mr-2">{toBn(index + 1)}.</span>
                      {q.cleanQuestion}
                    </h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                      {['a', 'b', 'c', 'd'].map((opt, i) => {
                        const label = ['ক', 'খ', 'গ', 'ঘ'][i];
                        const optKey = `option_${opt}`;
                        let optClass = 'bg-slate-50 border-slate-200 text-slate-600';
                        
                        if (q.correct_answer === opt) optClass = 'bg-green-100 border-green-500 text-green-800 font-bold';
                        else if (userAnswer === opt && !isCorrect) optClass = 'bg-red-100 border-red-500 text-red-800 font-bold line-through';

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
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f8f9fa; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}} />
    </div>
  );
}
