// app/lib/planManager.ts

export type ModuleContext = 
  | 'BC_MCQ' 
  | 'BJS_MCQ' 
  | 'BC_WRITTEN' 
  | 'BJS_WRITTEN' 
  | 'BC_VIVA' 
  | 'BJS_VIVA' 
  | 'GLOBAL';

const DEFAULT_FREE_FEATURES = {
  maxMCQPerExam: 20,              // প্রতিদিন/পরীক্ষায় সর্বোচ্চ ২০টি MCQ
  canAccessStudyModeAll: false,   // শুধু ১টি আইনের স্টাডি ম্যাটেরিয়াল পাবে
  canAccessOMR: false,            // OMR শিট লক থাকবে
  canAccessLiveExam: false,       // জাতীয় মেধা যাচাই লক থাকবে
  canAccessWrittenChecklist: false, // লিখিত চেকলিস্ট লক
  canAccessWrongArchive: false,   // ভুল উত্তরের আর্কাইভ লক
  canAccessDrafting: false,       // ড্রাফটিং জোন লক
  canAccessFlashcards: false,     // ফ্ল্যাশকার্ড লক
  hasPremiumBadge: false          // কোনো স্পেশাল ব্যাজ নেই
};

export const PACKAGE_DEFINITIONS: Record<string, { module: ModuleContext | 'ALL', features: Partial<typeof DEFAULT_FREE_FEATURES> }> = {
  // ১. বার কাউন্সিল এমসিকিউ
  'BC_MCQ_Basic': { module: 'BC_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true } },
  'BC_MCQ_Pro': { module: 'BC_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true, canAccessWrongArchive: true } },
  'BC_MCQ_Premium': { module: 'BC_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true, canAccessWrongArchive: true, canAccessFlashcards: true, hasPremiumBadge: true } },

  // ২. জুডিসিয়াল এমসিকিউ
  'BJS_MCQ_Basic': { module: 'BJS_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true } },
  'BJS_MCQ_Pro': { module: 'BJS_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true, canAccessWrongArchive: true } },
  'BJS_MCQ_Premium': { module: 'BJS_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true, canAccessWrongArchive: true, canAccessFlashcards: true, hasPremiumBadge: true } },

  // ৩. বার কাউন্সিল লিখিত
  'BC_Written_Basic': { module: 'BC_WRITTEN', features: { canAccessStudyModeAll: true } },
  'BC_Written_Pro': { module: 'BC_WRITTEN', features: { canAccessStudyModeAll: true, canAccessWrittenChecklist: true } },
  'BC_Written_Premium': { module: 'BC_WRITTEN', features: { canAccessStudyModeAll: true, canAccessWrittenChecklist: true, canAccessDrafting: true, hasPremiumBadge: true } },

  // ৪. জুডিসিয়াল লিখিত
  'BJS_Written_Basic': { module: 'BJS_WRITTEN', features: { canAccessStudyModeAll: true } },
  'BJS_Written_Pro': { module: 'BJS_WRITTEN', features: { canAccessStudyModeAll: true, canAccessWrittenChecklist: true } },
  'BJS_Written_Premium': { module: 'BJS_WRITTEN', features: { canAccessStudyModeAll: true, canAccessWrittenChecklist: true, canAccessDrafting: true, hasPremiumBadge: true } },

  // ৫. ভাইবা
  'BC_Viva': { module: 'BC_VIVA', features: { canAccessStudyModeAll: true, hasPremiumBadge: true } },
  'BJS_Viva': { module: 'BJS_VIVA', features: { canAccessStudyModeAll: true, hasPremiumBadge: true } },

  // ৬. লেগাসি সাপোর্ট
  'Basic': { module: 'BC_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true } },
  'Pro': { module: 'BC_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true, canAccessWrongArchive: true } },
  'Premium': { module: 'BC_MCQ', features: { maxMCQPerExam: Infinity, canAccessStudyModeAll: true, canAccessOMR: true, canAccessLiveExam: true, canAccessWrongArchive: true, canAccessFlashcards: true, hasPremiumBadge: true } }
};

/**
 * ইউজারের অ্যাক্টিভ প্ল্যানগুলোর কমা যুক্ত স্ট্রিং এবং নির্দিষ্ট মডিউলের ওপর ভিত্তি করে পারমিশন চেক করার ফাংশন।
 */
export const getUserPlanFeatures = (planNamesStr: string | null | undefined, currentModule: ModuleContext) => {
  const activeFeatures = { ...DEFAULT_FREE_FEATURES };
  
  if (!planNamesStr || planNamesStr.trim() === '' || planNamesStr === 'Free') {
    return activeFeatures;
  }

  const userPlans = planNamesStr.split(',').map(p => p.trim());

  userPlans.forEach(plan => {
    const pkg = PACKAGE_DEFINITIONS[plan];
    if (pkg) {
      if (pkg.module === 'ALL' || (currentModule !== 'GLOBAL' && pkg.module === currentModule) || currentModule === 'GLOBAL') {
         Object.entries(pkg.features).forEach(([key, value]) => {
            if (typeof value === 'boolean') {
               (activeFeatures as any)[key] = (activeFeatures as any)[key] || value;
            } else if (typeof value === 'number') {
               (activeFeatures as any)[key] = Math.max((activeFeatures as any)[key], value);
            }
         });
      }
    }
  });

  return activeFeatures;
};
