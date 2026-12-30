// Final fallback only: device/default English voice after AI and custom recordings.
const isEnglish = v => /^en(?:[-_]|$)/i.test(v?.lang || '');
const isGoogle = v => /\bgoogle\b/i.test((v?.name || '') + ' ' + (v?.voiceURI || ''));
const isNatural = v => /\b(?:natural|neural|wavenet|premium|enhanced|studio|hd)\b/i.test(v?.name || '');
const isMale = v => /\bmale\b/i.test(v?.name || '');
const englishUS = v => /^en[-_]US$/i.test(v?.lang || '');

export function isGoogleChrome(nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (!nav) return false;
  const ua = nav.userAgent || '';
  const brands = nav.userAgentData?.brands || [];
  if (/\b(?:Edg|EdgA|EdgiOS|OPR|OPiOS|SamsungBrowser|Vivaldi|YaBrowser|DuckDuckGo|FxiOS|HeadlessChrome)\//i.test(ua) ||
      /;\s*wv\)/i.test(ua) || nav.brave ||
      brands.some(b => /edge|opera|brave|vivaldi|samsung/i.test(b.brand))) return false;
  if (brands.some(b => b.brand === 'Google Chrome')) return true;
  // CriOS uses Apple's engine on most iOS versions; select Google only if exposed.
  return /\b(?:Chrome|CriOS)\//i.test(ua);
}

export function getVoicePlan(synth, nav) {
  let voices = [];
  try { voices = (synth?.getVoices?.() || []).filter(isEnglish); } catch {}
  const chrome = isGoogleChrome(nav);
  // An English default takes precedence over arbitrary English voices on
  // other browsers. A local voice is preferred to a remote non-default voice.
  const device = voices.find(v => v.default && v.localService) ||
    voices.find(v => v.default) ||
    voices.find(v => v.localService && englishUS(v)) ||
    voices.find(v => v.localService) ||
    voices.find(englishUS) || voices[0] || null;
  const google = chrome ? voices.filter(isGoogle).sort((a,b) => {
    const score = v => (isNatural(v) ? 100 : 0) + (isMale(v) ? 20 : 0) +
      (englishUS(v) ? 4 : 0) + (v.default ? 1 : 0);
    return score(b) - score(a);
  })[0] || null : null;
  // If Google fails, avoid replaying the same broken voice.
  const nonGoogle = voices.filter(v => !isGoogle(v));
  const backup = google ? (
    nonGoogle.find(v => v.default && v.localService) ||
    nonGoogle.find(v => v.default) ||
    nonGoogle.find(v => v.localService && englishUS(v)) ||
    nonGoogle.find(v => v.localService) ||
    nonGoogle.find(englishUS) || nonGoogle[0] || null) : device;
  return { chrome, google, device: backup, preferred: google || device };
}

// Ask the browser to load its voices early; re-read the list at every play.
if (typeof window !== 'undefined') {
  try { window.speechSynthesis?.getVoices?.(); } catch {}
}

// The optional fifth callback comes from the previous audio-completion patch.
// Only actual playback events notify callers; cancellation never completes a task.
export function playBrowserVoice(text, rate, done, failed, onStarted) {
  const value = String(text ?? '').trim();
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const Utterance = typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null;
  let ended = false, utterance = null, timer, generation = 0, reportedStart = false;
  const clear = (stop = false) => {
    clearTimeout(timer);
    if (utterance) {
      utterance.onend = utterance.onerror = utterance.onstart = null;
      utterance = null;
      if (stop) { try { synth.cancel(); } catch {} }
    }
  };
  const settle = (ok, notify = true, stop = false) => {
    if (ended) return;
    ended = true;
    generation++;
    clear(stop);
    if (notify) (ok ? done : failed)?.();
  };
  const cancel = () => settle(false, false, true);
  if (!value || !synth || !Utterance) {
    settle(false);
    return cancel;
  }
  const plan = getVoicePlan(synth);
  const speed = Number(rate) > 0 ? Number(rate) : 0.9;
  function play(voice, googleAttempt) {
    if (ended) return;
    const id = ++generation;
    let started = false;
    const live = () => !ended && generation === id;
    const reject = (event) => {
      if (!live()) return;
      // An explicit interruption is not a reason to start another utterance.
      if (googleAttempt && !['canceled', 'interrupted', 'not-allowed'].includes(event?.error)) {
        generation++;
        clear(true);
        // If no distinct English device voice is exposed, let lang select the
        // browser's default engine as the last attempt.
        timer = setTimeout(() => play(plan.device, false), 80);
      } else settle(false, true, true);
    };
    try {
      const u = utterance = new Utterance(value);
      u.lang = voice?.lang || 'en-US';
      if (voice) u.voice = voice;
      u.rate = speed;
      u.pitch = 1;
      u.volume = 1;
      u.onend = e => {
        if (!live()) return;
        // Some engines provide elapsed time but no start event.
        if (!started && !(Number(e?.elapsedTime) > 0)) { reject(); return; }
        if (!reportedStart && typeof onStarted === 'function') { reportedStart = true; onStarted(); }
        settle(true);
      };
      u.onerror = reject;
      u.onstart = () => {
        if (!live()) return;
        started = true;
        clearTimeout(timer);
        const words = value.split(/\s+/).length;
        timer = setTimeout(reject, Math.max(45000, words * 1400 / speed + 15000));
        if (!reportedStart && typeof onStarted === 'function') { reportedStart = true; onStarted(); }
      };
      timer = setTimeout(reject, googleAttempt ? 8000 : 20000);
      synth.speak(u);
    } catch { reject(); }
  }
  // Browser default English voice, or the closest local English voice.
  const voices = (()=>{try{return synth.getVoices().filter(isEnglish)}catch{return []}})();
  const device = voices.find(v=>v.default)||voices.find(v=>v.localService&&englishUS(v))||voices.find(v=>v.localService)||null;
  play(device, false);
  return cancel;
}

