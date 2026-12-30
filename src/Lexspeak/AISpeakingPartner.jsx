import React,{useEffect,useRef,useState} from 'react';
import {Mic,Volume2,CheckCircle2,ChevronRight,RefreshCw} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {vocabularyDay} from './contextVocabulary';
import {practicePatterns} from './patternPractice';
import {inspectGrammar,applyGrammarSuggestion} from './grammarEngine';
import {startAudio,stopAudio} from './audioSession';
import StudioRecorder from './StudioRecorder';
import {levelFor,words,validReply,localPrompt,enableConversation,conversationName,coachReply,enableVoice,naturalClip,whisperClip} from './localSpeakingAI';
import './aiSpeakingPartner.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const titles=['গল্প নিয়ে কথা','নিজের ভাষায় বলুন','বাস্তব কথোপকথন'];
export default function AISpeakingPartner({day,uid,speak,onStatus}){
 const lesson=vocabularyDay(day),level=levelFor(day);
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 const [reply,setReply]=useState(''),[review,setReview]=useState(null),[prepared,setPrepared]=useState(false);
 const [nextQuestion,setNextQuestion]=useState(''),[model,setModel]=useState(conversationName()),[natural,setNatural]=useState(false),[setup,setSetup]=useState(''),[progress,setProgress]=useState(0);
 const [playing,setPlaying]=useState(false),[heard,setHeard]=useState(false),[capture,setCapture]=useState(''),[captureSecs,setCaptureSecs]=useState(0);
 const [feedback,setFeedback]=useState(null),[retry,setRetry]=useState(false);
 const latest=useRef(null),lock=useRef(false),alive=useRef(false),status=useRef(onStatus),draft=useRef(null),player=useRef(0),generation=useRef(0),captureText=useRef('');
 status.current=onStatus;
 const pos=data?.position??0;
 const q=localPrompt(day,Math.min(pos,2),lesson);
 const question=nextQuestion||q.question;
 const reset=()=>{setReply('');setReview(null);setPrepared(false);setHeard(false);setFeedback(null);setRetry(false);};
 async function rpc(action='get',payload={}){
  if(lock.current)return null;lock.current=true;setBusy(true);setErr('');
  try{
   const {data:s,error}=await supabase.rpc('lexspeak_ai_speaking_v1',{p_day:day,p_action:action,p_payload:action==='get'?{}:{position:latest.current?.position,...payload}});
   if(error)throw error;
   if(!s||s.day!==day||!Number.isInteger(s.position)||s.position<0||s.position>3||s.ready!==(s.position===3))throw Error('Invalid progress response');
   if(!alive.current)return null;
   if(latest.current?.position!==s.position)reset();
   latest.current=s;setData(s);status.current?.({day,ready:s.ready,done:s.position,total:3});return s;
  }catch(e){if(alive.current)setErr('সেভ/লোড হয়নি। '+(e.message||'আবার চেষ্টা করুন।'));return null;}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 useEffect(()=>{alive.current=true;latest.current=null;status.current?.({day,ready:false});rpc();return()=>{alive.current=false;generation.current++;player.current++;draft.current?.finish?.();stopAudio();};},[day,uid]);
 useEffect(()=>{if(!capture||capture==='transcribing')return;const t=setInterval(()=>setCaptureSecs(s=>s+1),1000);return()=>clearInterval(t);},[capture]);
 async function setupEngine(kind){
  if(setup||capture||playing||busy)return;setSetup(kind);setProgress(0);setErr('');
  try{if(kind==='voice'){await enableVoice(setProgress);if(alive.current)setNatural(true);}else{const name=await enableConversation(setProgress,kind==='web');if(alive.current)setModel(name);}}
  catch{if(alive.current)setErr('এই ডিভাইসে মডেল চালু হয়নি। বিনামূল্যের সাধারণ চর্চা ও বিদ্যমান ভয়েস চালু থাকবে।');}
  finally{if(alive.current)setSetup('');}
 }
 function cancelPlay(){player.current++;stopAudio();setPlaying(false);}
 async function play(){
  if(playing||capture||setup||busy)return;
  const token=++player.current;setPlaying(true);
  const finish=()=>{if(alive.current&&token===player.current){setPlaying(false);setHeard(true);}};
  const fail=()=>{if(alive.current&&token===player.current){setPlaying(false);setErr('অডিও শোনা যায়নি। আবার শুনুন অথবা প্রশ্নটি পড়ে এগোন।');}};
  const fallback=()=>{if(alive.current&&token===player.current)speak(question,finish,fail,0.8);};
  if(!natural)return fallback();
  try{
   const clip=await naturalClip(question);if(!alive.current||token!==player.current)return;
   const url=URL.createObjectURL(clip),audio=new Audio(url);let release;
   const cleanup=()=>{audio.onended=audio.onerror=null;audio.pause();URL.revokeObjectURL(url);release?.();};
   release=startAudio(cleanup);audio.onended=()=>{cleanup();finish();};audio.onerror=()=>{cleanup();fallback();};
   await audio.play().catch(()=>{cleanup();fallback();});
  }catch{fallback();}
 }
 const change=v=>{setReply(v);setReview(null);setFeedback(null);setPrepared(false);};
 async function listenDraft(remote=false){
  if(capture||busy||setup||playing||prepared)return;
  const SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
  if(!SR){setErr('লাইভ ট্রান্সক্রিপ্ট এই ব্রাউজারে নেই। লোকাল Whisper বা লেখা ব্যবহার করুন।');return;}
  try{
   const r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=true;
   if(!remote){
    if(!('processLocally' in r)||typeof SR.available!=='function'||await SR.available({langs:['en-US'],processLocally:true})!=='available'){
     setErr('ডিভাইসের লোকাল পরিচিতি মডেল প্রস্তুত নয়। Whisper, লেখা অথবা সম্মতি দিয়ে অনলাইন ট্রান্সক্রিপ্ট ব্যবহার করুন।');return;}
    r.processLocally=true;
   }
   if(!alive.current)return;
   captureText.current='';const prefix=reply.trim()?reply.trim()+' ':'';
   let release,timer;const finish=()=>{try{r.stop();}catch{}};
   draft.current={finish};release=startAudio(finish);
   r.onresult=e=>{let t='';for(let i=0;i<e.results.length;i++)t+=e.results[i][0].transcript+' ';captureText.current=t;if(alive.current)change((prefix+t).slice(0,1500));};
   r.onerror=()=>{if(alive.current)setErr('ট্রান্সক্রিপ্ট পাওয়া যায়নি। আবার চেষ্টা করুন বা লিখুন।');};
   r.onend=()=>{clearTimeout(timer);release?.();draft.current=null;if(alive.current)setCapture('');};
   r.start();setCapture(remote?'online':'live');setCaptureSecs(0);timer=setTimeout(finish,45000);
  }catch{draft.current?.finish?.();draft.current=null;setCapture('');setErr('মাইক্রোফোন/ট্রান্সক্রিপ্ট চালু হয়নি।');}
 }
 async function whisper(){
  if(capture||busy||setup||playing||prepared)return;
  let stream,release,timer;setCapture('requesting');
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!alive.current){stream.getTracks().forEach(t=>t.stop());return;}
   const rec=new MediaRecorder(stream),chunks=[];let done=false;
   const finish=()=>{if(done)return;done=true;clearTimeout(timer);if(rec.state!=='inactive')rec.stop();stream.getTracks().forEach(t=>t.stop());release?.();};
   draft.current={finish};release=startAudio(finish);
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onstop=async()=>{finish();draft.current=null;if(!alive.current)return;setCapture('transcribing');setProgress(0);
    try{const t=await whisperClip(new Blob(chunks,{type:rec.mimeType}),setProgress);if(alive.current){if(t)change(t.slice(0,1500));else setErr('কথা বোঝা যায়নি। আবার বলুন।');}}
    catch{if(alive.current)setErr('Whisper চালু হয়নি। নিজের বলা কথা লিখুন।');}
    finally{if(alive.current)setCapture('');}
   };
   rec.start();setCapture('whisper');setCaptureSecs(0);timer=setTimeout(finish,45000);
  }catch{stream?.getTracks().forEach(t=>t.stop());release?.();draft.current=null;setCapture('');setErr('মাইক্রোফোন চালু হয়নি।');}
 }
 async function check(){
  if(!validReply(reply,day)||busy||capture||setup)return;
  const own=reply.trim(),issues=inspectGrammar(own);setReview({text:own,issues});setRetry(false);
  if(model){const token=++generation.current;setSetup('coach');const advice=await coachReply({day,pos,lesson,patterns:practicePatterns(day).map(p=>p.displayPattern||p.pattern||p.formula).filter(Boolean),reply:own});
   if(alive.current&&generation.current===token){setFeedback(advice);setSetup('');}}
 }
 async function prepare(){
  if(!review||review.text!==reply.trim()||busy||capture||setup)return;
  if(review.issues.some(i=>i.certainty==='rule')&&!retry)return;
  const s=await rpc('begin',{reply:reply.trim(),heard,reviewed:true});if(s)setPrepared(true);
 }
 async function record(ev){
  if(!prepared)return;
  const follow=feedback?.question||(pos===0&&words(reply).length>=level.words*2?"What did you learn from that part of the story, and why?":pos===1&&words(reply).length>=level.words*2?"Imagine someone asks you for advice about this situation. What would you tell them?":"");
  const s=await rpc('record',{pcm:ev.pcm,reviewed:ev.reviewed});
  if(s)setNextQuestion(s.ready?'':(follow||''));
 }
 const issueList=review?.issues||[];
 return <section className="ls-ai" aria-label="Speaking Partner">
  <header className="ls-ai-head"><div><h3>Speaking Partner</h3><p>দিন {bn(day)} · {level.name} · {model||'নিয়মভিত্তিক চর্চা'}</p></div><span>{data?.ready?'সম্পন্ন':'বাধ্যতামূলক'}</span></header>
  <progress max={3} value={pos} aria-label="কথোপকথনের অগ্রগতি"/>
  <p className="ls-ai-muted">{bn(pos)}/৩টি কথোপকথন সম্পন্ন · আজকের গল্প অপরিবর্তিত</p>
  {err&&<div className="ls-ai-error" role="alert">{err}<button type="button" disabled={busy||!!capture||!!setup} onClick={()=>rpc()}>আবার লোড</button></div>}
  {!data&&<p role="status">{busy?'চর্চা লোড হচ্ছে…':'চর্চা লোড করুন।'}</p>}
  {data?.ready?<div className="ls-ai-done"><CheckCircle2 size={25}/><div><strong>আজকের কথা বলার চর্চা সম্পন্ন</strong><p>৩টি রেকর্ডিং, {bn(data.seconds||0)} সেকেন্ড যাচাইকৃত রেকর্ডিং এবং {bn(data.words||0)}টি লিখিত/ট্রান্সক্রিপ্ট শব্দ। এটি উচ্চারণ বা CEFR স্কোর নয়।</p></div></div>:data&&<>
   <details className="ls-ai-fold"><summary>ভয়েস ও লোকাল AI সেটিংস</summary><p>মডেল ডাউনলোড ঐচ্ছিক। প্রথমবার ইন্টারনেট ও পর্যাপ্ত ডিভাইস মেমোরি লাগবে। মডেল না চললেও তিনটি চর্চা বাধ্যতামূলক। কোনো পেইড API নেই।</p>
    <div className="ls-ai-actions"><button type="button" disabled={!!setup||!!capture||busy||!!model||playing} onClick={()=>setupEngine('chrome')}>Chrome AI</button><button type="button" disabled={!!setup||!!capture||busy||model==='WebLLM'||playing} onClick={()=>setupEngine('web')}>WebLLM</button><button type="button" disabled={!!setup||!!capture||busy||natural||playing} onClick={()=>setupEngine('voice')}>{natural?'Kokoro প্রস্তুত':'Kokoro ভয়েস'}</button></div>
    <small>ভয়েস: Kokoro পুরুষ, ০.৮ গতি; না চললে আগের কাস্টম/ব্রাউজার ভয়েস।</small></details>
   {setup&&<p role="status">{setup==='coach'?'লোকাল AI উত্তর যাচাই করছে…':'মডেল প্রস্তুত হচ্ছে · '+bn(progress)+'%'}</p>}
   <div className="ls-ai-turn"><h4>{bn(pos+1)}. {titles[pos]}</h4><p lang="en" className="ls-ai-question">{question}</p>
    <div className="ls-ai-actions"><button type="button" disabled={!!capture||!!setup||busy||prepared} onClick={playing?cancelPlay:play}><Volume2 size={17}/>{playing?'থামান':heard?'আবার শুনুন':'প্রশ্ন শুনুন'}</button></div>
    {level.support>0&&<details className="ls-ai-fold" open={level.support===3}><summary>বাংলা সহায়তা</summary><p>{nextQuestion?'প্রশ্নটি বুঝে নিজের ভাষায় ইংরেজিতে উত্তর দিন।':q.bn}</p>{level.support>=2&&<small>চাংকের সূত্র: {q.hint}</small>}</details>}
    <p>{level.support>=2?'আগে মুখে বলুন, তারপর নিজের বলা কথা লিখুন বা ট্রান্সক্রিপ্ট নিন।':'Answer aloud, then review your transcript.'} · অন্তত {bn(level.words)} শব্দ</p>
    {!prepared&&<><div className="ls-ai-actions"><button type="button" disabled={busy||!!setup||playing||!!capture} onClick={()=>listenDraft(false)}><Mic size={16}/> লোকাল লাইভ</button><button type="button" disabled={busy||!!setup||playing||!!capture} onClick={whisper}>Whisper</button>{capture&&capture!=='transcribing'&&capture!=='requesting'&&<button type="button" onClick={()=>draft.current?.finish?.()}>থামান · {bn(captureSecs)}s</button>}</div>
    {capture==='transcribing'&&<p role="status">লোকাল ট্রান্সক্রিপ্ট হচ্ছে · {bn(progress)}%</p>}
    <details className="ls-ai-fold"><summary>অনলাইন ট্রান্সক্রিপ্ট (ঐচ্ছিক)</summary><p>এই বিকল্পে ব্রাউজার নির্মাতার সার্ভারে আপনার কণ্ঠ পাঠানো হতে পারে। সম্মতি না থাকলে Whisper বা লেখা ব্যবহার করুন।</p><button type="button" disabled={busy||!!setup||playing||!!capture} onClick={()=>listenDraft(true)}>সম্মতি দিয়ে চালু</button></details>
    <label htmlFor={'ls-ai-reply-'+day}>নিজের কথার ইংরেজি</label><textarea id={'ls-ai-reply-'+day} lang="en" rows={4} maxLength={1500} value={reply} disabled={!!setup||busy||!!capture} onChange={e=>change(e.target.value)} placeholder="Write what you said…"/>
    <div className="ls-ai-actions"><small>{bn(words(reply).length)} শব্দ</small><button type="button" disabled={!validReply(reply,day)||busy||!!capture||!!setup} onClick={check}>যাচাই করুন</button></div></>}
    {review&&<div className="ls-ai-coach"><strong>English Coach</strong>
     {issueList.length?issueList.map((i,n)=><div key={n}><p><s>{i.original}</s> <b>{i.replacement}</b> · {i.message}</p>{!prepared&&<button type="button" onClick={()=>change(applyGrammarSuggestion(reply,i))}>সংশোধন</button>}</div>):<p>স্থানীয় নিয়মে নির্দিষ্ট সমস্যা ধরা পড়েনি।</p>}
     {feedback?.feedback&&<p lang="en">{feedback.feedback}</p>}{feedback?.correction&&<p lang="en">AI suggestion: {feedback.correction}</p>}
     <small>AI ও নিয়মভিত্তিক পরামর্শ ভুলও হতে পারে; অর্থ মিলিয়ে নিন।</small>
     {!prepared&&issueList.some(i=>i.certainty==='rule')&&<label className="ls-ai-review"><input type="checkbox" checked={retry} onChange={e=>setRetry(e.target.checked)}/> আবার যাচাই করেছি; প্রস্তাবটি এ প্রসঙ্গে প্রযোজ্য নয়</label>}
     {!prepared&&<button type="button" className="ls-ai-primary" disabled={busy||!!setup||(issueList.some(i=>i.certainty==='rule')&&!retry)} onClick={prepare}>সঠিক করে বলুন <ChevronRight size={16}/></button>}
    </div>}
    {prepared&&<><p>নিজের সংশোধিত উত্তর অন্তত {bn(level.seconds)} সেকেন্ড ধরে বলুন, সম্পূর্ণ রেকর্ড শুনে সেভ করুন।</p><StudioRecorder key={day+':'+pos} minimum={level.seconds} maximum={45} busy={busy} onPass={record}/></>}
   </div></>}
 </section>;
}
