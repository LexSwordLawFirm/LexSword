'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [results, setResults] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalExams: 0, avgScore: 0, totalWrong: 0 });
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [activePlanNames, setActivePlanNames] = useState<string>('Free');
  
  // Rank State
  const [rankInfo, setRankInfo] = useState({ rank: 0, total: 0 });
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfileData() {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');

      if (!token || !userId) { window.location.href = '/lexexam/login'; return; }

      const apiHeaders = { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` };

      try {
        // ১. প্রোফাইল ডেটা ফেচ
        const profileRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/profiles?id=eq.${userId}`, { 
          headers: apiHeaders,
          cache: 'no-store'
        });
        const profileData = await profileRes.json();
        if (profileData && profileData.length > 0) setProfile(profileData[0]);

        // ২. সাবস্ক্রিপশন ডেটা ফেচ (নতুন টেবিল থেকে)
        const subRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/user_subscriptions?user_id=eq.${userId}`, { 
          headers: apiHeaders,
          cache: 'no-store'
        });
        
        if (subRes.ok) {
          const subData = await subRes.json();
          setSubscriptions(subData);
          
          // মেয়াদ আছে এমন প্যাকেজগুলো ফিল্টার করা
          const now = new Date();
          const activeSubs = subData.filter((s: any) => !s.expiry_date || new Date(s.expiry_date) > now);
          
          if (activeSubs.length > 0) {
            setActivePlanNames(activeSubs.map((s: any) => s.package_name).join(', '));
          } else {
            setActivePlanNames('Free');
          }
        }

        // ৩. পরীক্ষার রেজাল্ট ফেচ
        const resultRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?user_id=eq.${userId}&order=created_at.desc`, { headers: apiHeaders });
        if (resultRes.ok) {
          const resultData = await resultRes.json();
          setResults(resultData);

          if (resultData.length > 0) {
            const totalExams = resultData.length;
            const totalScore = resultData.reduce((acc: number, curr: any) => acc + curr.obtained_score, 0);
            const totalWrong = resultData.reduce((acc: number, curr: any) => acc + curr.wrong_answers, 0);
            
            setStats({
              totalExams,
              avgScore: parseFloat((totalScore / totalExams).toFixed(2)),
              totalWrong
            });
          }
        }

        // ৪. বর্তমান লাইভ পরীক্ষার রিয়েল-টাইম র‍্যাংক ফেচ
        const settingsRes = await fetch(`${rawUrl.trim()}/rest/v1/live_exam_settings?id=eq.1`, { headers: apiHeaders });
        const settingsData = await settingsRes.json();
        
        let sTime = new Date(); sTime.setHours(22, 0, 0, 0);
        let liveExamName = 'জাতীয় মেধা যাচাই (মডেল টেস্ট)';
        
        if (settingsData && settingsData.length > 0) {
          sTime = new Date(settingsData[0].start_time);
          const eType = settingsData[0].exam_type || 'full';
          liveExamName = eType === 'full' ? 'জাতীয় মেধা যাচাই (মডেল টেস্ট)' : `জাতীয় মেধা যাচাই (${eType})`;
        }
        
        const startTimeISO = sTime.toISOString();

        const leaderRes = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?select=user_id,obtained_score,time_taken&exam_type=eq.${encodeURIComponent(liveExamName)}&created_at=gte.${startTimeISO}`, { headers: apiHeaders });
        
        if (leaderRes.ok) {
          const data = await leaderRes.json();
          if (Array.isArray(data)) {
            const uniqueUsers = new Map();
            data.forEach((item: any) => {
               if(!uniqueUsers.has(item.user_id) || uniqueUsers.get(item.user_id).score < item.obtained_score) {
                   uniqueUsers.set(item.user_id, {
                       user_id: item.user_id,
                       score: item.obtained_score,
                       time_taken: item.time_taken
                   });
               }
            });
            
            const sortedLeaderboard = Array.from(uniqueUsers.values()).sort((a: any, b: any) => {
              if (b.score !== a.score) return b.score - a.score;
              return a.time_taken - b.time_taken;
            });
            
            const rankIndex = sortedLeaderboard.findIndex((entry: any) => entry.user_id === userId);
            setRankInfo({ rank: rankIndex !== -1 ? rankIndex + 1 : 0, total: sortedLeaderboard.length });
          }
        }

      } catch (error) { console.error(error); } finally { setLoading(false); }
    }
    fetchProfileData();
  }, []);

  const handleLogout = () => {
    Object.keys(localStorage).filter((key) => key.startsWith('lexamgo_')).forEach((key) => localStorage.removeItem(key));
    window.location.href = '/lexexam/login';
  };

  if (loading) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-kalpurush text-[#1e3a8a] font-bold text-xl animate-pulse">প্রোফাইল লোড হচ্ছে...</div>;

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 p-4 md:p-8 font-kalpurush">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8 border-b border-slate-200 pb-4">
          <Link href="/dashboard" className="text-blue-600 font-bold flex items-center gap-2 hover:text-blue-800 transition-colors text-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
            ড্যাশবোর্ড
          </Link>
          <h1 className="text-2xl md:text-3xl font-black text-[#1e3a8a]">প্রোফাইল ড্যাশবোর্ড</h1>
          <button onClick={handleLogout} className="px-4 py-2 text-sm font-bold text-red-600 bg-red-50 border border-red-100 rounded-lg hover:bg-red-100 transition-colors flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" /></svg>
            <span className="hidden sm:inline">লগআউট</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left: User Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden relative">
              <div className="h-32 bg-gradient-to-r from-[#1e3a8a] to-[#3b82f6] relative">
                
                {/* Dynamic Plan Badges from Active Subscriptions */}
                <div className="absolute top-4 right-4 flex flex-wrap justify-end gap-2 max-w-[80%]">
                  {(() => {
                    const plans = activePlanNames.split(',').map((p: string) => p.trim());

                    return plans.map((plan: string, index: number) => {
                      let bgClass = 'bg-slate-200 text-slate-600 border border-slate-300';
                      let label = 'ফ্রি প্ল্যান';
                      
                      if (plan.includes('Premium')) { bgClass = 'bg-[#fbbf24] text-[#1e3a8a] border border-yellow-300'; label = plan; } 
                      else if (plan.includes('Pro')) { bgClass = 'bg-blue-600 text-white border border-blue-400'; label = plan; } 
                      else if (plan.includes('Basic')) { bgClass = 'bg-green-500 text-white border border-green-400'; label = plan; } 
                      else if (plan !== 'Free') { bgClass = 'bg-indigo-500 text-white border border-indigo-400'; label = plan; }
                      
                      return (
                        <div key={index} className={`text-[10px] font-black px-2.5 py-1 rounded-full shadow-md flex items-center gap-1.5 ${bgClass}`}>
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" /></svg>
                          {label.replace(/_/g, ' ')}
                        </div>
                      );
                    });
                  })()}
                </div>

              </div>
              <div className="px-6 pb-8 text-center relative -mt-16">
                <div className="w-32 h-32 mx-auto bg-white rounded-full p-2 shadow-lg mb-4">
                  <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center text-[#1e3a8a]">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-14 h-14"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
                  </div>
                </div>
                <h2 className="text-2xl font-black text-slate-800 mb-1">{profile?.full_name || 'ইউজার'}</h2>
                <p className="text-slate-500 font-medium mb-6 flex items-center justify-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                  {profile?.district || 'ঠিকানা দেওয়া নেই'}
                </p>

                <div className="space-y-3 text-left">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <p className="text-xs text-slate-400 font-bold mb-1">ফোন নম্বর</p>
                    <p className="text-sm font-bold text-slate-700">{profile?.phone || 'প্রদান করা হয়নি'}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <p className="text-xs text-slate-400 font-bold mb-1">ইমেইল ঠিকানা</p>
                    <p className="text-sm font-bold text-slate-700 break-all">{profile?.email || 'প্রদান করা হয়নি'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Stats & History */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-blue-500 mb-2"><path strokeLinecap="round" strokeLinejoin="round" d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 019 9v.375M10.125 2.25A3.375 3.375 0 0113.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 013.375 3.375M9 15l2.25 2.25L15 12" /></svg>
                <h3 className="text-3xl font-black text-[#1e3a8a]">{toBn(stats.totalExams)}</h3>
                <p className="text-sm text-slate-500 font-bold mt-1">মোট পরীক্ষা</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-green-500 mb-2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>
                <h3 className="text-3xl font-black text-green-600">{toBn(stats.avgScore)}<span className="text-lg">%</span></h3>
                <p className="text-sm text-slate-500 font-bold mt-1">গড় নম্বর</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-red-400 mb-2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <h3 className="text-3xl font-black text-red-500">{toBn(stats.totalWrong)}</h3>
                <p className="text-sm text-slate-500 font-bold mt-1">ভুল উত্তর</p>
              </div>
              
              {/* Rank Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-yellow-500 mb-2"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-2.25c-.621 0-1.125.504-1.125 1.125v3.375m9 0M9 15.375V12.75c0-.621-.504-1.125-1.125-1.125H5.625c-.621 0-1.125.504-1.125 1.125v2.625m9-2.625V8.25c0-.621-.504-1.125-1.125-1.125h-2.25C11.625 7.125 11.125 7.629 11.125 8.25v4.5m0-4.5V3.375c0-.621-.504-1.125-1.125-1.125h-2.25C7.125 2.25 6.625 2.754 6.625 3.375v4.5M18 10.5h1.875c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H18v3.75z" /></svg>
                <h3 className="text-3xl font-black text-[#1e3a8a]">{rankInfo.total > 0 ? (rankInfo.rank > 0 ? `${toBn(rankInfo.rank)}/${toBn(rankInfo.total)}` : '-') : '০'}</h3>
                <p className="text-sm text-slate-500 font-bold mt-1">মেধা তালিকায় অবস্থান</p>
              </div>
              
            </div>

            {/* List of Subscriptions Details */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4 text-sm font-medium">
              <div className="border-b border-slate-200 pb-4 mb-4">
                 <h4 className="text-slate-500 mb-4 font-bold flex items-center gap-2">
                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                   অ্যাক্টিভ প্যাকেজ ও মেয়াদ:
                 </h4>
                 {subscriptions.length === 0 ? (
                    <span className="font-bold text-slate-400 italic">কোনো প্যাকেজ কেনা হয়নি (ফ্রি প্ল্যান)</span>
                 ) : (
                    <div className="space-y-3">
                       {subscriptions.map((s: any, i: number) => {
                          const isExpired = s.expiry_date && new Date(s.expiry_date) < new Date();
                          return (
                            <div key={i} className={`flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border ${isExpired ? 'bg-red-50 border-red-100 opacity-80' : 'bg-white border-blue-100 shadow-sm'}`}>
                               <span className={`font-bold ${isExpired ? 'text-red-500 line-through' : 'text-[#1e3a8a] text-base'}`}>{s.package_name.replace(/_/g, ' ')}</span>
                               <div className="flex items-center gap-2 mt-2 sm:mt-0">
                                 {isExpired && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded uppercase font-black tracking-wider">মেয়াদ শেষ</span>}
                                 <span className="text-xs font-bold bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg border border-slate-200">
                                    {s.expiry_date ? `মেয়াদ: ${new Date(s.expiry_date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'আজীবন মেয়াদ'}
                                 </span>
                               </div>
                            </div>
                          );
                       })}
                    </div>
                 )}
              </div>
              
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <span className="text-slate-500">নিবন্ধন তারিখ:</span>
                <span className="font-bold text-slate-800">
                  {(() => {
                    const rawDate = profile?.created_at || profile?.inserted_at;
                    if (!rawDate) return 'দেওয়া নেই';
                    const parsedDate = new Date(rawDate);
                    return !isNaN(parsedDate.getTime())
                      ? parsedDate.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })
                      : 'দেওয়া নেই';
                  })()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">মোবাইল ও জেলা:</span>
                <span className="font-bold text-slate-800">{profile?.phone || 'N/A'}, {profile?.district || 'N/A'}</span>
              </div>
            </div>

            {/* History List */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black text-[#1e3a8a] flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  রিয়েল পরীক্ষার ফলাফল
                </h2>
                <span className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1 rounded-md tracking-widest uppercase border border-blue-100">Live DB</span>
              </div>

              {results.length === 0 ? (
                <div className="text-center py-16">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-20 h-20 mx-auto text-slate-300 mb-4"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                  <p className="text-slate-500 font-medium mb-4">আপনি এখনো কোনো পরীক্ষায় অংশগ্রহণ করেননি।</p>
                  <Link href="/dashboard/bar-council" className="text-blue-600 font-bold hover:underline">পরীক্ষা শুরু করুন &rarr;</Link>
                </div>
              ) : (
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {results.map((res: any) => (
                    <div key={res.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-white hover:shadow-md transition-all gap-4">
                      <div>
                        <h4 className="font-bold text-slate-800">{res.exam_type}</h4>
                        <p className="text-xs text-slate-500 font-medium mt-1">
                          {new Date(res.created_at).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                      <div className="flex gap-4 items-center">
                        <div className="text-center">
                          <span className="block text-xs text-slate-400 font-bold uppercase">প্রশ্ন</span>
                          <span className="font-black text-slate-700">{toBn(res.total_questions)}</span>
                        </div>
                        <div className="h-8 w-px bg-slate-200"></div>
                        <div className="text-center">
                          <span className="block text-xs text-slate-400 font-bold uppercase">প্রাপ্ত নম্বর</span>
                          <span className={`font-black ${res.obtained_score > 0 ? 'text-green-600' : 'text-red-500'}`}>{toBn(res.obtained_score.toFixed(2))}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css'); 
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f8f9fa; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}} />
    </div>
  );
}
