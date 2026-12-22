import React, { useState, useRef, useEffect } from 'react';
import { Check, Volume2, Repeat, ArrowRight, ArrowLeft } from 'lucide-react';
import { stopAudio } from './audioSession';
import { normal } from './lexspeakCurriculum';
import VoiceAnswer from './VoiceAnswer';

export const contexts = ['দৈনন্দিন', 'ভ্রমণ', 'কর্মক্ষেত্র'];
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
function Listen({ speak, text }) {
  return (
    <button type="button" className="fp-hear" onClick={() => speak(text)}>
      <Volume2 size={17} />
      <span lang="en">{text}</span>
    </button>
  );
}
function Grade({ onRate, busy, mark, disabled = false }) {
  return (
    <>
      <div className="fp-actions">
        <button type="button" disabled={busy} className="fp-link" onClick={() => onRate(false)}>
          <Repeat size={16} /> আবার দেখব
        </button>
        <button type="button" disabled={busy || disabled} className="fp-pill" onClick={() => onRate(true)}>
          <Check size={15} /> মনে আছে
        </button>
      </div>
      {mark && (
        <small role="status">
          {mark.level ? 'মনে আছে' : 'আবার দেখব'} · পরের চর্চা {mark.due} বা নির্ধারিত পাঠে
        </small>
      )}
    </>
  );
}
function Recall({ title, prompt, answer, speak, children, ...grade }) {
  const [shown, reveal] = useState(false);
  return (
    <div className="fp-inset ap-stack">
      <small>{title}</small>
      <b>{prompt}</b>
      {!shown ? (
        <button type="button" className="fp-link" onClick={() => reveal(true)}>
          মনে করে বলেছি, উত্তর দেখি
        </button>
      ) : (
        <>
          <Listen text={answer} speak={speak} />
          {children}
          <Grade {...grade} />
        </>
      )}
    </div>
  );
}
const sectionComplete = (data, s) => {
  const scene = data?.scenes?.[s];
  const marks = data?.marks || {};
  if (!scene) return false;
  const affirmative = (key) => Boolean(marks[s + ':' + key]?.level);
  return scene.words.every((_, i) => affirmative(i)) &&
    scene.chunks.every((_, i) => affirmative(100 + i)) &&
    affirmative(-1);
};

