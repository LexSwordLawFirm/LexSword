'use client';
import { useEffect, useState } from 'react';

export default function TokenManager() {
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    let isRefreshing = false;
    let refreshPromise: Promise<string | null> | null = null;

    // ১. টোকেন রিফ্রেশ ফাংশন (সিঙ্গেলটন প্রমিজ - যাতে অনেক রিকোয়েস্ট একসাথে না যায়)
    const refreshMyToken = async (): Promise<string | null> => {
      if (isRefreshing && refreshPromise) return refreshPromise;
      
      isRefreshing = true;
      refreshPromise = (async () => {
        try {
          const refreshToken = localStorage.getItem('lexamgo_refresh_token');
          const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
          const anonKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
          
          if (!refreshToken || !rawUrl) return null;

          const res = await fetch(`${rawUrl.trim().replace(/\/$/, '')}/auth/v1/token?grant_type=refresh_token`, {
            method: 'POST',
            headers: { 'apikey': anonKey.trim(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken })
          });
          
          const data = await res.json();
          if (data.access_token) {
            localStorage.setItem('lexamgo_token', data.access_token);
            localStorage.setItem('lexamgo_refresh_token', data.refresh_token);
            // মাল্টি-ট্যাব সিঙ্ক করার জন্য ইভেন্ট ট্রিগার
            window.dispatchEvent(new Event('storage'));
            return data.access_token;
          }
          return null;
        } catch (e) {
          return null;
        } finally {
          isRefreshing = false;
          refreshPromise = null;
        }
      })();
      return refreshPromise;
    };

    // ২. গ্লোবাল ফেচ ইন্টারসেপ্টর (আরও শক্তিশালী ভার্সন)
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      let [resource, config] = args;
      const url = typeof resource === 'string' ? resource : resource instanceof Request ? resource.url : '';
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';

      // শুধুমাত্র সুপাবেজ ডাটা রিকোয়েস্টগুলো চেক করবে
      if (rawUrl && url.includes(rawUrl) && !url.includes('/auth/v1/')) {
        let token = localStorage.getItem('lexamgo_token');
        
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const now = Math.floor(Date.now() / 1000);

            // যদি টোকেনের মেয়াদ শেষ হয়ে যায় বা ১ মিনিটের কম থাকে
            if (payload.exp - now < 60) {
              const newToken = await refreshMyToken();
              if (newToken) {
                token = newToken;
                // কনফিগারেশনে নতুন টোকেনটি জোর করে ঢুকিয়ে দেওয়া হচ্ছে
                if (config) {
                  const headers = new Headers(config.headers);
                  headers.set('Authorization', `Bearer ${token}`);
                  config.headers = headers;
                }
              }
            }
          } catch (e) {}
        }
      }
      
      const response = await originalFetch(resource, config);

      // যদি কোনোভাবে ৪০১ এরর আসে (টোকেন ফেইল), তবে সাথে সাথে রিফ্রেশ করে আবার ট্রাই করবে
      if (response.status === 401 && !url.includes('/auth/v1/')) {
        const newToken = await refreshMyToken();
        if (newToken && config) {
          const headers = new Headers(config.headers);
          headers.set('Authorization', `Bearer ${newToken}`);
          config.headers = headers;
          return originalFetch(resource, config);
        }
      }

      return response;
    };

    // ৩. সেশন এবং মাল্টি-ডিভাইস চেক
    const checkSession = async () => {
      const token = localStorage.getItem('lexamgo_token');
      const localSession = localStorage.getItem('lexamgo_session');
      const userId = localStorage.getItem('lexamgo_userid');
      const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
      const anonKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';

      if (!token || !userId || !rawUrl) return;

      try {
        const res = await originalFetch(`${rawUrl.trim().replace(/\/$/, '')}/rest/v1/profiles?id=eq.${userId}&select=current_session`, {
          headers: { 'apikey': anonKey.trim(), 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data && data.length > 0 && data[0].current_session !== localSession) {
            setShowModal(true);
            setTimeout(() => {
              Object.keys(localStorage).filter((key) => key.startsWith('lexamgo_')).forEach((key) => localStorage.removeItem(key));
              window.location.href = '/lexexam/login?reason=multidevice';
            }, 4000);
          }
        }
      } catch (e) {}
    };

    // ইভেন্ট লিসেনারস
    const handleSync = () => checkSession();
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    window.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && handleSync());

    const interval = setInterval(checkSession, 60000); // ১ মিনিট পর পর সেশন চেক
    const autoRefresh = setInterval(refreshMyToken, 25 * 60000); // ২৫ মিনিট পর পর প্রো-অ্যাক্টিভ রিফ্রেশ

    checkSession();

    return () => {
      window.fetch = originalFetch;
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
      clearInterval(interval);
      clearInterval(autoRefresh);
    };
  }, []);

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#0a1914]/95 backdrop-blur-lg animate-fadeIn">
      <div className="bg-[#0e241c] border border-[#16362a] rounded-[2.5rem] p-10 max-w-sm w-full text-center shadow-2xl scale-100 transition-transform">
        <div className="w-20 h-20 bg-red-900/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-900/30 shadow-[0_0_20px_rgba(220,38,38,0.2)]">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-2xl font-black text-white mb-4 tracking-tight">নতুন ডিভাইস ডিটেক্ট হয়েছে!</h2>
        <p className="text-gray-400 font-medium leading-relaxed mb-6">
          নিরাপত্তার স্বার্থে আপনাকে এই ডিভাইস থেকে সাইন-আউট করে দেওয়া হচ্ছে।
        </p>
        <div className="flex justify-center">
          <div className="w-8 h-8 border-4 border-[#fbbf24] border-t-transparent rounded-full animate-spin"></div>
        </div>
        <p className="text-[#fbbf24] text-[10px] font-black mt-4 uppercase tracking-[0.2em]">Redirecting to Login...</p>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
      `}} />
    </div>
  );
}
