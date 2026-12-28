import {GrammarField} from "./GrammarField";
import LearningGuide from "./LearningGuide";
import React, { useMemo, useState } from 'react';
import { Mic, Shuffle } from 'lucide-react';
import { buildDailySpeakingTasks, scenarios, roleFor } from './lexspeakOfflineEngine';
import { normal } from './lexspeakCurriculum';
import { Hear, clock } from './TeachingLesson';

import { roleHistory } from './fluencyProgress';
import VoiceAnswer from './VoiceAnswer';
import { writingTarget, analyzeWriting } from './writingRules';
const words = (t) =>
  normal(t || '')
    .split(' ')
    .filter((x) => /[a-z]/i.test(x)).length;
export function Writing({ ctx, f, change }) {
  const { course, l, plan } = ctx;
  const [label, prompt] = course.writing;
  const target = writingTarget(ctx.day);
  const check = analyzeWriting(f.composition || '', ctx.day, l.rows.map(r => r.word));
  return (
    <details className="fp">
      <summary>{label} · নিজের ভাষায় লিখুন</summary>
      <div className="fp-section">
        <LearningGuide compact steps={["প্রসঙ্গ পড়ে নিজের ইংরেজি উত্তর লিখুন।","শব্দের লক্ষ্য ও ব্যবহৃত শব্দ দেখুন; শেষে নিজে যাচাই করুন।"]} unlock="এটি বাড়তি চর্চা; মূল ধাপের শর্ত আলাদা।" benefit="নিজস্ব বাক্য গঠন ও লেখার অনুশীলন হয়।"/>
        <p>{prompt}</p>
        <b>{l.cue}</b>
        <p>প্রসঙ্গ · {course.scene.gist}</p>
        <GrammarField as="textarea" 
          className="ls-textarea"
          rows="5"
          aria-label={label}
          lang="en"
          maxLength={3000}
          placeholder="Write in English…"
          value={f.composition || ''}
          onChange={(e) => change({ composition: e.target.value })}
        />
        <p>
          {words(f.composition)} / {target.minWords} শব্দ · {check.uniqueWords}/{target.minUnique} ভিন্ন শব্দ · {check.sentences}/{target.minSentences} বাক্য
        </p>
        <p className={check.passed ? 'ls-correct-box' : 'ls3-note'}>
          {check.passed ? 'লেখার অনুশীলনের লক্ষ্য পূরণ হয়েছে।' : 'লক্ষ্য পূরণে আরও লিখুন; শুধু শব্দ গুনলেই হবে না।'}
        </p>
        <p>
          ব্যবহৃত শব্দ ·{' '}
          {l.rows
            .filter((r) => normal(f.composition).split(' ').includes(r.word))
            .map((r) => r.word)
            .join(', ') || '—'}
        </p>
        <details>
          <summary>নিজে যাচাই করুন</summary>
          <p>
            উদাহরণ · {course.scene.reply} {course.scene.close}
          </p>
          <p>
            {
              [
                'কর্তা ও ক্রিয়া মিলেছে?',
                'ঘটনার ক্রম স্পষ্ট?',
                'কাল ঠিক রেখে ঘটনা সাজিয়েছেন?',
                'হুবহু নকল না করে অর্থ রেখেছেন?',
                'সম্ভাষণ, অনুরোধ ও সময়সীমা আছে?',
                'তথ্য আর মতামত আলাদা করেছেন?',
              ][plan.band]
            }{' '}
            নিজের লেখাটি জোরে পড়ুন।
          </p>
        </details>
      </div>
    </details>
  );
}
export function ExtraGap({ ctx, f, change }) {
  const { scene: s } = ctx.course;
  const ok = normal(f.gap || '') === normal(s.right);
  return (
    <article className="fp">
      <b>ব্যাকরণ ও প্রসঙ্গ · বাড়তি চর্চা</b>
      <p>{s.replyBn}</p>
      <label>
        {s.gap}
        <input
          className="ls-input"
          value={f.gap || ''}
          maxLength={80}
          onChange={(e) => change({ gap: e.target.value, checkedGap: false })}
        />
      </label>
      <button className="fp-link" disabled={!f.gap} onClick={() => change({ checkedGap: true })}>
        মিলিয়ে দেখুন
      </button>
      {f.checkedGap && (
        <p className={ok ? 'ls-correct-box' : 'ls-error-box'}>
          {ok ? 'সঠিক। ' : 'নমুনা · '}
          {s.reply}
        </p>
      )}
    </article>
  );
}
export function SpokenTest({ ctx, f, change, review }) {
  const { day, l, course, speak } = ctx;
  const storyTask = !review && course.story?.prompts?.[2];
  const cue = review ? l.cue : storyTask?.question || course.scene.follow;
  const min = writingTarget(day).minWords;
  return (
    <details className="fp">
      <summary>
        <Mic size={17} /> তাৎক্ষণিক উত্তর · স্বমূল্যায়ন
      </summary>
      <div className="fp-section">
        <LearningGuide compact steps={[review
          ? "প্রশ্ন শুনে নিজের ভাষায় উত্তর দিন; আরেক দিনের একটি শব্দ জুড়ুন।"
          : "প্রশ্ন শুনে নোট ছাড়া নিজের ভাষায় উত্তর দিয়ে কথোপকথন চালিয়ে যান।",
          "নমুনা শুনে তিনটি মানদণ্ডে নিজেকে যাচাই করুন।"]} unlock="এটি কুইজের পাস নম্বরে যোগ হয় না।" benefit="তাৎক্ষণিক ইংরেজি উত্তর দেওয়ার অনুশীলন হয়।"/>
        {!review && <p>{storyTask ? 'আজকের গল্প: '+course.story.title+' · শেখা চাংক ও প্যাটার্ন দিয়ে উত্তর দিন।' : course.scene.reply}</p>}
        <Hear text={cue} speak={speak} />
        <VoiceAnswer value={f.spontaneous} min={min} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} onChange={(v) => change({ spontaneous: v })} />
        <details>
          <summary>নমুনা ও মূল্যায়ন</summary>
          <Hear text={review ? course.scene.reply : storyTask?.starter || course.scene.close} speak={speak} />
          {['সরাসরি উত্তর দিয়েছি', 'একটি নির্দিষ্ট তথ্য দিয়েছি', 'দীর্ঘ বিরতি ছাড়া বলেছি'].map((t, i) => (
            <label key={i} className="fp-check">
              <input
                type="checkbox"
                checked={!!f['criterion' + i]}
                onChange={(e) => change({ ['criterion' + i]: e.target.checked })}
              />
              {t}
            </label>
          ))}
          <p>{[0, 1, 2].filter((i) => f['criterion' + i]).length}/৩</p>
        </details>
      </div>
    </details>
  );
}

