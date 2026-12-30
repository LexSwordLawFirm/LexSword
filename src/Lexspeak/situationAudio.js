import { useCallback, useEffect, useRef, useState } from 'react';
import { startAudio } from './audioSession';
import { playBrowserVoice } from './browserVoice';

// Lightweight lesson audio: use the enhanced browser/Android English voice
// directly. Do not download large prerecorded packs or initialise local AI.
export function useSituationAudio(day, speed = 0.85) {
  const [playing, setPlaying] = useState('');
  const [error, setError] = useState('');
  const current = useRef(null);

  const stop = useCallback(() => {
    const task = current.current;
    if (!task) return;
    current.current = null;
    task.cancelled = true;
    task.stopVoice?.();
    task.release?.();
    setPlaying('');
  }, []);

  useEffect(() => () => {
    const task = current.current;
    current.current = null;
    if (task) {
      task.cancelled = true;
      task.stopVoice?.();
      task.release?.();
    }
  }, []);

  const play = useCallback((input, done, rate = speed, failed) => {
    const lines = (Array.isArray(input) ? input : [input])
      .map(value => String(value ?? '').trim()).filter(Boolean);
    if (!lines.length) { failed?.(); return; }
    const key = lines.join('|');
    if (current.current && current.current.key === key) { stop(); return; }
    stop();
    setError('');
    const task = { key, index: 0, cancelled: false, stopVoice: null, release: null };
    const live = () => current.current === task && !task.cancelled;
    const finish = () => {
      if (!live()) return;
      current.current = null;
      task.release?.();
      setPlaying('');
      done?.();
    };
    const fail = () => {
      if (!live()) return;
      current.current = null;
      task.release?.();
      setPlaying('');
      setError('অডিও চালানো যায়নি। ডিভাইসের ইংরেজি ভয়েস সেটিং পরীক্ষা করুন।');
      failed?.();
    };
    const next = () => {
      if (!live()) return;
      if (task.index >= lines.length) { finish(); return; }
      const text = lines[task.index++];
      task.stopVoice = playBrowserVoice(text, Number(rate) > 0 ? Number(rate) : 0.85, next, fail);
    };
    task.release = startAudio(() => {
      if (!live()) return;
      task.cancelled = true;
      current.current = null;
      task.stopVoice?.();
      setPlaying('');
    });
    current.current = task;
    setPlaying(key);
    next();
  }, [speed, stop]);

  return { ready: true, error, playing, play, stop, reload: () => setError(''), has: () => true };
}
