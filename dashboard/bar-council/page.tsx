'use client';
import { useState } from 'react';
import Link from '@/compat/next-link';

export default function BarCouncilDashboard() {
  const [isSyllabusOpen, setIsSyllabusOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0a1914] text-gray-200 py-12 px-6 selection:bg-[#d4af37] selection:text-[#0a1914]">
      
      {/* Syllabus Modal */}
      {isSyllabusOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0e241c] border-2 border-[#d4af37] rounded-3xl w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col shadow-[0_0_50px_rgba(212,175,55,0.2)] animate-fadeIn">
            <div className="p-6 border-b border-[#16362a] flex justify-between items-center bg-[#122c24]">
              <h2 className="text-2xl font-bold text-[#d4af37]">বার কাউন্সিল পরীক্ষার সম্পূর্ণ সিলেবাস</h2>
              <button onClick={() => setIsSyllabusOpen(false)} className="text-gray-400 hover:text-red-500 text-2xl font-bold">&times;</button>
            </div>
           
            
            <div className="p-8 overflow-y-auto space-y-6 text-gray-300 scrollbar-thin scrollbar-thumb-[#16362a]">
  
  {/* পরীক্ষার সংক্ষিপ্ত পরিচিতি */}
  <div className="bg-[#122c24] border border-[#16362a] p-5 rounded-2xl">
    <p className="text-gray-200 text-sm leading-relaxed font-medium">
      বাংলাদেশ বার কাউন্সিল এনরোলমেন্ট এমসিকিউ পরীক্ষা মোট <span className="text-[#d4af37] font-bold">১০০ নম্বরের</span> হয়ে থাকে। পরীক্ষায় মোট ১০০টি প্রশ্ন থাকে এবং প্রতিটির মান ১ নম্বর। পরীক্ষা পাশের জন্য ন্যূনতম ৫০ নম্বর পেতে হয়। পরীক্ষায় নেগেটিভ মার্কিং আছে (প্রতিটি ভুল উত্তরের জন্য ০.২৫ নম্বর কাটা যাবে)।
    </p>
  </div>

  <h3 className="text-lg font-bold text-[#d4af37] border-b border-[#16362a] pb-2 pt-2">বিষয়ভিত্তিক নম্বর বণ্টন এবং গুরুত্বপূর্ণ আইনসমূহ</h3>

  {/* ১. দেওয়ানি কার্যবিধি */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">১. দেওয়ানি কার্যবিধি (The Code of Civil Procedure, 1908)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">২০ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> দেওয়ানি আদালতের এখতিয়ার, সমন, আরজি ও লিখিত জবাব, অস্থায়ী নিষেধাজ্ঞা, ডিক্রি ও আদেশ কার্যকর (জারী), আপিল, রিভিউ ও রিভিশন।</p>
  </div>

  {/* ২. সুনির্দিষ্ট প্রতিকার আইন */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">২. সুনির্দিষ্ট প্রতিকার আইন (The Specific Relief Act, 1877)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">১০ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> স্থাবর ও অস্থাবর সম্পত্তির দখল পুনরুদ্ধার, চুক্তির সুনির্দিষ্ট কার্যসম্পাদন, দলিল সংশোধন, চুক্তি রদ, দলিল বাতিল, ঘোষণামূলক ডিক্রি এবং নিষেধাজ্ঞা।</p>
  </div>

  {/* ৩. ফৌজদারি কার্যবিধি */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">৩. ফৌজদারি কার্যবিধি (The Code of Criminal Procedure, 1898)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">২০ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> ফৌজদারি আদালতের গঠন ও ক্ষমতা, গ্রেপ্তার ও জামিন, এফআইআর (FIR) ও চার্জশিট, তদন্ত ও অনুসন্ধান, ফৌজদারি মামলার বিচার প্রক্রিয়া, আপিল ও রিভিশন।</p>
  </div>

  {/* ৪. দণ্ডবিধি */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">৪. দণ্ডবিধি (The Penal Code, 1860)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">২০ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> অপরাধের সাধারণ ব্যতিক্রমসমূহ, আত্মরক্ষার অধিকার, দুষ্কর্মের সহায়তা, অপরাধমূলক ষড়যন্ত্র, খুনের অপরাধ, চুরি, দস্যুতা, ডাকাতি, প্রতারণা এবং জালিয়াতি।</p>
  </div>

  {/* ৫. সাক্ষ্য আইন */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">৫. সাক্ষ্য আইন (The Evidence Act, 1872)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">১৫ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> প্রাসঙ্গিক তথ্য, স্বীকৃতি ও স্বীকারোক্তি, ডাইং ডিক্লারেশন (মৃত্যুকালীন জবানবন্দি), দালিলিক সাক্ষ্য, প্রমাণের দায়ভার, এস্টোপেল (Estoppel), সাক্ষী পরীক্ষা (জবানবন্দি, জেরা ও পুনঃজবানবন্দি)।</p>
  </div>

  {/* ৬. তামাদি আইন */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">৬. তামাদি আইন (The Limitation Act, 1908)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">১০ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> তামাদির মেয়াদ, বিলম্বে মামলা দায়েরের ফলাফল (তামাদি মওকুফ), গণনা পদ্ধতি, তামাদি মেয়াদের আইনগত অক্ষমতা, ইজমেন্ট রাইটস (সুখাধিকার)।</p>
  </div>

  {/* ৭. বার কাউন্সিল অর্ডার ও প্রফেশনাল এথিক্স */}
  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
    <div className="flex justify-between items-start gap-4 mb-2">
      <h4 className="text-base font-bold text-white">৭. বার কাউন্সিল অর্ডার ও প্রফেশনাল এথিক্স (Legal Decisions & Professional Ethics)</h4>
      <span className="bg-[#d4af37]/10 text-[#d4af37] px-3 py-0.5 rounded-full text-xs font-bold whitespace-nowrap border border-[#d4af37]/20">০৫ নম্বর</span>
    </div>
    <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-gray-300">গুরুত্বপূর্ণ বিষয়:</strong> বাংলাদেশ বার কাউন্সিলের গঠন ও কার্যাবলি, আইনজীবীদের আচরণ ও পেশাগত নৈতিকতা (Professional Conduct and Etiquette), ক্যাননস অব প্রфেশনাল কন্ডাক্ট।</p>
  </div>

  {/* পরীক্ষা সংক্রান্ত জরুরি তথ্যের গ্রিড কার্ড */}
  <div className="border-t border-[#16362a] pt-5 mt-4">
    <h3 className="text-lg font-bold text-[#d4af37] mb-3">পরীক্ষা সংক্রান্ত জরুরি তথ্য</h3>
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 text-center">
      <div className="bg-[#122c24]/30 p-3 rounded-xl border border-[#16362a]/40">
        <span className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">পরীক্ষার ধরন</span>
        <span className="text-sm text-white font-bold">MCQ</span>
      </div>
      <div className="bg-[#122c24]/30 p-3 rounded-xl border border-[#16362a]/40">
        <span className="block text-[10px] text-gray-400 mb-1">মোট প্রশ্ন</span>
        <span className="text-sm text-white font-bold">১০০টি</span>
      </div>
      <div className="bg-[#122c24]/30 p-3 rounded-xl border border-[#16362a]/40">
        <span className="block text-[10px] text-gray-400 mb-1">সময়</span>
        <span className="text-sm text-white font-bold">১ ঘণ্টা</span>
      </div>
      <div className="bg-[#122c24]/30 p-3 rounded-xl border border-[#16362a]/40">
        <span className="block text-[10px] text-gray-400 mb-1">পাস নম্বর</span>
        <span className="text-sm text-[#d4af37] font-bold">৫০</span>
      </div>
      <div className="bg-[#122c24]/30 p-3 rounded-xl border border-[#16362a]/40 col-span-2 sm:col-span-1">
        <span className="block text-[10px] text-gray-400 mb-1">নেগেটিভ মার্ক</span>
        <span className="text-xs text-red-400 font-bold">০.২৫ (৪টি ভুলের জন্য ১ কাটা)</span>
      </div>
    </div>
  </div>

</div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center mb-16 border-b border-[#16362a] pb-6">
          <div>
            <Link href="/dashboard" className="text-[#d4af37] hover:underline mb-2 inline-block">&larr; ফিরে যান</Link>
            <h1 className="text-4xl font-bold text-white">বার কাউন্সিল এমসিকিউ (MCQ) হাব</h1>
          </div>
          <button 
            onClick={() => setIsSyllabusOpen(true)}
            className="mt-4 md:mt-0 px-6 py-3 bg-transparent border-2 border-[#d4af37] text-[#d4af37] font-bold rounded-xl hover:bg-[#d4af37] hover:text-[#0a1914] transition-all"
          >
            সিলেবাস দেখুন
          </button>
        </div>

        {/* Feature Grid: Changed to 2 Columns to fit 4 cards perfectly */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* 1. Study Mode */}
          <div className="bg-[#0e241c] p-8 rounded-2xl border border-[#16362a] hover:border-[#d4af37]/50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-[#d4af37]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3">স্মার্ট স্টাডি মোড</h3>
            <p className="text-gray-400 mb-6 text-sm">তাত্ত্বিক আলোচনা পড়ুন, উত্তর হাইড/শো করে এমসিকিউ শিখুন অধ্যায়ভিত্তিক।</p>
            <Link href="/dashboard/bar-council/study" className="block text-center w-full py-3 bg-[#122c24] text-[#d4af37] rounded-xl font-bold hover:bg-[#1a3d32] border border-[#1a3d32]">পড়া শুরু করুন</Link>
          </div>

          {/* 2. Live Exam Mode */}
          <div className="bg-[#0e241c] p-8 rounded-2xl border border-[#16362a] hover:border-[#d4af37]/50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-[#d4af37]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3">মডেল টেস্ট</h3>
            <p className="text-gray-400 mb-6 text-sm">পূর্ণাঙ্গ ১০০ মার্কের মডেল টেস্ট দিন নেগেটিভ মার্কিংসহ।</p>
            <Link href="/dashboard/bar-council/exam" className="block text-center w-full py-3 bg-[#d4af37] text-[#0a1914] rounded-xl font-bold hover:scale-105 transition-transform shadow-[0_5px_15px_rgba(212,175,55,0.3)]">পরীক্ষা দিন</Link>
          </div>

          {/* 3. Live National Test Card (New) */}
          <div className="bg-[#1a0a0a] p-8 rounded-2xl border-2 border-red-900 hover:border-red-500 transition-colors relative overflow-hidden group shadow-[0_4px_20px_rgba(220,38,38,0.1)]">
            <div className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase animate-pulse shadow-md">Live</div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-white">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-2.25c-.621 0-1.125.504-1.125 1.125v3.375m9 0M9 15.375V12.75c0-.621-.504-1.125-1.125-1.125H5.625c-.621 0-1.125.504-1.125 1.125v2.625m9-2.625V8.25c0-.621-.504-1.125-1.125-1.125h-2.25C11.625 7.125 11.125 7.629 11.125 8.25v4.5m0-4.5V3.375c0-.621-.504-1.125-1.125-1.125h-2.25C7.125 2.25 6.625 2.754 6.625 3.375v4.5M18 10.5h1.875c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H18v3.75z" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3 font-kalpurush">জাতীয় মেধা যাচাই</h3>
            <p className="text-gray-400 mb-6 text-sm leading-relaxed">সারাদেশের পরীক্ষার্থীদের সাথে একই সময়ে লাইভ মডেল টেস্ট দিন এবং লিডারবোর্ডে নিজের অবস্থান জানুন।</p>
            <Link href="/dashboard/bar-council/live-test" className="block text-center w-full py-3 bg-red-700 text-white rounded-xl font-bold hover:scale-105 transition-transform shadow-[0_5px_15px_rgba(220,38,38,0.4)]">যোগ দিন</Link>
          </div>

          {/* 4. OMR Mode */}
          <div className="bg-[#0e241c] p-8 rounded-2xl border border-[#16362a] hover:border-[#d4af37]/50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-[#d4af37]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3">রিয়েল ওএমআর (OMR)</h3>
            <p className="text-gray-400 mb-6 text-sm">হুবহু বাস্তব পরীক্ষার ওএমআর শিটের মতো ডিজাইন করা ডিজিটাল ওএমআর।</p>
            <Link href="/dashboard/bar-council/omr" className="block text-center w-full py-3 bg-[#122c24] text-[#d4af37] rounded-xl font-bold hover:bg-[#1a3d32] border border-[#1a3d32]">ওএমআর শিট ওপেন করুন</Link>
          </div>

        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}} />
    </div>
  );
}
