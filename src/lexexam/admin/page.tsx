'use client';
import { useState, useEffect } from 'react';
import Link from '@/compat/next-link';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]); // NEW: সাবস্ক্রিপশন স্টেট
  const [loading, setLoading] = useState(true);
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // --- Category Selection State ---
  const [selectedCategory, setSelectedCategory] = useState<'bar_council' | 'bjs'>('bar_council');

  // --- Custom Modals State ---
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean, message: string, type: 'success' | 'error' | 'warning' }>({ isOpen: false, message: '', type: 'success' });
  const [paymentConfirmModal, setPaymentConfirmModal] = useState<{isOpen: boolean, id: string, action: 'approved' | 'rejected'}>({ isOpen: false, id: '', action: 'approved' });
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{isOpen: boolean, id: number | null}>({ isOpen: false, id: null });

  const showAlert = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setAlertModal({ isOpen: true, message, type });
  };

  const [subjectName, setSubjectName] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [theoryText, setTheoryText] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [uploading, setUploading] = useState(false);
  
  const [writtenGroup, setWrittenGroup] = useState('গ্রুপ-এ');
  const [writtenSubject, setWrittenSubject] = useState('');
  const [writtenBulkText, setWrittenBulkText] = useState('');
  const [writtenUploading, setWrittenUploading] = useState(false);

  const [existingSubjects, setExistingSubjects] = useState<string[]>([]);
  const [existingChapters, setExistingChapters] = useState<string[]>([]);
  
  // Edit User Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editSubs, setEditSubs] = useState<{ package_name: string, expiry_date: string }[]>([]); // NEW: আলাদা প্যাকেজ ও মেয়াদ

  // User Details Modal State
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedUserDetails, setSelectedUserDetails] = useState<any>(null);
  const [userSearchTerm, setUserSearchTerm] = useState('');

  const [liveSettings, setLiveSettings] = useState({ start_time: '', end_time: '', exam_type: 'full', question_count: 100 });
  const [savingSettings, setSavingSettings] = useState(false);

  // --- Question Management States ---
  const [allQuestions, setAllQuestions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false); 
  const [questionTypeFilter, setQuestionTypeFilter] = useState<'mcq' | 'written'>('mcq');
  
  const [filterSubject, setFilterSubject] = useState('');
  const [filterChapter, setFilterChapter] = useState('');

  const [commonYearModalOpen, setCommonYearModalOpen] = useState(false);
  const [selectedQuestionForCommon, setSelectedQuestionForCommon] = useState<any>(null);
  const [commonYearInput, setCommonYearInput] = useState('');

  // --- Edit Question States ---
  const [editQuestionModalOpen, setEditQuestionModalOpen] = useState(false);
  const [selectedQuestionForEdit, setSelectedQuestionForEdit] = useState<any>(null);
  
  const [editQText, setEditQText] = useState('');
  const [editQSubject, setEditQSubject] = useState('');
  const [editQChapter, setEditQChapter] = useState('');
  const [editQOptA, setEditQOptA] = useState('');
  const [editQOptB, setEditQOptB] = useState('');
  const [editQOptC, setEditQOptC] = useState('');
  const [editQOptD, setEditQOptD] = useState('');
  const [editQAns, setEditQAns] = useState('');
  const [editQExp, setEditQExp] = useState('');
  const [editWKeyPoints, setEditWKeyPoints] = useState('');
  const [editWAnswer, setEditWAnswer] = useState('');
  const [editWMarks, setEditWMarks] = useState('');

  const rawUrl = import.meta.env.VITE_LEXAM_SUPABASE_URL || '';
  const supabaseUrl = rawUrl.trim().replace(/\/$/, '');
  const anonKey = (import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '').trim();

  const getLocalDatetimeString = (utcDateStr: string) => {
    if (!utcDateStr) return '';
    const d = new Date(utcDateStr);
    const localD = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return localD.toISOString().slice(0, 16);
  };

  useEffect(() => { fetchRealData(); }, [selectedCategory]);

  const fetchRealData = async () => {
    try {
      const token = localStorage.getItem('lexamgo_token');
      if (!token) { window.location.href = '/lexexam/login'; return; }
      
      const fetchOptions: RequestInit = { 
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` },
        cache: 'reload' 
      };

      const usersRes = await fetch(`${supabaseUrl}/rest/v1/profiles?select=*`, fetchOptions);
      setUsers(await usersRes.json() || []);

      const payRes = await fetch(`${supabaseUrl}/rest/v1/payments?select=*&order=created_at.desc`, fetchOptions);
      setPayments(await payRes.json() || []);

      // NEW: ফেচ সাবস্ক্রিপশন ডাটা
      const subsRes = await fetch(`${supabaseUrl}/rest/v1/user_subscriptions?select=*`, fetchOptions);
      if(subsRes.ok) {
         setSubscriptions(await subsRes.json() || []);
      }

      const targetTable = selectedCategory === 'bar_council' ? 'questions' : 'bjs_questions';
      const metaRes = await fetch(`${supabaseUrl}/rest/v1/${targetTable}?select=subject,chapter&limit=2000`, fetchOptions);
      const metaData = await metaRes.json();
      if(Array.isArray(metaData)) {
        setExistingSubjects(Array.from(new Set(metaData.map(q => q.subject).filter(Boolean))) as string[]);
        setExistingChapters(Array.from(new Set(metaData.map(q => q.chapter).filter(Boolean))) as string[]);
      }

      const liveId = selectedCategory === 'bar_council' ? 1 : 2;
      const liveRes = await fetch(`${supabaseUrl}/rest/v1/live_exam_settings?id=eq.${liveId}`, fetchOptions);
      const liveData = await liveRes.json();
      if (liveData && liveData.length > 0) {
        setLiveSettings({
          start_time: getLocalDatetimeString(liveData[0].start_time),
          end_time: getLocalDatetimeString(liveData[0].end_time),
          exam_type: liveData[0].exam_type,
          question_count: liveData[0].question_count
        });
      } else {
        setLiveSettings({ start_time: '', end_time: '', exam_type: 'full', question_count: 100 });
      }
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const getTableName = () => {
    if (questionTypeFilter === 'mcq') {
      return selectedCategory === 'bar_council' ? 'questions' : 'bjs_questions';
    } else {
      return selectedCategory === 'bar_council' ? 'written_questions' : 'bjs_written_questions';
    }
  };

  const fetchFilteredQuestions = async (sub: string, chap: string, query: string = '') => {
    setIsSearching(true);
    try {
      const token = localStorage.getItem('lexamgo_token');
      const tableName = getTableName();
      
      let url = `${supabaseUrl}/rest/v1/${tableName}?select=*&limit=150`;
      if (sub) url += `&subject=eq.${encodeURIComponent(sub)}`;
      if (chap) url += `&chapter=eq.${encodeURIComponent(chap)}`;
      
      if (query.trim() !== '') {
        const words = query.trim().split(/\s+/);
        const conditions = words.map(word => `question.ilike.*${encodeURIComponent(word)}*`).join(',');
        url += `&and=(${conditions})`;
      }

      const res = await fetch(url, { headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setAllQuestions(Array.isArray(data) ? data : []);
    } catch (error) {
      showAlert('ডেটা লোড করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'manage-questions') {
      const delayDebounceFn = setTimeout(() => {
        if (filterSubject || filterChapter || searchQuery) {
          fetchFilteredQuestions(filterSubject, filterChapter, searchQuery);
        } else {
          setAllQuestions([]);
        }
      }, 300);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [searchQuery, filterSubject, filterChapter, questionTypeFilter, activeTab, selectedCategory]);

  const openUserDetails = async (user: any) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('lexamgo_token');
      const fetchOptions = { headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` } };
      
      const examRes = await fetch(`${supabaseUrl}/rest/v1/exam_results?user_id=eq.${user.id}`, fetchOptions);
      const exams = await examRes.json();
      
      const mistakeRes = await fetch(`${supabaseUrl}/rest/v1/user_mistakes?user_id=eq.${user.id}`, { ...fetchOptions, method: 'HEAD', headers: { ...fetchOptions.headers, 'Prefer': 'count=exact' }});
      const mistakeCount = mistakeRes.headers.get('content-range')?.split('/')[1] || '0';

      const leaderRes = await fetch(`${supabaseUrl}/rest/v1/exam_results?select=user_id,obtained_score,time_taken&order=obtained_score.desc,time_taken.asc`, fetchOptions);
      const leaders = await leaderRes.json();
      
      let rank = '-';
      if(Array.isArray(leaders)) {
        const uniqueUsers = new Map();
        leaders.forEach((item: any) => {
           if(!uniqueUsers.has(item.user_id) || uniqueUsers.get(item.user_id).score < item.obtained_score) {
               uniqueUsers.set(item.user_id, { user_id: item.user_id, score: item.obtained_score, time_taken: item.time_taken });
           }
        });
        const sorted = Array.from(uniqueUsers.values()).sort((a: any, b: any) => {
          if (b.score !== a.score) return b.score - a.score;
          return a.time_taken - b.time_taken;
        });
        const rankIndex = sorted.findIndex(l => l.user_id === user.id);
        if (rankIndex !== -1) rank = `${rankIndex + 1}/${sorted.length}`;
      }

      let totalScore = 0;
      if (Array.isArray(exams)) {
        totalScore = exams.reduce((acc, curr) => acc + curr.obtained_score, 0);
      }
      
      // ইউজারের সাবস্ক্রিপশন ফিল্টার করা
      const userSubs = subscriptions.filter(s => s.user_id === user.id);

      setSelectedUserDetails({
        ...user,
        totalExams: Array.isArray(exams) ? exams.length : 0,
        totalScore: totalScore.toFixed(2),
        totalMistakes: mistakeCount,
        leaderboardRank: rank,
        subs: userSubs
      });
      setDetailsModalOpen(true);
    } catch (e) {
      showAlert('ইউজারের তথ্য লোড করতে সমস্যা হয়েছে।', 'error');
    }
    setLoading(false);
  };

  const handleSaveCommonStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('lexamgo_token');
      const tableName = getTableName();
      
      const payload = {
        is_common: commonYearInput.trim() !== '',
        common_in_year: commonYearInput.trim() !== '' ? commonYearInput : null
      };

      await fetch(`${supabaseUrl}/rest/v1/${tableName}?id=eq.${selectedQuestionForCommon.id}`, {
        method: 'PATCH',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      showAlert('সফলভাবে কমন স্ট্যাটাস আপডেট করা হয়েছে!', 'success');
      setCommonYearModalOpen(false);
      fetchFilteredQuestions(filterSubject, filterChapter, searchQuery); 
    } catch (error) { showAlert('সমস্যা হয়েছে!', 'error'); }
  };

  const confirmDeleteQuestion = async () => {
    if (!deleteConfirmModal.id) return;
    try {
      const token = localStorage.getItem('lexamgo_token');
      const tableName = getTableName();
      
      await fetch(`${supabaseUrl}/rest/v1/${tableName}?id=eq.${deleteConfirmModal.id}`, {
        method: 'DELETE',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` }
      });
      
      setAllQuestions(prev => prev.filter(q => q.id !== deleteConfirmModal.id));
      showAlert('প্রশ্নটি সফলভাবে ডিলিট করা হয়েছে।', 'success');
    } catch (error) { 
      showAlert('ডিলিট করতে সমস্যা হয়েছে।', 'error'); 
    } finally {
      setDeleteConfirmModal({ isOpen: false, id: null });
    }
  };

  const openEditQuestionModal = (q: any) => {
    setSelectedQuestionForEdit(q);
    setEditQText(q.question || '');
    setEditQSubject(q.subject || '');
    setEditQChapter(q.chapter || '');
    
    if (questionTypeFilter === 'mcq') {
      setEditQOptA(q.option_a || '');
      setEditQOptB(q.option_b || '');
      setEditQOptC(q.option_c || '');
      setEditQOptD(q.option_d || '');
      setEditQAns(q.correct_answer || '');
      setEditQExp(q.explanation || '');
    } else {
      setEditWKeyPoints(q.key_points || '');
      setEditWAnswer(q.answer || '');
      setEditWMarks(q.total_marks?.toString() || '');
    }
    setEditQuestionModalOpen(true);
  };

  const handleSaveQuestionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('lexamgo_token');
      const tableName = getTableName();
      
      let payload: any = {
        question: editQText,
        subject: editQSubject,
        chapter: editQChapter,
      };

      if (questionTypeFilter === 'mcq') {
        payload = { ...payload, option_a: editQOptA, option_b: editQOptB, option_c: editQOptC, option_d: editQOptD, correct_answer: editQAns.toLowerCase(), explanation: editQExp };
      } else {
        payload = { ...payload, key_points: editWKeyPoints, answer: editWAnswer, total_marks: parseInt(editWMarks) || 0 };
      }

      await fetch(`${supabaseUrl}/rest/v1/${tableName}?id=eq.${selectedQuestionForEdit.id}`, {
        method: 'PATCH',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      showAlert('সফলভাবে প্রশ্ন আপডেট করা হয়েছে!', 'success');
      setEditQuestionModalOpen(false);
      fetchFilteredQuestions(filterSubject, filterChapter, searchQuery); 
    } catch (error) { showAlert('আপডেট করতে সমস্যা হয়েছে।', 'error'); }
  };

  const saveLiveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const token = localStorage.getItem('lexamgo_token');
      const startISO = new Date(liveSettings.start_time).toISOString();
      const endISO = new Date(liveSettings.end_time).toISOString();

      const liveId = selectedCategory === 'bar_council' ? 1 : 2;

      await fetch(`${supabaseUrl}/rest/v1/live_exam_settings`, {
        method: 'POST',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
        body: JSON.stringify({
          id: liveId,
          start_time: startISO,
          end_time: endISO,
          exam_type: liveSettings.exam_type,
          question_count: liveSettings.question_count
        })
      });
      showAlert('লাইভ পরীক্ষার সময়সূচি আপডেট হয়েছে!', 'success');
      fetchRealData(); 
    } catch (error) { showAlert('সমস্যা হয়েছে!', 'error'); } finally { setSavingSettings(false); }
  };

  const handleBulkUpload = async () => {
    if (!subjectName) { showAlert('দয়া করে আইনের নাম প্রদান করুন।', 'warning'); return; }
    setUploading(true);
    let questionsToUpload: any[] = [];

    if (theoryText.trim() !== '') {
      questionsToUpload.push({ subject: subjectName, chapter: chapterName || 'সাধারণ', question: theoryText.trim(), option_a: '', option_b: '', option_c: '', option_d: '', correct_answer: '', explanation: '', is_theory: true });
    }

    if (bulkText.trim() !== '') {
      const lines = bulkText.trim().split('\n').filter(line => line.trim() !== '');
      const parsedQuestions = lines.map(line => {
        const parts = line.split('|').map(s => s.trim());
        return { subject: subjectName, chapter: chapterName || 'সাধারণ', question: parts[0] || 'প্রশ্ন নেই', option_a: parts[1] || 'ক', option_b: parts[2] || 'খ', option_c: parts[3] || 'গ', option_d: parts[4] || 'ঘ', correct_answer: parts[5] ? parts[5].toLowerCase() : 'a', explanation: parts[6] || '', is_theory: false };
      });
      questionsToUpload = [...questionsToUpload, ...parsedQuestions];
    }

    if (questionsToUpload.length === 0) { setUploading(false); return; }

    try {
      const token = localStorage.getItem('lexamgo_token');
      const tableName = selectedCategory === 'bar_council' ? 'questions' : 'bjs_questions';
      
      const response = await fetch(`${supabaseUrl}/rest/v1/${tableName}`, {
        method: 'POST',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify(questionsToUpload)
      });
      if (response.ok) { showAlert(`সফলভাবে ডাটা আপলোড হয়েছে!`, 'success'); setBulkText(''); setTheoryText(''); fetchRealData(); } 
      else { const err = await response.json(); showAlert(`এরর: ${err.message}`, 'error'); }
    } catch (error) { showAlert('সমস্যা হয়েছে।', 'error'); } finally { setUploading(false); }
  };
  
  const handleWrittenBulkUpload = async () => {
    if (!writtenSubject || !writtenBulkText) { showAlert('দয়া করে আইনের নাম এবং প্রশ্ন প্রদান করুন।', 'warning'); return; }
    setWrittenUploading(true);
    
    try {
      const blocks = writtenBulkText.trim().split('---').filter(block => block.trim() !== '');
      const writtenDataToUpload = blocks.map((block) => {
        const parts = block.split('|').map(s => s.trim());
        
        let checklistArray: any[] = []; 
        if (parts[4]) {
          const items = parts[4].split(',');
          checklistArray = items.map((item, index) => {
            const [text, markStr] = item.split(':');
            return {
              id: `c${index + 1}`,
              text: text ? text.trim() : 'চেকলিস্ট আইটেম',
              marks: markStr ? parseInt(markStr.trim()) : 0
            };
          });
        }

        return {
          group_name: writtenGroup,
          subject: writtenSubject,
          question: parts[0] || 'প্রশ্ন নেই',
          key_points: parts[1] || '',
          answer: parts[2] || 'উত্তর নেই',
          total_marks: parts[3] ? parseInt(parts[3]) : 15,
          checklist: checklistArray
        };
      });

      const token = localStorage.getItem('lexamgo_token');
      const tableName = selectedCategory === 'bar_council' ? 'written_questions' : 'bjs_written_questions';

      const response = await fetch(`${supabaseUrl}/rest/v1/${tableName}`, {
        method: 'POST',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify(writtenDataToUpload)
      });

      if (response.ok) { 
        showAlert(`${writtenDataToUpload.length}টি লিখিত প্রশ্ন সফলভাবে আপলোড হয়েছে!`, 'success'); 
        setWrittenBulkText(''); 
      } 
      else { const err = await response.json(); showAlert(`এরর: ${err.message}`, 'error'); }
    } catch (error) { showAlert('সিস্টেমে সমস্যা হয়েছে।', 'error'); } finally { setWrittenUploading(false); }
  };

  // --- NEW: Payment Action with separate table ---
  const confirmPaymentAction = async () => {
    const { id, action } = paymentConfirmModal;
    setPaymentConfirmModal({ isOpen: false, id: '', action: 'approved' });

    try {
      const token = localStorage.getItem('lexamgo_token');
      
      await fetch(`${supabaseUrl}/rest/v1/payments?id=eq.${id}`, {
        method: 'PATCH',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: action })
      });

      if (action === 'approved') {
        const paymentData = payments.find(p => p.id === id);
        const matchedUser = users.find(u => u.email?.toLowerCase() === paymentData?.user_email?.toLowerCase());
        
        if (paymentData && matchedUser) {
          let monthsToAdd = 0;
          const purchasedPlan = paymentData.package_name || ''; 
          const pkgLower = purchasedPlan.toLowerCase();
          
          if (pkgLower.includes('basic') || pkgLower.includes('বেসিক')) { monthsToAdd = 3; }
          else if (pkgLower.includes('pro') || pkgLower.includes('প্রো')) { monthsToAdd = 6; }
          else if (pkgLower.includes('premium') || pkgLower.includes('প্রিমিয়াম')) { monthsToAdd = 12; } 
          else if (pkgLower.includes('viva') || pkgLower.includes('ভাইবা')) { monthsToAdd = 1200; }

          let expiryDate = null;
          
          // ১. বর্তমান প্যাকেজের মেয়াদ চেক করা
          const existingSub = subscriptions.find(s => s.user_id === matchedUser.id && s.package_name === purchasedPlan);
          
          if (monthsToAdd > 0) {
            let baseDate = existingSub?.expiry_date ? new Date(existingSub.expiry_date) : new Date();
            baseDate.setMonth(baseDate.getMonth() + monthsToAdd);
            expiryDate = baseDate.toISOString();
          }

          // ২. user_subscriptions টেবিলে ইনসার্ট বা আপডেট (Upsert) করা
          await fetch(`${supabaseUrl}/rest/v1/user_subscriptions`, {
            method: 'POST',
            headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
            body: JSON.stringify({
               user_id: matchedUser.id,
               package_name: purchasedPlan,
               expiry_date: expiryDate
            })
          });

          // ৩. প্রোফাইল টেবিলে শুধু নামগুলো আপডেট করা (পুরানো কোড যাতে ক্র্যাশ না করে)
          const userActiveSubs = subscriptions.filter(s => s.user_id === matchedUser.id && s.package_name !== purchasedPlan);
          const newPlanNames = [...userActiveSubs.map(s => s.package_name), purchasedPlan].join(', ');

          await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${matchedUser.id}`, {
            method: 'PATCH',
            headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan_name: newPlanNames })
          });
        }
      }
      fetchRealData();
      showAlert(`পেমেন্টটি সফলভাবে ${action === 'approved' ? 'এপ্রুভ' : 'রিজেক্ট'} করা হয়েছে।`, 'success');
    } catch (error) { showAlert('সমস্যা হয়েছে।', 'error'); }
  };
  
  // --- NEW: User Edit Action with separate table ---
  const saveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('lexamgo_token');
      
      // ১. আগের সব প্যাকেজ ডিলিট
      await fetch(`${supabaseUrl}/rest/v1/user_subscriptions?user_id=eq.${editingUser.id}`, {
         method: 'DELETE',
         headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}` }
      });

      // ২. নতুন প্যাকেজগুলো সেভ
      if (editSubs.length > 0) {
         const payload = editSubs.map(sub => ({
            user_id: editingUser.id,
            package_name: sub.package_name,
            expiry_date: sub.expiry_date ? new Date(sub.expiry_date).toISOString() : null
         }));
         
         await fetch(`${supabaseUrl}/rest/v1/user_subscriptions`, {
            method: 'POST',
            headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
         });
      }

      // ৩. প্রোফাইলের summary আপডেট
      const summaryNames = editSubs.map(s => s.package_name).join(', ') || 'Free';
      await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan_name: summaryNames })
      });
      
      setEditModalOpen(false); 
      fetchRealData();
      showAlert('ইউজার প্যাকেজ সফলভাবে আপডেট হয়েছে।', 'success');
    } catch (error) { showAlert('সমস্যা হয়েছে।', 'error'); }
  };

  const totalIncome = Array.isArray(payments) ? payments.filter(p => p.status === 'approved').reduce((sum, p) => sum + Number(p.amount), 0) : 0;
  const pendingCount = Array.isArray(payments) ? payments.filter(p => p.status === 'pending').length : 0;

  const activeThreshold = new Date(new Date().getTime() - 90 * 1000); 
  const currentlyOnlineUsers = users.filter(u => u.last_seen && new Date(u.last_seen) >= activeThreshold);

  const filteredUsers = users.filter(u => 
    (u.full_name?.toLowerCase() || '').includes(userSearchTerm.toLowerCase()) || 
    (u.email?.toLowerCase() || '').includes(userSearchTerm.toLowerCase())
  );

  const CategoryToggle = () => (
    <div className="flex bg-slate-100 p-1 rounded-xl w-fit mb-6 border border-slate-200 shadow-sm">
      <button 
        onClick={() => { setSelectedCategory('bar_council'); setFilterSubject(''); setFilterChapter(''); setAllQuestions([]); }}
        className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${selectedCategory === 'bar_council' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" /></svg>
        বার কাউন্সিল
      </button>
      <button 
        onClick={() => { setSelectedCategory('bjs'); setFilterSubject(''); setFilterChapter(''); setAllQuestions([]); }}
        className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${selectedCategory === 'bjs' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" /></svg>
        বিজেএস (BJS)
      </button>
    </div>
  );

  if (loading && users.length === 0) return <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center text-[#1e3a8a] text-2xl font-bold font-kalpurush animate-pulse">লোড হচ্ছে...</div>;

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 flex font-kalpurush relative">
      
      {/* Custom Alert Modal */}
      {alertModal.isOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 md:p-8 max-w-sm w-full text-center shadow-2xl transform scale-100 transition-transform border border-slate-100">
            <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4 ${alertModal.type === 'success' ? 'bg-green-100 text-green-500' : alertModal.type === 'error' ? 'bg-red-100 text-red-500' : 'bg-yellow-100 text-yellow-500'}`}>
              {alertModal.type === 'success' && <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>}
              {alertModal.type === 'error' && <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>}
              {alertModal.type === 'warning' && <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-6">{alertModal.message}</h3>
            <button onClick={() => setAlertModal({ ...alertModal, isOpen: false })} className="w-full py-3 bg-[#1e3a8a] text-white font-bold rounded-xl hover:bg-blue-800 transition-colors shadow-md">
              ঠিক আছে
            </button>
          </div>
        </div>
      )}

      {paymentConfirmModal.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl border border-slate-200">
            <div className="w-16 h-16 bg-blue-50 text-[#1e3a8a] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg>
            </div>
            <h3 className="text-2xl font-black text-[#1e3a8a] mb-2">নিশ্চিত করুন</h3>
            <p className="text-slate-500 mb-8 font-medium">আপনি কি সত্যিই এই পেমেন্টটি <strong className={paymentConfirmModal.action === 'approved' ? 'text-green-600' : 'text-red-600'}>{paymentConfirmModal.action === 'approved' ? 'এপ্রুভ' : 'রিজেক্ট'}</strong> করতে চান?</p>
            <div className="flex gap-4">
              <button onClick={() => setPaymentConfirmModal({ isOpen: false, id: '', action: 'approved' })} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors">ফিরে যান</button>
              <button onClick={confirmPaymentAction} className={`flex-1 py-3 font-black rounded-xl text-white transition-transform shadow-md hover:-translate-y-1 ${paymentConfirmModal.action === 'approved' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>হ্যাঁ, {paymentConfirmModal.action === 'approved' ? 'এপ্রুভ' : 'রিজেক্ট'} করুন</button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmModal.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full text-center shadow-2xl border border-red-200">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
            </div>
            <h3 className="text-2xl font-black text-red-600 mb-2">সতর্কতা!</h3>
            <p className="text-slate-500 mb-8 font-medium">আপনি কি নিশ্চিত যে এই ডাটাবেজ থেকে প্রশ্নটি সম্পূর্ণ মুছে ফেলতে চান? এটি আর ফিরে পাওয়া যাবে না।</p>
            <div className="flex gap-4">
              <button onClick={() => setDeleteConfirmModal({ isOpen: false, id: null })} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors">বাতিল</button>
              <button onClick={confirmDeleteQuestion} className="flex-1 py-3 bg-red-600 text-white font-black rounded-xl transition-transform shadow-md hover:-translate-y-1 hover:bg-red-700">হ্যাঁ, ডিলিট করুন</button>
            </div>
          </div>
        </div>
      )}

      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0a192f] text-white flex flex-col border-r border-slate-700 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-300 ease-in-out`}>
        <div className="p-6 border-b border-slate-700 bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black tracking-wider font-sans">Lexam<span className="text-[#fbbf24]">Go</span></h1>
            <p className="text-[10px] uppercase tracking-widest font-bold opacity-80">Admin Panel</p>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-white hover:text-red-400 font-bold">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-2 mt-4 overflow-y-auto custom-scrollbar">
         {[
            { id: 'dashboard', label: 'ওভারভিউ', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /> },
            { id: 'bulk', label: 'MCQ আপলোড', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" /> },
            { id: 'written-bulk', label: 'লিখিত প্রশ্ন আপলোড', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /> },
            { id: 'manage-questions', label: 'প্রশ্ন ম্যানেজমেন্ট', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" /> },
            { id: 'live-settings', label: 'লাইভ পরীক্ষা সেটিংস', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /> },
            { id: 'leaderboard-link', label: 'লিডারবোর্ড ও রেজাল্ট', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.504-1.125-1.125-1.125h-2.25c-.621 0-1.125.504-1.125 1.125v3.375m9 0M9 15.375V12.75c0-.621-.504-1.125-1.125-1.125H5.625c-.621 0-1.125.504-1.125 1.125v2.625m9-2.625V8.25c0-.621-.504-1.125-1.125-1.125h-2.25C11.625 7.125 11.125 7.629 11.125 8.25v4.5m0-4.5V3.375c0-.621-.504-1.125-1.125-1.125h-2.25C7.125 2.25 6.625 2.754 6.625 3.375v4.5M18 10.5h1.875c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H18v3.75z" /> },
            { id: 'payments', label: 'পেমেন্ট রিকোয়েস্ট', badge: pendingCount, icon: <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" /> },
            { id: 'users', label: 'ইউজার ডেটাবেজ', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /> },
          ].map(tab => (
            tab.id === 'leaderboard-link' ? (
              <Link key={tab.id} href="/admin/leaderboard" className="w-full flex items-center p-3.5 rounded-xl font-bold transition-all text-slate-300 hover:bg-[#ffffff10]">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-3"><path d={tab.icon?.props.d} strokeLinecap="round" strokeLinejoin="round" /></svg>
                {tab.label}
              </Link>
            ) : (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id); setIsMobileMenuOpen(false); }} className={`w-full flex items-center justify-between p-3.5 rounded-xl font-bold transition-all ${activeTab === tab.id ? 'bg-[#fbbf24] text-[#0a192f] shadow-lg' : 'text-slate-300 hover:bg-[#ffffff10]'}`}>
                <div className="flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-3"><path d={tab.icon?.props.d} strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span>{tab.label}</span>
                </div>
                {tab.badge ? <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{tab.badge}</span> : null}
              </button>
            )
          ))}
        </nav>
        <div className="p-4 border-t border-slate-700">
          <button onClick={() => { Object.keys(localStorage).filter((key) => key.startsWith('lexamgo_')).forEach((key) => localStorage.removeItem(key)); window.location.href='/lexexam/login'; }} className="w-full p-3 rounded-xl text-red-400 hover:bg-red-900/20 font-bold transition-all flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 mr-3"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" /></svg>
            লগআউট
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 lg:p-12 h-screen overflow-y-auto custom-scrollbar">
        <header className="flex items-center gap-4 mb-10 border-b border-slate-200 pb-6">
          <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden bg-slate-200 p-2 rounded-lg text-[#1e3a8a]">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <h2 className="text-2xl md:text-3xl font-black text-[#1e3a8a]">
            {activeTab === 'dashboard' ? 'ড্যাশবোর্ড ওভারভিউ' : 
             activeTab === 'bulk' ? 'MCQ প্রশ্ন আপলোড' : 
             activeTab === 'written-bulk' ? 'লিখিত পরীক্ষার প্রশ্ন আপলোড' : 
             activeTab === 'manage-questions' ? 'প্রশ্ন ফিল্টার, এডিট ও কমন মার্কিং' : 
             activeTab === 'live-settings' ? 'লাইভ পরীক্ষা কন্ট্রোল' : 
             activeTab === 'payments' ? 'পেমেন্ট ম্যানেজমেন্ট' : 'ইউজার তালিকা'}
          </h2>
        </header>

        {/* Global Category Toggle for relevant tabs */}
        {['bulk', 'written-bulk', 'manage-questions', 'live-settings'].includes(activeTab) && (
          <CategoryToggle />
        )}

        {/* --- Smart Question Filter & Display --- */}
        {activeTab === 'manage-questions' && (
          <div className="animate-fadeIn space-y-6">
            <div className="bg-white p-6 rounded-[2rem] border border-blue-100 shadow-sm flex flex-col gap-4 justify-between">
              
              <div className="flex gap-2 bg-slate-100 p-1.5 rounded-xl w-full sm:w-max">
                <button onClick={() => setQuestionTypeFilter('mcq')} className={`px-8 py-2.5 rounded-lg font-bold text-sm transition-all whitespace-nowrap ${questionTypeFilter === 'mcq' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>MCQ প্রশ্ন</button>
                <button onClick={() => setQuestionTypeFilter('written')} className={`px-8 py-2.5 rounded-lg font-bold text-sm transition-all whitespace-nowrap ${questionTypeFilter === 'written' ? 'bg-[#1e3a8a] text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>লিখিত প্রশ্ন</button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                <div>
                  <label className="text-slate-600 text-xs font-bold mb-1.5 block">আইনের নাম</label>
                  <select value={filterSubject} onChange={(e) => { setFilterSubject(e.target.value); fetchFilteredQuestions(e.target.value, filterChapter, searchQuery); }} className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl outline-none text-sm font-bold text-[#1e3a8a] focus:border-blue-500 transition-all">
                    <option value="">সকল আইন/বিষয়</option>
                    {existingSubjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 text-xs font-bold mb-1.5 block">অধ্যায়</label>
                  <select value={filterChapter} onChange={(e) => { setFilterChapter(e.target.value); fetchFilteredQuestions(filterSubject, e.target.value, searchQuery); }} className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-xl outline-none text-sm font-bold text-[#1e3a8a] focus:border-blue-500 transition-all">
                    <option value="">সকল অধ্যায়</option>
                    {existingChapters.map(chap => <option key={chap} value={chap}>{chap}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 text-xs font-bold mb-1.5 block">সরাসরি খুঁজুন</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={searchQuery} 
                      onChange={(e) => setSearchQuery(e.target.value)} 
                      placeholder="প্রশ্ন বা শব্দ টাইপ করুন..." 
                      className="w-full bg-slate-50 border border-slate-200 p-3.5 pl-10 rounded-xl outline-none text-sm font-medium focus:border-blue-500 transition-all" 
                    />
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] border border-blue-50 overflow-hidden shadow-sm">
              <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <span className="font-bold text-[#1e3a8a] text-sm px-2">সর্বমোট প্রশ্ন: {allQuestions.length}টি</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-white text-slate-500 text-xs uppercase font-black whitespace-nowrap border-b border-slate-100">
                    <tr>
                      <th className="p-5">প্রশ্ন</th>
                      <th className="p-5">আইন ও অধ্যায়</th>
                      <th className="p-5 text-center">স্ট্যাটাস</th>
                      <th className="p-5 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {allQuestions.length === 0 ? (
                      <tr><td colSpan={4} className="p-16 text-center text-slate-400 font-bold">উপরের ফিল্টার ব্যবহার করে প্রশ্ন সিলেক্ট করুন।</td></tr>
                    ) : (
                      allQuestions.map(q => (
                        <tr key={q.id} className="hover:bg-blue-50/20 transition-colors">
                          <td className="p-5">
                            <p className="text-sm font-bold text-slate-800 line-clamp-2 max-w-md" title={q.question}>{q.question}</p>
                          </td>
                          <td className="p-5 whitespace-nowrap">
                            <div className="flex flex-col gap-1 items-start">
                              <span className="text-[10px] font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 tracking-wide">{q.subject || 'N/A'}</span>
                              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{q.chapter || 'সাধারণ'}</span>
                            </div>
                          </td>
                          <td className="p-5 text-center whitespace-nowrap">
                            {q.is_common ? (
                              <span className="inline-flex flex-col items-center justify-center">
                                <span className="bg-green-100 text-green-700 text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider flex items-center gap-1">
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" /></svg>
                                  কমন পড়েছে
                                </span>
                                {q.common_in_year && <span className="text-[10px] text-slate-500 font-bold mt-1 border border-slate-200 px-1.5 rounded">{q.common_in_year}</span>}
                              </span>
                            ) : (
                              <span className="text-slate-300 text-xs font-bold">-</span>
                            )}
                          </td>
                          <td className="p-5 text-right whitespace-nowrap">
                            <div className="flex gap-1.5 justify-end items-center">
                              <button 
                                onClick={() => openEditQuestionModal(q)} 
                                className="text-blue-600 bg-blue-50 hover:bg-[#1e3a8a] hover:text-white px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-sm"
                              >
                                এডিট
                              </button>
                              <button 
                                onClick={() => setDeleteConfirmModal({ isOpen: true, id: q.id })} 
                                className="text-red-500 bg-red-50 hover:bg-red-600 hover:text-white px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-sm"
                              >
                                ডিলিট
                              </button>
                              <button 
                                onClick={() => { setSelectedQuestionForCommon(q); setCommonYearInput(q.common_in_year || ''); setCommonYearModalOpen(true); }} 
                                className="text-amber-600 bg-amber-50 hover:bg-amber-500 hover:text-white px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-sm"
                              >
                                কমন
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="animate-fadeIn space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm"><p className="text-slate-500 font-bold text-sm mb-1">মোট আয়</p><p className="text-3xl font-black text-[#1e3a8a]">৳ {totalIncome}</p></div>
              <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm"><p className="text-slate-500 font-bold text-sm mb-1">মোট ইউজার</p><p className="text-3xl font-black text-slate-800">{Array.isArray(users) ? users.length : 0}</p></div>
              <div className="bg-green-50 p-6 rounded-3xl border border-green-200 shadow-sm">
                <p className="text-green-600 font-bold text-xs uppercase mb-1 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> অনলাইনে আছেন
                </p>
                <p className="text-3xl font-black text-green-700">{currentlyOnlineUsers.length}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm"><p className="text-slate-500 font-bold text-sm mb-1">পেন্ডিং পেমেন্ট</p><p className="text-3xl font-black text-red-500">{pendingCount}</p></div>
            </div>

            {currentlyOnlineUsers.length > 0 && (
              <div className="bg-white p-6 rounded-3xl border border-green-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-700 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span> এখন অনলাইনে যারা আছেন
                </h3>
                <div className="flex flex-wrap gap-2">
                  {currentlyOnlineUsers.map(u => (
                    <span key={u.id} className="bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer hover:bg-green-100 transition-colors" onClick={() => openUserDetails(u)}>
                      {u.full_name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 hover:border-blue-400 hover:shadow-md transition-all">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-[#1e3a8a] shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.151-.377.702-.377.853 0l2.316 5.765 6.202.484c.414.032.58.54.279.833l-4.704 4.56 1.415 6.136c.094.41-.33.713-.697.496L12 18.232l-5.462 3.129c-.368.21-.791-.094-.697-.496l1.415-6.136-4.704-4.56c-.3-.293-.135-.801.279-.833l6.203-.484 2.315-5.765z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 mb-2">লিডারবোর্ড ও পরীক্ষার ফলাফল</h3>
                  <p className="text-sm text-slate-500 font-medium">শিক্ষার্থীদের পরীক্ষার লাইভ স্কোর দেখুন, জাতীয় মেধা তালিকা মনিটর করুন এবং অপ্রয়োজনীয় ডাটা মুছে ফেলুন।</p>
                </div>
              </div>
              <Link href="/admin/leaderboard" className="w-full md:w-auto px-8 py-4 bg-[#1e3a8a] text-white rounded-xl font-black hover:bg-blue-800 hover:-translate-y-1 transition-all text-center shadow-lg whitespace-nowrap">
                ম্যানেজ করুন
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'written-bulk' && (
          <div className="animate-fadeIn space-y-6">
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-blue-100 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">গ্রুপ নির্বাচন করুন</label>
                  <select value={writtenGroup} onChange={(e) => setWrittenGroup(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500">
                    <option value="গ্রুপ-এ">গ্রুপ-এ (Group A)</option>
                    <option value="গ্রুপ-বি">গ্রুপ-বি (Group B)</option>
                    <option value="গ্রুপ-সি">গ্রুপ-সি (Group C)</option>
                    <option value="গ্রুপ-ডি">গ্রুপ-ডি (Group D)</option>
                    <option value="গ্রুপ-ই">গ্রুপ-ই (Group E)</option>
                    <option value="গ্রুপ-এফ">গ্রুপ-এফ (Group F)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">আইনের নাম</label>
                  <input type="text" list="subject-suggestions" value={writtenSubject} onChange={(e) => setWrittenSubject(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:border-[#1e3a8a] outline-none font-bold text-[#1e3a8a]" placeholder="যেমন: সুনির্দিষ্ট প্রতিকার আইন..." />
                </div>
              </div>

              <div className="mb-6">
                <label className="text-slate-600 text-sm font-bold mb-3 block">লিখিত প্রশ্নগুলো নিচে পেস্ট করুন ( ফরম্যাট: প্রশ্ন | কী-পয়েন্টস | উত্তর | মোট নম্বর | চেকলিস্ট )</label>
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-4 text-sm text-slate-700 leading-relaxed overflow-x-auto">
                  <strong>উদাহরণ:</strong> ৯ ধারার প্রতিকার কী? | দখল পুনরুদ্ধার, ৬ মাসের মধ্যে মামলা | ৯ ধারা অনুযায়ী... | 15 | দখলচ্যুতির ৬ মাসের মধ্যে মামলা:3, মালিকানা প্রমাণের প্রয়োজন নেই:3
                  <br/><br/>
                  <span className="text-red-600 font-bold bg-red-100 px-2 py-1 rounded flex items-center gap-2 w-fit">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" /></svg>
                    একাধিক প্রশ্ন একসাথে আপলোড করতে, প্রতিটি প্রশ্নের মাঝে তিনটি ড্যাশ (---) ব্যবহার করুন।
                  </span>
                </div>
                <textarea rows={10} value={writtenBulkText} onChange={(e) => setWrittenBulkText(e.target.value)} placeholder="১. প্রথম প্রশ্ন... | কী পয়েন্ট | বিস্তারিত উত্তর... | 15 | পয়েন্ট:মার্ক, পয়েন্ট:মার্ক&#10;---&#10;২. দ্বিতীয় প্রশ্ন... | বিস্তারিত উত্তর... | 15 | পয়েন্ট:মার্ক" className="w-full bg-slate-50 border border-slate-200 p-6 rounded-[2rem] focus:border-[#1e3a8a] outline-none font-medium text-sm leading-relaxed whitespace-pre-wrap custom-scrollbar" />
              </div>

              <button onClick={handleWrittenBulkUpload} disabled={writtenUploading} className={`w-full py-5 rounded-2xl font-black text-xl transition-all shadow-lg flex items-center justify-center gap-2 ${writtenUploading ? 'bg-slate-300 text-slate-500' : 'bg-[#fbbf24] text-[#1e3a8a] hover:-translate-y-1'}`}>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                {writtenUploading ? 'আপলোড হচ্ছে...' : 'লিখিত প্রশ্নগুলো সেভ করুন'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'live-settings' && (
          <div className="animate-fadeIn space-y-6 max-w-3xl">
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-blue-100 shadow-sm">
              <p className="text-slate-500 mb-8 font-medium">এখান থেকে আপনি প্রতিদিনের লাইভ পরীক্ষার সময়সূচি এবং বিষয় নির্ধারণ করতে পারবেন। সিস্টেম স্বয়ংক্রিয়ভাবে সেই সময়ে পরীক্ষা চালু এবং বন্ধ করবে।</p>
              <form onSubmit={saveLiveSettings} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-slate-700 text-sm font-bold mb-2 block">পরীক্ষা শুরুর সময়</label>
                    <input type="datetime-local" required value={liveSettings.start_time} onChange={(e) => setLiveSettings({...liveSettings, start_time: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm font-bold mb-2 block">পরীক্ষা শেষের সময়</label>
                    <input type="datetime-local" required value={liveSettings.end_time} onChange={(e) => setLiveSettings({...liveSettings, end_time: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-slate-700 text-sm font-bold mb-2 block">পরীক্ষার বিষয়</label>
                    <select value={liveSettings.exam_type} onChange={(e) => setLiveSettings({...liveSettings, exam_type: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500">
                      <option value="full">পূর্ণাঙ্গ মডেল টেস্ট (১০০ প্রশ্ন)</option>
                      {existingSubjects.map((sub, i) => <option key={i} value={sub}>{sub}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-700 text-sm font-bold mb-2 block">মোট প্রশ্ন সংখ্যা</label>
                    <input type="number" required value={liveSettings.question_count} onChange={(e) => setLiveSettings({...liveSettings, question_count: parseInt(e.target.value)})} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500" />
                  </div>
                </div>
                <button type="submit" disabled={savingSettings} className={`w-full py-5 rounded-2xl font-black text-xl transition-all shadow-lg flex items-center justify-center gap-2 ${savingSettings ? 'bg-slate-300 text-slate-500' : 'bg-[#fbbf24] text-[#1e3a8a] hover:-translate-y-1'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {savingSettings ? 'সেভ হচ্ছে...' : 'সেটিংস সেভ করুন'}
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'bulk' && (
          <div className="animate-fadeIn space-y-6">
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-blue-100 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">আইনের নাম</label>
                  <input type="text" list="subject-suggestions" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:border-[#1e3a8a] outline-none font-bold text-[#1e3a8a]" placeholder="দণ্ডবিধি..." />
                  <datalist id="subject-suggestions">{existingSubjects.map((sub, i) => <option key={i} value={sub} />)}</datalist>
                </div>
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">অধ্যায়ের নাম</label>
                  <input type="text" list="chapter-suggestions" value={chapterName} onChange={(e) => setChapterName(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:border-[#1e3a8a] outline-none font-bold text-[#1e3a8a]" placeholder="সাধারণ ব্যতিক্রম..." />
                  <datalist id="chapter-suggestions">{existingChapters.map((chap, i) => <option key={i} value={chap} />)}</datalist>
                </div>
              </div>

              <div className="mb-6">
                <label className="text-slate-600 text-sm font-bold mb-3 block">তাত্ত্বিক আলোচনা / নোট (ঐচ্ছিক)</label>
                <textarea rows={5} value={theoryText} onChange={(e) => setTheoryText(e.target.value)} placeholder="এই অধ্যায়ের বিস্তারিত নোট বা আলোচনা এখানে লিখুন..." className="w-full bg-blue-50/50 border border-blue-100 p-6 rounded-[2rem] focus:border-[#1e3a8a] outline-none font-medium text-sm leading-relaxed custom-scrollbar" />
              </div>

              <div className="mb-6">
                <label className="text-slate-600 text-sm font-bold mb-3 block">প্রশ্নগুলো নিচে পেস্ট করুন ( ফরম্যাট: প্রশ্ন | ক | খ | গ | ঘ | সঠিক উত্তর | ব্যাখ্যা )</label>
                <textarea rows={8} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="১. দেওয়ানী কার্যবিধি কত সালের? | ১৮৭২ | ১৮৭৭ | ১৯০৮ | ১৮৬০ | c | এটি ১৯০৮ সালের ৫ নং আইন।" className="w-full bg-slate-50 border border-slate-200 p-6 rounded-[2rem] focus:border-[#1e3a8a] outline-none font-mono text-sm leading-relaxed custom-scrollbar" />
              </div>

              <button onClick={handleBulkUpload} disabled={uploading} className={`w-full py-5 rounded-2xl font-black text-xl transition-all shadow-lg flex items-center justify-center gap-2 ${uploading ? 'bg-slate-300 text-slate-500' : 'bg-[#fbbf24] text-[#1e3a8a] hover:scale-[1.01]'}`}>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" /></svg>
                {uploading ? 'আপলোড হচ্ছে...' : 'একসাথে সকল ডেটা সেভ করুন'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="animate-fadeIn bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-6 bg-slate-50 border-b border-slate-200"><h3 className="text-xl font-bold text-[#1e3a8a] flex items-center gap-2"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" /></svg> পেমেন্ট ট্রানজেকশন</h3></div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-black whitespace-nowrap">
                  <tr><th className="p-5">ইউজার তথ্য</th><th className="p-5">প্যাকেজ</th><th className="p-5">টাকা</th><th className="p-5 text-center">অ্যাকশন</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(!Array.isArray(payments) || payments.length === 0) && <tr><td colSpan={4} className="p-8 text-center text-slate-400 font-bold">কোনো রিকোয়েস্ট নেই।</td></tr>}
                  {Array.isArray(payments) && payments.map((p) => {
                    const matchedUser = users.find(u => u.email?.toLowerCase() === p.user_email?.toLowerCase());
                    const displayName = matchedUser ? matchedUser.full_name : 'অজানা ইউজার';
                    const displayEmail = matchedUser ? matchedUser.email : p.user_email;
                    const displayPhone = matchedUser ? matchedUser.phone : '';

                    return (
                      <tr key={p.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="p-5 whitespace-nowrap">
                          <p className="font-bold text-slate-800">{displayName}</p>
                          <p className="text-xs text-slate-500">{displayEmail}</p>
                          {displayPhone && <p className="text-xs text-slate-400">{displayPhone}</p>}
                        </td>
                        <td className="p-5 text-blue-600 font-bold text-sm whitespace-nowrap">{p.package_name}</td>
                        <td className="p-5 font-black text-[#1e3a8a] whitespace-nowrap">৳ {p.amount}</td>
                        <td className="p-5 text-center whitespace-nowrap">
                          {p.status === 'pending' ? (
                            <div className="flex gap-2 justify-center">
                              <button onClick={() => setPaymentConfirmModal({ isOpen: true, id: p.id, action: 'approved' })} className="bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm hover:bg-green-700">এপ্রুভ</button>
                              <button onClick={() => setPaymentConfirmModal({ isOpen: true, id: p.id, action: 'rejected' })} className="bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-sm hover:bg-red-700">রিজেক্ট</button>
                            </div>
                          ) : (<span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${p.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{p.status}</span>)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- User Database --- */}
        {activeTab === 'users' && (
          <div className="animate-fadeIn bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-6 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <h3 className="text-xl font-bold text-[#1e3a8a] flex items-center gap-2"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg> ইউজার ডেটাবেজ</h3>
              <div className="relative w-full md:w-80">
                <input 
                  type="text" 
                  value={userSearchTerm} 
                  onChange={(e) => setUserSearchTerm(e.target.value)} 
                  placeholder="নাম বা ইমেইল দিয়ে খুঁজুন..." 
                  className="w-full bg-white border border-slate-200 py-2.5 pl-10 pr-4 rounded-xl outline-none focus:border-blue-500 text-sm font-medium shadow-inner" 
                />
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-black whitespace-nowrap">
                  <tr><th className="p-5">নাম ও ইমেইল</th><th className="p-5">মোবাইল ও জেলা</th><th className="p-5">প্যাকেজ ও স্ট্যাটাস</th><th className="p-5 text-right">অ্যাকশন</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-500 font-bold">কোনো ইউজার পাওয়া যায়নি।</td></tr>}
                  {filteredUsers.map((u) => {
                    const isOnline = u.last_seen && new Date(u.last_seen) >= activeThreshold;
                    return (
                      <tr key={u.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="p-5 whitespace-nowrap">
                          <p className="font-bold text-slate-800 flex items-center gap-2">
                            {u.full_name}
                            {isOnline && <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" title="অনলাইনে আছেন"></span>}
                          </p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </td>
                        <td className="p-5 whitespace-nowrap"><p className="text-slate-600 text-sm font-medium">{u.phone || 'N/A'}</p><p className="text-xs text-slate-400">{u.district || 'N/A'}</p></td>
                        <td className="p-5 font-bold text-[#1e3a8a] text-[11px] whitespace-nowrap max-w-[200px] overflow-hidden text-ellipsis">
                          {u.plan_name}
                          <p className="text-[10px] text-slate-400 font-normal mt-0.5 uppercase tracking-wider">{isOnline ? 'অনলাইন' : 'অফলাইন'}</p>
                        </td>
                        <td className="p-5 text-right whitespace-nowrap">
                          <button onClick={() => openUserDetails(u)} className="text-blue-600 bg-blue-50 px-4 py-2 rounded-lg font-bold text-xs hover:bg-blue-600 hover:text-white transition-colors mr-2">ডিটেইলস</button>
                          <button onClick={() => { 
                            setEditingUser(u); 
                            const userSubs = subscriptions.filter(s => s.user_id === u.id);
                            setEditSubs(userSubs.length > 0 ? userSubs : []);
                            setEditModalOpen(true); 
                          }} className="text-slate-500 bg-slate-100 px-3 py-2 rounded-lg font-bold text-xs hover:bg-slate-200 transition-colors">এডিট</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* --- User Details Modal --- */}
      {detailsModalOpen && selectedUserDetails && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2rem] w-full max-w-2xl p-6 md:p-8 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto custom-scrollbar">
            <button onClick={() => setDetailsModalOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-red-500 text-4xl leading-none font-light">&times;</button>
            
            <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-6">
              <div className="w-16 h-16 bg-blue-100 text-[#1e3a8a] rounded-full flex items-center justify-center text-2xl font-black shadow-inner">
                {selectedUserDetails.full_name?.charAt(0) || 'U'}
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                  {selectedUserDetails.full_name}
                  {selectedUserDetails.last_seen && new Date(selectedUserDetails.last_seen) >= activeThreshold ? (
                    <span className="bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>অনলাইন</span>
                  ) : (
                    <span className="bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">অফলাইন</span>
                  )}
                </h2>
                <p className="text-sm text-slate-500 font-medium">{selectedUserDetails.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                <p className="text-[10px] uppercase font-black text-slate-400 mb-1">মোট পরীক্ষা</p>
                <p className="text-2xl font-black text-[#1e3a8a]">{selectedUserDetails.totalExams}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                <p className="text-[10px] uppercase font-black text-slate-400 mb-1">মোট নম্বর</p>
                <p className="text-2xl font-black text-green-600">{selectedUserDetails.totalScore}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                <p className="text-[10px] uppercase font-black text-slate-400 mb-1">ভুল উত্তর</p>
                <p className="text-2xl font-black text-red-500">{selectedUserDetails.totalMistakes}</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-center">
                <p className="text-[10px] uppercase font-black text-blue-500 mb-1">মেধা তালিকা</p>
                <p className="text-2xl font-black text-[#1e3a8a]">{selectedUserDetails.leaderboardRank}</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4 text-sm font-medium">
              
              <div className="border-b border-slate-200 pb-4 mb-4">
                 <h4 className="text-slate-500 mb-3 font-bold">অ্যাক্টিভ প্যাকেজ ও মেয়াদ:</h4>
                 {(!selectedUserDetails.subs || selectedUserDetails.subs.length === 0) ? (
                    <span className="font-bold text-[#1e3a8a]">ফ্রি প্ল্যান</span>
                 ) : (
                    <div className="space-y-2">
                       {selectedUserDetails.subs.map((s: any, i: number) => (
                          <div key={i} className="flex justify-between items-center bg-white p-3 rounded-lg border border-slate-200">
                             <span className="font-bold text-[#1e3a8a]">{s.package_name}</span>
                             <span className="text-xs text-slate-500 font-bold bg-slate-100 px-2 py-1 rounded">
                                {s.expiry_date ? `মেয়াদ: ${new Date(s.expiry_date).toLocaleDateString('bn-BD')}` : 'আজীবন'}
                             </span>
                          </div>
                       ))}
                    </div>
                 )}
              </div>
              
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <span className="text-slate-500">নিবন্ধন তারিখ:</span>
                <span className="font-bold text-slate-800">
                  {(() => {
                    const rawDate = selectedUserDetails.created_at || selectedUserDetails.inserted_at;
                    if (!rawDate) return 'দেওয়া নেই';
                    const parsedDate = new Date(rawDate);
                    return !isNaN(parsedDate.getTime())
                      ? parsedDate.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })
                      : 'দেওয়া নেই';
                  })()}
                </span>
              </div>
              
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <span className="text-slate-500">আজকে সাইটে সময় কাটিয়েছেন:</span>
                <span className="font-bold text-green-600">{selectedUserDetails.active_minutes_today > 60 ? `${Math.floor(selectedUserDetails.active_minutes_today / 60)} ঘণ্টা ${selectedUserDetails.active_minutes_today % 60} মিনিট` : `${selectedUserDetails.active_minutes_today || 0} মিনিট`}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">মোবাইল ও জেলা:</span>
                <span className="font-bold text-slate-800">{selectedUserDetails.phone || 'N/A'}, {selectedUserDetails.district || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- RE-DESIGNED User Edit Modal: Dynamic Subscriptions --- */}
      {editModalOpen && editingUser && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg p-8 shadow-2xl border border-slate-200">
            <h2 className="text-2xl font-black text-[#1e3a8a] mb-6 border-b border-slate-100 pb-4">ইউজারের প্যাকেজ এডিট</h2>
            
            <form onSubmit={saveUserEdit} className="space-y-6">
              
              <div className="space-y-3">
                <label className="text-slate-600 text-sm font-bold block">বর্তমান সাবস্ক্রিপশনসমূহ</label>
                
                {editSubs.length === 0 ? (
                   <p className="text-sm text-slate-400 italic bg-slate-50 p-4 rounded-xl border border-slate-100">ইউজার বর্তমানে ফ্রি প্ল্যানে আছেন।</p>
                ) : (
                   <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                     {editSubs.map((sub, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                           <span className="font-bold text-sm text-[#1e3a8a] flex-1">{sub.package_name}</span>
                           <input 
                              type="date" 
                              value={sub.expiry_date ? sub.expiry_date.split('T')[0] : ''} 
                              onChange={(e) => {
                                 const updated = [...editSubs];
                                 updated[idx].expiry_date = e.target.value;
                                 setEditSubs(updated);
                              }}
                              className="bg-white border border-slate-300 px-2 py-1.5 rounded-lg text-xs outline-none focus:border-blue-500"
                           />
                           <button type="button" onClick={() => setEditSubs(editSubs.filter((_, i) => i !== idx))} className="bg-red-50 text-red-500 hover:bg-red-500 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                              মুছুন
                           </button>
                        </div>
                     ))}
                   </div>
                )}
              </div>

              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                 <label className="text-[#1e3a8a] text-sm font-bold mb-2 block">নতুন প্যাকেজ যুক্ত করুন</label>
                 <select 
                    onChange={(e) => {
                       const pkg = e.target.value;
                       if(pkg && !editSubs.find(s => s.package_name === pkg)) {
                          setEditSubs([...editSubs, { package_name: pkg, expiry_date: '' }]);
                       }
                       e.target.value = ''; // Reset select
                    }}
                    className="w-full bg-white border border-slate-200 p-3 rounded-xl outline-none font-bold text-slate-600 focus:border-blue-500"
                 >
                    <option value="">+ প্যাকেজ সিলেক্ট করুন...</option>
                    {['BC_MCQ_Basic', 'BC_MCQ_Pro', 'BC_MCQ_Premium', 'BJS_MCQ_Basic', 'BJS_MCQ_Pro', 'BJS_MCQ_Premium', 'BC_Written_Basic', 'BC_Written_Pro', 'BC_Written_Premium', 'BJS_Written_Basic', 'BJS_Written_Pro', 'BJS_Written_Premium', 'BC_Viva', 'BJS_Viva'].map(p => (
                       <option key={p} value={p}>{p}</option>
                    ))}
                 </select>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setEditModalOpen(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl hover:bg-slate-200 transition-colors">বাতিল</button>
                <button type="submit" className="flex-1 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-2xl hover:-translate-y-1 transition-transform shadow-md">সেভ করুন</button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Common Year Status Modal */}
      {commonYearModalOpen && selectedQuestionForCommon && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h2 className="text-xl font-black text-[#1e3a8a] flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-green-500"><path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" /></svg>
                কমন মার্ক করুন
              </h2>
              <button onClick={() => setCommonYearModalOpen(false)} className="text-slate-400 hover:text-red-500 font-bold text-3xl leading-none font-light">&times;</button>
            </div>
            <form onSubmit={handleSaveCommonStatus} className="space-y-6">
              <p className="text-sm font-medium text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6 line-clamp-3">
                {selectedQuestionForCommon.question}
              </p>
              <div>
                <label className="text-slate-700 text-sm font-bold mb-2 block">কোন সালের পরীক্ষায় এসেছে? (বা ফাঁকা রাখুন আনমার্ক করতে)</label>
                <input 
                  type="text" 
                  value={commonYearInput} 
                  onChange={(e) => setCommonYearInput(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl outline-none font-bold text-[#1e3a8a] focus:border-[#fbbf24]" 
                  placeholder="যেমন: BJS 2023, Bar Council 2022" 
                />
              </div>
              <button type="submit" className="w-full py-4 bg-[#fbbf24] text-[#1e3a8a] font-black rounded-xl hover:scale-[1.02] transition-transform shadow-md">
                স্ট্যাটাস সেভ করুন
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Question Details Modal */}
      {editQuestionModalOpen && selectedQuestionForEdit && (
        <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-[#0a192f]/80 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-[2.5rem] w-full max-w-4xl p-8 md:p-12 shadow-2xl border border-blue-100 my-8 flex flex-col">
            
            <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-4 shrink-0">
              <h2 className="text-2xl font-black text-[#1e3a8a] flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                </div>
                প্রশ্ন এডিট করুন
              </h2>
              <button onClick={() => setEditQuestionModalOpen(false)} className="text-slate-400 hover:bg-red-50 hover:text-red-500 w-10 h-10 rounded-full flex items-center justify-center font-bold text-3xl transition-colors">&times;</button>
            </div>
            
            <form onSubmit={handleSaveQuestionEdit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">আইন/বিষয়</label>
                  <input type="text" value={editQSubject} onChange={(e) => setEditQSubject(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500 transition-colors" />
                </div>
                <div>
                  <label className="text-slate-600 text-sm font-bold mb-2 block">অধ্যায়</label>
                  <input type="text" value={editQChapter} onChange={(e) => setEditQChapter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-bold text-[#1e3a8a] focus:border-blue-500 transition-colors" />
                </div>
              </div>
              
              <div>
                <label className="text-slate-600 text-sm font-bold mb-2 block">প্রশ্ন</label>
                <textarea rows={3} value={editQText} onChange={(e) => setEditQText(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none font-medium text-slate-800 focus:border-blue-500 transition-colors" />
              </div>

              {questionTypeFilter === 'mcq' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-slate-600 text-sm font-bold mb-2 block">অপশন ক (A)</label>
                      <input type="text" value={editQOptA} onChange={(e) => setEditQOptA(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none focus:border-blue-500 transition-colors" />
                    </div>
                    <div>
                      <label className="text-slate-600 text-sm font-bold mb-2 block">অপশন খ (B)</label>
                      <input type="text" value={editQOptB} onChange={(e) => setEditQOptB(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none focus:border-blue-500 transition-colors" />
                    </div>
                    <div>
                      <label className="text-slate-600 text-sm font-bold mb-2 block">অপশন গ (C)</label>
                      <input type="text" value={editQOptC} onChange={(e) => setEditQOptC(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none focus:border-blue-500 transition-colors" />
                    </div>
                    <div>
                      <label className="text-slate-600 text-sm font-bold mb-2 block">অপশন ঘ (D)</label>
                      <input type="text" value={editQOptD} onChange={(e) => setEditQOptD(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none focus:border-blue-500 transition-colors" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-slate-600 text-sm font-bold mb-2 block">সঠিক উত্তর (a, b, c, বা d)</label>
                      <input type="text" value={editQAns} onChange={(e) => setEditQAns(e.target.value)} className="w-full bg-green-50 border border-green-200 p-4 rounded-2xl outline-none font-black text-green-700 uppercase focus:border-green-500 transition-colors" />
                    </div>
                    <div>
                      <label className="text-slate-600 text-sm font-bold mb-2 block">ব্যাখ্যা (ঐচ্ছিক)</label>
                      <textarea rows={2} value={editQExp} onChange={(e) => setEditQExp(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none text-slate-600 focus:border-blue-500 transition-colors custom-scrollbar" />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-slate-600 text-sm font-bold mb-2 block">কী-পয়েন্টস (Key Points)</label>
                    <input type="text" value={editWKeyPoints} onChange={(e) => setEditWKeyPoints(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none focus:border-blue-500 transition-colors" />
                  </div>
                  <div>
                    <label className="text-slate-600 text-sm font-bold mb-2 block">বিস্তারিত উত্তর</label>
                    <textarea rows={5} value={editWAnswer} onChange={(e) => setEditWAnswer(e.target.value)} className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl outline-none text-slate-800 focus:border-blue-500 transition-colors custom-scrollbar" />
                  </div>
                  <div>
                    <label className="text-slate-600 text-sm font-bold mb-2 block">মোট নম্বর</label>
                    <input type="number" value={editWMarks} onChange={(e) => setEditWMarks(e.target.value)} className="w-full bg-blue-50 border border-blue-200 p-4 rounded-2xl outline-none font-black text-[#1e3a8a] focus:border-blue-500 transition-colors" />
                  </div>
                </>
              )}

              <div className="pt-6 border-t border-slate-100 flex gap-4">
                <button type="button" onClick={() => setEditQuestionModalOpen(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl hover:bg-slate-200 transition-colors">
                  বাতিল করুন
                </button>
                <button type="submit" className="flex-1 py-4 bg-[#fbbf24] text-[#1e3a8a] font-black text-lg rounded-2xl hover:-translate-y-1 transition-transform shadow-md flex items-center justify-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" /></svg>
                  আপডেট সেভ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.maateen.me/kalpurush/font.css'); 
        .font-kalpurush { font-family: 'Kalpurush', sans-serif !important; } 
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; } 
        .custom-scrollbar::-webkit-scrollbar { width: 5px; } 
        .custom-scrollbar::-webkit-scrollbar-track { background: #f8f9fa; } 
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}} />
    </div>
  );
}
