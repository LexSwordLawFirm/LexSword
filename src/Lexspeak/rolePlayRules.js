// Timed practice is based on the number of words in the displayed line.
// Audio presence is checked separately; timing alone does not prove accuracy.
export const roleWordCount = text=>String(text||'').trim().split(/\s+/).filter(Boolean).length;
export const roleOf = i=>i%2?'B':'A';
export const turnWindow = (line,speed=.9)=>Math.max(4,Math.ceil(roleWordCount(line)*.58*Math.max(.85,.9/(Number(speed)||.9))+2));
export const turnMinimum = line=>Math.max(1,Math.floor(roleWordCount(line)/4));
export const fullMinimum = lines=>Math.max(5,Math.ceil(lines.reduce((sum,line)=>sum+roleWordCount(line),0)/3.6));
export const fullMaximum = lines=>Math.max(60,fullMinimum(lines)*4+30);
export const minRoleSeconds=(lines,role)=>lines.reduce((sum,line,i)=>sum+(roleOf(i)===role?turnMinimum(line):0),0);
