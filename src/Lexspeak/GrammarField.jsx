import React,{forwardRef,useEffect,useId,useMemo,useState} from 'react';
import {CheckCircle2,AlertCircle,ArrowRight} from 'lucide-react';
import {inspectGrammar,applyGrammarSuggestion} from './grammarEngine';
import './englishCoach.css';

// Keep the original controlled input and its existing validation/save callbacks.
export const GrammarField=forwardRef(function GrammarField({as='input',grammarEnabled=true,value,onChange,disabled,readOnly,...props},ref){
 const id=useId();
 const text=String(value??'');
 const [checked,setChecked]=useState(text);
 useEffect(()=>{const timer=setTimeout(()=>setChecked(text),350);return()=>clearTimeout(timer);},[text]);
 const issues=useMemo(()=>grammarEnabled&&checked===text?inspectGrammar(text):[],[grammarEnabled,checked,text]);
 const hasText=grammarEnabled&&(text.match(/[A-Za-z]+/g)||[]).length>=3;
 const current=hasText&&checked===text;
 const segments=[];let offset=0;
 for(const issue of issues){segments.push(<React.Fragment key={'plain'+offset}>{text.slice(offset,issue.start)}</React.Fragment>);segments.push(<mark className={issue.certainty==='context'?'lsg-context':'lsg-rule'} key={issue.start}>{text.slice(issue.start,issue.end)}</mark>);offset=issue.end;}
 segments.push(<React.Fragment key="tail">{text.slice(offset)}</React.Fragment>);
 const Field=as;
 const useSuggestion=(event,issue)=>{
  event.preventDefault();event.stopPropagation();
  if(disabled||readOnly||!onChange)return;
  const next=applyGrammarSuggestion(text,issue);
  if(next!==text){setChecked(next);onChange({target:{value:next},currentTarget:{value:next}});}
 };
 return <span className="lsg-field">
   <Field {...props} ref={ref} value={value} onChange={onChange} disabled={disabled} readOnly={readOnly}
     aria-describedby={[props['aria-describedby'],hasText?id:undefined].filter(Boolean).join(' ')||undefined}/>
   {hasText&&<span className={'lsg-coach'+(issues.length?' has-issues':'')} id={id}>
     <span className="lsg-heading" role="status">
       {issues.length?<AlertCircle size={17}/>:<CheckCircle2 size={17}/>}
       <span><strong>English Coach</strong><small>{!current?'লেখা যাচাই হচ্ছে…':issues.length?issues.length.toLocaleString('bn-BD')+'টি সংশোধনের পরামর্শ':'এই নিয়মগুলোতে সমস্যা ধরা পড়েনি'}</small></span>
     </span>
     {current&&issues.length>0&&<>
       <span className="lsg-preview" lang="en">{segments}</span>
       <span className="lsg-suggestions">{issues.map(issue=><span className="lsg-suggestion" key={issue.start}>
         <span className="lsg-correction" lang="en"><s>{issue.original}</s><ArrowRight size={15}/><b>{issue.replacement}</b></span>
         <span className="lsg-explanation">{issue.certainty==='context'?'প্রসঙ্গভেদে · ':''}{issue.message}</span>
         <button type="button" className="lsg-apply" disabled={disabled||readOnly||!onChange} onClick={e=>useSuggestion(e,issue)}>সংশোধন</button>
       </span>)}</span>
     </>}
     {current&&<small className="lsg-limit">নিয়মভিত্তিক সহায়তা; সব ব্যাকরণ বা বাক্যের অর্থ নিশ্চিত করতে পারে না।</small>}
   </span>}
 </span>;
});
