import days from './contextVocabularyData.json';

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
  return days[Number(day)-1] || null;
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
  if(!data || data.version!==3 || data.day!==day || data.step!==step ||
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
  const parts=lesson.paragraph.split(/(\[\d+\])/).filter(Boolean);
  const result=[];
  for(let i=0;i<parts.length;i++){
    const m=parts[i].match(/^\[(\d+)\]$/);
    if(!m){result.push({text:parts[i]});continue;}
    const index=Number(m[1]), item=lesson.items[index];
    if(!item){result.push({text:parts[i]});continue;}
    // Keep Bengali case endings attached to the Bengali story anchor.
    const suffix=parts[i+1]?.match(/^(-?[\u0980-\u09FF]+)/u)?.[1]||'';
    if(suffix)parts[i+1]=parts[i+1].slice(suffix.length);
    let anchor=item.storyAnchor||item.meaning;
    if(/^(?:\s+)(?:কর(?:ে|তে|লাম|লেন|ল|ছি|ছে|ব|বেন|া)|করা)/u.test(parts[i+1]||'')&&anchor.endsWith(' করা'))anchor=anchor.slice(0,-4);
    result.push({item,index,anchor:anchor+suffix});
  }
  return result;
}
export function exampleParts(example,word) {
  const escaped=word.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  return example.split(new RegExp('('+'\\b'+escaped+'\\b'+')','i')).filter(Boolean).map(text=>({text,highlight:text.toLowerCase()===word.toLowerCase()}));
}
