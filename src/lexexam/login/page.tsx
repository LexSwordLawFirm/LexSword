'use client';
import { useState, useEffect } from 'react';
import Link from '@/compat/next-link';

// Supabase may return an empty body (or a non-JSON proxy error). Read it safely
// so the login screen can show a useful message instead of a JSON parse exception.
async function readApiResponse(response: Response) {
  const raw = await response.text();
  if (!raw || !raw.trim()) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '', phone: '', district: '', email: '', password: '', confirmPassword: ''
  });

  // --- NEW: Modals States ---
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const [resetToken, setResetToken] = useState('');
  const [resetPasswordStr, setResetPasswordStr] = useState('');
  const [resetConfirmStr, setResetConfirmStr] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
  const rawKey = import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '';
  const supabaseUrl = rawUrl.trim().replace(/\/$/, '');
  const anonKey = rawKey.trim();

  // --- NEW: Check for Password Recovery Hash in URL ---
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes('type=recovery')) {
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      if (accessToken) {
        setResetToken(accessToken);
        setShowResetModal(true);
      }
    }
  }, []);

  // Auto-Login Check
  useEffect(() => {
    const token = localStorage.getItem('lexamgo_token');
    const role = localStorage.getItem('lexamgo_role');
    if (token && !showResetModal) {
      window.location.href = role === 'admin' ? '/lexexam/admin' : '/lexexam/dashboard';
    }
  }, [showResetModal]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const generateSessionToken = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (!supabaseUrl || !anonKey || supabaseUrl.includes('YOUR_PROJECT')) {
        throw new Error('LexExam Supabase configuration পাওয়া যায়নি। Vercel → Settings → Environment Variables-এ VITE_LEXAM_SUPABASE_URL এবং VITE_LEXAM_SUPABASE_ANON_KEY যাচাই করুন।');
      }
      if (isLogin) {
        // --- Login ---
        const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'apikey': anonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: formData.email, password: formData.password })
        });
        
        const data = await readApiResponse(response);
        if (!response.ok) {
          throw new Error(data?.error_description || data?.msg || data?.message || (response.status === 400 || response.status === 401 ? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' : `লগইন সার্ভার থেকে সঠিক উত্তর পাওয়া যায়নি (HTTP ${response.status})। Supabase URL ও API Key যাচাই করুন।`));
        }
        if (!data?.access_token || !data?.user?.id) {
          throw new Error('Supabase লগইন থেকে অসম্পূর্ণ উত্তর এসেছে। Vercel-এর LexExam Supabase URL ও Anon Key সঠিক আছে কি না যাচাই করুন।');
        }
        
        const accessToken = data.access_token;
        const refreshToken = data.refresh_token; 
        const userId = data.user.id;
        const sessionToken = generateSessionToken();

        // Check Admin Status & Update Session
        const profileRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}&select=is_admin`, {
          headers: { 'apikey': anonKey, 'Authorization': `Bearer ${accessToken}` }
        });
        const profileData = await readApiResponse(profileRes);
        const isAdmin = profileRes.ok && Array.isArray(profileData) && profileData.length > 0 && profileData[0].is_admin === true;

        // Update Session Token in DB (Secure RPC Call)
        await fetch(`${supabaseUrl}/rest/v1/rpc/update_my_session`, {
          method: 'POST',
          headers: { 'apikey': anonKey, 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ new_session: sessionToken })
        });

        localStorage.setItem('lexamgo_token', accessToken);
        localStorage.setItem('lexamgo_refresh_token', refreshToken); 
        localStorage.setItem('lexamgo_session', sessionToken);
        localStorage.setItem('lexamgo_userid', userId);
        localStorage.setItem('lexamgo_role', isAdmin ? 'admin' : 'user');

        setMessage({ type: 'success', text: isAdmin ? 'অ্যাডমিন প্যানেলে নেওয়া হচ্ছে...' : 'লগইন সফল! ড্যাশবোর্ডে নেওয়া হচ্ছে...' });
        setTimeout(() => window.location.href = isAdmin ? '/lexexam/admin' : '/lexexam/dashboard', 1000);

      } else {
        // --- Sign Up ---
        if (formData.password !== formData.confirmPassword) throw new Error('পাসওয়ার্ড মিলছে না!');
        if (formData.password.length < 6) throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');

        // ফিক্স: redirect_to লিংকের সাথে প্যারামিটার হিসেবে দেওয়া হলো
        const response = await fetch(`${supabaseUrl}/auth/v1/signup?redirect_to=${encodeURIComponent(window.location.origin + '/lexexam/login')}`, {
          method: 'POST',
          headers: { 'apikey': anonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email, 
            password: formData.password,
            data: { full_name: formData.fullName, phone: formData.phone, district: formData.district }
          })
        });

        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || 'অ্যাকাউন্ট তৈরি করা যাচ্ছে না। Supabase Auth configuration যাচাই করুন।');
        
        // Show Custom Verify Modal Instead of just text
        setShowVerifyModal(true);
        setIsLogin(true);
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotMessage(null);
    try {
      // এখানে redirectTo যুক্ত করা হয়েছে
      // ফিক্স: redirect_to লিংকের সাথে প্যারামিটার হিসেবে দেওয়া হলো
      const response = await fetch(`${supabaseUrl}/auth/v1/recover?redirect_to=${encodeURIComponent(window.location.origin + '/lexexam/login')}`, {
        method: 'POST',
        headers: { 'apikey': anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      
      if (!response.ok) throw new Error('ইমেইল পাঠানো সম্ভব হয়নি। ঠিকানাটি সঠিক কি না যাচাই করুন।');
      setForgotMessage({ type: 'success', text: 'পাসওয়ার্ড রিসেট লিংক সফলভাবে পাঠানো হয়েছে! আপনার ইনবক্স বা স্প্যাম (Spam) ফোল্ডার চেক করুন।' });
    } catch (error: any) {
      setForgotMessage({ type: 'error', text: error.message });
    } finally {
      setForgotLoading(false);
    }
  };

  // --- NEW: Handle Reset Password Submission ---
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setResetMessage(null);
    
    if (resetPasswordStr !== resetConfirmStr) {
      setResetMessage({ type: 'error', text: 'পাসওয়ার্ড দুটি মিলছে না!' });
      setResetLoading(false);
      return;
    }
    if (resetPasswordStr.length < 6) {
      setResetMessage({ type: 'error', text: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      setResetLoading(false);
      return;
    }

    try {
      const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${resetToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: resetPasswordStr })
      });
      
      if (!response.ok) throw new Error('পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে। লিংকটির মেয়াদ শেষ হয়ে থাকতে পারে।');
      
      setResetMessage({ type: 'success', text: 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! ২ সেকেন্ড পর লগইন পেজে নেওয়া হচ্ছে...' });
      
      setTimeout(() => {
        setShowResetModal(false);
        window.location.hash = ''; // Clear the hash
        setIsLogin(true);
        setFormData({ ...formData, email: '' }); // Reset email to force re-login
      }, 2500);

    } catch (error: any) {
      setResetMessage({ type: 'error', text: error.message });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-4 md:p-6 font-kalpurush relative overflow-hidden">
      
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-300 rounded-full blur-[120px] opacity-30 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-indigo-300 rounded-full blur-[120px] opacity-20 pointer-events-none"></div>

      {/* Main Container */}
      <div className="w-full max-w-5xl flex flex-col lg:flex-row bg-white rounded-[2rem] md:rounded-[3rem] shadow-[0_20px_60px_-15px_rgba(30,58,138,0.15)] overflow-hidden z-10 border border-slate-100">
        
        {/* Left Side: Royal Blue Branding Panel */}
        <div className="lg:w-2/5 bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] p-8 md:p-12 flex flex-col justify-between relative overflow-hidden text-center lg:text-left">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-2 text-blue-200 hover:text-white transition-colors text-sm font-bold bg-blue-900/30 px-4 py-2 rounded-full border border-blue-800/50 backdrop-blur-sm mb-6 lg:mb-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              হোমপেজ
            </Link>
          </div>

          <div className="relative z-10 my-8 lg:my-auto">
            <div className="w-20 h-20 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 flex items-center justify-center mx-auto lg:mx-0 mb-6 shadow-xl">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-white">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.971z" />
              </svg>
            </div>
            <h1 className="text-[#fbbf24] text-4xl md:text-5xl font-black tracking-wider mb-4 font-sans drop-shadow-md">
              Lexam<span className="text-white">Go</span>
            </h1>
            <p className="text-blue-100 text-base md:text-lg font-medium leading-relaxed max-w-sm mx-auto lg:mx-0">
              বাংলাদেশ বার কাউন্সিল ও জুডিসিয়াল সার্ভিস (BJS) প্রস্তুতির সেরা ডিজিটাল প্ল্যাটফর্ম।
            </p>
          </div>
          
          <div className="relative z-10 hidden lg:block">
            <p className="text-blue-300 text-sm font-medium">© {new Date().getFullYear()} LexamGo. সর্বস্বত্ব সংরক্ষিত।</p>
          </div>
        </div>

        {/* Right Side: Form Panel */}
        <div className="lg:w-3/5 p-8 md:p-14 bg-white relative">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 pb-6 border-b border-slate-100 gap-4">
            <h2 className="text-3xl md:text-4xl font-black text-[#1e3a8a] leading-tight">
              {isLogin ? 'স্বাগতম!' : 'অ্যাকাউন্ট খুলুন'}
              <span className="block text-base font-bold text-slate-500 mt-2">
                {isLogin ? 'আপনার অ্যাকাউন্টে লগইন করুন' : 'বিনামূল্যে রেজিস্ট্রেশন সম্পন্ন করুন'}
              </span>
            </h2>
            
            <button 
              type="button"
              onClick={() => { setIsLogin(!isLogin); setMessage(null); setFormData({fullName: '', phone: '', district: '', email: '', password: '', confirmPassword: ''}); }} 
              className="text-sm font-bold bg-blue-50 text-blue-700 px-5 py-2.5 rounded-full border border-blue-100 hover:bg-blue-100 hover:border-blue-300 transition-all shrink-0"
            >
              {isLogin ? 'নতুন অ্যাকাউন্ট খুলুন' : 'লগইন করুন'}
            </button>
          </div>

          {message && (
            <div className={`p-5 rounded-2xl mb-8 text-sm font-bold border flex items-start gap-3 ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-600'}`}>
              <span className="text-lg leading-none">{message.type === 'success' ? '✓' : '⚠️'}</span>
              <p>{message.text}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="text-slate-600 text-sm font-bold mb-2 block">পুরো নাম <span className="text-red-500">*</span></label>
                    <input type="text" name="fullName" required value={formData.fullName} onChange={handleChange} placeholder="আপনার নাম লিখুন" className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" />
                  </div>
                  <div>
                    <label className="text-slate-600 text-sm font-bold mb-2 block">মোবাইল নম্বর <span className="text-red-500">*</span></label>
                    <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} placeholder="01XXX-XXXXXX" className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" />
                  </div>
                </div>
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">জেলা <span className="text-red-500">*</span></label>
                  <input type="text" name="district" required value={formData.district} onChange={handleChange} placeholder="আপনার জেলার নাম" className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" />
                </div>
              </>
            )}

            <div>
              <label className="text-slate-600 text-sm font-bold mb-2 block">ইমেইল ঠিকানা <span className="text-red-500">*</span></label>
              <input type="email" name="email" required value={formData.email} onChange={handleChange} placeholder="example@gmail.com" className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" />
            </div>

            {isLogin ? (
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-slate-600 text-sm font-bold block">পাসওয়ার্ড <span className="text-red-500">*</span></label>
                  <button 
                    type="button" 
                    onClick={() => {
                      setForgotEmail(formData.email); // Pre-fill if typed
                      setShowForgotModal(true);
                      setForgotMessage(null);
                    }} 
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                </div>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    name="password" 
                    required 
                    value={formData.password} 
                    onChange={handleChange} 
                    placeholder="••••••••" 
                    className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 pr-12 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" 
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1e3a8a] transition-colors">
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">পাসওয়ার্ড <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input 
                      type={showPassword ? "text" : "password"} 
                      name="password" 
                      required minLength={6} 
                      value={formData.password} 
                      onChange={handleChange} 
                      placeholder="কমপক্ষে ৬ অক্ষর" 
                      className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 pr-12 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" 
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1e3a8a] transition-colors">
                      {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">কনফার্ম পাসওয়ার্ড <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input 
                      type={showConfirmPassword ? "text" : "password"} 
                      name="confirmPassword" 
                      required minLength={6} 
                      value={formData.confirmPassword} 
                      onChange={handleChange} 
                      placeholder="পুনরায় লিখুন" 
                      className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 pr-12 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-medium transition-all" 
                    />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1e3a8a] transition-colors">
                      {showConfirmPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading} 
              className={`w-full py-4 mt-8 rounded-xl font-black text-lg md:text-xl transition-all shadow-[0_10px_20px_rgba(30,58,138,0.15)] flex justify-center items-center gap-3 ${loading ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-[#fbbf24] text-[#1e3a8a] hover:bg-yellow-400 hover:-translate-y-1'}`}
            >
              {loading ? (
                <>
                  <div className="w-6 h-6 border-4 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                  অপেক্ষা করুন...
                </>
              ) : (
                isLogin ? (
                  <>
                    লগইন করুন
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" /></svg>
                  </>
                ) : (
                  <>
                    সাইন আপ করুন
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.66-1.548c0 .604.094 1.196.27 1.76M4 19.235A4.5 4.5 0 008.5 23.735h7.5" /></svg>
                  </>
                )
              )}
            </button>
          </form>

        </div>
      </div>
      
      {/* --- Custom Modal: Email Verification Notification --- */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1e3a8a]/90 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-10 max-w-md w-full text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-[#fbbf24]"></div>
            <div className="w-20 h-20 bg-blue-50 text-[#1e3a8a] rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
            </div>
            <h2 className="text-2xl font-black text-[#1e3a8a] mb-4">ইমেইল ভেরিফাই করুন!</h2>
            <p className="text-slate-600 font-medium leading-relaxed mb-8">
              আপনার অ্যাকাউন্টটি সফলভাবে তৈরি হয়েছে। অনুগ্রহ করে আপনার <strong>{formData.email}</strong> ইনবক্সে গিয়ে ভেরিফিকেশন লিংকে ক্লিক করে অ্যাকাউন্টটি সক্রিয় করুন।
            </p>
            <button onClick={() => setShowVerifyModal(false)} className="w-full py-4 font-bold text-lg text-white bg-[#1e3a8a] rounded-xl hover:bg-blue-800 transition-colors shadow-md">
              লগইন পেজে যান
            </button>
          </div>
        </div>
      )}

      {/* --- Custom Modal: Forgot Password Request --- */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1e3a8a]/90 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-[#fbbf24]"></div>
            
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h2 className="text-xl font-black text-[#1e3a8a] flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                পাসওয়ার্ড রিকভারি
              </h2>
              <button onClick={() => setShowForgotModal(false)} className="text-slate-400 hover:text-red-500 font-bold text-2xl leading-none">&times;</button>
            </div>

            {forgotMessage && (
              <div className={`p-4 rounded-xl mb-6 text-sm font-bold border flex items-start gap-2 ${forgotMessage.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-600'}`}>
                <span className="text-lg leading-none">{forgotMessage.type === 'success' ? '✓' : '⚠️'}</span>
                <p>{forgotMessage.text}</p>
              </div>
            )}

            {!forgotMessage || forgotMessage.type === 'error' ? (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-6">
                <div>
                  <label className="text-slate-700 text-sm font-bold mb-2 block">আপনার অ্যাকাউন্টের ইমেইল ঠিকানা</label>
                  <input 
                    type="email" required value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} 
                    placeholder="example@gmail.com" 
                    className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 rounded-xl focus:bg-white focus:border-[#1e3a8a] outline-none font-medium transition-all" 
                  />
                </div>
                <button type="submit" disabled={forgotLoading} className={`w-full py-4 font-bold text-lg rounded-xl transition-all shadow-md ${forgotLoading ? 'bg-slate-300 text-slate-500' : 'bg-[#1e3a8a] text-white hover:bg-blue-800 hover:-translate-y-1'}`}>
                  {forgotLoading ? 'পাঠানো হচ্ছে...' : 'রিকভারি লিংক পাঠান'}
                </button>
              </form>
            ) : (
              <button onClick={() => setShowForgotModal(false)} className="w-full py-4 font-bold text-lg text-[#1e3a8a] bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors">
                বন্ধ করুন
              </button>
            )}
          </div>
        </div>
      )}

      {/* --- Custom Modal: Reset Password (Triggered by Email Link) --- */}
      {showResetModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#1e3a8a]/90 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-[#fbbf24]"></div>
            
            <h2 className="text-2xl font-black text-[#1e3a8a] mb-2 text-center border-b border-slate-100 pb-4">নতুন পাসওয়ার্ড সেট করুন</h2>
            <p className="text-slate-500 text-sm font-medium text-center mb-6">আপনার অ্যাকাউন্টের জন্য একটি শক্তিশালী নতুন পাসওয়ার্ড প্রদান করুন।</p>

            {resetMessage && (
              <div className={`p-4 rounded-xl mb-6 text-sm font-bold border flex items-start gap-2 ${resetMessage.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-600'}`}>
                <span className="text-lg leading-none">{resetMessage.type === 'success' ? '✓' : '⚠️'}</span>
                <p>{resetMessage.text}</p>
              </div>
            )}

            <form onSubmit={handleResetPasswordSubmit} className="space-y-6">
              <div>
                <label className="text-slate-700 text-sm font-bold mb-2 block">নতুন পাসওয়ার্ড <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} required minLength={6} 
                    value={resetPasswordStr} onChange={(e) => setResetPasswordStr(e.target.value)} 
                    placeholder="কমপক্ষে ৬ অক্ষর" 
                    className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 pr-12 rounded-xl focus:bg-white focus:border-[#1e3a8a] outline-none font-medium transition-all" 
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1e3a8a]">
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-slate-700 text-sm font-bold mb-2 block">পাসওয়ার্ড নিশ্চিত করুন <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input 
                    type={showConfirmPassword ? "text" : "password"} required minLength={6} 
                    value={resetConfirmStr} onChange={(e) => setResetConfirmStr(e.target.value)} 
                    placeholder="পুনরায় লিখুন" 
                    className="w-full bg-slate-50 border border-slate-200 text-[#1e3a8a] p-4 pr-12 rounded-xl focus:bg-white focus:border-[#1e3a8a] outline-none font-medium transition-all" 
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1e3a8a]">
                    {showConfirmPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    )}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={resetLoading} className={`w-full py-4 font-bold text-lg rounded-xl transition-all shadow-md ${resetLoading ? 'bg-slate-300 text-slate-500' : 'bg-[#fbbf24] text-[#1e3a8a] hover:bg-yellow-400 hover:-translate-y-1'}`}>
                {resetLoading ? 'পাসওয়ার্ড সেট করা হচ্ছে...' : 'পাসওয়ার্ড আপডেট করুন'}
              </button>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css'); 
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}} />
    </div>
  );
}
