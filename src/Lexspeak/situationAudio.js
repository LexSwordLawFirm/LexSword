import { useState, useEffect, useCallback, useRef } from 'react';
import { startAudio } from './audioSession';
import { playBrowserVoice } from './browserVoice';
import { playAIVoice } from './voiceAI';
import { getPackedAudioUrl } from './audioPack';
import audioIndex from './audioIndex.json';
import patternAudioIndex from './patternAudioIndex.json';

// A pack is a length-prefixed UTF-8 directory followed by independent MP3 streams.
// Static import creates hashed URLs, never an eager download of the whole course.
const urls = import.meta.glob('./situation-audio/voice-*.bin', {
  query: '?url',
  import: 'default',
  eager: true,
});
const cache = new Map();
function fetchPack(n) {
  if (cache.has(n)) {
    const hit = cache.get(n);
    cache.delete(n);
    cache.set(n, hit);
    return hit;
  }
  const req = (async () => {
    const url = urls['./situation-audio/voice-' + String(n).padStart(2, '0') + '.bin'];
    if (!url) throw new Error('Missing voice pack');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    let file;
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('Audio unavailable');
      file = await res.arrayBuffer();
    } finally { clearTimeout(timeout); }
    const size = new DataView(file).getUint32(0, true);
    if (!size || size > 65535 || size + 4 >= file.byteLength) throw new Error('Invalid audio');
    const index = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size)));
    return (text) => {
      if (!Object.hasOwn(index, text)) return null;
      const [start, length] = index[text];
      if (!Number.isInteger(start) || start < 0 || !Number.isInteger(length) || length < 2000)
        throw new Error('Invalid audio offset');
      return new Uint8Array(file, size + 4 + start, length);
    };
  })();
  cache.set(n, req);
  if (cache.size > 5) cache.delete(cache.keys().next().value);
  req.catch(() => {
    if (cache.get(n) === req) cache.delete(n);
  });
  return req;
}
// Resolve the day's and common pack independently: one missing pack must
// not conceal a recording that exists in the other one.
const loadLookups = n => Promise.allSettled([fetchPack(n), fetchPack(0)]).then(results => {
  const available = results.filter(item => item.status === 'fulfilled').map(item => item.value);
  return text => {
    for (const lookup of available) {
      try { const clip = lookup(text); if (clip) return clip; } catch {}
    }
    return null;
  };
});
export function useSituationAudio(day, speed) {
  const n = Math.ceil(day / 3);
  const [source, setSource] = useState(null),
    [error, setError] = useState(''),
    [attempt, retry] = useState(0);
  const [playing, show] = useState('');
  const current = useRef(null);
  const stop = useCallback(() => current.current?.cancel(), []);
  useEffect(() => {
    let active = true;
    setSource(null);
    setError('');
    if (n)
      loadLookups(n).then(clip => {
        // A missing pack must not disable the whole lesson.
        if (active) setSource({ n, clip });
      });
    return () => {
      active = false;
      stop();
    };
  }, [n, attempt, stop]);
  const ready = !!n && source?.n === n;
  function play(input, done, rate = speed, failed) {
    const lines = (Array.isArray(input) ? input : [input])
      .map(text => String(text ?? '').trim()).filter(Boolean);
    if (!lines.length) { failed?.(); return; }
    const key = lines.join('|');
    if (playing === key && current.current) {
      stop();
      return;
    }
    setError('');
    const task = { generation: 0 };
    const live = () => current.current === task;
    const clearSegment = () => {
      clearTimeout(task.timer);
      const player = task.player;
      task.player = null;
      if (player) {
        player.onended = player.onerror = player.onplaying = null;
        try { player.pause(); player.removeAttribute('src'); player.load(); } catch {}
      }
      const cancelVoice = task.stopVoice;
      task.stopVoice = null;
      cancelVoice?.();
      if (task.url) { URL.revokeObjectURL(task.url); task.url = null; }
    };
    const begin = () => {
      const generation = ++task.generation;
      clearSegment();
      return () => live() && generation === task.generation;
    };
    const cancel = () => {
      if (!live()) return;
      current.current = null;
      task.generation++;
      task.release();
      clearSegment();
      show('');
    };
    const finish = () => { if (live()) { cancel(); done?.(); } };
    const fail = () => {
      if (!live()) return;
      cancel();
      setError('অডিও চালানো যায়নি। আবার চেষ্টা করুন।');
      failed?.();
    };
    task.cancel = cancel;
    task.release = startAudio(cancel);
    current.current = task;
    show(key);

    const playClip = (url, ownsUrl, next, onFailure, timeout) => {
      if (!live()) { if (ownsUrl) URL.revokeObjectURL(url); return; }
      const valid = begin();
      if (ownsUrl) task.url = url;
      const reject = () => { if (valid()) onFailure(); };
      try {
        const player = task.player = new Audio();
        player.src = url;
        player.preservesPitch = true;
        player.defaultPlaybackRate = player.playbackRate = rate || 0.9;
        player.onerror = reject;
        player.onended = () => { if (valid()) next(); };
        task.timer = setTimeout(reject, timeout);
        player.play()?.catch(reject);
      } catch { reject(); }
    };
    const browser = (text, next) => {
      if (!live()) return;
      const valid = begin();
      const stopVoice = playBrowserVoice(text, rate || 0.9,
        () => { if (valid()) next(); },
        () => { if (valid()) fail(); });
      if (valid()) task.stopVoice = stopVoice; else stopVoice();
    };
    const general = (text, next) => {
      if (!live()) return;
      const clip = (Object.hasOwn(audioIndex, text) && audioIndex[text]) ||
        (Object.hasOwn(patternAudioIndex, text) && patternAudioIndex[text]);
      if (!clip) { browser(text, next); return; }
      const valid = begin();
      const reject = () => { if (valid()) browser(text, next); };
      task.timer = setTimeout(reject, 60000);
      getPackedAudioUrl(clip).then(url => {
        if (valid()) playClip(url, false, next, rejectAfterClip, 60000);
      }).catch(reject);
      function rejectAfterClip() { if (live()) browser(text, next); }
    };
    let chunks = [];
    const playLine = index => {
      if (!live()) return;
      if (index >= lines.length) { finish(); return; }
      const text = lines[index];
      const next = () => playLine(index+1);
      const custom = () => {
        if (!live()) return;
        const tryGeneral = () => general(text,next);
        const playCustom=()=>{
        if(chunks[index]){
          try{
            const url=URL.createObjectURL(new Blob([chunks[index]],{type:'audio/mpeg'}));
            playClip(url,true,next,tryGeneral,60000);
          }catch{tryGeneral();}
        }else tryGeneral();
        };
        if(!ready&&n&&!chunks[index]){
          const valid=begin();
          task.timer=setTimeout(()=>{if(valid())tryGeneral();},15000);
          loadLookups(n).then(lookup=>{if(!valid())return;clearTimeout(task.timer);try{chunks[index]=lookup(text);}catch{}playCustom();});
        }else playCustom();
      };
      const valid=begin();
      const stopVoice=playAIVoice(text,rate||.9,()=>{if(valid())next();},()=>{if(valid())custom();});
      if(valid())task.stopVoice=stopVoice;else stopVoice();
    };
    const run=lookup=>{
      if(!live())return;
      chunks=lines.map(text=>{try{return lookup?.(text)||null;}catch{return null;}});
      playLine(0);
    };
    if (ready) run(source.clip);
    else {
      run(null);
      if(n)loadLookups(n).then(lookup=>{if(live())chunks=lines.map(text=>{try{return lookup?.(text)||null;}catch{return null;}});});
    }
  }
  return {
    ready,
    has: text=>{try{return !!ready&&!!source.clip(text)}catch{return false}},
    playing,
    error,
    play,
    stop,
    reload: () => {
      stop();
      cache.delete(n);
      cache.delete(0);
      retry((t) => t + 1);
    },
  };
}
