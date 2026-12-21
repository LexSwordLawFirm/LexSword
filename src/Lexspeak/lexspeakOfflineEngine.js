/* Browser-native speaking tools. No paid AI API or API key. */
export const DAILY_TASK_TYPES = [
  'Warm-up','Question practice','Sentence building','Everyday situation','Positive / negative',
  'Mini dialogue','Explain simply','Give reasons','Sequence events','Clarification',
  'Polite disagreement','Summarise','Role-play','Repair misunderstanding',
  'Past-present-future','Paraphrasing','Opinion','One-minute talk','Record and review','No-notes challenge'
];
const templates = [
 t=>`Speak for 30 seconds: introduce ${t} in your own words.`,
 t=>`Ask five natural questions about ${t}, then answer them aloud.`,
 t=>`Make three sentences about ${t}: positive, negative and a question.`,
 t=>`Describe a real-life situation involving ${t} in four clear sentences.`,
 t=>`Give one positive and one negative example related to ${t}.`,
 t=>`Create a six-line dialogue about ${t}. Speak both roles.`,
 t=>`Explain ${t} to a beginner using short, simple sentences.`,
 t=>`Give one example, two reasons and one result connected with ${t}.`,
 t=>`Explain ${t} using first, next, after that and finally.`,
 t=>`Ask three polite questions to clarify something about ${t}.`,
 t=>`Politely disagree with a statement about ${t} and explain why.`,
 t=>`Summarise a discussion about ${t} in three sentences.`,
 t=>`Role-play a conversation with a colleague about ${t}.`,
 t=>`Imagine someone misunderstands you about ${t}. Explain it another way.`,
 t=>`Make one past, one present and one future sentence about ${t}.`,
 t=>`Paraphrase this idea in simple English: "${t} requires clear communication."`,
 t=>`Give a one-minute opinion about why ${t} matters.`,
 t=>`Speak for one minute about ${t}, with an opening, two points and a closing.`,
 t=>`Record yourself explaining ${t}. Listen and identify one strength and one improvement.`,
 t=>`Without notes, speak for 60 seconds about ${t}.`
];
export function buildDailySpeakingTasks(topic,day=1){
 const safe=topic||"today's lesson";
 return templates.map((fn,i)=>({id:`day-${day}-task-${i+1}`,number:i+1,type:DAILY_TASK_TYPES[i],prompt:fn(safe)}));
}
export function scoreTranscript(transcript,targetText=''){
 const text=(transcript||'').trim();
 const words=text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[];
 const unique=new Set(words.map(w=>w.toLowerCase()));
 const fillers=(text.match(/\b(um|uh|erm|you know|like|actually)\b/gi)||[]).length;
 const sentences=(text.match(/[.!?]+/g)||[]).length;
 const targetWords=(targetText.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length;
 const length=Math.min(35,Math.round(words.length/Math.max(20,targetWords||35)*35));
 const variety=Math.min(25,Math.round(unique.size/Math.max(12,words.length||1)*25));
 const structure=Math.min(20,sentences*5);
 const filler=Math.max(0,20-fillers*4);
 return {wordCount:words.length,uniqueWords:unique.size,fillerCount:fillers,fluency:Math.min(100,length+variety+structure+filler)};
}
const categories = [
 ['Client Interview','A new client asks for advice after a property disagreement.','Ask what happened, clarify dates and documents, then explain the next step.'],
 ['Client Interview','A client is upset because the hearing date has changed.','Acknowledge the concern, explain the update and confirm the next action.'],
 ['Courtroom','You need to request permission to address the court.','Use a respectful opening and state your request briefly.'],
 ['Courtroom','The opposing counsel makes a point you disagree with.','Respond respectfully, identify the point of disagreement and give a reason.'],
 ['Courtroom','A witness gives an unclear answer.','Ask a short, neutral follow-up question.'],
 ['Negotiation','Two parties disagree about the proposed settlement.','Identify interests, make a practical proposal and invite a response.'],
 ['Office','A colleague needs an urgent document before a meeting.','Clarify what is needed, agree on a time and confirm delivery.'],
 ['Telephone','You are calling to confirm a client appointment.','Introduce yourself, state the purpose and confirm date and time.'],
 ['Presentation','You must explain a legal process to a non-lawyer audience.','Use simple language, signpost the stages and check understanding.'],
 ['Everyday','You need to explain a delay and apologise professionally.','Give a brief explanation, apologise and offer a solution.']
];
export function buildRoleplayScenarios(){
 const out=[];
 categories.forEach((c,i)=>{
  for(let n=1;n<=10;n++) out.push({
   id:`role-${i+1}-${n}`,category:c[0],
   title:`${c[0]} Scenario ${n}: ${c[1]}`,
   opening:n%2===0?`Good morning. Thank you for speaking with me. ${c[1]}`:`Hello. I would like to discuss this matter with you. ${c[1]}`,
   task:c[2]
  });
 });
 return out;
}
