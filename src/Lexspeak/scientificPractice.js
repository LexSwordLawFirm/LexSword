// Existing canonical story data is read-only. Only practice indices are derived.
import {vocabularyDay} from './contextVocabulary.js';
import {practicePatterns} from './patternPractice.js';
export const scientificSteps = [1,2,5,7];
export function scientificTargets(day){
  if(day<=7)return [24,18,12];
  if(day<=30)return [60,45,30];
  if(day<=60)return [80,60,40];
  if(day<=90)return [120,90,60];
  if(day<=120)return [180,135,90];
  return [240,180,120];
}
export function scientificSupport(day){return day<=30?3:day<=60?2:day<=120?1:0;}
export function scientificContent(day){
 const lesson=vocabularyDay(day);
 const rows=lesson.items;
 const suitable=rows.map((r,i)=>({...r,i})).filter(r=>!r.standalone&&r.example&&r.translation&&r.word&&/_{2,}/.test(r.gap||''));
 const bank=suitable.length?suitable:rows.map((r,i)=>({...r,i}));
 const sorted=[...bank].sort((a,b)=>a.example.split(/\s+/).length-b.example.split(/\s+/).length||a.i-b.i);
 const listen=(day<=30?sorted.slice(0,Math.min(10,sorted.length)):bank)[(day-1)%Math.min(day<=30?10:bank.length,bank.length)];
 const write=bank.find(r=>r.i!==listen.i&&r.gap?.includes('__'))||listen;
 // MCQ alternatives are actual distinct translations from this day's catalog, never invented meanings.
 const meaningMode=day<=60;
 const right=meaningMode?listen.translation:listen.word;
 const wrong=[...new Set(rows.filter(r=>r.example!==listen.example).map(r=>meaningMode?r.translation:r.word).filter(x=>x!==right))].filter(Boolean);
 const shift=day%wrong.length;
 const options=[wrong[shift],wrong[(shift+1)%wrong.length]];
 const correct=day%3;options.splice(correct,0,right);
 const pattern=practicePatterns(day)[0];
 const hints=rows.slice(0,5).map(r=>({word:r.word,meaning:r.meaning}));
 const prompt=lesson.generation?.[(day-1)%(lesson.generation?.length||1)];
 return {day,title:lesson.articleTitle||lesson.title,listen:{index:listen.i,options,correct,meaningMode,seconds:Math.max(2,Math.ceil(listen.example.split(/\s+/).length/3.8))},write:{index:write.i},hints,pattern:pattern?.displayPattern||pattern?.pattern||'',prompt:prompt?.question||'What did you learn from the story?',starter:prompt?.starter||'',targets:scientificTargets(day),support:scientificSupport(day)};
}
export const scientificNeeded=(day,step)=>scientificSteps.includes(step)&&!(day===1&&step===1);
export const practiceTitles={1:'ব্যক্তিগত বিরতিভিত্তিক রিভিশন',2:'শুনে বুঝুন ও বলুন',5:'ইংরেজিতে ভাবুন ও ভুল সংশোধন',7:'গল্প বলা ও বাস্তব কথোপকথন'};
export const practiceInstructions={
1:'আগের নির্ধারিত রিভিশন শেষে স্মৃতি থেকে বাকি চাংক লিখুন। ভুল হলে সূত্র দেখে আবার চেষ্টা করুন।',
2:'লেখা না দেখে শুনুন, অর্থ বাছুন, তারপর নমুনা মিলিয়ে নিজের কণ্ঠে বলুন।',
5:'আজকের গল্পের একটি চাংক স্মৃতি থেকে পূরণ করুন। তারপর নিজের বাক্য লিখে প্রয়োজনে সংশোধন করুন।',
7:'গল্পটি না দেখে একই বিষয় তিনবার ক্রমশ কম সময়ে বলুন। এরপর বাস্তব পরিস্থিতিতে নতুন উত্তর দিন।'
};

// Three concrete communication goals, using the day's story as shared context.
export function scientificScenario(day){
 const modes=[
  {first:"Your friend is in a situation like today's story. Give one useful suggestion.",firstBn:"বন্ধু আজকের গল্পের মতো পরিস্থিতিতে পড়েছে। তাকে একটি কাজের পরামর্শ দিন।",
   follow:"What should I do first, and why?",followBn:"প্রথমে কী করব এবং কেন?",start:"You can ...",next:"First, ... because ..."},
  {first:"A friend missed today's story. Explain what happened and why it matters.",firstBn:"বন্ধু আজকের গল্পটি শোনেনি। কী ঘটেছে এবং কেন গুরুত্বপূর্ণ, তাকে বুঝিয়ে বলুন।",
   follow:"How could that affect me in real life?",followBn:"বাস্তব জীবনে এমন হলে আমার ওপর কী প্রভাব পড়বে?",start:"The story is about ...",next:"It can ..."},
  {first:"Imagine you face the same situation tomorrow. Tell a friend your plan and ask for help.",firstBn:"আগামীকাল নিজের জীবনে এমন পরিস্থিতি কল্পনা করুন। বন্ধুকে পরিকল্পনা বলুন এবং সাহায্য চান।",
   follow:"What will you do if your first plan fails?",followBn:"প্রথম পরিকল্পনা সফল না হলে কী করবেন?",start:"I will ... Can you ...?",next:"If that happens, I will ..."}
 ];
 return modes[(day-1)%modes.length];
}
