// Graded questions are generated solely from the examples and words in Pattern Learning.
// Fixed option order is shared with the database migration. Earlier editions remain intact.
import { LESSONS, normal, targetsFor } from './lexspeakCurriculum.js';
import { patternLesson } from './patternLearning.js';
export const PATTERN_EDITION = 'pattern2';
const memo = new Map();
const unique = (a,key) => [...new Map(a.map(x=>[key(x),x])).values()];
function question(day,row,kind,seed,legacyOnly=false) {
  const lesson=patternLesson(day);
  const lines=lesson.groups.flatMap(g=>g.examples);
  const isWord=kind==='word'||kind==='meaning';
  const pool=legacyOnly?LESSONS[day-1].rows:isWord?lesson.words:lines;
  const answerKey=kind==='word'?'word':kind==='meaning'?'meaning':kind==='sentence'?'en':'bn';
  const promptKey=kind==='word'?'meaning':kind==='meaning'?'word':kind==='sentence'?'bn':'en';
  const key = x => String(x[answerKey]).trim();
  const choices=unique(pool.filter(x=>key(x)!==key(row)&&x[promptKey]!==row[promptKey]),key);
  const j=(day*11+seed*7)%choices.length;
  const wrong=[choices[j],choices[(j+1+Math.floor(choices.length/2))%choices.length]];
  if(wrong[0]===wrong[1])wrong[1]=choices[(j+1)%choices.length];
  const answer=(day+seed*2+kind.length)%3;
  const options=wrong.map(key);options.splice(answer,0,key(row));
  const original=LESSONS[day-1].rows.findIndex(r=>normal(r.en)===normal(row.en));
  const q=kind==='word'?'বাংলা অর্থ থেকে ইংরেজি শব্দ বাছুন: '+row.meaning:
    kind==='meaning'?'শব্দের বাংলা অর্থ বাছুন: '+row.word:
    kind==='sentence'?'বাংলা বাক্যটির ইংরেজি বাছুন: '+row.bn:'বাক্যটি শুনে বাংলা অর্থ বাছুন।';
  return {q,options,answer,source:day,row:original,skill:isWord?'vocabulary':kind==='sentence'?'grammar':'comprehension',
    why:isWord?row.word+' — '+row.meaning:row.en+' — '+row.bn,
    ...(kind==='listen'?{audioText:row.en,allowDevice:true}:{})};
}
function wordSet(day,kind,legacyOnly=false) {
  const rows=legacyOnly?unique(LESSONS[day-1].rows,r=>normal(r.word)):patternLesson(day).words;
  return rows.map((r,i)=>question(day,r,kind,i,legacyOnly));
}
function lineSet(day,kind,legacyOnly=false) {
  const rows=legacyOnly?LESSONS[day-1].rows:patternLesson(day).groups.flatMap(g=>g.examples);
  return rows.map((r,i)=>question(day,r,kind,i,legacyOnly));
}
function priorDays(day) {return [1,3,7,14,30,60].map(g=>day-g).filter(d=>d>0);}
export function patternQuestions(day,step) {
  const id=day+':'+step;
  if(memo.has(id))return memo.get(id);
  const prior=priorDays(day);
  let set;
  if(step===1) {
    const d=prior[0]||day;
    set=[...wordSet(d,'word',d!==day),...prior.slice(1).map((x,i)=>lineSet(x,'listen',true)[(day+i)%lineSet(x,'listen',true).length])];
    // The current lesson is also revised, rather than quizzing untaught material.
    if(d!==day)set.push(lineSet(day,'sentence')[day%lineSet(day,'sentence').length]);
  } else if(step===4) {
    set=lineSet(day,'sentence');
  } else if(step===6) {
    const total=targetsFor(day).quiz;
    const words=wordSet(day,'meaning'),lines=lineSet(day,'listen'),grammar=lineSet(day,'sentence');
    const pool=[];
    // Interleave vocabulary, listening and sentence use. Revisit learned days as the course advances.
    for(let i=0;i<Math.max(words.length,lines.length,grammar.length);i++) {
      for(const list of [words,lines,grammar])if(list[i])pool.push(list[i]);
    }
    const review=prior.map((d,i)=>lineSet(d,i%2?'sentence':'listen',true)[(day+i)%lineSet(d,'listen',true).length]);
    set=[...pool.slice(0,Math.max(0,total-review.length)),...review];
    if(set.length<total) {
      for(const d of [day,...prior]) {
        for(const q of wordSet(d,'word',d!==day)) {
          if(set.length>=total)break;
          set.push(q);
        }
      }
    }
    set=set.slice(0,total);
  } else throw new Error('Invalid pattern assessment');
  memo.set(id,set);
  return set;
}
