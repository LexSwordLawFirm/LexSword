// Display-only consolidation. The original row indices remain the gate IDs.
export const sentenceKey = text => String(text ?? '').trim().toLowerCase()
  .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');

export function requiredForPattern(pattern, rows) {
  const core = /^core-\d+-(\d+)$/.exec(pattern.id);
  return core ? rows.flatMap((row, index) =>
    row.p === Number(core[1]) - 1 ? [{row, index}] : []) : [];
}

// Prefer the original gated listening control when a model is also a core row.
// A drill keeps its chunk audio even when its full model is elsewhere in this card.
export function patternListeningLayout(pattern, required = []) {
  const byText = new Map();
  for (const item of required) {
    const key = sentenceKey(item.row.en);
    if (!byText.has(key)) byText.set(key, []);
    byText.get(key).push(item);
  }
  const used = new Set();
  const shown = new Set(required.map(item => sentenceKey(item.row.en)));
  const examples = pattern.examples.map(row => {
    const key = sentenceKey(row.example);
    const matches = (byText.get(key) || []).filter(item => !used.has(item.index));
    matches.forEach(item => used.add(item.index));
    shown.add(key);
    return {row, required: matches};
  });
  const drills = pattern.drillWords.map(row => {
    const key = sentenceKey(row.example);
    const showExample = !shown.has(key);
    shown.add(key);
    return {row, showExample};
  });
  return {examples, drills, remaining: required.filter(item => !used.has(item.index))};
}

export function additionalPreparationExamples(courseExamples, coreRows, patterns) {
  const taught = new Set([
    ...coreRows.map(row => row.en),
    ...patterns.flatMap(pattern => [...pattern.examples, ...pattern.drillWords].map(row => row.example)),
  ].map(sentenceKey));
  return courseExamples.filter(row => {
    const key = sentenceKey(row.en);
    if (taught.has(key)) return false;
    taught.add(key);
    return true;
  });
}
