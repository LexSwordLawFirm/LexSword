'use client';
import { useState, useEffect } from 'react';
import Link from '@/compat/next-link';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function WrittenExamSystem() {
  const [step, setStep] = useState<'mode' | 'sub_mode' | 'guide' | 'active' | 'eval' | 'result'>('mode');
  const [mode, setMode] = useState<'full' | 'group' | 'subject'>('full');
  const [selectedItem, setSelectedItem] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [finalScore, setFinalScore] = useState(0);

  const [writtenQuestions, setWrittenQuestions] = useState<any[]>([]);
  const [dynamicSubjects, setDynamicSubjects] = useState<string[]>([]);
  const [dynamicGroups, setDynamicGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMetadata() {
      try {
        const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
        const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
        const token = localStorage.getItem('lexamgo_token');
        
        const response = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/written_questions?select=subject,group_name`, {
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        if (Array.isArray(data)) {
          setDynamicSubjects(Array.from(new Set(data.map(q => q.subject).filter(Boolean))) as string[]);
          setDynamicGroups(Array.from(new Set(data.map(q => q.group_name).filter(Boolean))) as string[]);
        }
      } catch (e) { console.error(e); } finally { setLoading(false); }
    }
    fetchMetadata();
  }, []);

  // FIX: Passing current mode and item directly to avoid stale state bug!
  const fetchExamQuestions = async (currentMode: string, currentItem: string) => {
    setLoading(true);
    try {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');

      let query = `${rawUrl.trim().replace(/\/$/, '')}/rest/v1/written_questions?select=*`;
      if (currentMode === 'group') query += `&group_name=eq.${encodeURIComponent(currentItem)}`;
      if (currentMode === 'subject') query += `&subject=eq.${encodeURIComponent(currentItem)}`;

      const response = await fetch(query, {
        headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setWrittenQuestions(Array.isArray(data) ? data.sort(() => 0.5 - Math.random()) : []);
      setStep('guide');
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => {
    if (step !== 'active' || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [step, timeLeft]);

  const formatTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${toBn(h)} ঘণ্টা ${toBn(m)} মিনিট ${toBn(s)} সেকেন্ড`;
  };

  const startExam = () => {
    let time = 14400; 
    if (mode === 'group') time = 3600; 
    if (mode === 'subject') time = 1800; 
    setTimeLeft(time);
    setStep('active');
  };

  const calculateResult = () => {
    let score = 0;
    writtenQuestions.forEach((q) => {
      if (q.checklist && Array.isArray(q.checklist)) {
        q.checklist.forEach((c: any) => {
          if (checks[c.id]) score += c.marks;
        });
      }
    });
    setFinalScore(score);
    setStep('result');
    window.scrollTo(0,0);
  };

  if (loading && step === 'mode') return <div className="min-h-screen bg-[#0a1914] flex items-center justify-center text-[#d4af37] font-bold">লোড হচ্ছে...</div>;

  return (
    <div className="min-h-screen bg-[#0a1914] text-gray-200 py-10 px-4 md:px-8 font-kalpurush">
      <div className="max-w-5xl mx-auto">
        
        {step !== 'active' && step !== 'eval' && step !== 'result' && (
          <div className="mb-8">
            <Link href="/dashboard/bar-council/written" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#122c24] border border-[#d4af37]/40 text-[#d4af37] rounded-xl font-bold hover:bg-[#d4af37] hover:text-[#0a1914] transition-all">
              &larr; ফিরে যান
            </Link>
          </div>
        )}

        {step === 'mode' && (
          <div className="text-center animate-fadeIn">
            <h1 className="text-4xl font-bold text-[#d4af37] mb-8">লিখিত পরীক্ষার ধরন নির্বাচন করুন</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <button onClick={() => { setMode('full'); setSelectedItem('All'); fetchExamQuestions('full', 'All'); }} className="p-8 bg-[#0e241c] border border-[#16362a] rounded-3xl hover:border-[#d4af37] transition-all group shadow-lg">
                <div className="text-4xl mb-4">📜</div>
                <h3 className="text-xl font-bold text-white group-hover:text-[#d4af37]">পূর্ণাঙ্গ পরীক্ষা</h3>
                <p className="text-xs text-gray-500 mt-2">৪ ঘণ্টা | ১০০ নম্বর</p>
              </button>
              <button onClick={() => { setMode('group'); setStep('sub_mode'); }} className="p-8 bg-[#0e241c] border border-[#16362a] rounded-3xl hover:border-[#d4af37] transition-all group shadow-lg">
                <div className="text-4xl mb-4">📂</div>
                <h3 className="text-xl font-bold text-white group-hover:text-[#d4af37]">গ্রুপ ভিত্তিক</h3>
                <p className="text-xs text-gray-500 mt-2">১ ঘণ্টা | ৩০/১৫ নম্বর</p>
              </button>
              <button onClick={() => { setMode('subject'); setStep('sub_mode'); }} className="p-8 bg-[#0e241c] border border-[#16362a] rounded-3xl hover:border-[#d4af37] transition-all group shadow-lg">
                <div className="text-4xl mb-4">📕</div>
                <h3 className="text-xl font-bold text-white group-hover:text-[#d4af37]">সাবজেক্ট ভিত্তিক</h3>
                <p className="text-xs text-gray-400 mt-2">৩০ মিনিট | ১৫ নম্বর</p>
              </button>
            </div>
          </div>
        )}

        {step === 'sub_mode' && (
          <div className="max-w-2xl mx-auto animate-fadeIn">
            <h2 className="text-2xl font-bold text-white mb-6">নির্বাচন করুন {mode === 'group' ? 'গ্রুপ' : 'আইন'}</h2>
            <div className="grid grid-cols-1 gap-4">
              {(mode === 'group' ? dynamicGroups : dynamicSubjects).map(item => (
                <button key={item} onClick={() => { setSelectedItem(item); fetchExamQuestions(mode, item); }} className="p-5 bg-[#0e241c] border border-[#16362a] rounded-2xl hover:border-[#d4af37] text-left font-bold text-gray-300 shadow-md">
                  {item}
                </button>
              ))}
              {(mode === 'group' ? dynamicGroups.length : dynamicSubjects.length) === 0 && <p className="text-gray-500 italic">কোনো ডেটা পাওয়া যায়নি।</p>}
            </div>
          </div>
        )}

        {step === 'guide' && (
          <div className="max-w-2xl mx-auto bg-[#0e241c] p-10 rounded-[2.5rem] border border-[#16362a] animate-fadeIn shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            <h2 className="text-3xl font-bold text-[#d4af37] mb-6">পরীক্ষার গাইডলাইন</h2>
            <ul className="space-y-4 text-gray-300 mb-10 leading-relaxed text-lg">
              <li><span className="text-[#d4af37]">•</span> পরীক্ষা শুরুর পর টাইমার স্বয়ংক্রিয়ভাবে চালু হবে।</li>
              <li><span className="text-[#d4af37]">•</span> নিজের খাতায় কলম দিয়ে উত্তর লিখুন এবং সময়ের দিকে কঠোরভাবে খেয়াল রাখুন।</li>
              <li><span className="text-[#d4af37]">•</span> পরীক্ষা শেষ হলে সংশ্লিষ্ট প্রশ্নের নিচেই আইনি পয়েন্টগুলোর চেকলিস্ট আসবে।</li>
            </ul>
            <button 
              onClick={startExam} 
              disabled={loading || writtenQuestions.length === 0} 
              className="w-full py-4 bg-[#d4af37] text-[#0a1914] font-bold text-lg rounded-2xl hover:scale-[1.02] transition-transform shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'লোড হচ্ছে...' : writtenQuestions.length === 0 ? 'এই বিভাগে কোনো প্রশ্ন নেই' : 'পরীক্ষা শুরু করুন'}
            </button>
          </div>
        )}

        {step === 'active' && (
          <div className="animate-fadeIn">
            <div className="sticky top-0 bg-[#0a1914] py-4 z-40">
              <div className="bg-[#d4af37] text-[#0a1914] px-8 py-3 rounded-full font-bold text-center shadow-xl text-lg inline-block w-full max-w-sm mx-auto tabular-nums">
                অবশিষ্ট সময়: {formatTime(timeLeft)}
              </div>
            </div>
            
            <div className="mt-8 p-10 md:p-16 bg-[#fcfcfc] text-[#1a1a1a] rounded-lg shadow-2xl min-h-[600px] border border-gray-300">
              <h2 className="text-center text-3xl font-bold underline mb-12 uppercase tracking-wide">প্রশ্নপত্র</h2>
              <div className="space-y-12">
                {writtenQuestions.map((q, i) => (
                  <div key={q.id} className="relative pl-6">
                    <span className="absolute left-0 top-0 font-bold text-xl">{toBn(i+1)}.</span>
                    <p className="font-bold text-xl leading-loose text-justify pr-16 whitespace-pre-wrap">{q.question}</p>
                    <span className="absolute right-0 top-0 text-gray-600 font-bold text-lg">({toBn(q.total_marks || 15)})</span>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => { setStep('eval'); window.scrollTo(0,0); }} className="w-full mt-10 py-4 bg-red-700 hover:bg-red-600 text-white font-bold text-lg rounded-2xl transition-colors shadow-lg">খাতা মূল্যায়ন করুন (Self-Evaluation)</button>
          </div>
        )}

        {step === 'eval' && (
          <div className="animate-fadeIn mt-6">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-[#d4af37] mb-2">খাতা মূল্যায়ন জোন</h2>
              <p className="text-gray-400">আপনার লেখার সাথে নিচের পয়েন্টগুলো মিলিয়ে টিক (✓) দিন।</p>
            </div>

            <div className="space-y-10">
              {writtenQuestions.map((q, i) => (
                <div key={q.id} className="bg-[#0e241c] p-8 md:p-10 rounded-3xl border border-[#d4af37]/30 shadow-xl">
                  <h3 className="text-xl font-bold text-white mb-8 border-b border-[#16362a] pb-4 leading-relaxed whitespace-pre-wrap">
                    <span className="text-[#d4af37] mr-2">{toBn(i+1)}.</span>{q.question}
                  </h3>
                  
                  <div className="space-y-4">
                    {q.checklist && Array.isArray(q.checklist) && q.checklist.length > 0 ? q.checklist.map((c: any) => (
                      <label key={c.id} className="flex items-start gap-4 p-5 bg-[#0a1914] rounded-xl border border-[#16362a] cursor-pointer hover:border-[#d4af37]/50 transition-colors">
                        <input 
                          type="checkbox" 
                          className="w-6 h-6 mt-0.5 accent-[#d4af37] cursor-pointer"
                          onChange={(e) => setChecks({...checks, [c.id]: e.target.checked})}
                        />
                        <span className="text-gray-300 text-lg leading-relaxed flex-1">{c.text}</span>
                        <strong className="text-[#d4af37] whitespace-nowrap bg-[#122c24] px-3 py-1 rounded-lg">({toBn(c.marks)} মার্ক)</strong>
                      </label>
                    )) : <p className="text-gray-500 italic">এই প্রশ্নের জন্য কোনো চেকলিস্ট আপলোড করা হয়নি।</p>}
                  </div>
                </div>
              ))}
            </div>

            <button onClick={calculateResult} className="w-full mt-10 py-5 bg-[#d4af37] text-[#0a1914] font-black text-xl rounded-2xl transition-all shadow-xl hover:scale-[1.02]">
              চূড়ান্ত ফলাফল দেখুন
            </button>
          </div>
        )}

        {step === 'result' && (
          <div className="max-w-3xl mx-auto animate-fadeIn mt-6 text-center">
            <div className="bg-[#0e241c] p-10 md:p-14 rounded-[3rem] border border-[#d4af37] shadow-2xl">
              <h2 className="text-2xl font-bold text-white mb-2">আপনার প্রাপ্ত স্কোর</h2>
              <div className="text-8xl font-black text-[#d4af37] my-8 drop-shadow-lg">{toBn(finalScore)}</div>
              
              <div className="text-left bg-[#0a1914] p-8 rounded-3xl border border-[#16362a] mb-10 overflow-y-auto max-h-[300px] custom-scrollbar">
                <h4 className="font-bold text-white mb-6 text-xl border-b border-[#16362a] pb-3">পয়েন্ট ভিত্তিক ফলাফল:</h4>
                <ul className="text-base space-y-4 text-gray-400">
                  {writtenQuestions.map(q => (
                    q.checklist && Array.isArray(q.checklist) && q.checklist.map((c: any) => (
                      <li key={c.id} className="flex justify-between items-center gap-4">
                        <span className="leading-relaxed">{c.text}</span>
                        <span className={`font-bold text-lg px-3 py-1 rounded-lg ${checks[c.id] ? 'bg-green-900/30 text-green-400 border border-green-800' : 'bg-red-900/30 text-red-400 border border-red-800'}`}>
                          {checks[c.id] ? `+${toBn(c.marks)}` : '০'}
                        </span>
                      </li>
                    ))
                  ))}
                </ul>
              </div>
              <Link href="/dashboard/bar-council/written" className="block w-full py-4 bg-[#d4af37] text-[#0a1914] rounded-2xl font-bold text-lg hover:scale-[1.02] transition-transform shadow-xl">ড্যাশবোর্ডে ফিরে যান</Link>
            </div>
          </div>
        )}

      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #16362a; border-radius: 10px; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      `}} />
    </div>
  );
}