const categoryNames = [...new Set(scenarios.map((r) => r.category))];
export default function SpeakingWorkshop({ ctx }) {
  const { l, day, plan, session, speak, track, onClip } = ctx;
  const tasks = useMemo(() => buildDailySpeakingTasks(l, plan), [l, plan]);
  const dailyRole = roleFor(day);
  const [index, pick] = useState(0),
    [role, select] = useState(dailyRole),
    [round, step] = useState(0);
  const [answers, update] = useState({}),
    [recs, remember] = useState({});
  const done = [...(session.done || []), ...roleHistory(session)],
    task = tasks[index];
  const time = session.seconds || 0;
  function response(k, min) {
    const check = analyzeWriting(answers[k]?.text, day);
    const ready = check.passed && Boolean(recs[k]);
    return (
      <div key={k}>
        <VoiceAnswer
          value={answers[k]}
          min={min}
          minUnique={writingTarget(day).minUnique}
          minSentences={writingTarget(day).minSentences}
          onChange={(v) => update((prev) => ({ ...prev, [k]: v }))}
          onRecordingComplete={(clip) => {
            onClip(clip);
            remember((prev) => ({ ...prev, [k]: clip.seconds >= 1 }));
          }}
        />
        <button className="fp-pill" disabled={!ready || done.includes(k)} onClick={() => track({ check: k })}>
          {done.includes(k) ? '✓ চর্চা হয়েছে' : 'চর্চা সংরক্ষণ করুন'}
        </button>
      </div>
    );
  }
  const first = role.id + 'a';
  const activityDone = tasks.filter((t) => done.includes(t.id)).length;
  return (
    <section className="fp fp-lab">
      <div className="fp-line">
        <b>আজকের স্পিকিং চ্যালেঞ্জ</b>
        <b>
          {clock(time)} / {clock(plan.seconds)}
        </b>
      </div>
      <LearningGuide compact steps={["দিনের চ্যালেঞ্জ বা ভূমিকা বেছে নিন।","প্রশ্ন শুনে নিজের উত্তর বলুন; রেকর্ড শুনে যাচাই করুন।"]} unlock="এটি বাড়তি চর্চা; দিনের বাধ্যতামূলক ধাপের বিকল্প নয়।" benefit="বিভিন্ন পরিস্থিতিতে আত্মবিশ্বাসের সঙ্গে কথা বলতে পারবেন।"/>
      <progress className="fp-time" value={Math.min(time, plan.seconds)} max={plan.seconds} />
      <p>
        {
          [
            'একটি জিনিসের নাম বলুন, পাল্টা প্রশ্ন করুন।',
            'কারণ ও দ্বিতীয় একটি প্রশ্ন যোগ করুন।',
            'ঘটনা, সমস্যা ও সমাধান নিয়ে কথা বলুন।',
            'দুটি মত তুলনা করে একটি সমাধান দিন।',
            'প্রস্তাব দিন, দর-কষাকষি করুন এবং সিদ্ধান্ত বলুন।',
            'প্রেক্ষাপট, প্রমাণ, আপত্তি, জবাব ও উপসংহার দিয়ে টানা বলুন।',
          ][plan.band]
        }
      </p>
      <small>
        বাড়তি চর্চা। লক্ষ্যটি ভাগ করেও করা যায়। মোট রেকর্ডের সময় দেখানো হয়, এতে বিরতিও আছে। দীর্ঘতম রেকর্ড{' '}
        {clock(session.best || 0)}। অডিও ও এই চর্চার খসড়া পাতা ছাড়লে থাকবে না।
      </small>
      <details>
        <summary>
          দিনের অনুশীলন · {activityDone}/{tasks.length}
        </summary>
        <div className="fp-section">
          <select
            className="ls-select"
            aria-label="অনুশীলন বাছুন"
            value={index}
            onChange={(e) => pick(+e.target.value)}
          >
            {tasks.map((t, i) => (
              <option key={t.id} value={i}>
                {done.includes(t.id) ? '✓ ' : ''}
                {i + 1}. {t.type}
              </option>
            ))}
          </select>
          <p>
            <b>{task.prompt}</b>
          </p>
          {response(task.id, task.min)}
          <button className="fp-link" onClick={() => pick((index + 1) % tasks.length)}>
            পরের অনুশীলন →
          </button>
        </div>
      </details>
      <details open>
        <summary>ভূমিকায় কথা বলুন · {role.category}</summary>
        <div className="fp-section">
          <div className="fp-actions">
            <select
              className="ls-select"
              aria-label="ভূমিকা বাছুন"
              value={role.id}
              onChange={(e) => {
                select(scenarios.find((r) => r.id === e.target.value));
                step(0);
              }}
            >
              {categoryNames.map((g) => (
                <optgroup key={g} label={g}>
                  {scenarios
                    .filter((r) => r.category === g)
                    .map((r, i) => (
                      <option key={r.id} value={r.id}>
                        {g} {i + 1} · {r.title}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <button
              className="fp-link"
              onClick={() => {
                select(dailyRole);
                step(0);
              }}
            >
              আজকের ভূমিকা
            </button>
            <button
              className="fp-link"
              onClick={() => {
                select(scenarios[(scenarios.indexOf(role) + 1 + Math.floor(Math.random() * 99)) % 100]);
                step(0);
              }}
            >
              <Shuffle size={15} /> নতুন পরিস্থিতি
            </button>
          </div>
          <p>{role.task} আজকের একটি শব্দ ব্যবহার করুন।</p>
          <Hear text={role.opening} speak={speak} />
          {round === 0 ? response(first, task.min) : <p>{answers[first]?.text}</p>}
          {round === 0 ? (
            <button disabled={!done.includes(first)} className="fp-link" onClick={() => step(1)}>
              দ্বিতীয় প্রশ্ন নিন →
            </button>
          ) : (
            <>
              <Hear text={role.follow} speak={speak} />
              {response(role.id + 'b', task.min)}
              <button className="fp-link" onClick={() => step(0)}>
                প্রথম প্রশ্নে ফিরুন
              </button>
            </>
          )}
        </div>
      </details>
      <small>উপরের বাধ্যতামূলক চর্চা ও নিচের স্বমূল্যায়ন সম্পন্ন করুন। এখানে বাড়তি অনুশীলন করতে পারেন।</small>
    </section>
  );
}
