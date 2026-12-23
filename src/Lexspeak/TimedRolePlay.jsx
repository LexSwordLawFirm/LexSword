import React, { useEffect, useRef, useState } from 'react';
import { Mic, Volume2, Check } from 'lucide-react';
import { stopAudio } from './audioSession';

// Timing is intentionally based on the displayed line, not speech recognition.
export const turnTime = (line, speed = .9) => Math.max(3000, Math.ceil(line.trim().split(/\s+/).length * 600 / Math.max(.5, speed) + 1600));

export default function TimedRolePlay({ lines, speak, speed = .9, requiredRole, onComplete }) {
  const [role, setRole] = useState(null), [index, setIndex] = useState(-1), [phase, setPhase] = useState('idle');
  const timer = useRef(), generation = useRef(0), callback = useRef(onComplete);
  callback.current = onComplete;
  const stop = () => { generation.current++; clearTimeout(timer.current); stopAudio(); };
  useEffect(() => () => stop(), []);
  function next(i, choice, token) {
    if (token !== generation.current) return;
    if (i >= lines.length) { setPhase('done'); callback.current?.(choice); return; }
    setIndex(i);
    const mine = i % 2 === (choice === 'A' ? 0 : 1);
    setPhase(mine ? 'user' : 'partner');
    if (mine) timer.current = setTimeout(() => next(i+1, choice, token), turnTime(lines[i], speed));
    else {
      const fail = () => { if (token === generation.current) { clearTimeout(timer.current); setPhase('error'); } };
      timer.current = setTimeout(fail, Math.max(30000, turnTime(lines[i], speed)*3));
      speak(lines[i], () => {
        if (token !== generation.current) return;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => next(i+1, choice, token), 550);
      }, fail);
    }
  }
  function start(choice) { stop(); setRole(choice); next(0, choice, generation.current); }
  return <div className="ls-teach-card ls-teach-dialog">
    <b>দুজনের কথোপকথন · নিজের ভূমিকা বাছুন</b>
    <p>আপনার পালায় বাক্যটি মুখে বলুন। বাক্যের দৈর্ঘ্য অনুযায়ী সময় দেওয়া হবে। তারপর অপর পক্ষ নিজে থেকে বলবে।</p>
    <div className="fp-actions">{['A','B'].map(r => <button type="button" key={r} disabled={!!requiredRole && requiredRole !== r} className="fp-pill" aria-pressed={role===r} onClick={()=>start(r)}>আমি {r}</button>)}
    <button type="button" className="fp-pill" onClick={()=>{stop();setPhase('idle');setIndex(-1);}}>থামুন</button></div>
    <div className="fp-chat">{lines.map((line,i)=><div key={i} className={i%2?'fp-right':''} style={{border:i===index?'2px solid #398a80':undefined}}><b>{i%2?'B':'A'}</b> <span lang="en">{line}</span></div>)}</div>
    <p role="status" className="ls-teach-status">{phase==='user'?<>আপনার পালা — বলুন <Mic size={18} aria-hidden="true" /></>:phase==='partner'?<>অপর পক্ষ বলছে <Volume2 size={18} aria-hidden="true" /></>:phase==='done'?<>কথোপকথন সম্পন্ন <Check size={18} aria-hidden="true" /></>:phase==='error'?'অডিও চালানো যায়নি। নিজের ভূমিকা আবার চাপুন।':'শুরু করতে A অথবা B চাপুন।'}</p>
    {phase==='user' && <button type="button" className="fp-pill" onClick={()=>{clearTimeout(timer.current);next(index+1,role,generation.current);}}>বলা শেষ →</button>}
    <small>এটি সময়ভিত্তিক অনুশীলন; উচ্চারণ যাচাই করে না।</small>
  </div>;
}
