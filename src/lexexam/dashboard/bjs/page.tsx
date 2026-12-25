'use client';
import { useState } from 'react';
import Link from '@/compat/next-link';

export default function BJSDashboard() {
  const [isSyllabusOpen, setIsSyllabusOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0a1914] text-gray-200 py-12 px-6 selection:bg-[#d4af37] selection:text-[#0a1914]">
      
      {/* BJS Syllabus Modal */}
      {isSyllabusOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0e241c] border-2 border-[#d4af37] rounded-3xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col shadow-[0_0_50px_rgba(212,175,55,0.2)] animate-fadeIn">
            <div className="p-6 border-b border-[#16362a] flex justify-between items-center bg-[#122c24] shrink-0">
              <h2 className="text-xl md:text-2xl font-bold text-[#d4af37]">বাংলাদেশ জুডিসিয়াল সার্ভিস (BJS) প্রিলিমিনারি সিলেবাস</h2>
              <button onClick={() => setIsSyllabusOpen(false)} className="text-gray-400 hover:text-red-500 text-3xl font-bold leading-none">&times;</button>
            </div>
            
            <div className="p-6 md:p-8 overflow-y-auto space-y-8 text-gray-300 custom-scrollbar flex-1">
  
              {/* পরীক্ষার সংক্ষিপ্ত পরিচিতি */}
              <div className="bg-[#122c24] border border-[#16362a] p-5 md:p-6 rounded-2xl">
                <p className="text-gray-200 text-sm md:text-base leading-relaxed font-medium">
                  বাংলাদেশ জুডিসিয়াল সার্ভিস (সহকারী জজ) নিয়োগের প্রিলিমিনারি পরীক্ষা মোট <span className="text-[#d4af37] font-bold text-lg">১০০ নম্বরের</span> হয়ে থাকে। পরীক্ষায় মোট ১০০টি এমসিকিউ থাকে। পরীক্ষা পাশের জন্য ন্যূনতম ৫০ নম্বর পেতে হয়। নেগেটিভ মার্কিং আছে (প্রতিটি ভুল উত্তরের জন্য ০.২৫ নম্বর কাটা যাবে)। 
                  সাধারণত আইন বিষয় থেকে ৫০-৬০ টি এবং সাধারণ বিষয় থেকে ৪০-৫০ টি প্রশ্ন আসে।
                </p>
              </div>

              {/* পার্ট ১: সাধারণ বিষয়সমূহ */}
              <div>
                <h3 className="text-xl font-black text-[#d4af37] border-b-2 border-[#16362a] pb-3 mb-5 flex items-center gap-2">
                  <span className="bg-[#d4af37] text-[#0a1914] px-3 py-1 rounded-lg text-sm">পর্ব-১</span> সাধারণ বিষয়সমূহ
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#122c24]/40 p-4 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-base font-bold text-white mb-1">১. সাধারণ বাংলা</h4>
                  </div>
                  <div className="bg-[#122c24]/40 p-4 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-base font-bold text-white mb-1">২. সাধারণ ইংরেজি</h4>
                  </div>
                  <div className="bg-[#122c24]/40 p-4 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-base font-bold text-white mb-1">৩. বাংলাদেশ ও আন্তর্জাতিক বিষয়সমূহ</h4>
                  </div>
                  <div className="bg-[#122c24]/40 p-4 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-base font-bold text-white mb-1">৪. সাধারণ গণিত ও দৈনন্দিন বিজ্ঞান</h4>
                  </div>
                </div>
              </div>

              {/* পার্ট ২: আইন বিষয়সমূহ */}
              <div>
                <h3 className="text-xl font-black text-[#d4af37] border-b-2 border-[#16362a] pb-3 mb-5 flex items-center gap-2">
                  <span className="bg-[#d4af37] text-[#0a1914] px-3 py-1 rounded-lg text-sm">পর্ব-২</span> আইন বিষয়সমূহ
                </h3>
                <div className="space-y-4">
                  
                  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-lg font-bold text-white mb-2">১. দেওয়ানী মামলা সংক্রান্ত আইন</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Civil Procedure Code 1908, Specific Relief Act 1877, Civil Courts Act 1887, Limitation Act 1908, এবং বিকল্প বিরোধ নিষ্পত্তি (ADR)।
                    </p>
                  </div>

                  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-lg font-bold text-white mb-2">২. অপরাধ সংক্রান্ত আইন</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Criminal Procedure Code 1898, Penal Code 1860, এবং Evidence Act 1872।
                    </p>
                  </div>

                  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-lg font-bold text-white mb-2">৩. পারিবারিক সম্পর্ক বিষয়ক আইন</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      মুসলিম আইন, হিন্দু আইন, Dissolution of Muslim Marriages Act 1939, Muslim Family Laws Ordinance 1961, এবং পারিবারিক আদালত আইন ২০২৩।
                    </p>
                  </div>

                  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-lg font-bold text-white mb-2">৪. সাংবিধানিক আইন ও অন্যান্য</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধান, General Clauses Act 1897, এবং আইনের ব্যাখ্যার ধারণা।
                    </p>
                  </div>

                  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all">
                    <h4 className="text-lg font-bold text-white mb-2">৫. সম্পত্তি সংশ্লিষ্ট অন্যান্য আইন</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      Contract Act 1872, Transfer of Property Act 1882, Registration Act 1908, State Acquisition and Tenancy Act 1950, এবং Non-Agricultural Tenancy Act 1949।
                    </p>
                  </div>

                  <div className="bg-[#122c24]/40 p-5 rounded-xl border border-[#16362a]/60 hover:border-[#d4af37]/30 transition-all border-l-4 border-l-[#d4af37]">
                    <h4 className="text-lg font-bold text-[#d4af37] mb-2">৬. ঐচ্ছিক আইন বিষয়সমূহ (যেকোনো একটি গুচ্ছ)</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      <strong className="text-white">গুচ্ছ-১:</strong> শিশু আইন ২০১৩, নারী ও শিশু নির্যাতন দমন আইন ২০০০, আইনগত সহায়তা প্রদান আইন, Special Powers Act 1974, মাদকদ্রব্য নিয়ন্ত্রণ আইন ২০১৮। <br/><br/>
                      <strong className="text-white">গুচ্ছ-২:</strong> দুর্নীতি দমন কমিশন আইন, দ্রুত বিচার আইন ২০০২, Negotiable Instruments Act 1881, মানব পাচার প্রতিরোধ আইন, সাইবার সুরক্ষা আইন ২০২৩।
                    </p>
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
            <Link href="/dashboard" className="text-[#d4af37] hover:underline mb-2 inline-block">&larr; ড্যাশবোর্ডে ফিরে যান</Link>
            <h1 className="text-4xl font-bold text-white">জুডিসিয়াল সার্ভিস (BJS) এমসিকিউ হাব</h1>
          </div>
          <button 
            onClick={() => setIsSyllabusOpen(true)}
            className="mt-4 md:mt-0 px-6 py-3 bg-transparent border-2 border-[#d4af37] text-[#d4af37] font-bold rounded-xl hover:bg-[#d4af37] hover:text-[#0a1914] transition-all"
          >
            BJS সিলেবাস দেখুন
          </button>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* 1. Study Mode */}
          <div className="bg-[#0e241c] p-8 rounded-2xl border border-[#16362a] hover:border-[#d4af37]/50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-[#d4af37]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3">স্মার্ট স্টাডি মোড</h3>
            <p className="text-gray-400 mb-6 text-sm">বিজেএস সিলেবাস অনুযায়ী তাত্ত্বিক আলোচনা এবং এমসিকিউ শিখুন অধ্যায়ভিত্তিক।</p>
            <Link href="/dashboard/bjs/study" className="block text-center w-full py-3 bg-[#122c24] text-[#d4af37] rounded-xl font-bold hover:bg-[#1a3d32] border border-[#1a3d32]">পড়া শুরু করুন</Link>
          </div>

          {/* 2. Model Test Mode */}
          <div className="bg-[#0e241c] p-8 rounded-2xl border border-[#16362a] hover:border-[#d4af37]/50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-[#d4af37]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3">BJS মডেল টেস্ট</h3>
            <p className="text-gray-400 mb-6 text-sm">পূর্ণাঙ্গ ১০০ মার্কের বিজেএস স্পেশাল মডেল টেস্ট দিন নেগেটিভ মার্কিংসহ।</p>
            <Link href="/dashboard/bjs/exam" className="block text-center w-full py-3 bg-[#d4af37] text-[#0a1914] rounded-xl font-bold hover:scale-105 transition-transform shadow-[0_5px_15px_rgba(212,175,55,0.3)]">পরীক্ষা দিন</Link>
          </div>

          {/* 3. Live National Test Card */}
          <div className="bg-[#1a0a0a] p-8 rounded-2xl border-2 border-red-900 hover:border-red-500 transition-colors relative overflow-hidden group shadow-[0_4px_20px_rgba(220,38,38,0.1)]">
            <div className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold uppercase animate-pulse shadow-md">Live</div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-white">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-2.25c-.621 0-1.125.504-1.125 1.125v3.375m9 0M9 15.375V12.75c0-.621-.504-1.125-1.125-1.125H5.625c-.621 0-1.125.504-1.125 1.125v2.625m9-2.625V8.25c0-.621-.504-1.125-1.125-1.125h-2.25C11.625 7.125 11.125 7.629 11.125 8.25v4.5m0-4.5V3.375c0-.621-.504-1.125-1.125-1.125h-2.25C7.125 2.25 6.625 2.754 6.625 3.375v4.5M18 10.5h1.875c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H18v3.75z" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3 font-kalpurush">জাতীয় মেধা যাচাই (BJS)</h3>
            <p className="text-gray-400 mb-6 text-sm leading-relaxed">সারাদেশের পরীক্ষার্থীদের সাথে একই সময়ে লাইভ মডেল টেস্ট দিন এবং লিডারবোর্ডে নিজের অবস্থান জানুন।</p>
            <Link href="/dashboard/bjs/live-test" className="block text-center w-full py-3 bg-red-700 text-white rounded-xl font-bold hover:scale-105 transition-transform shadow-[0_5px_15px_rgba(220,38,38,0.4)]">যোগ দিন</Link>
          </div>

          {/* 4. OMR Mode */}
          <div className="bg-[#0e241c] p-8 rounded-2xl border border-[#16362a] hover:border-[#d4af37]/50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-4 text-[#d4af37]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
            </svg>
            <h3 className="text-2xl font-bold text-white mb-3">রিয়েল ওএমআর (OMR)</h3>
            <p className="text-gray-400 mb-6 text-sm">হুবহু বাস্তব পরীক্ষার ওএমআর শিটের মতো ডিজাইন করা ডিজিটাল ওএমআর।</p>
            <Link href="/dashboard/bjs/omr" className="block text-center w-full py-3 bg-[#122c24] text-[#d4af37] rounded-xl font-bold hover:bg-[#1a3d32] border border-[#1a3d32]">ওএমআর শিট ওপেন করুন</Link>
          </div>

        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #16362a; border-radius: 10px; }
      `}} />
    </div>
  );
}
