/* Browser-native speaking tools. No paid AI API or API key. */
export const DAILY_TASK_TYPES = [
  'Warm-up',
  'Question practice',
  'Sentence building',
  'Everyday situation',
  'Positive / negative',
  'Mini dialogue',
  'Explain simply',
  'Give reasons',
  'Sequence events',
  'Clarification',
  'Polite disagreement',
  'Summarise',
  'Role-play',
  'Repair misunderstanding',
  'Past-present-future',
  'Paraphrasing',
  'Opinion',
  'One-minute talk',
  'Record and review',
  'No-notes challenge',
];
// Text alone cannot measure fluency or pronunciation.
export function scoreTranscript(transcript) {
  const words = (transcript || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
  const unique = new Set(words.map((w) => w.toLowerCase()));
  return { wordCount: words.length, uniqueWords: unique.size };
}
// Situations are fictional. The first and second turns serve different purposes:
// respond to a request, then adapt to an unexpected change.
const groups = [
  [
    'Everyday',
    'একটি ছোট উত্তর দিন, তারপর একটি প্রশ্ন করুন।',
    [
      'Is this your bag?|What colour is yours?',
      'Good morning. What is your name?|Can you spell it for me?',
      'Who is that at the door?|Is she here for lunch?',
      'Where is my pen?|Can you show me?',
      'How many cups do we need?|One more guest is coming.',
      'What time is the class?|Can we meet before class?',
      'Is there a chair here?|Where can I find another one?',
      'Are you tired?|Would you like a break?',
      'What would you like to eat?|We have no rice today.',
      'Do you live near here?|How do you get home?',
    ],
  ],
  [
    'Travel & shopping',
    'কী চান জানান এবং বিকল্প বেছে নিন।',
    [
      'Where would you like to go?|The bus is full.',
      'Which shirt would you like?|We only have it in blue.',
      'Do you need a return ticket?|The last train leaves at six.',
      'How much fruit would you like?|The apples cost more today.',
      'Can I help you find your hotel?|That road is closed.',
      'Is this your suitcase?|Please tell me what is inside.',
      'Where should I drop you off?|I cannot stop at the gate.',
      'Would you like a window seat?|There is a seat near the door instead.',
      'What is wrong with these shoes?|We can offer another size.',
      'Which way is the post office?|I need a route without stairs.',
    ],
  ],
  [
    'Telephone',
    'পরিচয় দিন, অস্পষ্ট তথ্য আবার শুনে নিশ্চিত করুন।',
    [
      'May I speak to the manager?|Can I leave a message instead?',
      'Could you confirm your appointment?|We need to move it to Friday.',
      'Can you hear me now?|I missed the last number.',
      'What is your order number?|I can only see yesterday’s orders.',
      'When should I call you back?|I am in a meeting until three.',
      'Could you spell the street name?|Was that B or D?',
      'Which department do you need?|The line is busy.',
      'Are you joining the call?|The meeting link has changed.',
      'Can you collect the parcel?|Please bring your receipt.',
      'Did you receive my email?|Can I send it to a different address?',
    ],
  ],
  [
    'Office',
    'কাজ ভাগ করুন, বাধা এলে পরিকল্পনা বদলান।',
    [
      'Can you print the agenda?|The printer is out of paper.',
      'Who checks the orders?|One name is missing.',
      'When do you start work?|We need help half an hour earlier.',
      'Can you take notes today?|Please send a summary before lunch.',
      'Where do we keep the invoices?|The folder is empty.',
      'Can we change shifts tomorrow?|I can only work until five.',
      'How do I submit this form?|I cannot find the reference number.',
      'What should I bring to the meeting?|The client wants two copies.',
      'Could you show me the new office?|We have only ten minutes.',
      'Are you free to help with the report?|The figures will arrive late.',
    ],
  ],
  [
    'Interview',
    'নিজের অভিজ্ঞতা দিয়ে উত্তর দিন। ফলাফল স্পষ্ট করুন।',
    [
      'Tell me about your first day at work.|What would you do differently now?',
      'What did you learn on your last trip?|How have you used that lesson since?',
      'Describe a deadline you missed.|What changed afterwards?',
      'What are you working on this week?|Why is that your priority?',
      'What do you plan to learn next year?|How will you measure progress?',
      'When have you solved a problem alone?|Who checked the result?',
      'How do you handle unexpected feedback?|Give a recent example.',
      'Tell me about a difficult phone call.|How did the caller respond?',
      'Have you ever taught someone a skill?|How did you check understanding?',
      'What would you do with an extra hour?|What would you stop doing?',
    ],
  ],
  [
    'Academic discussion',
    'একটি দাবি, উদাহরণ ও সীমাবদ্ধতা বলুন।',
    [
      'Should classes start later?|What about students who work in the evening?',
      'How would you improve the library?|What if the budget were cut in half?',
      'Should we record lectures?|Some students dislike being recorded.',
      'What makes group projects useful?|How should we divide the marks?',
      'Can a small survey guide our decision?|Who was left out of your sample?',
      'How should we teach speaking?|What could a shy learner do first?',
      'Is online learning more flexible?|Some students have no reliable connection.',
      'What caused the fall in attendance?|Can you rule out other causes?',
      'Which source would you trust?|The newer study has fewer participants.',
      'Could you summarise the main finding?|Explain it without technical terms.',
    ],
  ],
  [
    'Client interview',
    'কল্পিত ঘটনা শুনে তথ্য ও অনুমান আলাদা করুন।',
    [
      'My parcel never arrived.|The tracking record says it was delivered.',
      'I paid twice for the same order.|One payment might still be pending.',
      'The receipt lists the wrong address.|I corrected it by phone.',
      'My landlord offered to change the lock.|We never discussed the cost.',
      'The supplier missed our deadline.|We changed the order last week.',
      'I cannot find the original agreement.|I have a photo of the last page.',
      'The appointment was cancelled without warning.|There was a message in my spam folder.',
      'I remember seeing a van.|I could not see the driver.',
      'The item was damaged when I opened it.|I took the photo the next day.',
      'I want to change my earlier account.|I have just found an old diary entry.',
    ],
  ],
  [
    'Presentation',
    'মূল কথা বলুন, শ্রোতার আপত্তির উত্তর দিয়ে শেষ করুন।',
    [
      'Why should we improve the school crossing?|How would you test the idea?',
      'What is the aim of your project?|Explain it in one sentence.',
      'Could you walk us through the budget?|What is the biggest uncertainty?',
      'Why did you choose this site?|The other site is cheaper.',
      'What did your team find?|How representative was the sample?',
      'How will the new timetable work?|Give an example for a part-time worker.',
      'What is the biggest problem with the current plan?|What would you keep?',
      'Why did the pilot take longer than expected?|Can we still meet the deadline?',
      'How would you explain this process to a newcomer?|Which step causes the most confusion?',
      'What decision do you need from us?|Give us a thirty-second summary.',
    ],
  ],
  [
    'Negotiation',
    'শর্ত দিন, পাল্টা প্রস্তাব বিবেচনা করুন, সিদ্ধান্ত নিশ্চিত করুন।',
    [
      'Can you reduce the price by ten percent?|We could collect the goods ourselves.',
      'We need delivery by Friday.|Would a partial delivery help?',
      'Could you pay the full balance today?|We might accept two instalments.',
      'Will you extend the warranty?|We can offer a longer contract.',
      'Who should pay for replacing the lock?|I can cover the materials only.',
      'Can we share the meeting room?|We both need it at noon.',
      'We need more time to review the draft.|The launch date cannot change.',
      'Could we cancel without a fee?|The supplier has already ordered materials.',
      'Can you take on a second project?|We can move the first deadline.',
      'Will you accept a replacement?|The original model is no longer available.',
    ],
  ],
  [
    'Courtroom',
    'কাল্পনিক শুনানি। প্রমাণ উল্লেখ করে বিপরীত যুক্তির জবাব দিন।',
    [
      'Whom do you represent today?|Which fact is still disputed?',
      'Why are you asking for more time?|What can be decided today?',
      'Where is the original receipt?|The copy does not show a signature.',
      'Does the photograph establish the date?|Who took it?',
      'How can you identify the driver?|You said the street was dark.',
      'Why should we rely on the delivery log?|The entry was made two days later.',
      'Does the witness remember the exact time?|What supports that recollection?',
      'What is your alternative explanation?|What evidence would distinguish the two accounts?',
      'Why does the date of arrival matter?|The seller posted the goods on time.',
      'What precise outcome are you seeking?|State your strongest reason in one sentence.',
    ],
  ],
];
export function buildRoleplayScenarios() {
  return groups.flatMap(([category, task, lines], g) =>
    lines.map((line, i) => {
      const [opening, follow] = line.split('|');
      return { id: 'role-' + g + '-' + i, category, opening, task, follow, title: opening };
    }),
  );
}
export const scenarios = buildRoleplayScenarios();
export function roleFor(day) {
  const start = [0, 2, 4, 5, 7, 8][Math.floor((day - 1) / 30)];
  const n = (day - 1) % 30;
  return scenarios[(start + (n % 2)) * 10 + (Math.floor(n / 2) % 10)];
}
export function buildDailySpeakingTasks(lesson, plan) {
  const { day, rows, cue, role, partner, model } = lesson;
  const word = (i) => rows[(day + i) % 10].word;
  const beginner = day <= 30,
    adv = day > 120;
  const prompts = [
    'এই প্রশ্নের ছোট উত্তর দিন। ' + cue,
    '“' + word(0) + '” নিয়ে ' + (beginner ? 'একটি' : 'তিনটি') + ' প্রশ্ন করুন।',
    '“' + word(1) + '” দিয়ে একটি বাক্য বানিয়ে প্রশ্নে বদলান।',
    'বাসায় বা কাজে “' + word(2) + '” কখন বলবেন? একটি দৃশ্য অভিনয় করুন।',
    'বাক্যটির বিপরীত বলুন। ' + rows[0].en,
    role + ' · একবার প্রশ্নকারী, একবার উত্তরদাতা হন। ' + partner,
    '“' + word(3) + '” শব্দটি না বলে সেটি বোঝান।',
    beginner
      ? 'আপনার পছন্দের একটি শব্দ বলুন। কেন পছন্দ, এক কথায় জানান।'
      : 'নিজের উত্তর সমর্থন করুন। কারণ ও ফলাফল বলুন। ' + cue,
    beginner
      ? 'প্রথমে একটি জিনিসের নাম, পরে তার রং বলুন।'
      : 'First, next, finally দিয়ে ঘটনাটি সাজান। ' + lesson.brief,
    'আবার শুনতে চান। ' +
      (beginner ? '“Again, please.”' : '“Could you repeat …?”') +
      ' বলে নির্দিষ্ট তথ্যটি জেনে নিন।',
    'ভদ্রভাবে দ্বিমত জানান। ' + (beginner ? '“No, thank you.”' : model),
    'মূল কথাটি এক বাক্যে বলুন। ' + model,
    'ভূমিকা বদলে কথা বলুন। ' + lesson.brief,
    'অন্যজন “' + word(4) + '” শব্দটি ভুল শুনেছে। বানান বলুন ও বাক্যে ব্যবহার করুন।',
    beginner ? 'আজ ও আগামীকাল নিয়ে দুটি ছোট বাক্য বলুন।' : 'অতীত, বর্তমান ও ভবিষ্যৎ মিলিয়ে তিনটি বাক্য বলুন। ' + cue,
    'আরও সহজ ভাষায় বলুন। ' + rows[5].en,
    'এই পরিস্থিতিতে আপনি কী চাইতেন? ' + lesson.brief,
    (beginner ? '১৫ সেকেন্ড' : 'এক মিনিট') + ' না থেমে বলার চেষ্টা করুন। ' + cue,
    'নমুনা রেকর্ড করুন। শুনে একটি উন্নতি করে আবার বলুন। ' + rows[8].en,
    'নোট সরিয়ে উত্তর দিন। ' + partner,
    'দুটি শব্দ একই বক্তব্যে আনুন। ' + word(5) + ' · ' + word(7),
    'আপনার সঙ্গী তাড়ায় আছেন। ' + cue + ' দশ সেকেন্ডে উত্তর দিন।',
    'একজন বন্ধুর পর এবার একজন অপরিচিতকে একই কথা বলুন। ' + model,
    'কাজটি দেরি হলে কী হতো? If দিয়ে শুরু করুন। ' + lesson.brief,
    'এই বক্তব্যের বিকল্প দিন। ' + model,
    'সঙ্গীর বক্তব্য ছোট করে বলে নিশ্চিত হন। ' + partner,
    'এই মতের বিরুদ্ধে বলুন, তারপর সমর্থনে বলুন। ' + model,
    'প্রথমে প্রস্তাব দিন, পরে শর্ত বদলে উত্তর দিন। ' + lesson.brief,
    'শ্রোতা প্রশ্ন করে থামিয়েছেন। জবাব দিয়ে বক্তব্যে ফিরুন। ' + cue,
    'একমত হওয়া ও অমীমাংসিত বিষয় আলাদাভাবে বলুন। ' + lesson.brief,
  ];
  const extra = [
    'Word pair',
    'Quick answer',
    'Register',
    'What if',
    'Alternatives',
    'Check back',
    'Debate',
    'Negotiate',
    'Interruption',
    'Closing',
  ];
  return prompts.slice(0, plan.activities).map((prompt, i) => ({
    id: 'd' + day + 't' + i,
    number: i + 1,
    type: [...DAILY_TASK_TYPES, ...extra][i],
    prompt,
    min: beginner ? 1 : day <= 60 ? 3 : adv ? 10 : 5,
  }));
}
