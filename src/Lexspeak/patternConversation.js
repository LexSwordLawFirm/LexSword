// Build a short, natural exchange from the exact pattern and examples of the day.
// Generic service-desk filler is never reused as a universal conversation ending.
const cleanLine = value => String(value || '').replace(/^[AB]\s*:\s*/i, '').trim();
const genericFiller = /^(?:is there anything else|anything else|great, thanks for your time|thanks for your time|thank you for your time|is that all)\s*[.!?]*$/i;

const followUps = [
  [/based|workplace|department|branch/i, ['What do you usually do there?', 'Which team do you work with?']],
  [/need to|needs to/i, ['Which task will you do first?', 'When do you need to finish it?']],
  [/want to|would like to/i, ['What makes you interested in that?', 'When would you like to start?']],
  [/going to|plan to|intend to/i, ['When are you planning to do it?', 'Who is going with you?']],
  [/can\b|could you/i, ['When would that be possible?', 'Would you like me to help?']],
  [/should|ought to/i, ['Why do you think that is the best choice?', 'What could happen if you do that?']],
  [/must|have to|has to/i, ['When does it need to be done?', 'Who needs it first?']],
  [/like|love|enjoy|prefer/i, ['What do you like most about it?', 'How often do you do that?']],
  [/live|stay|based|from/i, ['How long have you been there?', 'What do you like about that place?']],
  [/have got|have\b|has\b/i, ['Where did you get it?', 'How often do you use it?']],
  [/there is|there are/i, ['Where can I find it?', 'Is it near the entrance?']],
  [/usually|often|sometimes|always|never|how often/i, ['Has it always been your routine?', 'What do you do on other days?']],
  [/what makes/i, ['Can you give me an example?', 'Why does that make a difference?']],
  [/because|reason/i, ['What happened next?', 'Has the situation changed now?']],
  [/past|used to|when i was/i, ['Do you still do that now?', 'What was different at that time?']],
  [/if\b|unless|when\b/i, ['What will you do in that case?', 'Has that happened to you before?']],
  [/question|what|where|when|why|how/i, ['Could you explain a little more?', 'Can you give me an example?']],
];

const openingFor = pattern => {
  const p = String(pattern || '').toLowerCase();
  if (/based/.test(p)) return ['Where are you based?', 'Which office or department are you based in?'];
  if (/need to|needs to/.test(p)) return ['What do you need to do today?', 'Is there anything you need to finish first?'];
  if (/want to|would like to/.test(p)) return ['What would you like to do?', 'What are you thinking of doing?'];
  if (/going to|plan to/.test(p)) return ['What are you planning to do?', 'Have you made any plans for today?'];
  if (/can\b|could/.test(p)) return ['Can you help me with this?', 'Would you be able to do that?'];
  if (/should|must|have to/.test(p)) return ['What do you think we should do?', 'What needs to be done?'];
  if (/like|love|enjoy|prefer/.test(p)) return ['What do you enjoy doing?', 'Which one do you prefer?'];
  if (/live|stay|from/.test(p)) return ['Where do you live now?', 'Where are you staying at the moment?'];
  if (/have\b|has\b/.test(p)) return ['Do you have one?', 'What do you have with you?'];
  if (/there is|there are/.test(p)) return ['What is available there?', 'Is there a place nearby?'];
  if (/what makes/.test(p)) return ['What makes it interesting for you?', 'What makes that difficult?'];
  if (/how often|usually|often|sometimes/.test(p)) return ['How often do you do that?', 'Is that part of your daily routine?'];
  if (/\?$/.test(p)) return [pattern, 'Could you tell me a little more?'];
  return ['Could you tell me a little about that?', 'How does that work in your daily life?'];
};

export function patternConversation(scene, source = {}, dayOverride) {
  const pattern = String(scene?.pattern || '');
  const examples = (Array.isArray(scene?.lines) ? scene.lines : [])
    .map(cleanLine).filter(Boolean);
  const supplied = (Array.isArray(source?.dialog) ? source.dialog : Array.isArray(scene?.dialogue) ? scene.dialogue : [])
    .map(cleanLine).filter(line => line && !genericFiller.test(line));
  const first = examples[0] || supplied[1] || '';
  const second = examples.find(line => line !== first) || supplied.find(line => !first || line !== first) || '';
  const day = Number(dayOverride || scene?.day || scene?.classNo || 1);
  const openingChoices = openingFor(pattern);
  const opening = openingChoices[(day - 1) % openingChoices.length];
  const followChoices = followUps.find(([rule]) => rule.test(pattern))?.[1] || ['What happened next?', 'How did you decide?'];
  const follow = followChoices[(day - 1) % followChoices.length];

  // Keep an already relevant, pattern-led conversation when it contains no stock filler.
  const patternWords = pattern.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3);
  const suppliedRelevant = supplied.filter(line =>
    patternWords.some(word => line.toLowerCase().includes(word)) ||
    examples.some(example => example && line.toLowerCase().includes(example.toLowerCase().replace(/[.!?]$/, '')))
  );
  if (suppliedRelevant.length >= 4) return suppliedRelevant.slice(0, 6);

  // A "based" conversation is about the learner's workplace location and duties,
  // not a generic customer-service exchange.
  if (/based/.test(pattern.toLowerCase())) {
    const answer = examples.find(line => /\bI'?m based\b/i.test(line)) || first;
    const detail = supplied.find(line => line !== answer && /\b(branch|team|department|office|visit|work)\b/i.test(line) && !genericFiller.test(line))
      || examples.find(line => line !== answer)
      || 'I work with my team there.';
    const result = [opening, answer, 'What do you usually do during the week?', detail].filter(Boolean);
    if (day > 30 && examples[2]) result.push('Do you also work from another branch?', examples[2]);
    return result;
  }

  // Use the day's own model sentences as replies, with follow-up questions tied to its pattern.
  const lines = [opening, first, follow, second].filter(Boolean);
  if (day > 30 && examples[2]) {
    const nextQuestion = followChoices[day % followChoices.length];
    lines.push(nextQuestion, examples[2]);
  }
  if (lines.length >= 4) return lines.slice(0, day <= 30 ? 4 : 6);
  const useful = supplied.filter(line => !genericFiller.test(line) && !lines.includes(line));
  return [...lines, ...useful].slice(0, day <= 30 ? 4 : 6);
}
