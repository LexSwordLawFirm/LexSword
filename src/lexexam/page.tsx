'use client';
import React, { useState } from 'react';
import Link from '@/compat/next-link';

const toBn = (n: number | string) => n.toString().replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{name: string, price: string, internalCode: string} | null>(null);
  const [formData, setFormData] = useState({ amount: '', trxId: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); 

  // NEW: Pricing Tabs State
  const [pricingCategory, setPricingCategory] = useState<'bar_council' | 'bjs'>('bar_council');
  const [pricingType, setPricingType] = useState<'mcq' | 'written' | 'viva'>('mcq');

  // NEW: Under Construction Modal State
  const [isConstructionModalOpen, setIsConstructionModalOpen] = useState(false);

  const openPaymentModal = (displayName: string, internalCode: string, price: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('lexamgo_token') : null;
    if (!token) {
      window.location.href = '/lexexam/login';
      return;
    }

    setSelectedPlan({ name: displayName, price, internalCode });
    setFormData({ amount: price, trxId: '' });
    setMessage(null);
    setIsModalOpen(true);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
    const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
    const supabaseUrl = rawUrl.trim().replace(/\/$/, '');
    const anonKey = rawKey.trim();

    const token = typeof window !== 'undefined' ? localStorage.getItem('lexamgo_token') : null;
    if (!token) {
      window.location.href = '/lexexam/login';
      return;
    }

    let userEmail = '';
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      
      userEmail = JSON.parse(jsonPayload).email;
    } catch (e) {
      setMessage({ type: 'error', text: 'আপনার ইউজার ডেটা লোড হতে সমস্যা হয়েছে। দয়া করে পুনরায় লগ-ইন করুন।' });
      setLoading(false);
      return;
    }

    if (!userEmail || !supabaseUrl || !anonKey) {
      setMessage({ type: 'error', text: 'সিস্টেমে সমস্যা হয়েছে। দয়া করে অ্যাডমিনের সাথে যোগাযোগ করুন।' });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/payments`, {
        method: 'POST',
        headers: {
          'apikey': anonKey,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          user_email: userEmail,
          package_name: selectedPlan?.internalCode,
          amount: formData.amount,
          trx_id: formData.trxId.toUpperCase(),
          status: 'pending'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.message?.includes('unique_violation')) {
          throw new Error('এই ট্রানজেকশন আইডিটি ইতিমধ্যে ব্যবহার করা হয়েছে!');
        }
        throw new Error('পেমেন্ট সাবমিট করতে সমস্যা হচ্ছে। ডেটাবেজ কানেকশন চেক করুন।');
      }

      setMessage({
        type: 'success',
        text: 'আপনার পেমেন্ট রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে! অ্যাডমিন প্যানেল থেকে ভেরিফাই হওয়ার পর আপনার অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে প্যাকেজটি চালু হয়ে যাবে।'
      });
      setFormData({ amount: '', trxId: '' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  // Pricing Plans Data Structure
  const pricingPlans = {
    bar_council: {
      mcq: [
        { id: 'BC_MCQ_Basic', name: 'বেসিক প্ল্যান', price: '৬০০', period: '৩ মাস', popular: false,
          features: [
            { included: true, text: 'আনলিমিটেড MCQ প্র্যাকটিস' },
            { included: true, text: 'সকল আইনের স্টাডি মোড আনলক' },
            { included: true, text: 'রিয়েল ওএমআর (OMR) শিট' },
            { included: true, text: 'জাতীয় মেধা যাচাইয়ে অংশগ্রহণ' },
            { included: false, text: 'ভুল উত্তরের বিশেষ আর্কাইভ' }
          ]
        },
        { id: 'BC_MCQ_Pro', name: 'প্রো প্ল্যান', price: '১০০০', period: '৬ মাস', popular: true,
          features: [
            { included: true, text: 'বেসিক প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'ভুল উত্তরের বিশেষ আর্কাইভ' },
            { included: true, text: 'রিয়েল-টাইম পারফরম্যান্স অ্যানালিটিক্স' },
            { included: false, text: 'কুইক রিভিশন ফ্ল্যাশ কার্ডস' },
            { included: false, text: 'স্পেশাল প্রোফাইল ব্যাজ' }
          ]
        },
        { id: 'BC_MCQ_Premium', name: 'প্রিমিয়াম প্ল্যান', price: '১৪০০', period: '১২ মাস', popular: false,
          features: [
            { included: true, text: 'প্রো প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'কুইক রিভিশন ফ্ল্যাশ কার্ডস' },
            { included: true, text: 'লিডারবোর্ডে স্পেশাল প্রিমিয়াম ব্যাজ' },
            { included: true, text: '২৪/৭ প্রাইওরিটি সাপোর্ট' }
          ]
        }
      ],
      written: [
        { id: 'BC_Written_Basic', name: 'বেসিক প্ল্যান (লিখিত)', price: '৮০০', period: '৩ মাস', popular: false,
          features: [
            { included: true, text: 'সকল আইনের স্টাডি মোড আনলক' },
            { included: true, text: 'বিগত সালের প্রশ্ন ও সমাধান' },
            { included: false, text: 'লিখিত পরীক্ষার সেলফ-মূল্যায়ন' },
            { included: false, text: 'মুসাবিদা ও ড্রাফটিং জোন' }
          ]
        },
        { id: 'BC_Written_Pro', name: 'প্রো প্ল্যান (লিখিত)', price: '১৪০০', period: '৬ মাস', popular: true,
          features: [
            { included: true, text: 'বেসিক প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'লিখিত পরীক্ষার সেলফ-মূল্যায়ন (চেকলিস্ট)' },
            { included: true, text: 'গুরুত্বপূর্ণ প্রশ্ন সেভ রাখার সুবিধা' },
            { included: false, text: 'মুসাবিদা ও ড্রাফটিং জোন' }
          ]
        },
        { id: 'BC_Written_Premium', name: 'প্রিমিয়াম প্ল্যান (লিখিত)', price: '২০০০', period: '১২ মাস', popular: false,
          features: [
            { included: true, text: 'প্রো প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'মুসাবিদা ও ড্রাফটিং জোন আনলক' },
            { included: true, text: 'লিডারবোর্ডে স্পেশাল প্রিমিয়াম ব্যাজ' },
            { included: true, text: '২৪/৭ প্রাইওরিটি সাপোর্ট' }
          ]
        }
      ],
      viva: [
        { id: 'BC_Viva', name: 'ভাইবা প্রস্তুতি কোর্স', price: '৮০০', period: 'আজীবন', popular: true,
          features: [
            { included: true, text: 'ভাইভার জন্য স্পেশাল স্টাডি গাইড' },
            { included: true, text: 'কমন উপযোগী ভাইবা প্রশ্নোত্তর' },
            { included: true, text: 'আদালত প্রাঙ্গণের বাস্তব অভিজ্ঞতা' },
            { included: true, text: 'স্পেশাল প্রিমিয়াম ব্যাজ' }
          ]
        }
      ]
    },
    bjs: {
      mcq: [
        { id: 'BJS_MCQ_Basic', name: 'বেসিক প্ল্যান', price: '৮০০', period: '৩ মাস', popular: false,
          features: [
            { included: true, text: 'আনলিমিটেড MCQ প্র্যাকটিস' },
            { included: true, text: 'সকল আইনের স্টাডি মোড আনলক' },
            { included: true, text: 'রিয়েল ওএমআর (OMR) শিট' },
            { included: true, text: 'জাতীয় মেধা যাচাইয়ে অংশগ্রহণ' },
            { included: false, text: 'ভুল উত্তরের বিশেষ আর্কাইভ' }
          ]
        },
        { id: 'BJS_MCQ_Pro', name: 'প্রো প্ল্যান', price: '১৪০০', period: '৬ মাস', popular: true,
          features: [
            { included: true, text: 'বেসিক প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'ভুল উত্তরের বিশেষ আর্কাইভ' },
            { included: true, text: 'রিয়েল-টাইম পারফরম্যান্স অ্যানালিটিক্স' },
            { included: false, text: 'কুইক রিভিশন ফ্ল্যাশ কার্ডস' },
            { included: false, text: 'স্পেশাল প্রোফাইল ব্যাজ' }
          ]
        },
        { id: 'BJS_MCQ_Premium', name: 'প্রিমিয়াম প্ল্যান', price: '২০০০', period: '১২ মাস', popular: false,
          features: [
            { included: true, text: 'প্রো প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'কুইক রিভিশন ফ্ল্যাশ কার্ডস' },
            { included: true, text: 'লিডারবোর্ডে স্পেশাল প্রিমিয়াম ব্যাজ' },
            { included: true, text: '২৪/৭ প্রাইওরিটি সাপোর্ট' }
          ]
        }
      ],
      written: [
        { id: 'BJS_Written_Basic', name: 'বেসিক প্ল্যান (লিখিত)', price: '১০০০', period: '৩ মাস', popular: false,
          features: [
            { included: true, text: 'সকল বিষয়ের স্টাডি মোড আনলক' },
            { included: true, text: 'বিগত সালের প্রশ্ন ও সমাধান' },
            { included: false, text: 'লিখিত পরীক্ষার সেলফ-মূল্যায়ন' },
            { included: false, text: 'মুসাবিদা ও ড্রাফটিং জোন' }
          ]
        },
        { id: 'BJS_Written_Pro', name: 'প্রো প্ল্যান (লিখিত)', price: '১৮০০', period: '৬ মাস', popular: true,
          features: [
            { included: true, text: 'বেসিক প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'লিখিত পরীক্ষার সেলফ-মূল্যায়ন (চেকলিস্ট)' },
            { included: true, text: 'গুরুত্বপূর্ণ প্রশ্ন সেভ রাখার সুবিধা' },
            { included: false, text: 'মুসাবিদা ও ড্রাফটিং জোন' }
          ]
        },
        { id: 'BJS_Written_Premium', name: 'প্রিমিয়াম প্ল্যান (লিখিত)', price: '২৫০০', period: '১২ মাস', popular: false,
          features: [
            { included: true, text: 'প্রো প্ল্যানের সকল সুবিধা' },
            { included: true, text: 'মুসাবিদা ও ড্রাফটিং জোন আনলক' },
            { included: true, text: 'লিডারবোর্ডে স্পেশাল প্রিমিয়াম ব্যাজ' },
            { included: true, text: '২৪/৭ প্রাইওরিটি সাপোর্ট' }
          ]
        }
      ],
      viva: [
        { id: 'BJS_Viva', name: 'জুডিসিয়ারি ভাইবা প্রস্তুতি', price: '১২০০', period: 'আজীবন', popular: true,
          features: [
            { included: true, text: 'ভাইভার জন্য স্পেশাল স্টাডি গাইড' },
            { included: true, text: 'কমন উপযোগী ভাইবা প্রশ্নোত্তর' },
            { included: true, text: 'আদালত প্রাঙ্গণের বাস্তব অভিজ্ঞতা' },
            { included: true, text: 'স্পেশাল প্রিমিয়াম ব্যাজ' }
          ]
        }
      ]
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 font-kalpurush relative selection:bg-blue-600 selection:text-white overflow-x-hidden">
      
      {/* 1. MODERN NAVIGATION BAR */}
      <nav className="sticky top-0 z-50 bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="text-white text-3xl font-black tracking-wider font-sans shrink-0">
              লেক্সা<span className="text-[#fbbf24]">ম</span>
            </div>

            <div className="hidden lg:flex items-center gap-8">
              <Link href="#" className="text-blue-100 hover:text-[#fbbf24] font-bold transition-colors">হোম</Link>
              <Link href="#features" className="text-blue-100 hover:text-[#fbbf24] font-bold transition-colors">ফিচারসমূহ</Link>
              <Link href="#pricing" className="text-blue-100 hover:text-[#fbbf24] font-bold transition-colors">প্যাকেজ</Link>
              <Link href="#contact" className="text-blue-100 hover:text-[#fbbf24] font-bold transition-colors">যোগাযোগ</Link>
            </div>

            <div className="hidden lg:flex items-center gap-4 shrink-0">
              <a href="#app-download" className="px-5 py-2.5 text-sm font-bold text-white bg-white/10 border border-white/20 rounded-full hover:bg-white/20 transition-all flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-[#fbbf24]"><path d="M12 1.5c-5.798 0-10.5 4.702-10.5 10.5s4.702 10.5 10.5 10.5 10.5-4.702 10.5-10.5S17.798 1.5 12 1.5zM15.546 15.029h-7.092c-.378 0-.685-.306-.685-.685v-7.091c0-.378.307-.685.685-.685h7.092c.378 0 .685.307.685.685v7.091c0 .379-.307.685-.685.685zm-4.223-1.89h1.354v-3.32h1.493L12 7.15l-2.17 2.669h1.493v3.32z"/></svg>
                অ্যাপ ডাউনলোড
              </a>
              <Link href="/login" className="px-6 py-2.5 text-sm font-black text-[#1e3a8a] bg-[#fbbf24] rounded-full hover:scale-105 hover:shadow-lg transition-transform inline-block">
                লগইন / সাইন আপ
              </Link>
            </div>

            <div className="lg:hidden flex items-center">
              <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-white focus:outline-none p-2">
                {isMobileMenuOpen ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="lg:hidden absolute top-20 left-0 w-full bg-[#1e3a8a] border-t border-blue-800 shadow-xl py-6 px-6 flex flex-col gap-5 animate-fadeIn z-50">
            <Link onClick={() => setIsMobileMenuOpen(false)} href="#" className="text-white text-lg font-bold border-b border-blue-800/50 pb-2">হোম</Link>
            <Link onClick={() => setIsMobileMenuOpen(false)} href="#features" className="text-white text-lg font-bold border-b border-blue-800/50 pb-2">ফিচারসমূহ</Link>
            <Link onClick={() => setIsMobileMenuOpen(false)} href="#pricing" className="text-white text-lg font-bold border-b border-blue-800/50 pb-2">প্যাকেজ</Link>
            <Link onClick={() => setIsMobileMenuOpen(false)} href="#contact" className="text-white text-lg font-bold border-b border-blue-800/50 pb-2">যোগাযোগ</Link>
            
            <div className="flex flex-col gap-3 mt-4">
              <a href="#app-download" onClick={() => setIsMobileMenuOpen(false)} className="px-5 py-3 text-center text-lg font-bold text-white bg-white/10 border border-white/20 rounded-xl flex items-center justify-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-[#fbbf24]"><path d="M12 1.5c-5.798 0-10.5 4.702-10.5 10.5s4.702 10.5 10.5 10.5 10.5-4.702 10.5-10.5S17.798 1.5 12 1.5zM15.546 15.029h-7.092c-.378 0-.685-.306-.685-.685v-7.091c0-.378.307-.685.685-.685h7.092c.378 0 .685.307.685.685v7.091c0 .379-.307.685-.685.685zm-4.223-1.89h1.354v-3.32h1.493L12 7.15l-2.17 2.669h1.493v3.32z"/></svg>
                অ্যাপ ডাউনলোড
              </a>
              <Link onClick={() => setIsMobileMenuOpen(false)} href="/login" className="px-5 py-3 text-center text-lg font-black text-[#1e3a8a] bg-[#fbbf24] rounded-xl shadow-md">
                লগইন / সাইন আপ
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* 2. Hero Section */}
      <section className="relative px-6 pt-20 pb-40 overflow-hidden bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#1e40af]">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-400 rounded-full blur-[150px] opacity-30"></div>
        <div className="absolute bottom-10 right-[-10%] w-96 h-96 bg-indigo-400 rounded-full blur-[150px] opacity-20"></div>

        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 relative z-10">
          <div className="flex-1 text-center lg:text-left mt-6 lg:mt-0">
            <div className="inline-block px-5 py-2 mb-6 text-sm font-bold tracking-widest text-[#1e3a8a] bg-[#fbbf24] rounded-full shadow-md">
              সঠিক প্রস্তুতি, সহজ প্রিলি
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6">
              বাংলাদেশ বার কাউন্সিল ও <br />
              <span className="text-blue-200">জুডিসিয়াল সার্ভিস</span> প্রস্তুতি
            </h1>
            <p className="max-w-xl text-lg text-blue-100 mb-10 mx-auto lg:mx-0 leading-relaxed font-medium">
              হাজারো এমসিকিউ, লাইভ মডেল টেস্ট, নেগেটিভ মার্কিং এবং বিগত সালের প্রশ্নাবলি নিয়ে আপনার পূর্ণাঙ্গ প্রস্তুতির সেরা আধুনিক প্ল্যাটফর্ম।
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link href="/login" className="px-8 py-4 text-xl font-bold text-[#1e3a8a] bg-white rounded-xl shadow-[0_10px_20px_rgba(0,0,0,0.2)] hover:scale-105 hover:bg-slate-50 transition-all text-center">
                ফ্রি শুরু করুন
              </Link>
            </div>
          </div>

          <div className="flex-1 w-full flex justify-center lg:justify-end relative h-[500px]">
            <div className="absolute top-10 left-4 sm:left-12 lg:left-10 w-[240px] h-[480px] bg-[#0f172a] border-[10px] border-slate-900 rounded-[2.5rem] shadow-2xl transform -rotate-[8deg] opacity-95 hidden sm:flex flex-col overflow-hidden z-0">
              <div className="bg-[#1e293b] p-3 text-center border-b border-slate-700">
                <h3 className="text-white font-bold text-sm mt-2 font-sans">Live Exam</h3>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-3 text-center">
                  <span className="text-red-400 font-bold text-xs uppercase animate-pulse">Live Running</span>
                  <div className="text-white font-black text-xl mt-1">০২:১৪:৩৫</div>
                </div>
                <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex-1">
                  <div className="h-2 w-3/4 bg-slate-600 rounded mb-2"></div>
                  <div className="h-2 w-1/2 bg-slate-600 rounded mb-5"></div>
                  <div className="space-y-3">
                    <div className="h-8 bg-slate-700 rounded-md"></div>
                    <div className="h-8 bg-blue-600 border border-blue-500 rounded-md"></div>
                    <div className="h-8 bg-slate-700 rounded-md"></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative w-[260px] h-[520px] bg-white border-[12px] border-slate-900 rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.5)] transform rotate-[4deg] z-10 flex flex-col overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-6 bg-slate-900 w-32 mx-auto rounded-b-2xl z-20"></div>
              <div className="bg-blue-50 p-4 pt-8 text-center border-b border-blue-100">
                <h3 className="text-[#1e3a8a] font-black text-xl font-sans">Lexam<span className="text-[#fbbf24]">Go</span></h3>
              </div>
              <div className="p-4 flex-1 space-y-4 bg-white overflow-hidden">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <p className="text-sm font-bold text-slate-800">১. সুনির্দিষ্ট প্রতিকার আইন কত সালের?</p>
                  <div className="mt-3 space-y-2 text-xs font-bold text-slate-600">
                    <div className="h-10 bg-slate-50 rounded-md border border-slate-200 flex items-center px-3"><span className="w-4 h-4 rounded-full border border-slate-300 mr-2"></span> ১৮৭২</div>
                    <div className="h-10 bg-blue-50 border border-blue-500 text-blue-700 rounded-md flex items-center px-3"><span className="w-4 h-4 rounded-full bg-blue-600 mr-2"></span> ১৮৭৭</div>
                    <div className="h-10 bg-slate-50 rounded-md border border-slate-200 flex items-center px-3"><span className="w-4 h-4 rounded-full border border-slate-300 mr-2"></span> ১৯০৮</div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="flex-1 h-20 bg-blue-50 rounded-xl border border-blue-100 flex flex-col justify-center items-center shadow-sm">
                    <span className="text-2xl">🏆</span>
                    <span className="text-[10px] mt-1 font-bold text-blue-900">লিডারবোর্ড</span>
                  </div>
                  <div className="flex-1 h-20 bg-blue-50 rounded-xl border border-blue-100 flex flex-col justify-center items-center shadow-sm">
                    <span className="text-2xl">📝</span>
                    <span className="text-[10px] mt-1 font-bold text-blue-900">ওএমআর শিট</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-[0]">
          <svg className="relative block w-full h-[60px] md:h-[120px]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.08,130.83,121.32,199.18,111.45,241.85,105.15,283.47,81.18,321.39,56.44Z" fill="#ffffff"></path>
          </svg>
        </div>
      </section>

      {/* 3. Success Stats Infographic */}
      <section className="bg-white pb-20 pt-8 relative z-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-blue-700 font-bold text-sm mb-4">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-600"></span>
              </span>
              প্রমাণিত সাফল্য
            </div>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-[#1e3a8a] mb-4">বিগত পরীক্ষায় আমাদের কমন পড়ার রেকর্ড</h2>
            <p className="text-slate-500 text-lg font-medium max-w-2xl mx-auto">লেক্সাম-এর স্পেশাল স্টাডি ম্যাটেরিয়াল ও মডেল টেস্ট থেকে গত বার কাউন্সিল এবং বিজেএস পরীক্ষাগুলোতে আসা প্রশ্নের অবিশ্বাস্য পরিসংখ্যান।</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="relative group rounded-3xl p-[2px] bg-gradient-to-b from-blue-100 to-transparent hover:from-[#1e3a8a] transition-all duration-500">
              <div className="h-full bg-white rounded-[22px] p-8 flex flex-col items-center text-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] group-hover:shadow-[0_10px_30px_rgba(30,58,138,0.12)] transition-shadow">
                <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1e3a8a] flex items-center justify-center mb-6 border-2 border-blue-100 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" /></svg>
                </div>
               <h3 className="text-lg font-bold text-slate-700 mb-1">বার কাউন্সিল এমসিকিউ </h3>
               <p className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 mb-2">২০২৬ সাল</p>
               <div className="flex items-baseline gap-1 my-3">
                 <span className="text-5xl font-black text-[#1e3a8a]">৮৭</span>
                 <span className="text-3xl font-bold text-blue-500">+</span>
               </div>
                <p className="text-sm font-bold text-slate-500 bg-slate-50 w-full py-2 rounded-lg border border-slate-100">প্রশ্ন কমন এসেছে</p>
              </div>
            </div>

            <div className="relative group rounded-3xl p-[2px] bg-gradient-to-b from-[#fbbf24] to-[#1e3a8a] transform lg:-translate-y-4 transition-transform duration-500">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#fbbf24] text-[#1e3a8a] text-[10px] font-black px-4 py-1 rounded-full uppercase tracking-widest shadow-md z-10">সর্বোচ্চ রেকর্ড</div>
              <div className="h-full bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] rounded-[22px] p-8 flex flex-col items-center text-center shadow-xl">
                <div className="w-16 h-16 rounded-full bg-white/10 text-white flex items-center justify-center mb-6 border-2 border-white/20 backdrop-blur-sm group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                </div>
                <h3 className="text-lg font-bold text-blue-100 mb-1">বার কাউন্সিল লিখিত</h3>
                <p className="text-xs font-bold text-[#fbbf24] bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10 mb-2">২০২৩ (ডেমো) সাল</p>
                <div className="flex items-baseline gap-1 my-3">
                  <span className="text-5xl font-black text-white">১০০</span>
                  <span className="text-3xl font-bold text-[#fbbf24]">%</span>
                </div>
                <p className="text-sm font-bold text-blue-900 bg-[#fbbf24] w-full py-2 rounded-lg shadow-sm">হুবহু কমন এসেছে</p>
              </div>
            </div>

            <div className="relative group rounded-3xl p-[2px] bg-gradient-to-b from-blue-100 to-transparent hover:from-[#1e3a8a] transition-all duration-500">
              <div className="h-full bg-white rounded-[22px] p-8 flex flex-col items-center text-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] group-hover:shadow-[0_10px_30px_rgba(30,58,138,0.12)] transition-shadow">
                <div className="w-16 h-16 rounded-full bg-blue-50 text-[#1e3a8a] flex items-center justify-center mb-6 border-2 border-blue-100 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.971z" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-700 mb-2">জুডিসিয়ারি এমসিকিউ</h3>
                <div className="flex items-baseline gap-1 my-3">
                  <span className="text-5xl font-black text-[#1e3a8a]">৭০</span>
                  <span className="text-3xl font-bold text-blue-500">+</span>
                </div>
                <p className="text-sm font-bold text-slate-500 bg-slate-50 w-full py-2 rounded-lg border border-slate-100">প্রশ্ন কমন এসেছে</p>
              </div>
            </div>

            <div className="relative group rounded-3xl p-[2px] bg-gradient-to-b from-[#fbbf24] to-[#1e3a8a] transform lg:-translate-y-4 transition-transform duration-500 mt-6 md:mt-0">
              <div className="h-full bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] rounded-[22px] p-8 flex flex-col items-center text-center shadow-xl">
                <div className="w-16 h-16 rounded-full bg-white/10 text-white flex items-center justify-center mb-6 border-2 border-white/20 backdrop-blur-sm group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                </div>
                <h3 className="text-lg font-bold text-blue-100 mb-2">জুডিসিয়ারি লিখিত</h3>
                <div className="flex items-baseline gap-1 my-3">
                  <span className="text-5xl font-black text-white">৮০</span>
                  <span className="text-3xl font-bold text-[#fbbf24]">%</span>
                </div>
                <p className="text-sm font-bold text-white bg-white/10 backdrop-blur-sm border border-white/10 w-full py-2 rounded-lg">অসাধারণ সাফল্য</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Features Section */}
      <section id="features" className="py-24 bg-slate-50 max-w-7xl mx-auto px-6 rounded-[3rem] my-10 border border-slate-200 scroll-mt-20">
        <h2 className="text-3xl md:text-4xl font-bold text-[#1e3a8a] mb-16 text-center">আমাদের ফিচারসমূহ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-[#1e3a8a]"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, title: 'লাইভ মডেল টেস্ট', desc: 'টাইমার এবং নেগেটিভ মার্কিং সহ রিয়েল টাইম পরীক্ষার অভিজ্ঞতা।' },
            { icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-[#1e3a8a]"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" /></svg>, title: 'বিগত সালের প্রশ্ন', desc: 'বার কাউন্সিল ও বিজেএস পরীক্ষার পুরনো প্রশ্নের ব্যাখ্যামূলক সমাধান।' },
            { icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-[#1e3a8a]"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.971z" /></svg>, title: 'লিখিত ও ভাইবা গাইড', desc: 'সম্মানিত আদালত প্রাঙ্গণে নিজেকে প্রস্তুত করতে স্পেশাল গাইডলাইন।' },
            { icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-[#1e3a8a]"><path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" /></svg>, title: 'গুরুত্বপূর্ণ প্রশ্ন সেভ রাখা', desc: 'পরীক্ষা দেওয়ার সময় বা পড়ার সময় যেকোনো গুরুত্বপূর্ণ প্রশ্ন সেভ করে রাখার সুবিধা।' },
            { icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-[#1e3a8a]"><path strokeLinecap="round" strokeLinejoin="round" d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125v-9M10.125 2.25h.375a9 9 0 019 9v.375M10.125 2.25A3.375 3.375 0 0113.5 5.625v1.5c0 .621.504 1.125 1.125 1.125h1.5a3.375 3.375 0 013.375 3.375M9 15l2.25 2.25L15 12" /></svg>, title: 'ওএমআর সিস্টেমে পরীক্ষা', desc: 'বাস্তব পরীক্ষার মত ওএমআর (OMR) শিট পূরণ করে মডেল টেস্ট দেওয়ার বিশেষ ফিচার।' },
            { icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-[#1e3a8a]"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-2.25c-.621 0-1.125.504-1.125 1.125v3.375m9 0M9 15.375V12.75c0-.621-.504-1.125-1.125-1.125H5.625c-.621 0-1.125.504-1.125 1.125v2.625m9-2.625V8.25c0-.621-.504-1.125-1.125-1.125h-2.25C11.625 7.125 11.125 7.629 11.125 8.25v4.5m0-4.5V3.375c0-.621-.504-1.125-1.125-1.125h-2.25C7.125 2.25 6.625 2.754 6.625 3.375v4.5M18 10.5h1.875c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H18v3.75z" /></svg>, title: 'লিডারবোর্ড', desc: 'হাজারো পরীক্ষার্থীর মধ্যে আপনার অবস্থান কোথায় তা দেখার সুযোগ।' },
          ].map((feature, idx) => (
            <div key={idx} className="p-8 bg-white rounded-2xl shadow-sm border border-slate-200 hover:border-[#1e3a8a] hover:shadow-lg transition-all duration-300">
              <div className="mb-4">{feature.icon}</div>
              <h3 className="mb-3 text-xl font-bold text-[#1e3a8a]">{feature.title}</h3>
              <p className="text-slate-600 leading-relaxed font-medium">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. How to Use Section (Steps) */}
      <section className="bg-white py-24">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-[#1e3a8a] mb-20">যেভাবে ব্যবহার করবেন</h2>
          <div className="flex flex-col md:flex-row justify-center items-center gap-12 relative">
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-1 bg-blue-100 -z-10 transform -translate-y-1/2"></div>
            
            <div className="bg-white border border-blue-100 shadow-[0_10px_30px_rgba(0,0,0,0.06)] p-8 rounded-3xl w-full md:w-1/3 z-10 relative">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-[#1e3a8a] text-white font-black text-2xl rounded-full flex items-center justify-center border-4 border-white shadow-md">১</div>
              <h3 className="text-xl font-bold text-slate-800 mt-6 mb-3">অ্যাকাউন্ট খুলুন</h3>
              <p className="text-slate-600 font-medium">সম্পূর্ণ বিনামূল্যে আপনার ইমেইল দিয়ে রেজিস্ট্রেশন করে ফেলুন。</p>
            </div>

            <div className="bg-white border border-blue-100 shadow-[0_10px_30px_rgba(0,0,0,0.06)] p-8 rounded-3xl w-full md:w-1/3 z-10 relative">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-[#1e3a8a] text-white font-black text-2xl rounded-full flex items-center justify-center border-4 border-white shadow-md">২</div>
              <h3 className="text-xl font-bold text-slate-800 mt-6 mb-3">পরীক্ষা নির্বাচন করুন</h3>
              <p className="text-slate-600 font-medium">আপনার প্রয়োজনীয় ক্যাটাগরি সিলেক্ট করুন।</p>
            </div>

            <div className="bg-white border border-blue-100 shadow-[0_10px_30px_rgba(0,0,0,0.06)] p-8 rounded-3xl w-full md:w-1/3 z-10 relative">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 bg-[#1e3a8a] text-white font-black text-2xl rounded-full flex items-center justify-center border-4 border-white shadow-md">৩</div>
              <h3 className="text-xl font-bold text-slate-800 mt-6 mb-3">নিজেকে যাচাই করুন</h3>
              <p className="text-slate-600 font-medium">লাইভ পরীক্ষা দিয়ে সাথে সাথেই ফলাফল ও ব্যাখ্যা দেখে নিন।</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- 7. APP DOWNLOAD SECTION --- */}
      <section id="app-download" className="relative bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#0f172a] py-24 overflow-hidden border-t-4 border-[#fbbf24] scroll-mt-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] md:w-[600px] md:h-[600px] bg-[#fbbf24] rounded-full blur-[200px] opacity-20 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-center gap-16 relative z-10">
          <div className="flex-1 text-center lg:text-left order-2 lg:order-1">
            <div className="inline-block px-4 py-1.5 mb-6 text-sm font-bold tracking-widest text-[#fbbf24] bg-white/10 border border-white/20 rounded-full">
              অফিশিয়াল অ্যান্ড্রয়েড অ্যাপ
            </div>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight font-sans">
              প্রস্তুতি এখন <br/>
              <span className="text-[#fbbf24]">আপনার হাতের মুঠোয়!</span>
            </h2>
            <p className="text-blue-100 text-lg md:text-xl mb-10 max-w-xl mx-auto lg:mx-0 font-medium leading-relaxed">
              ল্যাপটপ বা ব্রাউজারের ঝামেলা ছাড়াই এখন যেকোনো জায়গায়, যেকোনো সময় পরীক্ষা দিতে আজই ডাউনলোড করুন লেক্সাম-এর অফিশিয়াল অ্যাপ।
            </p>
            
            <ul className="text-blue-100 space-y-4 mb-10 text-left max-w-sm mx-auto lg:mx-0 font-bold text-base md:text-lg">
              <li className="flex items-center gap-3"><span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#fbbf24] text-[#1e3a8a] text-xs">✓</span> চমৎকার ইউজার ইন্টারফেস</li>
              <li className="flex items-center gap-3"><span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#fbbf24] text-[#1e3a8a] text-xs">✓</span> ইনস্ট্যান্ট পুশ নোটিফিকেশন সুবিধা</li>
              <li className="flex items-center gap-3"><span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#fbbf24] text-[#1e3a8a] text-xs">✓</span> সুপার ফাস্ট এবং স্মুথ পারফরম্যান্স</li>
            </ul>

            <div className="flex justify-center lg:justify-start">
              <a href="/LexamGo.apk" download className="flex items-center justify-center gap-4 bg-[#fbbf24] text-[#1e3a8a] px-8 py-4 rounded-2xl font-black text-lg md:text-xl hover:scale-105 hover:bg-white transition-all shadow-[0_10px_30px_rgba(251,191,36,0.25)] border-2 border-transparent hover:border-[#fbbf24] group">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 group-hover:animate-bounce">
                  <path d="M12 1.5c-5.798 0-10.5 4.702-10.5 10.5s4.702 10.5 10.5 10.5 10.5-4.702 10.5-10.5S17.798 1.5 12 1.5zM15.546 15.029h-7.092c-.378 0-.685-.306-.685-.685v-7.091c0-.378.307-.685.685-.685h7.092c.378 0 .685.307.685.685v7.091c0 .379-.307.685-.685.685zm-4.223-1.89h1.354v-3.32h1.493L12 7.15l-2.17 2.669h1.493v3.32z"/>
                </svg>
                <div className="text-left leading-tight font-sans">
                  <div className="text-[10px] uppercase tracking-widest text-[#1e3a8a]/70">Download App</div>
                  <div className="tracking-wide">LexamGo.APK</div>
                </div>
              </a>
            </div>
          </div>

          {/* Right: Mobile Mockup */}
          <div className="flex-1 flex justify-center lg:justify-end order-1 lg:order-2 w-full">
            <div className="relative w-[280px] md:w-[320px] h-[580px] md:h-[650px] bg-slate-900 border-[12px] border-slate-800 rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden transform rotate-2 hover:rotate-0 transition-transform duration-500">
              <div className="absolute top-0 inset-x-0 h-7 bg-slate-800 w-40 mx-auto rounded-b-3xl z-20 flex justify-center items-end pb-1.5">
                <div className="w-12 h-1.5 bg-slate-900 rounded-full"></div>
              </div>
              <div className="flex-1 bg-white flex flex-col relative z-10">
                <div className="bg-[#1e3a8a] pt-12 pb-6 px-6 text-center rounded-b-[2.5rem] shadow-md relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-xl"></div>
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg border-4 border-blue-400/30">
                    <span className="text-[#1e3a8a] font-black text-2xl font-sans">L<span className="text-[#fbbf24]">G</span></span>
                  </div>
                  <h3 className="text-white font-black text-2xl font-sans">Lexam<span className="text-[#fbbf24]">Go</span></h3>
                  <p className="text-blue-200 text-sm font-bold mt-1">Smart Legal Prep</p>
                </div>
                <div className="p-6 flex-1 bg-slate-50 flex flex-col gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center text-xl font-bold">১</div>
                    <div>
                      <div className="h-4 w-32 bg-slate-200 rounded mb-2"></div>
                      <div className="h-3 w-20 bg-slate-100 rounded"></div>
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center text-xl font-bold">২</div>
                    <div>
                      <div className="h-4 w-28 bg-slate-200 rounded mb-2"></div>
                      <div className="h-3 w-24 bg-slate-100 rounded"></div>
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 opacity-50">
                    <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-xl flex items-center justify-center text-xl font-bold">৩</div>
                    <div>
                      <div className="h-4 w-32 bg-slate-200 rounded mb-2"></div>
                      <div className="h-3 w-16 bg-slate-100 rounded"></div>
                    </div>
                  </div>
                </div>
                <div className="p-6 bg-white border-t border-slate-100">
                  <div className="w-full py-4 bg-[#1e3a8a] rounded-xl flex justify-center items-center">
                    <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. SMART PRICING SECTION */}
      <section id="pricing" className="bg-slate-50 py-24 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-black text-[#1e3a8a] mb-4">আমাদের সাবস্ক্রিপশন প্ল্যান</h2>
            <p className="text-slate-600 text-lg font-medium max-w-2xl mx-auto">আপনার প্রয়োজন অনুযায়ী ক্যাটাগরি ও প্রস্তুতি নির্বাচন করে সঠিক প্যাকেজটি বেছে নিন</p>
          </div>

          <div className="max-w-3xl mx-auto mb-16 space-y-6">
            <div className="flex justify-center">
              <div className="bg-white p-2 rounded-full border border-slate-200 shadow-sm flex gap-2 w-full max-w-sm">
                <button 
                  onClick={() => setPricingCategory('bar_council')} 
                  className={`flex-1 py-3 rounded-full font-black text-sm transition-all ${pricingCategory === 'bar_council' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  বার কাউন্সিল
                </button>
                <button 
                  onClick={() => setPricingCategory('bjs')} 
                  className={`flex-1 py-3 rounded-full font-black text-sm transition-all ${pricingCategory === 'bjs' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  বিজেএস (BJS)
                </button>
              </div>
            </div>

            <div className="flex justify-center gap-3 md:gap-6 flex-wrap">
              <button 
                onClick={() => setPricingType('mcq')} 
                className={`px-6 py-2.5 rounded-xl font-bold border-2 transition-all ${pricingType === 'mcq' ? 'border-[#fbbf24] bg-[#fbbf24]/10 text-[#1e3a8a]' : 'border-slate-200 bg-white text-slate-500 hover:border-blue-200'}`}
              >
                এমসিকিউ (MCQ)
              </button>
              <button 
                onClick={() => setPricingType('written')} 
                className={`px-6 py-2.5 rounded-xl font-bold border-2 transition-all ${pricingType === 'written' ? 'border-[#fbbf24] bg-[#fbbf24]/10 text-[#1e3a8a]' : 'border-slate-200 bg-white text-slate-500 hover:border-blue-200'}`}
              >
                লিখিত পরীক্ষা
              </button>
              <button 
                onClick={() => setPricingType('viva')} 
                className={`px-6 py-2.5 rounded-xl font-bold border-2 transition-all ${pricingType === 'viva' ? 'border-[#fbbf24] bg-[#fbbf24]/10 text-[#1e3a8a]' : 'border-slate-200 bg-white text-slate-500 hover:border-blue-200'}`}
              >
                ভাইবা প্রস্তুতি
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 justify-center max-w-5xl mx-auto">
            {pricingPlans[pricingCategory][pricingType].map((plan) => (
              <div key={plan.id} className={`bg-white rounded-[2rem] border-2 transition-all duration-300 flex flex-col relative ${plan.popular ? 'border-[#fbbf24] shadow-[0_20px_40px_rgba(251,191,36,0.15)] lg:-translate-y-4' : 'border-slate-100 shadow-lg hover:border-blue-200 hover:-translate-y-2'}`}>
                
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-[#fbbf24] text-[#1e3a8a] px-6 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-md">
                    জনপ্রিয় পছন্দ
                  </div>
                )}
                
                <div className={`p-8 border-b ${plan.popular ? 'bg-gradient-to-b from-amber-50 to-white border-amber-100 rounded-t-[2rem]' : 'border-slate-100'}`}>
                  <h3 className="text-xl font-bold text-slate-700 mb-2">{plan.name}</h3>
                  <div className="text-[#1e3a8a] font-black text-4xl mb-2">
                    {toBn(plan.price)} ৳
                  </div>
                  <p className="text-sm font-bold text-slate-400 bg-slate-100 inline-block px-3 py-1 rounded-full">মেয়াদ: {plan.period}</p>
                </div>

                <div className="p-8 flex-1 flex flex-col">
                  <ul className="space-y-4 text-sm font-semibold flex-1 mb-8">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className={`flex gap-3 leading-snug ${feature.included ? 'text-slate-700' : 'text-slate-400 opacity-60'}`}>
                        {feature.included ? (
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-green-500 shrink-0"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" /></svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-slate-300 shrink-0"><path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-1.72 6.97a.75.75 0 10-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 101.06 1.06L12 13.06l1.72 1.72a.75.75 0 101.06-1.06L13.06 12l1.72-1.72a.75.75 0 10-1.06-1.06L12 10.94l-1.72-1.72z" clipRule="evenodd" /></svg>
                        )}
                        <span>{feature.text}</span>
                      </li>
                    ))}
                  </ul>

                  {/* UPDATED LOGIC HERE: Only allow BC MCQ to open payment modal, otherwise show construction modal */}
                  <button 
  onClick={() => {
    if (pricingCategory === 'bar_council' && pricingType === 'mcq') {
      openPaymentModal(`বার কাউন্সিল - ${plan.name}`, plan.id, plan.price);
    } else {
      setIsConstructionModalOpen(true);
    }
  }} 
  className={`w-full py-4 rounded-xl font-black text-lg transition-all shadow-md hover:-translate-y-1 ${plan.popular ? 'bg-[#fbbf24] text-[#1e3a8a] hover:shadow-[0_10px_20px_rgba(251,191,36,0.3)]' : 'bg-[#1e3a8a] text-white hover:bg-blue-800'}`}
>
  প্যাকেজটি কিনুন
</button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center bg-blue-50 border border-blue-100 p-8 rounded-3xl max-w-4xl mx-auto">
             <h3 className="text-xl font-bold text-[#1e3a8a] mb-2">একাধিক প্যাকেজ নিতে চান?</h3>
             <p className="text-slate-600 font-medium">আপনি চাইলে বার কাউন্সিল ও বিজেএস এর এমসিকিউ, লিখিত কিংবা ভাইভার একাধিক প্যাকেজ একসাথে কিনতে পারবেন। একটি প্যাকেজ কিনলে অন্যটি বাতিল হবে না, বরং যুক্ত হবে! বর্তমানে শুধু বার কাউন্সিল এমসিকিউ প্লান ক্রয় করা যাবে। </p>
          </div>
        </div>
      </section>

      {/* 9. Contact Section */}
      <section id="contact" className="bg-[#1e3a8a] py-20 scroll-mt-20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-10">যেকোনো প্রয়োজনে যোগাযোগ করুন</h2>
          <div className="bg-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-around items-center gap-6">
            <div>
              <p className="text-slate-500 mb-1 text-sm font-bold">ইমেইল ঠিকানা</p>
              <p className="text-[#1e3a8a] font-bold text-lg">lexamgo.bd@gmail.com</p>
            </div>
            <div className="hidden md:block w-[1px] h-12 bg-slate-200"></div>
            <div>
              <p className="text-slate-500 mb-1 text-sm font-bold">হোয়াটসঅ্যাপ নম্বর</p>
              <p className="text-[#1e3a8a] font-bold text-lg">+880 9696-790279</p>
            </div>
            <div className="hidden md:block w-[1px] h-12 bg-slate-200"></div>
            <div>
              <p className="text-slate-500 mb-1 text-sm font-bold">অফিস</p>
              <p className="text-[#1e3a8a] font-bold text-lg">ঢাকা, বাংলাদেশ</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- UNDER CONSTRUCTION MODAL --- */}
      {isConstructionModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6 bg-[#0f172a]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl border-t-4 border-[#fbbf24] font-solaimanlipi">
            <div className="w-20 h-20 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto text-4xl mb-4 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[#1e3a8a] mb-4">দুঃখিত!</h3>
            <p className="text-slate-600 text-xl font-semibold leading-relaxed mb-8">
              কাজ চলমান। এখন বিক্রয় হচ্ছে না।
            </p>
            <button 
              onClick={() => setIsConstructionModalOpen(false)} 
              className="w-full py-3 bg-[#1e3a8a] text-white rounded-xl font-bold hover:bg-blue-800 transition-colors shadow-md text-lg"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      )}

      {/* --- PAYMENT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#0f172a]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h2 className="text-xl sm:text-2xl font-bold text-[#1e3a8a]">পেমেন্ট কনফার্মেশন</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500 text-3xl font-bold leading-none">&times;</button>
            </div>
            <div className="p-5 sm:p-8 overflow-y-auto custom-scrollbar">
              {!message ? (
                <>
                  <div className="mb-6 sm:mb-8 text-center">
                    <p className="text-slate-600 text-base sm:text-lg mb-4">নির্বাচিত প্ল্যান: <strong className="text-[#1e3a8a] text-xl">{selectedPlan?.name}</strong></p>
                    <div className="text-slate-700 text-xs sm:text-sm leading-relaxed bg-blue-50 border border-blue-100 p-4 rounded-xl text-left space-y-2 font-medium">
                      <p>১. আপনার বিকাশ (bKash) অ্যাপ থেকে <strong className="text-blue-700">Payment (পেমেন্ট)</strong> অপশন ব্যবহার করে নিচের নম্বরে <strong className="text-blue-700">{selectedPlan?.price} টাকা</strong> পাঠান। <span className="text-red-500 font-bold">(Send Money করবেন না)</span></p>
                      <p>২. পেমেন্ট সম্পন্ন হলে আপনার <strong className="text-blue-700">বিকাশ ট্রানজেকশন আইডি (TrxID)</strong> এবং <strong className="text-blue-700">টাকার পরিমাণ</strong> নিচের বক্সে সঠিকভাবে লিখে সাবমিট করুন।</p>
                    </div>
                  </div>
                  <div className="bg-[#1e3a8a] text-white text-center py-3 sm:py-4 rounded-xl font-black text-2xl sm:text-3xl mb-6 sm:mb-8 tracking-widest shadow-md">
                    01911008518
                  </div>
                  <form onSubmit={handlePaymentSubmit} className="space-y-4 sm:space-y-5">
                    <div>
                      <label className="text-slate-700 text-xs sm:text-sm font-bold mb-2 block">পাঠানো টাকার পরিমাণ (৳)</label>
                      <input 
                        type="number" required value={formData.amount}
                        onChange={(e) => setFormData({...formData, amount: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-3 sm:p-4 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-base sm:text-lg font-bold transition-all" 
                        placeholder="যেমন: ৬০০"
                      />
                    </div>
                    <div>
                      <label className="text-slate-700 text-xs sm:text-sm font-bold mb-2 block">বিকাশ ট্রানজেকশন আইডি (TrxID)</label>
                      <input 
                        type="text" required value={formData.trxId}
                        onChange={(e) => setFormData({...formData, trxId: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-3 sm:p-4 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-base sm:text-lg uppercase tracking-wider transition-all" 
                        placeholder="EX: 9A5XG7B..."
                      />
                    </div>
                    <button 
                      type="submit" disabled={loading}
                      className={`w-full py-3 sm:py-4 font-bold text-lg sm:text-xl rounded-xl transition-all mt-2 sm:mt-4 ${loading ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-[#fbbf24] text-[#1e3a8a] hover:scale-[1.02] shadow-md'}`}
                    >
                      {loading ? 'প্রক্রিয়াধীন...' : 'পেমেন্ট সাবমিট করুন'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6 sm:py-10">
                  {message.type === 'success' ? (
                    <>
                      <div className="w-20 h-20 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto text-4xl mb-4">✓</div>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#1e3a8a] mb-4">ধন্যবাদ!</h3>
                    </>
                  ) : (
                    <>
                      <div className="w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto text-4xl mb-4">✗</div>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#1e3a8a] mb-4">দুঃখিত!</h3>
                    </>
                  )}
                  <p className="text-slate-600 text-sm sm:text-base font-medium leading-relaxed">{message.text}</p>
                  <button onClick={() => setIsModalOpen(false)} className="mt-8 sm:mt-10 px-6 sm:px-10 py-3 bg-[#1e3a8a] text-white rounded-xl font-bold hover:bg-[#1d4ed8] transition-colors shadow-md">ক্লোজ করুন</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 10. FOOTER */}
      <footer className="bg-[#0f172a] pt-12 pb-6">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <div className="text-[#fbbf24] text-2xl font-bold tracking-wider mb-2 font-sans">
              লেক্সা<span className="text-white">ম</span>
            </div>
            <p className="text-slate-400 text-sm font-medium">আইন অঙ্গনে আপনার বিশ্বস্ত ডিজিটাল সঙ্গী।</p>
          </div>
          <div className="flex gap-6 text-sm text-slate-400 font-semibold">
            <Link href="#" className="hover:text-white transition-colors">শর্তাবলী</Link>
            <Link href="#" className="hover:text-white transition-colors">গোপনীয়তা</Link>
            <Link href="#contact" className="hover:text-white transition-colors">যোগাযোগ</Link>
          </div>
        </div>
        <div className="text-center text-slate-500 text-sm mt-10 font-medium">
          &copy; {new Date().getFullYear()} LexamGo. সর্বস্বত্ব সংরক্ষিত।
        </div>
      </footer>

      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/8801911008518"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-[60] bg-[#25D366] text-white p-4 rounded-full shadow-[0_4px_15px_rgba(37,211,102,0.4)] hover:scale-110 transition-transform flex items-center justify-center group"
        aria-label="Chat on WhatsApp"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" viewBox="0 0 16 16">
          <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
        </svg>
      </a>

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css');
        @import url('https://fonts.maateen.me/solaiman-lipi/font.css');
        
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .font-solaimanlipi { font-family: 'SolaimanLipi', sans-serif !important; }
        
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #1e3a8a; }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        html { scroll-behavior: smooth; }
      `}} />
    </div>
  );
}
