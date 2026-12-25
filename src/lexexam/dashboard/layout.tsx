'use client';
import { useEffect, useState } from 'react';
import { useRouter } from '@/compat/next-navigation';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    // ইউজারের লগইন টোকেন আছে কি না চেক করা হচ্ছে
    const token = localStorage.getItem('lexamgo_token');
    
    if (!token) {
      // টোকেন না থাকলে সরাসরি লগইন পেজে পাঠিয়ে দেবে
      router.push('/login');
    } else {
      // টোকেন থাকলে পেজটি দেখতে দেবে
      setIsAuthorized(true);
    }
  }, [router]);

  // চেক করার সময় পেজের কনটেন্ট লুকিয়ে একটি সুন্দর লোডিং দেখাবে
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-kalpurush">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#1e3a8a] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[#1e3a8a] font-bold text-lg animate-pulse">নিরাপত্তা চেক করা হচ্ছে...</p>
        </div>
      </div>
    );
  }

  // ইউজার ভেরিফাইড হলে ড্যাশবোর্ডের আসল পেজ দেখাবে
  return <>{children}</>;
}
