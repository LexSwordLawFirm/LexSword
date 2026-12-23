// Run from your project's root with Node: node Verify-LexSpeak-Pattern-Learning.mjs
import {readFileSync} from 'node:fs';
import {LESSONS,normal,targetsFor} from './src/Lexspeak/lexspeakCurriculum.js';
import {patternLesson} from './src/Lexspeak/patternLearning.js';
import {patternQuestions} from './src/Lexspeak/patternQuestions.js';
const sql=readFileSync(new URL('./LexSpeak-Pattern-Learning.sql',import.meta.url),'utf8');
const cues=JSON.parse(sql.split('$plan$')[1]);
const keys=JSON.parse(sql.split('$keys$')[1]);
let groups=0,examples=0,tasks=0,questions=0;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
for(let d=1;d<=180;d++){
  const p=patternLesson(d);
  check([2,3].includes(p.groups.length)&&p.words.length>=10,'Bad day '+d);
  groups+=p.groups.length;tasks+=p.exercises.length;
  check(cues[d-1].length===p.exercises.length,'SQL plan mismatch '+d);
  for(let j=0;j<p.exercises.length;j++){
    const x=p.exercises[j],y=cues[d-1][j];
    for(const k of ['p','i','word','pattern'])check(x[k]===y[k],'SQL cue mismatch '+d);
  }
  for(const g of p.groups){
    check(g.examples.length===5&&new Set(g.examples.map(r=>normal(r.en))).size===5,'Bad examples '+d);
    check(new Set(g.cues.map(r=>normal(r.word))).size===3,'Bad cues '+d);
    for(const r of g.examples){
      check(r.bn&&r.meaning&&normal(r.en).split(' ').includes(normal(r.word)),'Untaught vocabulary '+d);
      examples++;
    }
  }
  for(const step of [1,4,6]){
    const qs=patternQuestions(d,step);
    if(step===6)check(qs.length===targetsFor(d).quiz,'Quiz count mismatch '+d);
    check(JSON.stringify(qs.map(q=>q.answer))===JSON.stringify(keys[d][step]),'SQL key mismatch '+d+' / '+step);
    for(const q of qs){
      const rows=q.source===d?p.groups.flatMap(g=>g.examples):LESSONS[q.source-1].rows;
      check(q.source<=d&&q.options.length===3&&new Set(q.options).size===3,'Bad question '+d);
      check(q.options.every(o=>rows.some(r=>[r.en,r.bn,r.word,r.meaning].includes(o))),'Untaught option '+d);
      if(q.audioText)check(rows.some(r=>r.en===q.audioText),'Unknown audio '+d);
      questions++;
    }
  }
}
console.log({days:180,groups,examples,tasks,questions,sqlAnswerKeys:'MATCH'});
