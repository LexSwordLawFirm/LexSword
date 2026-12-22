import React, { useState, useEffect, useRef } from 'react';
import { Check, Lock, Volume2, ChevronRight } from 'lucide-react';
import VoiceAnswer from './VoiceAnswer';
import { stopAudio } from './audioSession';
import { normal, recallFor, reviewFor } from './lexspeakCurriculum';

const labels = ['পড়ুন ও শুনুন', 'রিকল', 'শ্যাডোয়িং', 'শূন্যস্থান', 'বাক্য বাছুন', 'লিখুন', 'কুইজ', 'স্টুডিও'];
const dictionary = 'abcdefghijklmnopqrstuvwxyz'.split('');
const letterNames =
  'এ বি সি ডি ই এফ জি এইচ আই জে কে এল এম এন ও পি কিউ আর এস টি ইউ ভি ডাবলিউ এক্স ওয়াই জেড'.split(' ');
const count = (t) =>
  normal(t)
    .split(' ')
    .filter((w) => /[a-z]/.test(w)).length;
const heard = (s, target) => normal(s) === normal(target);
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
  return items.map((q, i) => {
    const selected = a[i],
      show = feedback && selected != null;
    return (
      <article key={i} className="ls-exercise-card">
        {q.source && <small className="ls-eyebrow">DAY {q.source}</small>}
        <p>
          <b>
            {i + 1}. {q.q}
          </b>
        </p>
        {q.audioText && (
          <button
            className="ls-secondary my-2"
            onClick={() =>
              speak(
                q.audioText,
                () => set({ ['heard' + i]: true }),
                () => set({ ['heard' + i]: 'read' }),
              )
            }
          >
            <Volume2 size={16} /> শুনুন {form['heard' + i] && '✓'}
          </button>
        )}
        {form['heard' + i] === 'read' && <p>অডিও চালু হয়নি। শব্দটি পড়ুন — {q.audioText}</p>}
        <div className="grid sm:grid-cols-3 gap-2 mt-3">
          {q.options.map((o, j) => (
            <button
              key={j}
              disabled={!!q.audioText && !form['heard' + i]}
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
            <b>
              {selected === q.answer ? 'অভিনন্দন, সঠিক!' : 'আবার দেখুন। সঠিক উত্তর — ' + q.options[q.answer]}
            </b>
            <p>{q.why}</p>
          </div>
        )}
      </article>
    );
  });
}
const directions = [
  'প্রথমে নিয়ম পড়ুন। প্রতিটি বাক্য শুনে শব্দ ও অর্থ মিলিয়ে নিন।',
  'আগের পাঠ থেকে মনে করে উত্তর দিন। ভুল হলে কারণ পড়ে আবার চেষ্টা করুন।',
  'বাক্যটি শুনে একই ছন্দে বলুন বা লিখুন। দশটি নমুনার শব্দ মিলিয়ে নিন।',
  'বাংলা দেখে ফাঁকা অংশ লিখুন। একাধিক ফাঁক থাকলে উত্তরগুলো একই ঘরে ক্রমানুসারে স্পেস দিয়ে লিখুন।',
  'বাংলার সঙ্গে অর্থ মেলে এমন বাক্যটি বেছে নিন।',
  'প্রথমে নিজে অনুবাদ করুন। উত্তর খুলে নমুনা মিলিয়ে প্রয়োজনে সংশোধন করুন। অন্য অনুবাদও সঠিক হতে পারে। এখানে শেখানো বাক্যটি লিখে অনুশীলন শেষ করুন।',
  'শব্দ, শোনা ও বাক্য গঠনের পরীক্ষা। সব প্রশ্নের উত্তর দিন। পাস নম্বর ৮০%।',
  'দশটি শব্দ বলুন বা লিখুন। এরপর কথোপকথন, কাল্পনিক ভূমিকায় উত্তর ও নিজের বক্তব্য শেষ করুন।',
];
export default function LessonStepFlow({ lesson: l, entry, review, save, speak, refresh, initialStep }) {
  const scope = entry.scope,
    day = l.day,
    n = entry.n;
  const [step, go] = useState(review ? 0 : (initialStep ?? (n === 8 ? 0 : n)));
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
    a = f.a || {},
    rows = l.rows;
  const questions = review
    ? reviewFor(review.days, review.type)
    : step === 1
      ? recallFor(day)
      : step === 4
        ? l.choices
        : step === 6
          ? l.quiz
          : null;
  const change = (patch) => {
    if (at.current !== step || !live.current || busy) return;
    const next = { ...latest.current, [step]: { ...latest.current[step], ...patch } };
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
  const listenCompleted = rows.filter((_, i) => Number(a[i] || 0) >= 6).length;
  const spokenWords = normal(f.words?.text || '').split(' ');
  const missing = rows.filter((r) => !spokenWords.includes(r.word));
  const rating = Object.values(f.rating || {}).reduce((total, v) => total + Number(v), 0);
  const ready = questions
    ? questions.every((q, i) => a[i] != null && (!q.audioText || f['heard' + i]))
    : step === 7
      ? f.words?.via &&
        missing.length === 0 &&
        min.every((x, i) => a[i]?.via && count(a[i].text) >= x) &&
        used >= (day <= 10 ? 1 : 3) &&
        rating >= 12 &&
        Object.values(f.rating || {}).filter(Number).length === 4
      : rows.every((r, i) =>
          step === 0
            ? Number(a[i] || 0) >= 6
            : step === 2
              ? a[i]?.via && heard(a[i].text, r.en)
              : step === 3
                ? normal(a[i]) === l.fills[i].answer
                : step === 5
                  ? a[i]?.seen && heard(a[i].text, r.en)
                  : false,
        );
  const submit = async () => {
    if (busy) return;
    if (!current) {
      navigate(Math.min(7, step + 1));
      return;
    }
    wait(true);
    try {
      const res = await save('submit', step, f);
      if (questions) {
        result(res);
        panel.current?.scrollIntoView({ block: 'start' });
      } else if (step === 7) await refresh(true);
      else {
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
    change({ a: {} });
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
      <section className="ls-step-panel space-y-4" key={step}>
        <h2 className="ls-step-title">
          {review ? reviewName + ' রিভিউ · ' + review.deadline : labels[step]}
        </h2>
        <p>
          {!review && step === 6 && day % 60 === 0 && (
            <b className="block">স্তর সমাপনী পরীক্ষা · আগের পাঠসহ {questions.length}টি প্রশ্ন</b>
          )}
          {review
            ? 'প্রতিটি পাঠ থেকে শব্দ ও বাক্য অনুশীলন। পাস নম্বর ৮০%।'
            : step === 1 && day === 1
              ? 'আজ আগের পাঠ নেই। নতুন দশটি শব্দ মনে করে বাছুন।'
              : directions[step]}
        </p>
        {!current && (
          <p className="ls-correct-box">এই ধাপটি শেষ হয়েছে। এখানে আবার চর্চা করলে আগের ফল অক্ষুণ্ণ থাকবে।</p>
        )}
        {bar}
        <fieldset disabled={busy || !!score?.passed} className="space-y-4 min-w-0">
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
                    বড় ও ছোট হাতের অক্ষর মিলিয়ে শুনুন। A, E, I, O, U সাধারণত স্বরবর্ণ। অক্ষরের নাম আর শব্দের ভেতরে
                    তার ধ্বনি আলাদা হতে পারে।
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
                            aria-label={'Listen ' + r.en + ' · ' + Math.min(6, Number(a[i] || 0)) + ' of 6'}
                            className={'ls-secondary ' + (Number(a[i] || 0) >= 6 ? 'bg-emerald-50' : '')}
                            disabled={i > 0 && Number(a[i - 1] || 0) < 6}
                            onClick={() =>
                              speak(
                                r.en,
                                () => put(i, Math.min(6, Number(a[i] || 0) + 1)),
                                () => notify('অডিও সম্পূর্ণ শোনা যায়নি। আবার শুনুন।'),
                              )
                            }
                          >
                            {Number(a[i] || 0) >= 6 ? <Check size={18} /> : <Volume2 size={18} />}
                            শুনুন · {Math.min(6, Number(a[i] || 0))}/৬
                          </button>
                          {i > 0 && Number(a[i - 1] || 0) < 6 && (
                            <small className="block text-slate-500 mt-1">আগের বাক্যটি ৬ বার শুনলে খুলবে।</small>
                          )}
                        </div>
                      </div>
                    ),
                  )}
                </article>
              ))}
              <p className="ls3-note">{listenCompleted}/{rows.length}টি বাক্য ৬ বার করে শোনা সম্পন্ন। পরের ধাপ খুলতে প্রতিটি বাক্য ৬ বার শুনুন।</p>
            </>
          ) : step === 2 ? (
            <>
              <p className="ls3-note">
                রেকর্ড এই ধাপেই শোনা যায়। রাখতে চাইলে ডাউনলোড করুন। শুধু লেখা অ্যাকাউন্টে সেভ হয়।
                ‘কথা থেকে লেখা’ অনলাইনে চলতে পারে। কাল্পনিক তথ্য ব্যবহার করুন।
              </p>
              {rows.map((r, i) => (
                <article key={i} className="ls-exercise-card">
                  <button className="ls-secondary" onClick={() => speak(r.en)}>
                    <Volume2 size={16} />
                    {r.en}
                  </button>
                  <p>{r.bn}</p>
                  <VoiceAnswer target={r.en} value={a[i]} onChange={(v) => put(i, v)} />
                </article>
              ))}
            </>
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
                    {normal(a[i]) === l.fills[i].answer ? 'সঠিক!' : 'ফাঁকে লিখুন — ' + l.fills[i].answer} ·{' '}
                    {r.en} {r.hint}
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
              <p className="ls3-note">
                রেকর্ড শুনে বা সরাসরি উত্তর লিখুন। শুধু লেখা সেভ হয়। ‘কথা থেকে লেখা’ অনলাইনে চলতে পারে। ব্যক্তিগত তথ্য বলবেন না।
              </p>
              <article className="ls-exercise-card">
                <b>প্রস্তুতি · বাংলা দেখে আজকের দশটি শব্দ একসঙ্গে বলুন বা লিখুন</b>
                <p className="mt-2">{rows.map((r) => r.meaning).join(' · ')}</p>
                <VoiceAnswer min={10} value={f.words} onChange={(words) => change({ words })} />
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
                  <VoiceAnswer min={min[i]} value={a[i]} onChange={(v) => put(i, v)} />
                </article>
              ))}
              <div className="ls-exercise-card">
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
        </fieldset>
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
            <button className="ls-primary" disabled={busy || (!!current && !ready)} onClick={submit}>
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
