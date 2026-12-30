import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,MessageCircle,Mic,Square,Volume2,VolumeX,Send,CheckCircle2,ChevronDown,ChevronRight,Settings,RefreshCw,Sparkles,ArrowLeft,Trash2,Copy,ThumbsUp,ThumbsDown,Check,X,Plus,ArrowUp,ChevronLeft} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import {vocabularyDay} from './contextVocabulary.js';
import {inspectGrammar} from './grammarEngine';
import {startAudio,stopAudio} from './audioSession';
import {levelFor,words,engineReady,enableConversation,opening,converse,resetConversation,voiceReady,enableVoice,naturalClip,whisperClip} from './localSpeakingAI';
import {chatKey,localDate,loadChat,saveChat,cleanHistory} from './chatSession';
import './aiSpeakingPartner.css';

const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const message=(role,text,extra={})=>({role,text,...extra});
const pref=()=>{try{return JSON.parse(localStorage.getItem('lexsword-chat-voice')||'{}');}catch{return {};}};
const savePref=value=>{try{localStorage.setItem('lexsword-chat-voice',JSON.stringify({...pref(),...value}));}catch{}};
export default function AISpeakingPartner(props){
 const [date,setDate]=useState(localDate);
 useEffect(()=>{const sync=()=>setDate(localDate());const timer=setInterval(sync,15000);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);return()=>{clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync);};},[]);
 return <Conversation key={chatKey(props.uid,props.day,date)} {...props} date={date}/>;
}
function Conversation({day,uid,speak,onStatus,date}){
 const lesson=vocabularyDay(day),level=levelFor(day),key=chatKey(uid,day,date);
 const [saved]=useState(()=>loadChat(key)),[mode,setMode]=useState(saved?.mode||''),[scenario,setScenario]=useState(saved?.scenario||'open'),[history,setHistory]=useState(saved?.history||[]);
 const [data,setData]=useState(null),[loading,setLoading]=useState(true),[sending,setSending]=useState(false),[err,setErr]=useState('');
 const [modalOpen,setModalOpen]=useState(false),[recapOpen,setRecapOpen]=useState(false),[clearOpen,setClearOpen]=useState(false),[notice,setNotice]=useState(''),[progressErr,setProgressErr]=useState(false),[viewport,setViewport]=useState(null);
 const [text,setText]=useState(''),[setup,setSetup]=useState(engineReady()?'ready':'idle'),[pct,setPct]=useState(null),[voiceSetup,setVoiceSetup]=useState(false);
 const [phase,setPhase]=useState(null),[engineMode,setEngineMode]=useState(pref().engineMode||'auto'),[details,setDetails]=useState(''),[elapsed,setElapsed]=useState(0),[tokens,setTokens]=useState(0);
 const [settings,setSettings]=useState(false),[chooser,setChooser]=useState(!saved?.mode),[auto,setAuto]=useState(pref().auto!==false),[gender,setGender]=useState(pref().gender||'female'),[natural,setNatural]=useState(voiceReady());
 const [playing,setPlaying]=useState(-1),[capture,setCapture]=useState(''),[captureSecs,setCaptureSecs]=useState(0),[speechChoice,setSpeechChoice]=useState(pref().voiceURI||''),[voices,setVoices]=useState([]);
 const alive=useRef(false),latest=useRef(null),status=useRef(onStatus),rpcLock=useRef(false),sendLock=useRef(false),setupCtl=useRef(null),promptCtl=useRef(null),playToken=useRef(0),captureJob=useRef(null),end=useRef(null),loadRef=useRef(0),voiceToken=useRef(0),micToken=useRef(0),input=useRef(null);
 status.current=onStatus;
 const ready=!!data?.ready;
 const title=lesson?.articleTitle||'আজকের পাঠ';
 async function rpc(action='get',payload={}){
  if(rpcLock.current)return null;rpcLock.current=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const {data:s,error}=await supabase.rpc('lexspeak_ai_speaking_v1',{p_day:day,p_action:action,p_payload:action==='get'?{}:{position:latest.current?.position,...payload}}).abortSignal(controller.signal);
   if(error)throw error;
   if(!s||s.day!==day||!Number.isInteger(s.position)||s.position<0||s.position>3||s.ready!==(s.position===3))throw Error('Invalid progress');
   if(alive.current){latest.current=s;setData(s);setProgressErr(false);status.current?.({day,ready:s.ready,done:s.position,total:3});}return s;
  }catch{if(alive.current)setProgressErr(true);return null;}
  finally{clearTimeout(timer);rpcLock.current=false;}
 }
 async function refresh(){setLoading(true);await rpc();if(alive.current)setLoading(false);}
 useEffect(()=>{alive.current=true;status.current?.({day,ready:false});refresh();return()=>{alive.current=false;loadRef.current++;voiceToken.current++;micToken.current++;setupCtl.current?.abort();promptCtl.current?.abort();playToken.current++;captureJob.current?.cancel?.();stopAudio();};},[day,uid]);
 useEffect(()=>{
  if(!modalOpen)return;
  const old=document.body.style.overflow;document.body.style.overflow='hidden';
  const vv=window.visualViewport,resize=()=>setViewport(vv?{height:vv.height,top:vv.offsetTop}:null);
  resize();vv?.addEventListener('resize',resize);vv?.addEventListener('scroll',resize);
  return()=>{document.body.style.overflow=old;vv?.removeEventListener('resize',resize);vv?.removeEventListener('scroll',resize);};
 },[modalOpen]);
 useEffect(()=>{if(!modalOpen)return;const close=e=>{if(e.key==='Escape'){if(clearOpen)setClearOpen(false);else if(settings)setSettings(false);else if(recapOpen)setRecapOpen(false);else closeChat();}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[modalOpen,settings,recapOpen,clearOpen,capture,sending]);
 useEffect(()=>{saveChat(key,{mode,scenario,history});},[mode,scenario,history,key]);
 useEffect(()=>{if(modalOpen&&!chooser&&!settings&&!recapOpen)end.current?.scrollIntoView?.({block:'end',behavior:'auto'});},[history,sending,err,modalOpen,chooser,settings,recapOpen,viewport?.height]);
 useEffect(()=>{const el=input.current;if(!el)return;el.style.height='auto';el.style.height=Math.min(116,Math.max(44,el.scrollHeight))+'px';},[text,modalOpen,chooser,settings,recapOpen]);
 useEffect(()=>{if(!sending&&setup!=='loading'){setElapsed(0);return;}const start=Date.now();setElapsed(0);const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);return()=>clearInterval(timer);},[sending,setup]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),2200);return()=>clearTimeout(t);},[notice]);
 useEffect(()=>{savePref({auto,gender,voiceURI:speechChoice,configured:pref().configured===true});},[auto,gender,speechChoice]);
 useEffect(()=>{if(!globalThis.speechSynthesis)return;const update=()=>setVoices(speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)));update();speechSynthesis.addEventListener('voiceschanged',update);return()=>speechSynthesis.removeEventListener('voiceschanged',update);},[]);
 useEffect(()=>{if(capture!=='listening'&&capture!=='recording')return;const t=setInterval(()=>setCaptureSecs(n=>n+1),1000);return()=>clearInterval(t);},[capture]);
 function stopPlay(){playToken.current++;stopAudio();setPlaying(-1);}
 function choose(next,nextScenario='open'){
  if(sending||capture)return;stopPlay();setMode(next);setScenario(nextScenario);setChooser(false);setRecapOpen(false);setSettings(false);setErr('');setText('');
  setHistory([message('assistant',next==='lesson'?'Let’s discuss “'+title+'”. What would you like to know about today’s reading?':opening(next,lesson,day,nextScenario))]);
  if(!engineReady()&&setup!=='loading')prepare();
 }
 function openChat(){setModalOpen(true);if(engineReady())setSetup('ready');else if(pref().configured&&setup!=='loading')prepare();else if(!engineReady()&&setup==='ready')setSetup('idle');}
 function closeChat(){if(capture)cancelMic();if(setup==='loading')cancelSetup();if(sending)promptCtl.current?.abort();stopPlay();setModalOpen(false);}
 function clearChat(){if(sending||capture)return;stopPlay();setHistory([]);setText('');setMode('');setScenario('open');setChooser(true);setSettings(false);setRecapOpen(false);setClearOpen(false);setErr('');setNotice('');saveChat(key,null);}
 async function copyText(value){try{await navigator.clipboard.writeText(value);setNotice('কপি হয়েছে');}catch{setNotice('কপি করা যায়নি। লেখাটি নির্বাচন করে কপি করুন।');}}
 function rate(i,value){setHistory(old=>old.map((m,j)=>j===i?{...m,feedback:m.feedback===value?null:value}:m));}

 const backendLabel=kind=>({native:'ব্রাউজার AI',gpu:'গ্রাফিক্স AI',cpu:'হালকা ডিভাইস AI',lite:'অতি হালকা AI'}[kind]||'AI');
 function updatePhase(event){
  if(!alive.current)return;
  setPhase(event);setPct(Number.isFinite(event.pct)?Math.max(0,Math.min(100,event.pct)):null);
  if(event.error)setDetails(backendLabel(event.kind)+': '+event.error);
  if(event.stage==='ready'){setSetup('ready');setDetails('');}
  if(event.stage==='fallback'||event.stage==='loading'||event.stage==='testing')setSetup('loading');
 }
 async function prepare(options={}){
  if(setupCtl.current&&!setupCtl.current.signal.aborted||sending||capture)return;
  const id=++loadRef.current,ctl=new AbortController();setupCtl.current=ctl;setSetup('loading');setPct(null);setPhase(null);setErr('');setDetails('');
  try{
   await enableConversation(event=>{if(alive.current&&id===loadRef.current)updatePhase(event);},ctl.signal,{preference:options.preference||engineMode,fresh:options.fresh===true});
   if(alive.current&&id===loadRef.current){setSetup(engineReady()?'ready':'failed');if(engineReady())savePref({configured:true});}
  }catch(error){
   if(alive.current&&id===loadRef.current){
    setSetup('failed');setErr('AI পরীক্ষামূলক উত্তর দিতে পারেনি। আবার চেষ্টা করুন অথবা সেটিংস থেকে হালকা ডিভাইস AI বেছে নিন।');
    setDetails((error.failures||[]).map(x=>backendLabel(x.kind)+': '+x.error).join(' · ')||String(error.message||error).slice(0,240));
   }
  }finally{if(setupCtl.current===ctl)setupCtl.current=null;}
 }
 function cancelSetup(){++loadRef.current;setupCtl.current?.abort();setSetup(engineReady()?'ready':'idle');setPct(null);setPhase(null);}
 async function prepareNatural(){
  if(voiceSetup||sending||capture)return;const id=++voiceToken.current;setVoiceSetup(true);setErr('');
  let timer;try{await Promise.race([enableVoice(()=>{}),new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('timeout')),90000))]);if(alive.current&&id===voiceToken.current)setNatural(true);}
  catch{if(alive.current&&id===voiceToken.current)setErr('নতুন কণ্ঠ প্রস্তুত হয়নি। বর্তমান কণ্ঠ ব্যবহার করতে পারবেন।');}
  finally{clearTimeout(timer);if(alive.current&&id===voiceToken.current)setVoiceSetup(false);}
 }
 function cancelNatural(){voiceToken.current++;setVoiceSetup(false);}
 async function play(value,index,force=false){
  if(capture||!value)return;if(!force&&playing===index){stopPlay();return;}
  stopPlay();const token=++playToken.current;setPlaying(index);
  const ok=()=>alive.current&&token===playToken.current;
  const done=()=>{if(ok())setPlaying(-1);};
  const oldFallback=()=>{if(ok())speak(value,done,()=>{done();if(ok())setErr('কণ্ঠ শোনা যাচ্ছে না। আবার চেষ্টা করুন।');},.9);};
  const browser=()=>{
   if(!ok())return;
   if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){oldFallback();return;}
   try{
    const utter=new SpeechSynthesisUtterance(value);utter.lang='en-US';utter.rate=.9;
    const preferred=gender==='male'?/male|david|mark|daniel|guy|james|george|alex|aaron/i:/female|zira|aria|samantha|jenny|susan|karen|victoria/i;
    const v=voices.find(v=>v.voiceURI===speechChoice)||voices.find(v=>preferred.test(v.name)&&(gender!=='male'||!/female/i.test(v.name)))||voices.find(v=>/en-US/i.test(v.lang)&&v.localService)||voices.find(v=>/en-US/i.test(v.lang));if(v)utter.voice=v;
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
 async function send(e,overrideText,regenerate=false){
  e?.preventDefault?.();const own=String(overrideText??text).trim();
  if(!own||own.length>1500||!mode||(capture&&overrideText==null)||sendLock.current)return;
  if(!engineReady()){setText(own);setErr('বার্তা পাঠাতে আগে AI চালু করুন।');if(setup!=='loading')prepare();return;}
  sendLock.current=true;setSending(true);setErr('');setDetails('');setTokens(0);setPhase({stage:'generating'});stopPlay();
  const original=cleanHistory(history),prev=regenerate?original.slice(0,-2):original,user=message('user',own);
  if(!regenerate){setHistory([...prev,user]);setText('');}
  const ctl=new AbortController();promptCtl.current=ctl;let completed=false;
  try{
   const result=await converse({mode,history:prev,reply:own,day,lesson,scenario,signal:ctl.signal,preference:engineMode,onProgress:event=>{if(alive.current&&!ctl.signal.aborted){updatePhase(event);if(event.stage==='generating')setTokens(0);}},onToken:()=>{if(alive.current&&!ctl.signal.aborted)setTokens(t=>t+1);}});
   if(!alive.current||ctl.signal.aborted)return;
   if(!result)throw Error('No response');
   const issues=result.outside?[]:inspectGrammar(own).slice(0,3).map(x=>({original:x.original,replacement:x.replacement,message:x.message}));
   const item=message('assistant',result.answer,{correction:result.correction,tip:result.tip,issues,outside:result.outside});
   const updated=[...prev,user,item].slice(-40);completed=true;setHistory(updated);
   if(auto)play(result.answer,updated.length-1,true).catch(()=>{});
   // An unavailable progress RPC must not hide a successful AI response.
   // Never award progress for retries/regenerations or an out-of-scope answer.
   if(!regenerate&&!result.outside){
    let state=latest.current;
    if(!state&&!rpcLock.current)state=await rpc();
    if(state&&!state.ready&&!ctl.signal.aborted){
     const saved=await rpc('chat',{reply:own});
     if(saved&&alive.current&&saved.reason)setHistory(old=>old.map((m,i)=>i===updated.length-1&&m===item?{...m,reason:saved.reason}:m));
    }
   }
  }catch(error){
   if(alive.current&&!ctl.signal.aborted){setErr('AI উত্তর দিতে পারেনি। আপনার বার্তা ইনপুটে আছে। আবার চেষ্টা করুন বা AI পুনরায় প্রস্তুত করুন।');setDetails((error.failures||[]).map(x=>backendLabel(x.kind)+': '+x.error).join(' · ')||String(error.message||error).slice(0,240));setSetup(engineReady()?'ready':'failed');}
  }finally{
   if(alive.current&&promptCtl.current===ctl){
    // Roll back the optimistic bubble after cancellation/error; keep only completed turns.
    setHistory(old=>old.at(-1)===user?original:old);
    if(!regenerate&&!completed)setText(old=>old||own);
    setSending(false);setSetup(engineReady()?'ready':ctl.signal.aborted?'idle':'failed');setPhase(null);
   }
   sendLock.current=false;
  }
 }
 function regenerateLast(){const last=history.at(-2);if(last?.role==='user'&&history.at(-1)?.role==='assistant')send(null,last.text,true);}
 function stopMic(){captureJob.current?.finish?.();}
 function cancelMic(){micToken.current++;captureJob.current?.cancel?.();captureJob.current=null;setCapture('');setCaptureSecs(0);}
 async function microphone(){
  // One tap starts capture; the next tap is the ONLY normal way to stop it.
  if(capture==='recording'){stopMic();return;}
  if(capture||sending||chooser||setup==='loading')return;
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
     let timeout;const transcript=await Promise.race([whisperClip(blob,()=>{}),new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('transcription timeout')),120000))]).finally(()=>clearTimeout(timeout));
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
 const readyLabel=setup==='ready'?'উত্তর দিতে প্রস্তুত':setup==='loading'?'প্রস্তুত হচ্ছে…':setup==='failed'?'পুনরায় চালু করুন':'AI চালু করুন';
 const busy=sending||!!capture;
 const topic=mode==='lesson'?(scenario==='retell'?'গল্প নিজের ভাষায় বলা':'আজকের প্রবন্ধ'):'অন্যান্য বিষয়';
 const suggestions=mode==='lesson'?['Can you explain the main idea?','What happened in the reading?','Help me practise the vocabulary.']:['Hello! How are you?','Could you tell me your name?','Let’s practise real-life English.'];
 return <><button type="button" className="lxchat-launch" onClick={openChat}><span className="lxchat-launch-icon"><Sparkles size={22}/></span><span><strong>LexSword AI</strong><small>আজকের প্রবন্ধ অথবা অন্যান্য বিষয়ে কথা বলুন</small></span><ChevronRight size={20}/></button>
 {modalOpen&&createPortal(<div className="lxchat-modal-backdrop" style={viewport?{'--lx-height':viewport.height+'px','--lx-top':viewport.top+'px'}:{}} onMouseDown={e=>{if(e.target===e.currentTarget)closeChat();}}>
 <section className="lxchat-modal lxchat" role="dialog" aria-modal="true" aria-label="LexSword AI">
  <header className="lxchat-head">
   <button className="lxchat-icon lxchat-back" type="button" aria-label="লেসনে ফিরুন" onClick={closeChat}><ArrowLeft size={22}/></button>
   <div className="lxchat-avatar"><Sparkles size={23}/></div>
   <div className="lxchat-identity"><h3>LexSword <span>AI</span></h3><p><i className={setup==='ready'?'is-ready':''}/>{readyLabel} · দিন {bn(day)}</p></div>
   <button type="button" className="lxchat-icon" aria-label="চ্যাট ক্লিয়ার করুন" title="চ্যাট ক্লিয়ার করুন" disabled={busy} onClick={()=>setClearOpen(true)}><Trash2 size={20}/></button>
   <button type="button" className="lxchat-icon" aria-label="সেটিংস" title="সেটিংস" aria-expanded={settings} onClick={()=>{setSettings(v=>!v);setRecapOpen(false);}}><Settings size={21}/></button>
  </header>
  <div className="lxchat-context">
   <button type="button" className="lxchat-context-topic" disabled={busy} onClick={()=>{setChooser(v=>mode?!v:true);setSettings(false);setRecapOpen(false);}}>{mode==='lesson'?<BookOpen size={17}/>:<MessageCircle size={17}/>}<span>{mode?topic:'বিষয় নির্বাচন করুন'}</span><ChevronDown size={15}/></button>
   {ready?<span className="lxchat-done"><CheckCircle2 size={15}/> চর্চা সম্পন্ন</span>:<span className="lxchat-level">{level.name}</span>}
   {setup!=='ready'&&setup!=='loading'&&<button type="button" className="lxchat-enable" disabled={busy} onClick={prepare}>{setup==='failed'?'আবার চেষ্টা':'চালু করুন'}</button>}
   {setup==='loading'&&<button type="button" className="lxchat-enable" onClick={sending?()=>promptCtl.current?.abort():cancelSetup}><X size={15}/> বাতিল</button>}
  </div>
  {setup==='loading'&&<div className="lxchat-loading" role="status"><span className="lxchat-spinner"/><span>{backendLabel(phase?.kind)} · {phase?.stage==='testing'?'পরীক্ষামূলক উত্তর তৈরি হচ্ছে':phase?.stage==='fallback'?'বিকল্প AI চেষ্টা হচ্ছে':pct==null?'মডেল প্রস্তুত হচ্ছে':bn(pct)+'% ফাইল প্রস্তুতি'} · {bn(elapsed)} সেকেন্ড</span><div className={'lxchat-load '+(pct==null?'indeterminate':'')}><i style={pct==null?{}:{width:pct+'%'}}/></div></div>}
  <main className="lxchat-feed" aria-label="কথোপকথন" role="log" aria-live="polite">
   {progressErr&&<div className="lxchat-error" role="alert">চর্চার অগ্রগতি সিঙ্ক হয়নি। <button type="button" disabled={loading} onClick={refresh}>আবার সিঙ্ক</button></div>}
   {settings?<div className="lxchat-sheet">
    <div className="lxchat-sheet-heading"><h4>সেটিংস</h4><button className="lxchat-icon" type="button" onClick={()=>setSettings(false)} aria-label="সেটিংস বন্ধ"><X size={20}/></button></div>
    <div className="lxchat-settings-row"><span>উত্তর স্বয়ংক্রিয়ভাবে শুনুন</span><button type="button" role="switch" aria-checked={auto} className={'lxchat-switch '+(auto?'on':'')} onClick={()=>setAuto(!auto)} aria-label="স্বয়ংক্রিয় কণ্ঠ"><i/></button></div>
    <label>কণ্ঠের ধরন<select value={gender} onChange={e=>setGender(e.target.value)}><option value="female">নারী কণ্ঠ</option><option value="male">পুরুষ কণ্ঠ</option></select></label>
    {!natural&&voices.length>0&&<label>ডিভাইসের কণ্ঠ<select value={speechChoice} onChange={e=>setSpeechChoice(e.target.value)}><option value="">স্বয়ংক্রিয়</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label>}
    <div className="lxchat-settings-row"><span>স্বাভাবিক কণ্ঠ · ৯০% গতি</span>{natural?<span className="lxchat-done">প্রস্তুত</span>:voiceSetup?<button type="button" onClick={cancelNatural}>বাতিল</button>:<button type="button" onClick={prepareNatural}>চালু করুন</button>}</div>
    <button type="button" onClick={()=>play('Hello! I am LexSword, your English conversation partner.',-2)} disabled={busy}><Volume2 size={18}/> কণ্ঠ শুনুন</button>
    <label>AI ইঞ্জিন<select value={engineMode} disabled={busy||setup==='loading'} onChange={e=>{const value=e.target.value;setEngineMode(value);savePref({engineMode:value});resetConversation();setSetup('idle');setErr('');setDetails('');}}><option value="auto">স্বয়ংক্রিয় (প্রস্তাবিত)</option><option value="cpu">হালকা ডিভাইস AI (CPU)</option><option value="lite">কম RAM-এর জন্য অতি হালকা AI</option></select></label>
    <button type="button" disabled={busy||setup==='loading'} onClick={()=>prepare({fresh:true})}><RefreshCw size={18}/> AI পুনরায় প্রস্তুত ও পরীক্ষা করুন</button>
    <p className="lxchat-setup-note">প্রথমবার মডেল ডাউনলোডে সময় ও ডেটা লাগতে পারে। পরীক্ষামূলক উত্তর সফল হলে প্রস্তুত দেখাবে।</p>
    {details&&<details open className="lxchat-diagnostic"><summary>সমস্যার বিস্তারিত</summary><p>{details}</p></details>}
    <button type="button" disabled={busy} onClick={()=>{setRecapOpen(true);setSettings(false);}}><BookOpen size={18}/> আজকের চর্চার সারাংশ</button>
   </div>:recapOpen?<div className="lxchat-sheet">
    <div className="lxchat-sheet-heading"><h4>আজকের চর্চা</h4><button type="button" className="lxchat-icon" onClick={()=>setRecapOpen(false)} aria-label="সারাংশ বন্ধ"><X size={19}/></button></div>
    <div className="lxchat-stats"><div><strong>{bn(userTurns.length)}</strong><small>আপনার পালা</small></div><div><strong>{bn(userTurns.reduce((n,m)=>n+words(m.text).length,0))}</strong><small>শব্দ</small></div><div><strong>{bn(corrected.length)}</strong><small>পরামর্শ</small></div></div>
    {corrected.map((c,i)=><p key={i}>{c}</p>)}{!corrected.length&&<p>কথোপকথন করলে পরামর্শ এখানে দেখা যাবে।</p>}
   </div>:chooser?<div className="lxchat-welcome">
    <div className="lxchat-welcome-mark"><Sparkles size={30}/></div><h4>আজ কী নিয়ে কথা বলবেন?</h4><p>ইংরেজিতে বলুন অথবা লিখুন। আপনার স্তর অনুযায়ী উত্তর পাবেন।</p>
    <button type="button" className="lxchat-topic" onClick={()=>choose('lesson','story')}><span className="lxchat-topic-icon"><BookOpen size={24}/></span><span><strong>আজকের প্রবন্ধ</strong><small>{title} · শুধু এই পাঠ নিয়ে আলোচনা</small></span><ChevronRight size={19}/></button>
    <button type="button" className="lxchat-topic" onClick={()=>choose('free','open')}><span className="lxchat-topic-icon lxchat-topic-free"><MessageCircle size={24}/></span><span><strong>অন্যান্য বিষয়</strong><small>মুক্ত কথোপকথন · যেকোনো উপযুক্ত বিষয়</small></span><ChevronRight size={19}/></button>
    <div className="lxchat-scenario-grid">{[['retell','গল্প নিজের ভাষায় বলি'],['daily','দৈনন্দিন জীবন'],['travel','ভ্রমণ'],['shopping','কেনাকাটা'],['interview','ইন্টারভিউ'],['workplace','কর্মক্ষেত্র']].map(([s,label])=><button type="button" key={s} onClick={()=>choose(s==='retell'?'lesson':'free',s)}>{label}</button>)}</div>
    {mode&&<button type="button" onClick={()=>setChooser(false)}><ChevronLeft size={17}/> বর্তমান চ্যাটে ফিরুন</button>}
   </div>:<>
    <div className="lxchat-day-label">{mode==='lesson'?title:'মুক্ত কথোপকথন'} · দিন {bn(day)}</div>
    {history.map((m,i)=><div key={i} className={'lxchat-msg '+m.role}>
      {m.role==='assistant'&&<div className="lxchat-mini-avatar"><Sparkles size={17}/></div>}
      <div className="lxchat-msg-content">
       <div className="lxchat-bubble" lang="en">{m.text}</div>
       {m.role==='assistant'&&<><div className="lxchat-message-actions">
        <button type="button" disabled={!!capture} title="শুনুন" aria-label={playing===i?'থামান':'শুনুন'} onClick={()=>play(m.text,i)}>{playing===i?<VolumeX size={18}/>:<Volume2 size={18}/>}</button>
        <button type="button" title="কপি করুন" aria-label="কপি করুন" onClick={()=>copyText(m.text)}><Copy size={17}/></button>
        <button type="button" aria-label="ভালো উত্তর" aria-pressed={m.feedback==='up'} onClick={()=>rate(i,'up')}><ThumbsUp size={17}/></button>
        <button type="button" aria-label="উত্তর পছন্দ হয়নি" aria-pressed={m.feedback==='down'} onClick={()=>rate(i,'down')}><ThumbsDown size={17}/></button>
        {i===history.length-1&&i>0&&history[i-1].role==='user'&&<button type="button" disabled={busy||setup!=='ready'} title="আবার উত্তর তৈরি করুন" aria-label="আবার উত্তর তৈরি করুন" onClick={regenerateLast}><RefreshCw size={17}/></button>}
       </div>
       {(m.correction||m.tip||m.issues?.length>0)&&<details className="lxchat-coach"><summary><Sparkles size={14}/> ইংরেজি পরামর্শ <ChevronDown size={14}/></summary>{m.correction&&<p lang="en"><strong>Better phrasing</strong><br/>{m.correction}</p>}{m.tip&&<p lang="en">{m.tip}</p>}{m.issues?.map((x,j)=><p key={j}><s>{x.original}</s> → <b>{x.replacement}</b><br/><small>{x.message}</small></p>)}</details>}
       </>}
      </div></div>)}
    {history.length<=1&&<div className="lxchat-suggestions">{suggestions.map(q=><button type="button" key={q} disabled={busy} onClick={()=>{setText(q);input.current?.focus();}}>{q}<ArrowUp size={15}/></button>)}</div>}
    {sending&&<div className="lxchat-typing" role="status"><i/><i/><i/><span>{phase?.stage==='testing'?'বিকল্প AI পরীক্ষা হচ্ছে…':phase?.stage==='loading'||phase?.stage==='fallback'?'বিকল্প AI প্রস্তুত হচ্ছে…':tokens?'উত্তর তৈরি হচ্ছে…':'LexSword উত্তর ভাবছে…'} · {bn(elapsed)} সেকেন্ড</span></div>}
   </>}
   {err&&<div className="lxchat-error" role="alert"><span>{err}{details&&<details className="lxchat-diagnostic"><summary>সমস্যার বিস্তারিত</summary><p>{details}</p></details>}</span><button type="button" className="lxchat-icon" onClick={()=>setErr('')} aria-label="বার্তা বন্ধ করুন"><X size={16}/></button></div>}
   <div ref={end} className="lxchat-scroll-end"/>
  </main>
  {!chooser&&!settings&&!recapOpen&&<form className="lxchat-composer" onSubmit={send}>
   {capture&&<div className="lxchat-record" role="status"><span className={capture==='recording'?'rec-dot':'lxchat-spinner'}/><span>{capture==='transcribing'?'কথা লেখায় রূপান্তর হচ্ছে…':capture==='requesting'?'মাইক্রোফোন প্রস্তুত হচ্ছে…':'রেকর্ড হচ্ছে · '+bn(captureSecs)+' সেকেন্ড'}</span><button type="button" onClick={capture==='recording'?stopMic:cancelMic}>{capture==='recording'?'শেষ করুন':'বাতিল'}</button></div>}
   <div className="lxchat-input-row">
    <textarea ref={input} rows={1} aria-label="ইংরেজি বার্তা" lang="en" maxLength={1500} placeholder="Type a message…" value={text} disabled={busy} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send();}}}/>
    <button type="button" className={'lxchat-mic '+(capture==='recording'?'active':'')} title="মাইক্রোফোন" aria-label={capture==='recording'?'রেকর্ডিং বন্ধ করুন':'কথা বলুন'} disabled={sending||setup==='loading'||capture==='requesting'||capture==='transcribing'} onClick={microphone}>{capture==='recording'?<Square size={20}/>:<Mic size={22}/>}</button>
    {sending?<button type="button" className="lxchat-send" aria-label="উত্তর থামান" onClick={()=>promptCtl.current?.abort()}><Square size={19}/></button>:<button type="submit" aria-label="পাঠান" className="lxchat-send" disabled={!!capture||!text.trim()||setup==='loading'}><ArrowUp size={23}/></button>}
   </div>
   <div className="lxchat-composer-note">{capture==='recording'?'শেষ হলে আবার মাইক্রোফোনে ট্যাপ করুন।':'মাইক্রোফোনে ট্যাপ করে কথা বলুন, আবার ট্যাপ করে থামান।'}</div>
  </form>}
  {notice&&<div className="lxchat-toast" role="status">{notice}</div>}
  {clearOpen&&<div className="lxchat-confirm"><div role="alertdialog" aria-label="চ্যাট ক্লিয়ার করুন"><h4>চ্যাট ক্লিয়ার করবেন?</h4><p>এই দিনের কথোপকথন মুছে যাবে। লেসনের অগ্রগতি অপরিবর্তিত থাকবে।</p><div><button type="button" onClick={()=>setClearOpen(false)}>বাতিল</button><button type="button" className="lxchat-danger" onClick={clearChat}>ক্লিয়ার করুন</button></div></div></div>}
 </section></div>,document.body)}</>;
}
