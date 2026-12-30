import React,{useEffect,useRef,useState} from 'react';
import {BookOpen,MessageCircle,Mic,Square,Volume2,VolumeX,Send,CheckCircle2,ChevronDown,ChevronRight,Settings,RefreshCw,Headphones,Sparkles,ArrowLeft} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {vocabularyDay} from './contextVocabulary.js';
import {practicePatterns} from './patternPractice';
import {inspectGrammar} from './grammarEngine';
import {startAudio,stopAudio} from './audioSession';
import {levelFor,words,engineReady,enableConversation,opening,guidedReply,converse,voiceReady,enableVoice,naturalClip,whisperClip} from './localSpeakingAI';
import './aiSpeakingPartner.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const message=(role,text,extra={})=>({role,text,...extra});
const load=key=>{try{const x=JSON.parse(sessionStorage.getItem(key));return x&&['lesson','free'].includes(x.mode)&&Array.isArray(x.history)?{mode:x.mode,history:x.history.filter(m=>['assistant','user'].includes(m?.role)&&typeof m.text==='string').slice(-30)}:null;}catch{return null;}};
const store=(key,data)=>{try{sessionStorage.setItem(key,JSON.stringify(data));}catch{}};
const pref=()=>{try{return JSON.parse(localStorage.getItem('lexsword-chat-voice')||'{}');}catch{return {};}};
export default function AISpeakingPartner({day,uid,speak,onStatus}){
 const lesson=vocabularyDay(day),level=levelFor(day),key='lexsword-chat-v2:'+uid+':'+day;
 const [saved]=useState(()=>load(key)),[mode,setMode]=useState(saved?.mode||''),[history,setHistory]=useState(saved?.history||[]);
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[sending,setSending]=useState(false),[err,setErr]=useState('');
 const [text,setText]=useState(''),[setup,setSetup]=useState(engineReady()?'ready':'idle'),[pct,setPct]=useState(null),[voiceSetup,setVoiceSetup]=useState(false);
 const [settings,setSettings]=useState(false),[chooser,setChooser]=useState(!saved?.mode),[auto,setAuto]=useState(pref().auto!==false),[gender,setGender]=useState(pref().gender||'female'),[natural,setNatural]=useState(voiceReady());
 const [playing,setPlaying]=useState(-1),[capture,setCapture]=useState(''),[captureSecs,setCaptureSecs]=useState(0),[consent,setConsent]=useState(false),[speechChoice,setSpeechChoice]=useState(pref().voiceURI||''),[voices,setVoices]=useState([]);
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
 useEffect(()=>{alive.current=true;status.current?.({day,ready:false});refresh();return()=>{alive.current=false;loadRef.current++;voiceToken.current++;micToken.current++;setupCtl.current?.abort();promptCtl.current?.abort();playToken.current++;captureJob.current?.cancel?.();stopAudio();};},[day,uid]);
 useEffect(()=>{if(mode)store(key,{mode,history:history.slice(-30)});},[mode,history,key]);
 useEffect(()=>{end.current?.scrollIntoView?.({block:'nearest',behavior:'auto'});},[history,sending]);
 useEffect(()=>{try{localStorage.setItem('lexsword-chat-voice',JSON.stringify({auto,gender,voiceURI:speechChoice}));}catch{}},[auto,gender,speechChoice]);
 useEffect(()=>{if(!globalThis.speechSynthesis)return;const update=()=>setVoices(speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)));update();speechSynthesis.addEventListener('voiceschanged',update);return()=>speechSynthesis.removeEventListener('voiceschanged',update);},[]);
 useEffect(()=>{if(capture!=='listening'&&capture!=='recording')return;const t=setInterval(()=>setCaptureSecs(n=>n+1),1000);return()=>clearInterval(t);},[capture]);
 function stopPlay(){playToken.current++;stopAudio();setPlaying(-1);}
 function choose(next){if(sending||capture)return;stopPlay();setMode(next);setChooser(false);setText('');if(next!==mode||!history.length)setHistory([message('assistant',opening(next,lesson,day))]);}
 async function prepare(){
  if(setup==='loading'||sending||capture)return;
  const id=++loadRef.current,ctl=new AbortController();setupCtl.current=ctl;setSetup('loading');setPct(null);setErr('');
  try{await enableConversation(n=>{if(alive.current&&id===loadRef.current)setPct(n>0?Math.min(100,n):null);},ctl.signal);if(alive.current&&id===loadRef.current)setSetup('ready');}
  catch{if(alive.current&&id===loadRef.current)setSetup('guided');}
 }
 function cancelSetup(){++loadRef.current;setupCtl.current?.abort();setSetup('guided');setPct(null);}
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
   const blob=await Promise.race([naturalClip(value,gender),new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('voice timeout')),15000))]);
   if(!ok())return;const url=URL.createObjectURL(blob),a=new Audio(url);let release;
   const cleanup=()=>{a.onended=a.onerror=null;a.pause();URL.revokeObjectURL(url);release?.();};
   release=startAudio(()=>{cleanup();done();});a.onended=()=>{cleanup();done();};a.onerror=()=>{cleanup();browser();};await a.play().catch(()=>{cleanup();browser();});
  }catch{browser();}finally{clearTimeout(timer);}
 }
 async function send(e){
  e?.preventDefault?.();const own=text.trim();
  if(!own||own.length>1500||!mode||!data||loading||capture||sendLock.current)return;
  sendLock.current=true;setSending(true);setErr('');stopPlay();
  const prev=history;const user=message('user',own);setHistory([...prev,user]);setText('');
  const ctl=new AbortController();promptCtl.current=ctl;
  try{
   // Continue chat even after the mandatory three turns; do not overwrite completed progress.
   let state=data;
   if(!state.ready){state=await rpc('chat',{reply:own});if(!state){if(alive.current){setHistory(prev);setText(own);}return;}}
   if(!alive.current)return;
   const result=setup==='ready'&&engineReady()?await converse({mode,history:prev,reply:own,day,lesson,patterns:practicePatterns(day).map(p=>p.displayPattern||p.pattern||p.formula).filter(Boolean),signal:ctl.signal}):null;
   if(!alive.current||ctl.signal.aborted)return;
   const reply= result||guidedReply({mode,history:prev,reply:own,day});
   const issues=inspectGrammar(own).slice(0,3).map(x=>({original:x.original,replacement:x.replacement,message:x.message}));
   const item=message('assistant',reply.answer,{correction:reply.correction,tip:reply.tip,issues,guided:!result,reason:state.reason||null});
   const updated=[...prev,user,item].slice(-30);setHistory(updated);
   status.current?.({day,ready:state.ready,done:state.position,total:3});
   if(!result&&setup==='ready')setSetup('guided');
   if(auto)play(reply.answer,updated.length-1);
  }catch{if(alive.current){setErr('উত্তর প্রস্তুত হয়নি। আবার চেষ্টা করুন।');setText(own);setHistory(prev);}}
  finally{sendLock.current=false;if(alive.current)setSending(false);}
 }
 function stopMic(){captureJob.current?.finish?.();}
 function cancelMic(){micToken.current++;captureJob.current?.cancel?.();captureJob.current=null;setCapture('');}
 async function microphone(){
  if(capture){stopMic();return;}if(sending||chooser)return;
  const SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
  if(!SR){await recordLocal();return;}
  const token=++micToken.current;stopPlay();setErr('');setCapture('requesting');
  const r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=true;
  let local=false;
  try{if('processLocally' in r&&typeof SR.available==='function')local=await Promise.race([SR.available({langs:['en-US'],processLocally:true}),new Promise(resolve=>setTimeout(()=>resolve('unavailable'),3000))])==='available';}catch{}
  if(!alive.current||token!==micToken.current)return;
  if(!local&&consent!==true){setCapture('');setConsent('ask');return;}
  if(local)r.processLocally=true;
  const prefix=text.trim()?text.trim()+' ':'';
  let timer,release;
  const active=()=>alive.current&&token===micToken.current;
  const clear=()=>{clearTimeout(timer);release?.();if(active()){captureJob.current=null;setCapture('');}};
  const finish=()=>{try{r.stop();}catch{clear();}};
  const cancel=()=>{try{r.abort();}catch{}clear();};
  captureJob.current={finish,cancel};release=startAudio(cancel);
  r.onresult=e=>{let t='';for(let i=0;i<e.results.length;i++)t+=e.results[i][0].transcript+' ';if(active())setText((prefix+t).slice(0,1500));};
  r.onerror=()=>{if(active())setErr('কথা ধরা যায়নি। আবার বলুন, অথবা লিখুন।');clear();};r.onend=clear;
  try{r.start();setCapture('listening');setCaptureSecs(0);timer=setTimeout(finish,45000);}catch{clear();setErr('মাইক্রোফোন চালু হয়নি। আবার চেষ্টা করুন বা লিখুন।');}
 }
 async function recordLocal(){
  if(capture||sending)return;const token=++micToken.current;stopPlay();setCapture('requesting');setErr('');let stream,release,timer;
  const active=()=>alive.current&&token===micToken.current;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!active()){stream.getTracks().forEach(t=>t.stop());return;}
   const rec=new MediaRecorder(stream),chunks=[];let stopped=false;
   const finish=()=>{if(stopped)return;stopped=true;clearTimeout(timer);if(rec.state!=='inactive')rec.stop();stream.getTracks().forEach(t=>t.stop());release?.();};
   const cancel=()=>{finish();};captureJob.current={finish,cancel};release=startAudio(cancel);
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onstop=async()=>{finish();if(!active())return;setCapture('transcribing');let tmr;try{const transcript=await Promise.race([whisperClip(new Blob(chunks,{type:rec.mimeType}),()=>{}),new Promise((_,rej)=>tmr=setTimeout(()=>rej(Error('timeout')),90000))]);if(active()&&transcript)setText(((text?text+' ':'')+transcript).slice(0,1500));else if(active())setErr('কথা ধরা যায়নি। আবার বলুন।');}catch{if(active())setErr('কথা লেখায় রূপান্তর হয়নি। লিখেও চ্যাট চালাতে পারেন।');}finally{clearTimeout(tmr);if(active()){captureJob.current=null;setCapture('');}}};
   rec.start();setCapture('recording');setCaptureSecs(0);timer=setTimeout(finish,45000);
  }catch{stream?.getTracks().forEach(t=>t.stop());release?.();if(active()){setCapture('');setErr('মাইক্রোফোন চালু হয়নি। অনুমতি পরীক্ষা করুন অথবা লিখুন।');}}
 }
 const disableInput=loading||!data||sending||!!capture||chooser;
 return <section className="lxchat" aria-label="LexSword AI কথোপকথন">
  <header className="lxchat-head"><div className="lxchat-avatar" aria-hidden="true"><Sparkles size={24}/></div><div className="lxchat-identity"><h3>LexSword <span>AI</span></h3><p><i className={setup==='ready'?'is-ready':''}/>{setup==='ready'?'কথোপকথনের জন্য প্রস্তুত':setup==='loading'?'প্রস্তুত হচ্ছে':setup==='guided'?'সহায়ক চর্চা':'আপনার ইংরেজি সঙ্গী'}</p></div><button type="button" className="lxchat-icon" aria-label="কণ্ঠ ও সেটিংস" aria-expanded={settings} onClick={()=>setSettings(x=>!x)}><Settings size={19}/></button></header>
  <div className="lxchat-progress"><div><span>দিন {bn(day)} · {level.name}</span><strong>{ready?<><CheckCircle2 size={15}/> সম্পন্ন</>:bn(pos)+'/৩ উত্তর'}</strong></div><div className="lxchat-track" role="progressbar" aria-label="আজকের চর্চা" aria-valuemin={0} aria-valuemax={3} aria-valuenow={pos}><span style={{width:(pos/3*100)+'%'}}/></div></div>
  {settings&&<div className="lxchat-settings"><div className="lxchat-settings-row"><span>উত্তর স্বয়ংক্রিয়ভাবে শুনুন</span><button type="button" role="switch" aria-checked={auto} className={'lxchat-switch '+(auto?'on':'')} onClick={()=>setAuto(!auto)} aria-label="স্বয়ংক্রিয় কণ্ঠ"><i/></button></div>
   <label>কণ্ঠের ধরন<select value={gender} onChange={e=>setGender(e.target.value)}><option value="female">নারী কণ্ঠ</option><option value="male">পুরুষ কণ্ঠ</option></select></label>
   {!natural&&voices.length>0&&<label>বর্তমান ডিভাইসের কণ্ঠ<select value={speechChoice} onChange={e=>setSpeechChoice(e.target.value)}><option value="">স্বয়ংক্রিয় নির্বাচন</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label>}
   <div className="lxchat-settings-row"><span>স্বাভাবিক কণ্ঠ প্রস্তুত করুন <small>গতি ৯০%</small></span>{natural?<span className="lxchat-green">প্রস্তুত</span>:voiceSetup?<button type="button" onClick={cancelNatural}>অপেক্ষা বন্ধ</button>:<button type="button" onClick={prepareNatural}>চালু করুন</button>}</div>
   <button type="button" disabled={!!capture||sending} onClick={()=>play('Hello! I am LexSword, your English conversation partner.',-2)}><Volume2 size={16}/> কণ্ঠ শুনুন</button><small>নতুন কণ্ঠ প্রস্তুত না থাকলে ডিভাইসের নির্বাচিত কণ্ঠ শোনা যাবে।</small><button type="button" disabled={!!capture||sending||chooser} onClick={recordLocal}><Mic size={16}/> ডিভাইসে রেকর্ড করে লিখুন</button>
  </div>}
  {setup!=='ready'&&<div className="lxchat-setup">
    {setup==='loading'?<><div className="lxchat-setup-line"><span className="lxchat-spinner"/><div><strong>LexSword প্রস্তুত হচ্ছে</strong><p>{pct===null?'প্রথমবার কিছুটা সময় লাগতে পারে।':pct>=100?'শেষ ধাপ প্রস্তুত হচ্ছে…':'প্রস্তুতি '+bn(pct)+'%'}</p></div></div><div className={'lxchat-load '+(pct===null?'indeterminate':'')}><i style={pct===null?{}:{width:pct+'%'}}/></div><button type="button" onClick={cancelSetup}>এখন সহায়ক চর্চায় শুরু করুন</button></>:<>
     <div className="lxchat-setup-line"><div className="lxchat-setup-icon"><Sparkles size={20}/></div><div><strong>{setup==='guided'?'সহায়ক চর্চা চালু আছে':'প্রথমবারের প্রস্তুতি'}</strong><p>{setup==='guided'?'স্বাভাবিক AI কথোপকথন এখন প্রস্তুত নয়। ব্রাউজার হালনাগাদ করে আবার চেষ্টা করুন। এর মধ্যেও চর্চা চলবে।':'স্বাভাবিক কথোপকথনের জন্য একবার প্রস্তুত করুন। প্রথমবার ইন্টারনেট চালু রাখুন ও কিছুটা সময় দিন।'}</p></div></div><div className="lxchat-setup-actions"><button type="button" className="lxchat-primary" onClick={prepare} disabled={sending||!!capture}>{setup==='guided'?'আবার চেষ্টা':'LexSword চালু করুন'}<ChevronRight size={16}/></button>{setup==='idle'&&<button type="button" onClick={()=>setSetup('guided')}>সহায়ক চর্চা</button>}</div></>}
  </div>}
  {err&&<div className="lxchat-error" role="alert">{err}{!data&&<button type="button" disabled={loading} onClick={refresh}><RefreshCw size={15}/> আবার চেষ্টা</button>}</div>}
  {chooser?<div className="lxchat-welcome"><h4>আজ কী নিয়ে কথা বলবেন?</h4><p>একটি বিষয় বেছে নিন। ইংরেজিতে কথা শুরু করুন।</p><button type="button" className="lxchat-topic" onClick={()=>choose('lesson')}><span className="lxchat-topic-icon"><BookOpen size={22}/></span><span><strong>আজকের গল্প বা প্রবন্ধ</strong><small>{title}</small></span><ChevronRight size={19}/></button><button type="button" className="lxchat-topic" onClick={()=>choose('free')}><span className="lxchat-topic-icon alt"><MessageCircle size={22}/></span><span><strong>নিজের পছন্দের বিষয়</strong><small>দৈনন্দিন জীবন, আগ্রহ বা যেকোনো প্রশ্ন</small></span><ChevronRight size={19}/></button></div>:<>
   <div className="lxchat-topicbar"><span>{mode==='lesson'?<BookOpen size={15}/>:<MessageCircle size={15}/>} {mode==='lesson'?'আজকের পাঠ':'নিজের পছন্দের বিষয়'}</span><button type="button" disabled={sending||!!capture} onClick={()=>setChooser(true)}>বিষয় বদলান <ChevronDown size={14}/></button></div>
   <div className="lxchat-feed" role="log" aria-live="polite" aria-label="কথোপকথন">
    {history.map((m,i)=><div key={i} className={'lxchat-msg '+(m.role==='user'?'user':'assistant')}>{m.role==='assistant'&&<span className="lxchat-mini-avatar"><Sparkles size={15}/></span>}<div className="lxchat-msg-content"><div className="lxchat-name">{m.role==='user'?'আপনি':'LexSword'}{m.guided&&<small>সহায়ক উত্তর</small>}</div><div lang="en" className="lxchat-bubble">{m.text}</div>{m.role==='assistant'&&<><button type="button" className="lxchat-listen" disabled={!!capture} onClick={()=>play(m.text,i)}>{playing===i?<VolumeX size={15}/>:<Volume2 size={15}/>} {playing===i?'থামান':'শুনুন'}</button>{(m.correction||m.tip||m.issues?.length>0)&&<details className="lxchat-coach"><summary><Sparkles size={14}/> ইংরেজি পরামর্শ <ChevronDown size={14}/></summary>{m.correction&&<p lang="en"><strong>Better phrasing</strong><br/>{m.correction}</p>}{m.tip&&<p lang="en">{m.tip}</p>}{m.issues?.map((x,j)=><p key={j}><s>{x.original}</s> → <b>{x.replacement}</b><br/><small>{x.message}</small></p>)}<small>পরামর্শটি আপনার অভিপ্রায়ের সঙ্গে মিলিয়ে নিন।</small></details>}{m.reason&&<small className="lxchat-hint">{m.reason==='short'?'আরও একটু বিস্তারিত ইংরেজিতে বলুন, তাহলে অগ্রগতি গণনা হবে।':'নতুন কিছু বললে অগ্রগতি গণনা হবে।'}</small>}</>}</div></div>)}
    {sending&&<div className="lxchat-msg assistant"><span className="lxchat-mini-avatar"><Sparkles size={15}/></span><div className="lxchat-typing" role="status"><i/><i/><i/><span>LexSword উত্তর দিচ্ছে</span></div></div>}<div ref={end}/>
   </div>
   {ready&&<div className="lxchat-complete"><CheckCircle2 size={20}/><div><strong>আজকের কথোপকথন সম্পন্ন</strong><small>ইচ্ছা হলে কথা চালিয়ে যান। দিনের পরবর্তী কাজ করতে পারবেন।</small></div></div>}
   {consent==='ask'&&<div className="lxchat-consent"><p>কথা লেখায় রূপান্তরের জন্য ব্রাউজারের স্বীকৃতি সেবায় কণ্ঠ পাঠানো হতে পারে। সম্মতি দিয়ে ব্যবহার করুন অথবা ডিভাইসে রেকর্ড করুন।</p><div><button type="button" onClick={()=>{setConsent(true);}}>সম্মতি দিন</button><button type="button" onClick={()=>{setConsent(false);recordLocal();}}>ডিভাইসে রেকর্ড</button><button type="button" onClick={()=>setConsent(false)}>বাতিল</button></div><small>সম্মতি দিলে আবার মাইক্রোফোন চাপুন।</small></div>}
   <form className="lxchat-composer" onSubmit={send}>
    {capture&&<div className="lxchat-record"><span className={capture==='recording'||capture==='listening'?'rec-dot':'lxchat-spinner'}/>{capture==='transcribing'?'কথা লেখায় রূপান্তর হচ্ছে…':capture==='requesting'?'মাইক্রোফোন প্রস্তুত হচ্ছে…':'শুনছি · '+bn(captureSecs)+' সেকেন্ড'}<button type="button" onClick={capture==='listening'||capture==='recording'?stopMic:cancelMic}>{capture==='listening'||capture==='recording'?'শেষ করুন':'বাতিল'}</button></div>}
    <div className="lxchat-input-row"><button type="button" className={'lxchat-mic '+(capture?'active':'')} title="মাইক্রোফোন" aria-label={capture?'মাইক্রোফোন বন্ধ করুন':'কথা বলুন'} disabled={loading||!data||sending||capture==='requesting'||capture==='transcribing'} onClick={microphone}>{capture?<Square size={19}/>:<Mic size={21}/>}</button><textarea ref={input} rows={2} aria-label="ইংরেজি বার্তা" lang="en" maxLength={1500} placeholder="Type or speak in English…" value={text} disabled={disableInput} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/><button type="submit" title="পাঠান" aria-label="পাঠান" className="lxchat-send" disabled={disableInput||!text.trim()}><Send size={20}/></button></div>
    <div className="lxchat-composer-note"><span>{level.support>0?'সহজ ইংরেজিতে নিজের কথা বলুন।':'Speak naturally and keep the conversation going.'}</span>{!ready&&<span>প্রতি উত্তরে অন্তত {bn(level.words)} শব্দ</span>}</div>
   </form>
  </>}
 </section>;
}