export default function AppliedEnglish({ day, step, speak, request, onComplete }) {
  const [open, toggle] = useState(false),
    [data, setData] = useState(null),
    [busy, setBusy] = useState(false),
    [error, warn] = useState('');
  const [section, setSection] = useState(0),
    [index, setIndex] = useState(0);
  const [draft, write] = useState({}),
    [mode, setMode] = useState(step === 7 ? 2 : step === 1 ? 1 : 0);
  const current = useRef(0),
    lock = useRef(false);
  useEffect(
    () => () => {
      current.current++;
    },
    [],
  );
  const sync = async (rating) => {
    if (lock.current) return;
    const version = ++current.current;
    lock.current = true;
    setBusy(true);
    warn('');
    try {
      const response = await request(day, rating);
      if (version !== current.current) return;
      if (response?.scenes?.length !== 3) throw new Error();
      setData(response);
    } catch {
      if (version === current.current)
        warn(
          rating
            ? 'মূল্যায়ন সেভ হয়নি। সংযোগ দেখে আবার চাপুন।'
            : 'চর্চা লোড হয়নি। সংযোগ ও নতুন SQL ইনস্টল হয়েছে কি না দেখুন।',
        );
    } finally {
      if (version === current.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  };
  const scene = data?.scenes[section],
    word = scene?.words[index],
    due = data?.due?.[0];
  const completedSections = data ? contexts.map((_, i) => sectionComplete(data, i)) : [];
  const firstIncomplete = completedSections.findIndex((done) => !done);
  useEffect(() => {
    if (!data) return;
    if (firstIncomplete === -1) {
      onComplete?.(true);
      return;
    }
    onComplete?.(false);
    if (section !== firstIncomplete) {
      setSection(firstIncomplete);
      setIndex(0);
      setMode(0);
    }
  }, [data, firstIncomplete, onComplete, section]);
  const grade = (i, s = section, d = day) => ({
    busy,
    mark: d === day ? data.marks[s + ':' + i] : null,
    onRate: (ok) => sync({ day: d, section: s, item: i, ok }),
  });
  const heading = step === 0 ? 'কথায় প্রয়োগ' : step === 1 ? 'শব্দ ও বাক্য মনে করুন' : 'নিজের মতো বলুন';
  const practice = draft[section] || {};
  const typed = normal(practice.text || '');
  const changeWord = (i) => {
    stopAudio();
    setIndex(i);
  };
  return (
    <details
      className="fp ap"
      onToggle={(e) => {
        if (e.target !== e.currentTarget) return;
        const expanded = e.currentTarget.open;
        toggle(expanded);
        if (expanded && !data && !lock.current) sync(null);
        if (!expanded && open) stopAudio();
      }}
    >
      <summary>{heading} · ৩টি পরিস্থিতি</summary>
      {open && (
        <div className="ap-stack">
          {busy && <small role="status">{data ? 'সেভ হচ্ছে…' : 'পাঠ খুলছে…'}</small>}
          {error && (
            <div role="alert" className="ls-error-box">
              {error}{' '}
              {!data && (
                <button className="fp-link" onClick={() => sync(null)}>
                  আবার খুলুন
                </button>
              )}
            </div>
          )}
          {data && (
            <>
              {due && (
                <Recall
                  key={[due.day, due.section, due.item].join('/')}
                  title={'রিভিউ · দিন ' + due.day + ' · ' + contexts[due.section]}
                  prompt={due.prompt}
                  answer={due.answer}
                  speak={speak}
                  {...grade(due.item, due.section, due.day)}
                />
              )}
              <small>
                তিনটি পরিস্থিতিই বাধ্যতামূলক। প্রতিটি পরিস্থিতিতে সব শব্দ ও কথার অংশ মনে করে বলুন, তারপর নিজের বক্তব্য
                রেকর্ড/লিখে মূল্যায়ন করুন। একটি পরিস্থিতি সম্পূর্ণ না হলে পরেরটি খুলবে না।
              </small>
              <div className="ap-tabs">
                {contexts.map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={i === section}
                    disabled={i !== firstIncomplete}
                    onClick={() => {
                      if (i !== firstIncomplete) return;
                      setSection(i);
                      changeWord(0);
                    }}
                  >
                    {completedSections[i] ? '✓ ' : i > firstIncomplete ? '🔒 ' : ''}
                    {v}
                  </button>
                ))}
              </div>
              <small role="status">
                সম্পন্ন পরিস্থিতি: {completedSections.filter(Boolean).length}/3
                {firstIncomplete === -1 ? ' · তিনটিই সম্পন্ন; পরের ধাপ খুলেছে।' : ' · পরেরটি: ' + contexts[firstIncomplete]}
              </small>
              <div className="ap-tabs ap-soft">
                {['১. শুনুন', '২. মনে করুন', '৩. বলুন'].map((t, k) => (
                  <button
                    key={k}
                    aria-pressed={mode === k}
                    onClick={() => {
                      stopAudio();
                      setMode(k);
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="ap-context">
                <b>{contexts[section]} · আজকের কাজ</b>
                <p>{scene.task}</p>
              </div>
              {mode === 0 && (
                <>
                  <div className="fp-inset">
                    <small>{contexts[section]} · বাক্যের গঠন</small>
                    <p>
                      <b lang="en">{scene.pattern}</b>
                    </p>
                    <p>শূন্যস্থানে কী বদলাচ্ছে শুনুন। প্রতিবার একটি করে বাক্য বলুন।</p>
                  </div>
                  {scene.lines.map((line) => (
                    <Listen key={line} text={line} speak={speak} />
                  ))}
                  <b>একসঙ্গে বলার অংশ</b>
                  <div className="fp-actions">
                    {scene.chunks.map((c) => (
                      <Listen key={c} text={c} speak={speak} />
                    ))}
                  </div>
                  <p>{tasks[Math.floor((day - 1) / 30)]}</p>
                  <button className="fp-link" onClick={() => setMode(1)}>
                    এবার মনে করুন <ArrowRight size={15} />
                  </button>
                </>
              )}
              {mode === 1 && (
                <>
                  <Recall
                    title={'বাংলা থেকে ইংরেজি বলুন · ' + (index + 1) + '/' + scene.words.length}
                    key={word[0]}
                    prompt={word[1]}
                    answer={word[0]}
                    speak={speak}
                    {...grade(index)}
                  >
                    {word[2] != null ? (
                      <>
                        <small>আজকের উদাহরণে শব্দটি বা এর রূপ</small>
                        <Listen speak={speak} text={scene.lines[word[2]]} />
                      </>
                    ) : (
                      <div className="ap-stack">
                        <small>
                          শব্দ বাড়ান · আগের কথার পর একটি বাক্যে নতুন তথ্য দিন। প্রসঙ্গ বদলালে এই শব্দটি দিয়ে পাল্টা প্রশ্ন
                          করুন।
                        </small>
                        <Listen speak={speak} text={scene.lines[index % 4]} />
                        <button className="fp-link" onClick={() => setMode(2)}>
                          এই শব্দ দিয়ে বলুন <ArrowRight size={15} />
                        </button>
                      </div>
                    )}
                  </Recall>
                  <div className="fp-line">
                    <button
                      className="fp-link"
                      onClick={() => changeWord((index + scene.words.length - 1) % scene.words.length)}
                    >
                      <ArrowLeft size={15} /> আগেরটি
                    </button>
                    <button className="fp-link" onClick={() => changeWord((index + 1) % scene.words.length)}>
                      পরেরটি <ArrowRight size={15} />
                    </button>
                  </div>
                  <details>
                    <summary>আজকের আরও শব্দ বাছুন</summary>
                    <div className="fp-actions">
                      {scene.words.map(([w], i) => (
                        <button key={w} className="fp-link" onClick={() => changeWord(i)}>
                          {data.marks[section + ':' + i] ? '✓ ' : ''}
                          {w}
                        </button>
                      ))}
                    </div>
                  </details>
                  {scene.chunks.map((t, i) => (
                    <Recall
                      key={t}
                      title={'কথার অংশ ' + (i + 1) + ' · প্রথম অক্ষর দেখে পুরো বাক্য বলুন'}
                      prompt={scene.gaps[i]}
                      answer={t}
                      speak={speak}
                      {...grade(100 + i)}
                    >
                      <Listen speak={speak} text={scene.lines.find((line) => line.includes(t))} />
                    </Recall>
                  ))}
                  <button className="fp-link" onClick={() => setMode(2)}>
                    নিজের কথায় ব্যবহার করুন <ArrowRight size={15} />
                  </button>
                </>
              )}
              {mode === 2 && (
                <>
                  <b>{tasks[Math.floor((day - 1) / 30)]}</b>
                  <p>{scene.pattern}</p>
                  <p>একটি অংশ বেছে নিন · {scene.chunks.join(' / ')}</p>
                  <p>
                    অতিরিক্ত চ্যালেঞ্জ · “{word[0]}” ({word[1]}) দিয়ে নিজের আরও একটি বাক্য বলুন।
                  </p>
                  <VoiceAnswer
                    key={section}
                    min={day <= 30 ? 2 : day <= 90 ? 5 : 10}
                    value={practice}
                    onChange={(v) => write((prev) => ({ ...prev, [section]: v }))}
                  />
                  {typed && (
                    <small>
                      লেখায় হুবহু মেলা অংশ ·{' '}
                      {[...scene.chunks, word[0]]
                        .filter((t) => (' ' + typed + ' ').includes(' ' + normal(t) + ' '))
                        .join(' · ') || 'এখনও নেই'}
                    </small>
                  )}
                  <details>
                    <summary>নমুনা মিলিয়ে নিন</summary>
                    <Listen text={scene.lines[0]} speak={speak} />
                  </details>
                  <Grade
                    {...grade(-1)}
                    disabled={typed.split(' ').filter(Boolean).length < (day <= 30 ? 2 : day <= 90 ? 5 : 10)}
                  />
                  <small>
                    নিজের বক্তব্যে অন্তত {day <= 30 ? 2 : day <= 90 ? 5 : 10}টি ইংরেজি শব্দ বলুন বা লিখুন। তারপর
                    “মনে আছে” দিয়ে এই পরিস্থিতি সম্পন্ন করুন। অডিও ও খসড়া সেভ হয় না।
                  </small>
                </>
              )}
              <Credits />
            </>
          )}
        </div>
      )}
    </details>
  );
}