// Lightweight role-play only. Use the best English voice that the browser
// actually exposes; never download a separate voice model for a turn.
// The user's English Android/system default wins over an ordinary fallback.
const voiceKey=v=>v?'voice:'+String(v.voiceURI||v.name)+'|'+v.lang:'system:en-US';
const describeVoice=v=>({
  key:voiceKey(v),voiceURI:v?.voiceURI||'',name:v?.name||'',lang:v?.lang||'en-US',
  source:v&&isNatural(v)?'natural':v&&isGoogle(v)?'google':'device'
});
export function createRoleVoiceSession(){return {failed:new Set()};}
export function roleVoiceCandidates(synth,nav=globalThis.navigator,preferred){
  let voices=[];
  try{voices=(synth?.getVoices?.()||[]).filter(isEnglish);}catch{}
  const android=/Android/i.test(nav?.userAgent||'');
  const chrome=isGoogleChrome(nav);
  const online=nav?.onLine!==false;
  const available=voices.filter(v=>online||v.localService!==false);
  const score=v=>{
    // Names are hints, not a guarantee of voice quality.
    if(isNatural(v))return 1000+(v.localService?50:0)+(v.default?10:0)+(englishUS(v)?5:0);
    if(android&&v.default)return 900+(v.localService?20:0);
    if(chrome&&isGoogle(v))return 800+(v.default?10:0)+(englishUS(v)?5:0)+(v.localService?3:0);
    if(v.default)return 700;
    return (v.localService?500:100)+(englishUS(v)?10:0);
  };
  const sorted=available.slice().sort((a,b)=>score(b)-score(a));
  const exact=preferred&&available.find(v=>voiceKey(v)===preferred.key||
    (preferred.voiceURI&&v.voiceURI===preferred.voiceURI&&v.lang===preferred.lang)||
    (preferred.name&&v.name===preferred.name&&v.lang===preferred.lang));
  const defaultEnglish=available.find(v=>v.default)||available.find(v=>v.localService&&englishUS(v))||available.find(v=>v.localService);
  // At most two attempts: preferred/enhanced/Google and a different system
  // voice. An implicit English default also works while getVoices is empty.
  const primary=preferred?.key==='system:en-US'?null:exact||sorted[0]||null;
  const backup=defaultEnglish&&voiceKey(defaultEnglish)!==voiceKey(primary)?defaultEnglish:
    sorted.find(v=>voiceKey(v)!==voiceKey(primary))||null;
  return [...new Map([primary,backup].map(v=>[voiceKey(v),v])).values()];
}

// Callback receives the actual selected voice, so replay can select it again.
// Failed voices are skipped for this conversation, rather than adding a
// timeout to every sentence. A cancellation never marks a turn completed.
export function playNaturalBrowserVoice(text,rate,done,failed,options={}){
  const synth=globalThis.window?.speechSynthesis,Utterance=globalThis.window?.SpeechSynthesisUtterance;
  const words=String(text??'').trim(),session=options.session||createRoleVoiceSession();
  const speed=Number(rate)>0?Number(rate):.9;
  let live=true,utterance=null,timer=null,generation=0,attempt=0;
  const clear=(stop=false)=>{
    clearTimeout(timer);timer=null;
    if(utterance){utterance.onend=utterance.onerror=utterance.onstart=null;utterance=null;}
    if(stop){try{synth?.cancel();}catch{}}
  };
  const cancel=()=>{if(!live)return;live=false;generation++;clear(true);};
  const finish=(ok,info)=>{if(!live)return;live=false;generation++;clear();(ok?done:failed)?.(info);};
  const candidates=synth&&Utterance&&words?roleVoiceCandidates(synth,globalThis.navigator,options.preferred)
    .filter(v=>!session.failed.has(voiceKey(v))):[];
  function next(){
    if(!live)return;
    if(attempt>=candidates.length){finish(false);return;}
    const voice=candidates[attempt++],info=describeVoice(voice),token=++generation;
    let began=false;
    const valid=()=>live&&token===generation;
    const started=()=>{
      if(!valid()||began)return;
      began=true;clearTimeout(timer);
      timer=setTimeout(()=>reject(),Math.max(12000,words.split(/\s+/).length*1400/speed+8000));
      options.onStarted?.(info);
    };
    const reject=event=>{
      if(!valid())return;
      session.failed.add(info.key);generation++;clear(true);
      if(event?.error==='not-allowed'){finish(false);return;}
      timer=setTimeout(next,30);
    };
    try{
      const u=utterance=new Utterance(words);
      u.lang=voice?.lang||'en-US';if(voice)u.voice=voice;
      u.rate=speed;u.pitch=1;u.volume=1;
      u.onstart=started;u.onerror=reject;
      u.onend=e=>{
        if(!valid())return;
        if(!began&&!(Number(e?.elapsedTime)>0)){reject();return;}
        if(!began)started();
        finish(true,info);
      };
      timer=setTimeout(reject,attempt===1?1100:850);
      if(synth.paused)synth.resume();
      synth.speak(u);
    }catch{reject();}
  }
  // Even when the API is absent, settle after the caller has stored cancel.
  queueMicrotask(next);
  return cancel;
}
