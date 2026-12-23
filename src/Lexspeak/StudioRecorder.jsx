import React, {useEffect,useRef,useState} from 'react';
import {Check,Mic,Square,RotateCcw} from 'lucide-react';
import {startAudio} from './audioSession';
import {inspectStudioClip,studioClock} from './studioRules';

const formats=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'];
const normalize = t => String(t||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').trim().split(/\s+/).filter(Boolean);
export default function StudioRecorder({minimum,maximum,requireText=false,core=[],minWords=0,busy,onActivity,onPass}) {
  const [mode,setMode]=useState('idle'),[elapsed,setElapsed]=useState(0),[clip,setClip]=useState(null);
  const [error,setError]=useState(''),[evidence,setEvidence]=useState(null),[checking,setChecking]=useState(false);
  const [transcript,setTranscript]=useState(''),[autoText,setAutoText]=useState(false),[speechNotice,setSpeechNotice]=useState('');
  const jobRef=useRef(null),clipRef=useRef(null),alive=useRef(false),version=useRef(0),replay=useRef(null);
  const activityRef=useRef(onActivity);activityRef.current=onActivity;
  const Speech=typeof window!=='undefined'&&(window.SpeechRecognition||window.webkitSpeechRecognition);
  const active=mode!=='idle';
  const tokens=normalize(transcript),missing=core.filter(w=>!tokens.includes(w.toLowerCase()));
  const textReady=!requireText||(tokens.length>=minWords&&!missing.length);

  function clearClip() {
    replay.current?.();
    if(clipRef.current)URL.revokeObjectURL(clipRef.current.url);
    clipRef.current=null;setClip(null);setEvidence(null);
  }
  useEffect(()=>{
    alive.current=true;
    const stop=()=>jobRef.current?.stop();
    const hide=()=>{if(document.hidden)stop();};
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',stop);
    return()=>{
      alive.current=false;version.current++;
      document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',stop);
      jobRef.current?.stop();replay.current?.();if(clipRef.current)URL.revokeObjectURL(clipRef.current.url);
      activityRef.current?.(false);
    };
  },[]);
  useEffect(()=>{if(mode!=='recording')return;const t=setInterval(()=>{const j=jobRef.current;if(j?.started)setElapsed(Math.floor((performance.now()-j.started)/1000));},200);return()=>clearInterval(t);},[mode]);
  async function start() {
    if(jobRef.current||busy||checking)return;
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){setError('এই ব্রাউজারে মাইক্রোফোন রেকর্ডিং সম্ভব নয়। HTTPS সহ হালনাগাদ ব্রাউজার ব্যবহার করুন।');return;}
    clearClip();setError('');setSpeechNotice('');setTranscript('');setElapsed(0);version.current++;
    const job={stopped:false,chunks:[],text:''};jobRef.current=job;setMode('requesting');activityRef.current?.(true);
    const live=()=>alive.current&&jobRef.current===job;
    const cleanup=()=>{clearTimeout(job.limit);clearTimeout(job.restart);job.release?.();job.stream?.getTracks().forEach(t=>t.stop());};
    job.stop=()=>{
      if(job.stopped)return;job.stopped=true;job.ended=performance.now();clearTimeout(job.restart);clearTimeout(job.limit);
      try{job.recognition?.stop();}catch{}
      if(job.rec?.state==='recording'){
        if(live())setMode('finishing');
        try{job.rec.stop();return;}catch{}
      }
      cleanup();if(live()){jobRef.current=null;setMode('idle');activityRef.current?.(false);}
    };
    job.release=startAudio(job.stop);
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});job.stream=stream;
      if(!live()||job.stopped){stream.getTracks().forEach(t=>t.stop());return;}
      const format=formats.find(f=>MediaRecorder.isTypeSupported?.(f));
      const rec=job.rec=format?new MediaRecorder(stream,{mimeType:format}):new MediaRecorder(stream);
      rec.ondataavailable=e=>{if(e.data.size)job.chunks.push(e.data);};
      rec.onerror=()=>{job.failed=true;if(live())setError('রেকর্ডিং বন্ধ হয়েছে। আবার চেষ্টা করুন।');job.stop();};
      rec.onstop=()=>{
        cleanup();
        if(!live())return;
        jobRef.current=null;setMode('idle');activityRef.current?.(false);
        if(job.failed||!job.chunks.length){setError('রেকর্ড পাওয়া যায়নি। আবার চেষ্টা করুন।');return;}
        const blob=new Blob(job.chunks,{type:rec.mimeType||job.chunks[0].type||'audio/webm'});
        const newClip={blob,url:URL.createObjectURL(blob),seconds:Math.max(0,Math.floor(((job.ended||performance.now())-job.started)/1000))};
        clipRef.current=newClip;job.clip=newClip;setClip(newClip);setElapsed(newClip.seconds);
        if(autoText)setTranscript(job.text.slice(0,3000));
      };
      rec.start(1000);job.started=performance.now();setMode('recording');
      job.limit=setTimeout(job.stop,maximum*1000);
      stream.getAudioTracks()[0]?.addEventListener('ended',job.stop,{once:true});
      // Optional browser dictation. No transcription service is bundled or required
      // for A/B recordings. Use only the learner's captured words for legacy grading.
      if(requireText&&autoText&&Speech){
        const sr=job.recognition=new Speech();sr.lang='en-US';sr.continuous=true;sr.interimResults=false;sr.maxAlternatives=1;
        sr.onresult=e=>{
          for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)job.text+=' '+e.results[i][0].transcript;
          if(alive.current&&job.clip&&clipRef.current===job.clip&&!jobRef.current)setTranscript(job.text.slice(0,3000));
        };
        sr.onerror=e=>{if(e.error!=='aborted'&&e.error!=='no-speech'){job.asrFailed=true;if(alive.current)setSpeechNotice('স্বয়ংক্রিয় লেখা পাওয়া যায়নি; রেকর্ডটি অক্ষত আছে।');}};
        sr.onend=()=>{if(live()&&!job.stopped&&!job.asrFailed)job.restart=setTimeout(()=>{try{sr.start();}catch{}},350);};
        try{sr.start();}catch{setSpeechNotice('স্বয়ংক্রিয় লেখা শুরু হয়নি; রেকর্ডটি চলবে।');}
      }
    }catch(e){job.stop();if(alive.current)setError('মাইক্রোফোনের অনুমতি অথবা সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');}
  }
  async function reviewed(player) {
    if(!clip||active||checking||evidence)return;
    const duration=Number.isFinite(player.duration)?player.duration:player.currentTime;
    let played=0;for(let i=0;i<player.played.length;i++)played+=player.played.end(i)-player.played.start(i);
    if(!duration||played<duration*.995){setError('শুরু থেকে শেষ পর্যন্ত সম্পূর্ণ রেকর্ড শুনুন।');return;}
    const token=++version.current;setChecking(true);setError('');
    try{
      const ev=await inspectStudioClip(clip.blob);
      if(!alive.current||token!==version.current)return;
      setElapsed(ev.seconds);
      if(ev.seconds<minimum){setError('সময় পূর্ণ হয়নি। অন্তত '+studioClock(minimum)+' রেকর্ড করুন।');return;}
      setEvidence(ev);
    }catch(e){if(alive.current&&token===version.current)setError(e.message||'রেকর্ড যাচাই করা যায়নি।');}
    finally{if(alive.current&&token===version.current)setChecking(false);}
  }
  const reset=()=>{if(active||busy||checking)return;version.current++;clearClip();setTranscript('');setElapsed(0);setError('');};
  return <div className="st-recorder">
    <div className="st-time-row"><span>রেকর্ডিং সময়</span><strong>{studioClock(elapsed)} / {studioClock(minimum)}</strong></div>
    <progress value={Math.min(elapsed,minimum)} max={minimum} aria-label="রেকর্ডিংয়ের সময়"/>
    <p className="st-note">{elapsed>=minimum?'ন্যূনতম সময় পূর্ণ হয়েছে।':'স্বাভাবিকভাবে ইংরেজিতে বলতে থাকুন।'}</p>
    {requireText&&!!Speech&&!clip&&!active&&<label className="st-asr"><input type="checkbox" checked={autoText} onChange={e=>setAutoText(e.target.checked)}/> স্বয়ংক্রিয়ভাবে নিজের কথার লেখা তৈরি করুন (ব্রাউজারের speech service অনলাইনে কাজ করতে পারে)।</label>}
    {speechNotice&&<p className="st-note">{speechNotice}</p>}
    {active?<button type="button" className="st-stop" disabled={mode==='finishing'} onClick={()=>jobRef.current?.stop()}><Square size={17}/> {mode==='requesting'?'অনুমতি অপেক্ষা · বাতিল':mode==='finishing'?'রেকর্ড প্রস্তুত হচ্ছে…':'রেকর্ড বন্ধ করুন'}</button>:
      !clip?<button type="button" className="st-primary" disabled={busy||checking} onClick={start}><Mic size={19}/> রেকর্ড শুরু করুন</button>:null}
    {clip&&!active&&<>
      <label>শুরু থেকে শেষ পর্যন্ত নিজের রেকর্ড শুনুন</label>
      <audio controls preload="metadata" src={clip.url} onPlay={e=>{const p=e.currentTarget;replay.current=startAudio(()=>p.pause());}} onPause={()=>replay.current?.()} onEnded={e=>{replay.current?.();reviewed(e.currentTarget);}}/>
      <button type="button" className="st-secondary" disabled={busy||checking} onClick={reset}><RotateCcw size={16}/> আবার রেকর্ড করুন</button>
    </>}
    {checking&&<p role="status">রেকর্ডের সময় ও শব্দ যাচাই হচ্ছে…</p>}
    {error&&<p className="m4-warning" role="alert">{error}</p>}
    {evidence&&<>
      <p className="st-success"><Check size={18}/> সম্পূর্ণ রেকর্ড শোনা হয়েছে; সময়ের শর্ত পূরণ।</p>
      {requireText&&<details open={!textReady} className="st-transcript"><summary>নিজের বলা কথার লেখা · পুরোনো যাচাইয়ের জন্য</summary>
        <p>স্বয়ংক্রিয় লেখা থাকলে মিলিয়ে নিন। না থাকলে কেবল রেকর্ডে সত্যিই যা বলেছেন, তার সংক্ষিপ্ত অংশ লিখুন। {core.length?'দিনের দশটি মূল শব্দ রাখুন।':''}</p>
        <textarea aria-label="নিজের বলা কথার লেখা" value={transcript} maxLength={3000} onChange={e=>setTranscript(e.target.value)} rows={4}/>
        <p className="st-note">{tokens.length} শব্দ · অন্তত {minWords}{missing.length?' · বাকি: '+missing.join(', '):''}</p>
      </details>}
      <button type="button" className="st-primary" disabled={busy||!textReady} onClick={()=>onPass({...evidence,reviewed:true,...(requireText?{text:transcript.trim()}:{})})}>{busy?'সেভ হচ্ছে…':'রেকর্ড সেভ করে এগিয়ে যান'}</button>
    </>}
  </div>;
}
