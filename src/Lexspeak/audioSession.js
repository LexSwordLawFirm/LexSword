// Only one lesson clip, replay, dictation or microphone should be active at a time.
let active;
export function stopAudio() {
  const stop = active;
  active = undefined;
  stop?.();
}
export function startAudio(stop) {
  stopAudio();
  active = stop;
  return () => {
    if (active === stop) active = undefined;
  };
}
