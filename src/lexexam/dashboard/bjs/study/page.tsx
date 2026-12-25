'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { useRouter } from '@/compat/next-navigation';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);
const optionMap: Record<string, string> = { option_a: 'ক', option_b: 'খ', option_c: 'গ', option_d: 'ঘ' };
const bnToEnMap: Record<string, string> = { 'ক': 'option_a', 'খ': 'option_b', 'গ': 'option_c', 'ঘ': 'option_d' };

// অপশনের ভেতর থেকে "ক)", "খ)", "a)", "b." ইত্যাদি মুছে ফেলার ফাংশন
const cleanOptionText = (text: string) => {
  if (!text) return '';
  return text.replace(/^[\s]*[কখগঘabcdABCD][\.\)\-]\s*/, '').trim();
};

export default function BjsStudyMode() {
  const router = useRouter();
  const [allQuestions, setAllQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPlan, setUserPlan] = useState('Free');
  
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedChapter, setSelectedChapter] = useState<string>('');
  
  const [dynamicSubjects, setDynamicSubjects] = useState<string[]>([]);
  const [availableChapters, setAvailableChapters] = useState<string[]>([]);
  
  const [globalShowAnswers, setGlobalShowAnswers] = useState(false);
  const [visibleAnswers, setVisibleAnswers] = useState<Record<number, boolean>>({});

  const [showOnlyCommon, setShowOnlyCommon] = useState(false);
  const [showOnlyBookmarks, setShowOnlyBookmarks] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const QUESTIONS_PER_PAGE = 200;

  // Ratings State
  const [questionRatings, setQuestionRatings] = useState<Record<number, { total: number, count: number, userRating: number | null }>>({});

  useEffect(() => {
    async function fetchQuestionsAndBookmarks() {
      try {
        const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
        const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
        const token = localStorage.getItem('lexamgo_token');
        const userId = localStorage.getItem('lexamgo_userid');

        if (!token) { window.location.href = '/lexexam/login'; return; }

        const apiHeaders = { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` };

        const profileRes = await fetch(`${rawUrl.trim()}/rest/v1/profiles?id=eq.${userId}`, { headers: apiHeaders });
        const profileData = await profileRes.json();
        setUserPlan(profileData[0]?.plan_name || 'Free');

        const bookmarkRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_bookmarks?user_id=eq.${userId}&select=question_id`, { headers: apiHeaders });
        if (bookmarkRes.ok) {
          const bData = await bookmarkRes.json();
          setBookmarks(bData.map((b: any) => b.question_id.toString()));
        }

        let allFetchedData: any[] = [];
        const limit = 1000;

        // ১. প্রথমে BJS টেবিল থেকে সব প্রশ্ন ফেচ করা
        let bjsOffset = 0;
        let keepBjsFetching = true;
        while (keepBjsFetching) {
          const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/bjs_questions?select=*&limit=${limit}&offset=${bjsOffset}`, { headers: apiHeaders });
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            allFetchedData = [...allFetchedData, ...data];
            if (data.length < limit) { keepBjsFetching = false; } else { bjsOffset += limit; }
          } else { keepBjsFetching = false; }
        }

        // ২. এরপর বার কাউন্সিল টেবিল থেকে সব প্রশ্ন ফেচ করা
        let bcOffset = 0;
        let keepBcFetching = true;
        while (keepBcFetching) {
          const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/questions?select=*&limit=${limit}&offset=${bcOffset}`, { headers: apiHeaders });
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            allFetchedData = [...allFetchedData, ...data];
            if (data.length < limit) { keepBcFetching = false; } else { bcOffset += limit; }
          } else { keepBcFetching = false; }
        }
        
        const processedData = allFetchedData.map((q: any) => {
          let cAns = q.correct_answer ? q.correct_answer.toString().trim().toLowerCase() : '';
          let correctKey = ['option_a', 'option_b', 'option_c', 'option_d'].find(k => q[k] && q[k].toString().trim().toLowerCase() === cAns) || cAns;
          if (['ক', 'খ', 'গ', 'ঘ'].includes(cAns)) correctKey = bnToEnMap[cAns as string] || 'unknown';
          if (['a', 'b', 'c', 'd'].includes(cAns)) correctKey = `option_${cAns}`;
          return { ...q, correctKey };
        });

        setAllQuestions(processedData);
        const subjects = Array.from(new Set(processedData.map((q: any) => q.subject).filter(Boolean)));
        setDynamicSubjects(subjects as string[]);
        setLoading(false);
      } catch (error) { setLoading(false); }
    }
    fetchQuestionsAndBookmarks();
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      const subjectQs = allQuestions.filter(q => q.subject === selectedSubject);
      const chapters = Array.from(new Set(subjectQs.map(q => q.chapter).filter(c => c && c !== 'সাধারণ')));
      setAvailableChapters(chapters as string[]);
      setSelectedChapter(''); 
    } else {
      setAvailableChapters([]);
      setSelectedChapter('');
    }
  }, [selectedSubject, allQuestions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedSubject, selectedChapter, showOnlyCommon, showOnlyBookmarks]);

  const toggleBookmark = async (qId: string) => {
    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    if (!token || !userId) return;
    const apiHeaders = { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
    const isBookmarked = bookmarks.includes(qId);
    
    if (isBookmarked) setBookmarks(bookmarks.filter(id => id !== qId));
    else setBookmarks([...bookmarks, qId]);

    try {
      if (isBookmarked) {
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_bookmarks?user_id=eq.${userId}&question_id=eq.${qId}`, { method: 'DELETE', headers: apiHeaders });
      } else {
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_bookmarks`, {
          method: 'POST', headers: apiHeaders, body: JSON.stringify({ user_id: userId, question_id: parseInt(qId) })
        });
      }
    } catch (e) { console.error('Bookmark sync failed'); }
  };

  const planFeatures = getUserPlanFeatures(userPlan, 'BJS_WRITTEN');
  const freeAllowedSubject = dynamicSubjects.length > 0 ? dynamicSubjects[0] : '';
  const isSubjectLockedForFree = !planFeatures.canAccessStudyModeAll && selectedSubject !== '' && selectedSubject !== freeAllowedSubject;
  
  let filteredQuestions = allQuestions.filter(q => {
    if (q.is_theory) return false;
    if (selectedSubject && q.subject !== selectedSubject) return false;
    if (selectedChapter && q.chapter !== selectedChapter) return false;
    if (showOnlyCommon && !q.is_common) return false;
    if (showOnlyBookmarks && !bookmarks.includes(q.id.toString())) return false;
    return true;
  });

  const isFreeLimited = planFeatures.maxMCQPerExam !== Infinity && filteredQuestions.length > planFeatures.maxMCQPerExam;
  if (planFeatures.maxMCQPerExam !== Infinity) {
    filteredQuestions = filteredQuestions.slice(0, planFeatures.maxMCQPerExam);
  }

  const totalPages = Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE);
  const currentPaginatedQuestions = filteredQuestions.slice((currentPage - 1) * QUESTIONS_PER_PAGE, currentPage * QUESTIONS_PER_PAGE);

  useEffect(() => {
    async function fetchRatingsForCurrentPage() {
      if (currentPaginatedQuestions.length === 0) return;
      const qIds = currentPaginatedQuestions.map(q => q.id).join(',');
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');

      try {
        const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/question_ratings?question_id=in.(${qIds})`, {
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        const newRatings: any = {};
        currentPaginatedQuestions.forEach(q => newRatings[q.id] = { total: 0, count: 0, userRating: null });

        if (Array.isArray(data)) {
          data.forEach((r: any) => {
             if (newRatings[r.question_id]) {
                 newRatings[r.question_id].total += r.rating;
                 newRatings[r.question_id].count += 1;
                 if (r.user_id === userId) newRatings[r.question_id].userRating = r.rating;
             }
          });
        }
        setQuestionRatings(prev => ({...prev, ...newRatings}));
      } catch (err) { console.error(err); }
    }
    fetchRatingsForCurrentPage();
  }, [currentPaginatedQuestions]);

  const handleRatingSubmit = async (qId: number, ratingVal: number) => {
    if (userPlan === 'Free') {
        alert('রেটিং দিতে প্রিমিয়াম বা প্রো প্যাকেজ আপগ্রেড করুন!');
        return;
    }
    if (questionRatings[qId]?.userRating) {
        alert('আপনি ইতিমধ্যে এই প্রশ্নের রেটিং দিয়েছেন!');
        return;
    }
    
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');

    try {
        await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/question_ratings`, {
            method: 'POST',
            headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body: JSON.stringify({ user_id: userId, question_id: qId, rating: ratingVal })
        });

        setQuestionRatings(prev => ({
            ...prev,
            [qId]: {
                total: (prev[qId]?.total || 0) + ratingVal,
                count: (prev[qId]?.count || 0) + 1,
                userRating: ratingVal
            }
        }));
        alert('আপনার রেটিং সফলভাবে সেভ হয়েছে!');
    } catch (err) { alert('রেটিং সেভ করতে সমস্যা হয়েছে।'); }
  };

  const currentTheory = allQuestions.find(q => q.is_theory && q.subject === selectedSubject && (selectedChapter ? q.chapter === selectedChapter : true));

  const startChapterExam = () => router.push(`/dashboard/bjs/exam?subject=${encodeURIComponent(selectedSubject)}&chapter=${encodeURIComponent(selectedChapter)}`);

  if (loading) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center text-[#1e3a8a] text-2xl font-bold font-kalpurush animate-pulse">স্টাডি ম্যাটেরিয়াল লোড হচ্ছে...</div>;

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 py-10 px-4 md:px-8 font-kalpurush selection:bg-blue-600 selection:text-white max-w-full overflow-x-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white p-6 rounded-[2rem] border border-blue-100 mb-10 shadow-sm relative z-10">
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
            <div className="w-full lg:w-auto text-center lg:text-left">
              <Link href="/dashboard/bjs" className="text-[#1e3a8a] hover:underline mb-2 inline-flex items-center gap-1.5 font-bold text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
                বিজেএস ড্যাশবোর্ডে ফিরে যান
              </Link>
              <h1 className="text-3xl font-black text-[#1e3a8a]">BJS স্মার্ট স্টাডি মোড</h1>
            </div>
            <div className="flex flex-col xl:flex-row gap-4 w-full lg:w-auto items-stretch xl:items-center">
              <div className="flex flex-wrap justify-center lg:justify-start gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                <button onClick={() => setShowOnlyCommon(!showOnlyCommon)} className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${showOnlyCommon ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.151-.377.702-.377.853 0l2.316 5.765 6.202.484c.414.032.58.54.279.833l-4.704 4.56 1.415 6.136c.094.41-.33.713-.697.496L12 18.232l-5.462 3.129c-.368.21-.791-.094-.697-.496l1.415-6.136-4.704-4.56c-.3-.293-.135-.801.279-.833l6.203-.484 2.315-5.765z" /></svg> বিগত সালের কমন
                </button>
                <button onClick={() => setShowOnlyBookmarks(!showOnlyBookmarks)} className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${showOnlyBookmarks ? 'bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" /></svg> গুরুত্বপূর্ণ প্রশ্ন ({toBn(bookmarks.length)})
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex gap-4">
                <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className="bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3.5 outline-none focus:border-blue-500 font-bold text-sm transition-all">
                  <option value="">সকল বিষয়</option>
                  {dynamicSubjects.map((sub, i) => <option key={i} value={sub}>{sub} {userPlan === 'Free' && sub !== freeAllowedSubject ? ' 🔒' : ''}</option>)}
                </select>
                <select value={selectedChapter} onChange={(e) => setSelectedChapter(e.target.value)} disabled={!selectedSubject || availableChapters.length === 0 || isSubjectLockedForFree} className="bg-slate-50 text-slate-800 border border-slate-200 rounded-xl p-3.5 outline-none focus:border-blue-500 font-bold text-sm transition-all disabled:opacity-50">
                  <option value="">সকল অধ্যায়</option>
                  {availableChapters.map((ch, i) => <option key={i} value={ch}>{ch}</option>)}
                </select>
              </div>
              <button onClick={() => setGlobalShowAnswers(!globalShowAnswers)} disabled={isSubjectLockedForFree} className={`px-6 py-3.5 rounded-xl font-bold transition-all text-sm shadow-md disabled:opacity-50 flex items-center justify-center gap-2 ${globalShowAnswers ? 'bg-[#fbbf24] text-[#1e3a8a]' : 'bg-[#1e3a8a] text-white hover:bg-blue-800'}`}>
                {globalShowAnswers ? <>উত্তর লুকান</> : <>সব উত্তর দেখান</>}
              </button>
            </div>
          </div>
        </div>

        {isSubjectLockedForFree ? (
          <div className="bg-white p-12 rounded-[2rem] border border-blue-100 shadow-md text-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-20 h-20 mx-auto text-slate-300 mb-6"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
            <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">এই আইনটি লক করা আছে</h2>
            <p className="text-slate-600 mb-8 font-medium text-lg">ফ্রি প্ল্যানে আপনি শুধুমাত্র <strong className="text-[#1e3a8a]">"{freeAllowedSubject}"</strong> এর স্টাডি ম্যাটেরিয়াল পড়তে পারবেন। সম্পূর্ণ আনলিমিটেড এক্সেস পেতে আপনার প্যাকেজটি আপগ্রেড করুন।</p>
            <Link href="/#pricing" className="inline-block px-10 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black text-lg rounded-xl shadow-md hover:-translate-y-1 transition-transform">প্যাকেজ আপগ্রেড করুন</Link>
          </div>
        ) : (
          <>
            {currentTheory && !showOnlyBookmarks && !showOnlyCommon && (
              <div className="mb-10 bg-gradient-to-br from-blue-50 to-white p-8 rounded-[2rem] border border-blue-200 shadow-md relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-[#1e3a8a]"></div>
                <h3 className="text-xl font-black text-[#1e3a8a] mb-4 flex items-center gap-2">তাত্ত্বিক আলোচনা ও নোটস</h3>
                <div className="text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">{currentTheory.question}</div>
              </div>
            )}

            {filteredQuestions.length === 0 && !currentTheory ? (
              <div className="text-center py-32 bg-white rounded-[2rem] border border-blue-50 shadow-sm">
                <p className="text-slate-500 text-xl font-bold">এই ক্যাটাগরিতে কোনো প্রশ্ন পাওয়া যায়নি।</p>
              </div>
            ) : (
              <div className="space-y-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {currentPaginatedQuestions.map((q, pageIndex) => {
                    const globalIndex = (currentPage - 1) * QUESTIONS_PER_PAGE + pageIndex;
                    const isAnswerVisible = globalShowAnswers || visibleAnswers[q.id];
                    const cleanQuestionText = q.question ? q.question.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '') : '';
                    const isBookmarked = bookmarks.includes(q.id.toString());
                    
                    const ratingData = questionRatings[q.id] || { total: 0, count: 0, userRating: null };
                    const avgRating = ratingData.count > 0 ? Math.round(ratingData.total / ratingData.count) : 0;

                    return (
                      <div key={q.id} className="p-6 md:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-blue-300 hover:shadow-md transition-all relative group">
                        <div>
                          <div className="flex justify-between items-start mb-4 gap-4">
                            <div className="flex flex-wrap gap-2">
                              {q.subject && <span className="text-[10px] text-[#1e3a8a] bg-blue-50 font-black uppercase px-3 py-1 rounded-md border border-blue-100">{q.subject}</span>}
                              {q.chapter && q.chapter !== 'ordinary' && q.chapter !== 'সাধারণ' && <span className="text-[10px] text-amber-700 bg-amber-50 font-black uppercase px-3 py-1 rounded-md border border-amber-100">{q.chapter}</span>}
                              {q.is_common && <span className="text-[10px] text-green-700 bg-green-50 font-black uppercase px-3 py-1 rounded-md border border-green-100 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>কমন {q.common_in_year ? `(${q.common_in_year})` : ''}</span>}
                            </div>
                            <button onClick={() => toggleBookmark(q.id.toString())} className={`p-2 rounded-xl transition-all border ${isBookmarked ? 'bg-yellow-50 border-yellow-200 text-yellow-500 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-yellow-500 hover:bg-yellow-50/50'}`}>
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={isBookmarked ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2.5} className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" /></svg>
                            </button>
                          </div>
                          
                          <h3 className="text-base md:text-lg text-slate-800 font-bold mb-6 leading-relaxed">
                            <span className="text-[#1e3a8a] font-black mr-2">{toBn(globalIndex + 1)}.</span>{cleanQuestionText}
                          </h3>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                            {['option_a', 'option_b', 'option_c', 'option_d'].map((optKey, i) => {
                              const label = ['ক', 'খ', 'গ', 'ঘ'][i];
                              const isCorrect = optKey === q.correctKey;
                              const highlightClass = (isAnswerVisible && isCorrect) ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold shadow-inner' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100';
                              
                              // --- FIXED: অপশনের ভেতর থেকে ডাবল ক, খ মুছে ফেলার লজিক ব্যবহার ---
                              const cleanOption = cleanOptionText(q[optKey]);
                              
                              return (
                                <div key={optKey} className={`flex items-start p-4 rounded-xl border text-sm transition-all ${highlightClass}`}>
                                  <span className="mr-3 opacity-60 font-black">({label})</span>
                                  <span className="leading-snug">{cleanOption}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="mt-auto border-t border-slate-100 pt-5">
                          {!isAnswerVisible ? (
                            <button onClick={() => setVisibleAnswers(p => ({ ...p, [q.id]: true }))} className="text-sm font-bold text-blue-600 hover:text-blue-800 flex items-center gap-2">
                              উত্তর ও ব্যাখ্যা দেখুন
                            </button>
                          ) : (
                            <div className="animate-fadeIn bg-slate-50 p-4 rounded-xl border border-slate-200">
                              <p className="text-green-600 font-black text-sm mb-2">সঠিক উত্তর: {optionMap[q.correctKey as string] || 'অজানা'}</p>
                              {q.explanation && (
                                <div className="mt-3 pt-3 border-t border-slate-200">
                                  <span className="text-slate-400 text-xs font-black uppercase tracking-widest block mb-1">ব্যাখ্যা</span>
                                  <p className="text-slate-600 text-sm leading-relaxed font-medium">{q.explanation}</p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 5-Star Rating System UI */}
                          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50 p-3 rounded-xl">
                            <div>
                              <p className="text-[11px] text-slate-500 font-bold mb-1">এটি ইউজারের রিভিউ, আপনি গুরুত্বপূর্ণ মনে করলে রেটিং দিতে পারেন।</p>
                              <p className="text-xs text-[#1e3a8a] font-black">{toBn(ratingData.count)} জন ইউজার এটিকে গুরুত্বপূর্ণ মনে করেন।</p>
                            </div>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map(star => {
                                const isFilled = (ratingData.userRating && star <= ratingData.userRating) || (!ratingData.userRating && star <= avgRating);
                                return (
                                  <button 
                                    key={star} 
                                    onClick={() => handleRatingSubmit(q.id, star)}
                                    disabled={userPlan === 'Free' || ratingData.userRating !== null}
                                    title={userPlan === 'Free' ? "রেটিং দিতে প্রিমিয়াম প্যাকেজ কিনুন" : "রেটিং দিন"}
                                    className={`transition-all ${userPlan === 'Free' || ratingData.userRating !== null ? 'cursor-not-allowed opacity-70' : 'hover:scale-110'}`}
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={isFilled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} className={`w-5 h-5 ${isFilled ? 'text-amber-400' : 'text-slate-300'}`}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.151-.377.702-.377.853 0l2.316 5.765 6.202.484c.414.032.58.54.279.833l-4.704 4.56 1.415 6.136c.094.41-.33.713-.697.496L12 18.232l-5.462 3.129c-.368.21-.791-.094-.697-.496l1.415-6.136-4.704-4.56c-.3-.293-.135-.801.279-.833l6.203-.484 2.315-5.765z" />
                                    </svg>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* --- Pagination --- */}
                {totalPages > 1 && (
                  <div className="w-full flex justify-center mt-12 mb-8 px-2">
                    <div className="flex flex-wrap justify-center items-center gap-2 bg-white p-3 sm:p-4 rounded-3xl border border-slate-200 shadow-sm max-w-full">
                      <button
                        onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        disabled={currentPage === 1}
                        className="px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold bg-slate-50 text-[#1e3a8a] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-all flex items-center gap-1 text-xs sm:text-sm md:text-base"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
                        <span className="hidden xs:inline">পূর্ববর্তী</span>
                      </button>

                      <div className="flex items-center gap-1 sm:gap-1.5 px-1 sm:px-2">
                        {(() => {
                          const maxVisiblePages = 4;
                          let startPage = Math.max(1, currentPage - 1);
                          let endPage = startPage + maxVisiblePages - 1;

                          if (endPage > totalPages) {
                            endPage = totalPages;
                            startPage = Math.max(1, endPage - maxVisiblePages + 1);
                          }

                          return Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i).map(page => (
                            <button
                              key={page}
                              onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl font-black transition-all text-xs sm:text-sm md:text-base flex items-center justify-center ${currentPage === page ? 'bg-[#1e3a8a] text-white shadow-md' : 'bg-transparent text-slate-600 hover:bg-slate-100'}`}
                            >
                              {toBn(page)}
                            </button>
                          ));
                        })()}
                      </div>

                      <button
                        onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        disabled={currentPage === totalPages}
                        className="px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold bg-slate-50 text-[#1e3a8a] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-all flex items-center gap-1 text-xs sm:text-sm md:text-base"
                      >
                        <span className="hidden xs:inline">পরবর্তী</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                      </button>
                    </div>
                  </div>
                )}

                {isFreeLimited && (
                  <div className="bg-gradient-to-r from-blue-900 to-[#1e3a8a] p-10 rounded-[2rem] text-center text-white shadow-xl mt-8">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto text-blue-300 mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                    <h3 className="text-2xl font-black mb-3">অধ্যায়ের বাকি অংশ আনলক করুন</h3>
                    <p className="text-blue-200 font-medium mb-6">ফ্রি অ্যাকাউন্টে প্রতিদিন ২০টি ফ্রি MCQ পড়ার সুযোগ রয়েছে। আনলিমিটেড প্রশ্ন পড়তে প্যাকেজ আপগ্রেড করুন।</p>
                    <Link href="/#pricing" className="inline-block px-8 py-3 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl hover:scale-105 transition-transform shadow-md">প্যাকেজ দেখুন</Link>
                  </div>
                )}

                {selectedSubject && selectedChapter && !isFreeLimited && (
                  <div className="bg-white border-2 border-blue-500 border-dashed p-10 rounded-[2rem] text-center shadow-lg mt-10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto text-blue-500 mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                    <h3 className="text-2xl font-black text-[#1e3a8a] mb-2">{selectedChapter} অধ্যায় পড়া শেষ?</h3>
                    <p className="text-slate-500 font-medium mb-8">এখন আপনি এই নির্দিষ্ট অধ্যায়ের উপর পরীক্ষা দিয়ে নিজেকে যাচাই করতে পারেন।</p>
                    <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3">
                    <button onClick={startChapterExam} className="rounded-2xl bg-gradient-to-r from-[#17316f] to-[#3158b8] px-8 py-4 text-lg font-black text-white shadow-xl shadow-blue-200 transition-all hover:-translate-y-1 hover:shadow-2xl">
                      এই অধ্যায়ের উপর পরীক্ষা দিন
                    </button>
                    <button onClick={() => router.push(`/dashboard/bjs/exam?subject=${encodeURIComponent(selectedSubject)}&chapter=${encodeURIComponent(selectedChapter)}&adaptive=1`)} className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-100 to-yellow-50 px-8 py-4 text-lg font-black text-amber-950 shadow-lg shadow-amber-100 transition-all hover:-translate-y-1 hover:shadow-xl">
                      দুর্বলতা-ভিত্তিক স্মার্ট পরীক্ষা
                    </button>
                    <Link href="/dashboard/analytics?track=bjs" className="rounded-2xl border border-slate-200 bg-white px-8 py-4 text-lg font-black text-[#1e3a8a] shadow-md transition-all hover:-translate-y-1 hover:border-blue-300">
                      পারফরম্যান্স বিশ্লেষণ
                    </Link>
                  </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.maateen.me/kalpurush/font.css'); .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; } .animate-fadeIn { animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards; } @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}} />
    </div>
  );
}
