// Decode in memory. The server verifies a reduced mono copy, never stores PCM.
// Native blobs stay on this device, with optional local storage for the last 12 clips.
export async function audioEvidence(blob) {
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Context) throw new Error('decode');
  const ctx = new Context(1, 1, 8000);
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  const samples = decoded.getChannelData(0);
  if (samples.length > 1440000 || samples.length < 2400) throw new Error('length');
  const output = new Uint8Array(samples.length);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  if (peak < 0.012) throw new Error('silent');
  const mult = Math.min(6, 0.87 / peak);
  for (let i = 0; i < samples.length; i++)
    output[i] = Math.min(255, Math.max(0, 128 + Math.round(samples[i] * mult * 127)));
  let binary = '';
  for (let k = 0; k < output.length; k += 12000)
    binary += String.fromCharCode(...output.subarray(k, k + 12000));
  return btoa(binary);
}
export async function localClips(uid, action = 'read', clip) {
  if (!uid) throw new Error('Account required');
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('lexspeak-local-records', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('samples');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('samples', action === 'read' ? 'readonly' : 'readwrite');
      const store = tx.objectStore('samples'),
        req = store.get(uid);
      let rows = [];
      req.onsuccess = () => {
        rows = req.result || [];
        if (action === 'keep') {
          rows = [clip, ...rows].slice(0, 12);
          store.put(rows, uid);
        }
        if (action === 'clear') {
          rows = [];
          store.delete(uid);
        }
      };
      tx.oncomplete = () => resolve(rows);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
