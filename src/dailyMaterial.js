import { topicPatterns } from './topicPatternBank.js';
import { transferForDay } from './situationalTransferBank.js';
import { sceneInstruction, sceneTip } from './sceneGuidance.js';
import { userPatternForDay } from './userSpokenPatterns.js';
export const list = x => Array.isArray(x) ? x : [];
export const keyOf = x => typeof x==='string' ? x.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[.!?,;:]+$/,'').replace(/\s+/g,' ') : '';
const strings = x => list(x).filter(v=>typeof v==='string'&&v.trim());
export const patternKey = x=>keyOf(String(x||'').replace(/…|\.{3,}|_{2,}|\[[^\]]+\]/g,' [slot] ').replace(/\s*\+\s*/g,' '));
export const stripRole = x => x.replace(/^[AB]:\s*/i,'');
const distinct = (items,key) => [...new Map(items.filter(v=>key(v)).map(v=>[key(v),v])).values()];
const contexts=['দৈনন্দিন জীবন','ভ্রমণ','কর্মক্ষেত্র'];
export function dailyMaterial(day, server) {
  const scenes = Number(server?.day)===Number(day) ? list(server.scenes) : [];
  const sceneCards=scenes.flatMap((s,i)=>{
    if(typeof s?.pattern!=='string'||!s.pattern.trim())return [];
    const words=list(s.words).filter(v=>Array.isArray(v)&&typeof v[0]==='string').map(([text,bn])=>({text,bn:typeof bn==='string'?bn:''}));
    const chunks=strings(s.chunks).map((text,j)=>({text,bn:typeof s.meanings?.[j]==='string'?s.meanings[j]:''}));
    return [{id:'scene-'+day+'-'+i,pattern:s.pattern,trigger:sceneInstruction(s),tip:sceneTip(s),title:contexts[i],scene:true,
      examples:distinct(strings(s.lines).map(en=>({en,bn:''})),v=>keyOf(v.en)),
      terms:distinct([...words,...chunks],v=>keyOf(v.text)),dialogue:strings(s.dialogue).map(stripRole)}];
  });
  const topics=transferForDay(day).map(u=>({id:u.id,title:u.title,trigger:u.goal,pattern:'',tip:'',
    examples:list(u.examples).filter(r=>keyOf(r.en)),terms:strings(u.chunks).map(text=>({text,bn:''})),dialogue:strings(u.dialogue).map(stripRole)}));
  return [...sceneCards,...userPatternForDay(day),...topicPatterns.filter(p=>p.day===Number(day)),...topics];
}
export function materialSentences(cards) {
  return distinct(cards.flatMap(c=>[...c.examples,...c.dialogue.map(en=>({en,bn:''}))]),r=>keyOf(r.en));
}
export function materialTerms(cards) {
  return distinct(cards.flatMap(c=>c.terms),r=>keyOf(r.text));
}
export function gapFor(en, terms) {
  const candidates=terms.flatMap(t=>{
    const term=t.text;
    if(!keyOf(term))return [];
    const source=en.toLowerCase(), target=term.toLowerCase();
    let at=source.indexOf(target);
    while(at>=0){
      const before=source[at-1]||'',after=source[at+target.length]||'';
      if(!/[a-z0-9]/i.test(before)&&!/[a-z0-9]/i.test(after))return [{text:term,at}];
      at=source.indexOf(target,at+1);
    }
    return [];
  }).sort((a,b)=>b.text.length-a.text.length);
  const t=candidates[0];
  if(!t)return {prompt:'____',answer:en};
  const at=t.at;
  return {prompt:en.slice(0,at)+'____'+en.slice(at+t.text.length),answer:en.slice(at,at+t.text.length)};
}
