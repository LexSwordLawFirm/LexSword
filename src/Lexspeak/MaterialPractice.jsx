import {GrammarField} from "./GrammarField";
import React,{useState} from 'react';
import VoiceAnswer from './VoiceAnswer';
import {PatternHear} from './DailyPatternPractice';
import {gapFor,keyOf,patternKey} from './dailyMaterial';
const normalize=s=>keyOf(s);
function Line({row,speak}) {
  return <div className="dpp-example"><div><strong lang="en">{row.en}</strong>{row.bn&&<p>{row.bn}</p>}</div><PatternHear text={row.en} speak={speak}/></div>;
}
function Term({row,speak,recall}) {
  return recall&&row.bn?<details className="dpp-exercise"><summary>{row.bn}</summary><Line row={{en:row.text,bn:row.bn}} speak={speak}/></details>:<Line row={{en:row.text,bn:row.bn}} speak={speak}/>;
}
function Record({row,speak,write=false}) {
  const [open,setOpen]=useState(false),[reviewed,setReviewed]=useState(false),[value,setValue]=useState('');
  return <div className="dpp-exercise"><Line row={row} speak={speak}/>
    {write&&<GrammarField as="textarea"  className="ls-input" lang="en" value={value} onChange={e=>{setValue(e.target.value);setReviewed(false)}} placeholder="এই গঠন বা শব্দ দিয়ে নিজের বাক্য লিখুন"/>}
    <button type="button" className="ls-secondary" disabled={write&&!value.trim()} onClick={()=>setOpen(v=>!v)}>{reviewed?'✓ নিজের রেকর্ড শুনেছেন · ':''}{open?'বন্ধ করুন':'রেকর্ড করুন ও শুনুন'}</button>
    {open&&<VoiceAnswer recordOnly value={{}} onChange={()=>{}} onRecordStart={()=>setReviewed(false)} onReviewed={()=>setReviewed(true)}/>}
  </div>;
}
function Gap({row,card,speak}) {
  const [answer,put]=useState(''),[checked,set]=useState(false);
  const {prompt,answer:expected}=gapFor(row.en,card.terms);
  return <div className="dpp-exercise"><b lang="en">{prompt}</b>{row.bn&&<p>{row.bn}</p>}<PatternHear text={row.en} speak={speak}/><input className="ls-input" lang="en" value={answer} onChange={e=>{put(e.target.value);set(false)}} placeholder="শুনে ইংরেজি লিখুন"/><button type="button" className="ls-secondary" disabled={!answer.trim()} onClick={()=>set(true)}>মিলিয়ে দেখুন</button>{checked&&<p role="status">{normalize(answer)===normalize(expected)?'✓ সঠিক':'নমুনা: '+expected}</p>}</div>;
}
function Choice({row,others,speak,index}) {
  const [selected,set]=useState(null);
  const candidates=[row.en,...new Set(others.map(r=>r.en).filter(s=>normalize(s)!==normalize(row.en)))].slice(0,3);
  const offset=index%candidates.length, options=candidates.slice(offset).concat(candidates.slice(0,offset));
  if(options.length<2)return <Gap row={row} card={{terms:[]}} speak={speak}/>;
  return <div className="dpp-exercise"><p>{row.bn||'অডিও শুনে ঠিক যে বাক্যটি বলা হয়েছে সেটি বাছুন।'}</p><PatternHear text={row.en} speak={speak}/>{options.map(s=><button type="button" className="ls-option" key={s} aria-pressed={selected===s} onClick={()=>set(s)}>{s}</button>)}{selected!==null&&<p role="status">{selected===row.en?'✓ সঠিক':'আবার শুনে চেষ্টা করুন।'}</p>}</div>;
}
export function MaterialCards({cards=[],step=0,speak,sceneSpeak,exclude=new Set(),excludePatterns=new Set()}) {
  const all=cards.flatMap(c=>[...c.examples,...c.dialogue.map(en=>({en,bn:''}))]);
  const seen=new Set(exclude), seenPatterns=new Set(excludePatterns);
  return cards.map(card=>{
    const play=card.scene?(sceneSpeak||speak):speak;
    const rows=[...card.examples,...card.dialogue.map(en=>({en,bn:''}))].filter(r=>{const k=keyOf(r.en);if(seen.has(k))return false;seen.add(k);return true;});
    const pk=patternKey(card.pattern), explain=!pk||!seenPatterns.has(pk);if(pk)seenPatterns.add(pk);
    return <article className="ls-exercise-card dpp-card" key={card.id} data-material-id={card.id}>
      <small className="dpp-number">{card.title}</small>{card.pattern&&(step!==0||!explain)&&<h3 lang="en">{card.pattern}</h3>}
      {step===0&&explain&&<><div className="dpp-block"><h4>কখন বলবেন?</h4><p>{card.trigger}</p></div>{card.pattern&&<div className="dpp-block dpp-formula"><h4>সহজ ফর্মুলা</h4><p lang="en">{card.pattern}</p></div>}{card.tip&&<div className="dpp-tip"><p>{card.tip}</p></div>}</>}
      {rows.map((row,i)=>step===0||step===7?<Line key={row.en} row={row} speak={play}/>:step===1?<details key={row.en} className="dpp-exercise"><summary>{row.bn||(gapFor(row.en,card.terms).prompt==='____'?(card.pattern||'আগে শেখা বাক্যটি মনে করে বলুন'):gapFor(row.en,card.terms).prompt)}{!row.bn&&<span> · {i+1}</span>}</summary><Line row={row} speak={play}/></details>:step===2||step===5?<Record key={row.en} row={row} speak={play} write={step===5}/>:step===3?<Gap key={row.en} row={row} card={card} speak={play}/>:<Choice key={row.en} row={row} others={all} speak={play} index={i}/>)}
      {card.terms.length>0&&<div className="dpp-block"><h4>{step===0&&card.pattern?"এখনই বলুন · শব্দ ও চাংক":"শব্দ ও চাংক"}</h4>{step===0&&card.pattern&&<p>এই শব্দ বা চাংক দিয়ে প্রদর্শিত গঠনে নিজের বাক্য বলুন।</p>}{card.terms.map(r=>step===2||step===5?<Record key={r.text} row={{en:r.text,bn:r.bn}} speak={play} write={step===5}/>:step===3?<Gap key={r.text} row={{en:r.text,bn:r.bn}} card={{terms:[]}} speak={play}/>:step===4||step===6?<Choice key={r.text} row={{en:r.text,bn:r.bn}} others={card.terms.map(t=>({en:t.text}))} speak={play} index={card.terms.indexOf(r)}/>:<Term key={r.text} row={r} speak={play} recall={step===1}/>)}</div>}
    </article>;
  });
}
