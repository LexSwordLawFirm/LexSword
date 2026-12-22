import { useRef, useState } from 'react';
import { epoch, markProgress } from './fluencyProgress.js';
const scope = 'speaking_plan_1';

// Reuse the authenticated preference operation. Submit in order even when a
// learner moves to another lesson while a recording is being processed.
export function useFluency(uid, rpc) {
  const key = 'ls3:coach:' + uid;
  const current = useRef(null),
    queue = useRef(Promise.resolve());
  const [state, display] = useState({}),
    [error, warn] = useState(false);
  const sync = (next) => {
    const save = async () => {
      if (current.current !== next) return;
      try {
        await rpc('preference', { scope, form: next });
        if (current.current === next) {
          warn(false);
          try {
            localStorage.removeItem(key);
          } catch {
            /* private tab */
          }
        }
      } catch {
        if (current.current === next) warn(true);
      }
    };
    queue.current = queue.current.then(save, save);
  };
  function load(prefs) {
    const remote = prefs?.[scope] || {};
    if (current.current && (current.current.version || 0) >= (remote.version || 0)) return;
    let pending;
    try {
      pending = JSON.parse(localStorage.getItem(key));
    } catch {
      /* no cached results */
    }
    const resume = pending?.version > (remote.version || 0);
    current.current = resume ? pending : remote;
    display(current.current);
    if (resume) sync(current.current);
  }
  function record(event, day, date, sourceDay) {
    const prev = current.current || {};
    const next = {
      ...markProgress(prev, event, day, epoch(date), sourceDay),
      version: (prev.version || 0) + 1,
    };
    current.current = next;
    display(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* memory only */
    }
    sync(next);
  }
  return { state, record, load, error, retry: () => sync(current.current) };
}
