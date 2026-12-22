import { gaps } from './lexspeakTeachingContent.js';
// No text, recordings or contact information in the learner profile.
// Card [due course day, interval index, calendar due, day last attempted].
export const epoch = (date) => Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
export function markProgress(state, event, day, now, sourceDay = day) {
  const scores = { ...state.scores },
    cards = { ...state.cards },
    days = { ...state.days };
  const today = { ...days[sourceDay] };
  if (event.check) {
    const role = event.check.match(/^role-([0-9])-([0-9])([ab])$/);
    if (role) {
      // One hex digit for two scenarios keeps all 200 turns per day small.
      const i = 20 * Number(role[1]) + 2 * Number(role[2]) + Number(role[3] === 'b');
      const chars = (today.roles || '0'.repeat(50)).split('');
      const j = Math.floor(i / 4);
      chars[j] = (parseInt(chars[j], 16) | (1 << (i % 4))).toString(16);
      today.roles = chars.join('');
    } else today.done = [...new Set([...(today.done || []), event.check])];
  }
  if (event.seconds) today.seconds = (today.seconds || 0) + event.seconds;
  if (event.best) today.best = Math.max(today.best || 0, event.best);

  for (const { skill, source, row, ok, value, practice } of event.items || []) {
    const pct = value ?? (ok ? 100 : 0);
    if (!practice) scores[skill] = [...(scores[skill] || []), pct].slice(-30);
    if (value != null || !source) continue;
    const id = [source, row ?? -1, skill[0]].join(':');
    const prior = cards[id];
    if (!prior && ok) continue;
    if (prior && ok && prior[0] > day && prior[2] > now) continue;
    const level = ok ? prior[1] + 1 : 0;
    if (level >= gaps.length) {
      delete cards[id];
      continue;
    }
    const delay = gaps[level];
    cards[id] = [day + delay, level, now + delay, day];
  }
  days[sourceDay] = today;
  // Bound the existing preference payload even after a long series of mistakes.
  const list = Object.entries(cards);
  const bounded =
    list.length > 360
      ? Object.fromEntries(list.sort((a, b) => a[1][1] - b[1][1] || a[1][0] - b[1][0]).slice(0, 360))
      : cards;
  return { scores, cards: bounded, days };
}
export function assess(questions, form) {
  return questions.flatMap((q, i) => {
    if (q.audioText && form['heard' + i] === 'read') return [];
    return [
      {
        skill: q.skill || (q.audioText ? 'comprehension' : 'vocabulary'),
        row: q.row ?? -1,
        source: q.source,
        ok: form.a[i] === q.answer,
      },
    ];
  });
}
export const average = (values) =>
  values?.length ? Math.round(values.reduce((n, x) => n + x, 0) / values.length) : null;
export function revisionFor(state, day, now) {
  const scores = state.scores || {};
  const ranking = Object.entries(scores)
    .map(([s, v]) => [s, average(v)])
    .filter(([, a]) => a != null)
    .sort((a, b) => a[1] - b[1]);
  const weakest = ranking.find(([, v]) => v < 80)?.[0];
  const due = Object.entries(state.cards || {})
    .filter(([id, [d, , date]]) => Number(id.split(':')[0]) <= day && (day >= d || now >= date))
    .sort((a, b) => a[1][0] - b[1][0] || a[1][1] - b[1][1])
    .map(([id]) => id);
  return {
    weakest,
    due: due.slice(0, weakest ? 6 : 3),
    count: due.length,
    stretch: average(scores.grammar) >= 85 && scores.grammar.length >= 4,
  };
}

export function roleHistory(session) {
  const ids = [];
  for (const [n, digit] of [...(session.roles || '')].entries()) {
    for (let bit = 0; bit < 4; bit++) {
      if ((parseInt(digit, 16) & (1 << bit)) === 0) continue;
      const i = n * 4 + bit;
      ids.push('role-' + Math.floor(i / 20) + '-' + (Math.floor(i / 2) % 10) + (i % 2 ? 'b' : 'a'));
    }
  }
  return ids;
}
