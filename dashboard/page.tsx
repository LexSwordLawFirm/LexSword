'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

const formatTimeBn = (dateStr: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
};

const formatDateBn = (dateStr: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('bn-BD', { day: '2-digit', month: 'long', year: 'numeric' });
};

export default function Dashboard() {
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [liveData, setLiveData] = useState<any>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  
  // NEW: লাইভ মডালের জন্য স্মার্ট ট্যাব স্টেট
  const [activeTab, setActiveTab] = useState<'bar_council' | 'bjs'>('bar_council');

  const fetchLiveResultData = async () => {
    setLoadingLive(true);
    try {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      
      if (!token) { setLoadingLive(false); return; }

      const headers = { 
        'apikey': rawKey.trim(), 
        'Authorization': `Bearer ${token}`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      };

      // ১. ট্যাব অনুযায়ী 'জাতীয় মেধা যাচাই' টাইপের সর্বশেষ পরীক্ষার ডেটা বের করা
      const searchKeyword = activeTab === 'bjs' ? 'BJS: জাতীয় মেধা যাচাই' : 'জাতীয় মেধা যাচাই';
      const lastDateRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?select=created_at,exam_type&exam_type=like.*${encodeURIComponent(searchKeyword)}*&order=created_at.desc&limit=1`, { 
          headers, cache: 'no-store' 
      });
      const lastDateData = await lastDateRes.json();

      let targetDate = new Date();
      // ট্যাব অনুযায়ী ডিফল্ট টাইপ সেট করা
      let targetExamType = activeTab === 'bjs' ? 'BJS: জাতীয় মেধা যাচাই (মডেল টেস্ট)' : 'জাতীয় মেধা যাচাই (মডেল টেস্ট)';

      if (lastDateData && lastDateData.length > 0) {
          targetDate = new Date(lastDateData[0].created_at);
          targetExamType = lastDateData[0].exam_type;
      }

      const startOfDay = new Date(targetDate); startOfDay.setHours(0,0,0,0);
      const endOfDay = new Date(targetDate); endOfDay.setHours(23,59,59,999);

      let sTime = new Date(targetDate); sTime.setHours(22, 0, 0, 0);
      let eTime = new Date(targetDate); eTime.setHours(23, 0, 0, 0);
      let durationStr = '৬০';

      // লাইভ এক্সাম সেটিং ফেচ করা (শুধুমাত্র সময়কাল ঠিক রাখার জন্য)
      const settingsRes = await fetch(`${rawUrl.trim()}/rest/v1/live_exam_settings?select=*&order=created_at.desc&limit=1`, { 
        headers, cache: 'no-store' 
      });
      const settingsData = await settingsRes.json();
      
      if (settingsData && settingsData.length > 0) {
          const setStart = new Date(settingsData[0].start_time);
          const setEnd = new Date(settingsData[0].end_time);
          if (setStart.toDateString() === targetDate.toDateString()) {
              sTime = setStart;
              eTime = setEnd;
              const diffMinutes = Math.round((eTime.getTime() - sTime.getTime()) / 60000);
              durationStr = toBn(diffMinutes);
          }
      }

      // ২. নির্দিষ্ট তারিখের সকল ইউজারের রেজাল্ট ফেচ করা
      const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?select=*,profiles(full_name)&exam_type=eq.${encodeURIComponent(targetExamType)}&created_at=gte.${startOfDay.toISOString()}&created_at=lte.${endOfDay.toISOString()}`, { 
          headers, cache: 'no-store' 
      });
      const resultsData = await res.json();

      let participantCount = 0;
      let top3 = [];

      if (Array.isArray(resultsData) && resultsData.length > 0) {
        const uniqueUsers = new Map();
        resultsData.forEach((item: any) => {
           if (item.profiles) {
               if(!uniqueUsers.has(item.user_id) || uniqueUsers.get(item.user_id).score < item.obtained_score) {
                   uniqueUsers.set(item.user_id, {
                       name: item.profiles.full_name,
                       score: item.obtained_score,
                       time_taken: item.time_taken
                   });
               }
           }
        });
        
        participantCount = uniqueUsers.size;
        
        top3 = Array.from(uniqueUsers.values()).sort((a: any, b: any) => {
          if (b.score !== a.score) return b.score - a.score;
          return a.time_taken - b.time_taken;
        }).slice(0, 3);
      }

      setLiveData({
        startTime: sTime.toISOString(),
        endTime: eTime.toISOString(),
        duration: durationStr,
        participants: participantCount,
        topLeaders: top3
      });
      
    } catch (error) {
      console.error(error);
    }
    setLoadingLive(false);
  };

  // যখনই ট্যাব পরিবর্তন হবে, তখনই ডাটা ফেচ হবে
  useEffect(() => {
    if (showLiveModal) {
      fetchLiveResultData();
    }
  }, [activeTab]);

  const handleOpenLiveModal = () => {
    setShowLiveModal(true);
    fetchLiveResultData();
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 py-16 md:py-20 px-6 selection:bg-[#1e3a8a] selection:text-white relative font-kalpurush overflow-hidden">
      
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-100 rounded-full blur-[100px] opacity-60 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-5%] w-80 h-80 bg-blue-200 rounded-full blur-[120px] opacity-40 pointer-events-none"></div>

      {/* --- Top Navigation & Center Feature Buttons --- */}
      <div className="absolute top-6 left-0 w-full px-6 md:top-8 md:px-8 z-50 flex justify-between items-center">
        
        {/* Left: Homepage Button */}
        <Link href="/" className="inline-flex items-center gap-2 px-4 md:px-5 py-2.5 bg-white border border-slate-200 text-[#1e3a8a] rounded-xl font-bold hover:bg-[#1e3a8a] hover:text-white hover:border-[#1e3a8a] shadow-sm hover:shadow-md transition-all text-sm md:text-base shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span className="hidden sm:inline">হোমপেজ</span>
        </Link>

        {/* Center: Pro & Premium Feature Buttons */}
        <div className="absolute top-[4.5rem] left-0 w-full px-6 flex justify-center gap-2 sm:gap-3 lg:static lg:top-auto lg:left-auto lg:w-auto lg:px-0 lg:transform-none flex-wrap">
          
          <button 
            onClick={handleOpenLiveModal}
            className="flex flex-1 lg:flex-none items-center justify-center gap-1.5 md:gap-2 px-2 sm:px-3 md:px-5 py-2.5 bg-white/95 backdrop-blur-md border-2 border-dashed border-green-300 text-green-700 hover:border-green-500 hover:bg-green-50/90 rounded-xl font-black text-[11px] sm:text-xs md:text-sm transition-all shadow-sm active:scale-95 group relative overflow-hidden"
          >
            <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full animate-ping mt-1 mr-1"></span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5 text-green-500 group-hover:text-green-700 transition-colors shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
            <span>লাইভ রেজাল্ট</span>
          </button>

          <Link 
            href="/dashboard/wrong-archive"
            className="flex flex-1 lg:flex-none items-center justify-center gap-1.5 md:gap-2 px-2 sm:px-3 md:px-5 py-2.5 bg-white/95 backdrop-blur-md border-2 border-dashed border-red-200 text-red-600 hover:border-red-400 hover:bg-red-50/90 rounded-xl font-black text-[11px] sm:text-xs md:text-sm transition-all shadow-sm active:scale-95 group"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5 text-red-400 group-hover:text-red-600 transition-colors shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span>আর্কাইভ</span>
          </Link>
          
          <Link 
            href="/dashboard/flashcards"
            className="flex flex-1 lg:flex-none items-center justify-center gap-1.5 md:gap-2 px-2 sm:px-3 md:px-5 py-2.5 bg-white/95 backdrop-blur-md border-2 border-dashed border-amber-200 text-amber-700 hover:border-amber-400 hover:bg-amber-50/90 rounded-xl font-black text-[11px] sm:text-xs md:text-sm transition-all shadow-sm active:scale-95 group"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5 text-amber-500 group-hover:text-amber-700 transition-colors shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 3.75V16.5L12 14.25 7.5 16.5V3.75m9 0H7.5m9 0h3a1.5 1.5 0 011.5 1.5v13.5a1.5 1.5 0 01-1.5 1.5H16.5M7.5 3.75H4.5A1.5 1.5 0 003 5.25v13.5A1.5 1.5 0 004.5 21h12M12 18.75V21" />
            </svg>
            <span>ফ্ল্যাশ কার্ডস</span>
          </Link>

          <Link 
            href="/dashboard/suggestions"
            className="flex flex-1 lg:flex-none items-center justify-center gap-1.5 md:gap-2 px-2 sm:px-3 md:px-5 py-2.5 bg-white/95 backdrop-blur-md border-2 border-dashed border-purple-300 text-purple-700 hover:border-purple-500 hover:bg-purple-50/90 rounded-xl font-black text-[11px] sm:text-xs md:text-sm transition-all shadow-sm active:scale-95 group"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 md:w-5 md:h-5 text-purple-500 group-hover:text-purple-700 transition-colors shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.151-.377.702-.377.853 0l2.316 5.765 6.202.484c.414.032.58.54.279.833l-4.704 4.56 1.415 6.136c.094.41-.33.713-.697.496L12 18.232l-5.462 3.129c-.368.21-.791-.094-.697-.496l1.415-6.136-4.704-4.56c-.3-.293-.135-.801.279-.833l6.203-.484 2.315-5.765z" />
            </svg>
            <span>সাজেশন</span>
          </Link>

        </div>

        {/* Right: Profile Button */}
        <Link href="/dashboard/profile" className="inline-flex items-center gap-2 px-4 md:px-6 py-2.5 bg-[#1e3a8a] text-white rounded-xl font-bold hover:bg-blue-900 hover:-translate-y-1 transition-all shadow-[0_8px_20px_-6px_rgba(30,58,138,0.4)] text-sm md:text-base shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span className="hidden sm:inline">আমার প্রোফাইল</span>
          <span className="sm:hidden">প্রোফাইল</span>
        </Link>

      </div>

      <div className="max-w-6xl mx-auto mt-28 md:mt-32 relative z-10">
        
        {/* Hero Section: Two Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center mb-16">
          <div className="text-center lg:text-left space-y-6">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-[#1e3a8a] tracking-tight leading-tight">
              আপনার লক্ষ্য <br className="hidden lg:block"/> নির্বাচন করুন
            </h1>
            <p className="text-slate-500 text-lg md:text-xl font-medium leading-relaxed max-w-lg mx-auto lg:mx-0">
              লেক্সাম এর প্রিমিয়াম প্রস্তুতি প্ল্যাটফর্মে আপনাকে স্বাগতম। সঠিক গাইডলাইন এবং নিয়মিত অনুশীলনের মাধ্যমে আপনার আইনি ক্যারিয়ারের স্বপ্ন পূরণ করুন।
            </p>
          </div>

          <div className="bg-white rounded-[2rem] p-8 md:p-10 border border-blue-50 shadow-[0_15px_40px_-10px_rgba(30,58,138,0.1)] relative overflow-hidden group hover:shadow-[0_20px_50px_-10px_rgba(30,58,138,0.15)] transition-all duration-300">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-blue-50 rounded-full opacity-50 group-hover:scale-110 transition-transform duration-500"></div>
            
            <h3 className="text-xl md:text-2xl font-black text-[#1e3a8a] mb-6 flex items-center gap-3 relative z-10">
              <svg className="w-7 h-7 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              প্রস্তুতির স্মার্ট টিপস
            </h3>
            
            <ul className="space-y-5 relative z-10">
              <li className="flex items-start gap-4">
                <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center text-[#1e3a8a] shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                </div>
                <p className="text-slate-600 font-medium leading-relaxed"><strong className="text-slate-800">নিয়মিত অনুশীলন:</strong> প্রতিদিন রুটিন করে এমসিকিউ ও লিখিত প্রশ্নোত্তর চর্চা করুন。</p>
              </li>
              <li className="flex items-start gap-4">
                <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center text-[#1e3a8a] shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                </div>
                <p className="text-slate-600 font-medium leading-relaxed"><strong className="text-slate-800">মডেল টেস্ট:</strong> লাইভ পরীক্ষায় অংশ নিয়ে সময় ব্যবস্থাপনা এবং নিজের অবস্থান যাচাই করুন।</p>
              </li>
              <li className="flex items-start gap-4">
                <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center text-[#1e3a8a] shrink-0 mt-0.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                </div>
                <p className="text-slate-600 font-medium leading-relaxed"><strong className="text-slate-800">সঠিক রিভিশন:</strong> নতুন পড়ার পাশাপাশি সেলফ-অ্যাসেসমেন্টের মাধ্যমে পুরনো পড়াগুলো রিভাইজ করুন।</p>
              </li>
            </ul>
          </div>
        </div>

        {/* Cards Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Bar Council Card */}
          <div className="group relative bg-white rounded-[2rem] border border-blue-50 shadow-[0_10px_30px_-10px_rgba(30,58,138,0.08)] hover:shadow-[0_20px_50px_-10px_rgba(30,58,138,0.15)] hover:-translate-y-2 transition-all duration-300 overflow-hidden flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#1e3a8a] to-blue-400 opacity-80 group-hover:opacity-100 transition-opacity"></div>
            
            <div className="p-10 flex-1 flex flex-col">
              <div className="w-20 h-20 mx-auto bg-blue-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-[#1e3a8a] transition-all duration-500">
                <svg className="w-10 h-10 text-[#1e3a8a] group-hover:text-white transition-colors duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"></path>
                </svg>
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-8 text-center">বার কাউন্সিল প্রস্তুতি</h2>
              
              <div className="space-y-4 mt-auto">
                <Link href="/dashboard/bar-council" className="flex items-center justify-center w-full py-4 bg-[#1e3a8a] text-white rounded-xl font-bold hover:bg-blue-900 shadow-md hover:shadow-lg transition-all">
                  এমসিকিউ (MCQ) প্রস্তুতি
                </Link>
                <Link href="/dashboard/bar-council/written" className="flex items-center justify-center w-full py-4 bg-white text-[#1e3a8a] border-2 border-blue-100 rounded-xl hover:border-[#1e3a8a] hover:bg-blue-50 font-bold transition-all">
                  লিখিত পরীক্ষা
                </Link>
                <button className="flex items-center justify-center w-full py-4 bg-slate-50 text-slate-400 border border-slate-200 rounded-xl font-medium cursor-not-allowed">
                  ভাইবা প্রস্তুতি (শিগগিরই আসছে)
                </button>
              </div>
            </div>
          </div>

          {/* BJS Card */}
          <div className="group relative bg-white rounded-[2rem] border border-blue-50 shadow-[0_10px_30px_-10px_rgba(30,58,138,0.08)] hover:shadow-[0_20px_50px_-10px_rgba(30,58,138,0.15)] hover:-translate-y-2 transition-all duration-300 overflow-hidden flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-slate-400 to-slate-300 opacity-80 group-hover:opacity-100 transition-opacity"></div>
            
            <div className="p-10 flex-1 flex flex-col">
              <div className="w-20 h-20 mx-auto bg-slate-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-all duration-500">
                <svg className="w-10 h-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"></path>
                </svg>
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-8 text-center">জুডিসিয়াল সার্ভিস</h2>
              
              <div className="space-y-4 mt-auto">
                <Link href="/dashboard/bjs" className="flex items-center justify-center w-full py-4 bg-white text-[#1e3a8a] border-2 border-blue-100 rounded-xl hover:border-[#1e3a8a] hover:bg-blue-50 font-bold transition-all">
                  এমসিকিউ (MCQ) প্রস্তুতি
                </Link>
                <button className="flex items-center justify-center w-full py-4 bg-slate-50 text-slate-400 border border-slate-200 rounded-xl font-medium cursor-not-allowed">
                  লিখিত পরীক্ষা (শীঘ্রই আসছে)
                </button>
                <button className="flex items-center justify-center w-full py-4 bg-slate-50 text-slate-400 border border-slate-200 rounded-xl font-medium cursor-not-allowed">
                  ভাইবা প্রস্তুতি (শীঘ্রই আসছে)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showLiveModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full relative shadow-2xl animate-[fadeIn_0.3s_ease-out] flex flex-col max-h-[90vh]">
            
            <div className="p-6 md:p-8 border-b border-slate-100 shrink-0 relative">
              <button onClick={() => setShowLiveModal(false)} className="absolute top-4 right-4 bg-slate-100 text-slate-500 p-2 rounded-full hover:bg-red-100 hover:text-red-500 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>

              <div className="text-center">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-3 md:mb-4 border border-green-100">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6 md:w-8 md:h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>
                </div>
                <h3 className="text-xl md:text-2xl font-black text-[#1e3a8a]">আজকের লাইভ পরীক্ষার তথ্য</h3>
              </div>
            </div>

            {/* NEW: স্মার্ট ট্যাব */}
            <div className="flex justify-center pt-6 px-6 bg-slate-50 border-b border-slate-100">
              <div className="flex gap-2">
                <button 
                  onClick={() => setActiveTab('bar_council')} 
                  className={`px-6 py-2 rounded-t-xl font-bold text-sm transition-all ${activeTab === 'bar_council' ? 'bg-white text-[#1e3a8a] border-t border-l border-r border-slate-200' : 'bg-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  বার কাউন্সিল
                </button>
                <button 
                  onClick={() => setActiveTab('bjs')} 
                  className={`px-6 py-2 rounded-t-xl font-bold text-sm transition-all ${activeTab === 'bjs' ? 'bg-white text-[#1e3a8a] border-t border-l border-r border-slate-200' : 'bg-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  বিজেএস (BJS)
                </button>
              </div>
            </div>

            <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar flex-1">
              {loadingLive ? (
                <div className="py-10 text-center text-slate-500 font-bold animate-pulse">ডাটা লোড হচ্ছে...</div>
              ) : liveData ? (
                <div className="space-y-6">
                  
                  <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl text-center">
                    <p className="text-[10px] uppercase font-black text-indigo-400 mb-1">পরীক্ষার তারিখ</p>
                    <p className="font-bold text-[#1e3a8a] text-sm">{formatDateBn(liveData.startTime)}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                      <p className="text-[10px] uppercase font-black text-slate-400 mb-1">শুরু</p>
                      <p className="font-bold text-[#1e3a8a]">{formatTimeBn(liveData.startTime)}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                      <p className="text-[10px] uppercase font-black text-slate-400 mb-1">শেষ</p>
                      <p className="font-bold text-[#1e3a8a]">{formatTimeBn(liveData.endTime)}</p>
                    </div>
                    <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-center">
                      <p className="text-[10px] uppercase font-black text-blue-400 mb-1">সময়কাল</p>
                      <p className="font-bold text-blue-700">{liveData.duration} মিনিট</p>
                    </div>
                    <div className="bg-green-50 border border-green-100 p-4 rounded-xl text-center">
                      <p className="text-[10px] uppercase font-black text-green-500 mb-1">অংশগ্রহণকারী</p>
                      <p className="font-black text-green-700 text-lg">{toBn(liveData.participants)} জন</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-500 text-sm mb-3 border-b border-slate-100 pb-2">সেরা ৩ জন প্রতিযোগী:</h4>
                    {liveData.topLeaders.length > 0 ? (
                      <div className="space-y-2">
                        {liveData.topLeaders.map((user: any, idx: number) => (
                          <div key={idx} className="flex justify-between items-center bg-white border border-slate-100 p-3 rounded-lg shadow-sm">
                            <div className="flex items-center gap-3">
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${idx === 0 ? 'bg-amber-400 text-white' : idx === 1 ? 'bg-slate-300 text-white' : 'bg-orange-300 text-white'}`}>
                                {toBn(idx + 1)}
                              </span>
                              <span className="font-bold text-slate-700 text-sm">{user.name || 'অজানা'}</span>
                            </div>
                            <span className="font-black text-[#1e3a8a] tabular-nums">{toBn(user.score.toFixed(2))}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400 italic text-center py-4 bg-slate-50 rounded-lg">এখনো কেউ পরীক্ষা দেয়নি</p>
                    )}
                  </div>

                </div>
              ) : (
                <p className="text-center text-red-500 font-medium py-10">কোনো তথ্য পাওয়া যায়নি</p>
              )}
            </div>

            <div className="p-6 md:p-8 border-t border-slate-100 shrink-0">
              <button 
                onClick={() => setShowLiveModal(false)}
                className="w-full py-3 bg-[#1e3a8a] text-white font-bold rounded-xl hover:bg-blue-800 transition-colors"
              >
                বন্ধ করুন
              </button>
            </div>
            
          </div>
        </div>
      )}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
      `}} />
    </div>
  );
}
