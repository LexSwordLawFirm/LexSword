import React,{useEffect,useRef,useState} from 'react';
import {Mic,Square,Circle} from 'lucide-react';
import './englishCoach.css';

// Two distinct recording modes; cancellation works even while permission is pending.
export default function RecordControls({active,recording,disabled=false,onStart,onStop,seconds=0,finishing=false}){
 const [mode,setMode]=useState(''),session=useRef(null),callbacks=useRef({onStart,onStop});
 callbacks.current={onStart,onStop};
 function end(){if(!session.current)return;session.current=null;setMode('');callbacks.current.onStop();}
 function begin(kind,pointer){if(disabled||active||session.current)return;session.current={kind,pointer};setMode(kind);callbacks.current.onStart();}
 function endPointer(e){if(session.current?.kind==='hold'&&session.current.pointer===e.pointerId)end();}
 useEffect(()=>{
   if(!active&&session.current){session.current=null;setMode('');}
 },[active]);
 useEffect(()=>{
   const pointer=e=>endPointer(e),leave=()=>end(),hide=()=>{if(document.hidden)leave();};
   const blur=()=>{if(session.current?.kind==='hold')end();};
   window.addEventListener('pointerup',pointer);window.addEventListener('pointercancel',pointer);
   window.addEventListener('blur',blur);window.addEventListener('pagehide',leave);document.addEventListener('visibilitychange',hide);
   return()=>{window.removeEventListener('pointerup',pointer);window.removeEventListener('pointercancel',pointer);window.removeEventListener('blur',blur);window.removeEventListener('pagehide',leave);document.removeEventListener('visibilitychange',hide);};
 },[]);
 const clock=Math.floor(seconds/60).toString().padStart(2,'0')+':'+Math.floor(seconds%60).toString().padStart(2,'0');
 return <div className="lsg-recorder">
   <div className={'lsg-rec-status'+(recording?' is-recording':'')} role="status">
     <span><span className="lsg-rec-dot"/>{recording?'রেকর্ড হচ্ছে':finishing?'প্রস্তুত হচ্ছে':active?'অনুমতির অপেক্ষা':seconds>0?'রেকর্ডের সময়':'রেকর্ডিং'}</span>
     <strong aria-label={seconds+' seconds'}>{clock}</strong>
   </div>
   <div className="lsg-rec-buttons">
     <button type="button" className={'lsg-hold'+(mode==='hold'?' is-active':'')} disabled={finishing||(!mode&&(disabled||active))||mode==='tap'} aria-pressed={mode==='hold'}
       onPointerDown={e=>{if(e.button!==0||e.isPrimary===false)return;e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}begin('hold',e.pointerId);}}
       onPointerUp={endPointer} onPointerCancel={endPointer} onLostPointerCapture={endPointer}
       onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)begin('hold','key');}}}
       onKeyUp={e=>{if((e.key===' '||e.key==='Enter')&&session.current?.pointer==='key'){e.preventDefault();end();}}}
       onBlur={()=>{if(session.current?.pointer==='key')end();}} onContextMenu={e=>e.preventDefault()}>
       <Mic size={17}/>{mode==='hold'?'বলুন…':'চেপে বলুন'}
     </button>
     <button type="button" className={'lsg-tap'+(mode==='tap'?' is-active':'')} aria-pressed={mode==='tap'} disabled={finishing||(!mode&&(disabled||active))||mode==='hold'} onClick={()=>session.current?.kind==='tap'?end():begin('tap')}>
       {mode==='tap'?<Square size={15}/>:<Circle size={13} fill="currentColor"/>}{mode==='tap'?'থামান':'ট্যাপে শুরু'}
     </button>
   </div>
 </div>;
}
