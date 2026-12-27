// Keep flashcards and reading time derived from the existing, canonical lesson.
import { practicePatterns } from './patternPractice.js';

export function articleReadingSeconds(lesson) {
  const rendered = String(lesson?.paragraph || '').replace(/\[(\d+)\]/g, (_, i) => {
    const item = lesson?.items?.[Number(i)];
    return item ? (item.storyAnchor || item.meaning) + ' ' + item.word + ' ' + item.meaning : '';
  });
  const words = rendered.trim().split(/\s+/u).filter(Boolean).length;
  // 120 displayed words per minute, with a two-minute floor.
  return Math.max(120, Math.ceil(words / 2));
}

export function dailyRecallCards(day, lesson) {
  if (Number(lesson?.day) !== Number(day) || lesson?.items?.length !== 30) return [];
  const vocabulary = lesson.items.map((item, index) => ({
    id: 'v:' + index, kind: 'vocabulary', prompt: item.meaning, answer: item.word,
  }));
  const patterns = practicePatterns(day).map(p => ({
    id: 'p:' + p.id, kind: 'pattern',
    prompt: p.examples?.[0]?.translationBn,
    answer: p.examples?.[0]?.example,
    pattern: p.displayPattern || p.pattern,
  }));
  const cards = [...vocabulary, ...patterns];
  if (!patterns.length || cards.some(c => !c.prompt?.trim() || !c.answer?.trim()) ||
      new Set(cards.map(c => c.id)).size !== cards.length) return [];
  return cards;
}

export function validRecallState(state, day, total) {
  return state?.day === Number(day) && state.total === total &&
    Number.isInteger(state.position) && state.position >= 0 && state.position <= total &&
    typeof state.revealed === 'boolean' &&
    state.ready === (state.position === total) &&
    (!state.ready || !state.revealed);
}
