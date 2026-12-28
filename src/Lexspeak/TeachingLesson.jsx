import LearningGuide from "./LearningGuide";
import { DailyReading } from './ExpandedContentPanels';
import { PreparationPatterns } from './DailyPatternPractice';
import { practicePatterns } from './patternPractice';
import { additionalPreparationExamples } from './patternListeningLayout';
import { lessonOverview } from './lessonOverview';
import React, { useState } from 'react';
import { Volume2, ArrowRight, Headphones, BookOpen } from 'lucide-react';
import { normal } from './lexspeakCurriculum';
import {
  names,
  lessonAt,
  sceneAt,
  turns,
  contextual,
  wordQuestion,
  roleListening,
  hintFor,
} from './lexspeakTeachingContent';
import { average, revisionFor, epoch } from './fluencyProgress';
import VoiceAnswer from './VoiceAnswer';
import './fluency.css';
import { writingTarget } from './writingRules';

export const clock = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
export function Hear({ text, speak, children }) {
  return (
    <button type="button" className="fp-hear" onClick={() => speak(text)}>
      <Volume2 size={16} />
      <span lang="en">{children || (Array.isArray(text) ? text.join(' ') : text)}</span>
    </button>
  );
}
// Freeze a short personalised set while it is being attempted. New results
// may change the next set, but can never move answers in the current one.
function SkillPractice({ ctx, weakest, stretch }) {
  const { day, course, l, speak, track, session } = ctx;
  const [items] = useState(() => {
    const prior = Math.max(1, day - 1);
    const recall = wordQuestion(prior, (day + 2) % 10, 0);
    const listening = wordQuestion(day, (day + 4) % 10, 1);
    const edit = contextual(day, 'edit');
    if (weakest === 'vocabulary') return [recall, wordQuestion(day, day % 10, 0), listening];
    if (weakest === 'comprehension') return [listening, contextual(prior, 'listen'), edit];
    if (weakest === 'grammar') return [contextual(prior, 'gap'), edit, recall];
    return [recall, edit, stretch && day >= 31 ? roleListening(day) : listening];
  });
  const [i, go] = useState(0),
    [answer, choose] = useState(null),
    [played, set] = useState(null),
    [reply, put] = useState({});
  const unlocked = session.done?.includes('independent');
  const q = items[i],
    correct = answer === q.answer;
  if (unlocked)
    return (
      <div className="fp-inset">
        <b>✓ তিনটি পেরিয়েছেন · নোট ছাড়া বলুন</b>
        <p>{course.scene.gist}</p>
        <Hear text={l.cue + ' ' + course.scene.follow} speak={speak}>
          প্রশ্ন শুনুন
        </Hear>
        <p>
          {day <= 30
            ? 'একটি উত্তর আর একটি পাল্টা প্রশ্ন দিন।'
            : day <= 90
              ? 'নিজের অভিজ্ঞতা থেকে কারণ ও ফলাফল যোগ করুন।'
              : 'একই কথা দুইভাবে বলুন। একবার আনুষ্ঠানিক ভঙ্গিতে, একবার বন্ধুর মতো।'}
        </p>
        <VoiceAnswer min={writingTarget(day).minWords} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} value={reply} onChange={put} />
      </div>
    );
  return (
    <div className="fp-inset">
      <b>ব্যক্তিগত অনুশীলন · {i + 1}/৩</b>
      <p>তিনটি ঠিক হলে নোট ছাড়া বলার চ্যালেঞ্জ খুলবে।</p>
      <p>{q.q}</p>
      {q.audioText && (
        <button
          className="fp-link"
          onClick={() =>
            speak(
              q.audioText,
              () => set(i),
              () => set('read'),
            )
          }
        >
          ▶ শুনুন
        </button>
      )}
      {played === 'read' && <p>{Array.isArray(q.audioText) ? q.audioText.join(' ') : q.audioText}</p>}
      <div className="fp-actions">
        {q.options.map((opt, j) => (
          <button
            key={j}
            className="ls-option"
            disabled={answer != null || (q.audioText && played == null)}
            onClick={() => {
              choose(j);
              if (played !== 'read')
                track({ items: [{ skill: q.skill, source: q.source, row: q.row, ok: j === q.answer }] });
            }}
          >
            {opt}
          </button>
        ))}
      </div>
      {answer != null && (
        <>
          <p className={correct ? 'ls-correct-box' : 'ls-error-box'}>
            {correct ? 'সঠিক। ' : 'আবার চেষ্টা করুন। '}
            {q.why}
          </p>
          <button
            className="fp-link"
            onClick={() => {
              if (correct && i === 2) track({ check: 'independent' });
              else if (correct) go(i + 1);
              choose(null);
              set(null);
            }}
          >
            {!correct ? 'আবার দিন' : i === 2 ? 'চ্যালেঞ্জ খুলুন' : 'পরের প্রশ্ন →'}
          </button>
        </>
      )}
    </div>
  );
}

