import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getPerformanceSummary, hydrateAttemptHistory } from '@/lexexam/app/lib/smartExamEngine';

const toBn = (n: number | string) => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[Number(d)]);
export default function PerformanceAnalyticsPage() {
  const [track,setTrack] = useState<'bar-council'|'bjs'>('bar-council');
  const [data,setData] = useState<any>({history:[],chapters:[],sections:[]});
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('track') === 'bjs') setTrack('bjs');
  },[]);
  useEffect(() => {
    const userId = localStorage.getItem('lexamgo_userid') || 'guest';
    setData(getPerformanceSummary(track,userId));
    hydrateAttemptHistory(track,userId).then(() => setData(getPerformanceSummary(track,userId))).catch(() => {});
  },[track]);
  const total = data.history.filter((r:any)=>!!r.selected).length;
  const correct = data.history.filter((r:any)=>r.correct).length;
  const accuracy = total ? Math.round(correct/total*100) : 0;
  const weakest = data.chapters.slice(0,3);
  return <main className="min-h-screen bg-[#f4f7fc] px-4 py-8 text-slate-800">
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#101f45] via-[#1e3a8a] to-[#3158b8] p-7 text-white shadow-2xl md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="mb-2 text-xs font-black uppercase tracking-[.25em] text-amber-300">LexExam · Performance Intelligence</p><h1 className="text-3xl font-black md:text-4xl">আপনার প্রস্তুতির বিশ্লেষণ</h1><p className="mt-2 text-sm text-blue-100">অধ্যায়, ধারা ও ধারাবাহিক অনুশীলনের অগ্রগতি</p></div><Link href="/dashboard" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white hover:bg-white/10">ড্যাশবোর্ডে ফিরুন</Link></div>
        <div className="mt-7 flex flex-wrap gap-2"><button onClick={()=>setTrack('bar-council')} className={`rounded-xl px-5 py-3 text-sm font-black transition ${track==='bar-council'?'bg-amber-400 text-slate-950 shadow-lg':'border border-white/25 bg-white/10 text-white'}`}>বার কাউন্সিল</button><button onClick={()=>setTrack('bjs')} className={`rounded-xl px-5 py-3 text-sm font-black transition ${track==='bjs'?'bg-amber-400 text-slate-950 shadow-lg':'border border-white/25 bg-white/10 text-white'}`}>জুডিসিয়ারি (BJS)</button></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3"><Metric title="মোট উত্তর" value={toBn(total)} hint="সংরক্ষিত প্রশ্ন-চেষ্টা"/><Metric title="সঠিকতার হার" value={`${toBn(accuracy)}%`} hint="সব রেকর্ডকৃত উত্তরের ভিত্তিতে"/><Metric title="বিশ্লেষিত অধ্যায়" value={toBn(data.chapters.length)} hint="যেসব অধ্যায়ে পরীক্ষা দিয়েছেন"/></div>
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black text-[#14264b]">যেসব অধ্যায়ে আরও অনুশীলন প্রয়োজন</h2><p className="mt-1 text-sm text-slate-500">কম সঠিকতার হার থাকা অধ্যায় আগে দেখানো হয়েছে।</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">Adaptive priority</span></div>{weakest.length ? <div className="grid gap-3 md:grid-cols-3">{weakest.map((r:any)=><div key={r.name} className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5"><div className="text-sm font-black text-slate-800">{r.name}</div><div className="mt-3 text-3xl font-black text-amber-700">{toBn(r.accuracy)}%</div><div className="mt-1 text-xs text-slate-500">{toBn(r.correct)} সঠিক · {toBn(r.total)}টি চেষ্টা</div><div className="mt-3 h-2 rounded-full bg-amber-100"><div className="h-2 rounded-full bg-amber-500" style={{width:`${r.accuracy}%`}}/></div></div>)}</div>:<Empty/>}</section>
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60"><h2 className="mb-1 text-xl font-black text-[#14264b]">ধারা অনুযায়ী দক্ষতা</h2><p className="mb-5 text-sm text-slate-500">প্রতিটি ধারায় সঠিক উত্তরের হার।</p>{data.sections.length ? <div className="space-y-4">{data.sections.slice(0,30).map((r:any)=><div key={r.name}><div className="mb-1 flex flex-wrap justify-between gap-2 text-sm"><span className="font-bold text-slate-700">{r.name}</span><span className="font-black text-slate-600">{toBn(r.accuracy)}% · {toBn(r.correct)}/{toBn(r.total)}</span></div><div className="h-2.5 rounded-full bg-slate-100"><div className={`h-2.5 rounded-full ${r.accuracy<50?'bg-rose-500':r.accuracy<75?'bg-amber-500':'bg-emerald-500'}`} style={{width:`${r.accuracy}%`}}/></div></div>)}</div>:<Empty/>}</section>
      <p className="mt-5 text-center text-xs text-slate-500">পারফরম্যান্স ইতিহাস Supabase-এ সিঙ্ক হয়; সংযোগ না থাকলে একই ব্রাউজারের Local Storage-এ ব্যাকআপ থাকে।</p>
    </div>
  </main>;
}
function Metric({title,value,hint}:any){return <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50"><p className="text-sm font-bold text-slate-500">{title}</p><p className="mt-2 text-4xl font-black text-[#1e3a8a]">{value}</p><p className="mt-1 text-xs text-slate-400">{hint}</p></div>}
function Empty(){return <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">এখনো পর্যাপ্ত পরীক্ষার তথ্য নেই। একটি অধ্যায়ভিত্তিক পরীক্ষা দিন, তারপর এখানে বিশ্লেষণ দেখা যাবে।</div>}
