'use client';
import { useEffect, useState } from 'react';
import Link from '@/compat/next-link';
import { getUserPlanFeatures } from '@/lexexam/app/lib/planManager';

export default function WrittenDashboard() {
  const [hasAccess, setHasAccess] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAccess() {
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
      const userId = localStorage.getItem('lexamgo_userid');
      const token = localStorage.getItem('lexamgo_token');

      if (!userId || !token) {
         window.location.href = '/lexexam/login';
         return;
      }

      try {
        const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/profiles?id=eq.${userId}`, {
          headers: { 'apikey': rawKey.trim(), 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        const planName = data[0]?.plan_name || 'Free';

        // নির্দিষ্ট মডিউলের জন্য পারমিশন চেক (BC_WRITTEN)
        const features = getUserPlanFeatures(planName, 'BC_WRITTEN');

        // যদি রিটেনের কোনো ফিচার একটিভ না থাকে, তবে লক করে দিন
        if (!features.canAccessStudyModeAll) {
          setHasAccess(false);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    checkAccess();
  }, []);

  if (loading) {
    return <div className="min-h-screen bg-[#0a1914] flex items-center justify-center text-[#d4af37] font-bold">লোড হচ্ছে...</div>;
  }

  // লক স্ক্রিন UI
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#0a1914] flex items-center justify-center p-6 text-center">
        <div className="bg-[#0e241c] p-10 rounded-3xl border border-[#16362a] max-w-lg shadow-2xl">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-3xl font-bold text-white mb-4">ফিচারটি লক করা আছে</h2>
          <p className="text-gray-400 mb-8 leading-relaxed">বার কাউন্সিল লিখিত (Written) পরীক্ষার প্রস্তুতি নিতে আপনাকে <strong>Written প্যাকেজটি</strong> ক্রয় করতে হবে।</p>
          <Link href="/#pricing" className="inline-block px-8 py-3 bg-[#d4af37] text-[#0a1914] font-bold rounded-xl hover:bg-yellow-500 transition-colors">
            প্যাকেজ দেখুন
          </Link>
          <div className="mt-6">
            <Link href="/dashboard/bar-council" className="text-gray-500 hover:text-[#d4af37] text-sm font-bold">
              &larr; ড্যাশবোর্ডে ফিরে যান
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // মূল পেজ (যাদের এক্সেস আছে)
  return (
    <div className="min-h-screen bg-[#0a1914] text-gray-200 py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12 border-b border-[#16362a] pb-6">
          <Link href="/dashboard/bar-council" className="text-[#d4af37] hover:underline mb-2 inline-block">&larr; ফিরে যান</Link>
          <h1 className="text-4xl font-bold text-white">লিখিত পরীক্ষা প্রস্তুতি (Written Hub)</h1>
          <p className="text-gray-400 mt-2">বার কাউন্সিল এনরোলমেন্ট লিখিত পরীক্ষার পূর্ণাঙ্গ প্রস্তুতি জোন</p>
        </div>

        {/* 1-4 Functions Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          <div className="bg-[#0e241c] p-8 rounded-3xl border border-[#16362a] hover:border-[#d4af37] transition-all group">
            <div className="text-4xl mb-4">✍️</div>
            <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-[#d4af37]">স্মার্ট মডেল উত্তর ভাণ্ডার</h3>
            <p className="text-gray-400 text-sm mb-6">বিগত সালের ও সম্ভাব্য প্রশ্নের আদর্শ উত্তর, পয়েন্ট এবং রেফারেন্সসহ পড়ুন।</p>
            <Link href="/dashboard/bar-council/written/study" className="block text-center py-3 bg-[#122c24] text-[#d4af37] border border-[#16362a] rounded-xl font-bold hover:bg-[#d4af37] hover:text-[#0a1914] transition-all">পড়া শুরু করুন</Link>
          </div>

          <div className="bg-[#0e241c] p-8 rounded-3xl border border-[#16362a] hover:border-[#d4af37] transition-all group">
            <div className="text-4xl mb-4">⏱️</div>
            <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-[#d4af37]">সেলফ-অ্যাসেসমেন্ট পরীক্ষা</h3>
            <p className="text-gray-400 text-sm mb-6">৪ ঘণ্টার পূর্ণাঙ্গ মডেল টেস্ট দিন এবং নিজেই নিজের খাতা মূল্যায়ন করুন।</p>
            <Link href="/dashboard/bar-council/written/exam" className="block text-center py-3 bg-[#d4af37] text-[#0a1914] rounded-xl font-bold hover:scale-105 transition-all">পরীক্ষা শুরু করুন</Link>
          </div>

          <div className="bg-[#0e241c] p-8 rounded-3xl border border-[#16362a] hover:border-[#d4af37] transition-all group">
            <div className="text-4xl mb-4">📜</div>
            <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-[#d4af37]">মুসাবিদা/ড্রাফটিং জোন</h3>
            <p className="text-gray-400 text-sm mb-6">আরজি, লিখিত জবাব এবং দরখাস্তের প্রফেশনাল ফরম্যাট ও প্র্যাকটিস।</p>
            <button className="w-full py-3 bg-[#122c24] text-gray-500 border border-[#16362a] rounded-xl font-bold cursor-not-allowed">শীঘ্রই আসছে</button>
          </div>

          <div className="bg-[#0e241c] p-8 rounded-3xl border border-[#16362a] hover:border-[#d4af37] transition-all group">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-[#d4af37]">কুইক রিভিশন কার্ডস</h3>
            <p className="text-gray-400 text-sm mb-6">গুরুত্বপূর্ণ ধারা, সাজার পরিমাণ এবং জাজমেন্টের ছোট ছোট ফ্ল্যাশ কার্ড।</p>
            <button className="w-full py-3 bg-[#122c24] text-gray-500 border border-[#16362a] rounded-xl font-bold cursor-not-allowed">শীঘ্রই আসছে</button>
          </div>

        </div>
      </div>
    </div>
  );
}
