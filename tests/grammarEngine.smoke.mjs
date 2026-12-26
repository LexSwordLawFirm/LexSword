import { inspectGrammar, applyGrammarSuggestion } from '../src/Lexspeak/grammarEngine.js';
const cases = [
 ['What make getting along best?', 'makes'],
 ['What make you happy?', 'makes'],
 ['She go to school.', 'goes'],
 ['My teacher teach English.', 'teaches'],
 ['They goes to work.', 'go'],
 ['I can speaks English.', 'speak'],
 ['I have went home.', 'gone'],
 ['He dont know.', "don't"],
 ['I am at the city.', 'in'],
 ['I recieved your message.', 'received'],
 ['She is definately right.', 'definitely'],
 ['What make getting along best?', 'makes'],
 ['This is definately wrong.', 'definitely'],
 ['She have a car.', 'has'],
 ['People is waiting.', 'are'],
 ['Which option work best?', 'works'],
];
let failed=0;
for (const [input, expected] of cases) {
 const issues=inspectGrammar(input);
 const found=issues.some(x=>x.replacement.toLowerCase().includes(expected.toLowerCase()));
 console.log(found?'PASS':'FAIL',input,'=>',issues.map(x=>x.replacement).join(' | '));
 if(!found) failed++;
}
if(failed) process.exit(1);
