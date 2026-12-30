// Native browser speech only. No external service integration.
// Callers own the shared audio session and must call the returned cancellation
// function before another model, playback or microphone session begins.
export function playBrowserVoice(text, rate, done, failed, onStarted) {
  const value = String(text ?? '').trim();
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const Utterance = typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null;
  let ended = false, utterance, timer;
  const settle = (ok, notify = true, stop = false) => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    if (utterance) utterance.onend = utterance.onerror = utterance.onstart = null;
    if (stop && utterance) { try { synth.cancel(); } catch {} }
    if (notify) (ok ? done : failed)?.();
  };
  const cancel = () => settle(false, false, true);
  if (!value || !synth || !Utterance) {
    settle(false);
    return cancel;
  }
  try {
    utterance = new Utterance(value);
    utterance.lang = 'en-US';
    utterance.rate = Number(rate) > 0 ? Number(rate) : 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    // Prefer the browser's default English voice, and local English voices
    // where available. If voices are still loading, lang selects the engine's
    // default; never force a non-English voice.
    const english = (synth.getVoices?.() || []).filter(v => /^en(?:[-_]|$)/i.test(v.lang || ''));
    const voice = english.find(v => v.default && v.localService) ||
      english.find(v => v.localService && /^en[-_]US$/i.test(v.lang)) ||
      english.find(v => v.localService) ||
      english.find(v => v.default) || english.find(v => /^en[-_]US$/i.test(v.lang)) || english[0];
    if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
    utterance.onend = () => settle(true);
    utterance.onerror = () => settle(false);
    // No start/end event means an actual failure, never a completed lesson.
    timer = setTimeout(() => settle(false, true, true), 20000);
    utterance.onstart = () => {
      if (ended) return;
      onStarted?.();
      clearTimeout(timer);
      const words = value.split(/\s+/).length;
      timer = setTimeout(() => settle(false, true, true), Math.max(45000, words * 1400 / utterance.rate + 15000));
    };
    synth.speak(utterance);
  } catch { settle(false, true, true); }
  return cancel;
}
