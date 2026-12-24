import { normal, LESSONS } from './lexspeakCurriculum';
export const contexts = ['দৈনন্দিন', 'ভ্রমণ', 'কর্মক্ষেত্র'];
export const bn = (n) => String(n).replace(/\d/g, (i) => '০১২৩৪৫৬৭৮৯'[i]);
export const ratio = (a, b) => bn(a) + '/' + bn(b);
export const skills = {
  vocabulary: 'শব্দভাণ্ডার',
  grammar: 'ব্যাকরণ',
  listening: 'শুনে বোঝা',
  interaction: 'কথোপকথন',
  shadowing: 'অনুকরণ',
  speaking: 'বক্তব্য',
};
export const weights = [15, 15, 15, 15, 10, 10, 10, 10];
export const marks = [
  'উচ্চারণ ও স্পষ্টতা',
  'সাবলীলতা ও বিরতি',
  'ব্যাকরণের শুদ্ধতা',
  'শব্দের ব্যবহার',
  'প্রাসঙ্গিক উত্তর ও যোগাযোগ',
];
export const finals = [
  'দৈনন্দিন কথোপকথন',
  'ভ্রমণে ভূমিকা',
  'পেশাগত যোগাযোগ',
  'অপ্রস্তুত বক্তব্য',
  'শুনে উত্তর',
  'উচ্চারণ ও স্পষ্টতা',
  'ব্যাকরণ ও শব্দ',
  'উপস্থাপনা ও আলোচনা',
];
export const challenges = [
  'ছোট উত্তর দিয়ে একটি তথ্য যোগ করুন।',
  'একটি কারণ ও একটি পাল্টা প্রশ্ন যোগ করুন।',
  'অতীতের অভিজ্ঞতা বা পরিকল্পনা বলুন।',
  'কারণ ও বিকল্প ব্যাখ্যা করুন।',
  'আপত্তির জবাব দিয়ে সমাধান প্রস্তাব করুন।',
  'প্রমাণ ও সীমাবদ্ধতা আলাদা করে সিদ্ধান্ত বলুন।',
];
export const errors = {
  rephrase: 'মূল বাক্যটি হুবহু বলেছেন। একই অর্থ রেখে অন্তত একটি শব্দ বা বাক্যের গঠন বদলান।',
  condition: 'শর্ত বোঝাতে if, unless, provided, assuming বা should দিয়ে একটি উপযুক্ত বাক্য বলুন।',
  listen: 'প্রয়োজনীয় অডিওটি আবার শুরু থেকে শেষ পর্যন্ত শুনুন।',
  word: 'উত্তর মেলেনি। অর্থ ও উচ্চারণ মিলিয়ে নিন। তারপর উত্তর আড়াল করে আবার মনে করুন।',
  grammar: 'বাক্যের কর্তা, কাল ও শব্দের ক্রম খেয়াল করুন। নমুনা মিলিয়ে আবার লিখুন।',
  length: 'রেকর্ডটি যথেষ্ট লম্বা হয়নি। সময়ের লক্ষ্য দেখে আবার রেকর্ড করুন।',
  silent: 'যথেষ্ট শব্দ পাওয়া যায়নি। মাইকের কাছে স্বাভাবিক কণ্ঠে আবার বলুন।',
  short: 'নিজের উত্তরে আরও কিছু ভিন্ন ইংরেজি শব্দ ব্যবহার করুন।',
  echo: 'যা বলেছেন তা নমুনার সঙ্গে মেলেনি। ধীরে শুনে শব্দের ক্রম যাচাই করুন।',
  vocabulary: 'আজকের নির্ধারিত শব্দ বাকি আছে। শব্দের বানান ও রূপ মিলিয়ে আরেকবার বলুন।',
  structure: 'মূল পাঠের অন্তত একটি গঠন ব্যবহার করুন। প্রথম কয়েকটি শব্দ নমুনার সঙ্গে মেলান।',
  frame: 'প্রথম বাক্যে দেখানো গঠনটি ব্যবহার করুন। ফাঁকা জায়গায় নিজের কথা বসান।',
  original: 'নমুনার সঙ্গে নিজের একটি নতুন তথ্য যোগ করুন।',
  reason: 'কারণ যোগ করুন। যেমন because বা since দিয়ে পরের অংশ শুরু করুন।',
  ask: 'একটি প্রশ্ন করুন। যেমন What, How, Do বা Could দিয়ে শুরু করতে পারেন।',
  repeat: 'প্রথমে অডিওর বাক্যটি হুবহু বলুন, তারপর নিজের উত্তর যোগ করুন।',
  rubric: 'লক্ষ্য পূরণ হয়নি। সবচেয়ে কম নম্বর পাওয়া দক্ষতা নিয়ে চর্চা করে আবার রেকর্ড করুন।',
  decode: 'এই রেকর্ডটি পড়া যায়নি। রেকর্ড করে আবার শুনুন অথবা হালনাগাদ ব্রাউজার ব্যবহার করুন।',
};
export const advice = [
  'একটি ছোট অংশ বেছে নিন। জোরের শব্দটি শুনে ধীরে ও স্বাভাবিক গতিতে দুবার বলুন।',
  'শ্বাস নেওয়ার জায়গা ঠিক করে বাক্যটি দুই অংশে বলুন। পরেরবার অপ্রয়োজনীয় বিরতি কমান।',
  'কর্তার সঙ্গে ক্রিয়া মেলান। সময় বোঝানোর শব্দ দেখে কাল ঠিক করুন।',
  'একটি পরিচিত শব্দের বদলে পাঠের নির্দিষ্ট শব্দ বসিয়ে একটি তথ্য যোগ করুন।',
  'আগে সরাসরি উত্তর দিন। তারপর একটি কারণ ও প্রাসঙ্গিক প্রশ্ন যোগ করুন।',
];
const labels = {
  repair: 'সংশোধন · শুনে রেকর্ড করুন',
  hear: 'শুনে বলুন',
  warm: 'মুখে বলার প্রস্তুতি',
  recall: 'মনে করুন',
  past: 'দুর্বল শব্দ ফিরে দেখুন',
  back: 'আগের পাঠ মনে করুন',
  echo: 'শুনে অনুকরণ',
  shadow: 'শেষ অনুকরণ',
  gap: 'প্রসঙ্গ থেকে শূন্যস্থান',
  pick: 'সঠিক বাক্য নির্বাচন',
  write: 'লিখে মুখে বলুন',
  quiz: 'তাৎক্ষণিক উত্তর',
  dialog: 'সম্পূর্ণ সংলাপ',
  roleA: 'প্রথম ভূমিকায় বলুন',
  roleB: 'দ্বিতীয় ভূমিকায় বলুন',
  both: 'নিজে পুরো সংলাপ বলুন',
  own: 'নিজের বাক্য গড়ুন',
  surprise: 'শেষ কাজ · রেকর্ড ও লেখা',
  words: 'দশটি শব্দ',
  story: 'অভিজ্ঞতার গল্প',
  role: 'ভূমিকা ও ব্যাখ্যা',
  opinion: 'মতামত ও কারণ',
  ask: 'পাল্টা প্রশ্ন',
  paraphrase: 'অন্যভাবে বলুন',
  talk: 'নোট ছাড়া বক্তব্য',
  checkWord: 'শব্দ যাচাই',
  checkGap: 'ব্যাকরণ যাচাই',
  check0: 'দৈনন্দিন আলাপ',
  check1: 'ভ্রমণের সংলাপ',
  check2: 'কর্মক্ষেত্রে কথা',
  checkListen: 'শুনে জবাব',
  final: 'চূড়ান্ত পরীক্ষা',
};
export function titleFor(code = '') {
  const [type, id] = code.split('.');
  return type === 'final' ? finals[id] : labels[type] || code;
}
export function makeTask(state, ctx) {
  const { route, pos, book, scenes, seed, review, past, failed } = state;
  const code = route[pos] || '',
    [type, part, item] = code.split('.');
  if (type === 'reviewItem') {
    const card = state.revisionItem;
    if (!card || typeof card.answer !== 'string') {
      return { code, type, origin: Number(part), title: 'রিভিউ কার্ড লোড করুন', invalid: true };
    }
    const row = LESSONS[card.day - 1]?.rows?.[card.index];
    const labels = { coreWord: 'মূল শব্দ', coreLine: 'মূল বাক্য', pattern: 'প্যাটার্ন', sentence: 'পরিস্থিতির বাক্য', word: 'শব্দ', chunk: 'চাংক' };
    const prompt = card.prompt || (card.kind === 'coreWord' ? row?.meaning : card.kind === 'coreLine' ? row?.bn : '') || '';
    return { code, type, origin: card.day, title: labels[card.kind] || 'রিভিউ', prompt, answer: card.answer, card, active: false, spoken: false };
  }
  const s = Number(part || 0),
    i = Number(item || 0);
  const { day: d, l, plan } = ctx;
  const active = ['repair', 'hear', 'recall', 'dialog', 'roleA', 'roleB', 'both', 'own', 'surprise'].includes(
    type,
  );
  const checkpoint = type.startsWith('check') || type === 'final';
  const section = active
    ? s
    : /^check[012]$/.test(type)
      ? Number(type.at(-1))
      : type === 'final' && s <= 2
        ? s
        : seed % 3;
  const origin = past?.d || review?.day || d;
  const g = past?.g || review?.scenes[section] || scenes[active ? s : 0];
  const dialog = (past?.book || review?.book || book).dialogs[past ? s : checkpoint ? section : active ? s : 0];
  const example = g.lines[0];
  const id = type === 'checkWord' ? seed % 9 : i;
  const term = id >= 10 ? [g.chunks[id - 10], g.gaps[id - 10]] : g.words[id];
  const surprise = dialog.surprise[(seed + s + failed) % dialog.surprise.length];
  const challenge = challenges[plan.band];
  let prompt = '',
    answer = '',
    sound = '',
    duration = d <= 30 ? 0.8 : d <= 90 ? 1.5 : 2.3;
  let min = d <= 30 ? 2 : d <= 60 ? 4 : d <= 120 ? 6 : 10;
  const mainWords = l.rows.map((r) => r.word);
  const checkClip = review?.scenes[seed % 3].lines[seed % 4];
  const spoken = !['hear', 'recall', 'back', 'past', 'dialog', 'gap', 'pick', 'checkWord', 'checkGap'].includes(
    type,
  );
  const graded = ['own', 'check0', 'check1', 'check2', 'checkListen', 'talk', 'final'].includes(type);
  const body = past?.book || review?.book || book;
  switch (type) {
    case 'repair':
      prompt = 'একই জায়গায় দুবার সমস্যা হয়েছে। শব্দ বা বাক্যটি শুনে রেকর্ড করুন। তারপর সেই প্রশ্ন আবার আসবে।';
      sound = i === 13 ? body.reply : i === 14 ? g.lines[seed % 4] : i === 12 ? example : term[0];
      min = 0;
      duration = 0.45;
      break;
    case 'warm':
      prompt = 'নমুনা শুনে নিজের পরিচিত একটি বিষয়ে একই গঠনে বলুন।';
      sound = example;
      duration = 0.45;
      min = 0;
      break;
    case 'hear':
      sound = [...g.lines, ...g.chunks][i];
      prompt = i < 4 ? 'বাক্যটি শেষ পর্যন্ত শুনুন। তারপর একই ছন্দে বলুন।' : 'এই অংশটি একসঙ্গে বলুন।';
      break;
    case 'recall':
    case 'back':
    case 'past':
    case 'checkWord':
      prompt = term[1];
      answer = term[0];
      break;
    case 'echo':
      prompt = l.rows[s].en;
      duration = 0.45;
      min = i === 5 ? 1 : 0;
      break;
    case 'shadow':
      prompt = 'লেখা না দেখে শুনুন। একই ছন্দে বাক্যটি বলুন।';
      duration = 0.45;
      min = 0;
      break;
    case 'gap':
    case 'checkGap':
      prompt = body.gap;
      answer = body.right;
      break;
    case 'pick': {
      // The gist summarizes the whole dialogue; it is NOT the translation
      // of the sentence the server grades. Keep the server answer and use
      // its matching translation only when the sentence matches exactly.
      const scene = ctx.course.scene;
      prompt = scene?.replyBn && normal(scene.reply) === normal(body.reply)
        ? scene.replyBn
        : body.gap || 'নিচের বাক্যগুলোর মধ্যে ব্যাকরণগতভাবে সঠিক বাক্যটি বাছুন।';
      answer = body.reply;
      break;
    }
    case 'write':
      prompt = ctx.course.writing[1];
      min = body.writing;
      break;
    case 'quiz':
      prompt = book.follow;
      break;
    case 'dialog':
      prompt = 'আগে ছোট সংলাপটি দেখুন। এবার দুইজনের পুরো কথোপকথন একসঙ্গে শুনুন।';
      break;
    case 'roleA':
    case 'roleB':
      prompt =
        type === 'roleA'
          ? 'A হয়ে প্রশ্ন বা কথাটি শুরু করুন। আবার জানতে চান ও আলাপ শেষ করুন।'
          : 'B হয়ে উত্তর দিন ও একটি তথ্য যোগ করুন।';
      duration = 1.2;
      min = 0;
      break;
    case 'both':
      prompt = 'নমুনা ঢেকে নিজের মতো করে দুই ভূমিকায় পুরো আলাপ বলুন।';
      duration = 3.5;
      min = 0;
      break;
    case 'own':
      prompt = 'প্রথমে এই গঠনে নিজের কথা বলুন। ' + challenge;
      break;
    case 'surprise':
      min = 1;
      duration = 0.65;
      prompt = surprise;
      sound = surprise;
      break;
    case 'words':
      prompt = 'বাংলা দেখে আজকের দশটি শব্দ একসঙ্গে বলুন।';
      min = 10;
      duration = 2.2;
      break;
    case 'story':
      prompt = 'নিজের অভিজ্ঞতা বলুন। আগে কী ঘটল, তারপর কী হলো? ' + l.title;
      min = d <= 10 ? 2 : d <= 60 ? 4 : 6;
      break;
    case 'role':
      prompt = l.role + ' · ' + l.brief;
      min = d <= 10 ? 2 : d <= 60 ? 4 : 6;
      break;
    case 'opinion':
      prompt = 'এই প্রস্তাব নিয়ে মত দিন। কারণ জানাতে because, since বা so ব্যবহার করুন।';
      break;
    case 'ask':
      prompt = 'আগের কথাটি পরিষ্কার করতে ইংরেজিতে একটি পাল্টা প্রশ্ন করুন।';
      break;
    case 'paraphrase':
      prompt = 'অর্থ একই রেখে কথাটি নিজের ভাষায় আবার বলুন।';
      break;
    case 'talk':
      prompt =
        (d === 180
          ? 'চূড়ান্ত শুনানি নিয়ে ঘটনা, শর্ত, প্রমাণ, পাল্টা যুক্তি ও প্রতিকার ব্যাখ্যা করুন।'
          : 'আজকের বিষয় নিয়ে শুরু, একটি ঘটনা ও উপসংহারসহ বলুন।') + ' নোট দেখবেন না।';
      duration = d <= 30 ? 15 : d <= 60 ? 30 : d <= 90 ? 45 : 60;
      min = d === 180 ? 60 : d > 120 ? 30 : d > 60 ? 16 : d > 10 ? 8 : 4;
      break;
    case 'check0':
    case 'check1':
    case 'check2':
      prompt = g.task + ' দেখানো গঠন দিয়ে শুরু করুন। ' + challenge;
      break;
    case 'checkListen':
      prompt = 'প্রথমে হুবহু বলুন। তারপর নিজের উত্তর বা আরেকটি তথ্য যোগ করুন।';
      sound = checkClip;
      break;
    case 'final':
      duration = s === 7 ? 60 : 4;
      min = s === 7 ? 45 : s === 5 ? 0 : 12;
      prompt =
        s < 3
          ? g.task + ' নমুনার গঠন দিয়ে শুরু করে দুই ভূমিকায় কথোপকথন তৈরি করুন। একটি সমস্যা ও সমাধান যোগ করুন।'
          : [
              surprise,
              'শোনা বাক্যটি আগে হুবহু বলুন। এরপর কারণসহ জবাব দিন।',
              'জোর, বিরতি ও স্বরভঙ্গি শুনে একই বাক্যটি দুবার বলুন।',
              'আজকের অন্তত একটি শব্দ ও একটি শর্ত ব্যবহার করে নিজের যুক্তি দিন।',
              'প্রমাণ, বিপক্ষের যুক্তি, জবাব ও উপসংহার নিয়ে বলুন। একটি প্রশ্নের উত্তর দিয়ে শেষ করুন।',
            ][s - 3];
      if (s === 3) sound = surprise;
      if (s === 4) sound = checkClip;
      if (s === 5) sound = g.lines[2];
      break;
  }
  if (state.minMs) duration = state.minMs / 1000;
  const needPlay =
    ['repair', 'hear', 'dialog', 'echo', 'shadow', 'checkListen'].includes(type) ||
    (type === 'final' && [4, 5].includes(s));
  return {
    title: titleFor(code),
    code,
    type,
    s,
    i,
    id,
    section,
    active,
    checkpoint,
    origin,
    body,
    g,
    dialog,
    term,
    prompt,
    answer,
    sound,
    example,
    mainWords,
    min,
    duration,
    spoken,
    graded,
    needPlay,
  };
}
export function errorText(err) {
  const m = err?.message || '';
  if (errors[m]) return errors[m];
  if (/lexspeak_mastery|schema cache|lexspeak_progress_v4/.test(m))
    return 'ডেটাবেসে LexSpeak-Mastery.sql আপডেটটি প্রয়োজন।';
  if (/Recording and replay|New recording/.test(m)) return 'নতুন রেকর্ড করুন। তারপর পুরো রেকর্ডটি শুনুন।';
  if (/changed|locked|review due/i.test(m))
    return 'অগ্রগতি বদলেছে বা রিভিউ বাকি। পেজটি রিফ্রেশ করে সঠিক পাঠ খুলুন।';
  if (/sign in/i.test(m)) return 'আবার লগইন করুন।';
  return 'সংযোগ দেখে আবার চেষ্টা করুন। সেভ নিশ্চিত না হওয়া পর্যন্ত পরের কাজ খুলবে না।';
}
export function wordCount(t) {
  return normal(t || '')
    .split(' ')
    .filter((w) => /[a-z]/.test(w)).length;
}
export function reasonFor(g) {
  const p = g.pattern.toLowerCase();
  if (/^(wh|how )/.test(p)) return 'প্রশ্নের শব্দটি আগে বলুন। সহায়ক ক্রিয়া থাকলে সেটি কর্তার আগে রাখুন।';
  if (/^(could|can|would|should|will|may|do|did|does) /.test(p))
    return 'প্রশ্নে সহায়ক ক্রিয়ার পরে কর্তা বলুন। মূল ক্রিয়ার রূপ খেয়াল করুন।';
  if (/^(if |even if |unless |had )/.test(p))
    return 'শর্ত ও ফলের মাঝে অল্প বিরতি দিন। সময় বদলালে দুই অংশের ক্রিয়াও মিলিয়ে নিন।';
  if (/^(let's|please |let me |take |turn |go )/.test(p))
    return 'অনুরোধ বা প্রস্তাবে মূল ক্রিয়া ব্যবহার করুন। স্বর নরম রাখুন।';
  if (/\b(can|could|will|may|must|might|should|would)\b/.test(p))
    return 'সহায়ক ক্রিয়ার পর মূল ক্রিয়া ব্যবহার করুন। বাধ্যবাধকতা ও সম্ভাবনার পার্থক্য শুনুন।';
  if (/^(i'm |i am |he's |she's |it.s |they're |we're |this is |that.s )/.test(p))
    return 'কর্তার সঙ্গে am, is বা are মেলান। পরিচয় দিতে একবচন গণনাযোগ্য পেশার আগে a বা an রাখুন।';
  return 'স্থির অংশটি রেখে ফাঁকা জায়গায় উদাহরণের মতো একই ধরনের শব্দ বা বাক্যাংশ বসান। কাল ও কর্তা মিলিয়ে নিন।';
}
