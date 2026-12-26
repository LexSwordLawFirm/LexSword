// Local-only writing checks for the 180-day speaking curriculum.
// These checks measure practice effort and recall, not semantic correctness.
export function writingTarget(day) {
  const d = Math.max(1, Math.min(180, Number(day) || 1));
  if (d <= 60) return { minWords: 30, minUnique: 12, minSentences: 3, seconds: 20 };
  if (d <= 120) return { minWords: 35, minUnique: 15, minSentences: 3, seconds: 20 };
  return { minWords: 40, minUnique: 18, minSentences: 4, seconds: 20 };
}

export function analyzeWriting(value, day, requiredWords = []) {
  const text = String(value || '').trim();
  const tokens = (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []).map(x => x.toLowerCase());
  const unique = new Set(tokens);
  const sentences = text.split(/[.!?]+/).map(x => x.trim()).filter(x => /[A-Za-z]/.test(x));
  const target = writingTarget(day);
  const required = [...new Set(requiredWords.map(x => String(x || '').toLowerCase()).filter(Boolean))];
  const usedRequired = required.filter(w => tokens.includes(w));
  return {
    ...target,
    words: tokens.length,
    uniqueWords: unique.size,
    sentences: sentences.length,
    requiredWords: required,
    usedRequired,
    missingRequired: required.filter(w => !tokens.includes(w)),
    passed: tokens.length >= target.minWords && unique.size >= target.minUnique && sentences.length >= target.minSentences && (!required.length || usedRequired.length >= Math.min(2, required.length)),
  };
}

export function exactSentenceMatch(value, expected) {
  const normalize = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim().replace(/\s+/g, ' ');
  return Boolean(normalize(expected)) && normalize(value) === normalize(expected);
}

// Match the same case/punctuation/word-order policy used by the course UI.
// No speech recognition is used: these checks verify the learner's typed text.
export function masteryWritingCheck(value, task, day) {
  const normalize = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim().replace(/\s+/g, ' ');
  const words = s => normalize(s).split(' ').filter(w => /[a-z]/.test(w));
  const text = normalize(value);
  const count = words(value).length;
  if (task.expectedText) {
    return { kind: 'exact', required: true, words: count,
      minWords: words(task.expectedText).length,
      passed: exactSentenceMatch(value, task.expectedText) };
  }
  if (task.type === 'words') {
    const requiredWords = [...new Set((task.mainWords || []).map(normalize).filter(Boolean))];
    const actual = new Set(words(value));
    const missingRequired = requiredWords.filter(w => !actual.has(w));
    return { kind: 'vocabulary', required: true, words: count,
      minWords: 10, requiredWords, missingRequired,
      usedRequired: requiredWords.filter(w => actual.has(w)),
      passed: count >= 10 && requiredWords.length > 0 && missingRequired.length === 0 };
  }
  if (!(task.min > 0 || task.type === 'write' || task.type === 'surprise')) {
    return { kind: 'record', required: false, words: count, passed: true };
  }
  const check = analyzeWriting(value, day, task.type === 'write' ? (task.mainWords || []) : []);
  const minWords = Math.max(check.minWords, Number(task.min) || 0);
  const prefix = normalize(task.expectedPrefix);
  const prefixRequired = task.type === 'checkListen' || (task.type === 'final' && task.s === 4);
  const prefixPassed = !prefixRequired || Boolean(prefix && text.startsWith(prefix + ' '));
  return { ...check, kind: 'free', required: true, minWords, prefixRequired, prefixPassed,
    passed: check.passed && check.words >= minWords && prefixPassed };
}
