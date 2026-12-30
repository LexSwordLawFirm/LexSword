// A role session is A or B once through the complete article dialogue.
// A cycle = A then B; three cycles = six reviewed sessions.
export const REQUIRED_CYCLES=3;
export const REQUIRED_RUNS=REQUIRED_CYCLES*2;
export const roleWordCount=text=>String(text||'').trim().split(/\s+/).filter(Boolean).length;
export const roleOf=i=>i%2?'B':'A';
export const roleForRun=ordinal=>ordinal%2?'A':'B';
export const cycleForRun=ordinal=>Math.ceil(ordinal/2);
// Fixed, deterministic reading window, not speech recognition. Beginners get
// a slightly slower natural pace; later bands approach conversational speed.
// 0.45 s to take a breath, plus small punctuation allowance.
export function turnWindowMs(line,day=1,speed=.9){
 const words=roleWordCount(line),band=Math.min(5,Math.max(0,Math.floor((Number(day)-1)/30)));
 const wpm=(128+band*5)*Math.max(.85,Math.min(1.12,(Number(speed)||.9)/.9));
 const commas=(String(line).match(/[,;:—]/g)||[]).length;
 const sentenceBreaks=Math.max(0,(String(line).match(/[.!?]/g)||[]).length-1);
 const ms=450+words*60000/wpm+commas*100+sentenceBreaks*160;
 return Math.max(1500,Math.round(ms/100)*100);
}
export const turnWindow=(line,speed=.9,day=1)=>turnWindowMs(line,day,speed)/1000;
export const turnMinimum=line=>Math.max(1,Math.floor(roleWordCount(line)/4));
export const minRoleSeconds=(lines,role)=>lines.reduce((sum,line,i)=>sum+(roleOf(i)===role?turnMinimum(line):0),0);
export const fullMinimum=lines=>Math.max(5,Math.ceil(lines.reduce((sum,line)=>sum+roleWordCount(line),0)/3.6));
export const fullMaximum=lines=>Math.max(60,fullMinimum(lines)*4+30);
export const minVoicedMs=line=>Math.max(220,Math.min(1200,roleWordCount(line)*115));
