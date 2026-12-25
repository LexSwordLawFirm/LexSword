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
