// Display-only counts derived from the same sources as the actual lesson.
// Never use these numbers for server gates, marks or course advancement.
import { practicePatterns } from './patternPractice.js';
import { studioSeconds } from './studioRules.js';

const list = value => Array.isArray(value) ? value : [];
const normalize = value => typeof value === 'string'
  ? value.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
      .replace(/[.!?,;:]+$/, '').replace(/\s+/g, ' ').trim()
  : '';

export function lessonOverview(day, lesson, course) {
  const patterns = practicePatterns(day);
  const sentences = new Set();
  const vocabulary = new Set();
  const chunks = new Set();
  const addSentence = text => {
    const key = normalize(text);
    if (key) sentences.add(key);
  };
  const addTerm = text => {
    const key = normalize(text);
    if (!key) return;
    (key.includes(' ') ? chunks : vocabulary).add(key);
  };
  for (const row of [...list(lesson?.rows), ...list(course?.examples)]) addSentence(row?.en);
  for (const row of [...list(lesson?.rows), ...list(course?.words)]) addTerm(row?.word);
  for (const pattern of patterns) {
    for (const row of list(pattern.examples)) addSentence(row?.example);
    for (const row of list(pattern.drillWords)) {
      addSentence(row?.example);
      addTerm(row?.chunk);
    }
  }
  return {
    sentences: sentences.size,
    words: vocabulary.size,
    chunks: chunks.size,
    patterns: patterns.length,
    dialogueLines: list(course?.dialogue).reduce((total, d) =>
      total + list(d?.lines).filter(line => normalize(line)).length, 0),
    studioSeconds: studioSeconds(day),
  };
}
