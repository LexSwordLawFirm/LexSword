import React, {useEffect,useRef,useState} from 'react';
import {Check,ChevronRight,RefreshCw,Unlock} from 'lucide-react';
import {englishSupabase as supabase} from '../englishSupabaseClient';
import './adminDayAccess.css';

const DAYS=Array.from({length:180},(_,i)=>i+1);
const bn=n=>Number(n).toLocaleString('bn-BD',{useGrouping:false});
const tracks=['১–৬০','৬১–১২০','১২১–১৮০'];
function ranges(values){
  const sorted=[...new Set(values)].sort((a,b)=>a-b), parts=[];
  for(let i=0;i<sorted.length;){
    let j=i;
    while(j+1<sorted.length&&sorted[j+1]===sorted[j]+1)j++;
    parts.push(i===j?bn(sorted[i]):bn(sorted[i])+'–'+bn(sorted[j]));i=j+1;
  }
  return parts.join(', ');
}
function friendly(error){
  const msg=String(error?.message||error||'');
  if(/schema cache|Could not find|lexspeak_admin_day_access_v1/i.test(msg))return 'নতুন আনলক সুবিধার SQL চালিয়ে আবার লোড করুন।';
  if(/Admin access required/.test(msg))return 'এই কাজের জন্য অ্যাডমিন অনুমতি প্রয়োজন।';
  if(/Learner not found/.test(msg))return 'শিক্ষার্থীকে খুঁজে পাওয়া যায়নি।';
  return 'সেভ বা লোড হয়নি। আবার চেষ্টা করুন।'+(msg?' ('+msg+')':'');
}
export default function AdminDayAccess({uid,own,day,locks,onUpdated,onBusy,disabled=false}){
  const [grants,setGrants]=useState(null),[selected,pick]=useState([]),[track,setTrack]=useState(0);
  const [busy,wait]=useState(false),[confirm,ask]=useState(false),[notice,say]=useState(''),[failed,setFailed]=useState(false);
  const token=useRef(0),sending=useRef(false);
  const lockKey=(locks||[]).slice().sort((a,b)=>a-b).join(',');
  // Refresh immediately when the original single-day manual lock is changed.
  const query=async(days=null)=>{
    if(sending.current)return;
    const gen=++token.current;
    sending.current=true;wait(true);setFailed(false);
    if(days||failed)say('');
    onBusy?.(true);
    try{
      const {data,error}=await supabase.rpc('lexspeak_admin_day_access_v1',{p_target:uid,p_days:days});
      if(gen!==token.current)return;
      if(error)throw error;
      if(data?.uid!==uid||!Array.isArray(data.grantedDays)||!Array.isArray(data.locks)||
         !data.grantedDays.every(d=>Number.isInteger(d)&&d>=1&&d<=180))throw Error('Invalid access response');
      setGrants(data.grantedDays);
      if(days){
        pick([]);ask(false);
        say(bn(days.length)+'টি দিন আনলক করা হয়েছে।');
        onUpdated(data.locks);
      }
    }catch(e){if(gen===token.current){setFailed(true);say(friendly(e));}}
    finally{if(gen===token.current){sending.current=false;wait(false);onBusy?.(false);}}
  };
  useEffect(()=>{
    sending.current=false;query();
    return()=>{token.current++;sending.current=false;onBusy?.(false);};
  },[uid,lockKey]);
  const active=(grants||[]).filter(d=>!(locks||[]).includes(d));
  const chosen=new Set(selected);
  const toggle=d=>{ask(false);pick(old=>old.includes(d)?old.filter(v=>v!==d):[...old,d]);};
  const lock=disabled||busy||!grants;
  const apply=()=>{if(!lock&&confirm&&selected.length)query([...selected].sort((a,b)=>a-b));};
  return <section className="lda-panel" aria-label="দিন আনলক ব্যবস্থাপনা">
    <header className="lda-header">
      <span className="lda-icon"><Unlock size={22}/></span>
      <div><h3>বিশেষ লেসন আনলক</h3><p>{own?'নিজের অ্যাকাউন্ট':'নির্বাচিত শিক্ষার্থী'} · ক্রমের বাইরে দিন খুলুন</p></div>
      <button type="button" className="lda-secondary" onClick={()=>query()} disabled={disabled||busy} aria-label="আনলক তথ্য হালনাগাদ"><RefreshCw size={16}/></button>
    </header>
    {grants!==null&&<>
      <div className="lda-counts"><span>বিশেষ অনুমতি <strong>{bn(active.length)}/১৮০</strong></span><span>নির্বাচিত দিন <strong>{bn(selected.length)}</strong></span></div>
      <p>একটি বা একাধিক দিন নির্বাচন করুন। শুধু নির্বাচিত দিনের প্রবেশাধিকার খুলবে; বিদ্যমান চর্চা বা ফলাফল বদলাবে না।</p>
      <div className="lda-tools">
        <button type="button" className="lda-secondary" disabled={lock} onClick={()=>{pick([day]);setTrack(Math.floor((day-1)/60));ask(false);}}>শুধু দিন {bn(day)}</button>
        <button type="button" className="lda-secondary" disabled={lock} onClick={()=>{pick([...DAYS]);ask(false);}}>সব ১৮০ দিন</button>
        <button type="button" className="lda-secondary" disabled={lock||!selected.length} onClick={()=>{pick([]);ask(false);}}>নির্বাচন মুছুন</button>
      </div>
      <div className="lda-tracks" aria-label="দিনের পরিসর">{tracks.map((label,i)=>
        <button type="button" key={label} className={'lda-track '+(track===i?'active':'')} aria-pressed={track===i} disabled={lock} onClick={()=>setTrack(i)}>{label}</button>)}</div>
      <div className="lda-grid" aria-label="দিন নির্বাচন">
        {DAYS.slice(track*60,track*60+60).map(d=>{
          const granted=active.includes(d),isSelected=chosen.has(d);
          return <button type="button" key={d} className={'lda-day '+(granted?'granted ':'')+(isSelected?'selected':'')}
            title={'দিন '+bn(d)+(granted?' · বিশেষ অনুমতি চালু':'')+(isSelected?' · নির্বাচিত':'')}
            aria-label={'দিন '+bn(d)+(granted?', বিশেষ অনুমতি চালু':'')} aria-pressed={isSelected}
            disabled={lock} onClick={()=>toggle(d)}>{bn(d)}{isSelected?<Check size={13}/>:granted?<Unlock size={12}/>:null}</button>;
        })}
      </div>
      <p className="lda-legend"><span><i className="lda-dot granted"/> বিশেষ অনুমতি রয়েছে</span><span><i className="lda-dot selected"/> নির্বাচিত</span></p>
      {selected.length>0&&<p className="lda-selection"><strong>দিন:</strong> {ranges(selected)}</p>}
      {confirm?<div className="lda-confirm">
        <strong>{bn(selected.length)}টি নির্বাচিত দিন আনলক করবেন?</strong>
        <p>এই দিনগুলো আগে শেষ না করা পাঠ ও বাকি রিভিউয়ের জন্য আটকে থাকবে না। তবে দিনের সব বাধ্যতামূলক কাজ আগের মতোই সম্পন্ন করতে হবে।</p>
        <div className="lda-tools"><button type="button" className="lda-primary" disabled={lock||!selected.length} onClick={apply}>{busy?'সেভ হচ্ছে…':'নিশ্চিত করুন'}</button>
        <button type="button" className="lda-secondary" disabled={lock} onClick={()=>ask(false)}>বাতিল</button></div>
      </div>:<button type="button" className="lda-primary" disabled={lock||!selected.length} onClick={()=>ask(true)}><Unlock size={17}/> নির্বাচিত {bn(selected.length)}টি দিন আনলক করুন <ChevronRight size={17}/></button>}
    </>}
    {busy&&<small role="status">অপেক্ষা করুন…</small>}
    {notice&&<p className={failed?'lda-message error':'lda-message'} role={failed?'alert':'status'}>{notice}</p>}
  </section>;
}
