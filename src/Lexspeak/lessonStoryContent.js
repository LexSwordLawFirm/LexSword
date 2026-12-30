// Canonical article-derived material. The vocabulary catalog and all graded
// pattern/recording IDs stay unchanged; no additional database state is needed.
import { vocabularyDay } from './contextVocabulary.js';

const cache = new Map();
export function storyContent(day) {
  day = Number(day);
  if (cache.has(day)) return cache.get(day);
  const lesson = vocabularyDay(day);
  if (!lesson) return null;
  const title = lesson.articleTitle || lesson.title;
  const rows = lesson.items.map((item, index) => ({
    ...item, index, day: Number(day), en: item.example, bn: item.translation,
    kind: 'গল্পের চাংক'
  }));
  const prompts = (lesson.generation || []).map((g, i) => ({
    ...g, section: i, words: g.indices.map(index => rows[index]).filter(Boolean)
  }));
  const result = {title, rows, prompts, lesson};
  cache.set(day,result);
  return result;
}

export function storyPatternContext(day, index, original) {
  const s = storyContent(day);
  if (!s) return original;
  // Story-generation prompts are independent vocabulary groups, not pattern
  // substitutions. Do not attach a prompt's chunks to a grammar pattern merely
  // because the pattern and prompt share the same array index. That caused
  // mismatches such as “Spell ..., please” being paired with “feel nervous”.
  // The story remains unchanged and is practised in its own mandatory steps.
  const base = original ? original + ' ' : '';
  return base + 'আজকের “' + s.title + '” গল্পটি আলাদা করে বুঝুন। গল্পের কোনো চাংক কেবল তখনই এই প্যাটার্নে বসাবেন, যখন তার অর্থ ও বাক্যে কাজ করার ধরন মেলে। না মিললে জোর করে ব্যবহার করবেন না; এই প্যাটার্নের নিচের মিলযুক্ত উদাহরণ থেকেই নতুন বাক্য তৈরি করুন।';
}

// Use the same answer-slot layout as the existing server grader. Never alter
// question count, audio requirement, option count, or the correct numeric key.
// Previously started banks are retained by LessonStepFlow until a new attempt.
export function storyQuestionBank(items, day, step, lesson) {
  if (![1,4,6].includes(step)) return items;
  const story = storyContent(day);
  if (!story) return items;
  const rows = story.rows;
  const pick = (list, seed, correct) => {
    const pool = [...new Set(list.filter(v => typeof v === 'string' && v.trim() && v !== correct))];
    if (pool.length < 2) return null;
    const i = seed % pool.length;
    return [pool[i],pool[(i+Math.max(1,Math.floor(pool.length/2)))%pool.length]];
  };
  return items.map((old,i) => {
    if (!old || old.options?.length !== 3 || !Number.isInteger(old.answer) || old.answer < 0 || old.answer > 2) return old;
    // Retain cumulative level-exam items, as well as today's actual pattern
    // choices. The separate vocabulary rounds already cover all 30 chunks.
    if (step===6 && day%60===0 && old.source && old.source!==day) return old;
    if (step===4 && i < lesson.rows.length) return old;
    const r = rows[(i*7+day+step)%rows.length];
    let q, right, pool, audioText='', why=r.en+' — '+r.bn, skill='vocabulary';
    if (old.audioText) {
      if(i%2===0){
        q='অডিও শুনে সম্পূর্ণ বাক্যটির সঠিক বাংলা অর্থ বাছুন।';
        right=r.bn;pool=rows.map(x=>x.bn);audioText=r.en;
      }else{
        q='অডিও শুনে গল্পে শেখা চাংকটির সঠিক বাংলা অর্থ বাছুন।';
        right=r.meaning;pool=rows.map(x=>x.meaning);audioText=r.word;
      }
      skill='comprehension';
    } else if ((step===4 || step===6) && i%3===2 && lesson.choices?.length) {
      const pattern=lesson.choices[i%lesson.choices.length];
      q=pattern.q; right=pattern.options[pattern.answer]; pool=pattern.options; why=pattern.why; skill='grammar';
    } else if(i%3===0) {
      q='“'+r.meaning+'” — গল্পের কোন ইংরেজি চাংকটি?';right=r.word;pool=rows.map(x=>x.word);
    } else if(i%3===1 && /_{2,}/.test(r.gap||'') && !r.standalone) {
      q=r.gap+' · '+r.bn;right=r.word;pool=rows.map(x=>x.word);
    } else {
      q='গল্পের চাংক “'+r.word+'” এর অর্থ কোনটি?';right=r.meaning;pool=rows.map(x=>x.meaning);
    }
    const wrong=pick(pool,i+day,right);
    if (!right || !wrong) return old;
    const options=[...wrong]; options.splice(old.answer,0,right);
    return {...old,q,options,why,audioText,skill,source:day,row:-1};
  });
}

export function previousDayQuestionBank(slots, day) {
  if (day <= 1) return [];
  const source = day - 1;
  // Recall must never pull grammar choices or examples from the legacy
  // lessonAt() catalog. All question prompts, answers, audio and explanations
  // are from the very same canonical article catalog used in lesson one.
  return storyQuestionBank(slots, source, 1, null);
}

// Preserve the separate long-interval review's original questions and grader
// slots; they are not part of the preceding day's daily Recall.
export function recallWithIntervals(slots, day) {
  return previousDayQuestionBank(slots,day).map((q,i)=>
    slots[i].source<day-1 ? {...slots[i],scheduledRecall:true} : q);
}
