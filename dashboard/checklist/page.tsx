'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';

export default function WrittenChecklist() {
  const [plan, setPlan] = useState('Free');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkPlan() {
      const token = localStorage.getItem('lexamgo_token');
      const userId = localStorage.getItem('lexamgo_userid');
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const anonKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      if (!token) { window.location.href = '/lexexam/login'; return; }
      try {
        const res = await fetch(`${rawUrl.trim()}/rest/v1/profiles?id=eq.${userId}`, {
          headers: { 'apikey': anonKey.trim(), 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setPlan(data[0]?.plan_name || 'Free');
      } catch (e) { setPlan('Free'); } finally { setLoading(false); }
    }
    checkPlan();
  }, []);

  if (loading) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-kalpurush">চেক করা হচ্ছে...</div>;

  // বেসিক এবং ফ্রি ইউজারদের জন্য এই পেজটি লক থাকবে (প্যাকেজ অনুযায়ী)
  if (plan === 'Free' || plan === 'Basic') {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex items-center justify-center font-kalpurush px-4">
        <div className="bg-white p-12 rounded-[2.5rem] shadow-xl max-w-lg text-center border border-slate-200">
          <div className="text-6xl mb-6">🔒</div>
          <h2 className="text-3xl font-black text-[#1e3a8a] mb-4">প্যাকেজ আপগ্রেড প্রয়োজন</h2>
          <p className="text-slate-600 mb-8 font-medium leading-relaxed">
            দুঃখিত, আপনার বর্তমান প্যাকেজে <strong className="text-[#1e3a8a]">"লিখিত পরীক্ষার চেকলিস্ট"</strong> সুবিধাটি নেই। এটি পেতে প্রো বা প্রিমিয়াম প্যাকেজে আপগ্রেড করুন।
          </p>
          <Link href="/#pricing" className="inline-block px-10 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl shadow-md">প্যাকেজ দেখুন</Link>
          <div className="mt-6"><Link href="/dashboard" className="text-blue-600 font-bold text-sm underline">ফিরে যান</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 py-12 px-6 font-kalpurush">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-black text-[#1e3a8a] mb-10 text-center">লিখিত পরীক্ষার চেকলিস্ট 📝</h1>
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-blue-100 space-y-6">
            <p className="text-center text-slate-500">আপনার লিখিত পরীক্ষার প্রস্তুতির পূর্ণাঙ্গ চেকলিস্ট এখানে যুক্ত করা হবে।</p>
            {/* এখানে আপনি আপনার চেকলিস্টের কন্টেন্ট দিতে পারেন */}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.maateen.me/kalpurush/font.css'); .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }`}} />
    </div>
  );
}
