// Ten progressive bands, from 1 minute on day 1 to 10 minutes on day 163.
export const studioMinutes = (day) => Math.max(1, Math.min(10, Math.ceil(Number(day) / 18)));
export const studioSeconds = (day) => studioMinutes(day) * 60;
export const studioClock = (seconds) => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');

// Decode actual audio and send a reduced 2 kHz unsigned mono evidence copy.
export async function inspectStudioClip(blob) {
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Context) throw new Error('এই ব্রাউজারে রেকর্ড যাচাই সম্ভব নয়।');
  const audio = await new Context(1, 1, 8000).decodeAudioData(await blob.arrayBuffer());
  const samples = audio.getChannelData(0);
  const chunk = Math.max(1, Math.floor(audio.sampleRate / 10));
  let voiced = 0, blocks = 0;
  for (let i=0; i<samples.length; i+=chunk) {
    let power=0;
    const end=Math.min(i+chunk,samples.length);
    for(let j=i;j<end;j++) power+=samples[j]*samples[j];
    if(Math.sqrt(power/(end-i)) >= .004) voiced++;
    blocks++;
  }
  if (!blocks || voiced / blocks < .35) throw new Error('রেকর্ডে পর্যাপ্ত শব্দ পাওয়া যায়নি। স্বাভাবিক কণ্ঠে আবার বলুন।');
  const output=new Uint8Array(Math.floor(samples.length/4));
  for(let i=0;i<output.length;i++){
    const j=i*4;
    const v=(samples[j]+samples[j+1]+samples[j+2]+samples[j+3])/4;
    output[i]=Math.max(0,Math.min(255,128+Math.round(v*127)));
  }
  let binary='';
  for(let i=0;i<output.length;i+=12000) binary+=String.fromCharCode(...output.subarray(i,i+12000));
  return {seconds:Math.floor(output.length/2000),pcm:btoa(binary)};
}
