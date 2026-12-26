import React, { useEffect, useState, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Lock,
  Unlock,
  BookOpen,
  Users,
  Search,
  Check,
  BookMarked,
} from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { LESSONS } from './lexspeakCurriculum';
import MasteryReport from './MasteryReport';
import AdminDayAccess from './AdminDayAccess';
import { contexts, Credits } from './AppliedEnglish';

const num = (n) => Number(n).toLocaleString('bn-BD');
const score = (m) => (m.average == null ? '—' : num(m.average) + '%');
const size = 9;
function DaySelect({ day, set, disabled = false }) {
  return (
    <label>
      কোর্সের দিন
      <select disabled={disabled} value={day} onChange={(e) => set(Number(e.target.value))}>
        {LESSONS.map((l) => (
          <option value={l.day} key={l.day}>
            {num(l.day)} · {l.title}
          </option>
        ))}
      </select>
    </label>
  );
}
function Feedback({ message }) {
  return message ? (
    <p className="am-message" role="status">
      {message}
    </p>
  ) : null;
}
const steps = ['পড়া ও শোনা', 'মনে করা', 'শ্যাডোয়িং', 'শূন্যস্থান', 'বাছাই', 'লেখা', 'কুইজ', 'কথা বলা'];
function Answers({ record, day }) {
  const row = record?.entry;
  const history = record?.history || [];
  return (
    <>
      <div className="am-line">
        <strong>
          দিন {num(day)} · {num(row?.n || 0)}/৮ ধাপ
        </strong>
        <span>{row?.score != null ? 'স্কোর ' + num(row.score) + '%' : row ? '' : 'শুরু হয়নি'}</span>
      </div>
      {Object.entries(row?.forms || {})
        .filter(([k, v]) => /^[0-7]$/.test(k) && v)
        .map(([k, f]) => (
          <details key={k}>
            <summary>
              {num(+k + 1)} · {steps[k]}
            </summary>
            {f.words?.text && <p>দশটি শব্দ · {f.words.text}</p>}
            {Object.entries(f.a || {}).map(([i, v]) => (
              <p key={i}>
                {num(+i + 1)}.{' '}
                {+k === 0
                  ? v === true ||
                    v === 1 ||
                    v === 'true' ||
                    v === '1' ||
                    v?.heard === true ||
                    v?.listened === true ||
                    v?.listenCount > 0
                    ? 'শোনা হয়েছে'
                    : 'বাকি'
                  : (v?.text ??
                    (typeof v === 'number'
                      ? 'বিকল্প ' + num(v + 1)
                      : typeof v === 'string'
                        ? v
                        : JSON.stringify(v)))}
              </p>
            ))}
            {f.composition && <p>{f.composition}</p>}
            {f.rating && <p>নিজের মূল্যায়ন · {Object.values(f.rating).map(num).join(' / ')}</p>}
          </details>
        ))}
      <details>
        <summary>সাম্প্রতিক পরীক্ষা · {num(history.length)}</summary>
        {history.map((h, i) => (
          <div className="am-line" key={i}>
            <small>
              {h.submitted?.slice(0, 10)} ·{' '}
              {String(h.scope).includes(':') ? 'রিভিউ ' + h.scope : 'দিন ' + num(h.scope)}
            </small>
            <strong>
              {num(h.score)}% · {h.passed ? 'পাস' : 'আবার দিন'}
            </strong>
          </div>
        ))}
        {!history.length && <p>এখনও ফল নেই।</p>}
      </details>
    </>
  );
}
function Learner({ rpc, m, own, back, update }) {
  const [day, setDay] = useState(Math.min(180, Number(m.done || 0) + 1)),
    [record, show] = useState(null),
    [busy, wait] = useState(false),
    [confirm, ask] = useState(false),
    [msg, say] = useState(''),
    [tick, retry] = useState(0);
  const [accessBusy,setAccessBusy]=useState(false);
  const locked = (m.locks || []).includes(day);
  useEffect(() => {
    let active = true;
    show(null);
    wait(true);
    say('');
    ask(false);
    rpc('inspect', { target: m.uid, scope: String(day), day })
      .then((data) => {
        if (active) show(data);
      })
      .catch((err) => {
        if (active) say(err.message);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [day, m.uid, tick]);
  async function change() {
    if(accessBusy)return;
    wait(true);
    say('');
    try {
      await rpc('lock', { target: m.uid, day, scope: String(day), locked: !locked });
      update({ ...m, locks: locked ? m.locks.filter((x) => x !== day) : [...(m.locks || []), day] });
      say(locked ? 'লক খোলা হয়েছে। আগের পাঠের শর্ত বহাল আছে।' : 'নির্বাচিত দিন লক হয়েছে।');
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
      ask(false);
    }
  }
  return (
    <section className="am-panel ap-stack">
      <button className="am-alt" onClick={back} disabled={busy||accessBusy}>
        <ArrowLeft size={16} /> তালিকায় ফিরুন
      </button>
      <div>
        <h3>{m.display_name || 'শিক্ষার্থী'}</h3>
        <small>{m.email}</small>
      </div>
      <p>
        {num(m.done)} দিন শেষ · {num(m.attendance)} দিন উপস্থিতি · গড় {score(m)} · {num(m.reviews)} রিভিউ
      </p>
      <DaySelect
        {...{ day }}
        set={(d) => {
          show(null);
          ask(false);
          setDay(d);
        }}
        disabled={busy||accessBusy}
      />
      <AdminDayAccess key={m.uid} uid={m.uid} own={own} day={day} locks={m.locks}
        disabled={busy} onBusy={setAccessBusy} onUpdated={locks=>update({...m,locks})}/>
      {m.locks?.length > 0 && (
        <div className="fp-actions">
          <small>লক করা দিন</small>
          {m.locks.map((d) => (
            <button
              className="am-alt"
              disabled={busy||accessBusy}
              key={d}
              onClick={() => {
                ask(false);
                show(null);
                setDay(d);
                retry((t) => t + 1);
              }}
            >
              {num(d)}
            </button>
          ))}
        </div>
      )}
      {confirm ? (
        <div className="am-confirm">
          <p>
            এই শিক্ষার্থীর দিন {num(day)} {locked ? 'খুলবেন' : 'লক করবেন'}?
          </p>
          <div className="fp-actions">
            <button className="am-main" onClick={change} disabled={busy||accessBusy}>
              নিশ্চিত করুন
            </button>
            <button className="am-alt" disabled={busy||accessBusy} onClick={() => ask(false)}>
              বাতিল
            </button>
          </div>
        </div>
      ) : (
        <div className="am-line">
          <strong>{locked ? 'লক আছে' : 'অ্যাডমিন লক নেই'}</strong>
          <button className="am-alt" onClick={() => ask(true)} disabled={busy||accessBusy||(!locked && own)}>
            {locked ? <Unlock size={16} /> : <Lock size={16} />}
            {locked ? 'লক খুলুন' : 'দিনটি লক করুন'}
          </button>
        </div>
      )}
      <Feedback message={busy ? 'কাজ চলছে…' : msg} />
      {!busy && !record && (
        <button className="am-alt" onClick={() => retry((x) => x + 1)}>
          আবার চেষ্টা করুন
        </button>
      )}
      <MasteryReport uid={m.uid} day={day} key={m.uid + day + tick} admin />
      {record && <Answers {...{ record, day }} />}
    </section>
  );
}
function PracticeEditor({ day }) {
  const [data, load] = useState(null),
    [s, choose] = useState(0),
    [idx, pick] = useState(0),
    [msg, say] = useState(''),
    [busy, wait] = useState(false);
  const id = useRef(0);
  async function sync(change = null) {
    const token = ++id.current;
    wait(true);
    say('');
    try {
      const { data, error } = await supabase.rpc('lexspeak_manage_v1', { p_day: day, p_change: change });
      if (error) throw error;
      if (token !== id.current) return;
      load(data);
      say(change ? 'শব্দার্থ সেভ হয়েছে।' : '');
    } catch (e) {
      if (token === id.current)
        say(
          /Content changed/.test(e.message)
            ? 'অন্য কেউ তথ্য বদলেছেন। নতুন কপি লোড করুন।'
            : 'লোড বা সেভ হয়নি। সংযোগ ও নতুন SQL পরীক্ষা করুন।',
        );
    } finally {
      if (token === id.current) wait(false);
    }
  }
  useEffect(() => {
    sync();
    return () => {
      id.current++;
    };
  }, [day]);
  const scene = data?.scenes[s],
    word = scene?.words[idx];
  return (
    <section className="am-panel ap-stack">
      <div className="am-line">
        <h3>চর্চার উপকরণ</h3>
        <button className="am-alt" disabled={busy} aria-label="নতুন কপি লোড করুন" onClick={() => sync()}>
          <RefreshCw size={16} />
        </button>
      </div>
      {data && (
        <>
          <small>
            এই দিনে চর্চা মূল্যায়ন করেছেন {num(data.learners)} জন · আবার দেখবেন এমন কার্ড {num(data.retry)}টি
          </small>
          <div className="ap-tabs">
            {contexts.map((c, i) => (
              <button
                disabled={busy}
                key={i}
                aria-pressed={i === s}
                onClick={() => {
                  choose(i);
                  pick(0);
                  say('');
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <strong>{scene.pattern}</strong>
          <ul>
            {scene.lines.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <small>{scene.chunks.join(' · ')}</small>
          <form
            className="ap-stack"
            key={word[0] + word[1]}
            onSubmit={(e) => {
              e.preventDefault();
              const value = e.currentTarget.elements.meaning.value.trim();
              if (!/[অ-৿]/.test(value)) {
                say('বাংলা অর্থ লিখুন।');
                return;
              }
              sync({ section: s, index: idx, word: word[0], old: word[1], value });
            }}
          >
            <label>
              শব্দ বাছুন
              <select
                value={idx}
                disabled={busy}
                onChange={(e) => {
                  pick(+e.target.value);
                  say('');
                }}
              >
                {scene.words.map(([w], i) => (
                  <option key={w} value={i}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
            <label>
              বাংলা অর্থ
              <input key={word[1]} name="meaning" required maxLength={150} defaultValue={word[1]} />
            </label>
            <button className="am-main" disabled={busy}>
              অর্থ সেভ করুন
            </button>
          </form>
          <Credits />
        </>
      )}
      <Feedback message={busy ? 'অপেক্ষা করুন…' : msg} />
    </section>
  );
}
function Editor({ rpc, info, hydrate, onEdit, add }) {
  const [day, set] = useState(1),
    [busy, wait] = useState(false),
    [msg, say] = useState('');
  const lesson = hydrate(LESSONS[day - 1], info);
  const fields = add
    ? [
        ['headword', 'ইংরেজি শব্দ'],
        ['part_of_speech', 'পদ'],
        ['simple_meaning', 'বাংলা অর্থ'],
        ['word_family', 'সম্পর্কিত শব্দ, কমা দিয়ে আলাদা করুন'],
        ['context_sentence', 'উদাহরণ বাক্য'],
        ['context_area', 'ব্যবহারের ক্ষেত্র'],
        ['level', 'লেভেল'],
      ]
    : [
        ['title', 'পাঠের নাম'],
        ['objective', 'লক্ষ্য'],
        ['rule', 'ব্যাখ্যা'],
      ];
  async function save(e) {
    e.preventDefault();
    const node = e.currentTarget;
    const form = Object.fromEntries([...new FormData(node)].map(([k, v]) => [k, v.trim()]));
    if (Object.values(form).some((v) => !v)) {
      say('সব ঘর পূরণ করুন।');
      return;
    }
    if (add) {
      form.word_family = form.word_family
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      if (!form.word_family.length) {
        say('সম্পর্কিত শব্দ লিখুন।');
        return;
      }
      if (Object.values(info.catalog).some((v) => v?.headword?.toLowerCase() === form.headword.toLowerCase())) {
        say('এই শব্দটি ইতিমধ্যে যোগ করেছেন।');
        return;
      }
    }
    const key = add ? 'word' + Date.now() : 'lesson' + day;
    wait(true);
    try {
      await rpc('edit', { scope: key, form });
      onEdit(key, form);
      say(add ? 'শব্দভান্ডারে যোগ হয়েছে।' : 'পাঠ সেভ হয়েছে।');
      if (add) node.reset();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="ap-stack">
      {!add && (
        <DaySelect
          day={day}
          set={(d) => {
            set(d);
            say('');
          }}
          disabled={busy}
        />
      )}
      <div className={add ? '' : 'am-columns'}>
        <section className="am-panel">
          <h3>{add ? 'শব্দভান্ডারে যোগ করুন' : 'পাঠ সম্পাদনা'}</h3>
          <form key={day} onSubmit={save} className="ap-stack">
            {fields.map(([k, t]) => (
              <label key={k}>
                {t}
                {add ? (
                  <input name={k} maxLength={300} required />
                ) : (
                  <textarea
                    rows={k === 'title' ? 2 : 4}
                    defaultValue={lesson[k]}
                    name={k}
                    maxLength={1600}
                    required
                  />
                )}
              </label>
            ))}
            <button className="am-main" disabled={busy}>
              <Check size={17} />
              {busy ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
            </button>
            <Feedback message={msg} />
          </form>
        </section>
        {!add && <PracticeEditor day={day} key={day} />}
      </div>
    </div>
  );
}
export default function SpeakingAdmin(props) {
  const { rpc, info } = props;
  const [list, set] = useState([]),
    [busy, wait] = useState(true),
    [error, warn] = useState(''),
    [tab, open] = useState(0),
    [selected, select] = useState(null);
  const [q, search] = useState(''),
    [filter, setFilter] = useState('all'),
    [sort, order] = useState('recent'),
    [page, go] = useState(0);
  const sequence = useRef(0);
  async function refresh() {
    const n = ++sequence.current;
    wait(true);
    warn('');
    try {
      const data = await rpc('admin');
      if (n === sequence.current) set(data || []);
    } catch (e) {
      if (n === sequence.current) warn(e.message);
    } finally {
      if (n === sequence.current) wait(false);
    }
  }
  useEffect(() => {
    refresh();
    return () => {
      sequence.current++;
    };
  }, []);
  const low = (m) => m.average != null && +m.average < 80;
  const match = list.filter(
    (m) =>
      [m.email, m.display_name].join(' ').toLowerCase().includes(q.toLowerCase().trim()) &&
      (filter === 'all' ||
        (filter === 'weak'
          ? low(m)
          : filter === 'locked'
            ? m.locks?.length
            : filter === 'new'
              ? +m.done === 0
              : +m.done === 180)),
  );
  if (sort === 'progress') match.sort((a, b) => b.done - a.done);
  if (sort === 'score') match.sort((a, b) => (a.average ?? 101) - (b.average ?? 101));
  if (sort === 'name') match.sort((a, b) => (a.display_name || '').localeCompare(b.display_name || ''));
  const pages = Math.max(1, Math.ceil(match.length / size)),
    at = Math.min(page, pages - 1);
  const active = list.find((m) => m.uid === selected);
  const summary = [
    ['শিক্ষার্থী', list.length],
    ['গড় ৮০%-এর নিচে', list.filter(low).length],
    ['লক আছে', list.filter((m) => m.locks?.length).length],
    ['কোর্স শেষ', list.filter((m) => +m.done === 180).length],
  ];
  return (
    <div className="ls-admin ap-stack">
      <div className="am-line">
        <h2>LexSpeak অ্যাডমিন</h2>
        {tab === 0 && !active && (
          <button className="am-alt" onClick={refresh} disabled={busy}>
            <RefreshCw size={16} /> হালনাগাদ
          </button>
        )}
      </div>
      <div className="ap-tabs">
        {[
          [Users, 'শিক্ষার্থী'],
          [BookOpen, 'পাঠ'],
          [BookMarked, 'শব্দ'],
        ].map(([Icon, title], i) => (
          <button
            key={title}
            aria-pressed={tab === i}
            onClick={() => {
              select(null);
              open(i);
            }}
          >
            <Icon size={16} />
            {title}
          </button>
        ))}
      </div>
      {tab !== 0 ? (
        <Editor key={tab} {...props} add={tab === 2} />
      ) : active ? (
        <Learner
          m={active}
          rpc={rpc}
          own={active.uid === info.profile.uid}
          back={() => select(null)}
          update={(m) => set((prev) => prev.map((v) => (v.uid === m.uid ? m : v)))}
        />
      ) : (
        <>
          <MasteryReport overview key={list.length} />
          <div className="am-stats">
            {summary.map(([k, v]) => (
              <div key={k}>
                <b>{busy ? '…' : num(v)}</b>
                <span>{k}</span>
              </div>
            ))}
          </div>
          <div className="am-search">
            <label>
              <Search size={16} />
              <input
                type="search"
                value={q}
                placeholder="নাম বা ইমেইল"
                aria-label="শিক্ষার্থী খুঁজুন"
                onChange={(e) => {
                  search(e.target.value);
                  go(0);
                }}
              />
            </label>
            <select
              aria-label="শিক্ষার্থী বাছাই"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                go(0);
              }}
            >
              <option value="all">সবাই</option>
              <option value="weak">গড় ৮০%-এর নিচে</option>
              <option value="locked">লক আছে</option>
              <option value="new">কোনো দিন শেষ হয়নি</option>
              <option value="done">কোর্স শেষ</option>
            </select>
            <select
              aria-label="সাজান"
              value={sort}
              onChange={(e) => {
                order(e.target.value);
                go(0);
              }}
            >
              <option value="recent">সাম্প্রতিক</option>
              <option value="progress">বেশি অগ্রগতি</option>
              <option value="score">কম স্কোর</option>
              <option value="name">নাম অনুযায়ী</option>
            </select>
          </div>
          <Feedback
            message={error || (busy ? 'তালিকা আসছে…' : !match.length ? 'কোনো শিক্ষার্থী পাওয়া যায়নি।' : '')}
          />
          <div className="am-grid">
            {match.slice(at * size, at * size + size).map((m) => (
              <button className="am-panel am-person" key={m.uid} onClick={() => select(m.uid)}>
                <span className="am-line">
                  <b>{m.display_name || 'শিক্ষার্থী'}</b>
                  <em className={low(m) ? 'am-low' : ''}>{score(m)}</em>
                </span>
                <small>{m.email}</small>
                <progress value={m.done} max={180} aria-label="কোর্সের অগ্রগতি" />
                <span>
                  {num(m.done)}/১৮০ দিন · উপস্থিতি {num(m.attendance)} দিন
                </span>
                <span className="am-line">
                  <small>
                    রিভিউ {num(m.reviews)} · লক {num(m.locks?.length || 0)}
                  </small>
                  <strong>বিস্তারিত →</strong>
                </span>
              </button>
            ))}
          </div>
          {pages > 1 && (
            <div className="am-line">
              <button aria-label="আগের পাতা" className="am-alt" disabled={!at} onClick={() => go(at - 1)}>
                <ArrowLeft size={16} />
              </button>
              <span>
                {num(at + 1)} / {num(pages)} · {num(match.length)} জন
              </span>
              <button
                aria-label="পরের পাতা"
                className="am-alt"
                disabled={at >= pages - 1}
                onClick={() => go(at + 1)}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
