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
import SpeakingWorkshop, { SpokenTest, Writing, ExtraGap } from './SpeakingWorkshop';
import { assess } from './fluencyProgress';
import AppliedEnglish from './AppliedEnglish';
import VoiceAnswer from './VoiceAnswer';
import { stopAudio } from './audioSession';
import { normal, recallFor, reviewFor } from './lexspeakCurriculum';

const labels = ['পড়ুন, শুনুন ও বলুন', 'রিকল', 'শ্যাডোয়িং', 'শূন্যস্থান', 'বাক্য বাছুন', 'লিখুন', 'কুইজ', 'স্টুডিও'];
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
function Test({ items, form, put, set, speak, feedback }) {
  const a = form.a || {};
  // Shuffle presentation only. Draft and answer keys always keep the original indices.
  const order = React.useMemo(() => {
    const ids = items.map((_, i) => i);
    for (let k = ids.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [ids[k], ids[j]] = [ids[j], ids[k]];
    }
    return ids;
  }, [items]);
  return order.map((i, displayed) => {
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
  });
}
const directions = [
  'দশটি বাক্য পড়ে অর্থ বুঝুন, শুনুন ও জোরে বলুন। তারপর নিচে দৈনন্দিন, ভ্রমণ ও কর্মক্ষেত্রে নিজের কথা বলুন।',
  'পুরোনো ও নতুন পাঠ মিলিয়ে উত্তর দিন। ভুল হলে কারণ পড়ে আবার চেষ্টা করুন।',
  'ধীর গতি থেকে স্বাভাবিক গতিতে শুনুন। প্রতিটি বাক্য ছয়বার রেকর্ড করে শুনুন। শেষে যা বলেছেন তা লিখে মিলিয়ে নিন।',
  'বাংলা দেখে ফাঁকা অংশ লিখুন। একাধিক ফাঁক থাকলে উত্তরগুলো একই ঘরে ক্রমানুসারে স্পেস দিয়ে লিখুন।',
  'অর্থ মিলিয়ে বাক্য বাছুন। ভুল খুঁজে ঠিক করুন ও প্রসঙ্গ অনুযায়ী উত্তর দিন।',
  'প্রথমে নিজে অনুবাদ করুন। উত্তর খুলে নমুনা মিলিয়ে প্রয়োজনে সংশোধন করুন। অন্য অনুবাদও সঠিক হতে পারে। এখানে শেখানো বাক্যটি লিখে অনুশীলন শেষ করুন।',
  'শব্দ, শোনা ও বাক্য গঠনের পরীক্ষা। সব প্রশ্নের উত্তর দিন। পাস নম্বর ৮০%।',
  'দৈনন্দিন, ভ্রমণ ও কর্মক্ষেত্রের চর্চা ক্রমানুসারে পাস করুন। এরপর নিজের বক্তব্য ও মূল্যায়ন শেষ করুন।',
];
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
  const anchor = useRef(null);
  const [forms, update] = useState(entry.forms || {}),
    [busy, wait] = useState(false),
    [notice, notify] = useState(''),
    [score, result] = useState(null);
  const panel = useRef(),
    latest = useRef(forms),
    at = useRef(step),
    live = useRef(true);
  at.current = step;
  const current = review || step === n,
    f = forms[step] || {},
    rows = l.rows,
    learning = !review && step === 0,
    a = learning ? listenFlags(f.a, rows) : f.a || {};
  const sourceDay = review ? review.days[review.days.length - 1] : day;
  const course = React.useMemo(() => getTeachingLesson(sourceDay), [sourceDay]);
  const track = (event) => coach.record(event, Math.max(frontier, sourceDay), today, sourceDay);
  const onClip = (clip) => {
    if (clip.seconds > 0) track({ seconds: clip.seconds, best: clip.seconds });
  };
  const ctx = {
    day: sourceDay,
    l: review ? lessonAt(sourceDay) : l,
    course,
    plan: course.plan,
    session: coach.state.days?.[sourceDay] || {},
    speak,
    track,
    onClip,
    today,
    state: coach.state,
  };
  // Never reinterpret saved numeric options using a different question order.
  const upgraded = f.edition === EDITION || (!f.edition && edition === EDITION && Object.keys(f).length === 0);
  const questions = React.useMemo(() => {
    if (review) return upgraded ? masterySet(review.days, review.type) : reviewFor(review.days, review.type);
    if (step === 1) return upgraded ? recallSet(day) : recallFor(day);
    if (step === 4) return upgraded ? choiceSet(day) : l.choices;
    if (step === 6) return upgraded ? dailyQuiz(day) : l.quiz;
    return null;
  }, [upgraded, day, step, review, l.choices, l.quiz]);
  const change = (patch) => {
    if (at.current !== step || !live.current || busy) return;
    const next = {
      ...latest.current,
      [step]: { ...latest.current[step], ...patch, ...(questions && upgraded ? { edition: EDITION } : {}) },
    };
    if (learning) next[step].a = listenFlags(next[step].a, rows);
    latest.current = next;
    update(next);
    result(null);
    notify('');
    if (current) save('draft', step, next[step]);
  };
  const put = (i, v) => change({ a: { ...latest.current[step]?.a, [i]: v } });
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      stopAudio();
    };
  }, []);
  function navigate(j) {
    if (j !== step) status(null);
    stopAudio();
    go(j);
    notify('');
    result(null);
    panel.current?.scrollIntoView({ block: 'start' });
  }
  const min = [1, 1, 2].map((x, i) =>
    i < 2
      ? day <= 10
        ? 2
        : day <= 60
          ? 4
          : 6
      : day === 180
        ? 60
        : day > 120
          ? 30
          : day > 60
            ? 16
            : day > 10
              ? 8
              : 4,
  );
  const used = rows.filter((r) =>
    normal(a[2]?.text || '')
      .split(' ')
      .includes(r.word),
  ).length;

  const spokenWords = normal(f.words?.text || '').split(' ');
  const missing = rows.filter((r) => !spokenWords.includes(r.word));
  const rating = Object.values(f.rating || {}).reduce((total, v) => total + Number(v), 0);
  const complete = !current || (gate?.step === step && gate.ready);
  const ready = questions
    ? questions.every((q, i) => a[i] != null && (!q.audioText || f['heard' + i] === true))
    : step === 7
      ? rating >= 12 && Object.values(f.rating || {}).filter(Number).length === 4
      : step === 2 ||
        rows.every((r, i) =>
          step === 0
            ? a[i] === true
            : step === 3
              ? normal(a[i]) === l.fills[i].answer
              : step === 5 && a[i]?.seen && heard(a[i].text, r.en),
        );
  // Keep v3's original answer format. These fields are built only after the
  // corresponding recording and transcription tasks have passed on the server.
  const verified = (active) => {
    if (review) return active;
    if (learning) return { ...active, a: listenFlags(active.a, rows) };
    const saved = gate?.saved || {};
    if (step === 2)
      return {
        ...active,
        a: Object.fromEntries(
          rows.map((row, i) => [
            i,
            {
              ...active.a?.[i],
              text: row.en,
              via: 'playback',
              listenCount: 6,
              recordCount: 6,
              writingDone: true,
            },
          ]),
        ),
      };
    if (step === 5) return { ...active, composition: saved.write };
    if (step === 7)
      return {
        ...active,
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
      const active = latest.current[step] || {};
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
        track({
          items: ['pronunciation', 'fluency'].map((skill, i) => ({ skill, value: 20 * Number(f.rating[i]) })),
        });
        await refresh(true);
      } else {
        if (step === 5)
          track({
            items: rows.map((r, i) => ({
              skill: 'grammar',
              source: day,
              row: i,
              ok: heard(a[i].first || a[i].text, r.en),
            })),
          });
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
    change({ a: {}, ...Object.fromEntries(questions.map((q, i) => ['heard' + i, false])) });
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
  const appliedPractice = (current || [0, 1, 7].includes(step)) && (
    <div ref={anchor} className="m4-anchor">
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
  return (
    <div className="ls-stepflow ls3-flow" ref={panel}>
      {!review && (
        <nav className="ls-stepper">
          {labels.map((s, i) => (
            <button
              key={s}
              disabled={busy || i > n || !!score?.passed}
              onClick={() => navigate(i)}
              className={'ls-stepper-item ' + (i < n ? 'is-done ' : '') + (i === step ? 'is-active' : '')}
            >
              <span className="ls-stepper-icon">
                {i < n ? <Check size={15} /> : i > n ? <Lock size={14} /> : i + 1}
              </span>
              {s}
            </button>
          ))}
        </nav>
      )}
      {!review && <Profile ctx={ctx} />}
      <section className="ls-step-panel space-y-4" key={step}>
        <h2 className="ls-step-title">{review ? reviewName + ' রিভিউ · ' + review.deadline : labels[step]}</h2>
        <p>
          {!review && step === 6 && day % 60 === 0 && (
            <b className="block">স্তর সমাপনী পরীক্ষা · আগের পাঠসহ {questions.length}টি প্রশ্ন</b>
          )}
          {review
            ? 'প্রতিটি পাঠের শব্দ ও বাক্য যাচাই করুন। পাস নম্বর ৮০%।'
            : step === 1 && day === 1
              ? 'নতুন শব্দ মনে করুন। বাক্যও শুনে দেখুন।'
              : directions[step]}
        </p>
        {!current && (
          <p className="ls-correct-box">এই ধাপটি শেষ হয়েছে। এখানে আবার চর্চা করলে আগের ফল অক্ষুণ্ণ থাকবে।</p>
        )}
        {questions && (
          <p className="ls3-note">
            {questions.filter((q, i) => a[i] != null).length}/{questions.length}টি উত্তর · পাস{' '}
            {review || step === 6 ? '৮০' : '১০০'}%
            {!upgraded && edition === EDITION ? ' · আগের প্রশ্নে শুরু করা সেট' : ''}
          </p>
        )}
        {bar}
        <fieldset disabled={busy || !!score?.passed} className="space-y-4 min-w-0">
          {!review && step === 0 && <TeachingLesson ctx={ctx} />}
          {!review && !current && step === 3 && <ExtraGap ctx={ctx} f={f} change={change} />}
          {!review && !current && step === 5 && <Writing ctx={ctx} f={f} change={change} />}
          {(review || step !== 0) && appliedPractice}
          {!review && step === 7 && <SpeakingWorkshop ctx={ctx} />}
          {questions ? (
            <Test
              items={questions}
              form={f}
              put={put}
              set={change}
              speak={speak}
              feedback={!!score || (!review && step === 4) || !current}
            />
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
              {l.patterns.map((p, j) => (
                <article className="ls-pattern-card" key={j}>
                  <small className="ls-eyebrow">PATTERN 0{j + 1}</small>
                  <h4>{p}</h4>
                  <p>{l.patternExplanations[j]}</p>
                  {rows.map((r, i) =>
                    r.p !== j ? null : (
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
                          <small className="block text-slate-500 mt-1">শুনে সঙ্গে সঙ্গে বাক্যটি জোরে বলুন।</small>
                        </div>
                      </div>
                    ),
                  )}
                </article>
              ))}
              <p className="ls3-note">
                {rows.filter((_, i) => a[i] === true).length}/{rows.length} · প্রতিটি বাক্য পড়ুন, শুনুন এবং মুখে বলুন।
              </p>
            </>
          ) : step === 2 ? (
            current ? null : (
              <>
                <p className="ls3-note">
                  প্রতিটি বাক্যের জন্য একই ক্রম অনুসরণ করুন: একবার শুনুন → চেপে ধরে বা ট্যাপ করে মুখে বলুন ও রেকর্ড করুন।
                  এভাবে ৬ বার শুনে ৬ বার রেকর্ড করুন। তারপর বাক্যটি টাইপ করুন অথবা কথা থেকে লেখা তৈরি করুন। লেখা সঠিক
                  হলে পরের বাক্য খুলবে। সব বাক্য শেষ না হলে পরের ধাপে যেতে পারবেন না।
                </p>
                {rows.map((r, i) => {
                  const item = a[i] && typeof a[i] === 'object' ? a[i] : {};
                  const listenCount = Number(item.listenCount || 0);
                  const recordCount = Number(item.recordCount || 0);
                  const written = heard(item.text || '', r.en);
                  const complete = shadowDone(item, r);
                  const previousComplete = rows.slice(0, i).every((prior, j) => shadowDone(a[j], prior));
                  return (
                    <article
                      key={i}
                      className={
                        'ls-exercise-card border ' +
                        (complete
                          ? 'border-emerald-200 bg-[#f0f7f4]'
                          : !previousComplete
                            ? 'border-[#dce7e3] bg-[#f3f7f5]'
                            : 'border-[#d7e2ef] bg-[#f1f6fc]')
                      }
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <b>
                          {i + 1}. {r.en}
                        </b>
                        <span className="text-xs font-semibold text-slate-500">
                          {complete ? (
                            '✓ সম্পন্ন'
                          ) : !previousComplete ? (
                            <>
                              <Lock size={13} className="inline-block mr-1" /> লক
                            </>
                          ) : (
                            'চলমান'
                          )}
                        </span>
                      </div>
                      <p className="text-slate-600">{r.bn}</p>
                      {!previousComplete ? (
                        <p className="ls3-note mt-3">
                          আগের বাক্যটির ৬ বার শোনা, ৬ বার রেকর্ড এবং লেখা সম্পন্ন হলে এটি খুলবে।
                        </p>
                      ) : complete ? (
                        <div className="ls-correct-box mt-3">
                          <b>এই বাক্যটি সম্পন্ন হয়েছে।</b>
                          <p>শোনা: ৬/৬ · বলা ও রেকর্ড: ৬/৬ · লেখা সম্পন্ন</p>
                        </div>
                      ) : (
                        <>
                          <Rhythm row={r} day={day} />
                          <div className="grid grid-cols-2 gap-2 mt-3">
                            <div className="rounded-xl border border-[#d8e5f3] bg-[#e8f1fb] p-3 text-center">
                              <b className="block text-lg">{listenCount}/৬</b>
                              <small>শোনা</small>
                            </div>
                            <div className="rounded-xl border border-[#e9e0cf] bg-[#f7f2e8] p-3 text-center">
                              <b className="block text-lg">{recordCount}/৬</b>
                              <small>মুখে বলা ও রেকর্ড</small>
                            </div>
                          </div>
                          {listenCount === recordCount && listenCount < 6 && (
                            <button
                              type="button"
                              className="ls-secondary mt-3"
                              onClick={() =>
                                speak(
                                  r.en,
                                  () =>
                                    put(i, {
                                      ...item,
                                      listenCount: Math.min(6, listenCount + 1),
                                      recordReady: false,
                                    }),
                                  () => notify('বাক্যটি সম্পূর্ণ শোনা যায়নি। আবার শুনুন।'),
                                )
                              }
                            >
                              <Volume2 size={17} /> আবার শুনুন · {listenCount + 1} / ৬
                            </button>
                          )}
                          {listenCount > recordCount && recordCount < 6 && (
                            <div className="mt-3">
                              <p className="font-semibold text-[#8a5a25] mb-2">
                                এবার বাক্যটি মুখে বলুন। চেপে ধরে বলুন অথবা ট্যাপ করে রেকর্ড শুরু/বন্ধ করুন।
                              </p>
                              <VoiceAnswer
                                key={recordCount}
                                recordOnly
                                value={item}
                                onChange={(v) => put(i, { ...item, ...v })}
                                onRecordingComplete={() => put(i, { ...item, recordReady: true })}
                              />
                            </div>
                          )}
                          {listenCount > recordCount && recordCount < 6 && item.recordReady && (
                            <div className="mt-3 rounded-xl border border-[#cfe3da] bg-[#edf7f2] p-3">
                              <p className="font-semibold text-[#176b55] mb-3">
                                নিজের রেকর্ড শুনে নমুনার জোর ও ছন্দ মিলিয়ে নিন। রেকর্ডটি শুধু এইবারের জন্য।
                                <Hear text={r.en} speak={speak}>
                                  নমুনা আবার শুনুন
                                </Hear>
                              </p>
                              <button
                                type="button"
                                className="ls-primary w-full"
                                onClick={() =>
                                  put(i, {
                                    ...item,
                                    recordReady: false,
                                    recordCount: Math.min(6, recordCount + 1),
                                  })
                                }
                              >
                                <Check size={17} /> রেকর্ড সম্পন্ন
                              </button>
                            </div>
                          )}
                          {listenCount >= 6 && recordCount >= 6 && (
                            <div className="mt-3">
                              <p className="font-semibold text-emerald-800 mb-2">
                                ৬ বার অনুশীলন সম্পন্ন। এবার বাক্যটি নিজে লিখুন অথবা “কথা থেকে লেখা” ব্যবহার করুন।
                              </p>
                              <VoiceAnswer
                                textOnly
                                target={r.en}
                                value={item}
                                onChange={(v) => put(i, { ...item, ...v, writingDone: false })}
                              />
                              <p className={written ? 'ls-correct-box mt-2' : 'ls3-note mt-2'}>
                                {item.text
                                  ? written
                                    ? 'নমুনা বাক্যের সঙ্গে লেখা মিলে গেছে।'
                                    : 'শব্দগুলো এখনও মেলেনি। নিচের ইঙ্গিত দেখে ঠিক করুন।'
                                  : 'বাক্যটি লিখুন অথবা কথা থেকে লেখা ব্যবহার করুন।'}
                              </p>
                              {item.text && !written && <WordDiff text={item.text} model={r.en} />}
                              <button
                                type="button"
                                className="ls-primary w-full mt-3"
                                disabled={!written}
                                onClick={() => put(i, { ...item, via: item.via || 'typed', writingDone: true })}
                              >
                                <Check size={17} /> লেখা সম্পন্ন
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </article>
                  );
                })}
                <p className="ls3-note">
                  {rows.filter((r, i) => shadowDone(a[i], r)).length}/{rows.length}টি বাক্য সম্পূর্ণ। সবগুলো শেষ হলে
                  পরের ধাপ খুলবে।
                </p>
              </>
            )
          ) : step === 3 ? (
            rows.map((r, i) => (
              <article key={i} className="ls-exercise-card">
                <label>
                  <b>
                    {i + 1}. {l.fills[i].prompt}
                  </b>
                  <p>{r.bn}</p>
                  <input
                    className="ls-input"
                    maxLength={120}
                    value={a[i] || ''}
                    onChange={(e) => {
                      put(i, e.target.value);
                      change({ ['check' + i]: false });
                    }}
                  />
                </label>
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
            ))
          ) : step === 5 ? (
            rows.map((r, i) => {
              const val = a[i] || {},
                match = heard(val.text, r.en);
              return (
                <article key={i} className="ls-exercise-card">
                  <small>
                    Pattern {r.p + 1} · {r.j + 1}
                  </small>
                  <label>
                    <p>
                      <b>{r.bn}</b>
                    </p>
                    <textarea
                      className="ls-textarea"
                      value={val.text || ''}
                      maxLength={400}
                      onChange={(e) => put(i, { ...val, text: e.target.value })}
                    />
                  </label>
                  {!val.seen ? (
                    <button
                      className="ls-secondary mt-2"
                      disabled={count(val.text) < Math.max(1, Math.ceil(count(r.en) * 0.7))}
                      onClick={() => put(i, { ...val, seen: true, first: val.text })}
                    >
                      <Lock size={15} /> উত্তর দেখুন
                    </button>
                  ) : (
                    <div className={match ? 'ls-correct-box' : 'ls-error-box'}>
                      <b>
                        {match ? 'চমৎকার! ' : 'নমুনা — '}
                        {r.en}
                      </b>
                      {!match && <WordDiff text={val.text} model={r.en} />}
                      <p>{r.hint}</p>
                    </div>
                  )}
                </article>
              );
            })
          ) : (
            <>
              {!current && (
                <>
                  <p className="ls3-note">
                    রেকর্ড শুনে বা সরাসরি উত্তর লিখুন। শুধু লেখা সেভ হয়। ‘কথা থেকে লেখা’ অনলাইনে চলতে পারে। ব্যক্তিগত
                    তথ্য বলবেন না।
                  </p>
                  <article className="ls-exercise-card">
                    <b>প্রস্তুতি · বাংলা দেখে আজকের দশটি শব্দ একসঙ্গে বলুন বা লিখুন</b>
                    <p className="mt-2">{rows.map((r) => r.meaning).join(' · ')}</p>
                    <VoiceAnswer
                      onRecordingComplete={onClip}
                      min={10}
                      value={f.words}
                      onChange={(words) => change({ words })}
                    />
                    <details className="mt-2">
                      <summary>শব্দগুলো মিলিয়ে নিন</summary>
                      <p>{rows.map((r) => r.word).join(' · ')}</p>
                    </details>
                    {f.words && (
                      <p className={missing.length ? warn : 'ls-correct-box'}>
                        {missing.length
                          ? 'এখনও মেলেনি — ' + missing.map((r) => r.word).join(', ')
                          : 'দশটি শব্দই মিলেছে।'}
                      </p>
                    )}
                  </article>
                  {[
                    'নিজের অভিজ্ঞতা · ' + l.title,
                    l.role + ' · ' + l.brief,
                    day === 180
                      ? 'চূড়ান্ত শুনানি · ঘটনা, শর্ত, প্রমাণ, পাল্টা যুক্তি ও প্রতিকারসহ অন্তত ৬০ শব্দ বলুন।'
                      : 'নিজের বক্তব্য · আজকের প্যাটার্ন দিয়ে একটি দৃশ্য সাজিয়ে বলুন।',
                  ].map((label, i) => (
                    <article key={i} className="ls-exercise-card">
                      <p>
                        <b>
                          {i + 1}. {label}
                        </b>
                      </p>
                      {i !== 2 ? (
                        <>
                          <button className="ls-secondary my-2" onClick={() => speak(i ? l.partner : l.cue)}>
                            <Volume2 size={16} />
                            {i ? l.partner : l.cue}
                          </button>
                          {i === 1 && (
                            <details>
                              <summary>একটি নমুনা শুনে নিন</summary>
                              <button onClick={() => speak(l.model)}>{l.model} 🔊</button>
                            </details>
                          )}
                        </>
                      ) : (
                        <>
                          <p>{l.patterns.join(' / ')}</p>
                          <p className="text-blue-800">{rows.map((r) => r.word).join(' · ')}</p>
                          <p>
                            ব্যবহৃত শব্দ {used} / অন্তত {day <= 10 ? 1 : 3}
                          </p>
                        </>
                      )}
                      <p>নিজে অন্তত {min[i]}টি শব্দ বলুন বা লিখুন।</p>
                      <VoiceAnswer
                        onRecordingComplete={onClip}
                        min={min[i]}
                        value={a[i]}
                        onChange={(v) => put(i, v)}
                      />
                    </article>
                  ))}
                </>
              )}
              <div className="ls-exercise-card">
                <p>
                  নিজের রেকর্ড শুনে নম্বর দিন। ১ মানে প্রায়ই আটকে যাচ্ছেন, ৩ মানে বিরতি নিয়ে বোঝাতে পারেন, ৫ মানে
                  স্পষ্ট ও স্বচ্ছন্দ। এটি নিজের মূল্যায়ন।
                </p>
                <b>নিজের মূল্যায়ন · {rating}/20 · অন্তত ১২ প্রয়োজন</b>
                {['স্পষ্ট উচ্চারণ', 'সাবলীলতা', 'সঠিক বাক্য', 'বিষয়বস্তু'].map((s, i) => (
                  <label key={s} className="flex justify-between py-2">
                    {s}
                    <select
                      className="border px-3"
                      value={f.rating?.[i] || 0}
                      onChange={(e) => change({ rating: { ...f.rating, [i]: Number(e.target.value) } })}
                    >
                      {[0, 1, 2, 3, 4, 5].map((x) => (
                        <option key={x} value={x}>
                          {x || 'বাছুন'}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </>
          )}
          {!review && step === 0 && appliedPractice}
          {(review || step === 6) && <SpokenTest ctx={ctx} f={f} change={change} review={review} />}
        </fieldset>
        {current && !score?.passed && (
          <div className="m4-gate" data-ready={!!complete}>
            <span role="status">{gate?.step === step ? gate.label : 'বাধ্যতামূলক চর্চা লোড হচ্ছে…'}</span>
            {!complete && (
              <button className="fp-link" onClick={() => anchor.current?.scrollIntoView({ block: 'start' })}>
                বাকি চর্চায় যান <ChevronRight size={16} />
              </button>
            )}
            {complete && !ready && (
              <span>
                {step === 7
                  ? 'স্বমূল্যায়নে অন্তত ১২/২০ লাগবে। কম হলে আরও চর্চা করে আবার মূল্যায়ন করুন।'
                  : 'এবার মূল পাঠের বাকি কাজ শেষ করুন।'}
              </span>
            )}
          </div>
        )}
        {notice && (
          <p role="alert" className={warn}>
            {notice}
          </p>
        )}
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
                      : 'সেভ করে এগিয়ে যান'}
              <ChevronRight size={16} />
            </button>
          ))}
      </section>
    </div>
  );
}
