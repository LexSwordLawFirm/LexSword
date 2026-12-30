import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,MessageCircle,Mic,Square,Volume2,VolumeX,Send,CheckCircle2,ChevronDown,ChevronRight,Settings,RefreshCw,Headphones,Sparkles,ArrowLeft} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {vocabularyDay} from './contextVocabulary.js';
import {practicePatterns} from './patternPractice';
import {inspectGrammar} from './grammarEngine';
import {startAudio,stopAudio} from './audioSession';
import {levelFor,words,engineReady,enableConversation,opening,converse,voiceReady,enableVoice,naturalClip,whisperClip} from './localSpeakingAI';
import './aiSpeakingPartner.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const message=(role,text,extra={})=>({role,text,...extra});
const load=key=>{try{const x=JSON.parse(sessionStorage.getItem(key));return x&&['lesson','free'].includes(x.mode)&&Array.isArray(x.history)?{mode:x.mode,scenario:typeof x.scenario==='string'?x.scenario:'open',history:x.history.filter(m=>['assistant','user'].includes(m?.role)&&typeof m.text==='string').slice(-30)}:null;}catch{return null;}};
const store=(key,data)=>{try{sessionStorage.setItem(key,JSON.stringify(data));}catch{}};
const pref=()=>{try{return JSON.parse(localStorage.getItem('lexsword-chat-voice')||'{}');}catch{return {};}};
const savePref=value=>{try{localStorage.setItem('lexsword-chat-voice',JSON.stringify({...pref(),...value}));}catch{}};
export default function AISpeakingPartner({day,uid,speak,onStatus}){
 const lesson=vocabularyDay(day),level=levelFor(day),key='lexsword-chat-v2:'+uid+':'+day;
 const [saved]=useState(()=>load(key)),[mode,setMode]=useState(saved?.mode||''),[scenario,setScenario]=useState(saved?.scenario||'open'),[history,setHistory]=useState(saved?.history||[]);
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[sending,setSending]=useState(false),[err,setErr]=useState('');
 const [modalOpen,setModalOpen]=useState(false),[recapOpen,setRecapOpen]=useState(false);
 const [text,setText]=useState(''),[setup,setSetup]=useState(engineReady()?'ready':'idle'),[pct,setPct]=useState(null),[voiceSetup,setVoiceSetup]=useState(false);
 const setupLock=useRef(false);
 const [settings,setSettings]=useState(false),[chooser,setChooser]=useState(!saved?.mode),[auto,setAuto]=useState(pref().auto!==false),[gender,setGender]=useState(pref().gender||'female'),[natural,setNatural]=useState(voiceReady());
 const [playing,setPlaying]=useState(-1),[capture,setCapture]=useState(''),[captureSecs,setCaptureSecs]=useState(0),[speechChoice,setSpeechChoice]=useState(pref().voiceURI||''),[voices,setVoices]=useState([]);
 const alive=useRef(false),latest=useRef(null),status=useRef(onStatus),rpcLock=useRef(false),sendLock=useRef(false),setupCtl=useRef(null),promptCtl=useRef(null),playToken=useRef(0),captureJob=useRef(null),end=useRef(null),loadRef=useRef(0),voiceToken=useRef(0),micToken=useRef(0),input=useRef(null);
 status.current=onStatus;
 const pos=data?.position??0,ready=!!data?.ready;
 const title=lesson?.articleTitle||'আজকের পাঠ';
 async function rpc(action='get',payload={}){
  if(rpcLock.current)return null;rpcLock.current=true;
  try{
   const {data:s,error}=await supabase.rpc('lexspeak_ai_speaking_v1',{p_day:day,p_action:action,p_payload:action==='get'?{}:{position:latest.current?.position,...payload}});
   if(error)throw error;
   if(!s||s.day!==day||!Number.isInteger(s.position)||s.position<0||s.position>3||s.ready!==(s.position===3))throw Error('Invalid progress');
   if(alive.current){latest.current=s;setData(s);if(action!=='chat')status.current?.({day,ready:s.ready,done:s.position,total:3});}return s;
  }catch{if(alive.current)setErr('অগ্রগতি সেভ হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');return null;}
  finally{rpcLock.current=false;}
 }
 async function refresh(){setLoading(true);setErr('');await rpc();if(alive.current)setLoading(false);}
 useEffect(()=>{alive.current=true;status.current?.({day,ready:false});refresh();if(engineReady())setSetup('ready');else setSetup('idle');return()=>{alive.current=false;loadRef.current++;voiceToken.current++;micToken.current++;setupCtl.current?.abort();promptCtl.current?.abort();playToken.current++;captureJob.current?.cancel?.();stopAudio();};},[day,uid]);
 useEffect(()=>{if(!modalOpen)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';const keydown=e=>{if(e.key==='Escape'&&!sending&&!capture)setModalOpen(false);};window.addEventListener('keydown',keydown);return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',keydown);};},[modalOpen,sending,capture]);
 useEffect(()=>{if(mode)store(key,{mode,scenario,history:history.slice(-30)});},[mode,scenario,history,key]);
 useEffect(()=>{end.current?.scrollIntoView?.({block:'nearest',behavior:'auto'});},[history,sending]);
 useEffect(()=>{savePref({auto,gender,voiceURI:speechChoice,configured:pref().configured===true});},[auto,gender,speechChoice]);
 useEffect(()=>{if(!globalThis.speechSynthesis)return;const update=()=>setVoices(speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)));update();speechSynthesis.addEventListener('voiceschanged',update);return()=>speechSynthesis.removeEventListener('voiceschanged',update);},[]);
 useEffect(()=>{if(capture!=='listening'&&capture!=='recording')return;const t=setInterval(()=>setCaptureSecs(n=>n+1),1000);return()=>clearInterval(t);},[capture]);
 function stopPlay(){playToken.current++;stopAudio();setPlaying(-1);}
 function choose(next,nextScenario='open'){if(sending||capture)return;stopPlay();setMode(next);setScenario(nextScenario);setChooser(false);setRecapOpen(false);setText('');setErr('');setHistory([message('assistant',opening(next,lesson,day,nextScenario))]);}
 function clearChat(){if(sending||capture)return;stopPlay();promptCtl.current?.abort();try{sessionStorage.removeItem(key);}catch{}setMode('');setScenario('open');setHistory([]);setText('');setErr('');setChooser(true);setRecapOpen(false);}
 async function prepare(){
  if(setupLock.current||sending||capture)return;
  setupLock.current=true;
  const id=++loadRef.current,ctl=new AbortController();setupCtl.current=ctl;setSetup('loading');setPct(0);setErr('');
  try{await enableConversation(n=>{if(alive.current&&id===loadRef.current)setPct(n>=0?Math.max(0,Math.min(100,n)):null);},ctl.signal);if(alive.current&&id===loadRef.current&&engineReady()){setSetup('ready');setPct(100);savePref({configured:true});}}
  catch(error){if(alive.current&&id===loadRef.current){setSetup('guided');setPct(null);setErr(error?.name==='AbortError'?'AI প্রস্তুতি বাতিল হয়েছে। চাইলে আবার চালু করতে পারেন।':'AI মডেল ডাউনলোড বা প্রস্তুত করা যায়নি। ইন্টারনেট, ফাঁকা স্টোরেজ ও ব্রাউজার পরীক্ষা করে আবার চেষ্টা করুন।');}}
  finally{setupLock.current=false;}
 }
 function cancelSetup(){++loadRef.current;setupCtl.current?.abort();setupLock.current=false;setSetup('guided');setPct(null);}
 async function prepareNatural(){
  if(voiceSetup||sending||capture)return;const id=++voiceToken.current;setVoiceSetup(true);setErr('');
  let timer;try{await Promise.race([enableVoice(()=>{}),new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('timeout')),90000))]);if(alive.current&&id===voiceToken.current)setNatural(true);}
  catch{if(alive.current&&id===voiceToken.current)setErr('নতুন কণ্ঠ প্রস্তুত হয়নি। বর্তমান কণ্ঠ ব্যবহার করতে পারবেন।');}
  finally{clearTimeout(timer);if(alive.current&&id===voiceToken.current)setVoiceSetup(false);}
 }
 function cancelNatural(){voiceToken.current++;setVoiceSetup(false);}
 async function play(value,index){
  if(capture||!value)return;if(playing===index){stopPlay();return;}
  stopPlay();const token=++playToken.current;setPlaying(index);
  const ok=()=>alive.current&&token===playToken.current;
  const done=()=>{if(ok())setPlaying(-1);};
  const oldFallback=()=>{if(ok())speak(value,done,()=>{done();if(ok())setErr('কণ্ঠ শোনা যাচ্ছে না। আবার চেষ্টা করুন।');},.9);};
  const browser=()=>{
   if(!ok())return;
   if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){oldFallback();return;}
   try{
    const utter=new SpeechSynthesisUtterance(value);utter.lang='en-US';utter.rate=.9;
    const v=voices.find(v=>v.voiceURI===speechChoice)||voices.find(v=>/en-US/i.test(v.lang)&&v.localService)||voices.find(v=>/en-US/i.test(v.lang));if(v)utter.voice=v;
    let release,timer;const cleanup=()=>{clearTimeout(timer);utter.onend=utter.onerror=null;release?.();};
    release=startAudio(()=>{cleanup();speechSynthesis.cancel();done();});utter.onend=()=>{cleanup();done();};utter.onerror=()=>{cleanup();oldFallback();};
    timer=setTimeout(()=>{cleanup();speechSynthesis.cancel();done();},60000);speechSynthesis.speak(utter);
   }catch{oldFallback();}
  };
  if(!natural)return browser();
  let timer;try{
   const blob=await Promise.race([naturalClip(value,gender),new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('voice timeout')),4000))]);
   if(!ok())return;const url=URL.createObjectURL(blob),a=new Audio(url);let release;
   const cleanup=()=>{a.onended=a.onerror=null;a.pause();URL.revokeObjectURL(url);release?.();};
   release=startAudio(()=>{cleanup();done();});a.onended=()=>{cleanup();done();};a.onerror=()=>{cleanup();browser();};await a.play().catch(()=>{cleanup();browser();});
  }catch{browser();}finally{clearTimeout(timer);}
 }
 async function send(e,overrideText){
  e?.preventDefault?.();const own=String(overrideText??text).trim();
  if(!own||own.length>1500||!mode||!data||loading||(capture&&overrideText==null)||sendLock.current)return;
  if(!engineReady()){setSetup('guided');setErr('AI এখনো প্রস্তুত নয়। আগে “LexSword AI চালু করুন” চাপুন; প্রস্তুত হলে মেসেজ পাঠাতে পারবেন।');return;}
  sendLock.current=true;setSending(true);setErr('');stopPlay();
  const prev=history;const user=message('user',own);setHistory([...prev,user]);setText('');
  const ctl=new AbortController();promptCtl.current=ctl;
  try{
   // Generate the actual AI response first. Only then record this turn against the mandatory lesson gate.
   if(!alive.current)return;
   const result=await converse({mode,history:prev,reply:own,day,lesson,patterns:practicePatterns(day).map(p=>p.displayPattern||p.pattern||p.formula).filter(Boolean),scenario,signal:ctl.signal});
   if(!alive.current||ctl.signal.aborted)return;
   if(!result){
    setErr('AI উত্তর তৈরি করতে পারেনি। আপনার বার্তাটি ইনপুটে রাখা হয়েছে—আবার চেষ্টা করুন বা AI প্রস্তুত করুন।');
    setHistory(prev);setText(own);setSetup(engineReady()?'ready':'guided');return;
   }
   let state=data;
   if(!state.ready){state=await rpc('chat',{reply:own});if(!state){if(alive.current){setHistory(prev);setText(own);}return;}}
   if(!alive.current)return;
   const reply=result;
   const issues=inspectGrammar(own).slice(0,3).map(x=>({original:x.original,replacement:x.replacement,message:x.message}));
   const item=message('assistant',reply.answer,{correction:reply.correction,tip:reply.tip,issues,reason:state.reason||null});
   const updated=[...prev,user,item].slice(-30);setHistory(updated);
   status.current?.({day,ready:state.ready,done:state.position,total:3});
   if(auto)play(reply.answer,updated.length-1);
  }catch{if(alive.current){setErr('উত্তর প্রস্তুত হয়নি। আবার চেষ্টা করুন।');setText(own);setHistory(prev);}}
  finally{sendLock.current=false;if(alive.current)setSending(false);}
 }
 function stopMic(){captureJob.current?.finish?.();}
 function cancelMic(){micToken.current++;captureJob.current?.cancel?.();captureJob.current=null;setCapture('');setCaptureSecs(0);}
 async function microphone(){
  // One tap starts capture; the next tap is the ONLY normal way to stop it.
  if(capture==='recording'){stopMic();return;}
  if(capture||sending||chooser)return;
  await recordLocal();
 }
 async function recordLocal(){
  if(capture||sending)return;
  const token=++micToken.current;stopPlay();setCapture('requesting');setCaptureSecs(0);setErr('');
  let stream=null,rec=null,stopped=false;
  const active=()=>alive.current&&token===micToken.current;
  const releaseStream=()=>{try{stream?.getTracks().forEach(t=>t.stop());}catch{};stream=null;};
  try{
   if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)throw Error('Microphone recording is not supported in this browser');
   stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(!active()){releaseStream();return;}
   const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(x=>globalThis.MediaRecorder.isTypeSupported?.(x));
   rec=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
   const chunks=[];
   const cleanup=()=>{releaseStream();if(active()){captureJob.current=null;setCapture('');setCaptureSecs(0);}};
   const finish=()=>{
    if(stopped)return;
    stopped=true;
    try{if(rec&&rec.state!=='inactive')rec.stop();else cleanup();}
    catch{cleanup();if(active())setErr('রেকর্ডিং বন্ধ করা যায়নি। আবার চেষ্টা করুন।');}
   };
   const cancel=()=>{
    if(stopped)return;stopped=true;
    try{if(rec){rec.onstop=null;rec.onerror=null;if(rec.state!=='inactive')rec.stop();}}catch{}
    cleanup();
   };
   captureJob.current={finish,cancel};
   rec.ondataavailable=e=>{if(e.data&&e.data.size>0)chunks.push(e.data);};
   rec.onerror=()=>{if(!stopped){stopped=true;cleanup();if(active())setErr('রেকর্ডিংয়ে সমস্যা হয়েছে। মাইক্রোফোন অনুমতি পরীক্ষা করে আবার চেষ্টা করুন।');}};
   rec.onstop=async()=>{
    releaseStream();
    if(!active())return;
    const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});
    if(!blob.size){cleanup();if(active())setErr('কোনো অডিও পাওয়া যায়নি। মাইক্রোফোনের অনুমতি ও ইনপুট পরীক্ষা করুন।');return;}
    setCapture('transcribing');
    try{
     // Allow the first local model download to finish; recording itself has no auto-stop timer.
     const transcript=await whisperClip(blob,()=>{});
     if(!active())return;
     if(transcript&&transcript.trim().length>=2){
      const clean=transcript.trim();setText(clean);cleanup();
      setTimeout(()=>{if(alive.current&&token===micToken.current)send(null,clean);},0);
     }else{cleanup();if(active())setErr('কথা স্পষ্টভাবে শনাক্ত হয়নি। একটু কাছে থেকে আবার বলুন অথবা লিখে পাঠান।');}
    }catch{
     cleanup();if(active())setErr('কথা থেকে লেখা তৈরি হয়নি। আবার চেষ্টা করুন অথবা বার্তাটি লিখে পাঠান।');
    }
   };
   // No startAudio/cancel hook here: playback events must never cancel an active microphone recording.
   rec.start(500);
   setCapture('recording');setCaptureSecs(0);
  }catch(error){
   releaseStream();
   if(active()){
    setCapture('');setCaptureSecs(0);
    const denied=error?.name==='NotAllowedError'||error?.name==='PermissionDeniedError';
    setErr(denied?'মাইক্রোফোন ব্যবহারের অনুমতি বন্ধ আছে। ব্রাউজারের Address bar থেকে Microphone → Allow করুন।':'মাইক্রোফোন চালু হয়নি। HTTPS সংযোগ, ব্রাউজার অনুমতি এবং ডিভাইসের মাইক্রোফোন পরীক্ষা করুন।');
   }
  }
 }
 const userTurns=history.filter(m=>m.role==='user');
 const corrected=history.filter(m=>m.role==='assistant'&&(m.correction||m.issues?.length)).flatMap(m=>[...(m.correction?[m.correction]:[]),...(m.issues||[]).map(x=>x.original+' → '+x.replacement)]).slice(-8);
 const practicedWords=[...new Set(userTurns.flatMap(m=>words(m.text)).filter(w=>w.length>2))].slice(0,18);
 const recapScenario={story:'আজকের গল্প আলোচনা',retell:'গল্প নিজের ভাষায় বলা',daily:'দৈনন্দিন কথোপকথন',travel:'ভ্রমণ পরিস্থিতি',shopping:'কেনাকাটা',interview:'চাকরির ইন্টারভিউ',phone:'ফোনে কথা বলা',workplace:'কর্মক্ষেত্র',open:'মুক্ত কথোপকথন'}[scenario]||'কথোপকথন';
 const actualReady=engineReady();
 const disableInput=loading||!data||sending||!!capture||chooser||!actualReady;
 return <><button type="button" className="lxchat-launch" onClick={()=>setModalOpen(true)}><span className="lxchat-launch-icon"><Sparkles size={21}/></span><span><strong>LexSword AI</strong><small>আজকের পাঠ নিয়ে বা নিজের পছন্দের বিষয়ে কথা বলুন</small></span><ChevronRight size={20}/></button>{modalOpen&&createPortal(<div className="lxchat-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!sending&&!capture)setModalOpen(false);}}><div className="lxchat-modal" role="dialog" aria-modal="true" aria-label="LexSword AI Conversation"><div className="lxchat-modal-top"><span><Sparkles size={17}/> LexSword Conversation Studio</span><button type="button" onClick={()=>{if(capture)cancelMic();stopPlay();setModalOpen(false);}} aria-label="মূল লেসনে ফিরুন"><ArrowLeft size={17}/> লেসনে ফিরুন</button></div><section className="lxchat" aria-label="LexSword AI কথোপকথন">
  <header className="lxchat-head"><div className="lxchat-avatar" aria-hidden="true"><Sparkles size={24}/></div><div className="lxchat-identity"><h3>LexSword <span>AI</span></h3><p><i className={setup==='ready'?'is-ready':''}/>{actualReady?'কথোপকথনের জন্য প্রস্তুত':setup==='loading'?'মডেল ডাউনলোড ও প্রস্তুত হচ্ছে':setup==='guided'?'AI প্রস্তুত নয় · আবার চেষ্টা করুন':'AI চালু করা প্রয়োজন'}</p></div><button type="button" className="lxchat-icon" aria-label="কণ্ঠ ও সেটিংস" aria-expanded={settings} onClick={()=>setSettings(x=>!x)}><Settings size={19}/></button></header>
  <div className="lxchat-progress"><div><span>দিন {bn(day)} · {level.name}</span><strong>{ready?<><CheckCircle2 size={15}/> আজকের বাধ্যতামূলক চর্চা সম্পন্ন</>:'আপনার গতিতে কথা বলুন'}</strong></div></div>
  {settings&&<div className="lxchat-settings"><div className="lxchat-settings-row"><span>উত্তর স্বয়ংক্রিয়ভাবে শুনুন</span><button type="button" role="switch" aria-checked={auto} className={'lxchat-switch '+(auto?'on':'')} onClick={()=>setAuto(!auto)} aria-label="স্বয়ংক্রিয় কণ্ঠ"><i/></button></div>
   <label>কণ্ঠের ধরন<select value={gender} onChange={e=>setGender(e.target.value)}><option value="female">নারী কণ্ঠ</option><option value="male">পুরুষ কণ্ঠ</option></select></label>
   {!natural&&voices.length>0&&<label>বর্তমান ডিভাইসের কণ্ঠ<select value={speechChoice} onChange={e=>setSpeechChoice(e.target.value)}><option value="">স্বয়ংক্রিয় নির্বাচন</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label>}
   <div className="lxchat-settings-row"><span>স্বাভাবিক কণ্ঠ প্রস্তুত করুন <small>গতি ৯০%</small></span>{natural?<span className="lxchat-green">প্রস্তুত</span>:voiceSetup?<button type="button" onClick={cancelNatural}>অপেক্ষা বন্ধ</button>:<button type="button" onClick={prepareNatural}>চালু করুন</button>}</div>
   <button type="button" disabled={!!capture||sending} onClick={()=>play('Hello! I am LexSword, your English conversation partner.',-2)}><Volume2 size={16}/> কণ্ঠ শুনুন</button><small>নতুন কণ্ঠ প্রস্তুত না থাকলে ডিভাইসের নির্বাচিত কণ্ঠ শোনা যাবে।</small>
  </div>}
  {(!actualReady||setup==='loading')&&<div className="lxchat-setup">
    {setup==='loading'?<><div className="lxchat-setup-line"><span className="lxchat-spinner"/><div><strong>LexSword AI প্রস্তুত হচ্ছে</strong><p>{pct===null?'মডেল ডাউনলোড চলছে—প্রথমবার কয়েক মিনিট লাগতে পারে। পেজ খোলা রাখুন।':pct>=100?'মডেল লোড হয়েছে; AI পরীক্ষা করা হচ্ছে…':`মডেল ডাউনলোড/লোড হচ্ছে · ${bn(pct)}%`}</p></div></div><div className={'lxchat-load '+(pct===null?'indeterminate':'')}><i style={pct===null?{}:{width:pct+'%'}}/></div><button type="button" onClick={cancelSetup}>প্রস্তুতি বাতিল</button></>:<>
     <div className="lxchat-setup-line"><div className="lxchat-setup-icon"><Sparkles size={20}/></div><div><strong>{setup==='guided'?'LexSword AI এখনো প্রস্তুত নয়':'প্রথমবার AI প্রস্তুত করুন'}</strong><p>{setup==='guided'?'মডেল চালু হয়নি বা লোড সম্পূর্ণ হয়নি। নিচের বাটনে আবার চেষ্টা করুন।':'AI মডেল এই ডিভাইসে প্রথমবার ডাউনলোড ও প্রস্তুত হবে। Wi-Fi ব্যবহার করুন, পর্যাপ্ত ফাঁকা জায়গা রাখুন এবং প্রস্তুতি শেষ না হওয়া পর্যন্ত পেজ বন্ধ করবেন না।'}</p></div></div><div className="lxchat-setup-actions"><button type="button" className="lxchat-primary" onClick={prepare} disabled={sending||!!capture||setup==='loading'}>{setup==='guided'?'আবার AI প্রস্তুত করুন':'LexSword AI চালু করুন'}<ChevronRight size={16}/></button></div></>}
  </div>}
  {err&&<div className="lxchat-error" role="alert">{err}{!data&&<button type="button" disabled={loading} onClick={refresh}><RefreshCw size={15}/> আবার চেষ্টা</button>}{!actualReady&&setup!=='loading'&&<button type="button" onClick={prepare}><RefreshCw size={15}/> AI প্রস্তুত করুন</button>}</div>}
  {chooser?<div className="lxchat-welcome"><div className="lxchat-welcome-title"><span className="lxchat-eyebrow">LEX SWORD CONVERSATION</span><h4>আজ কী নিয়ে কথা বলবেন?</h4><p>একটি পরিস্থিতি বেছে নিন। LexSword আপনার স্তর অনুযায়ী কথোপকথন চালাবে।</p></div><div className="lxchat-choice-section"><strong><BookOpen size={17}/> আজকের পাঠ</strong><button type="button" className="lxchat-topic" onClick={()=>choose('lesson','story')}><span className="lxchat-topic-icon"><BookOpen size={22}/></span><span><strong>আজকের গল্প বা প্রবন্ধ</strong><small>{title} · আলোচনা ও মতামত</small></span><ChevronRight size={19}/></button><button type="button" className="lxchat-topic" onClick={()=>choose('lesson','retell')}><span className="lxchat-topic-icon"><MessageCircle size={22}/></span><span><strong>গল্প নিজের ভাষায় বলি</strong><small>Story retelling · ধাপে ধাপে সহায়তা</small></span><ChevronRight size={19}/></button></div><div className="lxchat-choice-section"><strong><Sparkles size={17}/> বাস্তব জীবনের পরিস্থিতি</strong><div className="lxchat-scenario-grid"><button type="button" onClick={()=>choose('free','daily')}>দৈনন্দিন জীবন</button><button type="button" onClick={()=>choose('free','travel')}>ভ্রমণ</button><button type="button" onClick={()=>choose('free','shopping')}>কেনাকাটা</button><button type="button" onClick={()=>choose('free','interview')}>চাকরির ইন্টারভিউ</button><button type="button" onClick={()=>choose('free','phone')}>ফোনে কথা</button><button type="button" onClick={()=>choose('free','workplace')}>কর্মক্ষেত্র</button><button type="button" onClick={()=>choose('free','open')}>অন্যান্য যেকোনো বিষয়</button></div></div></div>:<>
   <div className="lxchat-topicbar"><span>{mode==='lesson'?<BookOpen size={15}/>:<MessageCircle size={15}/>} {recapScenario}</span><div className="lxchat-topic-actions"><button type="button" disabled={sending||!!capture} onClick={()=>setRecapOpen(v=>!v)}>সেশন রিক্যাপ</button><button type="button" disabled={sending||!!capture} onClick={()=>setChooser(true)}>বিষয় বদলান <ChevronDown size={14}/></button><button type="button" className="lxchat-clear" disabled={sending||!!capture} onClick={clearChat}>চ্যাট ক্লিয়ার</button></div></div>
   {recapOpen&&<div className="lxchat-recap"><div className="lxchat-recap-head"><div><span className="lxchat-eyebrow">YOUR PRACTICE RECAP</span><h4>আজকের কথোপকথন</h4></div><button type="button" onClick={()=>setRecapOpen(false)} aria-label="রিক্যাপ বন্ধ করুন">×</button></div><div className="lxchat-recap-stats"><div><strong>{bn(userTurns.length)}</strong><small>আপনার পালা</small></div><div><strong>{bn(userTurns.reduce((n,m)=>n+words(m.text).length,0))}</strong><small>ব্যবহৃত শব্দ</small></div><div><strong>{bn(corrected.length)}</strong><small>সংশোধনের পরামর্শ</small></div></div>{practicedWords.length>0&&<div><b>আপনি যে শব্দগুলো ব্যবহার করেছেন</b><div className="lxchat-word-chips">{practicedWords.map(w=><span key={w}>{w}</span>)}</div></div>}{corrected.length>0&&<div className="lxchat-recap-corrections"><b>মনে রাখুন</b>{corrected.map((x,i)=><p key={i}>{x}</p>)}</div>}{!userTurns.length&&<p>কথোপকথন শুরু হলে এখানে আপনার অনুশীলনের সারাংশ দেখা যাবে।</p>}</div>}
   <div className="lxchat-feed" role="log" aria-live="polite" aria-label="কথোপকথন">
    {history.map((m,i)=><div key={i} className={'lxchat-msg '+(m.role==='user'?'user':'assistant')}>{m.role==='assistant'&&<span className="lxchat-mini-avatar"><Sparkles size={15}/></span>}<div className="lxchat-msg-content"><div className="lxchat-name">{m.role==='user'?'আপনি':'LexSword'}{m.guided&&<small>সহায়ক উত্তর</small>}</div><div lang="en" className="lxchat-bubble">{m.text}</div>{m.role==='assistant'&&<><button type="button" className="lxchat-listen" disabled={!!capture} onClick={()=>play(m.text,i)}>{playing===i?<VolumeX size={15}/>:<Volume2 size={15}/>} {playing===i?'থামান':'শুনুন'}</button>{(m.correction||m.tip||m.issues?.length>0)&&<details className="lxchat-coach"><summary><Sparkles size={14}/> ইংরেজি পরামর্শ <ChevronDown size={14}/></summary>{m.correction&&<p lang="en"><strong>Better phrasing</strong><br/>{m.correction}</p>}{m.tip&&<p lang="en">{m.tip}</p>}{m.issues?.map((x,j)=><p key={j}><s>{x.original}</s> → <b>{x.replacement}</b><br/><small>{x.message}</small></p>)}<small>পরামর্শটি আপনার অভিপ্রায়ের সঙ্গে মিলিয়ে নিন।</small></details>}{m.reason&&<small className="lxchat-hint">{m.reason==='short'?'আরও একটু বিস্তারিত ইংরেজিতে বলুন, তাহলে অগ্রগতি গণনা হবে।':'নতুন কিছু বললে অগ্রগতি গণনা হবে।'}</small>}</>}</div></div>)}
    {sending&&<div className="lxchat-msg assistant"><span className="lxchat-mini-avatar"><Sparkles size={15}/></span><div className="lxchat-typing" role="status"><i/><i/><i/><span>LexSword উত্তর দিচ্ছে</span></div></div>}<div ref={end}/>
   </div>
   <form className="lxchat-composer" onSubmit={send}>
    {capture&&<div className="lxchat-record"><span className={capture==='recording'||capture==='listening'?'rec-dot':'lxchat-spinner'}/>{capture==='transcribing'?'কথা লেখায় রূপান্তর হচ্ছে…':capture==='requesting'?'মাইক্রোফোন প্রস্তুত হচ্ছে…':'রেকর্ড হচ্ছে · '+bn(captureSecs)+' সেকেন্ড'}<button type="button" onClick={capture==='recording'?stopMic:cancelMic}>{capture==='recording'?'রেকর্ডিং বন্ধ করুন':'বাতিল'}</button></div>}
    <div className="lxchat-input-row"><button type="button" className={'lxchat-mic '+(capture?'active':'')} title="মাইক্রোফোন" aria-label={capture==='recording'?'রেকর্ডিং বন্ধ করুন':'কথা বলুন'} disabled={loading||!data||sending||capture==='requesting'||capture==='transcribing'} onClick={microphone}>{capture==='recording'?<Square size={19}/>:<Mic size={21}/>}</button><textarea ref={input} rows={2} aria-label="ইংরেজি বার্তা" lang="en" maxLength={1500} placeholder="Type or speak in English…" value={text} disabled={disableInput} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/><button type="submit" title="পাঠান" aria-label="পাঠান" className="lxchat-send" disabled={disableInput||!text.trim()}><Send size={20}/></button></div>
    <div className="lxchat-composer-note"><span>{setup!=='ready'?'বার্তা পাঠানোর আগে LexSword AI চালু করুন।':capture==='recording'?'কথা বলুন—শেষ হলে আবার মাইক্রোফোনে ট্যাপ করুন।':level.support>0?'মাইক্রোফোনে একবার ট্যাপ করে কথা বলুন, শেষ হলে আবার ট্যাপ করুন।':'Tap the microphone to speak; tap again when you finish.'}</span></div>
   </form>
  </>}
 </section></div></div>,document.body)}</>;
}
