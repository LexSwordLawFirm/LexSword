import { LESSONS, targetsFor, normal, recallFor, reviewFor } from './lexspeakCurriculum.js';
import { conversations, longScene } from './conversationBank.js';
import { storyContent } from './lessonStoryContent.js';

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
function writingFor(day, lesson, plan) {
  const base = writing[plan.band];
  const patterns = lesson.patterns.join(' / ');
  const topic = lesson.title;
  let task = `আজকের “${topic}” পাঠের ${patterns} গঠন ব্যবহার করে নিজের মতো করে লিখুন। আজকের শেখা শব্দ ব্যবহার করুন এবং প্রতিটি বাক্যের অর্থ ঠিক রাখুন।`;
  if (day === 4) {
    task = 'নিজের নাম, পরিচয় এবং পেশা বা শিক্ষার্থী হিসেবে পরিচয় দিয়ে ২–৩টি সহজ বাক্য লিখুন। My name is … এবং I am … গঠন ব্যবহার করুন।';
  } else if (day === 5) {
    task = 'পরিবারের সদস্যদের পরিচয় করিয়ে ২–৩টি সহজ বাক্য লিখুন। This is my … এবং That is our … গঠন ব্যবহার করুন।';
  } else if (day === 1) {
    task = 'আজ শেখা It is … এবং This is … গঠন দিয়ে পরিচিত জিনিস সম্পর্কে বাক্য লিখুন। Spell …, please ব্যবহার করে একটি অনুরোধও লিখতে পারেন।';
  } else if (day === 2) {
    task = 'Hello …, Good … এবং See you … গঠন ব্যবহার করে কারও সঙ্গে দেখা ও বিদায়ের ২–৩টি বাক্য লিখুন।';
  } else if (day === 3) {
    task = 'Please … এবং Thank you for … গঠন ব্যবহার করে ভদ্রভাবে অনুরোধ ও ধন্যবাদ জানানোর ২–৩টি বাক্য লিখুন।';
  }
  const story = storyContent(day);
  if (story) task = 'আজকের “'+story.title+'” গল্পের ঘটনা বা নিজের সমজাতীয় অভিজ্ঞতা নিয়ে লিখুন। আজকের প্যাটার্ন ('+patterns+') ও গল্পের চাংক ব্যবহার করুন। ভাবনার সূত্র: '+story.prompts[0].question;
  return [base[0], task, base[2]];
}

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
    add(sc.reply, sc.replyBn, source, 'প্রসঙ্গ');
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
    story: storyContent(day),
    writing: writingFor(day, l, plan),
    contrast: connections[[1,11,32,37,64,74,91,107,134,84,165,177].indexOf(day)] || null,
    bridge: day === 1 ? null : anchor.rows[day % 10],
    previous: anchor,
  };
}

