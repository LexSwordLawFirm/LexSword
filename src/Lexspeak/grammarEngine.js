// Deterministic, local-only English coaching. Suggestions are not a full parser.
// Avoid guessing meaning, proper nouns or arbitrary word substitutions.
const baseVerbs='be have do go come eat drink take make see say tell speak write read buy bring get give know think feel live work study play walk run visit help meet send call pay sign check use want need like love prefer learn ask answer open close start stop finish wait sit stand listen watch drive travel move stay leave arrive find understand remember explain prepare discuss agree depend listen look hear sleep teach try carry enjoy choose put let keep hold show join win lose spend build clean wash cook return receive offer accept walk speak talk receive change decide plan book attend support follow reach wear forget break cut catch become begin grow fall rise draw sing swim fly ride get'.split(' ');
const irregular={went:'go',gone:'go',came:'come',ate:'eat',eaten:'eat',drank:'drink',drunk:'drink',took:'take',taken:'take',made:'make',saw:'see',seen:'see',said:'say',told:'tell',spoke:'speak',spoken:'speak',wrote:'write',written:'write',bought:'buy',brought:'bring',got:'get',gotten:'get',gave:'give',given:'give',knew:'know',known:'know',thought:'think',felt:'feel',met:'meet',sent:'send',paid:'pay',ran:'run',driven:'drive',drove:'drive',left:'leave',found:'find',understood:'understand',heard:'hear',slept:'sleep',taught:'teach',chose:'choose',chosen:'choose',was:'be',were:'be',been:'be',had:'have',did:'do',done:'do',won:'win',lost:'lose',spent:'spend',built:'build',wore:'wear',worn:'wear',forgot:'forget',forgotten:'forget',broke:'break',broken:'break',caught:'catch',became:'become',began:'begin',begun:'begin',grew:'grow',grown:'grow',fell:'fall',fallen:'fall',rose:'rise',risen:'rise',drew:'draw',drawn:'draw',sang:'sing',sung:'sing',swam:'swim',swum:'swim',flew:'fly',flown:'fly',rode:'ride',ridden:'ride',kept:'keep',held:'hold',taught:'teach'};
const third=v=>v==='have'?'has':v==='be'?'is':v==='do'?'does':v==='go'?'goes':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ies':/(?:s|sh|ch|x|z|o)$/.test(v)?v+'es':v+'s';
const past=v=>/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ied':v.endsWith('e')?v+'d':v+'ed';
const forms=new Map();
for(const v of baseVerbs){forms.set(third(v),v);forms.set(past(v),v);}
for(const [v,b] of Object.entries(irregular))forms.set(v,b);
const thirdForms=new Map(baseVerbs.map(v=>[third(v),v]));
const V=baseVerbs.filter(v=>!['be','do','have'].includes(v)).join('|');
const cap=(old,next)=>/^[A-Z]/.test(old)?next[0].toUpperCase()+next.slice(1):next;
const rx=(s)=>new RegExp(s,'gi');
export function inspectGrammar(input) {
 const text=String(input??''); if((text.match(/[A-Za-z]+/g)||[]).length<3)return [];
 const out=[];
 function add(start,end,replacement,message,kind='grammar',certainty='rule'){
  if(start<0||end<=start||!replacement||text.slice(start,end)===replacement)return;
  // Never overlap higher-priority suggestions.
  if(out.some(x=>start<x.end&&end>x.start))return;
  out.push({start,end,original:text.slice(start,end),replacement,message,kind,certainty});
 }
 function scan(pattern,cb){for(const m of text.matchAll(pattern))cb(m,m.index);}
 function replace(pattern,replacement,message,kind='grammar',certainty='rule'){
  scan(pattern,(m,i)=>add(i,i+m[0].length,cap(m[0],typeof replacement==='function'?replacement(m):replacement),message,kind,certainty));
 }
 // Subject + present/past be, only explicit personal pronouns.
 replace(/\bI\s+(?:is|are)\b/gi,'I am','I-এর সঙ্গে am বসে।');
 scan(/(?:^|[.!?]\s+)I\s+were\b/gi,(m,i)=>{const start=i+m[0].lastIndexOf('were');if(start>=i)add(start,start+4,'was','সাধারণ অতীত হলে I was; কাল্পনিক if/wish বাক্যে were-ও সঠিক।','tense','context');});
 replace(/\b(he|she|it)\s+(am|are)\b/gi,m=>m[1]+' is','He, she, it-এর সঙ্গে is বসে।');
 replace(/\b(you|we|they)\s+(am|is)\b/gi,m=>m[1]+' are','You, we, they-এর সঙ্গে are বসে।');
 replace(/\b(you|we|they)\s+was\b/gi,m=>m[1]+' were','সাধারণ অতীতে you, we, they-এর সঙ্গে were বসে।');
 scan(/(?:^|[.!?]\s+)(he|she|it)\s+have\b/gi,(m,i)=>{const at=i+m[0].length-4;add(at,at+4,'has','সাধারণ বর্তমান কালে he, she, it-এর সঙ্গে has বসে।','agreement','context');});
 replace(/\b(I|you|we|they)\s+has\b/gi,m=>m[1]+' have','I, you, we, they-এর সঙ্গে have বসে।');
 replace(/\b(he|she|it)\s+do\s+not\b/gi,m=>m[1]+' does not','He, she, it-এর নেতিবাচক বর্তমান: does not + মূল ক্রিয়া।');
 replace(/\b(I|you|we|they)\s+does\s+not\b/gi,m=>m[1]+' do not','I, you, we, they-এর সঙ্গে do not বসে।');
 // Modal/do support: only forms of known verbs, not arbitrary nouns.
 scan(/\b(can|could|may|might|must|shall|should|will|would|do|does|did|don't|doesn't|didn't|cannot|can't|won't|shouldn't|couldn't|wouldn't)(\s+(?:not\s+)?)([a-z]+)\b/gi,(m,i)=>{
  const b=forms.get(m[3].toLowerCase()); if(!b)return;
  // do/does/did may introduce questions; only change obvious verb forms, not plural nouns.
  if(/^(?:do|does|did)$/i.test(m[1])&&!/^(?:not\s*)$/i.test(m[2].trim())&&thirdForms.has(m[3].toLowerCase()))return;
  const at=i+m[1].length+m[2].length;
  add(at,at+m[3].length,b,'Modal বা do/does/did-এর পরে মূল ক্রিয়া (base form) ব্যবহার করুন।','verb');
 });
 replace(rx('\\b(can|could|may|might|must|shall|should|will|would)\\s+to\\s+('+V+'|be|have|do)\\b'),m=>m[1]+' '+m[2],'সাধারণ modal verb-এর পরে to লাগে না।','modal');
 replace(/\b(he|she|it)\s+don't\b/gi,m=>m[1]+" doesn't",'He, she, it-এর সঙ্গে সাধারণ বর্তমান কালে doesn’t বসে।','agreement');
 replace(/\b(I|you|we|they)\s+doesn't\b/gi,m=>m[1]+" don't",'I, you, we, they-এর সঙ্গে don’t বসে।','agreement');
 replace(/\b(I|you|he|she|we|they)\s+(?:am|is|are)\s+(agree|understand|know|believe)\b/gi,m=>m[1]+' '+(/^(he|she)$/i.test(m[1])?third(m[2].toLowerCase()):m[2]),'এই ক্রিয়াগুলো সাধারণ বর্তমান কালে am/is/are ছাড়াই ব্যবহার হয়।','verb','context');
 replace(/\b(have|has|had)\s+(went|ate|saw|took|gave|wrote|spoke|drank|drove|ran|came|chose|broke|forgot)\b/gi,m=>m[1]+' '+({went:'gone',ate:'eaten',saw:'seen',took:'taken',gave:'given',wrote:'written',spoke:'spoken',drank:'drunk',drove:'driven',ran:'run',came:'come',chose:'chosen',broke:'broken',forgot:'forgotten'}[m[2].toLowerCase()]),'Perfect tense-এ have/has/had-এর পরে past participle লাগে।','tense');
 scan(/\b(?:can|could|may|might|must|shall|should|will|would|does|did)\s+(?:I|you|he|she|it|we|they)\s+([a-z]+)\b/gi,(m,i)=>{
  const b=forms.get(m[1].toLowerCase());if(!b)return;const at=i+m[0].lastIndexOf(m[1]);
  add(at,at+m[1].length,b,'প্রশ্নেও modal বা does/did-এর পরে মূল ক্রিয়া বসে।','verb');
 });
 replace(/\b(I|you|he|she|we|they)\s+(have|has)\s+(\d{1,3})\s+years?\s+old\b/gi,m=>m[1]+' '+(/^I$/i.test(m[1])?'am':/^(he|she)$/i.test(m[1])?'is':'are')+' '+m[3]+' years old','বয়স বলতে have নয়, be (am/is/are) ব্যবহার করুন।','word choice');
 replace(/\b(?:am|is|are|was|were)\s+in\s+home\b/gi,m=>m[0].replace(/\bin\b/i,'at'),'বাড়িতে অবস্থান বোঝালে at home স্বাভাবিক।','preposition','context');
 replace(/\ba\s+(information|advice|furniture|equipment)\b/gi,m=>'some '+m[1],'এগুলো সাধারণত uncountable; a/an না দিয়ে some বা a piece of ব্যবহার করুন।','noun','context');
 replace(/\blook(?:s|ed|ing)?\s+forward\s+to\s+(meet|see|hear|visit|work)\b/gi,m=>m[0].slice(0,-m[1].length)+(m[1].toLowerCase().endsWith('e')&&m[1].toLowerCase()!=='see'?m[1].slice(0,-1):m[1])+'ing','look forward to-এর পরে verb-ing ব্যবহার করুন।','verb');
 // Common positive verb-agreement errors: sentence starts avoid subordinate/subjunctive contexts.
 scan(rx('(?:^|[.!?]\\s+)(he|she|it)\\s+('+V+')\\b'),(m,i)=>{
  const at=i+m[0].lastIndexOf(m[2]); add(at,at+m[2].length,third(m[2].toLowerCase()),'সাধারণ বর্তমান কালে he, she, it-এর ক্রিয়ায় s/es যোগ হয়।','agreement','context');
 });
 scan(/(?:^|[.!?]\s+)(I|you|we|they)\s+([a-z]+)\b/gi,(m,i)=>{
  const b=thirdForms.get(m[2].toLowerCase());if(!b||['is','has','does'].includes(m[2].toLowerCase()))return;
  const at=i+m[0].lastIndexOf(m[2]);add(at,at+m[2].length,b,'সাধারণ বর্তমান কালে I, you, we, they-এর ক্রিয়ায় s/es লাগে না।','agreement');
 });
 // Specific common collocations and prepositions, conservative.
 const collocations=[
 [/\bdepend(?:s|ed|ing)?\s+of\b/gi,m=>m[0].replace(/of$/i,'on'),'depend on'],
 [/\binterested\s+on\b/gi,'interested in','interested in'],
 [/\bgood\s+in\s+(?:English|maths?|cooking|swimming|speaking)\b/gi,m=>m[0].replace(/\bin\b/i,'at'),'good at'],
 [/\blisten(?:s|ed|ing)?\s+(?:music|the news|the radio)\b/gi,m=>m[0].replace(/\s+/, ' to '),'listen to'],
 [/\bmarried\s+with\s+(?:him|her|me|you|them)\b/gi,m=>m[0].replace(/\bwith\b/i,'to'),'married to'],
 [/\barriv(?:e|es|ed|ing)\s+to\s+(?:the airport|the station|the hotel)\b/gi,m=>m[0].replace(/\bto\b/i,'at'),'arrive at'],
 [/\bdiscuss(?:es|ed|ing)?\s+about\s+(?:the|this|that|our|your)\b/gi,m=>m[0].replace(/\s+about/i,''),'discuss something'],
 [/\b(?:go|goes|went|going|come|came|coming)\s+to\s+home\b/gi,m=>m[0].replace(/\s+to/i,''),'go/come home'],
 [/\b(?:in|on)\s+Monday\s+morning\b/gi,m=>m[0].replace(/^in/i,'on'),'on Monday morning'],
 [/\b(?:in|on)\s+\d{1,2}:\d{2}\b/gi,m=>m[0].replace(/^(in|on)/i,'at'),'at + সময়'],
 [/\b(?:at|in)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/gi,m=>m[0].replace(/^(at|in)/i,'on'),'on + দিনের নাম'],
 ];
 for(const [p,r,example] of collocations)replace(p,r,'এই প্রসঙ্গে স্বাভাবিক ব্যবহার: '+example+'।','preposition','context');

 // Sentence-final or followed by punctuation; avoid "at the city hall".
 replace(/\b(I am|he is|she is|we are|they are|you are|I was|he was|she was|we were|they were|you were|live|lives|lived)\s+at\s+the\s+city\b(?=\s*(?:[.!?,;]|$|now\b|today\b|tonight\b))/gi,m=>m[0].replace(/\bat\b/i,'in'),'শহরের ভেতরে হলে in the city বলুন; নির্দিষ্ট স্থান বোঝালে at-ও প্রাসঙ্গিক হতে পারে।','preposition','context');
 const vowelSound='apple|orange|egg|elephant|umbrella|idea|hour|honest|honour|honor|engineer|airplane|aeroplane|office|accident|answer|example|error|actor|actress|artist|animal';
 const consonantSound='university|uniform|unit|unicorn|European|user|one-way|one-time|student|book|car|phone|teacher|doctor|lawyer|house|friend|boy|girl|chair|table|city|country|job|school';
 replace(rx('\\ba\\s+('+vowelSound+')\\b'),m=>'an '+m[1],'স্বরধ্বনি দিয়ে শুরু হওয়া শব্দের আগে an।','article');
 replace(rx('\\ban\\s+('+consonantSound+')\\b'),m=>'a '+m[1],'ব্যঞ্জনধ্বনি দিয়ে শুরু হওয়া শব্দের আগে a।','article');
 replace(/\bmore\s+(better|worse|easier|faster|slower|bigger|smaller|higher|lower)\b/gi,m=>m[1],'একই comparative-এর আগে আবার more লাগে না।','comparison');
 replace(/\bmost\s+(best|worst|easiest|fastest|biggest|smallest)\b/gi,m=>m[1],'একই superlative-এর আগে আবার most লাগে না।','comparison');
 replace(/\bmany\s+(information|advice|furniture|equipment|research)\b/gi,m=>'much '+m[1],'এই শব্দ সাধারণত uncountable; many-এর বদলে much বা a lot of ব্যবহার করুন।','noun','context');
 replace(/\b(?:informations|advices|furnitures|equipments)\b/gi,m=>m[0].slice(0,-1),'এই শব্দ সাধারণত uncountable।','noun','context');
 replace(/\b(i)\b/g,'I','নিজেকে বোঝানো I সবসময় বড় হাতের অক্ষরে লিখুন।','capitalization');
 // Typographic corrections only when completed punctuation/word boundary is present.
 replace(/\b(?:dont|doesnt|didnt|cant|wont|shouldnt|couldnt|wouldnt|isnt|arent|wasnt|werent|havent|hasnt|hadnt)\b/gi,m=>m[0].slice(0,-1)+"'"+m[0].slice(-1),'সংক্ষিপ্ত রূপে apostrophe ব্যবহার করুন।','punctuation');
  // Expanded practical rules: interrogative subjects and noun-phrase agreement.
  // "What" used as the subject is normally singular in this construction:
  // What makes you happy? / What makes getting along easier?
  scan(/\bwhat\s+(make|do|have|go|come|work|help|cause|happen|matter|seem|look|sound|feel|mean|bring|keep|give|take|lead|change|improve|create|provide|offer|require|allow|need|want|cause|affect|influence|support|explain|show|teach| motivate)\b/gi,(m,i)=>{
    const verb=m[1].toLowerCase();
    const next=text.slice(i+m[0].length).match(/^\s+(?:getting|being|doing|making|working|living|learning|studying|you|me|us|them|people|someone|something|this|that|these|those|a|an|the|your|our|their|his|her|my)\b/i);
    if(!next)return;
    const at=i+m[0].lastIndexOf(m[1]);
    add(at,at+m[1].length,third(verb),'এখানে What বাক্যের subject; সাধারণত একবচন হিসেবে verb-এর সঙ্গে s/es হবে: “What makes …?”','agreement','context');
  });
  // Which + singular determiner/noun phrase + base verb.
  scan(/\bwhich\s+(?:one|person|student|teacher|book|idea|option|method|way|rule|word|sentence|pattern|city|company|team|member|document|case|party|court|lawyer|client)\s+([a-z]+)\b/gi,(m,i)=>{
    const b=m[1].toLowerCase(); if(!baseVerbs.includes(b)||['be','have','do'].includes(b))return;
    const at=i+m[0].lastIndexOf(m[1]);
    add(at,at+m[1].length,third(b),'Which-এর পরে একবচন subject থাকলে Present Simple verb-এ s/es লাগে।','agreement','context');
  });
  // Singular noun subjects at the beginning of a clause.
  const singularNouns='man woman child person student teacher lawyer client judge doctor mother father brother sister friend neighbour neighbor parent manager company government court judge witness applicant employee employer driver passenger customer member partner officer police officer judge witness applicant'.split(' ');
  const pluralNouns='people children men women students teachers lawyers clients judges doctors mothers fathers brothers sisters friends neighbours neighbors parents managers companies witnesses applicants employees employers drivers passengers customers members partners officers'.split(' ');
  const verbAlternation=baseVerbs.filter(v=>!['be','have','do'].includes(v)).map(v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  scan(new RegExp('(?:^|[.!?]\\s+)(?:the|a|an|this|that|my|your|his|her|our|their|each|every)\\s+('+singularNouns.join('|')+')\\s+('+verbAlternation+')\\b','gi'),(m,i)=>{
    const v=m[2].toLowerCase(); const at=i+m[0].lastIndexOf(m[2]);
    add(at,at+m[2].length,third(v),'একবচন noun subject-এর সঙ্গে সাধারণ বর্তমান কালে verb-এ s/es যোগ হয়।','agreement','context');
  });
  scan(new RegExp('(?:^|[.!?]\\s+)(?:my|your|his|her|our|their|the|these|those)\\s+('+pluralNouns.join('|')+')\\s+('+verbAlternation+')s?\\b','gi'),(m,i)=>{
    const v=m[2].toLowerCase();
    // Only flag a clearly inflected third-person form after an explicitly plural noun.
    if(!thirdForms.has(v))return;
    const base=thirdForms.get(v); const at=i+m[0].lastIndexOf(m[2]);
    add(at,at+m[2].length,base,'বহুবচন subject-এর সঙ্গে Present Simple-এ verb-এর মূল রূপ ব্যবহার করুন।','agreement','context');
  });
  // Common spelling errors (local dictionary; deliberately conservative).
  const spellingFixes={
    'becuase':'because','recieved':'received','recieving':'receiving','reciever':'receiver','beleive':'believe','definately':'definitely',' definately':' definitely','seperate':'separate','seperately':'separately','definately':'definitely','occured':'occurred','untill':'until','wich':'which','thier':'their','freind':'friend','enviroment':'environment',' goverment':' government','goverment':'government','recieve':'receive',' acheive':' achieve','acheive':'achieve','adress':'address','begining':'beginning','comming':'coming','tomorow':'tomorrow','tommorow':'tomorrow',' imediately':' immediately','immediatly':'immediately','succesful':'successful','sucessful':'successful','responsibile':'responsible','langauge':'language','grammer':'grammar','speach':'speech','knowlege':'knowledge','experiance':'experience','occassion':'occasion',' recomend':' recommend','recomend':'recommend','wich':'which','thier':'their','writting':'writing','studing':'studying','beleaved':'believed','untill':'until','adress':'address','acheivement':'achievement','acheivment':'achievement','independant':'independent','pronounciation':'pronunciation','pronounciate':'pronounce','usefull':'useful','beautifull':'beautiful','suprise':'surprise','governer':'governor','buisness':'business','businesss':'business','adresss':'address','busness':'business','calender':'calendar',' Febuary':' February','febuary':'February','wierd':'weird','happend':'happened','wich':'which','alot':'a lot'
  };
  for(const [wrong,right] of Object.entries(spellingFixes)){
    const w=wrong.trim();
    replace(rx('\\b'+w.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&')+'\\b'),right,'এটি প্রচলিত বানানভুল। সঠিক বানান: '+right+'।','spelling');
  }
  // Common word-form and sentence-structure errors.
  replace(/\bwhat\s+make\s+(?=(?:getting|being|doing|making|you|me|us|them|people|someone|something|this|that|a|an|the)\b)/gi,'what makes','What subject হিসেবে ব্যবহৃত হলে এই বাক্যগঠনে makes হবে।','agreement','context');
  replace(/\b(he|she|it|this|that)\s+(?:doesn't|does not)\s+(makes|goes|works|likes|wants|needs|lives|plays|studies|tries|watches|teaches|washes|fixes)\b/gi,m=>m[1]+' '+m[0].split(/\s+/)[1]+' '+(forms.get(m[3].toLowerCase())||m[3]),'does/doesn’t-এর পরে verb-এর মূল রূপ বসে।','verb');
  replace(/\b(I|you|we|they|he|she|it)\s+(?:very)\s+(like|love|want|need|prefer|enjoy)\b/gi,m=>m[1]+' really '+m[2],'এই verb-গুলোর আগে very না দিয়ে really ব্যবহার করুন; “very much” verb-এর পরে বসতে পারে।','word choice','context');
  replace(/\b(people|children|men|women|students|teachers|lawyers|clients|friends|parents)\s+is\b/gi,m=>m[1]+' are','বহুবচন subject-এর সঙ্গে are ব্যবহার করুন।','agreement');
  replace(/\b(people|children|men|women|students|teachers|lawyers|clients|friends|parents)\s+has\b/gi,m=>m[1]+' have','বহুবচন subject-এর সঙ্গে have ব্যবহার করুন।','agreement');
  replace(/\b(people|children|men|women|students|teachers|lawyers|clients|friends|parents)\s+does\b/gi,m=>m[1]+' do','বহুবচন subject-এর সঙ্গে do ব্যবহার করুন।','agreement');
  replace(/\b(he|she|it|this|that)\s+are\b/gi,m=>m[1]+' is','একবচন subject-এর সঙ্গে is ব্যবহার করুন।','agreement');
  replace(/\b(he|she|it|this|that)\s+have\b/gi,m=>m[1]+' has','একবচন subject-এর সঙ্গে has ব্যবহার করুন।','agreement');
  // Spelling/capitalization at sentence starts, and common contractions.
  scan(/(^|[.!?]\s+)([a-z])/g,(m,i)=>{
    const at=i+m[1].length; add(at,at+1,m[2].toUpperCase(),'বাক্যের প্রথম অক্ষর বড় হাতের হবে।','capitalization');
  });

 return out.sort((a,b)=>a.start-b.start).slice(0,24);
}
export function applyGrammarSuggestion(text,issue){
 const s=String(text??'');if(s.slice(issue.start,issue.end)!==issue.original)return s;
 return s.slice(0,issue.start)+issue.replacement+s.slice(issue.end);
}
