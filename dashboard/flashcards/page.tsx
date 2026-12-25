'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function FlashcardsPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);
  const [userPlan, setUserPlan] = useState('Free');
  
  // NEW: স্মার্ট ট্যাব স্টেট
  const [activeTab, setActiveTab] = useState<'bar_council' | 'bjs'>('bar_council');

  useEffect(() => {
    async function fetchFlashcards() {
      setLoading(true);
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');

      if (!token || !userId) { window.location.href = '/lexexam/login'; return; }

      // ১. প্ল্যান চেক করা
      const profileRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/profiles?id=eq.${userId}`, { headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` } });
      const profileData = await profileRes.json();
      const planName = profileData[0]?.plan_name || 'Free';
      setUserPlan(planName);
      const planFeatures = getUserPlanFeatures(planName, 'GLOBAL');

      if (!planFeatures.canAccessFlashcards) {
        setHasAccess(false);
        setLoading(false);
        return;
      }

      // ২. প্রশ্ন ফেচ করা (ট্যাব অনুযায়ী নির্দিষ্ট টেবিল থেকে)
      try {
        const endpoint = activeTab === 'bjs' ? 'bjs_questions' : 'questions';
        const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/${endpoint}?select=*&is_theory=eq.false&limit=200`, { 
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` } 
        });
        const data = await response.json();
        
        // --- ডাটা ক্লিনিং ---
        const cleanData = data.map((q: any) => {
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
          
          return { ...q, correct_answer: normAns };
        });

        const shuffled = cleanData.sort(() => 0.5 - Math.random()).slice(0, 50);
        setQuestions(shuffled);
        setCurrentIndex(0);
        setIsFlipped(false);
      } catch (error) { console.error(error); } finally { setLoading(false); }
    }
    fetchFlashcards();
  }, [activeTab]);

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => setCurrentIndex((prev) => (prev + 1) % questions.length), 150);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => setCurrentIndex((prev) => (prev - 1 + questions.length) % questions.length), 150);
  };

  if (loading) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-kalpurush text-[#1e3a8a] font-bold text-xl animate-pulse">ফ্ল্যাশ কার্ড প্রস্তুত হচ্ছে...</div>;

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-white p-10 rounded-3xl shadow-xl max-w-lg text-center border border-slate-200">
          <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10 text-amber-500"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
          </div>
          <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">ফিচারটি লক করা আছে</h2>
          <p className="text-slate-600 mb-8 font-medium leading-relaxed">"কুইক রিভিশন ফ্ল্যাশ কার্ডস" শুধুমাত্র প্রিমিয়াম প্ল্যানের ইউজারদের জন্য উন্মুক্ত। পরীক্ষার আগে দ্রুত রিভিশন দিতে প্যাকেজ আপগ্রেড করুন।</p>
          <Link href="/#pricing" className="inline-block px-8 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl shadow-md hover:-translate-y-1 transition-transform">প্যাকেজ দেখুন</Link>
          <div className="mt-6"><Link href="/dashboard" className="text-blue-600 hover:underline font-bold text-sm">ড্যাশবোর্ডে ফিরে যান</Link></div>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 py-10 px-4 md:px-8 font-kalpurush flex flex-col items-center max-w-full overflow-x-hidden">
      <div className="w-full max-w-4xl mb-6 flex justify-between items-center">
        <Link href="/dashboard" className="text-[#1e3a8a] hover:underline font-bold text-sm flex items-center gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
          ড্যাশবোর্ড
        </Link>
        <span className="bg-amber-100 text-amber-700 font-black px-4 py-1.5 rounded-full text-sm shadow-sm border border-amber-200">
          কার্ড: {questions.length > 0 ? `${toBn(currentIndex + 1)} / ${toBn(questions.length)}` : '০ / ০'}
        </span>
      </div>

      {/* NEW: স্মার্ট ট্যাব */}
      <div className="w-full max-w-4xl flex justify-center mb-8">
        <div className="bg-slate-200/70 p-1.5 rounded-full flex gap-1 shadow-inner border border-slate-300/50">
          <button 
            onClick={() => setActiveTab('bar_council')} 
            className={`px-6 py-2 rounded-full font-bold text-sm transition-all ${activeTab === 'bar_council' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-600 hover:text-[#1e3a8a]'}`}
          >
            বার কাউন্সিল
          </button>
          <button 
            onClick={() => setActiveTab('bjs')} 
            className={`px-6 py-2 rounded-full font-bold text-sm transition-all ${activeTab === 'bjs' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-600 hover:text-[#1e3a8a]'}`}
          >
            বিজেএস (BJS)
          </button>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="w-full max-w-4xl bg-white p-10 rounded-3xl text-center shadow-sm border border-slate-200">
          <p className="text-slate-500 font-bold text-lg">এই বিভাগে কোনো ফ্ল্যাশ কার্ড পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="w-full max-w-4xl mb-10 perspective-1000">
          <div 
            className={`relative w-full h-[490px] sm:h-[450px] md:h-[490px] transition-transform duration-500 transform-style-3d cursor-pointer shadow-[0_20px_50px_-10px_rgba(30,58,138,0.15)] rounded-[2.5rem] ${isFlipped ? 'rotate-y-180' : ''}`}
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <div className="absolute w-full h-full backface-hidden bg-white rounded-[2.5rem] border-2 border-blue-50 p-6 md:p-10 flex flex-col justify-between items-center text-center">
              <div className="w-full flex flex-col items-center shrink-0">
                {currentQ?.subject && <span className="text-[10px] text-blue-600 bg-blue-50 font-black uppercase tracking-widest px-3 py-1 rounded-md mb-4">{currentQ.subject}</span>}
                <h3 className="text-base md:text-xl font-bold text-[#1e3a8a] leading-relaxed mb-4 px-2">
                  {currentQ?.question?.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '')}
                </h3>
              </div>

              <div className="w-full max-w-[95%] sm:max-w-[90%] md:max-w-[85%] mx-auto flex-1 flex items-center my-2">
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {['option_a', 'option_b', 'option_c', 'option_d'].map((optKey, idx) => {
                    const label = ['ক', 'খ', 'গ', 'ঘ'][idx];
                    return (
                      <div key={optKey} className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex items-start gap-2.5">
                        <span className="shrink-0 w-5 h-5 flex items-center justify-center bg-white border border-slate-300 rounded-full text-[10px] font-black text-slate-500">
                          {label}
                        </span>
                        <span className="text-xs md:text-sm font-medium text-slate-700 leading-snug">{currentQ?.[optKey]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              
              <div className="w-full pt-3 pb-2 border-t border-dashed border-slate-100 shrink-0">
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest animate-pulse flex items-center justify-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15.042 21.672L13.684 16.6m0 0l-2.51 2.225.569-9.47 5.227 7.917-3.286-.672zm-7.518-.267A8.25 8.25 0 1120.25 10.5M8.288 14.212A5.25 5.25 0 1117.25 10.5" /></svg>
                  উত্তর দেখতে ক্লিক করুন
                </p>
              </div>
            </div>

            <div className="absolute w-full h-full backface-hidden bg-[#1e3a8a] rounded-[2.5rem] border-2 border-blue-900 p-6 md:p-10 flex flex-col justify-between items-center text-center rotate-y-180">
              <div className="w-full flex flex-col items-center mt-2 shrink-0">
                <span className="text-yellow-400 font-black uppercase tracking-widest text-sm mb-3">সঠিক উত্তর</span>
                <div className="bg-white/10 text-white border border-white/20 p-4 rounded-xl mb-4 w-full max-w-md shadow-inner">
                  <p className="font-bold text-base md:text-lg leading-relaxed">
                    ({currentQ?.correct_answer === 'a' ? 'ক' : currentQ?.correct_answer === 'b' ? 'খ' : currentQ?.correct_answer === 'c' ? 'গ' : currentQ?.correct_answer === 'd' ? 'ঘ' : '?'}) 
                    {' '} {currentQ?.[`option_${currentQ?.correct_answer}`] || 'উত্তর পাওয়া যায়নি'}
                  </p>
                </div>
              </div>
              
              <div className="w-full flex-1 flex items-center justify-center overflow-y-auto custom-scrollbar max-h-[180px] md:max-h-[220px] mb-2">
                {currentQ?.explanation && (
                  <div className="text-blue-100 text-xs md:text-sm font-medium leading-relaxed bg-black/20 p-4 rounded-xl max-w-lg border border-black/10 text-left w-full">
                    <span className="font-black text-yellow-400 block mb-1">ব্যাখ্যা:</span> {currentQ.explanation}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div className="w-full max-w-4xl flex justify-center items-center gap-2 md:gap-4 px-2">
          <button onClick={handlePrev} className="flex-1 md:flex-none justify-center px-3 py-3 md:px-6 md:py-4 bg-white text-[#1e3a8a] font-bold rounded-xl md:rounded-2xl shadow-sm hover:shadow-md border border-slate-200 hover:border-[#1e3a8a] transition-all flex items-center gap-1 md:gap-2 text-sm md:text-base whitespace-nowrap">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
            আগেরটি
          </button>
          <button onClick={() => setIsFlipped(!isFlipped)} className="flex-1 md:flex-none justify-center px-3 py-3 md:px-6 md:py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl md:rounded-2xl shadow-md hover:-translate-y-1 transition-transform flex items-center gap-1 md:gap-2 text-sm md:text-base whitespace-nowrap">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
            উল্টে দেখুন
          </button>
          <button onClick={handleNext} className="flex-1 md:flex-none justify-center px-3 py-3 md:px-6 md:py-4 bg-[#1e3a8a] text-white font-bold rounded-xl md:rounded-2xl shadow-sm hover:shadow-md hover:bg-blue-800 transition-all flex items-center gap-1 md:gap-2 text-sm md:text-base whitespace-nowrap">
            পরেরটি
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
          </button>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }
      `}} />
    </div>
  );
}