// One rendering source for revision. The same sentence may be selected by both
// the word bank and spaced examples, but is presented only once.
export function teachingReview(course, lesson) {
  const used = new Set(lesson.rows.map(r => normal(r.en)));
  const words = course.words.filter(r => r.day !== lesson.day);
  const examples = [];
  for (const r of words) {
    if (!used.has(normal(r.en))) {
      examples.push(r);
      used.add(normal(r.en));
    }
  }
  for (const r of course.examples) {
    if (r.day !== lesson.day && !used.has(normal(r.en))) {
      examples.push(r);
      used.add(normal(r.en));
    }
  }
  return { words, examples };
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
// Reviewed grammar feedback keyed by the exact gap, not a guessed pattern.
const contextHints = {
  "It is ____ bag.": "bag ব্যঞ্জনধ্বনি দিয়ে শুরু; একটি ব্যাগ বোঝাতে a bag।",
  "I say good ____.": "Good morning একটি প্রচলিত সম্ভাষণ; morning এখানে বহুবচন নয়।",
  "Please ____ here.": "Please-এর পর অনুরোধের মূল ক্রিয়া sit।",
  "My name is Lina. I ____ a nurse.": "I-এর সঙ্গে be-এর বর্তমান রূপ am।",
  "This ____ my brother.": "This একবচন; তাই is।",
  "I ____ in Sylhet.": "I-এর সঙ্গে বর্তমান সাধারণ কালে live।",
  "I ____ tired.": "I-এর সঙ্গে feel; feels ব্যবহৃত হয় he/she/it-এর সঙ্গে।",
  "He ____ my uncle. She is my aunt.": "He ও She একবচন; উভয়ের সঙ্গে is।",
  "We ____ at the gate.": "We-এর সঙ্গে are; is বা am নয়।",
  "No, she ____ ready.": "She-এর নেতিবাচক বর্তমান be হলো isn't (is not)।",
  "I ____ a box.": "I-এর সঙ্গে have; has তৃতীয় পুরুষ একবচনে।",
  "These ____ my shoes.": "These একাধিক কাছের বস্তু বোঝায়; তাই are।",
  "Is that ____ phone?": "phone নামটির আগে মালিকানা বোঝাতে your; yours একা বসে।",
  "I can ____ the number eight.": "can-এর পর মূল ক্রিয়া see।",
  "It ____ nine o'clock. We start at ten.": "It-এর সঙ্গে is; nine o'clock দিয়ে সময় বলা হয়েছে।",
  "My class is ____ June.": "মাসের আগে in: in June।",
  "Let's meet ____ Friday.": "সপ্তাহের নির্দিষ্ট দিনের আগে on: on Friday।",
  "There ____ two desks.": "two desks বহুবচন; There are ব্যবহার করুন।",
  "There ____ a park nearby.": "a park একবচন; There is ব্যবহার করুন।",
  "The keys ____ in the drawer.": "keys বহুবচন; তাই are।",
  "I ____ the green one.": "I-এর সঙ্গে like; likes নয়।",
  "My teacher ____ very kind.": "My teacher একবচন; তাই is।",
  "I ____ not like fish.": "I-এর সাধারণ নেতিবাচক বাক্যে do not + মূল ক্রিয়া।",
  "Can I ____ some tea?": "Can I-এর পর মূল ক্রিয়া have।",
  "We need some rice. How ____ rice is left?": "rice অগণনীয়; পরিমাণ জানতে how much।",
  "Do you ____ this shirt in white?": "Do you-এর পর মূল ক্রিয়া have।",
  "I travel ____ bus.": "যাতায়াতের মাধ্যম বোঝাতে by bus।",
  "Turn ____ at the bridge.": "দিক নির্দেশের স্থির প্রকাশ Turn left।",
  "My cousins ____ here.": "My cousins বহুবচন; তাই are।",
  "I'm Jo. I ____ at a bank and live with my sister.": "I-এর সঙ্গে বর্তমান সাধারণ কালে work।",
  "I ____ the mail before breakfast.": "I-এর সঙ্গে check; অভ্যাস বোঝাতে মূল ক্রিয়া।",
  "She ____ calls at reception.": "She একবচন; বর্তমান অভ্যাসে answers।",
  "We usually ____ after lunch.": "We-এর সঙ্গে meet; শেষে s নয়।",
  "I ____ drink coffee after six.": "I-এর নেতিবাচক অভ্যাসে don't + মূল ক্রিয়া।",
  "She ____ work on Sundays.": "She-এর নেতিবাচক অভ্যাসে doesn't + মূল ক্রিয়া।",
  "____ you travel to work by train?": "you-এর সাধারণ অভ্যাস সম্পর্কে প্রশ্নে Do।",
  "When does he ____ work?": "does-এর পরে মূল ক্রিয়া start; starts নয়।",
  "Where ____ you change buses?": "Where do you দিয়ে you-এর যাত্রা সম্পর্কে প্রশ্ন।",
  "I work from home ____ a week.": "twice a week মানে সপ্তাহে দুবার।",
  "First, I ____ my tasks. Then I set priorities.": "I-এর সঙ্গে list মূল ক্রিয়া।",
  "I can ____ dinner on my own.": "can-এর পরে cook; to cook বা cooks নয়।",
  "Can we ____ it in together?": "Can we-এর পর fill it in; মূল ক্রিয়া fill।",
  "Please sign in now. Don't ____ yet.": "Don't-এর পরে enter মূল ক্রিয়া।",
  "I'm ____ better today.": "am-এর পরে চলমান অনুভূতি বোঝাতে feeling।",
  "I'm staying home ____ the roads are flooded.": "because-এর পরে পূর্ণ কারণসূচক বাক্য; because of-এর পরে নামগুচ্ছ।",
  "I can ____ you now.": "can-এর পর hear; ক্রিয়ায় s বা to নয়।",
  "Sorry, I didn't ____ the last word.": "didn't-এর পর মূল ক্রিয়া catch, অতীত রূপ caught নয়।",
  "What ____ your booking number?": "একবচন booking number-এর সঙ্গে is।",
  "I ____ have my key with me.": "I don't have দিয়ে নিজের কাছে কিছু না থাকার কথা বলা হয়।",
  "She ____ a ticket but no map.": "She-এর সঙ্গে has।",
  "I need ____ a book. I'd like to read it tonight.": "need to buy: need-এর পর to + মূল ক্রিয়া।",
  "He ____ to email the office.": "He-এর সঙ্গে needs to; পরের ক্রিয়া email অপরিবর্তিত।",
  "I'd ____ to order some soup.": "I'd like to একটি ভদ্র ইচ্ছা প্রকাশের গঠন।",
  "I enjoy ____ on the train.": "enjoy-এর পর কাজ বোঝালে reading-এর মতো -ing রূপ।",
  "This is ____ my mother.": "কার জন্য বোঝাতে for my mother।",
  "I usually ____ ten minutes early.": "I-এর সঙ্গে arrive; usually অভ্যাস বোঝায়।",
  "May I ____ your name, please?": "May I-এর পর মূল ক্রিয়া have।",
  "Please ____ your receipt and keep the original safe.": "Please-এর পর bring মূল ক্রিয়া।",
  "Let's ____ in pairs.": "Let's-এর পর work মূল ক্রিয়া।",
  "I'm Mina. I'm here ____ the project.": "কেন এখানে এসেছি বোঝাতে to discuss।",
  "I ____ at the station yesterday.": "I-এর অতীত be রূপ was।",
  "Yesterday I ____ the new office.": "Yesterday নির্দিষ্ট অতীত সময়; visit-এর অতীত রূপ visited।",
  "Last week I ____ a boat to an island.": "take-এর অনিয়মিত অতীত রূপ took।",
  "When did you ____ the clinic yesterday?": "did-এর পর leave; left নয়।",
  "I didn't ____ the report.": "didn't-এর পর finish; অতীতের চিহ্ন did-এই আছে।",
  "The meeting took place ____ Monday afternoon.": "সপ্তাহের দিনের সঙ্গে সময়াংশ থাকলে on Monday afternoon।",
  "I ____ checking the figures right now.": "I am + checking: বর্তমানে চলমান কাজ।",
  "I'm busy ____ for a meeting.": "busy + preparing দিয়ে কোন কাজে ব্যস্ত তা বোঝায়।",
  "I was ____ when you called.": "was + driving: অতীতে চলমান কাজ।",
  "I'll ____ the draft now.": "I'll (I will)-এর পর send মূল ক্রিয়া।",
  "We're planning ____ a second shop.": "planning to + open দিয়ে পরিকল্পনা বোঝান।",
  "We ____ meeting on Thursday at three.": "We are meeting: নির্ধারিত আয়োজন প্রকাশ করে।",
  "I'll ____ at the airport at noon.": "I'll-এর পর be মূল ক্রিয়া; ভবিষ্যতে কোথায় থাকবেন।",
  "I have already ____ the invitations.": "have already + sent: present perfect-এ past participle।",
  "Have you ever ____ to a large audience?": "Have you ever + spoken; speak-এর past participle spoken।",
  "I've ____ the research, but I haven't written the introduction yet.": "I've started: have + past participle।",
  "I've worked here ____ March.": "since March সূচনাবিন্দু; for সময়ের দৈর্ঘ্য বোঝায়।",
  "We ____ already locked the doors before you arrived.": "had already locked: আরেক অতীত ঘটনার আগের কাজ।",
  "By Friday I'll have ____ the first draft.": "I'll have completed: নির্দিষ্ট ভবিষ্যৎ সময়ের মধ্যে সম্পন্ন কাজ।",
  "The form ____ checked and the original has been sent.": "The form was checked: অতীতের নিষ্ক্রিয় গঠনে was + past participle।",
  "We must ____ every entry before we sign.": "must-এর পর check মূল ক্রিয়া।",
  "You don't ____ to attend the lunch.": "don't have to মানে বাধ্যতামূলক নয়; must not-এর অর্থ নিষেধ।",
  "You should ____ a short answer each day.": "should-এর পরে record দিয়ে পরামর্শ।",
  "We might ____ the event indoors.": "might-এর পরে move দিয়ে সম্ভাবনা।",
  "I should have ____ before I left.": "should have + called: অতীতে যা করা উচিত ছিল।",
  "Would you mind ____ these names for me?": "Would you mind-এর পর checking-এর মতো -ing রূপ।",
  "Why don't we ____ the work?": "Why don't we + split দিয়ে যৌথ প্রস্তাব।",
  "If you ____, I'll help with the delivery.": "বাস্তব শর্তের If you অংশে agree মূল ক্রিয়া।",
  "If I ____ more time, I'd learn to swim.": "কল্পিত বর্তমান শর্ত If I had, ফল I'd learn।",
  "If I'd known about the delay, I would have ____ the train.": "would have taken: অতীতে ঘটেনি এমন ফলের কল্পনা।",
  "We were late ____ the bridge was closed.": "because-এর পরে পূর্ণ বাক্য the bridge was closed।",
  "We won't stop until everyone ____ spoken.": "everyone একবচন; has spoken।",
  "____ the weather was bad, we agreed to continue.": "Although-এর পরে পূর্ণ বাক্য; despite-এর পরে সাধারণত নাম বা -ing।",
  "This is the person ____ helped us find the station.": "ব্যক্তিকে নির্দেশ করতে relative pronoun who।",
  "The coastal route is ____ than the hill road.": "than-এর সঙ্গে comparative shorter।",
  "This is the ____ reliable of the three options.": "তিনটির মধ্যে সর্বোচ্চ নির্ভরযোগ্যতা বোঝাতে the most reliable।",
  "In my opinion, the offer ____ fair if repairs are included.": "একবচন offer-এর সঙ্গে is।",
  "I agree that the price ____ attractive.": "the price একবচন; looks attractive।",
  "I see your point, but I'd rather ____ for a written quote.": "I'd rather-এর পর মূল ক্রিয়া wait।",
  "We should focus ____ safe drinking water first.": "focus on একটি প্রচলিত ক্রিয়া-অব্যয় গঠন।",
  "I'm afraid the line ____ breaking up.": "the line একবচন; is breaking up চলমান সমস্যা।",
  "Could we ____ it to Thursday afternoon?": "Could we-এর পরে move মূল ক্রিয়া।",
  "It all ____ just after the shop opened.": "begin-এর অতীত began; all এখানে কোনো সহায়ক ক্রিয়া নয়।",
  "Suddenly, the alarm ____ off and everyone stopped.": "go off-এর অতীত went off।",
  "In the end, the guard ____ the missing parcel.": "find-এর অনিয়মিত অতীত found।",
  "He ____ that he had left the parcel at the gate.": "said that; told হলে সাধারণত কাকে বলা হয়েছে তা উল্লেখ করা লাগে।",
  "She asked me where ____ the keys.": "পরোক্ষ প্রশ্নে where-এর পরে কর্তা I, তারপর had put।",
  "According ____ the driver, the shop was already closed.": "উৎস বোঝাতে স্থির প্রকাশ According to।",
  "The problem ____ that orders keep going to the old address.": "the problem একবচন; is that।",
  "I'd like you ____ the leak before Friday.": "would like + ব্যক্তি + to repair।",
  "I'm ____ about the missing parcel.": "I'm calling about: ফোন করার উদ্দেশ্য জানাতে চলমান গঠন।",
  "Could you tell me when ____?": "পরোক্ষ প্রশ্নে when you paid; did you pay নয়।",
  "I'm concerned ____ the delay in getting a replacement.": "concerned about মানে কোনো বিষয় নিয়ে উদ্বিগ্ন।",
  "Do you mean that the seller ____ a second parcel?": "অতীতে পাঠানো বোঝাতে send-এর অতীত sent।",
  "Could I ____ the original receipt?": "Could I-এর পর মূল ক্রিয়া see।",
  "One option is ____ the lock today.": "One option is to replace: to + মূল ক্রিয়া।",
  "We can agree if the owner ____ the installation cost.": "the owner একবচন; If অংশে covers।",
  "The next step is ____ the two estimates.": "The next step is to compare দিয়ে পরের করণীয়।",
  "My understanding ____ that the owner will replace the lock.": "My understanding is that: নিজের বোঝাপড়া জানান।",
  "To recap, the wrong address ____ two failed deliveries.": "অতীতের ফল বোঝাতে caused।",
  "Today I'd like ____ safety outside our school.": "I'd like to discuss; discuss-এর পরে সরাসরি বিষয়, about নয়।",
  "First, I'll ____ the survey results.": "I'll-এর পর cover মূল ক্রিয়া।",
  "Imagine that your child ____ to cross this road in the dark.": "your child একবচন; has to।",
  "Let's ____ to the maintenance plan.": "Let's-এর পরে turn মূল ক্রিয়া।",
  "What ____ most is that drivers can see children early.": "What matters most একটি বিষয় নির্দেশ করে; matters।",
  "Take the crossing near the library, ____ example.": "for example একটি স্থির কথার অংশ।",
  "In other ____, the cheapest bid may cost more over time.": "In other words দিয়ে অন্যভাবে ব্যাখ্যা করুন।",
  "Would you like me ____ how we measured traffic?": "would like + me + to explain।",
  "We're here ____ where to test the new lights.": "উদ্দেশ্য বোঝাতে We're here to decide।",
  "Before we continue, let's ____ what remains unresolved.": "Let's-এর পর মূল ক্রিয়া review।",
  "I'm writing ____ the revised project schedule.": "regarding মানে সম্পর্কে; এর পরে to নয়।",
  "Please find the updated budget ____.": "Please find the budget attached: attached দিয়ে সংযুক্ত অবস্থাটি বোঝানো হয়।",
  "I'm following ____ on the request I sent last week.": "follow up on মানে আগের অনুরোধের অগ্রগতি জানতে চাওয়া।",
  "I propose that we ____ the delivery cost equally.": "propose that we split: প্রস্তাবিত কাজে মূল ক্রিয়া।",
  "We're flexible ____ the payment date, but the deposit is fixed.": "flexible about দিয়ে কোন বিষয়ে নমনীয় তা বলুন।",
  "In return, we could ____ the goods ourselves.": "could-এর পরে collect মূল ক্রিয়া।",
  "I understand that the deadline ____ close, but the estimate is incomplete.": "the deadline একবচন; is close।",
  "We've ____ on the final price and the collection date.": "We've agreed: have + past participle।",
  "My position is that we ____ more time to examine the original.": "We-এর সঙ্গে need।",
  "I ____ that the gate was open when I arrived.": "অতীত পর্যবেক্ষণ বোঝাতে observed।",
  "I ____ for the buyer in this fictional dispute.": "I appear for মানে কোনো পক্ষের হয়ে উপস্থিত হওয়া।",
  "The matter ____ listed for Monday morning.": "the matter একবচন; is listed।",
  "With your permission, I'll ____ with the agreed facts.": "I'll-এর পরে begin মূল ক্রিয়া।",
  "We request an adjournment ____ one page is missing.": "because-এর পর কারণসূচক পূর্ণ বাক্য।",
  "I respectfully ____ that the price was paid in full.": "I respectfully submit: I-এর সঙ্গে মূল ক্রিয়া।",
  "The question is ____ the package reached the buyer by Friday.": "দুটি সম্ভাবনার একটি নিয়ে বিচার্য প্রশ্ন বোঝাতে whether।",
  "Please ____ to page two of the bundle.": "নির্দেশে Please turn to + পৃষ্ঠা।",
  "The delivery log ____ the date of arrival.": "the delivery log একবচন; confirms।",
  "It ____ that we need a clearer copy before drawing a conclusion.": "It follows that: আগের বক্তব্য থেকে সিদ্ধান্ত টানা হয়।",
  "We ask the court ____ a refund under the agreed terms.": "ask + ব্যক্তি/প্রতিষ্ঠান + to order।",
  "Are you asking ____ the receipt is genuine or whether it proves payment?": "পরোক্ষ হ্যাঁ/না প্রশ্নে whether।",
  "Yes, and the bank record ____ that the transfer cleared before noon.": "the bank record একবচন; confirms।",
  "I don't ____ the exact amount after the discount.": "don't-এর পরে know মূল ক্রিয়া।",
  "I accept that the photograph ____ unclear, but the date is independently recorded.": "the photograph একবচন; is unclear।",
  "With respect, I ____ the meaning you give to the final sentence.": "I-এর সঙ্গে question মূল ক্রিয়া।",
  "Returning ____ the delivery record, I have one further point.": "Returning to দিয়ে আগের বিষয়ে ফিরে যাওয়া বোঝান।",
  "The other side ____ that dispatch was sufficient.": "the other side একবচন; argues।",
  "That ____ the fact that the address changed before dispatch.": "That একবচন বক্তব্য নির্দেশ করে; overlooks।",
  "They ____ in weight, although both boxes carry the same label.": "They বহুবচন; differ।",
  "There ____ no proof that the buyer received the notice personally.": "There is no proof; proof এখানে অগণনীয়।",
  "It's possible that the camera ____ switched off during the delivery.": "the camera একবচন; was switched off।",
  "In reply, I ____ that the receipt records payment alone.": "I-এর সঙ্গে submit মূল ক্রিয়া।",
  "Please ____ the vehicle you saw outside the gate.": "Please describe: describe-এর পরে সরাসরি বস্তু, about নয়।",
  "What happened before the alarm ____?": "ring-এর অতীত rang।",
  "I ____ a crash just after eight, but the wall blocked my view.": "hear-এর অতীত heard।",
  "Are you ____ that the clock showed eight when the gate opened?": "Are you certain: be-এর পরে বিশেষণ certain।",
  "Earlier, you ____ that the camera was off. How do you explain this image?": "say-এর অতীত said।",
  "As far as I ____, the meeting ended before sunset.": "I-এর সঙ্গে remember।",
  "If you ____ me, reliable transport matters more than a new waiting room.": "If you ask me একটি মতামত জানানো প্রকাশ।",
  "Let me ____ the importance of access for everyone.": "Let me-এর পরে stress মূল ক্রিয়া।",
  "Our findings ____ that most delays occur after dispatch.": "our findings বহুবচন; show।",
  "I ____ that the buyer returned the item within three days.": "I find that দিয়ে নিজের পর্যবেক্ষণ বা সিদ্ধান্ত জানানো হয়।",
  "In light ____ the missing page, I disagree with the proposed calculation.": "In light of মানে কোনো তথ্য বিবেচনায়।",
  "The court ____ that the item had been returned within the agreed period.": "find-এর অতীত found।",
  "It ____ common ground that the buyer paid the full price before dispatch.": "It is common ground: উভয় পক্ষের সম্মত তথ্য।",
  "The issue for determination ____ whether delivery occurred by the agreed deadline.": "the issue একবচন; is whether।",
  "Under the agreed terms, we must ____ dispatch from delivery.": "must-এর পর distinguish মূল ক্রিয়া।",
  "In this case, the signed record ____ that the parcel arrived on Monday.": "the signed record একবচন; shows।",
  "Even if the seller ____ promptly, my point stands.": "অতীতে কাজ করার উল্লেখে acted।",
  "The evidence ____ that the buyer paid in full and received the goods late.": "the evidence অগণনীয় একবচন; establishes।"
};
export function hintFor(day) {
  const s = sceneAt(day);
  return contextHints[s.gap] || "সঠিক রূপ: "+s.right;
}
export function contextual(day, type) {
  const l = lessonAt(day),
    s = sceneAt(day);
  const hint = hintFor(day);
  const why = s.reply + ' — ' + s.replyBn + ' ' + hint;
  if (type === 'gap') return { ...mc(day, 1, s.gap + ' · ' + s.replyBn, s.right, s.wrong, why, 'grammar'), displayQ: s.gap, };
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

    return mc(day, 3, 'আজকের সংলাপে এই কথার পর কী উত্তর ছিল? ' + l.cue, s.reply, wrong, s.replyBn, 'grammar', -3);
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
    'সংলাপ থেকে বোঝা যায়: ' + s.gist + '।',
    'comprehension',
    -1,
    turns(day),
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
    excerpt,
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
