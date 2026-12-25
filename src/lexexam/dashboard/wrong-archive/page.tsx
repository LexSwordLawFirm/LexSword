'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function WrongArchivePage() {
  const [mistakes, setMistakes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(true);
  
  // NEW: স্মার্ট ট্যাব স্টেট
  const [activeTab, setActiveTab] = useState<'bar_council' | 'bjs'>('bar_council');

  useEffect(() => {
    async function fetchMistakes() {
      setLoading(true);
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');

      if (!token || !userId) { window.location.href = '/lexexam/login'; return; }

      // ১. প্ল্যান চেক করা
      const profileRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/profiles?id=eq.${userId}`, { headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` } });
      const profileData = await profileRes.json();
      const planFeatures = getUserPlanFeatures(profileData[0]?.plan_name, 'GLOBAL');

      if (!planFeatures.canAccessWrongArchive) {
        setHasAccess(false);
        setLoading(false);
        return;
      }

      // ২. ভুল উত্তরের তালিকা ফেচ করা
      try {
        const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_mistakes?user_id=eq.${userId}`, { 
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` } 
        });
        const mistakesData = await response.json();
        
        if (Array.isArray(mistakesData) && mistakesData.length > 0) {
          
          // ট্যাব অনুযায়ী ফিল্টার করা (BJS >= 100000, Bar Council < 100000)
          const filteredMistakes = mistakesData.filter((m: any) => 
            activeTab === 'bjs' ? m.question_id >= 100000 : m.question_id < 100000
          );

          if (filteredMistakes.length > 0) {
            const qIdsStr = filteredMistakes.map((m: any) => m.question_id).join(',');
            const endpoint = activeTab === 'bjs' ? 'bjs_questions' : 'questions';
            
            const qRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/${endpoint}?id=in.(${qIdsStr})`, { 
              headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` } 
            });
            const qData = await qRes.json();

            const formattedQuestions = qData.map((q: any) => {
              const mistakeRecord = filteredMistakes.find((m: any) => m.question_id === q.id);
              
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

              return {
                mistake_id: mistakeRecord.id,
                ...q,
                correct_answer: normAns
              };
            });
            
            setMistakes(formattedQuestions);
          } else {
            setMistakes([]);
          }
        } else {
          setMistakes([]);
        }
      } catch (error) { console.error(error); } finally { setLoading(false); }
    }
    fetchMistakes();
  }, [activeTab]);

  const removeMistake = async (mistakeId: string) => {
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    const token = localStorage.getItem('lexamgo_token');
    try {
      await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_mistakes?id=eq.${mistakeId}`, {
        method: 'DELETE',
        headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
      });
      setMistakes(mistakes.filter(m => m.mistake_id !== mistakeId));
    } catch (e) { console.error(e); }
  };

  if (loading) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-kalpurush text-red-500 font-bold text-xl animate-pulse">আর্কাইভ লোড হচ্ছে...</div>;

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-white p-10 rounded-[2.5rem] shadow-xl max-w-lg text-center border border-slate-200">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10 text-red-500"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
          </div>
          <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">ফিচারটি লক করা আছে</h2>
          <p className="text-slate-600 mb-8 font-medium leading-relaxed">
            "ভুল উত্তরের বিশেষ আর্কাইভ" শুধুমাত্র প্রো এবং প্রিমিয়াম প্ল্যানের ইউজারদের জন্য উন্মুক্ত। নিজের দুর্বলতাগুলো খুঁজে বের করতে প্যাকেজ আপগ্রেড করুন।
          </p>
          <Link href="/#pricing" className="inline-block px-8 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl shadow-md hover:-translate-y-1 transition-transform">প্যাকেজ দেখুন</Link>
          <div className="mt-6"><Link href="/dashboard" className="text-blue-600 hover:underline font-bold text-sm">ড্যাশবোর্ডে ফিরে যান</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 py-10 px-4 md:px-8 font-kalpurush">
      <div className="max-w-5xl mx-auto">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-slate-200 pb-6">
          <div>
            <Link href="/dashboard" className="text-[#1e3a8a] hover:underline font-bold text-sm flex items-center gap-1.5 mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
              ড্যাশবোর্ডে ফিরে যান
            </Link>
            <h1 className="text-3xl font-black text-red-600 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
              ভুল উত্তরের আর্কাইভ
            </h1>
          </div>
          <span className="bg-red-100 text-red-700 font-black px-4 py-2 rounded-xl text-sm shadow-sm border border-red-200">
            মোট ভুল প্রশ্ন: {toBn(mistakes.length)}টি
          </span>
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

        {mistakes.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-[2.5rem] border border-green-100 shadow-sm">
            <div className="w-24 h-24 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-12 h-12"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h2 className="text-2xl font-black text-[#1e3a8a] mb-2">অভিনন্দন!</h2>
            <p className="text-slate-500 font-bold text-lg">আপনার কোনো ভুল উত্তর নেই। এভাবেই প্রস্তুতি চালিয়ে যান।</p>
          </div>
        ) : (
          <div className="space-y-6">
            {mistakes.map((q, index) => {
              const labelMap: Record<string, string> = { a: 'ক', b: 'খ', c: 'গ', d: 'ঘ' };
              const correctLabel = labelMap[q.correct_answer] || '?';
              const correctText = q[`option_${q.correct_answer}`] || 'উত্তর পাওয়া যায়নি';
              
              return (
                <div key={q.mistake_id} className="bg-white p-6 md:p-8 rounded-[2rem] border border-red-100 shadow-sm relative group">
                  <button 
                    onClick={() => removeMistake(q.mistake_id)}
                    className="absolute top-6 right-6 p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors border border-red-100"
                    title="আর্কাইভ থেকে মুছে ফেলুন"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                  </button>

                  <h3 className="text-lg font-bold text-slate-800 mb-6 leading-relaxed pr-10">
                    <span className="text-red-500 font-black mr-2">{toBn(index + 1)}.</span>
                    {q.question?.replace(/^\s*[\d০-৯]+[\.\-)]\s*/, '')}
                  </h3>

                  <div className="bg-green-50 border border-green-200 p-4 rounded-xl mb-4 flex items-start gap-3">
                    <span className="text-green-600 font-black shrink-0 mt-0.5">সঠিক উত্তর:</span>
                    <span className="font-bold text-green-800">
                      ({correctLabel}) {correctText}
                    </span>
                  </div>

                  {q.explanation && (
                    <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl">
                      <span className="text-[#1e3a8a] text-xs font-black uppercase tracking-widest block mb-1">ব্যাখ্যা:</span>
                      <p className="text-slate-700 text-sm font-medium leading-relaxed">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.maateen.me/kalpurush/font.css'); .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }`}} />
    </div>
  );
}
