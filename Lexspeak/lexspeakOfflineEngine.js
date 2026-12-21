/* LexSpeak Offline Speaking Engine — no third-party AI/API key required. */
export const DAILY_TASK_TYPES = [
  'Warm-up','Question practice','Sentence building','Everyday situation','Positive sentences',
  'Negative sentences','Mini dialogue','Explain simply','Reason and result','Sequencing',
  'Clarification','Polite disagreement','Summary','Colleague role-play','Repair misunderstanding',
  'Past-present-future','Paraphrasing','Opinion','Recorded self-review','No-notes challenge'
];

const templates = [
  t => `Speak for 30 seconds: What do you already know about ${t}?`,
  t => `Ask five natural questions about ${t}. Say each question aloud.`,
  t => `Make three clear sentences about ${t}: one positive, one negative and one question.`,
  t => `Describe a real-life situation involving ${t} in four or five sentences.`,
  t => `Give three examples of how ${t} may be useful in everyday life.`,
  t => `Explain one difficulty related to ${t}, then explain how you would solve it.`,
  t => `Create a short question-and-answer dialogue about ${t}. Speak both parts.`,
  t => `Explain ${t} to a beginner using short and simple English sentences.`,
  t => `Give one example, one reason and one result connected with ${t}.`,
  t => `Speak for 45 seconds about ${t}. Use: first, next, after that and finally.`,
  t => `Imagine you did not understand something about ${t}. Ask three polite clarification questions.`,
  t => `Politely disagree with an opinion about ${t}. Give two reasons for your view.`,
  t => `Summarise a conversation about ${t} in two or three sentences.`,
  t => `Role-play with a colleague: explain ${t}, ask whether they understand and answer a follow-up question.`,
  t => `Someone misunderstands you while discussing ${t}. Explain your point in a different way.`,
  t => `Make one past, one present and one future sentence related to ${t}.`,
  t => `Paraphrase this idea in simpler English: “${t} requires clear communication.”`,
  t => `Give a one-minute opinion about why ${t} matters. Support it with an example.`,
  t => `Record yourself explaining ${t}. Listen again and identify one strength and one area to improve.`,
  t => `Without reading notes, speak for 60 seconds about ${t}. Give a beginning, middle and ending.`
];

export function buildDailySpeakingTasks(topic, dayNumber = 1) {
  const safeTopic = topic || 'today’s lesson';
  return templates.map((fn, i) => ({
    id: `day-${dayNumber}-task-${i + 1}`,
    number: i + 1,
    type: DAILY_TASK_TYPES[i],
    prompt: fn(safeTopic)
  }));
}

export function scoreTranscript(transcript, targetText = '') {
  const text = (transcript || '').trim();
  const words = text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
  const unique = new Set(words.map(w => w.toLowerCase()));
  const fillers = (text.match(/\b(um|uh|erm|you know|like|actually)\b/gi) || []).length;
  const sentences = (text.match(/[.!?]+/g) || []).length;
  const targetWords = (targetText.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []).length;
  const lengthScore = Math.min(35, Math.round(words.length / Math.max(20, targetWords || 35) * 35));
  const varietyScore = Math.min(25, Math.round(unique.size / Math.max(12, words.length || 1) * 25));
  const structureScore = Math.min(20, sentences * 5);
  const fillerScore = Math.max(0, 20 - fillers * 4);
  const fluency = Math.min(100, lengthScore + varietyScore + structureScore + fillerScore);
  return {
    wordCount: words.length,
    uniqueWords: unique.size,
    fillerCount: fillers,
    sentenceCount: sentences,
    fluencyScore: fluency,
    pronunciationScore: null,
    feedback: words.length < 15
      ? 'আরও কিছু বলুন। অন্তত ৩–৫টি পূর্ণ বাক্যে উত্তর দেওয়ার চেষ্টা করুন।'
      : fillers > 2
        ? 'আপনার বক্তব্যের দৈর্ঘ্য ভালো। “um/uh” কমিয়ে ছোট বিরতি নিন।'
        : 'ভালো অনুশীলন। এবার একই কথা আরও স্বাভাবিক গতি ও স্পষ্ট বাক্যে বলুন।',
    note: 'এটি transcript-ভিত্তিক অনুশীলন স্কোর; প্রকৃত ধ্বনিগত উচ্চারণ পরীক্ষা নয়।'
  };
}

export function getOfflineRoleplay(dayNumber = 1) {
  const scenarios = [
    { role:'Client conference', counterpart:'Client', opening:'I received a legal notice yesterday. I do not understand what I should do.', objective:'Greet the client, ask about the date and sender of the notice, clarify the facts and explain the next practical step without promising an outcome.', keywords:['could you','when','please','next step'] },
    { role:'Court clerk conversation', counterpart:'Court clerk', opening:'Good morning. What is the purpose of your visit today?', objective:'Explain why you are at the court, identify the case politely and ask where to submit a document.', keywords:['good morning','case number','submit','please'] },
    { role:'Professional phone call', counterpart:'Colleague', opening:'Hello. I am calling about tomorrow’s hearing. Has anything changed?', objective:'Confirm the hearing date, ask about documents and close the call professionally.', keywords:['calling about','confirm','documents','thank you'] },
    { role:'Courtroom submission', counterpart:'Judge', opening:'Counsel, please briefly explain the application.', objective:'Address the court respectfully, state the request, give two reasons and conclude clearly.', keywords:['may it please','respectfully','first','therefore'] },
    { role:'Negotiation meeting', counterpart:'Opposing counsel', opening:'Our client is willing to discuss a practical settlement.', objective:'Acknowledge the proposal, ask about its terms, make a counterproposal and confirm the next step.', keywords:['thank you','proposal','would you consider','agree'] }
  ];
  return scenarios[(Math.max(1, dayNumber) - 1) % scenarios.length];
}

export function analyseRoleplayReply(reply, scenario) {
  const text = (reply || '').toLowerCase();
  const words = text.match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
  const matched = scenario.keywords.filter(k => text.includes(k));
  const score = Math.min(100, Math.round(Math.min(words.length / 45, 1) * 45 + matched.length / scenario.keywords.length * 35 + (/[.!?]/.test(reply || '') ? 10 : 0) + (words.length >= 25 ? 10 : 0)));
  return { score, wordCount: words.length, matched, missing: scenario.keywords.filter(k => !matched.includes(k)), feedback: score >= 80 ? 'ভালো উত্তর। এবার আরও সংক্ষিপ্ত, স্বাভাবিক ও আত্মবিশ্বাসীভাবে বলুন।' : 'উত্তরটি আরেকটু বিস্তারিত করুন। পরিস্থিতির প্রয়োজনীয় তথ্য, ভদ্র ভাষা এবং পরবর্তী পদক্ষেপ উল্লেখ করুন।' };
}
