export type ExamTrack = 'bar-council' | 'bjs';
export type AttemptRecord = {
  questionKey: string; questionId: string | number; subject: string; chapter: string; section: string;
  correct: boolean; selected: string | null; correctAnswer: string; attemptedAt: number;
};

type Question = Record<string, any>;
const HISTORY_VERSION = 'v2';
const bnDigits = '০১২৩৪৫৬৭৮৯';

export function sectionLabel(q: Question): string {
  const direct = [q.section_number, q.section, q.law_section, q.dhara, q.dhara_number, q.section_ref]
    .find(v => v !== null && v !== undefined && String(v).trim());
  if (direct) return `ধারা ${String(direct).replace(/^ধারা\s*/i, '').trim()}`;
  const source = `${q.question || ''} ${q.explanation || ''}`;
  const match = source.match(/(?:ধারা|section|s\.)\s*(?:নং\.?\s*)?([০-৯0-9]{1,4}(?:\s*[-–,/ ]\s*[০-৯0-9]{1,4})?)/i) || source.match(/([০-৯0-9]{1,4})\s*ধারা/i);
  return match ? `ধারা ${match[1].replace(/\s+/g, '')}` : 'ধারা উল্লেখ নেই';
}

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function dedupeQuestions<T extends Question>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter(q => {
    const normalize = (value: any) => String(value || '').toLocaleLowerCase().replace(/[\s\p{P}]+/gu, ' ').trim();
    const fingerprint = [normalize(q.subject), normalize(q.chapter), normalize(q.question)].join('|||');
    if (!fingerprint.replace(/\|/g, '')) return false;
    if (seen.has(fingerprint)) return false;
    seen.add(fingerprint);
    return true;
  });
}

function historyKey(track: ExamTrack, userId: string) { return `lexexam_attempts_${HISTORY_VERSION}_${track}_${userId}`; }
function seenKey(track: ExamTrack, userId: string) { return `lexexam_seen_${HISTORY_VERSION}_${track}_${userId}`; }

export function readAttemptHistory(track: ExamTrack, userId: string): AttemptRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(historyKey(track, userId)) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export function recordAttempts(track: ExamTrack, userId: string, questions: Question[], answers: Record<string, string>): AttemptRecord[] {
  const history = readAttemptHistory(track, userId);
  const now = Date.now();
  const records: AttemptRecord[] = questions.map(q => ({
    questionKey: `${q._sourceTable || (track === 'bar-council' ? 'questions' : track)}:${q.id}`,
    questionId: q.id,
    subject: q.subject || 'অন্যান্য',
    chapter: q.chapter || 'অধ্যায় উল্লেখ নেই',
    section: q.sectionLabel || sectionLabel(q),
    correct: !!answers[q.id] && answers[q.id] === q.correct_answer,
    selected: answers[q.id] || null,
    correctAnswer: q.correct_answer || '',
    attemptedAt: now
  }));
  // Keep the latest attempt per question for repetition control, while retaining up to 30 attempts per question for analytics.
  const combined = [...history, ...records].slice(-30000);
  try { localStorage.setItem(historyKey(track, userId), JSON.stringify(combined)); } catch (e) { console.warn('Could not persist exam analytics', e); }
  const seen = new Set<string>();
  try { JSON.parse(localStorage.getItem(seenKey(track, userId)) || '[]').forEach((v: string) => seen.add(v)); } catch {}
  records.forEach(r => seen.add(r.questionKey));
  try { localStorage.setItem(seenKey(track, userId), JSON.stringify([...seen].slice(-50000))); } catch {}
  return records;
}

