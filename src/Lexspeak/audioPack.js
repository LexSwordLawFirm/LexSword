import packMap from './audioPackMap.json';

const packUrls = import.meta.glob('./*.json.gz', { query: '?url', import: 'default', eager: true });
const packPromises = new Map();
const objectUrls = new Map();
const MAX_OBJECT_URLS = 48;

async function readPack(filename) {
  if (packPromises.has(filename)) return packPromises.get(filename);
  const promise = (async () => {
    const url = packUrls['./' + filename];
    if (!url) throw new Error('Audio pack missing: ' + filename);
    const response = await fetch(url);
    if (!response.ok) throw new Error('Audio pack could not be loaded');
    const compressed = await response.arrayBuffer();
    if (typeof DecompressionStream === 'undefined') throw new Error('এই ব্রাউজারে compressed audio সমর্থিত নয়।');
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).json();
  })();
  packPromises.set(filename, promise);
  promise.catch(() => packPromises.delete(filename));
  return promise;
}

// Warm the compressed pack in the background when a lesson card mounts.
// This avoids making the learner wait through the first large gzip/JSON decode
// after pressing Play; the individual MP3 object URL is still created on demand.
export async function preparePackedAudio(clipKey) {
  if (!clipKey) return false;
  const filename = packMap[clipKey];
  if (!filename) return false;
  await readPack(filename);
  return true;
}

export async function getPackedAudioUrl(clipKey) {
  if (!clipKey) throw new Error('Audio reference missing');
  if (objectUrls.has(clipKey)) {
    const cached = objectUrls.get(clipKey);
    objectUrls.delete(clipKey);
    objectUrls.set(clipKey, cached);
    return cached;
  }
  const filename = packMap[clipKey];
  if (!filename) throw new Error('এই বাক্যের জন্য সংরক্ষিত অডিও পাওয়া যায়নি।');
  const pack = await readPack(filename);
  const encoded = pack[clipKey];
  if (typeof encoded !== 'string' || !encoded.length) throw new Error('Audio clip is missing from its pack');
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
  objectUrls.set(clipKey, url);
  while (objectUrls.size > MAX_OBJECT_URLS) {
    const [oldKey, oldUrl] = objectUrls.entries().next().value;
    URL.revokeObjectURL(oldUrl);
    objectUrls.delete(oldKey);
  }
  return url;
}

export function clearPackedAudioCache() {
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
  packPromises.clear();
}
