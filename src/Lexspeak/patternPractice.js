// Teaching-only data. Never changes server question indices, lesson routes, or marks.
import {LESSONS} from './lexspeakCurriculum.js';
import {patternLesson} from './patternLearning.js';
import {patternsForDay} from './patternLibrary.js';
import {supplementalExamples} from './patternPracticeExamples.js';

// Each family has a situation and a specific contrast/error to notice.
const families = `
কাজ করাকে একটি বিষয় হিসেবে বলতে|কাজের নাম হিসেবে -ing রূপ বলুন; What makes-এর শেষে easy/hard-এর মতো কেমন বোঝানো শব্দ বসে।
ইচ্ছা প্রকাশ করতে বা কারও ইচ্ছা জানতে|want to-এর পরে কাজের সাধারণ রূপ: go, read, buy; going নয়।
কোন কাজের অনুশীলন করেন তা বলতে|practise-এর পরে কাজ + ing: speaking, reading।
কোনো কাজ করার কিছু আছে কি না বলতে|nothing to-এর পরে eat/read-এর মতো কাজের সাধারণ রূপ বলুন; আরেকটি not যোগ করবেন না।
কোনো কাজ সহজ, কঠিন বা দরকারি কি না বলতে|It is-এর পরে কেমন, তারপর to ও কাজের সাধারণ রূপ বলুন।
কোন জায়গায় যাচ্ছেন তা জানাতে|যাওয়ার গন্তব্যের আগে to; home-এর আগে সাধারণত to লাগে না।
কোথা থেকে আসছেন তা বলতে|উৎসের আগে from; গন্তব্যের to-এর সঙ্গে গুলিয়ে ফেলবেন না।
কোন কাজ করার ক্ষেত্রে কী খেয়াল রাখতে হয় তা বলতে|In-এর পর কাজ + ing; বাকির অংশে পূর্ণ বক্তব্য বা প্রশ্ন রাখুন।
কাউকে কিছু করতে দেওয়া বা অনুমতি চাওয়ার সময়|let-এর পর ব্যক্তি এবং কাজের সাধারণ রূপ; মাঝখানে to বসে না।
কোন কাজ অবশ্যই করতে হবে বা করা চলবে না বলতে|must-এর পর to নয়; must not মানে নিষেধ।
কাজ বন্ধ করা বা চালিয়ে যাওয়া বোঝাতে|stop doing মানে কাজটি বন্ধ করা; stop to do মানে অন্য কাজ থামিয়ে এটি করা।
কোন কাজ শুরু হলো তা বলতে|start-এর পর -ing বলা যায়; did-এর পরে start, started নয়।
কোন কাজ করার নির্দিষ্ট মুহূর্ত বোঝাতে|at the time of-এর পরে কাজ + ing। সাধারণ কথায় when-ও স্বাভাবিক।
কাজ চলতে থাকার কথা বলতে|go on + ing মানে একই কাজ চালিয়ে যাওয়া; did-এর পরে go, went নয়।
আগেই সম্পন্ন হয়েছে কি না ধরে পরের কাজ বলতে|has/have been-এর পর signed, paid-এর মতো সম্পন্ন কাজের রূপ বলুন।
দুটি জিনিস একই মাত্রায় কি না তুলনা করতে|as-এর দুই পাশে as রাখুন; মাঝখানে heavy/large-এর মতো শব্দ, heavier নয়।
নিজের বা অন্যের দলের অধিকাংশের কথা বলতে|most of-এর পরে my/our/your এবং দল বা বহুবচন; most of friends নয়।
উন্নতি বা ফলের মাধ্যম জানাতে|through-এর পরে মাধ্যমের নাম বা কাজ + ing বলুন।
কার সঙ্গে কোনো নথি ভাগ বা আলোচনা করা হয়েছে বলতে|shared/discussed-এর সঙ্গে with; কে কাজটি করেছে বোঝাতে by।
একটি অবস্থা থেকে পরের কাজের সুযোগ বা বাধা বোঝাতে|With-এর পরে জিনিস বা ব্যক্তি, তারপর being ও অবস্থা; সাধারণ কথায় because-ও চলে।
কোনো কাজ কে করেছে তা তুলে ধরতে|was/were-এর পরে সম্পন্ন কাজের রূপ এবং by + কাজটি যিনি করেছেন।
কোন উৎস থেকে কিছু পাওয়া বা পাঠানো হয়েছে বলতে|from দিয়ে উৎস বলুন; by দিয়ে কর্তা বোঝানো হয়।
কারও কাজ আপনার ভালো লাগে কি না জানাতে|your/his/her + কাজের -ing রূপ; দৈনন্দিন কথায় you/him/her + ing-ও প্রচলিত।
আগের কাজ সম্পন্ন হওয়ার পর ফলাফল বলতে|having been-এর পরে checked/paid-এর মতো রূপ; এটি আনুষ্ঠানিক, সাধারণ কথায় after-ও চলে।
কাউকে তার কাজ বা পরিচয় দিয়ে চেনাতে|মানুষের পরে who; he/she-এর মতো আরেকটি ব্যক্তি যোগ করবেন না।
কোন জিনিস বা সাহায্য ছাড়া চলবে কি না বলতে|without-এর পরে জিনিসের নাম; without my key, without help।
কোনো কাজ না করেই অন্য কাজ করা বোঝাতে|without-এর পরে কাজ + ing; without read নয়।
ঘটনার কারণ হিসেবে বৃষ্টি, যানজট বা অন্য কিছু বলতে|because of-এর পর নাম বা কাজ + ing; পূর্ণ বাক্যের আগে because।
কোন কাজের জন্য ধন্যবাদ, দোষ বা কৃতজ্ঞতা জানাতে|for-এর পর কাজ + ing: for waiting, for calling।
কোন জিনিস কার জন্য তা জানতে বা বলতে|for-এর পরে me/him/her/us/them; for I নয়।
কারও আচরণ বা অবস্থার জন্য ধন্যবাদ বা ক্ষমা চাইতে|for being-এর পরে kind/late/patient-এর মতো অবস্থা বসে।
একটি কাজের পাশাপাশি আর কী করেন তা বলতে|besides-এর পরে কাজ + ing; অর্থ ‘এ ছাড়াও’, instead of নয়।
এক কাজ শেষ করার পরে কী ঘটেছে তা বলতে|after-এর পরে কাজ + ing বা পূর্ণ বাক্য; দুই কাজের কর্তা মিলিয়ে বলুন।
এক কাজ করার আগে আরেকটি কাজ মনে করিয়ে দিতে|before-এর পরে কাজ + ing বা পূর্ণ বাক্য; before sign নয়।
কোনো প্রস্তাবের পক্ষে নন কি না বোঝাতে|against-এর পর কাজ + ing; against to change নয়।
আগে কী ঘটে থাকতে পারে তা অনুমান করতে|may/might have-এর পরে missed/left/seen-এর মতো রূপ; নিশ্চিত দাবি নয়।
আগে কারও অবস্থা কেমন ছিল তা অনুমান করতে|may have been-এর পর busy/tired-এর মতো অবস্থা; may was নয়।
ভদ্রভাবে অনুমতি দিতে বা চাইতে|may-এর পরে কাজের সাধারণ রূপ; may I sit, may I to sit নয়।
সামর্থ্য বা সাহায্য চাওয়া বোঝাতে|can-এর পরে কাজের সাধারণ রূপ; can to বা can goes নয়।
এই মুহূর্তে কী চলছে বলে অনুমান করতে|can/could/might + be + কাজের -ing রূপ; be বাদ দেবেন না।
কোনো জিনিস কখনো কেমন হতে পারে তা বলতে|can be-এর পরে কেমন বোঝানো শব্দ; can is নয়।
ভবিষ্যতে অবস্থা বা পরিচয় কেমন হবে তা বলতে|will be-এর পরে পরিচয় বা অবস্থা; will is নয়।
ভবিষ্যতের কোনো সময়ে কোন কাজ চলবে বোঝাতে|will be-এর পর কাজ + ing; will be work নয়।
ভবিষ্যতে কার কী ইচ্ছা হতে পারে বলতে|will want to-এর পর কাজের সাধারণ রূপ; want going নয়।
ভবিষ্যতে কাউকে কিছু করতে দেওয়া বা না দেওয়া বোঝাতে|will let-এর পর ব্যক্তি ও কাজের সাধারণ রূপ; let him to go নয়।
আগে কী করা উচিত ছিল তা ভেবে বলতে|should have-এর পর done/called/sent-এর মতো রূপ; should had নয়।
এখন কোনো কাজ চলছে বলে সম্ভাবনা জানাতে|could be-এর পরে কাজ + ing; নিশ্চিত ঘটনা নয়।
কল্পিত পরিস্থিতিতে পছন্দ বা ভদ্র অনুরোধ জানাতে|would-এর পরে কাজের সাধারণ রূপ; would to নয়।
কোন কাজ করতে পারবেন কি না তা বলতে|able-এর পর to ও কাজের সাধারণ রূপ; will can নয়।
কোন কাজে দ্রুত বা দক্ষ তা বলতে|quick at-এর পরে কাজ + ing; quick at solve নয়।
বলার, দেখানোর বা যোগ করার কিছু আছে কি না বলতে|something/nothing to-এর পরে কাজের সাধারণ রূপ।
কোন কাজ করার সময় হয়েছে কি না বলতে|It is time to-এর পরে কাজের সাধারণ রূপ; time to going নয়।
কোন কাজের প্রয়োজন নেই বা আছে কি না বলতে|need to-এর পরে কাজের সাধারণ রূপ; no need মানে প্রয়োজন নেই, নিষেধ নয়।
একসঙ্গে কোনো কাজ করার প্রস্তাব দিতে|Let's বা Let us-এর পরে কাজের সাধারণ রূপ; Let's to go নয়।
একসঙ্গে কোনো কাজ না করার বা বিকল্পের প্রস্তাব দিতে|Let's not-এর পরে কাজ; Why don't we দিয়ে ইতিবাচক বিকল্প দিন।
কোনো কাজ ঝুঁকিপূর্ণ বা বুদ্ধিমানের নয় তা বলতে|It is unwise/bad to-এর পরে কাজের সাধারণ রূপ।
বর্তমানে কোনো কাজে অভ্যস্ত কি না বলতে|be used to-এর পরে কাজ + ing; used to do-এর অর্থ আলাদা।
আগে নিয়মিত করতেন কিন্তু এখন নাও করতে পারেন এমন কাজ বলতে|used to + সাধারণ কাজ; did-এর পরে use to, used to নয়।
ধীরে ধীরে কোনো কাজে অভ্যস্ত হওয়া বোঝাতে|get used to-এর পরে কাজ + ing; get used to do নয়।
একটি ঘটনা ঘটামাত্র অন্যটি ঘটবে বোঝাতে|as soon as-এর পর ভবিষ্যৎ অর্থেও সাধারণ বর্তমান: you arrive, you will arrive নয়।
বাধা থাকা সত্ত্বেও কিছু করা বোঝাতে|even though-এর পরে ব্যক্তি ও কাজসহ পূর্ণ বাক্য; একই সঙ্গে but যোগ করবেন না।
কোনো বাধা সত্ত্বেও কাজ হওয়া বোঝাতে|despite-এর পরে নাম বা কাজ + ing; despite of নয়।
কোন উদ্দেশ্যে কাজ করা হয়েছিল তা বলতে|in order to-এর পরে কাজের সাধারণ রূপ; না বোঝাতে in order not to।
একটি কাজের ফলে অন্যটি সম্ভব হবে তা বলতে|so that-এর পর ব্যক্তি ও পূর্ণ বক্তব্য; শুধু to-এর মতো নয়।
এক কাজের চেয়ে অন্য কাজ বেছে নেওয়া বোঝাতে|rather than দিয়ে বিকল্প আলাদা করুন; prefer-এর দুই বিকল্প একই রূপে রাখুন।
এক কাজের বদলে অন্য কাজ করার কথা বলতে|instead of-এর পরে নাম বা কাজ + ing; instead of take নয়।
দুটি পছন্দের মধ্যে কোনটি বেশি চান তা বলতে|would rather-এর পর কাজের সাধারণ রূপ; would rather to নয়।
আগে শুরু হয়ে এখনও চলছে এমন কাজ বোঝাতে|have/has been + কাজের -ing; for দিয়ে সময়কাল, since দিয়ে শুরুর সময়।
অতীতের এক ঘটনার আগে কতক্ষণ কাজ চলেছিল তা বলতে|had been + কাজের -ing; পরের অতীত ঘটনাটি উল্লেখ করুন।
ভবিষ্যতের নির্দিষ্ট সময়ের মধ্যে কাজ শেষ হবে তা বলতে|will have-এর পরে completed/sent-এর মতো রূপ; by দিয়ে সময়সীমা।
একটির পরিবর্তনের সঙ্গে অন্যটির পরিবর্তন বোঝাতে|The more/less-এর দুই অংশ রাখুন; তুলনার আগে the বাদ দেবেন না।
একটির পাশাপাশি আরেকটি গুণ বা কাজ জোর দিয়ে বলতে|not only এবং but also-এর দুই অংশে একই ধরনের গঠন রাখুন; বাক্যের শুরুতে Not only did হলে কাজের সাধারণ রূপ।
দুটি বিকল্পের একটি বা কোনোটিই নয় বোঝাতে|either-এর সঙ্গে or, neither-এর সঙ্গে nor; neither-এর সঙ্গে আবার not যোগ করবেন না।
`.trim().split('\n').map(x=>x.split('|'));
function simpleFormula(s) {
  return s.replace(/\s*·\s*মূল গঠন/g,'')
    .replace(/negative adjective/gi,'[খারাপ/ঝুঁকিপূর্ণ কেমন]')
    .replace(/gerund phrase|V-ing phrase/gi,'[কাজ+ing]')
    .replace(/noun\/V-ing/gi,'[জিনিস/কাজ+ing]')
    .replace(/V-ing|gerund/gi,'[কাজ+ing]')
    .replace(/base verb|\bV1\b/gi,'[কাজ]')
    .replace(/past participle|\bV3\b/gi,'[কাজের সম্পন্ন রূপ]')
    .replace(/present participle/gi,'[কাজ+ing]')
    .replace(/\bobject\b/gi,'[ব্যক্তি/বস্তু]')
    .replace(/\bagent\b/gi,'[যিনি কাজ করেছেন]')
    .replace(/\bsource\b/gi,'[উৎস]')
    .replace(/\bplural\b/gi,'একাধিক')
    .replace(/\bV\/s\b/gi,'[কাজ/s]')
    .replace(/negative verb/gi,'[না-বোধক কাজ]')
    .replace(/negative clause/gi,'[না-বোধক বাক্য]')
    .replace(/wh-question/gi,'[কী/কেন/কোথায় প্রশ্ন]')
    .replace(/\bquestion\b/gi,'[প্রশ্ন]')
    .replace(/\bimperative\b/gi,'[নির্দেশ]')
    .replace(/\bauxiliary\b/gi,'[do/did/be]')
    .replace(/\bsubject\b|\bS\b/gi,'[ব্যক্তি/বস্তু]')
    .replace(/(?<![a-z])be(?![a-z])/gi,(m,offset,whole)=>offset===0||/\+\s*$/.test(whole.slice(0,offset))&&!/will|can|could|may|might|must|should|would/i.test(whole.slice(0,offset))?'[am/is/are]':m)
    .replace(/\bpossessive\b/gi,'[my/your/their]')
    .replace(/\bperson\b/gi,'[ব্যক্তি]')
    .replace(/\bplace\b/gi,'[জায়গা]')
    .replace(/\badjective\b/gi,'[কেমন]')
    .replace(/\bnoun\b/gi,'[নাম/বস্তু]')
    .replace(/\bclause\b/gi,'[পূর্ণ বাক্য]')
    .replace(/\bverb\b/gi,'[কাজ]')
    .replace(/with time/gi,'+ [সময়]').replace(/with a reason/gi,'+ [কারণ]')
    .replace(/as subject/gi,'বাক্যের শুরুতে')
    .replace(/…/g,'[তথ্য]');
}
const clean = s=>String(s||'').trim();
const tokens = s=>clean(s).replace(/[.!?]$/,'').split(/\s+/);
function commonFrame(examples) {
  const a=examples.map(x=>tokens(x.example)); let start=0,end=0;
  const min=Math.min(...a.map(x=>x.length));
  while(start<min-1 && a.every(x=>x[start].toLowerCase()===a[0][start].toLowerCase()))start++;
  while(end<min-start-1 && a.every(x=>x[x.length-1-end].toLowerCase()===a[0][a[0].length-1-end].toLowerCase()))end++;
  const prefix=a[0].slice(0,start).join(' '), suffix=end?a[0].slice(-end).join(' '):'';
  return {prefix,suffix,chunks:a.map(x=> (start||end?x.slice(start,end?-end:undefined):x.slice(-Math.min(4,Math.max(1,x.length-1)))).join(' '))};
}
const overrides={
 'supp-01-1':{trigger:'কোনো কাজ করলে কী উপকার বা ফল হয় তা বলতে।',formula:'[কাজ+ing] + [ফলাফল]',smartTip:'Reading books / Walking every morning — কাজকে বাক্যের বিষয় বানালে -ing রূপ নিন।'},
 'supp-01-2':{trigger:'কোনো কাজ না করলে কী হয় তা জানাতে।',formula:'Not + [কাজ+ing] + [ফলাফল]',smartTip:'Not sleeping বলুন, No sleeping enough নয়।'},
 'supp-02-1':{trigger:'আপনি কী করতে চান তা জানাতে।',formula:'I want to + [কাজ]',smartTip:'want to-এর পর learn/read/visit বলুন; learning নয়।'},
 'supp-03-1':{trigger:'কোন কাজের অনুশীলন করতে হবে তা বলতে।',formula:'Practise + [কাজ+ing]',smartTip:'Practise speaking বলুন, practise speak নয়।'},
 'supp-04-1':{trigger:'ভয়ের, চিন্তার বা লুকানোর কিছু নেই বোঝাতে।',formula:'There is nothing to + [কাজ]',smartTip:'nothing মানেই কিছু নেই; আরেকটি not লাগবে না।'},
 'supp-06-1':{trigger:'কোথায় যাচ্ছেন জানাতে।',formula:'[I am / She is] going to + [জায়গা]',smartTip:'গন্তব্যের আগে to দিন; I am going home-এ to লাগে না।'},
 'supp-07-1':{trigger:'কোন জায়গা থেকে আসছেন জানাতে।',formula:'[I am / She is / They are] coming from + [জায়গা]',smartTip:'কোথা থেকে বোঝাতে from বলুন, to নয়।'},

 'core-6-1':{trigger:'স্থায়ীভাবে কোথায় থাকেন তা জানাতে।',formula:'I live + in/near + [জায়গা]',smartTip:'এলাকার ভেতরে হলে in, কাছে হলে near বলুন।'},
 'core-6-2':{trigger:'এই মুহূর্তে কোথায় আছেন বা কেমন আছেন তা জানাতে।',formula:'I am + [অবস্থান/অবস্থা] + now',smartTip:'স্থায়ী বাসস্থান বলতে I live; বর্তমান অবস্থান বলতে I am at/in … now।'},
 'supp-01-4':{trigger:'কোনো কাজকে কী সহজ, কঠিন বা মজার করে তা জানতে।',formula:'What makes + [কাজ+ing] + [কেমন]?',smartTip:'এখানে কাজের নাম হিসেবে speaking, cooking-এর মতো -ing রূপ দিন। What makes-এর পরে বস্তু বা ব্যক্তি দিয়েও অন্য প্রশ্ন করা যায়।'},
 'daily-5-3':{trigger:'অতিথিকে পরিবারের বা পরিচিত কোনো ব্যক্তির সঙ্গে পরিচয় করিয়ে দিতে।',formula:'Meet my + [ব্যক্তি]',smartTip:'my থাকলে a বসাবেন না: Meet my brother, Meet my a brother নয়।'},
};

