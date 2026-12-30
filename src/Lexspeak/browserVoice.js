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
  const device = plan.preferred || voices.find(v=>v.default&&v.localService) || voices.find(v=>v.default) || voices.find(v=>v.localService&&englishUS(v)) || voices.find(v=>v.localService) || voices[0] || null;
  play(device, !!plan.google && device === plan.google);
  return cancel;
}
