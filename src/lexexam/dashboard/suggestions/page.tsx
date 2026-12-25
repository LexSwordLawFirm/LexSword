'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function SuggestionsPage() {
  const [topQuestions, setTopQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPlan, setUserPlan] = useState('Free');
  const [visibleAnswers, setVisibleAnswers] = useState<Record<number, boolean>>({});
  
  // NEW: স্মার্ট ট্যাব স্টেট
  const [activeTab, setActiveTab] = useState<'bar_council' | 'bjs'>('bar_council');

  useEffect(() => {
    async function fetchTopSuggestions() {
      setLoading(true);
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');

      if (!token || !userId) { window.location.href = '/lexexam/login'; return; }

      const apiHeaders = { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` };

      try {
        const profileRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/profiles?id=eq.${userId}`, { headers: apiHeaders });
        const profileData = await profileRes.json();
        const plan = profileData[0]?.plan_name || 'Free';
        setUserPlan(plan);

        if (plan === 'Free') { setLoading(false); return; }

        // ১. সব রেটিং ফেচ করা
        const ratingsRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/question_ratings?select=*`, { headers: apiHeaders });
        const ratingsData = await ratingsRes.json();

        // ২. প্রশ্ন অনুযায়ী গড় রেটিং হিসাব করা
        const questionStats: Record<number, { total: number, count: number, avg: number }> = {};
        ratingsData.forEach((r: any) => {
          // ট্যাব অনুযায়ী ID ফিল্টার (BJS: >= 100000, Bar Council: < 100000)
          const isBjsQuestion = r.question_id >= 100000;
          if (activeTab === 'bjs' && !isBjsQuestion) return;
          if (activeTab === 'bar_council' && isBjsQuestion) return;

          if (!questionStats[r.question_id]) questionStats[r.question_id] = { total: 0, count: 0, avg: 0 };
          questionStats[r.question_id].total += r.rating;
          questionStats[r.question_id].count += 1;
        });

        Object.keys(questionStats).forEach(id => {
          const qId = Number(id);
          questionStats[qId].avg = questionStats[qId].total / questionStats[qId].count;
        });

        // ৩. টপ রেটেড প্রশ্নগুলোর আইডি বের করা
        const topQuestionIds = Object.keys(questionStats)
          .map(Number)
          .filter(id => questionStats[id].avg >= 3)
          .sort((a, b) => questionStats[b].avg - questionStats[a].avg)
          .slice(0, 100);

        if (topQuestionIds.length > 0) {
          const qIdsStr = topQuestionIds.join(',');
          const endpoint = activeTab === 'bjs' ? 'bjs_questions' : 'questions';
          
          const qRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/${endpoint}?id=in.(${qIdsStr})`, { headers: apiHeaders });
          const qData = await qRes.json();
          
          const sortedQData = topQuestionIds.map(id => {
            const q = qData.find((item: any) => item.id === id);
            if (!q) return null;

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

            return { ...q, ratingStats: questionStats[id], correct_answer: normAns };
          }).filter(Boolean);

          setTopQuestions(sortedQData);
        } else {
          setTopQuestions([]);
        }
        setLoading(false);
      } catch (error) {
        console.error(error);
        setLoading(false);
      }
    }
    fetchTopSuggestions();
  }, [activeTab]);

  const planFeatures = getUserPlanFeatures(userPlan, 'GLOBAL');

  if (loading) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center text-[#1e3a8a] text-2xl font-bold font-kalpurush animate-pulse">সাজেশন লোড হচ্ছে...</div>;

  if (!planFeatures.hasPremiumBadge && userPlan !== 'Pro') {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-white p-10 rounded-3xl shadow-xl max-w-lg text-center border border-slate-200">
          <div className="text-6xl mb-6">🔒</div>
          <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">ফিচারটি লক করা আছে</h2>
          <p className="text-slate-600 mb-8 font-medium leading-relaxed">
            ইউজারদের রেটিংয়ের ওপর ভিত্তি করে তৈরি "গুরুত্বপূর্ণ সাজেশন" বাটনটি শুধুমাত্র প্রিমিয়াম এবং প্রো ইউজারদের জন্য উন্মুক্ত।
          </p>
          <Link href="/#pricing" className="inline-block px-8 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl shadow-md hover:scale-105 transition-transform">প্যাকেজ আপগ্রেড করুন</Link>
          <div className="mt-4"><Link href="/dashboard" className="text-blue-600 hover:underline font-bold text-sm">ড্যাশবোর্ডে ফিরে যান</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 font-kalpurush py-10 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 border-b border-slate-200 pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <Link href="/dashboard" className="text-[#1e3a8a] hover:underline font-bold text-sm flex items-center gap-1 mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
              ড্যাশবোর্ড
            </Link>
            <h1 className="text-3xl md:text-4xl font-black text-[#1e3a8a]">গুরুত্বপূর্ণ সাজেশন</h1>
          </div>
          <div className="bg-[#fbbf24]/20 text-amber-700 px-4 py-2 rounded-xl border border-amber-200 font-bold">
            মোট প্রশ্ন: {toBn(topQuestions.length)}টি
          </div>
        </div>

        {/* NEW: স্মার্ট ট্যাব */}
        <div className="w-full flex justify-center mb-8">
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

        {topQuestions.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <p className="text-slate-500 font-bold text-lg">এখনো কোনো গুরুত্বপূর্ণ প্রশ্ন সাজেস্ট করার মতো ডাটাবেজে নেই।</p>
          </div>
        ) : (
          <div className="space-y-6">
            {topQuestions.map((q, index) => {
              const cleanQuestionText = q.question ? q.question.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '') : '';

              return (
                <div key={q.id} className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    {q.subject && <span className="text-[10px] text-purple-700 bg-purple-50 font-black uppercase px-3 py-1 rounded-md border border-purple-100">{q.subject}</span>}
                    <div className="flex items-center gap-1 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                      <span className="text-amber-500 font-black text-sm">{toBn(q.ratingStats.avg.toFixed(1))}</span>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-amber-400"><path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" /></svg>
                      <span className="text-[10px] text-slate-500 font-bold ml-1">({toBn(q.ratingStats.count)} জন)</span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-800 mb-6 leading-relaxed">
                    <span className="text-[#1e3a8a] font-black mr-2">{toBn(index + 1)}.</span>{cleanQuestionText}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    {['option_a', 'option_b', 'option_c', 'option_d'].map((optKey, i) => {
                      const label = ['ক', 'খ', 'গ', 'ঘ'][i];
                      return (
                        <div key={optKey} className="flex items-start p-4 rounded-xl border border-slate-100 bg-slate-50 text-sm">
                          <span className="mr-3 opacity-60 font-black">({label})</span><span className="leading-snug text-slate-700">{q[optKey]}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    {!visibleAnswers[q.id] ? (
                      <button onClick={() => setVisibleAnswers(p => ({ ...p, [q.id]: true }))} className="text-sm font-bold text-blue-600 hover:text-blue-800">
                        সঠিক উত্তর দেখুন
                      </button>
                    ) : (
                      <div className="animate-fadeIn bg-green-50 p-4 rounded-xl border border-green-200">
                        <p className="text-green-700 font-black text-sm">
                          সঠিক উত্তর: {q.correct_answer === 'a' ? 'ক' : q.correct_answer === 'b' ? 'খ' : q.correct_answer === 'c' ? 'গ' : 'ঘ'} - {q[`option_${q.correct_answer}`] || 'অজানা'}
                        </p>
                        {q.explanation && (
                          <div className="mt-3 pt-3 border-t border-green-200/50">
                            <span className="text-green-800 text-xs font-black uppercase tracking-widest block mb-1">ব্যাখ্যা:</span>
                            <p className="text-green-900 text-sm font-medium">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.maateen.me/kalpurush/font.css'); .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; } .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}} />
    </div>
  );
}
