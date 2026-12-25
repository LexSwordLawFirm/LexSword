'use client';
import { useState, useEffect } from 'react';
import Link from '@/compat/next-link';

export default function WrittenStudy() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAnswer, setShowAnswer] = useState<string | null>(null);

  useEffect(() => {
    async function fetchWrittenQuestions() {
      try {
        const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
        const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
        const token = localStorage.getItem('lexamgo_token');
        
        const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/written_questions?select=*&order=created_at.desc`, {
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        setQuestions(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching written questions:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchWrittenQuestions();
  }, []);

  if (loading) return <div className="min-h-screen bg-[#0a1914] flex items-center justify-center text-[#d4af37] text-2xl font-bold font-kalpurush animate-pulse">প্রশ্নোত্তর ভাণ্ডার লোড হচ্ছে...</div>;

  return (
    <div className="min-h-screen bg-[#0a1914] text-gray-200 py-10 px-6 font-kalpurush">
      <div className="max-w-4xl mx-auto">
        <Link href="/dashboard/bar-council/written" className="text-[#d4af37] mb-6 inline-block hover:underline">&larr; ড্যাশবোর্ডে ফিরে যান</Link>
        <h2 className="text-3xl font-bold mb-8 border-b border-[#16362a] pb-4 text-[#d4af37]">মডেল প্রশ্নোত্তর ভাণ্ডার</h2>

        {questions.length === 0 ? (
          <div className="text-center py-20 bg-[#0e241c] rounded-3xl border border-[#16362a]">
            <p className="text-gray-500 text-xl">এখনো কোনো লিখিত প্রশ্ন আপলোড করা হয়নি।</p>
          </div>
        ) : (
          <div className="space-y-8">
            {questions.map((q) => (
              <div key={q.id} className="bg-[#0e241c] p-8 rounded-3xl border border-[#16362a] shadow-lg">
                <div className="flex justify-between items-center mb-4">
                  <span className="bg-[#122c24] text-[#d4af37] px-3 py-1 rounded-full text-xs font-bold border border-[#d4af37]/30">
                    {q.group_name} | {q.subject}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mb-6 leading-relaxed">{q.question}</h3>
                
                {q.key_points && (
                  <div className="mb-6">
                    <p className="text-xs text-gray-500 uppercase font-bold mb-2 tracking-widest">কী পয়েন্ট (Key Points):</p>
                    <div className="flex flex-wrap gap-2">
                      {q.key_points.split(',').map((point: string, i: number) => (
                        <span key={i} className="bg-[#0a1914] text-gray-400 px-3 py-1 rounded-lg text-xs border border-[#16362a]">{point.trim()}</span>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  onClick={() => setShowAnswer(showAnswer === q.id ? null : q.id)}
                  className="w-full py-3 bg-[#122c24] border border-[#d4af37]/50 text-[#d4af37] rounded-xl font-bold hover:bg-[#d4af37] hover:text-[#0a1914] transition-all"
                >
                  {showAnswer === q.id ? 'উত্তর লুকান' : 'মডেল উত্তর দেখুন'}
                </button>

                {showAnswer === q.id && (
                  <div className="mt-6 p-6 bg-[#0a1914] rounded-2xl border border-[#16362a] text-gray-300 leading-relaxed animate-fadeIn whitespace-pre-wrap">
                    {q.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}} />
    </div>
  );
}
