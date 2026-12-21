// LexSpeak 180-day curriculum engine. Content is authored as structured learning prompts.
// Each day has 20 distinct speaking tasks; each weekly block ends with a review checkpoint.
const phases = [
{month:1,title:'Confidence & sentence foundations',topics:['Introduce yourself','Greetings and polite expressions','Daily routine','Family and relationships','Home and neighbourhood','Food and ordering','Time, dates and appointments','Numbers and money','Directions and transport','Shopping and services','Likes, dislikes and preferences','Describing people','Describing places','Present simple: habits','Present continuous: now','Be, have and do','Yes/no questions','Wh- questions','Short answers and follow-up','Polite requests','Making and responding to offers','Asking for repetition','Spelling names and addresses','Telephone basics','Talking about yesterday','Talking about tomorrow','Simple explanations','Giving instructions','A one-minute self-introduction','Month-one speaking checkpoint']},
{month:2,title:'Everyday fluency & grammar patterns',topics:['Past simple: completed events','Past continuous: background events','Future with will','Going to: plans','Present perfect: experience','Comparing people and things','Countable and uncountable nouns','Articles in everyday speech','Prepositions of place','Prepositions of time','Can, could and would','Should and must','Have to and need to','Because, so and therefore','But, although and however','First, next and finally','Explaining a problem','Making a complaint politely','Apologising and responding','Inviting and accepting','Declining politely','Making arrangements','Changing an appointment','Giving a short update','Retelling a story','Asking for clarification','Giving reasons','Expressing certainty and doubt','Two-minute everyday talk','Month-two fluency checkpoint']},
{month:3,title:'Listening, pronunciation & spontaneous speaking',topics:['Word stress','Sentence stress','Connected speech','Weak forms','Intonation in questions','Intonation in statements','Consonant clarity','Vowel contrasts','Final sounds and plurals','Past-tense endings','Listening for key words','Listening for numbers and dates','Shadowing short phrases','Shadowing a dialogue','Chunking long sentences','Paraphrasing simple ideas','Thinking in idea groups','Speaking without translating','Describing a picture','Comparing two options','Giving directions clearly','Explaining a process','Summarising a short text','Agreeing and disagreeing','Giving an opinion with reasons','Handling interruptions','Speaking under time pressure','Three-minute talk','Recorded self-review','Month-three speaking checkpoint']},
{month:4,title:'Professional & legal English',topics:['Welcoming a client','Client identity and background','Taking a client history','Asking open questions','Clarifying dates and events','Building a chronology','Explaining confidentiality','Explaining legal fees','Explaining a legal process','Explaining risk and uncertainty','Explaining documents','Requesting missing documents','Writing and discussing instructions','Making a telephone update','Email and meeting language','Addressing the court respectfully','Seeking permission to proceed','Introducing a submission','Making a concise submission','Citing a provision in speech','Referring to a precedent','Making an objection','Responding to an objection','Examination-in-chief questions','Cross-examination questions','Re-examination questions','Explaining an order','Explaining an adjournment','Summarising a case file','Month-four legal English checkpoint']},
{month:5,title:'Advocacy, negotiation & professional performance',topics:['Opening a negotiation','Identifying interests','Making a proposal','Making a counterproposal','Concessions and trade-offs','Settlement language','Without-prejudice discussion','Managing a difficult client','Managing expectations','Delivering bad news tactfully','Presenting a case theory','Structuring oral submissions','Signposting an argument','Distinguishing a precedent','Addressing weaknesses','Answering judicial questions','Responding under pressure','Handling an unfamiliar question','Professional disagreement','Diplomatic correction','Chairing a meeting','Giving a formal presentation','Using visual aids in speech','Question-and-answer session','Mediation language','Arbitration language','Commercial contract discussion','Professional networking','Five-minute case presentation','Month-five performance checkpoint']},
{month:6,title:'Advanced fluency & integrated mastery',topics:['Complex sentence control','Conditionals in professional speech','Passive voice in legal explanations','Reported speech and attribution','Hedging and cautious language','Nuance and precise word choice','Abstract reasoning','Evidence-based argument','Analysing conflicting accounts','Explaining causation','Explaining legal remedies','Comparing legal options','Client conference simulation','Witness conference simulation','Negotiation simulation','Moot court: opening','Moot court: submissions','Moot court: judicial questions','Moot court: closing','Fast listening and note-taking','Accent adaptation strategies','Repairing communication breakdown','Spontaneous problem-solving','Impromptu professional talk','Case summary from a brief','Responding to opposing counsel','Ethical communication and tone','Final vocabulary retrieval','Final integrated speaking assessment','Six-month graduation review']}
];
const taskPatterns = [
  (t)=>`Give a 30-second explanation of ${t.toLowerCase()} in simple English.`,
  (t)=>`Ask five natural questions about ${t.toLowerCase()}.`,
  (t)=>`Answer: “Could you explain ${t.toLowerCase()}?”`,
  (t)=>`Describe a real situation involving ${t.toLowerCase()} in 4–5 sentences.`,
  (t)=>`Make three positive sentences about ${t.toLowerCase()}.`,
  (t)=>`Make two negative sentences and correct one common mistake about ${t.toLowerCase()}.`,
  (t)=>`Create a short question-and-answer dialogue about ${t.toLowerCase()}.`,
  (t)=>`Explain ${t.toLowerCase()} to a beginner without using difficult words.`,
  (t)=>`Give an example, a reason and a consequence related to ${t.toLowerCase()}.`,
  (t)=>`Speak for 45 seconds using “first”, “then” and “finally” about ${t.toLowerCase()}.`,
  (t)=>`Ask for clarification politely in a conversation about ${t.toLowerCase()}.`,
  (t)=>`Disagree politely with a statement about ${t.toLowerCase()} and give a reason.`,
  (t)=>`Summarise a short conversation about ${t.toLowerCase()} in two sentences.`,
  (t)=>`Role-play: you are explaining ${t.toLowerCase()} to a colleague.`,
  (t)=>`Role-play: a listener misunderstands ${t.toLowerCase()}; clarify your meaning.`,
  (t)=>`Use a past, present and future sentence connected to ${t.toLowerCase()}.`,
  (t)=>`Paraphrase this idea in simpler words: “${t} requires clear communication.”`,
  (t)=>`Give a 60-second answer about why ${t.toLowerCase()} matters.`,
  (t)=>`Record yourself speaking about ${t.toLowerCase()}, listen back and identify one improvement.`,
  (t)=>`Do a no-notes final response: speak for 60 seconds about ${t.toLowerCase()}.`
];
export const LEXSPEAK_CURRICULUM = phases.flatMap((p,pi)=>p.topics.map((topic,di)=>({
  day:pi*30+di+1, month:p.month, phase:p.title, title:topic,
  objective:`By the end of Day ${pi*30+di+1}, the learner can communicate clearly about ${topic.toLowerCase()} using simple, accurate and natural English.`,
  method:['Understand the model','Notice the sentence pattern','Listen and shadow','Retrieve without looking','Speak in a realistic situation','Review and self-correct'],
  speakingTasks:taskPatterns.map((fn,i)=>({id:`d${pi*30+di+1}-s${i+1}`,type:['warmup','question','sentence','scenario'][i%4],prompt:fn(topic)})),
  weeklyReviewRequired:(di===6||di===13||di===20||di===27||di===29),
  monthlyReviewRequired:di===29,
  assessment:{passPercent:80,minimumSpeakingTasks:15,quizRequired:true}
})));

