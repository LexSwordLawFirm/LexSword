import { LESSONS, targetsFor, normal, recallFor, reviewFor } from './lexspeakCurriculum.js';
import { conversations, longScene } from './conversationBank.js';

export const EDITION = 'fluency1';
export const gaps = [1, 3, 7, 14, 30, 60];
export const names = {
  grammar: 'ব্যাকরণ',
  vocabulary: 'শব্দ মনে রাখা',
  comprehension: 'শুনে বোঝা',
  pronunciation: 'উচ্চারণ',
  fluency: 'সাবলীলতা',
};
export const lessonAt = (d) => LESSONS[d - 1];
export const sceneAt = (d) => conversations[d - 1];
const daysBack = (day) => [
  ...new Set([...gaps, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13].filter((i) => i < day).map((i) => day - i)),
];
export const turns = (d) => [lessonAt(d).cue, sceneAt(d).reply, sceneAt(d).follow, sceneAt(d).close];
const connections = [
  ['a bag', 'an apple', 'শব্দের প্রথম ধ্বনি শুনুন। স্বরধ্বনির আগে an, ব্যঞ্জনধ্বনির আগে a।'],
  ['a blue bag', 'the blue bag', 'প্রথমবার অজানা কিছু বললে a বা an। কোনটি তা দুজনেই জানলে the।'],
  ['I work', 'she works', 'বর্তমান অভ্যাসে he, she, it হলে ক্রিয়ায় সাধারণত s যোগ হয়।'],
  ['Does she work?', 'She works.', 'Does বসালে মূল ক্রিয়ায় আর s থাকে না।'],
  ['I went', 'Did you go?', 'অতীতের প্রশ্নে did কাল বোঝায়। মূল ক্রিয়াটি go হয়।'],
  [
    'I finished yesterday.',
    'I have just finished.',
    'নির্দিষ্ট অতীত সময় থাকলে সাধারণত past simple, বর্তমান ফল বোঝাতে present perfect।',
  ],
  ['because it rained', 'because of the rain', 'because এর পর পূর্ণ বাক্য, because of এর পর নাম বা নামগুচ্ছ।'],
  ['Where is it?', 'Do you know where it is?', 'পরোক্ষ প্রশ্নে কর্তা আগে, তারপর ক্রিয়া।'],
  [
    'We need more time.',
    'Could we extend the deadline?',
    'একটিতে প্রয়োজন জানানো হচ্ছে, অন্যটিতে আলোচনার সুযোগ রাখা হচ্ছে।',
  ],
  [
    'The cost may rise.',
    'The cost will rise.',
    'সম্ভাবনা আর নিশ্চিত দাবি আলাদা করুন। অনিশ্চিত হলে may ব্যবহার করুন।',
  ],
  ['I heard a crash.', 'A car hit the gate.', 'প্রথমটি সরাসরি শোনা। দ্বিতীয়টি প্রমাণ ছাড়া অনুমান হতে পারে।'],
  ['The seller sent it.', 'The buyer received it.', 'প্রেরণ ও গ্রহণ আলাদা ঘটনা। যেটির প্রমাণ আছে সেটিই বলুন।'],
];
const writing = [
  ['ছোট পরিচয়', 'দুই বাক্যে পরিচয় দিন বা একটি জিনিসের বর্ণনা লিখুন।', 4],
  ['অনুচ্ছেদ', 'প্রথমে কী হয়, তারপর কী হয় ও শেষে কী হয় লিখুন।', 12],
  ['স্মৃতিচারণ', 'কী ঘটেছিল, তখন আপনি কী করছিলেন এবং পরে কী করবেন লিখুন।', 24],
  ['সারাংশ ও পুনর্লিখন', 'কথোপকথনের মূল বক্তব্য নিজের ভাষায় লিখুন। একটি কারণ ও একটি বিকল্প দিন।', 35],
  ['পেশাগত ইমেইল', 'বিষয়, উদ্দেশ্য, কারণ, করণীয় ও সময়সীমা দিয়ে ইমেইল লিখুন।', 50],
  ['যুক্তি ও সারসংক্ষেপ', 'একটি দাবি, প্রমাণ, বিপরীত যুক্তি ও উত্তর লিখুন। শেষে সাধারণ ভাষায় সিদ্ধান্তটি বলুন।', 70],
];
export function getTeachingLesson(day) {
  const l = lessonAt(day),
    plan = targetsFor(day),
    prior = daysBack(day);
  const scene = sceneAt(day),
    examples = l.rows.map((r) => ({ ...r, day })),
    words = [...examples];
  const unique = new Set(examples.map((r) => normal(r.en)));
  const wordSet = new Set(words.map((r) => r.word));
  const add = (en, bn, source, kind) => {
    if (examples.length >= plan.examples || unique.has(normal(en))) return;
    unique.add(normal(en));
    examples.push({ en, bn, day: source, kind });
  };
  const dialogSize = plan.lines === 5 ? 3 : 4;
  const dialogue = [{ source: day, lines: turns(day).slice(0, dialogSize), model: scene.close }];
  const sceneSize = plan.lines - dialogSize;
  if (sceneSize) {
    const full = longScene(l);
    dialogue.push({ source: day, role: l.role, lines: full.slice(0, sceneSize), model: full[sceneSize] });
  }
  // Model contextual use, recycle older patterns and expand the active word bank.
  for (const source of [day, ...prior]) {
    const old = lessonAt(source),
      sc = sceneAt(source);
    add(sc.reply, sc.gist, source, 'প্রসঙ্গ');
    if (source !== day) {
      const rotation = day % 10;
      for (const r of old.rows.slice(rotation).concat(old.rows.slice(0, rotation))) {
        if (words.length < plan.words && !wordSet.has(r.word)) {
          words.push({ ...r, day: source });
          wordSet.add(r.word);
        }
      }
      for (const p of old.patterns.keys()) {
        const group = old.rows.filter((r) => r.p === p);
        const r = group[(day + source) % group.length];
        add(r.en, r.bn, source, 'ফিরে দেখা');
      }
    }
    if (words.length === plan.words && examples.length === plan.examples) break;
  }
  // At the very start a repeated stem can exhaust the previous day's new words.
  if (words.length < plan.words)
    for (const r of LESSONS.slice(0, day).flatMap((x) => x.rows.map((y) => ({ ...y, day: x.day })))) {
      if (words.length < plan.words && !wordSet.has(r.word)) {
        words.push(r);
        wordSet.add(r.word);
      }
    }
  const anchor = lessonAt(Math.max(1, day - 1));
  return {
    plan,
    scene,
    dialogue,
    examples,
    words,
    writing: writing[plan.band],
    contrast: connections[Math.floor((day - 1) / 15)],
    bridge: day === 1 ? null : anchor.rows[day % 10],
    previous: anchor,
  };
}

