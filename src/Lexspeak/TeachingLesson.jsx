import React, { useState } from 'react';
import { Mic, ArrowRight, Headphones, BookOpen, Check, Volume2 } from 'lucide-react';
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
  teachingReview,
} from './lexspeakTeachingContent';
import { average, revisionFor, epoch } from './fluencyProgress';
import VoiceAnswer from './VoiceAnswer';
import './fluency.css';

export const clock = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
export function Hear({ text, speak, children }) {
  return (
    <button type="button" className="fp-hear ls-teach-audio" title="উচ্চারণ শুনুন" onClick={() => speak(text)}>
      <span lang="en">{children || text}</span>
      <Mic className="ls-audio-icon" size={18} aria-hidden="true" />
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
        <VoiceAnswer min={day <= 30 ? 2 : day <= 90 ? 8 : 15} value={reply} onChange={put} />
      </div>
    );
  return (
    <div className="fp-inset">
      <b>ব্যক্তিগত অনুশীলন · {i + 1}/৩</b>
      <p>তিনটি ঠিক হলে নোট ছাড়া বলার চ্যালেঞ্জ খুলবে।</p>
      <p>{q.displayQ || q.q}</p>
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
      {played === 'read' && <p>{q.audioText}</p>}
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
            {correct ? 'সঠিক। ' : 'সঠিক উত্তর: ' + q.options[q.answer] + '। '}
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
  const { state, today, day, plan, speak, track, session } = ctx;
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
  const reviewHint = target && (+row === -2 ? target.brief : r?.bn ||
    (s === 'c' ? sceneAt(+source).gist : sceneAt(+source).replyBn));
  const skill = { g: 'grammar', v: 'vocabulary', c: 'comprehension' }[s];
  const focus = {
    grammar: 'শূন্যস্থান পূরণের আগে কর্তা আর ক্রিয়াটি আলাদা করে বলুন।',
    vocabulary: 'ইংরেজি ঢেকে বাংলা দেখে শব্দ বলুন। পরে নতুন বাক্যে ব্যবহার করুন।',
    comprehension: 'লেখা না দেখে দুবার শুনুন। প্রথমে বিষয়, পরে নির্দিষ্ট তথ্য বলুন।',
    pronunciation: 'রেকর্ডের সঙ্গে নমুনা মিলিয়ে একবারে একটি শব্দের জোর ঠিক করুন।',
    fluency: 'স্টুডিওতে নোট ছাড়া ছোট উত্তর দিয়ে শুরু করুন। দ্বিতীয়বার একটি কারণ যোগ করুন।',
  };
  const active = weakest === 'fluency' || weakest === 'pronunciation';
  const pct = Math.min(100, Math.round((100 * (session.seconds || 0)) / plan.seconds));
  return (
    <section className="fp fp-profile">
      <div className="fp-line">
        <b>{plan.name}</b>
        <small>DAY {day} / 180</small>
      </div>
      <div className="fp-metrics">
        {[
          [plan.examples, 'বাক্য ও উদাহরণ'],
          [plan.words, 'নতুন ও পুরোনো শব্দ'],
          [plan.lines, 'সংলাপের লাইন'],
          [clock(plan.seconds), 'বলার লক্ষ্য'],
        ].map(([n, label]) => (
          <div key={label}>
            <strong>{n}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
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
            আজ স্টুডিওতে রেকর্ড {clock(session.seconds || 0)} / {clock(plan.seconds)} · {pct}%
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
              <VoiceAnswer min={2} value={practice} onChange={put} />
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
                <p>{r?.bn || (+row === -3 ? target.cue : sceneAt(+source).gap)}</p>
              )}
              <details>
                <summary>আগে বলুন, তারপর মিলিয়ে নিন</summary>
                <p>{reviewHint}</p>
                <Hear text={skill === 'comprehension' ? reviewAudio : model} speak={speak} />
                {skill !== 'comprehension' && <p>{r?.hint || hintFor(+source)}</p>}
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
export default function TeachingLesson({ ctx, revision = false, listened, onListen }) {
  const { day, l, course, speak } = ctx;
  const review = teachingReview(course, l);
  const scene = course.scene;
  const roleDialogs = course.dialogue.slice(1);
  const mainDialog = turns(day);
  const sameAsCore = l.rows.some(r => normal(r.en) === normal(scene.reply));
  return <section className="fp ls-teach">
    <h2>{revision ? 'দিনের মূল পাঠ' : 'আজকের শেখার পাঠ'}</h2>
    <p>দিন {day} · {l.title}। শব্দ বুঝুন, গঠন শিখুন এবং সংলাপে প্রয়োগ করুন।</p>
    {l.patterns.map((pattern,p)=><article className="ls-teach-card ls-teach-pattern" key={p}>
      <h3>গঠন {p+1}: <span lang="en">{pattern}</span></h3>
      <h4>শব্দ ও অর্থ</h4>
      <div className="ls-teach-example" style={{display:'grid',rowGap:10}}>
        {l.rows.filter(r=>r.p===p).map(r=><div key={r.word}>
          <Hear text={r.word} speak={speak}/> — {r.meaning}
          {day===1 && !revision && <button type="button" className="ls-secondary ls-spell" onClick={()=>speak(r.word.toUpperCase().split('').join(', '))}>বানান</button>}
        </div>)}
      </div>
      <h4>বাক্য তৈরির নিয়ম</h4>
      <p>{l.patternExplanations[p]}</p>
      <h4>শুনুন, বুঝুন ও বলুন</h4>
      {l.rows.filter(r=>r.p===p).map(r=>{
        const i=l.rows.indexOf(r);
        return <div className="ls-teach-example" key={r.en}>
          {onListen ? <button type="button" className={'ls-secondary '+(listened?.[i]?'bg-emerald-50':'')} aria-label={'Listen '+r.en} onClick={()=>onListen(i)}>
            {listened?.[i]?<Check size={18}/>:<Volume2 size={18}/>} <span lang="en">{r.en}</span>
          </button> : <Hear text={r.en} speak={speak}/>}
          <p>{r.bn}</p>
          {!revision && <details><summary>উচ্চারণ ও ছন্দ</summary><Rhythm row={r} day={day}/></details>}
        </div>;
      })}
    </article>)}
    {day===4 && <article className="ls-teach-card ls-teach-pattern"><h3>পেশা পরিচয়: I work as …</h3>
      <p>What do you do? অর্থ আপনি কী করেন বা আপনার পেশা কী? উত্তরে I work as + a/an + পেশা ব্যবহার করা যায়। I am a teacher ও I work as a teacher — উভয়টিই শিক্ষকতা বোঝায়। তবে শিক্ষার্থী হলে I am a student বলুন।</p>
      {['teacher|শিক্ষক','lawyer|আইনজীবী','nurse|নার্স','driver|চালক','engineer|প্রকৌশলী'].map(pair=>{const [job,bn]=pair.split('|');return <div className="ls-teach-example" key={job}><Hear text={'I work as '+(job==='engineer'?'an':'a')+' '+job+'.'} speak={speak}/><p>আমি একজন {bn} হিসেবে কাজ করি।</p></div>})}
      <p>Profession ও occupation অর্থ পেশা। Profession প্রায়ই বিশেষ দক্ষতাভিত্তিক পেশা বোঝায়; occupation সাধারণভাবে জীবিকার কাজ বোঝায়।</p>
    </article>}
    {day===5 && <article className="ls-teach-card ls-teach-vocab"><h3>পরিবার ও পরিচিত মানুষ</h3><p>Parent অর্থ মা অথবা বাবা; parents অর্থ মা-বাবা।</p><Hear text="These are my parents." speak={speak}/><p>এঁরা আমার মা-বাবা।</p><Hear text="She is my neighbour." speak={speak}/><p>তিনি আমার প্রতিবেশী।</p></article>}
    {course.contrast && <article className="ls-teach-card ls-teach-pattern"><h3>দুটি গঠনের পার্থক্য</h3>
      <Hear text={course.contrast[0]} speak={speak}/><Hear text={course.contrast[1]} speak={speak}/><p>{course.contrast[2]}</p>
    </article>}
    <article className="ls-teach-card ls-teach-dialog">
      <h3>বাস্তব কথোপকথন</h3>
      <div className="fp-chat">{mainDialog.map((line,j)=><div key={j} className={j%2?'fp-right':''}>
        <b>{j%2?'B':'A'}</b><div style={{minWidth:0}}><Hear text={line} speak={speak}/>
          {j===1 && <p>{scene.replyBn}</p>}
          {j===3 && scene.closeBn && <p>{scene.closeBn}</p>}
        </div></div>)}</div>
      {!scene.closeBn && <p><b>সংলাপের সারকথা:</b> {scene.gist}।</p>}
      <details><summary>সংলাপের ব্যাকরণ · ভুল ও সঠিক রূপ</summary>
        <p>ভুল: <s lang="en">{scene.errors[0]}</s></p>
        <p>সঠিক: <span lang="en">{scene.reply}</span></p>
        {!sameAsCore && <p>{hintFor(day)}</p>}
      </details>
      <h4>{l.role}</h4><p>{l.brief}</p>
      {roleDialogs.length ? roleDialogs.map((dialog,i)=><div className="fp-chat" key={i}>{[...dialog.lines,...(dialog.lines.length%2&&dialog.model?[dialog.model]:[])].map((line,j)=><div key={j} className={j%2?'fp-right':''}><b>{j%2?'B':'A'}</b><Hear text={line} speak={speak}/></div>)}</div>) :
        <div className="fp-chat">{[l.partner,l.model].map((line,j)=><div key={j} className={j%2?'fp-right':''}><b>{j%2?'B':'A'}</b><Hear text={line} speak={speak}/></div>)}</div>}
    </article>
    {(review.words.length>0 || review.examples.length>0) && <article className="ls-teach-card ls-teach-vocab">
      <h3>আগের পাঠ থেকে পুনরালোচনা</h3>
      {!!review.words.length && <><h4>শব্দ ও অর্থ</h4><div className="ls-teach-example" style={{display:'grid',rowGap:10}}>
        {review.words.map(r=><div key={r.word}><Hear text={r.word} speak={speak}/> — {r.meaning} <small>দিন {r.day}</small></div>)}
      </div></>}
      {!!review.examples.length && <><h4>বাক্যে প্রয়োগ</h4>{review.examples.map((r,i)=><div className="ls-teach-example" key={i}><Hear text={r.en} speak={speak}/><p>{r.bn}</p><small>দিন {r.day}</small></div>)}</>}
    </article>}
  </section>;
}