export function Profile({ ctx }) {
  const { state, today, day, l, course, plan, speak, track, session } = ctx;
  const { weakest, due, count, stretch } = revisionFor(state, day, epoch(today));
  const [selected, set] = useState('');
  const [practice, put] = useState({});
  const card = due.includes(selected) ? selected : due[0];
  const [source, row, s] = card?.split(':') || [];
  const target = source && lessonAt(+source),
    r = target?.rows[+row],
    model = r?.en || (source && sceneAt(+source).reply);
  const reviewAudio =
    target && (+row === -2 ? roleListening(+source).audioText : +row === -1 ? turns(+source).join(' ') : model);
  const reviewHint = target && (+row === -2 ? target.brief : r?.bn || sceneAt(+source).gist);
  const skill = { g: 'grammar', v: 'vocabulary', c: 'comprehension' }[s];
  const focus = {
    grammar: 'শূন্যস্থান পূরণের আগে কর্তা আর ক্রিয়াটি আলাদা করে বলুন।',
    vocabulary: 'ইংরেজি ঢেকে বাংলা দেখে শব্দ বলুন। পরে নতুন বাক্যে ব্যবহার করুন।',
    comprehension: 'লেখা না দেখে দুবার শুনুন। প্রথমে বিষয়, পরে নির্দিষ্ট তথ্য বলুন।',
    pronunciation: 'রেকর্ডের সঙ্গে নমুনা মিলিয়ে একবারে একটি শব্দের জোর ঠিক করুন।',
    fluency: 'স্টুডিওতে নোট ছাড়া ছোট উত্তর দিয়ে শুরু করুন। দ্বিতীয়বার একটি কারণ যোগ করুন।',
  };
  const active = weakest === 'fluency' || weakest === 'pronunciation';
  const overview = React.useMemo(() => lessonOverview(day, l, course, ctx.material), [day, l, course, ctx.material]);
  return (
    <section className="fp fp-profile">
      <div className="fp-line">
        <b>{plan.name}</b>
        <small>DAY {day} / 180</small>
      </div>
      <div className="fp-metrics">
        {[
          [overview.sentences, 'বাক্য ও উদাহরণ', overview.patterns + 'টি প্যাটার্ন'],
          [overview.words, 'নতুন ও পুরোনো শব্দ', overview.chunks + 'টি আলাদা চাংক'],
          [overview.dialogueLines, 'সংলাপের আলাদা লাইন'],
          [clock(overview.studioSeconds), 'স্টুডিওতে ন্যূনতম বক্তব্য'],
        ].map(([n, label, detail]) => (
          <div key={label}>
            <strong>{n}</strong>
            <small>{label}</small>
            {detail && <small className="block">{detail}</small>}
          </div>
        ))}
      </div>
      <small>মূল পাঠ, প্রস্তুতি, দৈনিক প্যাটার্ন ও তিনটি পরিস্থিতির পৃথক বাক্য, শব্দ, চাংক ও সংলাপ। Reading ও কুইজের প্রশ্ন আলাদা।</small>
      {!ctx.materialState?.data && <p role="status">{ctx.materialState?.error||"পরিস্থিতির পাঠ লোড হচ্ছে…"} বর্তমান সংখ্যা সাময়িক। {ctx.materialState?.error&&<button type="button" className="fp-link" onClick={ctx.retryMaterial}>আবার চেষ্টা করুন</button>}</p>}
      <details open={count > 0 || undefined}>
        <summary>
          আমার পাঁচ দক্ষতা
          {count > 0 ? ' · ' + count + 'টি আবার চর্চা করুন' : weakest ? ' · লক্ষ্য ' + names[weakest] : ' ও রিভিশন'}
        </summary>
        <div className="fp-section">
          {Object.entries(names).map(([k, label]) => {
            const v = average(state.scores?.[k]);
            return (
              <div className="fp-meter" key={k}>
                <span>
                  {label}
                  {['pronunciation', 'fluency'].includes(k) ? ' *' : ''}
                </span>
                <progress max="100" value={v || 0} />
                <b>{v == null ? '—' : v + '%'}</b>
              </div>
            );
          })}
          <small>
            * স্টুডিওর নিজস্ব মূল্যায়ন। অন্য তিনটি প্রশ্নের উত্তর ও নমুনার সঙ্গে বাক্য মেলার ফল। প্রতিটিতে সর্বশেষ ৩০টি মান
            নেওয়া হয়। ড্যাশ মানে এখনও তথ্য নেই।
          </small>
          <p>
            আজকের মোট রেকর্ড {clock(session.seconds || 0)} · স্টুডিওতে ন্যূনতম বক্তব্য {clock(overview.studioSeconds)} (আলাদাভাবে যাচাই হয়)।
          </p>
          {weakest && (
            <p className="fp-tip">
              <b>{names[weakest]}</b> · {focus[weakest]}
            </p>
          )}
          {stretch && (
            <p className="fp-tip">ব্যাকরণে ভালো করছেন। আজকের উত্তরে although বা unless দিয়ে আরেকটি শর্ত জুড়ুন।</p>
          )}
          {active && (
            <div>
              <b>অতিরিক্ত মুখের অনুশীলন</b>
              <Hear text={lessonAt(day).cue} speak={speak} />
              <VoiceAnswer min={writingTarget(day).minWords} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} value={practice} onChange={put} />
            </div>
          )}
          {card ? (
            <div className="fp-inset" key={card}>
              <div className="fp-line">
                <b>
                  দিন {source} · {names[skill]}
                </b>
                {due.length > 1 && (
                  <button className="fp-link" onClick={() => set(due[(due.indexOf(card) + 1) % due.length])}>
                    পরেরটি →
                  </button>
                )}
              </div>
              {skill === 'comprehension' ? (
                <Hear text={reviewAudio} speak={speak}>
                  শুনে অর্থ বলুন
                </Hear>
              ) : (
                <p>{r?.bn || sceneAt(+source).gist}</p>
              )}
              <details>
                <summary>আগে বলুন, তারপর মিলিয়ে নিন</summary>
                <p>{reviewHint}</p>
                <Hear text={+row === -2 ? target.model : model} speak={speak} />
                <p>{r?.hint || hintFor(+source)}</p>
                <p>“{r?.word || sceneAt(+source).right}” নিয়ে আজকের প্রসঙ্গে আরেকটি বাক্য বলুন।</p>
                <div className="fp-actions">
                  {[false, true].map((ok) => (
                    <button
                      key={String(ok)}
                      className="fp-pill"
                      onClick={() =>
                        track({ items: [{ skill, source: +source, row: +row, ok, practice: true }] })
                      }
                    >
                      {ok ? 'মনে ছিল' : 'আবার দেখব'}
                    </button>
                  ))}
                </div>
              </details>
            </div>
          ) : (
            <small>ভুল হলে পরদিন ফিরবে। মনে থাকলে ব্যবধান হবে ৩, ৭, ১৪, ৩০ ও ৬০ দিন।</small>
          )}
          <SkillPractice key={day} ctx={ctx} weakest={weakest} stretch={stretch} />
        </div>
      </details>
    </section>
  );
}
const stages = ['নিয়ম', 'উদাহরণ', 'শব্দ', 'ছন্দ', 'সংলাপ', 'বলুন', 'মনে করুন', 'প্রয়োগ'];
export function Rhythm({ row, day }) {
  const focus = row.word;
  const tokens = row.en.split(' ');
  const next = tokens.findIndex(
    (v, i) =>
      i > 0 &&
      /[a-z]$/i.test(tokens[i - 1]) &&
      /^[aeiou]/i.test(v) &&
      !/([aeiou]|[,.!?])$/i.test(tokens[i - 1]),
  );
  return (
    <div className="fp-rhythm">
      <p lang="en">
        {tokens.map((t, i) => (
          <React.Fragment key={i}>
            {i === next ? '‿' : i ? ' ' : ''}
            {normal(t) === focus ? <mark>{t}</mark> : t}
          </React.Fragment>
        ))}
      </p>
      <small>
        রঙিন শব্দে জোর দিয়ে বলুন। {next > 0 ? '‿ চিহ্নে না থেমে শব্দ দুটি জুড়ুন। ' : ''}
        {day > 60 ? 'কমায় ছোট বিরতি নিন। শেষবার স্বাভাবিক গতিতে বলুন।' : 'আগে ধীরে, তারপর নমুনার তালে বলুন।'}
      </small>
    </div>
  );
}
export default function TeachingLesson({ ctx }) {
  const { day, l, course, session, track, speak, plan } = ctx;
  const [index, set] = useState(0),
    [values, update] = useState({});
  const value = values[index],
    put = (v) => update((prev) => ({ ...prev, [index]: v }));
  const done = session.done || [],
    key = 'stage' + index,
    n = stages.filter((_, i) => done.includes('stage' + i)).length;
  const initiallyOpen = React.useRef(n === 0);
  // The current course supplies a contrast only on selected lesson days.
  const contrast = Array.isArray(course.contrast) && course.contrast.length >= 3
    ? course.contrast : null;
  const stageTop = React.useRef(null);
  const challenge = course.scene;
  const story = course.story;
  const storyTasks = story?.prompts || [];
  const extraExamples = story?.rows || additionalPreparationExamples(course.examples, l.rows, practicePatterns(day));
  return (
    <details className="fp fp-study" open={initiallyOpen.current}>
      <summary>
        <BookOpen size={17} /> পাঠের প্রস্তুতি · {n}/৮
      </summary>
      <div className="fp-section">
        <DailyReading day={day} speak={speak} />
        <p>{plan.goal} এগুলো মূল পাঠের পর বাড়তি চর্চা।</p>
        <div className="fp-stages" ref={stageTop}>
          {stages.map((s, i) => (
            <button type="button" key={s} aria-pressed={i === index} onClick={() => set(i)}>
              {done.includes('stage' + i) ? '✓ ' : i + 1 + '. '}
              {s}
            </button>
          ))}
        </div>
        <div key={index} className="fp-content">
          <LearningGuide compact title="প্রস্তুতির এই অংশ" steps={[[contrast ? "নিয়ম ও উদাহরণ পড়ুন। দুই বাক্য শুনে পার্থক্য বুঝুন।" : "নিয়ম ও উদাহরণ পড়ুন। প্রসঙ্গের বাক্য শুনে সঠিক ব্যবহার বুঝুন।"],["উদাহরণ শুনুন ও একই গঠনে নতুন বাক্য বলুন।"],["শব্দের অর্থ পড়ুন, শুনুন এবং উদাহরণে ব্যবহার দেখুন।"],["নমুনার ছন্দ শুনুন, নিজের উচ্চারণ রেকর্ড করে তুলনা করুন।"],["A-এর কথা শুনুন, B হয়ে উত্তর দিন এবং নমুনা মিলিয়ে নিন।"],["প্রশ্ন শুনে নিজের তথ্য দিয়ে উত্তর দিন; শেষে নমুনা দেখুন।"],["বাংলা দেখে ইংরেজি মনে করুন; পরে উত্তর খুলুন।"],["শেষের নির্দেশনা মেনে নিজের শেখা বিষয় যাচাই করুন।"]][index]} unlock="এটি বাড়তি প্রস্তুতি। মূল পাঠ ও বাধ্যতামূলক কাজ আলাদাভাবে শেষ করতে হবে।" benefit="মূল পাঠ বুঝতে ও আত্মবিশ্বাসের সঙ্গে বলতে সুবিধা হয়।"/>

          {index === 0 ? (
            <>
              <b>{l.title}</b>
              <PreparationPatterns day={day} index={0} speak={speak}/>
              {contrast && (
                <div className="fp-inset">
                  <b>ব্যবহারের পার্থক্য</b>
                  <div className="fp-actions">
                    <Hear text={contrast[0]} speak={speak} />
                    <Hear text={contrast[1]} speak={speak} />
                  </div>
                  <p>{contrast[2]}</p>
                </div>
              )}
              <p>অর্থ · {challenge.replyBn}</p>
              <p>
                <s>{challenge.errors[0]}</s>
              </p>
              <Hear text={challenge.reply} speak={speak} />
              <p>{hintFor(day)}</p>
            </>
          ) : index === 1 ? (
            <>
              {extraExamples.length > 0 && <p>আজকের গল্পের চাংকগুলোর বাস্তব ইংরেজি উদাহরণ শুনুন।</p>}
              {extraExamples.map((r, i) => (
                <div key={i}>
                  <small>
                    {i + 1} · দিন {r.day}
                  </small>
                  <br />
                  <Hear text={r.en} speak={speak} />
                  <p>
                    {r.kind === 'প্রসঙ্গ' ? 'সংলাপের প্রসঙ্গ · ' : ''}
                    {r.bn}
                  </p>
                </div>
              ))}
            </>
          ) : index === 2 ? (
            <>
              <p>আজকের গল্পের চাংকগুলো মনে করুন। পাশাপাশি মূল প্যাটার্নের শব্দও স্টুডিওর নির্ধারিত চর্চায় লাগবে।</p>
              {(story?.rows || course.words).map((r) => (
                <div key={r.word}>
                  <Hear text={r.word} speak={speak} /> {r.meaning} · দিন {r.day}
                  <p>{r.en}</p>
                </div>
              ))}
            </>
          ) : index === 3 ? (
            <>
              <Rhythm row={l.rows[0]} day={day} />
              <Hear text={l.rows[0].en} speak={speak} />
              <VoiceAnswer target={l.rows[0].en} value={value} onChange={put} />
            </>
          ) : index === 4 ? (
            <>
              <p>A শুনুন। B-এর জায়গায় নিজে বলুন। শেষে B-এর উত্তর মিলিয়ে নিন।</p>
              {day > 120 && <small>এই পাঠের ঘটনা, শুনানি ও চুক্তির শর্ত কল্পিত।</small>}
              {(storyTasks.length ? course.dialogue.map((d,i)=>({...d,role:story.title+" · "+(i+1),lines:d.lines.map((_,j)=>{const g=storyTasks[(i*2+Math.floor(j/2))%storyTasks.length];return j%2?g.starter:g.question;}),model:storyTasks[(i*2+Math.floor(d.lines.length/2))%storyTasks.length].starter})) : course.dialogue).map(({ source, lines, role, model }) => (
                <div className="fp-chat" key={role || source}>
                  <b>
                    দিন {source} · {role || lessonAt(source).title}
                  </b>
                  <button className="fp-link" onClick={() => speak(lines.join(' '))}>
                    <Headphones size={16} /> পুরোটা শুনুন
                  </button>
                  {lines.map((text, i) => (
                    <div key={i} className={i % 2 ? 'fp-right' : ''}>
                      <b>{i % 2 ? 'B' : 'A'}</b>
                      <Hear text={text} speak={speak} />
                    </div>
                  ))}
                  {lines.length % 2 === 1 && (
                    <details>
                      <summary>এবার নিজে উত্তর দিন</summary>
                      <p>{model}</p>
                    </details>
                  )}
                </div>
              ))}
            </>
          ) : index === 5 ? (
            <>
              <Hear text={storyTasks[0]?.question || l.cue} speak={speak} />
              <p>গল্পের চাংক ও আজকের প্যাটার্ন দিয়ে নমুনা না দেখে নিজের তথ্য অনুযায়ী উত্তর দিন।</p>
              <VoiceAnswer min={writingTarget(day).minWords} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} value={value} onChange={put} />
              <details>
                <summary>নমুনা</summary>
                <p>{storyTasks[0]?.starter || challenge.reply}</p>
              </details>
            </>
          ) : index === 6 ? (
            <>
              <p>বাংলা দেখে মনে করুন। উত্তর দেওয়ার পর খুলুন।</p>
              {(story?.rows.filter((_,i)=>i%5===0) || [l.rows[0], l.rows[6], course.bridge].filter(Boolean)).map((r, i) => (
                <details key={i}>
                  <summary>{r.bn}</summary>
                  <Hear text={r.en} speak={speak} />
                </details>
              ))}
            </>
          ) : (
            <>
              <p>গল্পের বাস্তব প্রয়োগ · {story?.title || l.brief}</p>
              <Hear text={storyTasks.at(-1)?.question || l.partner} speak={speak} />
              <p>আজকের গল্পের চাংক ও শেখা প্যাটার্ন ব্যবহার করে নিজের কথোপকথন সাজান।</p>
              <details>
                <summary>একটি সম্ভাব্য উত্তর</summary>
                <Hear text={storyTasks.at(-1)?.starter || l.model} speak={speak} />
              </details>
            </>
          )}
          {index > 0 && <PreparationPatterns key={day+'-prep-'+index} day={day} index={index} speak={speak}/>}
        </div>
        <button
          type="button"
          className="fp-pill"
          onClick={() => {
            if (!done.includes(key)) track({ check: key });
            if (index < 7) {
              set(index + 1);
              stageTop.current?.scrollIntoView({ block: 'center' });
            }
          }}
        >
          {done.includes(key) ? '✓ চর্চা হয়েছে' : 'চর্চা করেছি'}
          {index < 7 && <ArrowRight size={15} />}
        </button>
      </div>
    </details>
  );
}