function mc(day, seed, q, right, wrong, why, skill, row = -1, audioText = '') {
  const options = [...wrong];
  const answer = (day * 7 + seed * 5 + Math.floor(day / 3)) % 3;
  options.splice(answer, 0, right);
  return { q, options, answer, why, skill, source: day, row, audioText };
}
function tagged(q, day, skill, row = -1) {
  return { ...q, source: q.source || day, skill: skill || (q.audioText ? 'comprehension' : 'grammar'), row };
}
export function hintFor(day) {
  const { right, gap } = sceneAt(day);
  if (
    /(can|could|may|might|must|should|would|will|shall|let.s|don.t|doesn.t|didn.t|.ll|rather) ____/i.test(
      gap,
    ) &&
    !['have', 'has'].includes(right)
  )
    return 'এখানে ক্রিয়ার মূল রূপ “' + right + '” বসবে। তার আগে to বা শেষে s যোগ করবেন না।';
  if (/(enjoy|would you mind|busy) ____/i.test(gap))
    return 'এই গঠনে ক্রিয়ার সঙ্গে ing যোগ করে “' + right + '” বলুন।';
  if (/(have|has|.ve|had) (already )?____/i.test(gap) && !right.startsWith('to '))
    return 'সম্পন্ন কাজ বোঝাতে এখানে past participle “' + right + '” বসান।';
  if (['am', 'is', 'are', 'was', 'were'].includes(right))
    return 'কর্তা ও সময়ের সঙ্গে be-র রূপ মেলান। এখানে সঠিক রূপ “' + right + '”।';
  return lessonAt(day).patternExplanations[0];
}
export function contextual(day, type) {
  const l = lessonAt(day),
    s = sceneAt(day);
  const hint = hintFor(day);
  const why = s.reply + ' · ' + hint;
  if (type === 'gap') return mc(day, 1, s.gap + ' · ' + s.gist, s.right, s.wrong, why, 'grammar');
  if (type === 'edit')
    return mc(day, 2, 'ভুলটি ঠিক করুন — ' + s.errors[0], s.reply, [s.errors[1], s.errors[0]], why, 'grammar');
  if (type === 'reply') {
    // Use short, nearby contrasts rather than unrelated future-level vocabulary.
    const wrong =
      day === 1
        ? ['I am a nurse.', 'I live here.']
        : day === 2
          ? ['It is a bag.', 'At the station.']
          : [sceneAt(day - 1).reply, sceneAt(day > 7 ? day - 6 : day - 2).reply];

    return mc(day, 3, 'আজকের সংলাপে এই কথার পর কী উত্তর ছিল? ' + l.cue, s.reply, wrong, s.gist, 'grammar', -3);
  }
  const alt =
    day === 1
      ? ['ব্যাগটি হারিয়ে গেছে', 'বইটি চেয়ারের নিচে']
      : day === 2
        ? ['ভুল ঠিকানা নিয়ে কথা হচ্ছে', sceneAt(1).gist]
        : [sceneAt(day - 1).gist, sceneAt(day > 7 ? day - 7 : day - 2).gist];
  return mc(
    day,
    4,
    'কথোপকথন শুনুন। কোন কথাটি বোঝা গেল?',
    s.gist,
    alt,
    turns(day).join(' ') + ' · ' + s.gist,
    'comprehension',
    -1,
    turns(day).join(' '),
  );
}
export function roleListening(day) {
  const l = lessonAt(day);
  const excerpt = longScene(l).slice(0, targetsFor(day).lines - 4);
  const alt = [lessonAt(day - 6).brief, lessonAt(day - 12).brief];
  return mc(
    day,
    6,
    'আলোচনাটি শুনুন। কোন পরিস্থিতি নিয়ে তাঁরা কথা বলছেন?',
    l.brief,
    alt,
    l.role + ' · ' + l.brief,
    'comprehension',
    -2,
    excerpt.join(' '),
  );
}
export function wordQuestion(day, i, mode) {
  const l = lessonAt(day),
    r = l.rows[i];
  const decoys = [l.rows[(i + 3) % 10], l.rows[(i + 6) % 10]];
  const why = r.en + ' · ' + r.bn;
  if (mode === 0)
    return mc(
      day,
      i,
      '“' + r.meaning + '” বলার জন্য শব্দটি বাছুন।',
      r.word,
      decoys.map((x) => x.word),
      why,
      'vocabulary',
      i,
    );
  if (mode === 1)
    return mc(
      day,
      i + 2,
      'শুনে বাক্যটির অর্থ বাছুন।',
      r.bn,
      decoys.map((x) => x.bn),
      why,
      'comprehension',
      i,
      r.en,
    );
  if (mode === 2) return tagged(l.choices[i], day, 'grammar', i);
  return tagged(l.quiz[i], day, l.quiz[i].audioText ? 'comprehension' : 'vocabulary', i);
}
export function recallSet(day) {
  return [
    ...recallFor(day).map((q, i) =>
      tagged(q, q.source, i < 10 ? (q.audioText ? 'comprehension' : 'vocabulary') : 'grammar', i < 10 ? i : -1),
    ),
    contextual(day, 'gap'),
    wordQuestion(day, day % 10, 1),
  ];
}
export function choiceSet(day) {
  return [
    ...lessonAt(day).choices.map((q, i) => tagged(q, day, 'grammar', i)),
    contextual(day, 'edit'),
    contextual(day, 'reply'),
  ];
}
export function dailyQuiz(day) {
  const l = lessonAt(day),
    total = targetsFor(day).quiz;
  const prior = daysBack(day),
    questions = [],
    used = new Set();
  function add(item) {
    const key = item.q + '|' + (item.audioText || '') + '|' + item.options[item.answer];
    if (questions.length >= total || used.has(key)) return;
    used.add(key);
    questions.push(item);
  }
  // Keep all cumulative exam items on days 60, 120 and 180.
  l.quiz
    .filter((q) => q.source)
    .forEach((q) => {
      const i = lessonAt(q.source).quiz.findIndex((other) => other.options === q.options);
      add(
        tagged(
          q,
          q.source,
          q.audioText ? 'comprehension' : i >= 10 ? 'grammar' : 'vocabulary',
          i >= 10 ? -1 : i,
        ),
      );
    });
  if (day >= 31) add(roleListening(day));
  add(contextual(day, 'listen'));
  add(contextual(day, 'gap'));
  add(contextual(day, 'reply'));
  add(tagged(l.quiz[10 + l.patterns.length], day, 'grammar'));
  if (prior.length) add(wordQuestion(day - 1, (day + 2) % 10, 0));
  for (let i = 0; i < 4; i++) add(wordQuestion(day, (day + i) % 10, i % 3));
  for (let i = 0; i < 10; i++) {
    add(wordQuestion(day, (i + day + 4) % 10, 3));
    if (i < prior.length) {
      const d = prior[i];
      add(contextual(d, ['listen', 'gap', 'reply'][i % 3]));
      add(wordQuestion(d, (i * 3 + day) % 10, (i + 1) % 3));
    }
    if (i < l.patterns.length) add(tagged(l.quiz[10 + i], day, 'grammar'));
  }
  for (let i = 0; i < 10; i++) add(wordQuestion(day, i, 1));
  return questions;
}
export function masterySet(days, type) {
  return days.flatMap((day) => [
    ...reviewFor([day], type).map((q, i) =>
      tagged(
        q,
        day,
        i ? 'grammar' : q.audioText ? 'comprehension' : 'vocabulary',
        i ? -1 : (day + (type === 'month' ? 5 : 1)) % 10,
      ),
    ),
    contextual(day, 'listen'),
    contextual(day, type === 'month' ? 'reply' : 'gap'),
    ...(type === 'month' ? [day >= 31 ? roleListening(day) : wordQuestion(day, (day + 2) % 10, 1)] : []),
  ]);
}
