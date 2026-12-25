'use client';
import { useEffect } from 'react';

export default function ActivityTracker() {
  useEffect(() => {
    const token = localStorage.getItem('lexamgo_token');
    const userId = localStorage.getItem('lexamgo_userid');
    if (!token || !userId) return;

    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    const baseUrl = rawUrl.trim().replace(/\/$/, '');

    const setOnline = async () => {
      try {
        await fetch(`${baseUrl}/rest/v1/rpc/update_user_activity`, {
          method: 'POST',
          headers: {
            'apikey': rawKey.trim(),
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ p_user_id: userId })
        });
      } catch (e) { console.error(e); }
    };

    const setOffline = () => {
      // keepalive: true ব্যবহারের ফলে ব্রাউজার বা ট্যাব সাথে সাথে বন্ধ হয়ে গেলেও রিকোয়েস্ট ডাটাবেজে পৌঁছাবে
      fetch(`${baseUrl}/rest/v1/rpc/set_user_offline`, {
        method: 'POST',
        headers: {
          'apikey': rawKey.trim(),
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ p_user_id: userId }),
        keepalive: true
      }).catch((err) => console.error(err));
    };

    // পেজে প্রবেশ করলে অনলাইন মার্ক হবে
    setOnline();

    // প্রতি ৬০ সেকেন্ড পরপর অনলাইন পিং পাঠাবে
    const interval = setInterval(setOnline, 60000);

    // মোবাইল ও পিসিতে ট্যাব মিনিমাইজ, লক বা ব্যাকগ্রাউন্ডে গেলে সাথে সাথে রেসপন্স করার লজিক
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setOffline();
      } else if (document.visibilityState === 'visible') {
        setOnline();
      }
    };

    window.addEventListener('beforeunload', setOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', setOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return null;
}
