'use client';
import { useState, useEffect } from 'react';

// ১. ডাটা সেভ রাখার ম্যাজিক ফাংশন (Hydration Safe for Next.js)
export function usePersistedState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(initialValue);
  const [isMounted, setIsMounted] = useState(false);

  // পেজ লোড হওয়ার পর ব্রাউজারের মেমোরি (Local Storage) থেকে আগের সেভ করা ডাটা আনবে
  useEffect(() => {
    setIsMounted(true);
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        setState(JSON.parse(item));
      }
    } catch (error) {
      console.error("Local storage error:", error);
    }
  }, [key]);

  // যখনই ইউজার কোনো উত্তর দেবে বা সময় কমবে, সাথে সাথে তা মেমোরিতে সেভ হয়ে যাবে
  useEffect(() => {
    if (isMounted) {
      window.localStorage.setItem(key, JSON.stringify(state));
    }
  }, [key, state, isMounted]);

  return [state, setState];
}

// ২. পেজ ভুল করে রিফ্রেশ বা ব্যাক হওয়া ঠেকানোর ফাংশন
export function usePreventReload(isExamActive: boolean) {
  useEffect(() => {
    if (!isExamActive) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ''; // ব্রাউজারকে সিগন্যাল দেওয়া যে পেজ কাটা বা রিফ্রেশ করা যাবে না
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isExamActive]);
}
