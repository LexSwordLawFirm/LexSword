import {GrammarField} from "./GrammarField";
import { dailyMaterial } from './dailyMaterial';
import { useSituationAudio } from './situationAudio';
import { LessonGuide } from "./LearningGuide";
import React, { useState, useEffect, useRef } from 'react';
import { Check, Lock, Volume2, ChevronRight } from 'lucide-react';
import TeachingLesson, { Profile, Rhythm, Hear } from './TeachingLesson';
import {
  EDITION,
  getTeachingLesson,
  recallSet,
  choiceSet,
  dailyQuiz,
  masterySet,
  lessonAt,
} from './lexspeakTeachingContent';
import { SpokenTest, ExtraGap } from './SpeakingWorkshop';
import FinalStudio from './FinalStudio';
import { DailyPatternPanel, DailyPatternPractice } from './DailyPatternPractice';
import { assess } from './fluencyProgress';
import AppliedEnglish from './AppliedEnglish';
import VoiceAnswer from './VoiceAnswer';
import ContextVocabulary from './ContextVocabulary';
import { StorySection } from './OralChunkPractice';
import { articleParts, vocabularyDay } from './contextVocabulary';
import { storyQuestionBank, recallWithIntervals } from './lessonStoryContent';
import './modernLesson.css';
import DailyRecallCards from './DailyRecallCards';
import PatternShadowing, {StepCompletionChecklist} from './PatternShadowing';
import { stopAudio } from './audioSession';
import {FocusBlock,FocusItems,FocusedPatternStudy,studyComplete} from './FocusedLesson';
import {practicePatterns} from './patternPractice';
import { normal, recallFor, reviewFor } from './lexspeakCurriculum';
import { inspectStudioClip } from './studioRules';

// Keep the core lesson visible if supplementary content cannot render.
class ReadListenBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('LexSpeak read/listen section:', error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="ls-error-box" role="alert">
      এই অংশটি লোড হয়নি। মূল পাঠ পড়তে ও শুনতে পারবেন।
      <button type="button" className="ls-secondary" onClick={() => this.setState({ failed: false })}>আবার চেষ্টা করুন</button>
    </div>;
  }
}

const bnRecall = n => String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const labels = ['পড়ুন, শুনুন ও বলুন', 'রিকল', 'শ্যাডোয়িং', 'শূন্যস্থান', 'বাক্য বাছুন', 'বাক্য তৈরি ও ফ্ল্যাশকার্ড', 'কুইজ', 'স্টুডিও'];
const navLabels=['পাঠ','রিকল','শ্যাডোয়িং','শূন্যস্থান','বাক্য বাছুন','ফ্ল্যাশকার্ড','কুইজ','স্টুডিও'];
const dictionary = 'abcdefghijklmnopqrstuvwxyz'.split('');
const letterNames =
  'এ বি সি ডি ই এফ জি এইচ আই জে কে এল এম এন ও পি কিউ আর এস টি ইউ ভি ডাবলিউ এক্স ওয়াই জেড'.split(' ');
const count = (t) =>
  normal(t)
    .split(' ')
    .filter((w) => /[a-z]/.test(w)).length;
const heard = (s, target) => normal(s) === normal(target);
// Only affirmative markers at actual row indices may count as finished clips.
const completed = (v) => v === true || v === 1 || v === 'true' || v === '1';
function listenFlags(values, rows) {
  const flags = {};
  rows.forEach((_, i) => {
    const v = values?.[i];
    if (
      completed(v) ||
      completed(v?.heard) ||
      completed(v?.listened) ||
      (Number.isSafeInteger(v?.listenCount) && v.listenCount > 0)
    )
      flags[i] = true;
  });
  return flags;
}
const shadowDone = (item, row) =>
  Number(item?.listenCount) >= 6 &&
  Number(item?.recordCount) >= 6 &&
  item?.writingDone &&
  ['typed', 'playback', 'voice'].includes(item?.via) &&
  heard(item.text || '', row.en);
