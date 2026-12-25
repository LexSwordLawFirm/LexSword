'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function AdminLeaderboard() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // নতুন: রেজাল্ট ফিল্টার করার স্টেট
  const [activeFilter, setActiveFilter] = useState<'all' | 'bar_council' | 'bjs'>('all');

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    const token = localStorage.getItem('lexamgo_token');
    if (!token) return;

    try {
      // Fetch results and join with profiles table to get user names
      const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?select=*,profiles(full_name)&order=obtained_score.desc`, {
        headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setResults(data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('আপনি কি নিশ্চিত এই রেজাল্টটি মুছে ফেলতে চান?')) return;
    
    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    const token = localStorage.getItem('lexamgo_token');

    try {
      await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/exam_results?id=eq.${id}`, {
        method: 'DELETE',
        headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
      });
      fetchResults(); // Refresh list
    } catch (e) { console.error("Failed to delete"); }
  };

  // নতুন: ফিল্টার লজিক
  const filteredResults = results.filter(res => {
    const isBjs = res.exam_type?.startsWith('BJS:');
    if (activeFilter === 'bjs') return isBjs;
    if (activeFilter === 'bar_council') return !isBjs;
    return true; // for 'all'
  });

  if (loading) return <div className="p-10 text-center font-bold text-[#1e3a8a] animate-pulse">ডেটা লোড হচ্ছে...</div>;

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-screen font-kalpurush">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#1e3a8a] mb-2">লিডারবোর্ড ম্যানেজমেন্ট</h1>
          <p className="text-slate-500 font-medium">শিক্ষার্থীদের পরীক্ষার ফলাফল এবং মেধা তালিকা পরিচালনা করুন</p>
        </div>
        <Link href="/admin" className="px-6 py-2.5 bg-white border border-[#1e3a8a] text-[#1e3a8a] font-bold rounded-xl hover:bg-[#1e3a8a] hover:text-white transition-colors shadow-sm">
          অ্যাডমিন ড্যাশবোর্ড
        </Link>
      </div>

      {/* নতুন: ফিল্টার বাটনস */}
      <div className="flex flex-wrap gap-3 mb-6 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-max">
        <button 
          onClick={() => setActiveFilter('all')} 
          className={`px-5 py-2 rounded-xl font-bold transition-all ${activeFilter === 'all' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          সব রেজাল্ট
        </button>
        <button 
          onClick={() => setActiveFilter('bar_council')} 
          className={`px-5 py-2 rounded-xl font-bold transition-all ${activeFilter === 'bar_council' ? 'bg-blue-500 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          বার কাউন্সিল
        </button>
        <button 
          onClick={() => setActiveFilter('bjs')} 
          className={`px-5 py-2 rounded-xl font-bold transition-all ${activeFilter === 'bjs' ? 'bg-red-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          BJS (জুডিসিয়ারি)
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200 whitespace-nowrap uppercase tracking-wider">
              <th className="p-5 font-black">র‍্যাংক</th>
              <th className="p-5 font-black">শিক্ষার্থীর নাম</th>
              <th className="p-5 font-black">কোর্স / পরীক্ষার ধরন</th>
              <th className="p-5 font-black">প্রাপ্ত নম্বর</th>
              <th className="p-5 font-black">তারিখ</th>
              <th className="p-5 font-black text-center">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody>
            {filteredResults.map((res, idx) => {
              const isBjs = res.exam_type?.startsWith('BJS:');
              return (
                <tr key={res.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors group">
                  <td className="p-5 font-black text-[#1e3a8a] text-lg">{toBn(idx + 1)}</td>
                  <td className="p-5 font-bold text-slate-800">{res.profiles?.full_name || 'অজানা ইউজার'}</td>
                  <td className="p-5">
                    <div className="flex flex-col items-start gap-1">
                      {isBjs ? (
                        <span className="text-[10px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded uppercase font-black tracking-widest">BJS</span>
                      ) : (
                        <span className="text-[10px] bg-blue-50 text-blue-600 border border-blue-200 px-2 py-0.5 rounded uppercase font-black tracking-widest">Bar Council</span>
                      )}
                      <span className="text-sm text-slate-600 font-medium">{res.exam_type?.replace('BJS: ', '')}</span>
                    </div>
                  </td>
                  <td className="p-5 font-black text-green-600 text-lg">{toBn(res.obtained_score.toFixed(2))}</td>
                  <td className="p-5 text-sm text-slate-500 font-medium">{new Date(res.created_at).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td className="p-5 text-center">
                    <button onClick={() => handleDelete(res.id)} className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all opacity-50 group-hover:opacity-100" title="মুছে ফেলুন">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredResults.length === 0 && (
          <div className="p-16 text-center text-slate-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto mb-4 opacity-50"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
            <p className="font-bold text-lg">কোনো রেজাল্ট পাওয়া যায়নি!</p>
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.maateen.me/kalpurush/font.css'); .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }`}} />
    </div>
  );
}
