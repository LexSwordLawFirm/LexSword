import days from './contextVocabularyData.json';

export const CV_STEP_LABELS = [
  'বাংলা দেখে ইংরেজি লিখুন এবং অর্থ বাছুন',
  'বাংলা থেকে ইংরেজি রিকল',
  'শুনে অনুকরণ ও শব্দ লেখা',
  'বাক্যের শূন্যস্থান',
  'প্রসঙ্গ অনুযায়ী অর্থ বাছাই',
  'ইংরেজি থেকে বাংলা লেখা',
  'মিশ্র শব্দ কুইজ',
  'মুখে বলুন, তারপর লিখে মনে করুন',
];

export function vocabularyDay(day) {
  return days[Number(day)-1] || null;
}

export function vocabularyQuestion(lesson, id, round) {
  const [raw, kind] = String(id).split(':');
  const index = Number(raw);
  const item = lesson?.items?.[index];
  if (!item || !['b2e','e2b','gap','listen','choice'].includes(kind)) return null;
  let options=[];
  if(kind==='choice'){
    // Exactly three Bengali meanings: one verified correct meaning and two
    // distinct distractors drawn from this same day's taught vocabulary.
    const correct=String(item.meaning||'').trim();
    const seen=new Set([correct]);
    const distractors=[];
    const pool=lesson.items
      .filter((r,i)=>i!==index)
      .map(r=>String(r.meaning||'').trim())
      .filter(Boolean);
    const offset=(lesson.day*7+round*11+index*3)%Math.max(1,pool.length);
    const rotated=pool.slice(offset).concat(pool.slice(0,offset));
    for(const meaning of rotated){
      if(!seen.has(meaning)){
        seen.add(meaning);
        distractors.push(meaning);
        if(distractors.length===2)break;
      }
    }
    options=[correct,...distractors];
    const rotate=(lesson.day+index+round)%options.length;
    options=options.slice(rotate).concat(options.slice(0,rotate));
  }
  return {id,index,kind,item,options,english:kind!=='e2b'&&kind!=='choice'};
}
export function validVocabularyState(data, day, step) {
  if(!data || data.version!==2 || data.day!==day || data.step!==step ||
      !['study','test','review','done'].includes(data.phase) || !Array.isArray(data.pending) ||
      !Array.isArray(data.results) || data.total !== (step===0?60:30)) return false;
  const lesson=vocabularyDay(day);
  if (!lesson || data.pending.some(id=>!vocabularyQuestion(lesson,id,Number(data.round)||0))) return false;
  if (new Set(data.pending).size!==data.pending.length || data.pending.length>data.total) return false;
  if (data.phase==='done' && (data.passed!==true || data.pending.length!==0)) return false;
  if (data.phase==='test' && data.pending.length===0) return false;
  return true;
}
export function articleParts(lesson) {
  return lesson.paragraph.split(/(\[\d+\])/).filter(Boolean).map(text=>{
    const m=text.match(/^\[(\d+)\]$/);
    return m? {item:lesson.items[Number(m[1])], index:Number(m[1])}:{text};
  });
}
export function exampleParts(example,word) {
  const escaped=word.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  return example.split(new RegExp('('+'\\b'+escaped+'\\b'+')','i')).filter(Boolean).map(text=>({text,highlight:text.toLowerCase()===word.toLowerCase()}));
}
