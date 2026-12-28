import days from './contextVocabularyData.json';
import narratives from './articleNarratives.json';

// Keep the existing catalog, item IDs, examples, timer and server progress
// unchanged. The reading passage and oral cloze share the same narrative.
const lessons = days.map((lesson,index) => {
  const article = narratives[index];
  if (article?.day !== lesson.day || article.paragraphs?.length !== lesson.storySections.length) return lesson;
  return {...lesson,articleTitle:article.title,
    storySections:lesson.storySections.map((section,i)=>({
      ...section,narrative:article.paragraphs[i],
      // Day 6 has a legacy 31st catalog entry required by the existing RPC.
      // Keep its recall exercise, without adding it to the 30-chunk article.
      recallExtra:section.indices.filter(itemIndex=>itemIndex>=30 && !new RegExp(`\\[\\[${itemIndex}(?:\\||\\]\\])`).test(article.paragraphs[i]))
    }))
  };
});

export const CV_STEP_LABELS = [
  'গল্পে চাংক শিখুন · বাংলা থেকে ইংরেজি ও অর্থ নির্বাচন',
  'স্মৃতি থেকে পুরো চাংক বলুন',
  'শুনে চিনুন ও উচ্চারণ অনুশীলন',
  'বাক্যের ফাঁকা স্থানে পুরো চাংক বসান',
  'প্রসঙ্গ বুঝে সঠিক অর্থ ও বাক্য নির্বাচন',
  'চাংক দিয়ে বাক্য তৈরি ও ফ্ল্যাশকার্ড',
  'মিশ্র দক্ষতা যাচাই',
  'মুখে বলুন · স্মৃতি থেকে ইংরেজি প্রকাশ',
];

export function vocabularyDay(day) {
  return lessons[Number(day)-1] || null;
}

export function vocabularyQuestion(lesson, id, round) {
  const [raw, kind] = String(id).split(':');
  const index = Number(raw);
  const item = lesson?.items?.[index];
  if (!item || !['b2e','e2b','gap','listen','choice'].includes(kind)) return null;
  // Legacy e2b IDs are rendered as MCQ, never as a Bengali typing field.
  const displayKind = kind === 'e2b' ? 'choice' : kind;
  let options=[];
  if(displayKind==='choice'){
    const correct=String(item.meaning||'').trim();
    const pool=[...new Set(lesson.items
      .filter((_,i)=>i!==index)
      .map(row=>String(row.meaning||'').trim())
      .filter(value=>value && value!==correct))];
    const offset=(Number(lesson.day)*7+Number(round||0)*11+index*3)%Math.max(1,pool.length);
    const rotated=pool.slice(offset).concat(pool.slice(0,offset));
    options=[correct,...rotated.slice(0,2)];
    const rotate=(Number(lesson.day)+index+Number(round||0))%options.length;
    options=options.slice(rotate).concat(options.slice(0,rotate));
  }
  return {id,index,kind:displayKind,item,options,english:displayKind!=='choice'};
}
export function validVocabularyState(data, day, step) {
  if(!data || data.version!==4 || data.day!==day || data.step!==step ||
      !['study','test','review','done'].includes(data.phase) || !Array.isArray(data.pending) ||
      !Array.isArray(data.results) || data.total !== (step===0?2:1)*(vocabularyDay(step===1?day-1:day)?.items?.length||0) || (step===1 && data.sourceDay!==day-1)) return false;
  const lesson=vocabularyDay(step===1?day-1:day);
  if (!lesson || data.pending.some(id=>!vocabularyQuestion(lesson,id,Number(data.round)||0))) return false;
  if (new Set(data.pending).size!==data.pending.length || data.pending.length>data.total) return false;
  if (data.phase==='done' && (data.passed!==true || data.pending.length!==0)) return false;
  if (data.phase==='test' && data.pending.length===0) return false;
  return true;
}
export function articleParts(lesson) {
  // Every inline marker belongs to a curated Bengali sentence. For the original
  // formulaic utterances use a fully aligned bilingual model, not a noun anchor.
  return lesson.storySections.map(section=>({...section,lines:section.indices.map(index=>({index,item:lesson.items[index]}))}));
}
export function exampleParts(example,word) {
  const escaped=word.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  return example.split(new RegExp('('+'\\b'+escaped+'\\b'+')','i')).filter(Boolean).map(text=>({text,highlight:text.toLowerCase()===word.toLowerCase()}));
}
