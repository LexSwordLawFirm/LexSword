import {GrammarField} from "./GrammarField";
import { TaskGuide } from "./LearningGuide";
import React, { useState, useRef, useEffect } from 'react';
import { Check, Volume2, Lock, ArrowRight, Play, Square, Mic, RotateCcw } from 'lucide-react';
import { stopAudio } from './audioSession';
import { normal } from './lexspeakCurriculum';
import VoiceAnswer from './VoiceAnswer';
import {
  contexts,
  bn,
  ratio,
  finals,
  marks,
  weights,
  advice,
  errors,
  makeTask,
  errorText,
  reasonFor,
} from './masteryModel';
import { useSituationAudio } from './situationAudio';
import { audioEvidence, localClips } from './recording';
import { Rhythm } from './TeachingLesson';
import { DailyPatternPractice, PatternLessonLink } from './DailyPatternPractice';
import SituationPatternLesson from './SituationPatternLesson';
import { practicePatterns } from './patternPractice';
import { sceneInstruction } from './sceneGuidance';
import './mastery.css';
import { masteryWritingCheck, writingTarget } from './writingRules';

export { contexts } from './masteryModel';
const tasks = [
  'উদাহরণের একটি অংশ বদলে নিজের কথা বলুন।',
  'একই গঠনে নতুন তথ্য দিন। তারপর পাল্টা প্রশ্ন করুন।',
  'আগের অভিজ্ঞতা বা পরের পরিকল্পনা যোগ করুন।',
  'কারণ বলুন। তারপর একই কথা অন্যভাবে বোঝান।',
  'একটি বিকল্প দিন। অন্যজন আপত্তি করলে কী বলবেন?',
  'নোট ছাড়া প্রথমে নিজের যুক্তি দিন। আপত্তির জবাব দিয়ে কথা শেষ করুন।',
];
export function Credits() {
  return (
    <details>
      <summary>শব্দার্থের উৎস</summary>
      <small>
        বাংলা শব্দার্থের নির্বাচিত ও সম্পাদিত অংশ{' '}
        <a href="https://www.npmjs.com/package/@langle/en-bn">Langle en-bn 2026.1219.0</a> থেকে নেওয়া। উৎসের কিছু
        অর্থ AI দিয়ে তৈরি। প্রসঙ্গে অর্থ বদলাতে পারে।
        <a href="https://kaikki.org/dictionary/English/"> Wiktionary</a> ও{' '}
        <a href="https://kaikki.org/dictionary/Bengali/">Bengali entries</a> (contributors via Kaikki), Hermit
        Dave-এর <a href="https://github.com/hermitdave/FrequencyWords">FrequencyWords</a>, Wikidata (CC0),
        Langle AI glosses। অভিযোজিত শব্দার্থ{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>।
      </small>
    </details>
  );
}

function SoundNotice({ audio }) {
  if (audio.error)
    return (
      <div role="alert" className="m4-warning">
        {audio.error}{' '}
        <button type="button" className="fp-link" onClick={audio.reload}>
          আবার লোড করুন
        </button>
      </div>
    );
  return audio.ready ? null : <small role="status">অডিও লোড হচ্ছে…</small>;
}
function Listen({ audio, text, done, label, onEnd, rate }) {
  const active = audio.playing === (Array.isArray(text) ? text.join('|') : text);
  return (
    <button
      type="button"
      className="fp-hear m4-clip"
      aria-pressed={active}
      disabled={!audio.ready}
      data-done={done}
      onClick={() => audio.play(text, onEnd, rate)}
    >
      {active ? <Square size={15} fill="currentColor" /> : <Volume2 size={17} />}
      <span>{label || <span lang="en">{text}</span>}</span>
      {done && <Check size={16} aria-label="শোনা হয়েছে" />}
    </button>
  );
}
function Dialogue({ audio, x, role, onEnd, listened }) {
  const [showFull, expand] = useState(true);
  return (
    <div className="ap-stack">
      <div className="m4-pair">
        <button type="button" aria-pressed={!showFull} onClick={() => expand(false)}>
          সংক্ষিপ্ত
        </button>
        <button type="button" aria-pressed={showFull} onClick={() => expand(true)}>
          বিস্তারিত
        </button>
      </div>
      <div className="m4-lines">
        {x.dialog.slice(0, showFull ? 5 : 2).map((line, i) => (
          <div key={i} data-role={i % 2 ? 'b' : 'a'}>
            <b>{i % 2 ? 'B' : 'A'}</b>
            {role && role === (i % 2 ? 'B' : 'A') ? (
              <details>
                <summary>আপনার পালা · নমুনা</summary>
                <Listen text={line} audio={audio} />
              </details>
            ) : (
              <Listen text={line} audio={audio} />
            )}
          </div>
        ))}
      </div>
      <Listen
        audio={audio}
        text={showFull ? x.dialog : x.dialog.slice(0, 2)}
        label={showFull ? 'পুরো সংলাপ শুনুন' : 'ছোট সংলাপ শুনুন'}
        done={showFull && listened}
        onEnd={showFull ? onEnd : undefined}
      />
      <div className="m4-pair">
        {['A', 'B'].map((v, k) => (
          <Listen key={v} audio={audio} text={x.dialog.filter((_, i) => i % 2 === k)} label={v + ' শুনুন'} />
        ))}
      </div>
      <details>
        <summary>এক কথার তিন রূপ · স্বাভাবিক ও ভদ্র ভাষা</summary>
        <div className="ap-stack">
          <small>সংক্ষিপ্ত উত্তর</small>
          <Listen audio={audio} text={x.dialog[1]} />
          <small>একটি তথ্য যোগ করুন</small>
          <Listen audio={audio} text={[x.dialog[1], x.dialog[3]]} label={x.dialog[1] + ' ' + x.dialog[3]} />
          <small>আলাপ এগিয়ে নিতে একটি পাল্টা প্রশ্ন করুন</small>
          <Listen
            audio={audio}
            text={[x.dialog[1], x.dialog[3], x.style[1]]}
            label={[x.dialog[1], x.dialog[3], x.style[1]].join(' ')}
          />
          <small>পরিচিত মানুষের সঙ্গে</small>
          <Listen audio={audio} text={x.style[0]} />
          <small>আনুষ্ঠানিক আলোচনায়</small>
          <Listen audio={audio} text={x.style[1]} />
        </div>
      </details>
    </div>
  );
}
function Bank({ g, audio, x, all = true }) {
  return (
    <div className="ap-stack">
      <SituationPatternLesson scene={g} title={x?.meaning} />
      {g.lines.map((t, i) => (
        <React.Fragment key={t}>
          <Listen text={t} audio={audio} />
          {!i && <small>{x.meaning}</small>}
        </React.Fragment>
      ))}
      <b>একসঙ্গে বলুন</b>
      {g.chunks.map((t) => (
        <Listen key={t} text={t} audio={audio} />
      ))}
      <details>
        <summary>শব্দ ও অর্থ · {bn(g.words.length)}টি</summary>
        <div className="ap-stack">
          {g.words.map(([w, v]) => (
            <Listen
              key={w}
              audio={audio}
              text={w}
              label={
                <>
                  <span lang="en">{w}</span> · {v}
                </>
              }
            />
          ))}
        </div>
      </details>
      {all && <Dialogue audio={audio} x={x} />}
    </div>
  );
}
function Review({ day, request, speed }) {
  const [card, set] = useState(null),
    [open, show] = useState(false),
    [reveal, see] = useState(false);
  const [busy, wait] = useState(false),
    [error, warn] = useState('');
  const audio = useSituationAudio(reveal ? card?.day : null, speed);
  async function load(ok) {
    if (busy) return;
    wait(true);
    warn('');
    audio.stop();
    try {
      const rating =
        typeof ok === 'boolean' ? { day: card.day, section: card.section, item: card.item, ok } : null;
      const data = await request(day, rating);
      set(data.due?.[0] || null);
      see(false);
    } catch (e) {
      warn(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.target !== e.currentTarget) return;
        show(e.currentTarget.open);
        if (e.currentTarget.open) load();
        else {
          audio.stop();
          see(false);
        }
      }}
    >
      <summary>আগের চর্চার রিভিউ</summary>
      {open && (
        <fieldset disabled={busy} className="ap-stack">
          {busy ? (
            <small>লোড হচ্ছে…</small>
          ) : error ? (
            <button className="fp-link" onClick={() => load()}>
              {error} আবার চেষ্টা করুন
            </button>
          ) : !card ? (
            <small>আজ আর কোনো রিভিউ বাকি নেই।</small>
          ) : (
            <>
              <b>
                দিন {bn(card.day)} · {contexts[card.section]}
              </b>
              <p>{card.prompt}</p>
              {!reveal ? (
                <button type="button" className="fp-link" onClick={() => see(true)}>
                  উত্তর মিলিয়ে নিন
                </button>
              ) : (
                <>
                  <SoundNotice audio={audio} />
                  <Listen text={card.answer} audio={audio} />
                  <div className="fp-actions">
                    {[true, false].map((ok) => (
                      <button
                        type="button"
                        key={String(ok)}
                        className={ok ? 'fp-pill' : 'fp-link'}
                        onClick={() => load(ok)}
                      >
                        {ok ? 'মনে আছে' : 'আবার দেখব'}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </fieldset>
      )}
    </details>
  );
}
function Study({ day, scene, which, speed, book }) {
  const audio = useSituationAudio(day, speed);
  const [draft, set] = useState({});
  const dialog = book?.dialogs?.[which];
  if (!scene) return <p role="status">এই পরিস্থিতির নমুনা এখন পাওয়া যাচ্ছে না। মূল পাঠের বাক্যগুলো উপরে পড়ুন ও শুনুন।</p>;
  return (
    <>
      <SoundNotice audio={audio} />
      {dialog && Array.isArray(dialog.dialog) && Array.isArray(dialog.style) ? (
        <Bank audio={audio} g={scene} x={dialog} />
      ) : (
        <div className="ap-stack">
          <SituationPatternLesson scene={scene} title={contexts[which]} />
          {(scene.lines || []).map((line, i) => <Listen key={i} text={line} audio={audio} />)}
          {(scene.chunks || []).map((line, i) => <Listen key={i} text={line} audio={audio} />)}
          {(scene.words || []).map(([word, meaning], i) => <Listen key={i} text={word} audio={audio} label={word + ' · ' + meaning} />)}
          <small>সংলাপের নমুনা এখন পাওয়া যাচ্ছে না।</small>
        </div>
      )}
      <b>{tasks[Math.floor((day - 1) / 30)]}</b>
      <VoiceAnswer value={draft} min={writingTarget(day).minWords} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} onChange={set} />
      <small>নিজে চর্চা করে নিন। এতে সেভ করা ফল বদলাবে না।</small>
    </>
  );
}
function Recall({ task: t, state, audio, send }) {
  const [value, write] = useState('');
  const [help, open] = useState(false);
  const isWord = ['recall', 'back', 'past', 'checkWord'].includes(t.type);
  const [options] = useState(() =>
    [t.body.reply, ...t.body.errors]
      .map((v) => [v, Math.random()])
      .sort((a, b) => a[1] - b[1])
      .map((a) => a[0]),
  );
  const source = t.term?.[2];
  return (
    <div className="ap-stack">
      <b>
        {isWord
          ? t.id < 10
            ? 'বাংলা দেখে ইংরেজি শব্দটি বলুন ও লিখুন।'
            : 'সূত্র দেখে কথার অংশটি লিখুন।'
          : t.type === 'pick'
            ? 'কোন বাক্যটি সঠিক?'
            : 'শূন্যস্থান পূরণ করুন।'}
      </b>
      <div className="m4-panel">
        <strong>{t.prompt}</strong>
      </div>
      {help ? (
        <div className="ap-stack">
          {isWord ? (
            <>
              <Listen text={t.answer} audio={audio} />
              {source != null && <Listen text={t.g.lines[source]} audio={audio} />}
            </>
          ) : (
            <div className="m4-panel">
              <b>{t.body.reply}</b>
              <p>{t.body.tip}</p>
              {t.body.errors.map((x) => (
                <p key={x}>
                  <del>{x}</del> · সঠিক রূপ <strong>{t.body.right}</strong>
                </p>
              ))}
            </div>
          )}
          <button
            className="fp-pill"
            onClick={() => {
              audio.stop();
              open(false);
              write('');
            }}
          >
            উত্তর ঢেকে আবার চেষ্টা করুন
          </button>
        </div>
      ) : (
        <>
          {t.type === 'pick' ? (
            <div className="ap-stack">
              {options.map((v) => (
                <button type="button" className="m4-choice" key={v} onClick={() => send({ text: v })}>
                  {v}
                </button>
              ))}
            </div>
          ) : (
            <>
              <GrammarField
                aria-label="ইংরেজি উত্তর"
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                lang="en"
                className="ls-input"
                value={value}
                maxLength={240}
                placeholder="ইংরেজিতে লিখুন"
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && value.trim() && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send({ text: value });
                  }
                }}
              />
              <button
                className="fp-pill m4-next"
                disabled={!value.trim()}
                onClick={() => send({ text: value })}
              >
                উত্তর যাচাই <ArrowRight size={16} />
              </button>
            </>
          )}
          <button type="button" className="fp-link" onClick={() => open(true)}>
            {state.failed ? 'উত্তর ও কারণ দেখুন' : 'মনে না পড়লে নমুনা দেখুন'}
          </button>
        </>
      )}
    </div>
  );
}
function Ratings({ rates, set, minimum }) {
  return (
    <div className="m4-panel ap-stack">
      <b>রেকর্ড শুনে নিজের মূল্যায়ন</b>
      <details>
        <summary>কীভাবে নম্বর দেবেন</summary>
        {[
          'শব্দ ও বাক্যে জোর, স্বরের ওঠানামা এবং স্পষ্টতা শুনুন।',
          'অকারণে থামা বা একই অংশ বারবার বলা দেখুন।',
          'কাল, শব্দের ক্রম ও বাক্যের গঠন মেলান।',
          'প্রসঙ্গ অনুযায়ী সঠিক ও ভিন্ন শব্দ ব্যবহার করেছেন কি না দেখুন।',
          'প্রশ্নের সরাসরি উত্তর, ব্যাখ্যা ও আলাপের ধারাবাহিকতা দেখুন।',
        ].map((m, i) => (
          <p key={i}>
            <b>{marks[i]} · </b>
            {m}
          </p>
        ))}
        <small>২ মানে বেশির ভাগ সময় সাহায্য দরকার হয়েছে। ৪ মানে সামান্য ভুল থাকলেও স্বাধীনভাবে পেরেছি।</small>
      </details>
      <small>
        ১ · প্রায়ই থেমেছি, ৩ · সাহায্য নিয়ে পেরেছি, ৫ · স্বচ্ছন্দে পেরেছি। পাস {bn(minimum)}% এবং প্রতিটি অন্তত ৩। এটি
        স্বয়ংক্রিয় উচ্চারণ পরীক্ষা নয়।
      </small>
      {marks.map((label, i) => (
        <label key={label} className="m4-grade">
          <span>
            {label} · {bn([25, 25, 20, 15, 15][i])}%
          </span>
          <select
            className="ls-select"
            aria-label={label}
            value={rates[i] || ''}
            onChange={(e) => set(rates.map((v, j) => (j === i ? Number(e.target.value) : v)))}
          >
            <option value="">—</option>
            {[1, 2, 3, 4, 5].map((v) => (
              <option value={v} key={v}>
                {bn(v)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
function Record({ task: t, ctx, uid, state, send, heard, draft, keep, choose, localFailure }) {
  const [clip, setClip] = useState(null),
    [sound, review] = useState(null),
    [error, warn] = useState('');
  const [rates, grade] = useState(Array(5).fill(0)),
    [pending, working] = useState(false);
  const [hidden, hide] = useState(false),
    [retake, replace] = useState(0);
  const [initial] = useState(() =>
    t.type === 'write'
      ? draft.composition || ''
      : t.type === 'words'
        ? draft.words?.text || ''
        : draft.a?.[{ story: 0, role: 1, talk: 2 }[t.type]]?.text || '',
  );
  const [text, write] = useState(initial);
  const current = useRef(0);
  useEffect(
    () => () => {
      current.current++;
    },
    [],
  );
  const note = t.type === 'talk' || t.type === 'both' || (t.type === 'final' && [3, 7].includes(t.s));
  const reset = () => {
    current.current++;
    review(null);
    setClip(null);
    warn('');
    working(false);
    if (note) hide(true);
  };
  const prepare = async (record) => {
    const id = ++current.current;
    setClip(record);
    warn('');
    working(true);
    try {
      const pcm = await audioEvidence(record.blob);
      if (current.current === id) review(pcm);
    } catch (e) {
      if (current.current === id) warn(errors[e.message] || errors.decode);
    } finally {
      if (current.current === id) working(false);
    }
  };
  const finish = t.type === 'surprise';
  const [captured, setCaptured] = useState(false);
  const must = t.graded;
  const writingCheck = masteryWritingCheck(text, t, ctx.day);
  const exactTask = writingCheck.kind === 'exact';
  const vocabularyTask = writingCheck.kind === 'vocabulary';
  const writingRequired = writingCheck.required;
  const allowed = Boolean(
    sound &&
    !pending &&
    (!t.needPlay || heard) &&
    (!must || rates.every(Boolean)) &&
    writingCheck.passed,
  );
  const remember = async () => {
    if (!allowed) return;
    stopAudio();
    const payload = { text, played: true, pcm: sound, via: 'recorded', heard, rates: must ? rates : undefined };
    const result = await send(payload);
    if (result?.attemptMs) ctx.onClip?.({ seconds: Math.round(result.attemptMs / 1000) });
    if (result?.error === 'echo' && exactTask) warn('লিখিত বাক্যটি সার্ভারের প্রত্যাশিত বাক্যের সঙ্গে মেলেনি। লেখা সংশোধন করে আবার যাচাই করুন। সঠিক লেখা বারবার বাতিল হলে সহায়তার জন্য স্ক্রিনশট পাঠান।');
    if (result?.passed && keep) {
      localClips(uid, 'keep', { day: ctx.day, name: t.title, date: Date.now(), blob: clip.blob }).catch(
        localFailure,
      );
    }
    if (
      result?.error &&
      ['silent', 'length', 'rubric'].includes(result.error)
    ) {
      reset();
      replace((i) => i + 1);
      setCaptured(false);
      grade(Array(5).fill(0));
      hide(false);
    }
  };
  const transcript = (
    <div className="ap-stack m4-panel">
      <b>
        {exactTask
          ? 'রেকর্ডে বলা সম্পূর্ণ বাক্যটি লিখুন'
          : vocabularyTask
            ? 'রেকর্ডে বলা আজকের দশটি ইংরেজি শব্দ লিখুন'
            : t.type === 'write'
              ? 'আগে নিজের উত্তর লিখুন, তারপর একই কথাটি রেকর্ড করুন।'
              : 'রেকর্ডে যা বলেছেন তা ইংরেজিতে লিখুন।'}
      </b>
      {exactTask && <small>নিজের রেকর্ড শুনে সব শব্দ একই ক্রমে লিখুন। বড়-ছোট অক্ষর ও সাধারণ বিরামচিহ্নের পার্থক্য গণনা করা হয় না।</small>}
      <GrammarField as="textarea" grammarEnabled={!vocabularyTask&&(!exactTask||!writingCheck.passed)}
        className="ls-textarea"
        lang="en"
        aria-label={exactTask ? 'সম্পূর্ণ ইংরেজি বাক্য' : 'বক্তব্যের লেখা'}
        rows={exactTask || vocabularyTask ? 2 : 4}
        maxLength={3000}
        value={text}
        placeholder={exactTask ? 'সম্পূর্ণ বাক্য লিখুন…' : 'ইংরেজিতে লিখুন…'}
        autoComplete="off"
        onChange={(e) => write(e.target.value)}
      />
      <small aria-live="polite">
        {exactTask ? (
          <>{bn(writingCheck.words)}/{bn(writingCheck.minWords)} শব্দ · {writingCheck.passed ? '✓ সম্পূর্ণ লিখিত বাক্য মিলেছে' : 'সব শব্দ সঠিক ক্রমে লিখুন'}</>
        ) : vocabularyTask ? (
          <>{bn(writingCheck.usedRequired.length)}/{bn(writingCheck.requiredWords.length)} নির্ধারিত শব্দ · {writingCheck.passed ? '✓ সম্পূর্ণ' : 'সব দশটি শব্দ লিখুন'}</>
        ) : (
          <>{bn(writingCheck.words)}/{bn(writingCheck.minWords)} শব্দ · {bn(writingCheck.uniqueWords)}/{bn(writingCheck.minUnique)} ভিন্ন শব্দ · {bn(writingCheck.sentences)}/{bn(writingCheck.minSentences)} বাক্য
          {t.type === 'write' && ' · মূল শব্দ ' + bn(writingCheck.usedRequired.length) + '/২'}</>
        )}
      </small>
      {writingCheck.kind === 'free' && <small>স্বাভাবিক বক্তব্যের জন্য পূর্ণ বাক্য, পর্যাপ্ত ভিন্ন শব্দ এবং নির্ধারিত লেখার লক্ষ্য পূরণ করুন।</small>}
      {writingCheck.prefixRequired && <small>{writingCheck.prefixPassed ? '✓ শোনা বাক্য দিয়ে শুরু করেছেন' : 'প্রথমে শোনা বাক্যটি হুবহু লিখুন, এরপর নিজের বক্তব্য যোগ করুন।'}</small>}
      <small>এটি লেখার মিল যাচাই করে, উচ্চারণ নয়। লেখাটি রেকর্ডে বলা কথার সঙ্গে মিলিয়ে নিন; অন্য কথা বলে থাকলে নতুন করে রেকর্ড করুন।</small>
    </div>
  );
  return (
    <div className="ap-stack">
      {t.type === 'write' && transcript}
      {note && (
        <small>
          {hidden ? 'নোট বন্ধ। এবার নিজের ভাষায় বলুন।' : 'মনে মনে গুছিয়ে নিন। রেকর্ড শুরু হলে প্রস্তুতির অংশ বন্ধ হবে।'}
        </small>
      )}
      {!hidden && t.type === 'talk' && (
        <details>
          <summary>প্রস্তুতি · আজকের মূল শব্দ</summary>
          {ctx.course.story && <p>গল্প: {ctx.course.story.title} · {ctx.course.story.rows.map(r=>r.word).join(' · ')}</p>}
          <p>{t.mainWords.join(' · ')}</p>
          <p>{practicePatterns(ctx.day).map(p => p.displayPattern).join(' / ')}</p>
        </details>
      )}
      <div className="m4-panel ap-stack">
        <b>
          <Mic size={16} /> রেকর্ড ও পুনরায় শোনা
        </b>
        <small>
          অন্তত {bn(t.duration)} সেকেন্ড{writingRequired ? ' · ' + bn(writingCheck.minWords) + 'টি ইংরেজি শব্দ' : ''}। রেকর্ড শেষে নিজের পুরো
          উত্তর শুনুন।
        </small>
        <VoiceAnswer
          key={retake}
          recordOnly
          value={{}}
          onChange={() => {}}
          onRecordingComplete={() => setCaptured(true)}
          onRecordStart={() => {
            setCaptured(false);
            reset();
          }}
          onReviewed={prepare}
        />
        {pending && <small>রেকর্ড প্রস্তুত হচ্ছে…</small>}
        {sound && (
          <span className="m4-done">
            <Check size={16} /> পুরো রেকর্ড শোনা হয়েছে।
          </span>
        )}
        {error && (
          <p role="alert" className="m4-warning">
            {error}
          </p>
        )}
      </div>
      {writingRequired && t.type !== 'write' && sound && transcript}
      {must && sound && <Ratings rates={rates} set={grade} minimum={t.type === 'final' && t.s < 3 ? 70 : 80} />}
      {must && t.type === 'final' && t.s === 5 && <small>এই অংশের নম্বর শুধু উচ্চারণের স্বমূল্যায়ন থেকে আসবে।</small>}
      <small>
        জমা দিলে যাচাইয়ের জন্য অডিওর ছোট কপি কোর্সের সার্ভারে যাবে। সেখানে শুধু লেখা, রেকর্ডের মাপ, পরিচিতি ও মূল্যায়ন
        থাকবে। ব্যক্তিগত তথ্য বলবেন না।
      </small>
      <label className="fp-check">
        <input type="checkbox" checked={keep} onChange={(e) => choose(e.target.checked)} />
        এই ডিভাইসে সর্বশেষ ১২টি রেকর্ড রাখুন
      </label>
      {finish && (
        <small role="status">
          {!captured
            ? 'প্রথমে আপনার উত্তর রেকর্ড করুন।'
            : !sound
              ? 'রেকর্ডটি শেষ পর্যন্ত শুনুন।'
              : !text.trim()
                ? 'লেখা খালি রাখা যাবে না।'
                : !writingCheck.passed
                  ? 'লেখার উপরের সব শর্ত পূরণ করুন।'
                  : t.section === 2
                    ? 'লেখা সেভ হলে আজকের তিনটি পরিস্থিতি সম্পন্ন হবে।'
                    : 'লেখা সেভ হলেই ' + contexts[t.section + 1] + ' খুলবে।'}
        </small>
      )}
      {!finish && writingRequired && <small role="status">
        {!sound ? 'রেকর্ড করে পুরোটা শুনলে লেখার যাচাই সম্পন্ন করতে পারবেন।'
          : !writingCheck.passed ? 'লেখার উপরের শর্তগুলো পূরণ করলে যাচাই বাটন সক্রিয় হবে।'
          : '✓ লেখার শর্ত পূরণ হয়েছে।'}
      </small>}
      <button type="button" className="fp-pill m4-next" disabled={!allowed} onClick={remember}>
        {finish ? 'লেখা সম্পন্ন করুন' : 'যাচাই ও পরবর্তী'} <ArrowRight size={16} />
      </button>
    </div>
  );
}
function ProgressRecall({ task, send, speak }) {
  const [value, setValue] = useState('');
  const [revealed, setRevealed] = useState(false);
  if (task.invalid) return <p role="alert">রিভিউ কার্ড পাওয়া যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।</p>;
  const pattern = task.card.kind === 'pattern';
  const prompt = task.prompt;
  return <div className="ap-stack">
    <div className="m4-panel"><b>দিন {bn(task.origin)} · {task.title}</b>{prompt && <p>{prompt}</p>}</div>
    {!pattern && <button type="button" className="fp-hear" onClick={() => speak(task.answer)}><Volume2 size={16}/> ইংরেজি শুনুন</button>}
    <button type="button" className="fp-link" onClick={() => {setRevealed(!revealed); if(revealed)setValue('');}}>{revealed?'নমুনা ঢেকে চেষ্টা করুন':'নমুনা দেখুন'}</button>
    {revealed ? <p className="m4-panel" lang="en">{task.answer}</p> : <>
      <GrammarField className="ls-input" lang="en" aria-label="ইংরেজি উত্তর" value={value} maxLength={400} onChange={e=>setValue(e.target.value)} onKeyDown={e=>{if(e.key==='Enter' && value.trim() && !e.nativeEvent.isComposing){e.preventDefault();send({text:value});}}}/>
      <button type="button" className="fp-pill m4-next" disabled={!value.trim()} onClick={()=>send({text:value})}>উত্তর যাচাই <ArrowRight size={16}/></button>
    </>}
  </div>;
}
function Task({ state, ctx, send, task: t, ...props }) {
  const { day, l, speak } = ctx;
  const audio = useSituationAudio(t.origin, props.speed);
  const [heard, mark] = useState(false),
    [failure, warn] = useState('');
  const [hint, show] = useState(false);
  const { g, type, s, i, dialog: x, body } = t;
  const echo = type === 'echo',
    shadow = type === 'shadow';
  const rate = echo ? [0.75, 0.8, 0.9, 0.95, 1, 1][i] : 1;
  const playEcho = () => {
    mark(false);
    warn('');
    speak(
      l.rows[echo ? s : state.seed % 10].en,
      () => mark(true),
      () => warn(errors.listen),
      rate,
    );
  };
  const question = ['back', 'recall', 'past', 'checkWord', 'gap', 'checkGap', 'pick'].includes(type);
  const speakOnly = type === 'checkListen' || (type === 'final' && s === 4);
  const again = state.failed > 0;
  const role = ['roleA', 'roleB'].includes(type);
  const dialoguePrompt = ['opinion', 'ask', 'paraphrase', 'quiz'].includes(type);
  const showSound = dialoguePrompt || !!t.sound || t.active || t.checkpoint || ['back', 'past'].includes(type);
  const record = t.spoken && (!t.needPlay || heard);
  return (
    <div className="ap-stack">
      {showSound && <SoundNotice audio={audio} />}
      {t.active &&
        !(type === 'repair' && i >= 13) &&
        type !== 'recall' &&
        type !== 'surprise' &&
        type !== 'both' && (
          <div className="m4-panel">
            <small>{contexts[t.section]} · আজকের কাজ</small>
            <p>{sceneInstruction(g)}</p>
            <strong lang="en">{g.pattern}</strong>
            {type === 'hear' && i === 0 && (
              <>
                <p>{reasonFor(g)}</p>
                <small>ফাঁকা অংশে জোর দিন। স্থির অংশটি একসঙ্গে উচ্চারণ করুন। শেষে বিরতি দিন।</small>
              </>
            )}
          </div>
        )}
      {type === 'repair' && (
        <div className="m4-panel">
          <p>{i < 12 ? t.term?.[1] : i === 13 ? body.tip : i === 14 ? 'শব্দগুলোর ক্রম খেয়াল করুন।' : x.meaning}</p>
          {i < 12 && <small>আজকের শব্দপরিবার · {body.family}</small>}
        </div>
      )}
      {question ? (
        <Recall {...{ state, task: t, audio, send }} />
      ) : (
        <>
          {!echo && t.prompt !== t.sound && <b>{t.prompt}</b>}
          <TaskGuide t={t} />
          {type === 'hear' ? (
            <div className="ap-stack">
              <small>{i < 4 ? 'বাক্য ' + ratio(i + 1, 4) : 'কথার অংশ ' + ratio(i - 3, 2)}</small>
              <Listen audio={audio} text={t.sound} onEnd={() => send({ heard: true, text: t.sound })} />
              {i === 0 && <p>{x.meaning}</p>}
              <small>পুরো অডিও শেষে পরেরটি খুলবে। মাঝপথে থামাতে আরেকবার চাপুন।</small>
            </div>
          ) : (
            t.sound && (
              <Listen
                audio={audio}
                text={t.sound}
                label={speakOnly ? 'প্রশ্নটি শুনুন' : undefined}
                done={heard}
                onEnd={() => mark(true)}
              />
            )
          )}
          {type === 'warm' && (
            <p>
              {g.pattern} · {sceneInstruction(g)}
            </p>
          )}
          {type === 'dialog' && (
            <>
              <Dialogue audio={audio} x={x} listened={heard} onEnd={() => mark(true)} />
              <button
                type="button"
                className="fp-pill m4-next"
                disabled={!heard}
                onClick={() => send({ heard: true, lines: x.dialog })}
              >
                এবার ভূমিকা নিন <ArrowRight size={16} />
              </button>
            </>
          )}
          {role && <Dialogue audio={audio} x={x} role={type.slice(-1)} />}
          {type === 'both' && (
            <p>শুরু করুন, উত্তর দিন, একটি প্রশ্ন করে বিস্তারিত তথ্য দিন। দুই কণ্ঠের মাঝে ছোট বিরতি রাখুন।</p>
          )}
          {type === 'own' && (
            <>
              <small>নিচের চাংকগুলো ব্যবহার করে নতুন বাক্য তৈরি করুন।</small>
              <div className="m4-pair">
                {g.chunks.map((t) => (
                  <Listen key={t} text={t} audio={audio} />
                ))}
              </div>
            </>
          )}
          {type === 'surprise' && <small>প্রশ্নের উত্তর নিজের ভাষায় বলুন। রেকর্ডটি শুনে আপনার কথাটি লিখুন।</small>}
          {(echo || shadow) && (
            <>
              {echo && (
                <>
                  <b>
                    বাক্য {ratio(s + 1, 10)} · চর্চা {ratio(i + 1, 6)}
                  </b>
                  <div className="m4-panel">
                    <b lang="en">{l.rows[s].en}</b>
                    <p>{l.rows[s].bn}</p>
                  </div>
                  <Rhythm row={l.rows[s]} day={day} />
                </>
              )}
              <button type="button" className="fp-hear" onClick={playEcho}>
                <Volume2 size={16} />
                নমুনা শুনুন · {rate}× {heard && '✓'}
              </button>
              {echo && i === 5 && <small>রেকর্ডটি পুরো শুনলে নিচে লেখার ঘর খুলবে। সেখানে সম্পূর্ণ বাক্য লিখে যাচাই করুন।</small>}
              {failure && <p role="alert">{failure}</p>}
            </>
          )}
          {type === 'write' && (
            <div className="m4-panel">
              <b>{ctx.course.writing[0]}</b>
              <p>{ctx.course.writing[1]}</p>
              <p>গল্পের চাংক ও আজকের গঠন ব্যবহার করুন; নিচের নির্ধারিত মূল শব্দের শর্তও পূরণ করুন।</p>
              <p>{t.mainWords.join(' · ')}</p>
              <p>{l.patterns.join(' / ')}</p>
            </div>
          )}
          {type === 'words' && <p>{l.rows.map((r) => r.meaning).join(' · ')}</p>}
          {dialoguePrompt && <Listen audio={audio} text={type === 'quiz' ? body.follow : body.reply} />}
          {['story', 'role'].includes(type) && (
            <button
              className="fp-hear"
              type="button"
              onClick={() => speak(type === 'role' ? l.partner : l.cue)}
            >
              <Volume2 size={16} />
              {type === 'role' ? l.partner : l.cue}
            </button>
          )}
          {type === 'role' && (
            <details>
              <summary>নমুনা মিলিয়ে নিন</summary>
              <button type="button" className="fp-hear" onClick={() => speak(l.model)}>
                {l.model}
              </button>
            </details>
          )}
          {type === 'talk' && <p>আজকের অন্তত {day > 10 ? '৩টি' : '১টি'} মূল শব্দ ব্যবহার করুন।</p>}
          {t.checkpoint && type !== 'checkListen' && (type !== 'final' || s < 3) && (
            <div className="m4-panel">
              <small>
                দিন {bn(t.origin)} · {contexts[t.section]}
              </small>
              <p>{g.pattern}</p>
              <Listen text={x.dialog[0]} audio={audio} />
            </div>
          )}
          {type === 'final' && (
            <>
              <p>এই অংশের মান {bn(weights[s])}। মোট পাস ৮০/১০০।</p>
              {s === 6 && <p>{t.mainWords.join(' · ')}</p>}
            </>
          )}
          {again && t.checkpoint && t.spoken && (
            <div className="m4-panel ap-stack">
              <p>{sceneInstruction(g)}</p>
              <p>{reasonFor(g)}</p>
              <Listen audio={audio} text={speakOnly ? t.sound : g.lines[0]} />
              <small>একবার ধীরে বলুন, তারপর নিজের উত্তরটি গুছিয়ে আবার দিন।</small>
            </div>
          )}
          {again && !t.checkpoint && t.spoken && (
            <details open={hint} onToggle={(e) => show(e.currentTarget.open)}>
              <summary>দুর্বল অংশে আরেকবার চর্চা করুন</summary>
              {t.active || speakOnly ? (
                <>
                  <p>{reasonFor(g)}</p>
                  <Listen audio={audio} text={speakOnly ? t.sound : g.lines[0]} />
                </>
              ) : (
                <p>
                  {l.rule} · {l.rows[0].en}
                </p>
              )}
            </details>
          )}
          {record ? (
            <Record {...{ task: t, ctx, state, send, heard, ...props }} />
          ) : t.spoken ? (
            <small>রেকর্ড খুলতে আগে সম্পূর্ণ নমুনা শুনুন।</small>
          ) : null}
        </>
      )}
    </div>
  );
}
function heading(t, step, day, review) {
  if (!t) return 'চর্চা সম্পন্ন';
  if (t.type === 'reviewItem') return 'পূর্ণ রিভিউ · আগের পাঠ';
  if (t.type === 'repair') return 'সংশোধন ও পুনঃপরীক্ষা';
  if (t.type === 'final') return 'চূড়ান্ত পরীক্ষা · ' + ratio(t.s + 1, 8);
  if (t.checkpoint) {
    if (review) return review.type === 'month' ? 'মাসিক রিভিউ' : 'সাপ্তাহিক রিভিউ';
    if (day % 30 === 0)
      return (
        'মাস ' +
        bn(day / 30) +
        ' · ' +
        ['মৌলিক দক্ষতা', 'সাধারণ কথোপকথন', 'স্বাধীন কথোপকথন', 'পেশাগত যোগাযোগ', 'উচ্চতর কথোপকথন', 'চূড়ান্ত দক্ষতা'][
          day / 30 - 1
        ]
      );
    return 'সাপ্তাহিক দক্ষতা যাচাই';
  }
  if (t.active || t.type === 'warm') return 'আজকের পাঠ · ৩টি পরিস্থিতি';
  return ['শুরু', 'রিকল', 'শ্যাডোয়িং', 'শূন্যস্থান', 'বাক্য বাছুন', 'লেখা থেকে বলা', 'কুইজ', 'স্পিকিং স্টুডিও'][step];
}
export default function AppliedEnglish({
  scope,
  step,
  uid,
  mastery,
  practice,
  speed,
  ctx,
  review,
  current,
  draft,
  onStatus,
}) {
  const [state, update] = useState(null),
    [busy, wait] = useState(true),
    [error, warn] = useState(''),
    [success, notify] = useState('');
  const [low, focus] = useState(null),
    [keep, choose] = useState(false),
    [note, say] = useState('');
  const [browse, select] = useState(null);
  const api = useRef(mastery),
    owner = useRef(0),
    lock = useRef(false),
    anchor = useRef(null);
  api.current = mastery;
  const done = !!state && !state.preview && state.route?.length === state.pos;
  const task = state && !state.preview && !done ? makeTask(state, ctx) : null;
  const label = !state
    ? error
      ? 'চর্চা খুলতে আবার চেষ্টা করুন।'
      : 'অগ্রগতি দেখা হচ্ছে…'
    : state.preview
      ? 'আগের পাঠ · পুনর্চর্চা'
      : done
        ? state.route.length
          ? 'বাধ্যতামূলক চর্চা সম্পন্ন · ' + ratio(state.pos, state.route.length)
          : 'তিনটি পরিস্থিতি সম্পন্ন · রিকলের প্রশ্নগুলোর উত্তর দিন।'
        : 'চর্চা ' + ratio(state.pos, state.route.length) + ' · বাকি আছে ' + task.title;
  const saved = state?.saved;
  useEffect(() => {
    if (current || (!review && step === 7))
      onStatus({ ready: done, label: !review && step === 7 && done ? 'আগের বাধ্যতামূলক চর্চা সম্পন্ন' : label, step, saved, doneCount:state?.pos, totalCount:state?.route?.length,
        ...(!review && step === 7 ? { book: state?.book, scenes: state?.scenes } : {}) });
  }, [step, current, done, label, onStatus, saved, review, state?.book, state?.scenes, state?.pos, state?.route?.length]);
  const scroll = () => requestAnimationFrame(() => anchor.current?.scrollIntoView({ block: 'start' }));
  const sync = React.useCallback(
    async (action = null) => {
      if (lock.current) return;
      const version = owner.current;
      lock.current = true;
      wait(true);
      warn('');
      focus(null);
      notify('');
      try {
        const r = await api.current(scope, step, action);
        if (version !== owner.current) return;
        if (
          !r ||
          (!action && !r.scenes?.length) ||
          (!r.preview && (!Array.isArray(r.route) || r.pos < 0 || r.pos > r.route.length))
        )
          throw new Error('Invalid response');
        update((prev) => (action ? { ...prev, ...r } : r));
        if (action) {
          if (r.passed && action.id.startsWith('surprise.')) {
            const section = Number(action.id.split('.')[1]);
            notify(
              section === 2 ? 'তিনটি পরিস্থিতি সম্পন্ন' : 'লেখা সেভ হয়েছে · ' + contexts[section + 1] + ' খুলেছে',
            );
            select(null);
          } else if (r.passed) notify(r.grade != null ? 'স্বমূল্যায়ন ' + bn(r.grade) + '% · গৃহীত' : 'সেভ হয়েছে');
          if (r.error === 'rubric') focus(action.rates.indexOf(Math.min(...action.rates)));
        } else select(r.preview ? 0 : null);
        return r;
      } catch (e) {
        if (version === owner.current) {
          warn(errorText(e));
        }
      } finally {
        if (version === owner.current) {
          lock.current = false;
          wait(false);
        }
      }
    },
    [scope, step],
  );
  useEffect(() => {
    sync();
    return () => {
      owner.current++;
      lock.current = false;
    };
  }, [sync]);
  async function send(action) {
    if (!task || busy) return;
    stopAudio();
    return sync({ ...action, pos: state.pos, id: task.code });
  }
  const issue = error && (
    <div role="alert" className="m4-warning">
      {error}{' '}
      <button type="button" className="fp-link" disabled={busy} onClick={() => sync()}>
        অগ্রগতি আবার লোড করুন
      </button>
    </div>
  );
  const { day } = ctx;
  if (!state)
    return (
      <section className="fp ap" ref={anchor}>
        {issue || <small role="status">চর্চা লোড হচ্ছে…</small>}
      </section>
    );
  if (!review && step === 7 && (done || !current)) return null;
  const title = heading(task, step, day, review);
  const showTabs = !review && (state.preview || !current);
  const opened = state.scenes.length;
  const active = task?.active ? task.section : Math.max(0, opened - 1);
  const shown = browse ?? active;
  const preview = browse != null && shown < opened;
  const exam = state.saved?.total;
  const completedSection = (s) =>
    state.stage === 8 ||
    state.scenesDone ||
    (state.route?.indexOf('surprise.' + s) >= 0 && state.pos > state.route.indexOf('surprise.' + s));
  const isQuiz = !!task?.checkpoint;
  const phase = !task?.active
    ? -1
    : ['hear', 'dialog'].includes(task.type)
      ? 0
      : task.type === 'recall' || (task.type === 'repair' && task.i < 12)
        ? 1
        : 2;
  const showPhases = phase >= 0 && !preview && task?.type !== 'repair';
  const stageCounts = task?.active
    ? state.route.filter(
        (id) =>
          id.split('.')[1] === String(task.section) &&
          /^(hear|recall|dialog|roleA|roleB|both|own|surprise)\./.test(id),
      )
    : [];
  return (
    <section className="fp ap ap-stack m4 m4-anchor" ref={anchor} aria-label="বাধ্যতামূলক চর্চা">
      <div className="fp-line">
        <h3>{preview ? 'পুনর্চর্চা' : title}</h3>
        <span className="m4-tag">{state.preview ? 'আগের পাঠ' : done ? 'সম্পন্ন' : 'বাধ্যতামূলক'}</span>
      </div>
      {!state.preview && state.route.length > 0 && (
        <div className="m4-meter">
          <div className="fp-line">
            <b>এই ধাপ · {ratio(state.pos, state.route.length)}</b>
            <small role="status">{busy ? 'সেভ হচ্ছে…' : success}</small>
          </div>
          <progress aria-label="এই ধাপের চর্চা" value={state.pos} max={state.route.length} />
        </div>
      )}
      {step === 0 && !review && (!current || state.preview) && (
        <details>
          <summary>আজকের শব্দপরিবার ও গঠন</summary>
          <div className="m4-panel">
            <b lang="en">{state.book?.family}</b>
            <p>রূপ বদলালে অর্থ বা কাজ কীভাবে বদলায় দেখুন। দুটি রূপ দিয়ে আলাদা বাক্য বলুন।</p>
            <PatternLessonLink day={day}/>
          </div>
        </details>
      )}
      {!review && task?.active && (
        <small>
          দিন {bn(day)} · {ctx.l.title} · পরিস্থিতি {ratio(task.section + 1, 3)}
        </small>
      )}
      {issue}
      {note && <small>{note}</small>}
      {showTabs && (
        <>
          <div className="ap-tabs m4-tabs" role="group" aria-label="পরিস্থিতি">
            {contexts.map((v, s) => (
              <button
                type="button"
                key={v}
                disabled={busy || s >= opened}
                aria-pressed={shown === s && !!(preview || task?.active || task?.type === 'warm')}
                onClick={() => {
                  stopAudio();
                  select(!state.preview && s === active && task?.active ? null : s);
                }}
              >
                <span>{v}</span>
                {s >= opened ? (
                  <Lock size={13} aria-label="লক" />
                ) : completedSection(s) ? (
                  <Check size={16} />
                ) : (
                  <small>{s === active && !done ? 'চলছে' : 'নমুনা'}</small>
                )}
              </button>
            ))}
          </div>
          {!preview && opened < 3 && (
            <small>
              {contexts[opened - 1]} শেষ করে ‘লেখা সম্পন্ন করুন’ চাপলে {contexts[opened]} খুলবে।
            </small>
          )}
          {showPhases && (
            <SceneSteps
              key={task.code}
              phase={phase}
              scene={task.g}
              dialog={task.dialog}
              speed={speed}
              day={day}
            />
          )}
          {state.scenes[shown] && (preview || (!current && (task?.active || task?.type === 'warm'))) && (
            <SituationPatternPractice
              key={day + ':' + shown + ':' + (preview ? 'preview' : phase)}
              day={day}
              phase={preview ? 0 : Math.max(0, phase)}
              speak={ctx.speak}
              context={contexts[shown]}
              lessonStep={step}
              material={ctx.material}
            />
          )}
          {state.scenesDone && (
            <small className="m4-finished">
              <Check size={15} /> দৈনন্দিন, ভ্রমণ ও কর্মক্ষেত্র সম্পন্ন · ৩/৩
            </small>
          )}
        </>
      )}
      {current && !review && step===0 && !preview && task?.active && task.type==='hear' && task.i===0 && <details className="lf-extra" open><summary>বর্তমান পরিস্থিতির প্যাটার্ন বুঝুন</summary><SituationPatternLesson scene={task.g} title={contexts[task.section]} speak={ctx.speak}/></details>}
      {preview ? (
        <>
          <Study
            key={shown}
            day={day}
            scene={state.scenes[shown]}
            book={state.book}
            which={shown}
            speed={speed}
          />
          {!state.preview && (
            <button
              type="button"
              className="fp-pill m4-next"
              onClick={() => {
                stopAudio();
                select(null);
                scroll();
              }}
            >
              বর্তমান চর্চায় ফিরুন
            </button>
          )}
        </>
      ) : done ? (
        <div className="m4-done ap-stack" role="status">
          <b>
            <Check size={16} /> এই ধাপের চর্চা সেভ হয়েছে।
          </b>
          <p>
            {step === 7
              ? 'স্টুডিওর পাঁচটি কাজ শেষ করে দিনটি সম্পন্ন করুন।'
              : step === 0
                ? 'তিনটি পরিস্থিতি সম্পন্ন। মূল পাঠের দশটি বাক্যে টিক থাকলে এখন সেভ করে এগিয়ে যান।'
                : step === 2
                  ? 'মূল শ্যাডোয়িং সম্পন্ন। আজকের শেখা প্যাটার্নের চর্চা খুলবে।'
                  : 'মূল কাজগুলো শেষ করে জমা দিন।'}
          </p>
          {exam != null && (
            <>
              <b>চূড়ান্ত ফল · {bn(exam)}/১০০</b>
              {finals.map((v, i) => (
                <p key={v}>
                  {v} · {bn(((state.saved['final.' + i] * weights[i]) / 100).toFixed(1))}/{bn(weights[i])}
                </p>
              ))}
            </>
          )}
          {state.duration > 0 && (
            <small>আজকের সব রেকর্ড · {bn(Math.round(state.duration / 1000))} সেকেন্ড (বিরতিসহ)</small>
          )}
        </div>
      ) : (
        task && (
          <>
            <div className="fp-line">
              <strong>{task.title}</strong>
              {task.active && !state.past && (
                <small>
                  {contexts[task.section]}
                  {task.type !== 'repair' &&
                    ' · ' + ratio(stageCounts.indexOf(task.code) + 1, stageCounts.length)}
                </small>
              )}
              {state.past && (
                <small>
                  দিন {bn(task.origin)} · {contexts[task.s]}
                </small>
              )}
              {isQuiz && <small>দিন {bn(task.origin)} থেকে</small>}
            </div>
            {state.error && task.type !== 'repair' && (
              <div className="m4-warning" role="alert">
                <b>আবার চেষ্টা করুন · {bn(state.failed)}</b>
                <p>{errors[state.error]}</p>
                {low != null && (
                  <p>
                    {marks[low]} · {advice[low]}
                  </p>
                )}
              </div>
            )}
            {exam != null && exam < 80 && (
              <div className="m4-warning">মোট {bn(exam)}/১০০। ৮০ পেতে কম নম্বরের অংশটি আবার দিন।</div>
            )}
            <fieldset disabled={busy} className="ap-stack">
              {task.type === 'reviewItem' ? (
                <ProgressRecall key={state.pos + '-' + task.code} task={task} send={send} speak={ctx.speak} />
              ) : <Task
                key={state.pos + '-' + task.code}
                task={task}
                {...{ uid, ctx, state, draft, send, keep, choose, speed }}
                localFailure={() => say('ফল সেভ হয়েছে। ডিভাইসে রেকর্ড রাখা যায়নি।')}
              />}
              {task.active && !['own', 'surprise', 'both', 'recall', 'repair'].includes(task.type) && (
                <details>
                  <summary>শব্দ, বাক্য ও নমুনা শুনুন</summary>
                  <Examples day={day} speed={speed} g={task.g} x={task.dialog} all={step === 7} />
                </details>
              )}
            </fieldset>
          </>
        )
      )}
      {showTabs && practice && (!current || state.preview) && <Review day={day} speed={speed} request={practice} />}
      {showTabs && (!current || state.preview) && <Credits />}
    </section>
  );
}
// Supplemental daily patterns are drawn from the same 700-pattern bank as the
// main lessons. The official scene exercises, answers and save gate stay intact.
export function SituationPatternPractice({ day, phase, speak, context, lessonStep, material = [] }) {
  const [open, setOpen] = useState(false);
  const count = practicePatterns(day).length;
  if (!count) return null;
  // Listening models already have their single home in the main lesson.
  // Keep the situation’s distinct server-controlled listening task below.
  if (phase === 0) return lessonStep === 0 ? <PatternLessonLink day={day}/> : null;
  const mode = [8, 1, 5][phase] ?? 8;
  return (
    <details className="m4-panel" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>আজকের সব শেখা প্যাটার্ন · {bn(count)}টি · {['শুনুন', 'মনে করুন', 'বলুন'][phase] || 'শুনুন'}</summary>
      <>
        <p>{context} পরিস্থিতিতে উপযুক্ত শেখা গঠন দিয়ে নিজের তথ্য বলুন। অন্য গঠনগুলোর জন্য সংশ্লিষ্ট নমুনা অনুসরণ করুন।</p>
        <DailyPatternPractice day={day} step={mode} speak={speak} compact material={material} />
      </>
    </details>
  );
}
// Earlier phases are for practice only. Reviewing never advances the current server task.
function SceneSteps({ phase, scene, dialog, speed, day }) {
  const [study, set] = useState(null);
  const labels = ['১. শুনুন', '২. মনে করুন', '৩. বলুন'];
  return (
    <>
      <div className="ap-tabs ap-soft m4-tabs" role="group" aria-label="অনুশীলনের পর্ব">
        {labels.map((name, i) => (
          <button
            key={i}
            type="button"
            disabled={i > phase}
            aria-pressed={(study ?? phase) === i}
            onClick={() => {
              stopAudio();
              set(study === i || phase === i ? null : i);
            }}
          >
            {name}
            {i < phase ? <Check size={14} /> : i > phase ? <Lock size={13} aria-label="লক" /> : null}
          </button>
        ))}
      </div>
      {study != null && (
        <div className="m4-panel ap-stack">
          <b>পুনর্চর্চা · {labels[study]}</b>
          {study === 0 ? (
            <Examples {...{ day, speed }} g={scene} x={dialog} all />
          ) : (
            <WordReview {...{ day, speed, scene }} />
          )}
          <button
            type="button"
            className="fp-link"
            onClick={() => {
              stopAudio();
              set(null);
            }}
          >
            বর্তমান কাজে ফিরুন
          </button>
        </div>
      )}
    </>
  );
}
function WordReview({ day, speed, scene }) {
  const audio = useSituationAudio(day, speed);
  return (
    <>
      <SoundNotice audio={audio} />
      {[...scene.words, ...scene.chunks.map((word, i) => [word, scene.gaps[i]])].map(([word, meaning]) => (
        <details key={word}>
          <summary>{meaning}</summary>
          <Listen audio={audio} text={word} />
        </details>
      ))}
    </>
  );
}
function Examples({ day, speed, g, x, all }) {
  const audio = useSituationAudio(day, speed);
  return (
    <div className="ap-stack">
      <SoundNotice audio={audio} />
      <Bank audio={audio} g={g} x={x} all={all} />
    </div>
  );
}