function situationFor(row, trigger, index) {
  const bn=String(row.translationBn||'');
  if(/নাম|পরিচয়|শিক্ষার্থী|পেশা/.test(bn)) return 'নতুন কারও সঙ্গে পরিচিত হওয়ার সময়।';
  if(/কেমন|কত|কোথায়|কখন|কেন|কি\s/.test(bn)) return 'কোনো তথ্য জানতে বা প্রশ্ন করতে হলে।';
  if(/ধন্যবাদ|সাহায্য|সহযোগিতা/.test(bn)) return 'কেউ সাহায্য করলে বা উপকার করলে।';
  if(/দয়া করে|অনুগ্রহ|অপেক্ষা করুন|বলুন/.test(bn)) return 'ভদ্রভাবে অনুরোধ বা নির্দেশ দিতে হলে।';
  if(/দুঃখিত|ক্ষমা|ভুল/.test(bn)) return 'ভুল হলে বা কারও কাছে দুঃখ প্রকাশ করতে হলে।';
  if(/চাই|ইচ্ছা|দরকার|প্রয়োজন/.test(bn)) return 'নিজের ইচ্ছা বা প্রয়োজন জানাতে হলে।';
  if(/যাব|গিয়েছিলাম|থাকব|ভ্রমণ/.test(bn)) return 'যাতায়াত বা ভ্রমণের কথা বলতে হলে।';
  if(/আছে|রয়েছে|হয়েছে/.test(bn)) return 'কোনো অবস্থা বা তথ্য বর্ণনা করতে হলে।';
  return `${trigger.replace(/[।]+$/,'')} — এমন পরিস্থিতিতে।`;
}
function makeMemoryTips(source, smartTip, pattern) {
  const parts=String(source||'').split(/(?<=।)\s+/).map(x=>x.trim()).filter(Boolean);
  const tips=[];
  const add=x=>{if(x&&!tips.some(t=>t.toLowerCase()===x.toLowerCase()))tips.push(x);};
  add(String(smartTip||'').trim());
  parts.forEach(add);
  if(/…|\.{3,}|\[/.test(String(pattern||''))) add('ফাঁকা অংশে নিজের জীবনের সঠিক ব্যক্তি, জায়গা, সময় বা কাজ বসিয়ে বাক্যটি বলুন।');
  if(tips.length<2) add('প্রথমে নমুনাটি শুনুন, তারপর না দেখে ২–৩ বার জোরে বলুন।');
  return tips.slice(0,2);
}

const cache=new Map();
export function practicePatterns(day) {
  day=Number(day);
  if(cache.has(day))return cache.get(day);
  const l=LESSONS[day-1];if(!l)return [];
  const groups=patternLesson(day).groups;
  const result=patternsForDay(day).map(p=>{
    const core=/^core-\d+-(\d+)$/.exec(p.id);
    let all,trigger,formula,smartTip;
    if(core){
      const rows=groups[Number(core[1])-1].examples;
      all=rows.map(r=>({example:r.en,translationBn:r.bn}));
      const parts=p.meaningBn.split(/(?<=।)\s+/).filter(Boolean);
      const goal=parts[0].match(/^(.+?(?:জানাতে|বলতে|বোঝাতে|চাইলে|জানতে|দিতে|দেখাতে|অনুরোধে|প্রস্তাবে|প্রশ্নে|বিদায়ে))\s*[,:]?\s+(.+)$/);
      if(goal && !/[a-z]/i.test(goal[1])){
        trigger=goal[1]+'।';
        smartTip=[goal[2],...parts.slice(1)].join(' ').replace(/^।/,'');
      }else if(parts.length>1){
        trigger=parts[0];smartTip=parts.slice(1).join(' ');
      }else{
        // Use the exact lesson context rather than duplicating the example translation.
        trigger=l.title+(p.pattern.includes('?')?' — এ বিষয়ে প্রশ্ন করতে।':' — এ বিষয়ে নিজের কথা জানাতে।');
        smartTip=p.meaningBn;
      }
      const pat=p.pattern;
      const slot=/\b(that|whether)\s+…/i.test(pat)?'পূর্ণ বক্তব্য':
        /\b(should|could|would|will) have\s+…/i.test(pat)?'কাজের সম্পন্ন রূপ':
        /\blive with my\s+…/i.test(pat)?'ব্যক্তি':
        /\b(o'clock|start(?:s)? at|meet on|today is|number is|class is in)\b/i.test(pat)?'সময়/তারিখ/সংখ্যা':
        /\bHave it in\s+…/i.test(pat)?'রং':
        /\b(my|our|your|whose)\s+…/i.test(pat)?'ব্যক্তি/বস্তু':
        /\b(can|must|should|will|please|let|want to|need to|where do you)\b/i.test(pat)?'কাজ/তথ্য':
        /\b(now|where|live)\b/i.test(pat)?'জায়গা/অবস্থা/কাজ':'তথ্য';
      formula=p.pattern.replace(/\s*\(on the phone\)/i,'').replace(/…/g,'['+slot+']');
    }else{
      const family=Number(p.id.match(/^supp-(\d+)-/)?.[1]);
      const entry=families[family-1]||['পরিচিত ব্যক্তিকে পরিচয় করিয়ে দিতে','my-এর পর সম্পর্ক বা পরিচয় বলুন।'];
      trigger=entry[0]+'।';smartTip=entry[1];
      // Where two versions of a family fall on the same day, make their
      // communicative purpose explicit rather than repeating a generic label.
      const st=p.structure||p.pattern;
      if(/\?|question/i.test(st))trigger=entry[0]+' — প্রশ্নের মাধ্যমে।';
      else if(/\bnot\b|negative|cannot|nothing|neither/i.test(st))trigger=entry[0]+' — না-বোধক বক্তব্যে।';
      formula=simpleFormula(p.structure||p.pattern);
      all=[{example:p.example,translationBn:p.translationBn},...(supplementalExamples[p.id]||p.examples||[])];
    }
    // Remove duplicate example entries without changing the canonical pattern ID.
    all=[...new Map(all.filter(x=>clean(x.example)&&clean(x.translationBn)).map(x=>[x.example.toLowerCase(),x])).values()];
    // Day 6: use the supplied simple models verbatim in spirit, with British
    // spelling to match the course. The previous ten graded rows are untouched.
    const day6={
      'core-6-1':[
        ['I live in Dhaka.','আমি ঢাকায় থাকি।'],['I live in a small village.','আমি একটি ছোট গ্রামে থাকি।'],['I live near the station.','আমি স্টেশনের কাছে থাকি।'],
        ['I live in the city.','আমি শহরে থাকি।'],['I live in Mirpur.','আমি মিরপুরে থাকি।'],['I live in Bangladesh.','আমি বাংলাদেশে থাকি।']],
      'core-6-2':[
        ['I am at home now.','আমি এখন বাসায় আছি।'],['I am in the office now.','আমি এখন অফিসে আছি।'],['I am very busy now.','আমি এখন খুব ব্যস্ত।'],
        ['I am at the market now.','আমি এখন বাজারে আছি।'],['I am in traffic now.','আমি এখন যানজটে আছি।'],['I am free now.','আমি এখন ফাঁকা আছি।']],
      'supp-01-4':[
        ['What makes speaking English easy?','কী ইংরেজি বলা সহজ করে?'],['What makes waking up early hard?','কী ভোরে ওঠা কঠিন করে?'],['What makes travelling fun?','কী ভ্রমণকে মজার করে?'],
        ['What makes reading books interesting?','কী বই পড়াকে আকর্ষণীয় করে?'],['What makes cooking boring?','কী রান্নাকে বিরক্তিকর করে?'],['What makes driving difficult?','কী গাড়ি চালানো কঠিন করে?']]
    }[p.id];
    if(day6) all=day6.map(([example,translationBn])=>({example,translationBn}));
    const examples=all.slice(0,3);
    const gapFrame=commonFrame(examples);
    const gapRows=examples.map((r,i)=>({...r,chunk:gapFrame.chunks[i]}));
    // Use alternate learned words when available, otherwise reuse the three
    // models as substitution drills; the target is the same sentence pattern.
    const drillModels=all.length>=6?all.slice(3,6):all.length>=5?[all[2],all[3],all[4]]:examples;
    const frame=commonFrame(drillModels);
    const drillWords=drillModels.map((r,i)=>({chunk:frame.chunks[i],...r}));
    const o=overrides[p.id]||{};
    const easy=t=>day<=60?t.replace(/বিশেষণ/g,'কেমন বোঝানো শব্দ').replace(/গণনাযোগ্য/g,'গোনা যায় এমন').replace(/বহুবচন/g,'একাধিক বোঝানো রূপ').replace(/মূল ক্রিয়া/g,'কাজের সাধারণ রূপ').replace(/ক্রিয়ার/g,'কাজের শব্দের').replace(/ক্রিয়ায়/g,'কাজের শব্দে').replace(/ক্রিয়া/g,'কাজের শব্দ'):t;
    const finalTrigger=easy(o.trigger||trigger);
    const finalFormula=o.formula||formula;
    const finalTip=easy(o.smartTip||smartTip);
    const enrichedExamples=examples.map((row,index)=>({...row,situation:situationFor(row,finalTrigger,index)}));
    const enrichedDrills=drillWords.map(row=>({...row,situation:'নিচের চাংকটি বসিয়ে পুরো বাক্যটি তৈরি করুন।'}));
    const memoryTips=makeMemoryTips(p.meaningBn,finalTip,p.pattern);
    const introduction=core
      ? `${l.title} নিয়ে কথা বলার সময় এই প্যাটার্নটি কাজে লাগে। ${p.meaningBn}`
      : `${p.meaningBn}`;
    return {...p,introduction,trigger:finalTrigger,formula:finalFormula,smartTip:finalTip,memoryTips,
      examples:enrichedExamples,gapRows:gapRows.map((row,index)=>({...row,situation:enrichedExamples[index]?.situation||''})),
      drillWords:enrichedDrills,drillFrame:frame,displayPattern:core?p.pattern.replace(/\s*\(on the phone\)/i,''):(o.formula||simpleFormula(p.pattern))};
  });
  cache.set(day,result);return result;
}
