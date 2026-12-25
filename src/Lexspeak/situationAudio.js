import { useState, useEffect, useCallback, useRef } from 'react';
import { startAudio } from './audioSession';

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
    const res = await fetch(url);
    if (!res.ok) throw new Error('Audio unavailable');
    const file = await res.arrayBuffer();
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
      Promise.all([fetchPack(n), fetchPack(0)]).then(
        ([local, common]) => {
          if (active) setSource({ n, clip: (text) => local(text) || common(text) });
        },
        () => {
          if (active) setError('অডিও লোড হয়নি। সংযোগ দেখে আবার চেষ্টা করুন।');
        },
      );
    return () => {
      active = false;
      stop();
    };
  }, [n, attempt, stop]);
  const ready = !!n && source?.n === n;
  function play(input, done, rate = speed) {
    if (!ready) return;
    const lines = Array.isArray(input) ? input : [input];
    const key = lines.join('|');
    if (playing === key && current.current) {
      stop();
      return;
    }
    setError('');
    const player = new Audio(),
      task = {};
    const live = () => current.current === task;
    const cancel = () => {
      if (!live()) return;
      current.current = null;
      clearTimeout(task.timer);
      task.release();
      player.onended = player.onerror = null;
      player.pause();
      player.removeAttribute('src');
      player.load();
      if (task.url) URL.revokeObjectURL(task.url);
      show('');
    };
    const fail = () => {
      if (!live()) return;
      cancel();
      setError('এই অডিওটি বাজেনি। আবার লোড করে শুনুন।');
    };
    task.cancel = cancel;
    task.release = startAudio(cancel);
    current.current = task;
    try {
      const chunks = lines.map(source.clip);
      if (chunks.some((x) => !x)) throw new Error('Missing audio');
      // All source streams have the same sampling rate, bit rate and no ID3 tag.
      // A single play() within the tap is compatible with mobile autoplay rules.
      task.url = URL.createObjectURL(new Blob(chunks, { type: 'audio/mpeg' }));
      player.src = task.url;
      player.preservesPitch = true;
      player.defaultPlaybackRate = player.playbackRate = rate || 0.9;
      player.onerror = fail;
      player.onended = () => {
        if (live()) {
          cancel();
          done?.();
        }
      };
      task.timer = setTimeout(fail, Math.max(45000, lines.length * 14000));
      show(key);
      player.play()?.catch(fail);
    } catch {
      fail();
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