export async function syncAttemptsToCloud(track: ExamTrack, userId: string, records: AttemptRecord[]) {
  const url = (import.meta.env.VITE_LEXAM_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '').trim();
  const token = localStorage.getItem('lexamgo_token');
  if (!url || !key || !token || !records.length) return;
  const payload = records.map(r => ({
    user_id: userId, exam_track: track, question_key: r.questionKey,
    question_id: String(r.questionId), subject: r.subject, chapter: r.chapter,
    section: r.section, selected: r.selected, correct_answer: r.correctAnswer,
    is_correct: r.correct, attempted_at: new Date(r.attemptedAt).toISOString()
  }));
  const response = await fetch(`${url}/rest/v1/exam_question_attempts`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`Attempt sync failed (${response.status})`);
}

export async function hydrateAttemptHistory(track: ExamTrack, userId: string) {
  const local = readAttemptHistory(track, userId);
  const url = (import.meta.env.VITE_LEXAM_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (import.meta.env.VITE_LEXAM_SUPABASE_ANON_KEY || '').trim();
  const token = localStorage.getItem('lexamgo_token');
  if (!url || !key || !token) return local;
  const response = await fetch(`${url}/rest/v1/exam_question_attempts?select=question_key,question_id,subject,chapter,section,selected,correct_answer,is_correct,attempted_at&user_id=eq.${encodeURIComponent(userId)}&exam_track=eq.${track}&order=attempted_at.desc&limit=10000`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` }
  });
  if (!response.ok) return local;
  const rows = await response.json();
  if (!Array.isArray(rows)) return local;
  const cloud: AttemptRecord[] = rows.map((r: any) => ({
    questionKey: r.question_key, questionId: r.question_id, subject: r.subject || 'অন্যান্য',
    chapter: r.chapter || 'অধ্যায় উল্লেখ নেই', section: r.section || 'ধারা উল্লেখ নেই',
    correct: !!r.is_correct, selected: r.selected || null, correctAnswer: r.correct_answer || '',
    attemptedAt: new Date(r.attempted_at).getTime() || Date.now()
  }));
  const mergedMap = new Map<string, AttemptRecord>();
  [...cloud, ...local].forEach(r => mergedMap.set(`${r.questionKey}:${r.attemptedAt}`, r));
  const merged = [...mergedMap.values()].sort((a,b) => a.attemptedAt - b.attemptedAt).slice(-30000);
  try { localStorage.setItem(historyKey(track, userId), JSON.stringify(merged)); } catch {}
  const seen = new Set<string>();
  try { JSON.parse(localStorage.getItem(seenKey(track, userId)) || '[]').forEach((v: string) => seen.add(v)); } catch {}
  merged.forEach(r => seen.add(r.questionKey));
  try { localStorage.setItem(seenKey(track, userId), JSON.stringify([...seen].slice(-50000))); } catch {}
  return merged;
}

function weakChapterScores(history: AttemptRecord[]) {
  const groups = new Map<string, { total: number; correct: number }>();
  history.filter(r => !!r.selected).forEach(r => {
    const key = `${r.subject}|||${r.chapter}`;
    const g = groups.get(key) || { total: 0, correct: 0 };
    g.total++; if (r.correct) g.correct++;
    groups.set(key, g);
  });
  return groups;
}

function sectionBalanced(pool: Question[], count: number, seen: Set<string>, adaptive: boolean, history: AttemptRecord[]): Question[] {
  const available = pool.filter(q => q.is_theory !== true && q.question && q.correct_answer);
  if (!available.length || count <= 0) return [];
  const weak = weakChapterScores(history);
  const sections = new Map<string, Question[]>();
  available.forEach(q => {
    const key = `${q.subject || 'অন্যান্য'}|||${sectionLabel(q)}`;
    const list = sections.get(key) || [];
    list.push(q); sections.set(key, list);
  });
  const sectionEntries = [...sections.entries()].map(([name, rows]) => {
    const unseen = shuffle(rows.filter(q => !seen.has(`${q._sourceTable || 'questions'}:${q.id}`)));
    const repeated = shuffle(rows.filter(q => seen.has(`${q._sourceTable || 'questions'}:${q.id}`)));
    return { name: name.split('|||').slice(-1)[0], unseen, repeated, cursor: 0, score: rows.length ? rows.reduce((sum,q) => {
      const k = `${q.subject || 'অন্যান্য'}|||${q.chapter || 'অধ্যায় উল্লেখ নেই'}`;
      const h = weak.get(k); return sum + (h && h.total ? 1 - h.correct / h.total : 0.5);
    }, 0) / rows.length : 0.5 };
  });
  // In adaptive mode, weaker sections are visited first; otherwise use a shuffled round-robin for even section coverage.
  if (adaptive) sectionEntries.sort((a,b) => b.score - a.score || Math.random() - 0.5);
  else sectionEntries.sort(() => Math.random() - 0.5);
  const selected: Question[] = [];
  const queues = sectionEntries.map(e => ({ ...e, rows: [...e.unseen, ...e.repeated] }));
  // Round-robin ensures no single section dominates when several sections have questions.
  while (selected.length < Math.min(count, available.length)) {
    if (adaptive) {
      const candidates = queues.filter(entry => entry.cursor < entry.rows.length);
      if (!candidates.length) break;
      // Revisit lower-accuracy sections more frequently while still sampling all available sections.
      candidates.sort((a,b) => (b.score / (1 + b.cursor)) - (a.score / (1 + a.cursor)));
      const chosen = candidates[0];
      selected.push(chosen.rows[chosen.cursor++]);
    } else {
      let progressed = false;
      for (const entry of queues) {
        if (entry.cursor < entry.rows.length && selected.length < count) {
          selected.push(entry.rows[entry.cursor++]); progressed = true;
        }
      }
      if (!progressed) break;
    }
  }
  return shuffle(selected);
}

export function selectSmartQuestions(pool: Question[], opts: { track: ExamTrack; userId: string; count: number; adaptive?: boolean; fullModel?: boolean }): Question[] {
  const history = readAttemptHistory(opts.track, opts.userId);
  let seenValues: string[] = [];
  try { seenValues = JSON.parse(localStorage.getItem(seenKey(opts.track, opts.userId)) || '[]'); } catch {}
  const seen = new Set(seenValues);
  if (opts.fullModel && !opts.adaptive) {
    const selected: Question[] = [];
    const used = new Set<string>();
    const addGroup = (rows: Question[], quota: number) => {
      const chosen = sectionBalanced(rows, quota, seen, false, history);
      chosen.forEach(q => { selected.push(q); used.add(`${q._sourceTable || (opts.track === 'bar-council' ? 'questions' : opts.track)}:${q.id}`); });
    };
    if (opts.track === 'bar-council') {
      const syllabus = [
        { keys: ['দেওয়ানী', 'দেওয়ানী', 'দেওয়ানি', 'দেওয়ানি'], count: 20 },
        { keys: ['ফৌজদারী', 'ফৌজদারি'], count: 20 },
        { keys: ['দণ্ডবিধি', 'দন্ডবিধি'], count: 20 },
        { keys: ['সাক্ষ্য'], count: 15 },
        { keys: ['সুনির্দিষ্ট'], count: 10 },
        { keys: ['তামাদি'], count: 10 },
        { keys: ['বার কাউন্সিল', 'বারকাউন্সিল'], count: 5 }
      ];
      const scaled = syllabus.map(group => ({ ...group, quota: Math.floor(group.count * opts.count / 100), remainder: (group.count * opts.count) % 100 }));
      let seatsLeft = opts.count - scaled.reduce((sum, group) => sum + group.quota, 0);
      [...scaled].sort((a,b) => b.remainder - a.remainder).forEach(group => { if (seatsLeft > 0) { group.quota++; seatsLeft--; } });
      scaled.forEach(group => addGroup(pool.filter(q => group.keys.some(k => String(q.subject || '').includes(k))), group.quota));
    } else {
      const generalKeywords = ['বাংলা','ইংরেজি','english','গণিত','math','বিজ্ঞান','science','সাধারণ জ্ঞান','বাংলাদেশ','আন্তর্জাতিক','দৈনন্দিন','সাধারণ'];
      const isGeneral = (q: Question) => generalKeywords.some(k => String(q.subject || '').toLowerCase().includes(k));
      const lawPool = pool.filter(q => !isGeneral(q));
      const generalPool = pool.filter(isGeneral);
      const lawRatio = (Math.floor(Math.random() * 11) + 50) / 100;
      const lawCount = Math.min(opts.count, Math.round(opts.count * lawRatio));
      addGroup(lawPool, lawCount);
      addGroup(generalPool, Math.max(0, opts.count - selected.length));
    }
    // If a syllabus bucket is short, fill the remaining seats from other unseen MCQs.
    const remaining = pool.filter(q => !used.has(`${q._sourceTable || (opts.track === 'bar-council' ? 'questions' : opts.track)}:${q.id}`));
    if (selected.length < opts.count) selected.push(...sectionBalanced(remaining, opts.count - selected.length, seen, false, history));
    return shuffle(selected).slice(0, opts.count);
  }
  if (!opts.adaptive) return sectionBalanced(pool, opts.count, seen, false, history);

  // Adaptive: split by subject + chapter, prioritize chapters with lower historical accuracy.
  const chapters = new Map<string, Question[]>();
  pool.filter(q => q.is_theory !== true && q.question && q.correct_answer).forEach(q => {
    const key = `${q.subject || 'অন্যান্য'}|||${q.chapter || 'অধ্যায় উল্লেখ নেই'}`;
    const rows = chapters.get(key) || []; rows.push(q); chapters.set(key, rows);
  });
  const stats = weakChapterScores(history);
  const entries = [...chapters.entries()].map(([key, rows]) => {
    const s = stats.get(key); const accuracy = s && s.total ? s.correct / s.total : 0.5;
    return { key, rows, accuracy, weight: Math.max(0.25, 1.25 - accuracy) };
  }).sort((a,b) => a.accuracy - b.accuracy);
  const selected: Question[] = [];
  const count = Math.min(opts.count, pool.length);
  // Allocate by weakness weight, then section-balance within each chapter.
  let remaining = count;
  const allocations = entries.map(e => ({ ...e, allocation: 0 }));
  while (remaining > 0) {
    const eligible = allocations.filter(e => e.allocation < e.rows.length);
    if (!eligible.length) break;
    eligible.sort((a,b) => (b.weight / (1 + b.allocation)) - (a.weight / (1 + a.allocation)));
    eligible[0].allocation++;
    remaining--;
  }
  allocations.forEach(e => selected.push(...sectionBalanced(e.rows, e.allocation, seen, true, history)));
  return shuffle(selected).slice(0, count);
}

export function getPerformanceSummary(track: ExamTrack, userId: string) {
  const history = readAttemptHistory(track, userId);
  const aggregate = (keyOf: (r: AttemptRecord) => string) => {
    const map = new Map<string, { total: number; correct: number; wrong: number; latest: number }>();
    history.filter(r => !!r.selected).forEach(r => {
      const key = keyOf(r); const g = map.get(key) || { total: 0, correct: 0, wrong: 0, latest: 0 };
      g.total++; if (r.correct) g.correct++; else if (r.selected) g.wrong++;
      g.latest = Math.max(g.latest, r.attemptedAt); map.set(key, g);
    });
    return [...map.entries()].map(([name, v]) => ({ name, ...v, accuracy: v.total ? Math.round(v.correct / v.total * 100) : 0 })).sort((a,b) => a.accuracy - b.accuracy || b.total - a.total);
  };
  return { history, chapters: aggregate(r => `${r.subject} — ${r.chapter}`), sections: aggregate(r => `${r.subject} — ${r.chapter} — ${r.section}`) };
}
