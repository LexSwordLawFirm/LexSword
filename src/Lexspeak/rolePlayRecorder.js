import {startAudio} from './audioSession.js';
import {playBrowserVoice} from './browserVoice.js';
// Reuse a media element primed from the user's mic-button gesture, which
// helps mobile browsers that restrict autoplay to a previously used element.
export function primeRolePlayback(){
 const a=new Audio(),bytes=new Uint8Array(44+800),v=new DataView(bytes.buffer);
 const ascii=(offset,text)=>{for(let i=0;i<text.length;i++)bytes[offset+i]=text.charCodeAt(i);};
 ascii(0,'RIFF');v.setUint32(4,bytes.length-8,true);ascii(8,'WAVE');ascii(12,'fmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);
 v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,'data');v.setUint32(40,800,true);
 let binary='';for(const b of bytes)binary+=String.fromCharCode(b);
 a.src='data:audio/wav;base64,'+btoa(binary);a.play()?.catch(()=>{});
 return a;
}
const formats=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'];
// Open one microphone stream at session start; record only the learner's turns.
export async function openRoleMic(){
 if(!globalThis.navigator?.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)
   throw Error('মাইক্রোফোনের জন্য HTTPS এবং সমর্থিত ব্রাউজার প্রয়োজন।');
 return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
}
export function recordRoleSegment(stream){
 const fmt=formats.find(x=>MediaRecorder.isTypeSupported?.(x));
 const rec=fmt?new MediaRecorder(stream,{mimeType:fmt}):new MediaRecorder(stream);
 const chunks=[];let resolve,reject,closed=false;
 const result=new Promise((yes,no)=>{resolve=yes;reject=no;});
 // A cancellation before the caller awaits the result must not reject unhandled.
 result.catch(()=>{});
 const stop=()=>{
   if(closed)return;try{if(rec.state!=='inactive')rec.stop();}catch(e){closed=true;reject(e);}
 };
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 rec.onerror=()=>{if(!closed){closed=true;reject(Error('রেকর্ডিং ব্যর্থ হয়েছে।'));}};
 rec.onstop=()=>{if(closed)return;closed=true;const blob=new Blob(chunks,{type:rec.mimeType||chunks[0]?.type||'audio/webm'});blob.size?resolve(blob):reject(Error('রেকর্ড পাওয়া যায়নি।'));};
 rec.start(200);
 return {finish(){stop();return result;},cancel(){if(closed)return;closed=true;rec.onstop=rec.ondataavailable=rec.onerror=null;try{if(rec.state!=='inactive')rec.stop();}catch{}reject(Error('cancelled'));}};
}
export async function inspectRoleSegment(blob){
 const AC=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!AC)throw Error('এই ব্রাউজারে অডিও যাচাই সম্ভব নয়।');
 const decoded=await new AC(1,1,16000).decodeAudioData(await blob.arrayBuffer());
 const audio=decoded.getChannelData(0),frame=Math.max(1,Math.round(decoded.sampleRate*.05));
 let voicedFrames=0;
 for(let i=0;i<audio.length;i+=frame){
   let energy=0,end=Math.min(i+frame,audio.length);
   for(let j=i;j<end;j++)energy+=audio[j]*audio[j];
   if(Math.sqrt(energy/(end-i))>=.004)voicedFrames++;
 }
 return {durationMs:Math.round(decoded.duration*1000),voicedMs:voicedFrames*50};
}
// Playback is a single end-to-end conversation playlist. AI/custom voice
// blobs are the exact clips that played. Device TTS exposes no PCM stream;
// that exceptional turn is re-spoken by the device during replay.
export function replayRoleConversation({segments,onIndex,done,failed,interrupted}){
 let alive=true,position=0,player=new Audio(),url=null,stopDevice,release,timer;
 function clear(){
   clearTimeout(timer);stopDevice?.();stopDevice=null;
   player.onended=player.onerror=null;
   try{player.pause();player.removeAttribute('src');player.load();}catch{}
   if(url){URL.revokeObjectURL(url);url=null;}
 }
 function finish(cb){if(!alive)return;alive=false;release?.();clear();cb?.();}
 function next(){
   if(!alive)return;
   clear();
   if(position>=segments.length){finish(done);return;}
   const s=segments[position];onIndex?.(position);
   const proceed=()=>{if(!alive)return;position++;timer=setTimeout(next,180);};
   if(s.device){stopDevice=playBrowserVoice(s.text,s.rate,proceed,()=>finish(failed));return;}
   if(!s.blob?.size){finish(failed);return;}
   url=URL.createObjectURL(s.blob);player.src=url;player.defaultPlaybackRate=player.playbackRate=s.rate||1;player.preservesPitch=true;
   player.onended=proceed;player.onerror=()=>finish(failed);
   player.play()?.catch(()=>finish(failed));
 }
 const cancel=()=>finish(interrupted);
 release=startAudio(cancel);next();return cancel;
}
