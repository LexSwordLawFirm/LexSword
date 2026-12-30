// A role session is A or B once through the complete article dialogue.
// A cycle = A then B; three cycles = six reviewed sessions.
export const REQUIRED_CYCLES=3;
export const REQUIRED_RUNS=REQUIRED_CYCLES*2;
export const roleWordCount=text=>String(text||'').trim().split(/\s+/).filter(Boolean).length;
export const roleOf=i=>i%2?'B':'A';
export const roleForRun=ordinal=>ordinal%2?'A':'B';
export const cycleForRun=ordinal=>Math.ceil(ordinal/2);
// Safety ceiling only; live voice detection advances as soon as speech ends.
// Beginners still have enough time to read and can stop their turn manually.
export function turnWindowMs(line,day=1,speed=.9){
 const words=roleWordCount(line),band=Math.min(5,Math.max(0,Math.floor((Number(day)-1)/30)));
 const wpm=(128+band*5)*Math.max(.85,Math.min(1.12,(Number(speed)||.9)/.9));
 const commas=(String(line).match(/[,;:—]/g)||[]).length;
 const sentenceBreaks=Math.max(0,(String(line).match(/[.!?]/g)||[]).length-1);
 const ms=900+words*60000/wpm+commas*120+sentenceBreaks*180;
 return Math.max(2200,Math.round(ms/100)*100);
}
export const turnWindow=(line,speed=.9,day=1)=>turnWindowMs(line,day,speed)/1000;
export const turnMinimum=line=>Math.max(1,Math.floor(roleWordCount(line)/4));
// Minimum learner speaking window before silence detection may end a turn.
export const minimumUtteranceMs=line=>Math.max(900,turnMinimum(line)*1000);
export const minRoleSeconds=(lines,role)=>lines.reduce((sum,line,i)=>sum+(roleOf(i)===role?turnMinimum(line):0),0);
export const fullMinimum=lines=>Math.max(5,Math.ceil(lines.reduce((sum,line)=>sum+roleWordCount(line),0)/3.6));
export const fullMaximum=lines=>Math.max(60,fullMinimum(lines)*4+30);
export const minVoicedMs=line=>Math.max(220,Math.min(1200,roleWordCount(line)*115));

export const ROLE_SILENCE_MS=600;
export const ROLE_SAMPLE_MS=50;
// Pure, deterministic detector; count voiced samples, not wall-clock gaps
// (when a tab stalls the missing samples cannot be credited as speech).
export function createRoleTurnDetector(line){
 const required=minVoicedMs(line);
 let voicedMs=0,lastVoice=0,samples=0,noise=.003,streak=0;
 return {
   sample(rms,now){
     if(!Number.isFinite(rms))return false;
     samples++;
     const threshold=Math.max(.008,Math.min(.028,noise*2.6));
     if(rms>=threshold){
       streak++;if(streak>=2){voicedMs+=streak===2?ROLE_SAMPLE_MS*2:ROLE_SAMPLE_MS;lastVoice=now;}
     }else{
       streak=0;
       if(!voicedMs)noise=Math.min(.01,noise*.92+rms*.08);
     }
     return voicedMs>=required&&now-lastVoice>=ROLE_SILENCE_MS;
   },
   evidence:()=>({voicedMs,samples})
 };
}