const warn = 'text-rose-800 mt-2';
function WordDiff({ text, model }) {
  const a = normal(text).split(' '),
    b = normal(model).split(' ');
  const n = b.findIndex((w, i) => w !== a[i]);
  return (
    <p className={warn}>
      {n < 0
        ? 'শেষে বাড়তি শব্দ আছে।'
        : n +
          1 +
          ' নম্বর শব্দটি দেখুন। ' +
          (a[n] ? '“' + a[n] + '” এর জায়গায় ' : 'এখানে ') +
          '“' +
          b[n] +
          '” লিখুন।'}
    </p>
  );
}
function PreviousDayWarmup({ day, speak, onComplete, material = [], materialReady = true, materialError = '' }) {
  const previousDay = day - 1;
  const previous = lessonAt(previousDay);
  const previousStory = vocabularyDay(previousDay);
  const previousChunks = previousStory?.items || [];
  if (!previous) return null;
  return (
    <section className="ls-exercise-card space-y-4" aria-label="আগের দিনের পাঠ পুনরালোচনা">
      <div>
        <p className="text-sm font-semibold text-emerald-700">প্রথম অংশ · আগের দিনের পাঠ</p>
        <h3 className="text-lg font-bold">দিন {previousDay} · {previous.title}</h3>
        <p>আজকের রিকল শুরু করার আগে গতকাল শেখা সব প্যাটার্ন, শব্দ, চাংক ও বাক্য আবার পড়ুন এবং অডিও শুনুন। প্রতিটি বাক্যের সঙ্গে বাংলা অর্থ মিলিয়ে নিন।</p>
      </div>
      {previousStory && <details className="m4-panel recall-reveal"><summary><b>গতকালের মূল গল্প · {previousStory.articleTitle || previousStory.title}</b><span className="recall-hint">গল্পটি আবার পড়ুন</span></summary><div className="recall-reveal-body">{articleParts(previousStory).map((section,i)=><StorySection key={i} lesson={previousStory} section={section}/>)}</div></details>}
      <div className="space-y-2">
        <h4 className="font-semibold">গতকালের মূল প্যাটার্ন</h4>
        {(previous.patterns || []).map((pattern, i) => (
          <details className="m4-panel recall-reveal" key={pattern}>
            <summary><b lang="en">{pattern}</b><span className="recall-hint">আগে মনে করুন · মনে না পড়লে খুলুন</span></summary>
            <div className="recall-reveal-body">
              {previous.patternExplanations?.[i] && <p>{previous.patternExplanations[i]}</p>}
            </div>
          </details>
        ))}
      </div>
      <div className="space-y-2">
        <h4 className="font-semibold">গতকালের আর্টিকেলের চাংক · {bnRecall(previousChunks.length)}টি</h4>
        <details className="m4-panel recall-reveal">
          <summary><b>বাংলা দেখে গতকালের চাংক মনে করুন</b><span className="recall-hint">মুখে বলুন · তারপর উত্তর খুলুন</span></summary>
          <div className="recall-reveal-body space-y-2">
            {previousChunks.map((item,i)=><details className="m4-panel recall-reveal" key={i}>
              <summary><b>{item.meaning}</b><span className="recall-hint">ইংরেজি মনে করুন</span></summary>
              <div className="recall-reveal-body space-y-2">
                <b lang="en">{item.word}</b>
                <Hear text={item.standalone?item.example:item.word} speak={speak}>চাংক শুনুন</Hear>
                {!item.standalone&&<Hear text={item.example} speak={speak}>উদাহরণ শুনুন</Hear>}
                <p lang="en">{item.example}</p><p>{item.translation}</p>
              </div>
            </details>)}
          </div>
        </details>
      </div>
      <div className="space-y-2">
        <h4 className="font-semibold">গতকালের মূল প্যাটার্নের বাক্য · {previous.rows.length}টি</h4>
        {previous.rows.map((row, i) => (
          <details className="m4-panel recall-reveal" key={row.en || i}>
            <summary>
              <span><b>{row.meaning}</b></span>
              <span className="recall-hint">ইংরেজি শব্দ মনে করুন · উত্তর দেখুন</span>
            </summary>
            <div className="recall-reveal-body space-y-2">
              <b lang="en">{row.word}</b>
              <Hear text={row.word} speak={speak}>শব্দ শুনুন</Hear>
              <p lang="en">{row.en}</p>
              <p className="text-sm">{row.bn}</p>
              <Hear text={row.en} speak={speak}>সম্পূর্ণ বাক্য শুনুন</Hear>
            </div>
          </details>
        ))}
      </div>
      <div className="space-y-2">
        <h4 className="font-semibold">গতকালের অতিরিক্ত প্যাটার্ন, উদাহরণ ও Chunk</h4>
        <details className="m4-panel recall-reveal">
          <summary><b>অতিরিক্ত প্যাটার্ন, উদাহরণ ও Chunk</b><span className="recall-hint">আগে মনে করুন · খুলে দেখুন</span></summary>
          <div className="recall-reveal-body">
            <ReadListenBoundary key={'previous-patterns-' + previousDay}>
              <DailyPatternPractice day={previousDay} step={7} speak={speak} compact material={material} />
            </ReadListenBoundary>
          </div>
        </details>
        <details className="m4-panel recall-reveal">
          <summary><b>শব্দ ও ছোট Chunk অনুশীলন</b><span className="recall-hint">আগে মনে করুন · খুলে দেখুন</span></summary>
          <div className="recall-reveal-body">
            <ReadListenBoundary key={'previous-words-' + previousDay}>
              <DailyPatternPractice day={previousDay} step={8} speak={speak} compact material={[]} />
            </ReadListenBoundary>
          </div>
        </details>
        {!materialReady && <p className="ls3-note">আগের দিনের পরিস্থিতির পাঠ লোড হচ্ছে…</p>}
        {materialError && <p className="ls3-note">{materialError} মূল প্যাটার্ন, শব্দ ও বাক্যগুলো নিচে রয়েছে।</p>}
      </div>
      <div className="m4-panel space-y-2">
        <b>নিজেকে যাচাই করুন</b>
        <p>প্রতিটি টগল খোলার আগে প্যাটার্ন, শব্দ ও বাক্য নিজে মনে করার চেষ্টা করুন। মনে না পড়লে খুলে উত্তর দেখুন, তারপর অডিও শুনে মিলিয়ে নিন।</p>
        <button type="button" className="ls-primary" disabled={!materialReady} onClick={onComplete} aria-label="আগের দিনের পাঠ পড়েছি ও শুনেছি; আজকের রিকল শুরু করুন">
          রিকল শুরু <ChevronRight size={16} />
        </button>
      </div>
    </section>
  );
}