const courtroomTypes = [
['Client consultation','A first-time client wants to explain a dispute but gives facts out of order. Ask open questions, establish a timeline and summarise the instructions.'],
['Bail hearing','Prepare a concise submission on attendance, community ties and proposed conditions. Answer two questions from the bench.'],
['Civil interim application','Explain urgency, the interim relief sought and the balance of convenience in plain, structured English.'],
['Criminal trial','Conduct a short examination-in-chief using clear, non-leading questions and appropriate follow-ups.'],
['Cross-examination','Put one proposition at a time, control the pace and respond professionally to an evasive answer.'],
['Objection','Make a concise objection, identify its basis and respond respectfully when the court asks for clarification.'],
['Witness conference','Explain the process to a nervous witness, check understanding and avoid coaching evidence.'],
['Negotiation','Discuss a settlement proposal, identify interests, make a counterproposal and confirm agreed terms.'],
['Judicial questions','Answer an unexpected question directly, acknowledge limits and return to the central submission.'],
['Client update','Explain an adjournment, the next procedural step, the documents required and realistic timing without promising an outcome.']
];
export const COURTROOM_ROLEPLAYS = Array.from({length:100},(_,i)=>({
 id:`court-${String(i+1).padStart(3,'0')}`,number:i+1,category:courtroomTypes[i%10][0],
 title:`${courtroomTypes[i%10][0]} — Scenario ${String(i+1).padStart(3,'0')}`,
 situation:`${courtroomTypes[i%10][1]} Additional context: ${['The client is anxious and needs plain language.','The opposing side disputes one important fact.','The hearing time is limited.','A document has arrived late.','The judge asks for a short answer.'][Math.floor(i/10)%5]}`,
 learnerRole:['Advocate','Counsel for the applicant','Counsel for the respondent','Solicitor','Legal adviser'][i%5],
 counterpart:['Client','Judge','Witness','Opposing counsel','Court clerk'][i%5],
 tasks:['Open the conversation professionally.','Ask at least three relevant questions.','Use a clear signposting phrase.','Respond to one challenge or interruption.','Close by summarising the next step.'],
 rubric:{clarity:25,fluency:25,professionalTone:20,legalAccuracy:20,interaction:10}
})));

export const LEXSPEAK_LEARNING_RULES = {
 passPercent:80, dailySpeakingMinimum:15, weeklyReviewDay:0,
 weeklyReviewDescription:'Every Sunday, complete the review for the current learning week before unlocking the next week.',
 monthlyReviewDescription:'Complete the cumulative monthly review before the next month unlocks.',
 reviewPolicy:'A learner may revise completed material at any time. A failed assessment never deletes prior progress; it simply keeps the next unit locked.'
};
