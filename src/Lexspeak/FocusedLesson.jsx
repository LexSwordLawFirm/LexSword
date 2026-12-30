import React,{useEffect,useRef,useState} from 'react';
import {CheckCircle2,ChevronDown,Lock,Volume2,Check} from 'lucide-react';
import {practicePatterns} from './patternPractice';
import {requiredForPattern,sentenceKey} from './patternListeningLayout';
import {stopAudio} from './audioSession';
import './focusedLesson.css';
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);

// Native disclosures keep progress mounted; the lesson-level accordion
// closes only peers, and active blocks can be reopened by their summary.
export function LessonPart({title,children,initialOpen=false,sectionRef,className='',id}){
 const [open,setOpen]=useState(initialOpen);
 return <details id={id} ref={sectionRef} className={'lf-extra lf-lesson-part '+className} open={open}
   onToggle={e=>{if(e.target===e.currentTarget)setOpen(e.currentTarget.open);}}>
   <summary><span>{title}</span><ChevronDown size={18} aria-hidden="true"/></summary>
   <div className="lf-lesson-body">{children}</div>
 </details>;
}
export function FocusBlock({id,title,done,active,sectionRef,detail,children,sealed=false,keepOpenOnDone=false}){
 const [expanded,setExpanded]=useState(!!active&&!done&&!sealed);
 const previous=useRef({done,active,sealed});
 useEffect(()=>{
   const old=previous.current;previous.current={done,active,sealed};
   if(sealed){setExpanded(false);return;}
   if(done!==old.done){setExpanded(done?!!keepOpenOnDone:!!active);return;}
   if(active&&!old.active&&!done)setExpanded(true);
 },[done,active,sealed,keepOpenOnDone]);
 if(!active&&!done)return null;
 return <section ref={sectionRef} data-focus-id={id} data-focus-active={active&&!done?'yes':undefined} className="lf-focus-block">
   <details className={done?'lf-completed':'lf-open'} open={!sealed&&expanded}
     onToggle={e=>{if(e.target!==e.currentTarget)return;if(sealed){if(e.currentTarget.open)e.currentTarget.open=false;}else setExpanded(e.currentTarget.open);}}
     onClick={e=>{if(sealed&&e.target.closest('summary')===e.currentTarget.querySelector(':scope > summary'))e.preventDefault();}}>
    <summary aria-disabled={sealed?true:undefined} className={done?'':'lf-active-header'}>{done?<CheckCircle2 size={19}/>:<span className="lf-live-dot"/>}<span><strong>{title}</strong>{detail&&<small>{detail}</small>}</span>{done?<b>সম্পন্ন</b>:<span className="lf-active-label">চলমান</span>}{sealed?<Lock size={17} aria-label="চর্চা শেষ পর্যন্ত বন্ধ"/>:<ChevronDown size={17} aria-hidden="true"/>}</summary>
    <div className="lf-content">{children}</div>
   </details>
 </section>;
}
export function FocusItems({items,done,label,render,namespace='item',review=false}){
 const first=items.findIndex((item,i)=>!done(item,i));
 return <div className="lf-items">
  {items.map((item,i)=>{
   const completed=done(item,i);
   if(review)return <LessonPart key={i} title={label(item,i)} initialOpen={i===0}>{render(item,i)}</LessonPart>;
   if(i!==first&&!completed)return null;
   return <FocusBlock key={i} id={namespace+'-'+i} title={label(item,i)} done={completed} active={i===first}>{render(item,i)}</FocusBlock>;
  })}
  {first>=0&&<small className="lf-remaining"><Lock size={13}/> {bn(items.filter((item,i)=>!done(item,i)).length)}টি কাজ বাকি · বর্তমান কাজ শেষে পরেরটি খুলবে।</small>}
 </div>;
}
export function studyComplete(day,form,rows){
 const pats=practicePatterns(day);
 return pats.length>0&&pats.every(p=>form?.patternStudy?.[p.id]===true)&&rows.every((_,i)=>form?.a?.[i]===true);
}
function playSentence(speak,text,done,fail){speak(text,done,fail);}
export function FocusedPatternStudy({day,rows,flags,form,change,renderRequiredRow,speak,notify}){
 const patterns=practicePatterns(day);
 const [playing,setPlaying]=useState(null);
 const patternRefs=useRef({});
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;stopAudio();};},[]);
 const studied=form.patternStudy||{};
 const sample=form.patternStudyAudio||{};
 const done=p=>studied[p.id]===true&&requiredForPattern(p,rows).every(r=>flags[r.index]===true);
 const first=patterns.findIndex(p=>!done(p));
 const current=first<0?null:patterns[first];
 const listen=(p,r,index)=>{
   const key=p.id+':'+index;
   setPlaying(key);
   playSentence(speak,r.example,()=>{if(alive.current){setPlaying(null);change({patternStudyAudio:{...sample,[key]:true}});}},()=>{if(alive.current){setPlaying(null);notify('অডিও সম্পূর্ণ শোনা যায়নি। আবার চেষ্টা করুন।');}});
 };
 return <div id={'daily-patterns-'+day} className="lf-study">
  <p className="lf-subtle">দিন {bn(day)} · {bn(patterns.filter(done).length)}/{bn(patterns.length)} প্যাটার্ন। প্রত্যেকটির অর্থ বুঝে তিনটি নমুনা শুনুন ও মুখে বলুন।</p>
  {patterns.map((p,i)=>{
   if(!done(p)&&p!==current)return null;
   const required=requiredForPattern(p,rows), shown=new Set();
   const samples=p.examples.map((r,j)=>({r,j,matches:required.filter(x=>sentenceKey(x.row.en)===sentenceKey(r.example))}));
   const okay=samples.every(({j,matches})=>matches.length?matches.every(x=>flags[x.index]===true):sample[p.id+':'+j]===true)&&required.every(x=>flags[x.index]===true);
   return <FocusBlock key={p.id} sectionRef={el=>{patternRefs.current[p.id]=el;}} id={'pattern-'+p.id} title={p.displayPattern||p.pattern} done={done(p)} active={p===current} detail={'প্যাটার্ন '+bn(i+1)+' · ৩টি উদাহরণ'}>
     <div className="lf-study-model"><b>কখন বলবেন?</b><p>{p.introduction||p.trigger}</p><b>সহজ গঠন</b><p lang="en">{p.formula}</p>{p.smartTip&&<p>{p.smartTip}</p>}</div>
     {samples.map(({r,j,matches})=><div className="lf-study-row" key={j}>
       {matches.length?matches.map(x=>{shown.add(x.index);return <React.Fragment key={x.index}>{renderRequiredRow(x)}</React.Fragment>}):<><div><strong lang="en">{r.example}</strong><p>{r.translationBn}</p></div><button type="button" className="ls-secondary" onClick={()=>listen(p,r,j)} aria-label={'শুনুন: '+r.example}>{sample[p.id+':'+j]?<Check size={17}/>:<Volume2 size={17}/>} শুনুন</button></>}
     </div>)}
     {required.filter(x=>!shown.has(x.index)).map(x=><div className="lf-study-row" key={x.index}>{renderRequiredRow(x)}</div>)}
     {p.drillWords?.length>0&&<details className="lf-extra"><summary>আরও বলার ইঙ্গিত</summary>{p.drillWords.map((r,j)=><div className="lf-study-row" key={j}><div><b lang="en">{r.chunk}</b><p>{r.translationBn}</p></div><button type="button" className="ls-secondary" onClick={()=>speak(r.example)}><Volume2 size={16}/> শুনুন</button></div>)}</details>}
     {!done(p)&&<button type="button" className="ls-primary" disabled={!okay} onClick={()=>{stopAudio();setPlaying(null);change({patternStudy:{...studied,[p.id]:true}});}}>সম্পন্ন <Check size={17}/></button>}
   </FocusBlock>;
  })}
  {first<0&&<p className="ls-correct-box">আজকের সব মূল প্যাটার্নের তিনটি উদাহরণ সম্পন্ন।</p>}
 </div>;
}