function Test({ items, form, put, set, speak, feedback, focused=false, requireCorrect=false, indices }) {
  const a = form.a || {};
  // Shuffle presentation only. Draft and answer keys always keep the original indices.
  const order = React.useMemo(() => {
    const ids = indices ? [...indices] : items.map((_, i) => i);
    for (let k = ids.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [ids[k], ids[j]] = [ids[j], ids[k]];
    }
    return ids;
  }, [items,indices]);
  const renderQuestion=(i, displayed) => {
    const q = items[i];
    const selected = a[i],
      show = feedback && selected != null;
    return (
      <article key={i} className="ls-exercise-card">
        {q.source && <small className="ls-eyebrow">DAY {q.source}</small>}
        <p>
          <b>
            {displayed + 1}. {q.q}
          </b>
        </p>
        {q.audioText && (
          <button
            className="ls-secondary my-2"
            onClick={() =>
              speak(
                q.audioText,
                () => set({ ['heard' + i]: true }),
                () => set({ ['heard' + i]: false, ['retry' + i]: true }),
              )
            }
          >
            <Volume2 size={16} /> শুনুন {form['heard' + i] && '✓'}
          </button>
        )}
        {form['retry' + i] && !form['heard' + i] && <p>অডিওটি আবার চালান।</p>}
        <div className="grid sm:grid-cols-3 gap-2 mt-3">
          {q.options.map((o, j) => (
            <button
              key={j}
              disabled={!!q.audioText && form['heard' + i] !== true}
              aria-pressed={selected === j}
              className={'ls-option ' + (selected === j ? 'is-selected' : '')}
              onClick={() => put(i, j)}
            >
              {o}
            </button>
          ))}
        </div>
        {show && (
          <div className={selected === q.answer ? 'ls-correct-box' : 'ls-error-box'}>
            <b>{selected === q.answer ? 'অভিনন্দন, সঠিক!' : 'আবার দেখুন। সঠিক উত্তর — ' + q.options[q.answer]}</b>
            <p>{q.why}</p>
          </div>
        )}
      </article>
    );
  };
  return focused?<FocusItems items={order} namespace="question" done={i=>a[i]!=null&&(!requireCorrect||a[i]===items[i].answer)&&(!items[i].audioText||form['heard'+i]===true)} label={(_,j)=>'প্রশ্ন '+(j+1).toLocaleString('bn-BD')} render={renderQuestion}/>:order.map(renderQuestion);
}
export default function LessonStepFlow({
  lesson: l,
  entry,
  review,
  save,
  speak,
  refresh,
  initialStep,
  edition,
  today,
  coach,
  frontier,
  practice,
  mastery,
  uid,
  speed,
}) {
  const scope = entry.scope,
    day = l.day,
    n = entry.n;
  const [step, go] = useState(review ? 0 : (initialStep ?? (n === 8 ? 0 : n)));
  const [gate, status] = useState(null);
  const [vocabGate, setVocabGate] = useState(null);
  const [patternGate, setPatternGate] = useState(null);
  const [studio, setStudio] = useState(null);
  const anchor = useRef(null);
  const vocabAnchor = useRef(null), patternAnchor = useRef(null), mainAnchor = useRef(null), studioAnchor = useRef(null);
  const [forms, update] = useState(entry.forms || {}),
    [busy, wait] = useState(false),
    [notice, notify] = useState(''),
    [score, result] = useState(null);
  const panel = useRef(),
    latest = useRef(forms),
    at = useRef(step),
    live = useRef(true);
  at.current = step;
  const dailyRecall = !review && step===1;
  const firstRecall = dailyRecall && day===1;
  const recallDraft = form => {
    if(!dailyRecall || form?.recallSource===day-1)return form||{};
    const next={...(form||{}),a:{},priorDayReviewed:false,recallSource:day-1};
    for(const key of Object.keys(next)) if(/^(heard|retry)\d+$/.test(key))delete next[key];
    return next;
  };
  const current = review || step === n,
    f = recallDraft(forms[step]),
    rows = l.rows,
    learning = !review && step === 0,
    a = learning ? listenFlags(f.a, rows) : f.a || {};
  const sourceDay = review ? review.days[review.days.length - 1] : day;
  const course = React.useMemo(() => getTeachingLesson(sourceDay), [sourceDay]);
  const [materialState,setMaterialState]=useState({day:null,data:null,error:''});
  const [materialRetry,retryMaterial]=useState(0);
  const materialApi=useRef(mastery);materialApi.current=mastery;
  useEffect(()=>{
    if(review)return;
    let live=true;
    setMaterialState({day:sourceDay,data:null,error:''});
    materialApi.current(String(sourceDay),0,{dailyMaterial:true}).then(data=>{
      if(!live)return;
      if(Number(data?.day)!==sourceDay||!Array.isArray(data.scenes)||data.scenes.length!==3)throw Error('Incomplete lesson material');
      setMaterialState({day:sourceDay,data,error:''});
    }).catch(()=>{if(live)setMaterialState({day:sourceDay,data:null,error:'পরিস্থিতির পূর্ণ পাঠ লোড হয়নি।'})});
    return ()=>{live=false};
  },[sourceDay,!!review,materialRetry]);
  const [previousMaterialState,setPreviousMaterialState]=useState({day:null,data:null,error:''});
  useEffect(()=>{
    if(review || step!==1 || day<=1) return;
    let live=true;
    const previousDay=day-1;
    setPreviousMaterialState({day:previousDay,data:null,error:''});
    materialApi.current(String(previousDay),0,{dailyMaterial:true}).then(data=>{
      if(!live)return;
      if(Number(data?.day)!==previousDay||!Array.isArray(data.scenes)||data.scenes.length!==3) throw Error('Incomplete previous lesson material');
      setPreviousMaterialState({day:previousDay,data,error:''});
    }).catch(()=>{
      if(live)setPreviousMaterialState({day:previousDay,data:null,error:'আগের দিনের পরিস্থিতির অংশটি এখন লোড করা যায়নি।'});
    });
    return ()=>{live=false;};
  },[day,step,!!review,materialRetry]);
  const material=React.useMemo(()=>review?[]:dailyMaterial(sourceDay,materialState.day===sourceDay?materialState.data:null),[sourceDay,materialState,!!review]);
  const previousMaterial=React.useMemo(()=>day<=1?[]:dailyMaterial(day-1,previousMaterialState.day===day-1?previousMaterialState.data:null),[day,previousMaterialState]);
  const previousMaterialReady=day<=1 || previousMaterialState.day===day-1;
  const previousMaterialError=previousMaterialState.day===day-1?previousMaterialState.error:'';
  const situationAudio=useSituationAudio(sourceDay,speed);
  const sceneSpeak=(text,done,failed,rate)=>(!situationAudio.ready || situationAudio.has(text)) ? situationAudio.play(text,done,rate,failed) : speak(text,done,failed,rate,true);

  const track = (event) => coach.record(event, Math.max(frontier, sourceDay), today, sourceDay);
  const onClip = (clip) => {
    if (clip.seconds > 0) track({ seconds: clip.seconds, best: clip.seconds });
  };
  const ctx = {
    day: sourceDay,
    l: review ? lessonAt(sourceDay) : l,
    course,
    material, materialState, retryMaterial:()=>retryMaterial(v=>v+1), sceneSpeak,
    plan: course.plan,
    session: coach.state.days?.[sourceDay] || {},
    speak,
    track,
    onClip,
    today,
    state: coach.state,
  };
  // Never reinterpret saved numeric options using a different question order.
  const upgraded = f.edition === EDITION || (!f.edition && edition === EDITION && Object.keys(forms[step] || {}).length === 0);
  // Do not reinterpret an older student's existing numeric answers. New
  // attempts (including retries) use the article-aligned content.
  const storyBank = !review && (f.storyBank === 1 || (!f.storyBank && !Object.keys(f.a || {}).length));
  const questions = React.useMemo(() => {
    if (review) return upgraded ? masterySet(review.days, review.type) : reviewFor(review.days, review.type);
    if (firstRecall) return null;
    const bank = step === 1 ? (upgraded ? recallSet(day) : recallFor(day)) : step === 4 ? (upgraded ? choiceSet(day) : l.choices) : step === 6 ? (upgraded ? dailyQuiz(day) : l.quiz) : null;
    if(dailyRecall) return recallWithIntervals(bank,day,lessonAt(day-1));
    return bank && storyBank ? storyQuestionBank(bank, day, step, l) : bank;
  }, [upgraded, day, step, review, l.choices, l.quiz, storyBank, dailyRecall, firstRecall]);
  const recallIndices=React.useMemo(()=>dailyRecall&&questions?questions.flatMap((q,i)=>q.scheduledRecall?[]:[i]):undefined,[dailyRecall,questions]);
  const intervalIndices=React.useMemo(()=>dailyRecall&&questions?questions.flatMap((q,i)=>q.scheduledRecall?[i]:[]):[],[dailyRecall,questions]);
  const change = (patch) => {
    if (at.current !== step || !live.current || busy) return;
    const next = {
      ...latest.current,
      [step]: { ...recallDraft(latest.current[step]), ...patch, ...(questions && upgraded ? { edition: EDITION } : {}), ...(questions && storyBank ? {storyBank:1} : {}) },
    };
    if (learning) next[step].a = listenFlags(next[step].a, rows);
    latest.current = next;
    update(next);
    result(null);
    notify('');
    if (current) save('draft', step, next[step]);
  };
  const put = (i, v) => change({ a: { ...recallDraft(latest.current[step]).a, [i]: v } });
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      stopAudio();
    };
  }, []);
  function navigate(j) {
    if (j !== step) { status(null); setStudio(null); setVocabGate(null); setPatternGate(null); }
    stopAudio();
    go(j);
    notify('');
    result(null);
    panel.current?.scrollIntoView({ block: 'start' });
  }
  // Show the closed-book vocabulary round before the old material/answer bank.
  // Review scopes and already-completed steps retain their original behaviour.
  const vocabReady = firstRecall || !!review || !current || (vocabGate?.day === day && vocabGate?.step === step && vocabGate.ready === true);
  const complete = vocabReady && (!current || (gate?.step === step && gate.ready));
  const recallWarmupDone = step !== 1 || day <= 1 || f.priorDayReviewed === true;
  const focused=!review&&current;
  const answered=i=>a[i]!=null&&(!questions[i].audioText||f['heard'+i]===true);
  const recallQuestionsReady=firstRecall||(!dailyRecall?false:recallWarmupDone&&recallIndices.every(answered));
  const intervalReady=intervalIndices.every(answered);
  const teachingDone=learning&&studyComplete(day,{...f,a},rows);
  const ready = firstRecall ? true : questions
    ? recallWarmupDone && questions.every((q, i) => a[i] != null && (!focused || step!==4 || a[i]===q.answer) && (!q.audioText || f['heard' + i] === true))
    : step === 7
      ? studio?.stage === 5
      : step === 2
        ? patternGate?.day === day && patternGate.ready === true
        : step === 5
          ? vocabGate?.day === day && vocabGate?.step === step && vocabGate.ready === true
          : rows.every((r, i) =>
          step === 0
            ? a[i] === true && (!focused||teachingDone)
            : step === 3
              ? normal(a[i]||'') === l.fills[i].answer && (!focused||f['check'+i]===true)
              : step === 5 && a[i]?.seen && heard(a[i].text, r.en),
        );
  // Keep v3's original answer format. These fields are built only after the
  // corresponding recording and transcription tasks have passed on the server.
  const verified = (active) => {
    if (review) return active;
    if (learning) return { ...active, a: listenFlags(active.a, rows) };
    const saved = (step === 7 ? studio?.saved : gate?.saved) || {};
    if (step === 5) return { ...active, flashcardRecall: { version: 1, completed: gate?.doneCount, total: gate?.totalCount } };
    if (step === 7)
      return {
        ...active,
        rating: studio.rating,
        words: { text: saved.words, via: 'playback' },
        a: Object.fromEntries(
          ['story', 'role', 'talk'].map((name, i) => [i, { text: saved[name], via: 'playback' }]),
        ),
      };
    return active;
  };
  const submit = async () => {
    if (busy) return;
    if (!current) {
      navigate(Math.min(7, step + 1));
      return;
    }
    if (!complete || !ready) return;
    wait(true);
    try {
      const active = recallDraft(latest.current[step]);
      const payload = verified(active);
      if (learning && (rows.length !== 10 || !rows.every((_, i) => payload.a[i] === true))) {
        notify('যে বাক্যগুলোতে টিক নেই সেগুলো শেষ পর্যন্ত শুনুন।');
        return;
      }
      const res = await save('submit', step, payload);
      if (res.passed) {
        latest.current = { ...latest.current, [step]: payload };
        update(latest.current);
      }
      if (questions) {
        if (upgraded) track({ items: assess(questions, f) });
        result(res);
        panel.current?.scrollIntoView({ block: 'start' });
      } else if (step === 7) {
        if (res.passed) {
          track({
            items: ['pronunciation', 'fluency'].map((skill, i) => ({ skill, value: 20 * Number(studio.rating[i]) })),
          });
          await refresh(true);
        } else notify('দিন সম্পন্ন হয়নি। সার্ভারের যাচাই আবার পরীক্ষা করুন।');
      } else {
        if (!res.passed) { notify(!review&&step===5?'কার্ড সম্পন্ন হলেও সার্ভারের ধাপ ৬ যাচাই পাস হয়নি। চাংক বাক্য অনুশীলন ও ফ্ল্যাশকার্ডের অগ্রগতি আবার লোড করুন।':'সার্ভারের যাচাই সম্পন্ন হয়নি। নিচের বাকি কাজগুলো পরীক্ষা করে আবার সেভ করুন।'); return; }
        await refresh(false, res);
        navigate(res.n);
      }
    } catch (err) {
      notify(err.message);
    } finally {
      wait(false);
    }
  };
  const reviewName = review?.type === 'month' ? 'মাসিক' : 'সাপ্তাহিক';
  const again = () => {
    change({ a: {}, ...(!review ? {storyBank:1} : {}), ...Object.fromEntries(questions.map((q, i) => ['heard' + i, false])) });
    panel.current?.scrollIntoView({ block: 'start' });
  };
  const proceed = async () => {
    wait(true);
    try {
      await refresh(!!review, score);
      if (!review) navigate(score.n);
    } finally {
      wait(false);
    }
  };
  const appliedPractice = (review || step !== 5) && (current || (!dailyRecall && [0, 1, 7].includes(step))) && (
    <div ref={anchor} className="m4-anchor">
      {dailyRecall&&<p className="ls3-note">আলাদা নির্ধারিত বিরতির রিভিশন · রিকলের বাইরের পুরোনো নির্ধারিত কাজ ও বাকি বাধ্যতামূলক চর্চা।</p>}
      <AppliedEnglish
        key={scope + '-' + step}
        {...{ scope, step, uid, mastery, practice, speed, ctx, review, current }}
        draft={f}
        onStatus={status}
      />
    </div>
  );
  const bar = score && (
    <div className={score.passed ? 'ls-correct-box' : 'ls-error-box'}>
      <b>
        {score.score}% · {score.passed ? 'অভিনন্দন!' : 'ভুলগুলো দেখে আবার চেষ্টা করুন।'}
      </b>{' '}
      <button className="ls-secondary" disabled={busy} onClick={score.passed ? proceed : again}>
        {score.passed ? 'এগিয়ে যান' : 'আবার দিন'}
      </button>
    </div>
  );
  const jump = ref => () => (ref.current || panel.current?.querySelector('[data-focus-active=yes]') || vocabAnchor.current || panel.current)?.scrollIntoView({block:'start',behavior:'smooth'});
  const bn = value => String(value).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
  const coreReady=gate?.step===step&&gate.ready===true;
  const coreDetail=gate?.step===step
    ? (gate.totalCount!=null?bn(gate.doneCount??0)+'/'+bn(gate.totalCount)+'টি চর্চা · ':'')+(gate.ready?'সার্ভারে সেভ হয়েছে।':gate.label)
    : 'চর্চা লোড করুন বা Vocabulary শেষ করে মূল চর্চা খুলুন।';
  const checks=[];
  if (!review && !firstRecall) checks.push({id:'vocab',title:step===5?'দিনের চাংক দিয়ে নিজস্ব বাক্য':vocabGate?.catchup?'দিনের প্রথম চাংক চর্চা':'চাংক পরীক্ষা',done:vocabReady,
    detail:step===5?(vocabReady?'সব চাংকের বাক্য ও রেকর্ডিং সম্পন্ন।':bn(vocabGate?.done??0)+'/'+bn(vocabGate?.total??(Number(day)===6?31:30))+'টি চাংক সম্পন্ন · দুটি বাক্য ও রেকর্ডিং আবশ্যক।'):vocabReady?'পরীক্ষার সব উত্তর সঠিক।':vocabGate?.catchup&&vocabGate?.phase==='done'?'বর্তমান ধাপের চাংক চর্চায় যান বাটন চাপুন।':vocabGate?.total?bn(vocabGate.done??0)+'/'+bn(vocabGate.total)+'টি সঠিক · বাকি প্রশ্ন শেষ করুন।':'প্রথম অনুচ্ছেদ বা এই ধাপের চাংক পরীক্ষা শেষ করুন।',go:jump(vocabAnchor)});
  checks.push({id:'core',title:dailyRecall?'নির্ধারিত বিরতির রিভিশন':!review&&step===5?'চাংক ও সব প্যাটার্নের ফ্ল্যাশকার্ড':step===2?'মূল শ্যাডোয়িং চর্চা':'বাধ্যতামূলক মূল চর্চা',done:coreReady,detail:coreDetail,go:jump(anchor)});
  if(step===2&&!review){
    checks.push({id:'patterns',title:'প্রতিটি প্যাটার্নের তিনটি বাক্য',done:ready===true,
      detail:patternGate?.total?bn(patternGate.done??0)+'/'+bn(patternGate.total)+'টি বাক্য · '+(ready?'সেভ হয়েছে।':'ধীরে শুনুন, ছন্দে বলুন ও রেকর্ড শুনে সেভ করুন।'):'প্যাটার্ন চর্চা লোড করুন।',go:jump(patternAnchor)});
  }else if(questions){
    const answeredCount=questions.filter((q,i)=>a[i]!=null&&(!focused||step!==4||a[i]===q.answer)&&(!q.audioText||f['heard'+i]===true)).length;
    if(step===1&&day>1&&!review)checks.push({id:'warmup',title:'আগের দিনের পাঠ পুনরালোচনা',done:recallWarmupDone,detail:recallWarmupDone?'সম্পন্ন।':'গতকালের পাঠ পড়ে ও শুনে নিশ্চিত করুন।',go:jump(mainAnchor)});
    checks.push({id:'main',title:dailyRecall?'গতকালের রিকল প্রশ্ন':'মূল প্রশ্নের উত্তর',done:dailyRecall?recallQuestionsReady:ready===true,detail:dailyRecall?bn(recallIndices.filter(answered).length)+'/'+bn(recallIndices.length)+'টি উত্তর':bn(answeredCount)+'/'+bn(questions.length)+'টি উত্তর ও প্রয়োজনীয় অডিও সম্পন্ন।',go:jump(mainAnchor)});
    if(intervalIndices.length)checks.push({id:'interval',title:'নির্ধারিত বিরতির প্রশ্ন',done:intervalReady,detail:bn(intervalIndices.filter(answered).length)+'/'+bn(intervalIndices.length)+'টি উত্তর',go:jump(anchor)});
  }else if(firstRecall){
    checks.push({id:'dayOne',title:'প্রথম দিন · আগের পাঠ নেই',done:true,detail:'রিকল পরীক্ষা প্রয়োজন নেই।'});
  }else if(step===7){
    checks.push({id:'studio',title:'স্টুডিওর পাঁচটি কাজ',done:ready===true,detail:bn(studio?.stage??0)+'/৫ · বক্তব্য, স্বমূল্যায়ন ও তিনটি রোল-প্লে চর্চা।',go:jump(studioAnchor)});
  }else if(step===5){
    checks.push({id:'main',title:'চাংক দিয়ে বাক্য তৈরি ও রেকর্ড',done:vocabReady,detail:bn(vocabGate?.done??0)+'/'+bn(vocabGate?.total??(Number(day)===6?31:30))+'টি সম্পন্ন · প্রতি চেষ্টায় দুটি বাক্য ও রেকর্ডিং আবশ্যক।',go:jump(vocabAnchor)});
  }else{
    const doneCount=rows.filter((r,i)=>step===0 ? a[i]===true : step===3 ? normal(a[i]||'')===l.fills[i].answer&&(!focused||f['check'+i]===true) : step===5 && a[i]?.seen && heard(a[i].text,r.en)).length;
    checks.push({id:'main',title:step===0?'আজকের প্যাটার্ন ও মূল বাক্য':'শূন্যস্থান পূরণ',done:ready===true,detail:step===0?bn(practicePatterns(day).filter(p=>f.patternStudy?.[p.id]===true).length)+'/'+bn(practicePatterns(day).length)+'টি প্যাটার্ন · '+bn(doneCount)+'/'+bn(rows.length)+'টি মূল বাক্য':bn(doneCount)+'/'+bn(rows.length)+'টি সম্পন্ন।',go:jump(mainAnchor)});
  }
  const renderRequiredRow=({row:r,index:i})=>(
                      <div className="ls3-line" key={i}>
                        <div>
                          <b>{r.en}</b>
                          <p>{r.bn}</p>
                          <button className="ls3-word" onClick={() => speak(r.word)}>
                            <Volume2 size={14} />
                            {r.word} · {r.meaning}
                          </button>
                          {day === 1 && (
                            <button
                              className="ls-secondary ls-spell"
                              onClick={() => speak(r.word.toUpperCase().split('').join(', '))}
                            >
                              বানান
                            </button>
                          )}
                        </div>
                        <div>
                          <button
                            aria-label={'Listen ' + r.en}
                            className={'ls-secondary ' + (a[i] ? 'bg-emerald-50' : '')}
                            onClick={() =>
                              speak(
                                r.en,
                                () => put(i, true),
                                () => notify('অডিও চালানো যায়নি। আবার চেষ্টা করুন।'),
                              )
                            }
                          >
                            {a[i] ? <Check size={18} /> : <Volume2 size={18} />}
                            শুনুন
                          </button>
                        </div>
                      </div>

  );
  const mainBody=<>
{firstRecall ? <p className="ls3-note">প্রথম দিন · আগের পাঠ নেই। রিকল প্রয়োজন নেই।</p> : questions && (step !== 1 || day === 1 || f.priorDayReviewed) ? (
            <Test
              items={questions}
              indices={recallIndices}
              form={f}
              put={put}
              set={change}
              speak={speak}
              feedback={!!score || (!review && step === 4) || !current}
              focused={focused}
              requireCorrect={focused&&step===4}
            />
          ) : questions ? (
            <p className="ls3-note">আগের দিনের পাঠ পড়া ও শোনা শেষ হলে আজকের রিকল প্রশ্নগুলো খুলবে।</p>
          ) : step === 0 ? (
            <>
              {day === 1 && (
                <div className="ls-exercise-card">
                  <h3>
                    <b>ইংরেজির ২৬টি অক্ষর</b>
                  </h3>
                  <p>
                    বড় ও ছোট হাতের অক্ষর মিলিয়ে শুনুন। A, E, I, O, U সাধারণত স্বরবর্ণ। অক্ষরের নাম আর শব্দের ভেতরে তার
                    ধ্বনি আলাদা হতে পারে।
                  </p>
                  <div className="ls-alphabet grid grid-cols-5 sm:grid-cols-9 mt-3 gap-1">
                    {dictionary.map((x, i) => (
                      <button
                        key={x}
                        className="p-2 border rounded-lg bg-white"
                        onClick={() => speak(x.toUpperCase())}
                      >
                        {x.toUpperCase()}
                        {x}
                        <small className="block">{letterNames[i]}</small>
                      </button>
                    ))}
                  </div>
                  <p className="mt-3">B + A + G → bag · ব্যাগ। এবার শব্দটি শুনুন, বানান বলুন।</p>
                </div>
              )}
              {l.custom && <div className="ls-explanation-box">{l.rule}</div>}
              {focused?<FocusedPatternStudy {...{day,rows,form:f,flags:a,change,renderRequiredRow,speak,notify}}/>:<ReadListenBoundary key={scope+"-daily-patterns"}><DailyPatternPanel day={day} speak={speak} material={material} sceneSpeak={sceneSpeak} requiredRows={rows} renderRequiredRow={renderRequiredRow}/></ReadListenBoundary>}
              <p className="ls3-note">
                {rows.filter((_, i) => a[i] === true).length}/{rows.length}টি বাক্য সম্পন্ন।
              </p>
            </>
          ) : step === 2 ? (
            !current?<PatternShadowing day={day} speak={speak} sceneSpeak={sceneSpeak} current={false}/>:null
          ) : step === 3 ? (
            <FocusItems items={rows} namespace="gap" review={!focused} done={(_,i)=>normal(a[i]||'')===l.fills[i].answer&&f['check'+i]===true} label={(_,i)=>'শূন্যস্থান '+(i+1).toLocaleString('bn-BD')} render={(r, i) => (
              <article key={i} className="ls-exercise-card">
                <div>
                  <b>
                    {i + 1}. {l.fills[i].prompt}
                  </b>
                  <p>{r.bn}</p>
                  <GrammarField aria-label={l.fills[i].prompt}
                    className="ls-input"
                    maxLength={120}
                    value={a[i] || ''}
                    onChange={(e) => {
                      put(i, e.target.value);
                      change({ ['check' + i]: false });
                    }}
                  />
                </div>
                <button
                  className="ls-secondary mt-2"
                  disabled={!a[i]}
                  onClick={() => change({ ['check' + i]: true })}
                >
                  মিলিয়ে দেখুন
                </button>
                {f['check' + i] && (
                  <p className={normal(a[i]) === l.fills[i].answer ? 'ls-correct-box' : 'ls-error-box'}>
                    {normal(a[i]) === l.fills[i].answer ? 'সঠিক!' : 'ফাঁকে লিখুন — ' + l.fills[i].answer} · {r.en}{' '}
                    {r.hint}
                  </p>
                )}
              </article>
            )}/>
          ) : null}
  </>;
  const vocabBody=<ContextVocabulary key={uid+':'+scope+':'+step} {...{day,step,uid,speak,current}} onStatus={setVocabGate}/>;
  const intervalBody=intervalIndices.length>0?<Test items={questions} indices={intervalIndices} form={f} put={put} set={change} speak={speak} feedback={!!score||!current} focused={focused}/>:null;
  const flashcardBody=<div ref={anchor} className="m4-anchor"><DailyRecallCards key={uid+':'+scope+':recall'} {...{day,uid,current}} onStatus={status}/></div>;
  const coreBody=!review&&step===5?flashcardBody:appliedPractice;
  const warmupBody=<PreviousDayWarmup day={day} speak={speak} material={previousMaterial} materialReady={previousMaterialReady} materialError={previousMaterialError} onComplete={()=>change({priorDayReviewed:true})}/>;
  const patternBody=<PatternShadowing key={scope+':shadow'} day={day} speak={speak} sceneSpeak={sceneSpeak} onStatus={setPatternGate}/>;
  const studioBody=gate?.step===7&&(gate.ready||!current)?<FinalStudio key={scope} {...{ctx,scope,mastery,speed,current}} scenes={gate.scenes} book={gate.book} onStatus={setStudio}/>:null;
  const stages=firstRecall?[]:[{id:'vocab',title:dailyRecall?'গতকালের চাংক পরীক্ষা':step===5?'বাংলা অর্থ থেকে বাক্য তৈরি':'আজকের চাংক',done:vocabReady,ref:vocabAnchor,body:vocabBody}];
  if(step===0)stages.push({id:'main',title:'আজকের প্যাটার্ন · পড়ুন, শুনুন ও বলুন',done:ready===true,ref:mainAnchor,body:mainBody});
  if(step===1&&day>1)stages.push({id:'warmup',title:'আগের দিনের পাঠ মনে করুন',done:recallWarmupDone,ref:mainAnchor,body:warmupBody});
  if(!dailyRecall)stages.push({id:'core',title:step===0?'আজকের তিনটি পরিস্থিতির বাধ্যতামূলক চর্চা':step===2?'মূল বাক্যের শ্যাডোয়িং':step===5?'বাধ্যতামূলক ফ্ল্যাশকার্ড':'এই ধাপের মূল চর্চা',done:coreReady,ref:anchor,body:coreBody});
  if(step===2)stages.push({id:'patterns',title:'আজ শেখা প্যাটার্নের তিনটি বাক্য',done:ready===true,ref:patternAnchor,body:patternBody});
  else if(step===7)stages.push({id:'studio',title:'স্টুডিও · পাঁচটি কাজ',done:ready===true,ref:studioAnchor,body:studioBody});
  else if(step!==0&&step!==5&&!firstRecall)stages.push({id:'main',title:step===1?'রিকল প্রশ্ন':step===3?'শূন্যস্থান পূরণ':step===4?'সঠিক বাক্য নির্বাচন':'কুইজ প্রশ্ন',done:dailyRecall?recallQuestionsReady:ready===true,ref:mainAnchor,body:mainBody});
  if(dailyRecall){
    if(firstRecall)stages.push({id:'dayOne',title:'প্রথম দিন · আগের পাঠ নেই',done:true,ref:mainAnchor,body:mainBody});
    if(intervalIndices.length)stages.push({id:'interval',title:'আলাদা নির্ধারিত বিরতির প্রশ্ন',done:intervalReady,ref:anchor,body:intervalBody});
    stages.push({id:'core',title:'আলাদা নির্ধারিত বিরতির রিভিশন',done:coreReady,ref:anchor,body:coreBody});
  }
  let available=true;
  const focusedBlocks=stages.map(item=>{
    const active=available&&!item.done;
    const visible=available||item.done;
    available=available&&item.done;
    if(!visible)return null;
    return <FocusBlock key={item.id} id={item.id} title={item.title} done={item.done} active={active} sectionRef={item.id==='core'?undefined:item.ref} detail={item.id==='main'&&questions&&item.done?'উত্তর দেওয়া হয়েছে · জমা বাকি':undefined}>{item.body}</FocusBlock>;
  });
  const focusedPending=stages.filter(item=>!item.done).length;
  const sortedChecks=focused?stages.map(item=>checks.find(c=>c.id===item.id)).filter(Boolean):checks;
  return (
    <div className="ls-stepflow ls3-flow" ref={panel}>
      {!review && (
        <nav className="ls-stepper">
          {labels.map((s, i) => (
            <button
              key={s}
              title={s} aria-label={s} aria-current={i===step?'step':undefined}
              disabled={busy || i > n || !!score?.passed}
              onClick={() => navigate(i)}
              className={'ls-stepper-item ' + (i < n ? 'is-done ' : '') + (i === step ? 'is-active' : '')}
            >
              <span className="ls-stepper-icon">
                {i < n ? <Check size={15} /> : i > n ? <Lock size={14} /> : i + 1}
              </span>
              {navLabels[i]}
            </button>
          ))}
        </nav>
      )}
      {!review&&!focused&&step!==7&&step!==1&&vocabReady&&<details className="lf-extra"><summary>পাঠের তথ্য</summary><Profile ctx={ctx}/></details>}
      <section className="ls-step-panel space-y-4" key={step}>
        <h2 className="ls-step-title">{review ? reviewName + ' রিভিউ · ' + (review.beforeDay ? 'দিন ' + review.beforeDay + ' শুরুর আগে' : review.deadline) : labels[step]}</h2>
        {!review && step === 6 && day % 60 === 0 && (
          <p><b className="block">স্তর সমাপনী পরীক্ষা · আগের পাঠসহ {questions.length}টি প্রশ্ন</b></p>
        )}
        <LessonGuide step={step} review={review} day={day} />
        {!current && (
          <p className="ls-correct-box">এই ধাপটি শেষ হয়েছে। এখানে আবার চর্চা করলে আগের ফল অক্ষুণ্ণ থাকবে।</p>
        )}
        {questions && (!focused||coreReady||dailyRecall) && (
          <p className="ls3-note">
            {questions.filter((q, i) => a[i] != null).length}/{questions.length}টি উত্তর · পাস{' '}
            {review || step === 6 ? '৮০' : '১০০'}%
            {!upgraded && edition === EDITION ? ' · আগের প্রশ্নে শুরু করা সেট' : ''}
          </p>
        )}
        {focused?<fieldset disabled={busy||!!score?.passed} className="lf-stage-list min-w-0">
          {focusedBlocks}
          {focusedPending>1&&<p className="lf-remaining"><Lock size={14}/> আরও {bn(focusedPending-1)}টি অংশ বর্তমান অংশের পরে খুলবে।</p>}
        </fieldset>:<>
        {!review && <div ref={vocabAnchor} style={{scrollMarginTop:110}}><ContextVocabulary key={uid + ':' + scope + ':' + step} {...{day,step,uid,speak,current}} onStatus={setVocabGate}/></div>}
        {bar}
        {vocabReady && <fieldset disabled={busy || !!score?.passed} className="space-y-4 min-w-0">
          {!review && !current && step === 3 && <ExtraGap ctx={ctx} f={f} change={change} />}
          {!review && step > 0 && step < 7 && step !== 2 && step !== 1 && (step !== 1 || day === 1 || f.priorDayReviewed) && <ReadListenBoundary key={scope+'-patterns-'+step}><DailyPatternPractice day={day} step={step} speak={speak} material={material} sceneSpeak={sceneSpeak}/></ReadListenBoundary>}
          {!review && step === 7 && !(gate?.step === 7 && (gate.ready || !current)) && <ReadListenBoundary key={scope+"-studio-patterns"}><DailyPatternPractice day={day} step={7} speak={speak} material={material} sceneSpeak={sceneSpeak}/></ReadListenBoundary>}
          {!review && step === 5 ? flashcardBody : (review || step !== 0) && (step !== 1 || day === 1 || f.priorDayReviewed) && appliedPractice}
          {!review && step === 2 && current && <div ref={patternAnchor} style={{scrollMarginTop:110}}><PatternShadowing key={scope+':shadow'} day={day} speak={speak} sceneSpeak={sceneSpeak} onStatus={setPatternGate}/></div>}
          {!review && step === 7 && gate?.step === 7 && (gate.ready || !current) && (
            <div ref={studioAnchor} style={{scrollMarginTop:110}}><FinalStudio key={scope} {...{ ctx, scope, mastery, speed, current }} scenes={gate.scenes} book={gate.book} onStatus={setStudio} /></div>
          )}
          <div ref={mainAnchor} style={{scrollMarginTop:110}}/>
          {!review && step === 1 && day >= 2 && !f.priorDayReviewed && (
            <PreviousDayWarmup day={day} speak={speak} material={previousMaterial} materialReady={previousMaterialReady} materialError={previousMaterialError} onComplete={() => change({ priorDayReviewed: true })} />
          )}
          {mainBody}
          {dailyRecall&&intervalBody&&<details className="lf-extra"><summary>আলাদা নির্ধারিত বিরতির প্রশ্ন</summary>{intervalBody}</details>}
          {!review && step === 0 && <ReadListenBoundary key={scope + "-teaching"}><TeachingLesson ctx={ctx} /></ReadListenBoundary>}
          {!review && step === 0 && <ReadListenBoundary key={scope + "-practice"}>{appliedPractice}</ReadListenBoundary>}
          {(review || step === 6) && <SpokenTest ctx={ctx} f={f} change={change} review={review} />}
        </fieldset>}
        </>}
        {current && !score?.passed && <StepCompletionChecklist items={sortedChecks} busy={busy} notice={notice}/>}
        {!current && notice && <p role="alert" className={warn}>{notice}</p>}
        {bar ||
          (!current && step === 7 ? (
            <button className="ls-primary" onClick={() => refresh(true)}>
              কোর্সে ফিরুন
            </button>
          ) : (
            <button
              className="ls-primary"
              disabled={busy || (!!current && (!ready || !complete))}
              onClick={submit}
            >
              {busy
                ? 'সেভ হচ্ছে…'
                : !current
                  ? 'পরের ধাপ'
                  : questions
                    ? 'জমা দিন'
                    : step === 7
                      ? 'দিন সম্পন্ন করুন'
                      : 'সেভ ও পরবর্তী'}
              <ChevronRight size={16} />
            </button>
          ))}
      </section>
    </div>
  );
}
