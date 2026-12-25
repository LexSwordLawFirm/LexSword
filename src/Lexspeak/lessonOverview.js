// Display-only counts derived from the same sources as the actual lesson.
// Never use these numbers for server gates, marks or course advancement.
import { practicePatterns } from './patternPractice.js';
import { patternKey } from './dailyMaterial.js';
import { studioSeconds } from './studioRules.js';

const list = value => Array.isArray(value) ? value : [];
const normalize = value => typeof value === 'string'
  ? value.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
      .replace(/[.!?,;:]+$/, '').replace(/\s+/g, ' ').trim()
  : '';

export function lessonOverview(day, lesson, course, material=[]) {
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
  const dialogue = new Set(list(course?.dialogue).flatMap(d=>list(d?.lines)).map(normalize).filter(Boolean));
  const patternKeys=new Set(patterns.map(p=>patternKey(p.displayPattern||p.pattern)).filter(Boolean));
  for(const c of material){
    if(c.pattern)patternKeys.add(patternKey(c.pattern));
    for(const r of list(c.examples))addSentence(r.en);
    for(const r of list(c.terms))addTerm(r.text);
    for(const line of list(c.dialogue)){const k=normalize(line);if(k)dialogue.add(k);}
  }
  return {
    sentences: sentences.size,
    words: vocabulary.size,
    chunks: chunks.size,
    patterns: patternKeys.size,
    dialogueLines: dialogue.size,
    studioSeconds: studioSeconds(day),
  };
}
