import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { englishSupabase as supabase } from '../englishSupabaseClient';
import { bn, skills, titleFor, errors, marks, finals, weights, errorText } from './masteryModel';
import { localClips } from './recording';

const minutes = (ms) =>
  bn(Math.floor((ms || 0) / 60000)) + ' মি ' + bn(Math.floor((ms || 0) / 1000) % 60) + ' সে';
const score = (n) => (n == null ? '—' : bn(n) + '%');
const plan = {
  shadowing: 'ধীর গতিতে একটি নমুনা শুনে নিজের রেকর্ডের জোর ও বিরতি মেলান।',
  vocabulary: 'বাংলা অর্থ দেখে ইংরেজি শব্দটি মনে করুন। নিজের বাক্যে বলুন।',
  grammar: 'বাক্যের স্থির অংশ রেখে কর্তা বা কাল বদলে দুটি বাক্য বলুন।',
  interaction: 'আবার দুই ভূমিকায় কথা বলুন। উত্তরের পর পাল্টা প্রশ্ন করুন।',
  listening: 'লেখা না দেখে শুনুন। গুরুত্বপূর্ণ অংশটি মুখে বলুন, তারপর আবার মিলিয়ে নিন।',
  speaking: 'মূল বক্তব্য ও কারণ ঠিক করুন। নোট বন্ধ করে রেকর্ড করুন।',
};
function Stats({ pairs }) {
  return (
    <div className="m4-stats">
      {pairs.map(([label, value]) => (
        <div key={label}>
          <strong>{value}</strong>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}
function Stored({ uid }) {
  const [clips, list] = useState([]),
    [run, reload] = useState(0);
  useEffect(() => {
    let live = true,
      urls = [];
    localClips(uid)
      .then((data) => {
        if (!live) return;
        urls = data.map((c) => ({ ...c, url: URL.createObjectURL(c.blob) }));
        list(urls);
      })
      .catch(() => {});
    return () => {
      live = false;
      urls.forEach((c) => URL.revokeObjectURL(c.url));
    };
  }, [uid, run]);
  if (!clips.length) return null;
  return (
    <details>
      <summary>এই ডিভাইসে রাখা রেকর্ড · {bn(clips.length)}</summary>
      <div className="ap-stack">
        {clips.map((c) => (
          <div className="m4-panel" key={c.date}>
            <small>
              দিন {bn(c.day)} · {c.name} · {new Date(c.date).toLocaleDateString('bn-BD')}
            </small>
            <audio controls preload="none" src={c.url} aria-label={c.name} />
          </div>
        ))}
        <button
          type="button"
          className="fp-link"
          onClick={async () => {
            if (window.confirm('শুধু এই ডিভাইসে রাখা নিজের রেকর্ড মুছবেন? কোর্সের ফল ঠিক থাকবে।')) {
              await localClips(uid, 'clear');
              reload((i) => i + 1);
            }
          }}
        >
          ডিভাইসে রাখা রেকর্ড মুছুন
        </button>
      </div>
    </details>
  );
}
function Summary({ r }) {
  return (
    <>
      <Stats
        pairs={[
          ['শিক্ষার্থী', bn(r.enrolled)],
          ['আজ উপস্থিত', bn(r.present)],
          ['৭ দিনে সক্রিয়', bn(r.active)],
          ['কোর্স সম্পন্ন', bn(r.passed)],
          ['মোট সম্পন্ন দিন', bn(r.days)],
          ['রেকর্ডের সময়', minutes(r.ms)],
        ]}
      />
      <details>
        <summary>গত সাত দিনের উপস্থিতি ও দুর্বলতা</summary>
        {r.attendance?.map(([dt, count]) => (
          <p className="fp-line" key={dt}>
            {bn(dt)}
            <b>{bn(count)} জন</b>
          </p>
        ))}
        <p>যেসব কাজে পুনরায় চেষ্টা লেগেছে</p>
        {Object.entries(r.weak || {}).map(([k, v]) => (
          <div className="fp-line" key={k}>
            {skills[k]} <b>{bn(v)}</b>
          </div>
        ))}
      </details>
    </>
  );
}
function LearnerReport({ r, day, uid, admin }) {
  const goal = r.done >= 180 ? 'B2–C1' : r.done >= 120 ? 'B1–B2' : r.done >= 60 ? 'A2' : 'A1';
  const weak = r.weak || [];
  const final = r.final?.total;
  const timeline = r.recent || [];
  return (
    <>
      <Stats
        pairs={[
          ['দিন সম্পন্ন', bn(r.done) + '/১৮০'],
          ['সমাপ্তি', bn(Math.floor((r.done / 180) * 100)) + '%'],
          ['রেকর্ডের সময়', minutes(r.stats.ms)],
          ['দীর্ঘতম', minutes(r.stats.longest)],
          ['পুনরায় চেষ্টা প্রয়োজন', bn(weak.length)],
          ['স্বমূল্যায়নের গড়', score(r.stats.score)],
        ]}
      />
      <small>
        শুরুর প্লেসমেন্ট · {r.placement || 'পরীক্ষা দেওয়া হয়নি'}।{' '}
        {day
          ? 'নির্বাচিত দিন ' + bn(day) + '-এর কাজের হিসাব।'
          : 'চলতি দিন ' + bn(Math.min(180, r.done + 1)) + '।'}{' '}
        রেকর্ডের সময়ে বিরতিও আছে।
      </small>
      {!!r.open?.length && (
        <div className="m4-panel">
          {r.open.map((x) => (
            <p key={x.d + '-' + x.step + '-' + x.task}>
              দিন {bn(x.d)} · {titleFor(x.task)} · {bn(x.done)}/{bn(x.total)}
            </p>
          ))}
        </div>
      )}
      {(weak.length > 0 || r.skills?.some((a) => a.missed)) && (
        <div className="m4-warning">
          <b>সংশোধন ও পুনঃপরীক্ষা</b>
          {weak.slice(0, 4).map((x) => (
            <p key={x.id}>
              দিন {bn(x.d)} · {titleFor(x.task)} · {errors[x.feedback]}
            </p>
          ))}
          {r.skills
            ?.filter((x) => x.missed)
            .slice(0, 2)
            .map((x) => (
              <p key={x.skill}>
                {skills[x.skill]} · {plan[x.skill]}
              </p>
            ))}
        </div>
      )}
      {final != null && (
        <div className="m4-panel">
          <b>
            চূড়ান্ত ফল · {bn(final)}/১০০ · {final >= 80 ? 'উত্তীর্ণ' : 'পুনঃপরীক্ষা বাকি'}
          </b>
          {finals.map((v, i) => (
            <p className="fp-line" key={v}>
              {v}{' '}
              <b>
                {bn(((r.final['final.' + i] * weights[i]) / 100).toFixed(1))}/{bn(weights[i])}
              </b>
            </p>
          ))}
          <p>উচ্চারণসহ আট অংশের নম্বর নিজের মূল্যায়ন থেকে এসেছে।</p>
          <p>কোর্সের চূড়ান্ত স্তর · {final >= 80 && r.done === 180 ? 'উচ্চতর স্তরের কাজ সম্পন্ন' : 'মূল্যায়ন চলছে'}।</p>
          <small>
            স্বাধীনভাবে যুক্তি ব্যাখ্যা, দ্বিমত সামলানো ও উপস্থাপনা এই স্তরের লক্ষ্য। এটি আনুষ্ঠানিক CEFR সনদ নয়।
          </small>
        </div>
      )}
      <details>
        <summary>দক্ষতার অগ্রগতি ও ভাষার লক্ষ্য</summary>
        {r.self?.length > 0 && (
          <div className="m4-panel">
            <b>নিজের মূল্যায়ন · গৃহীত রেকর্ড</b>
            {r.self.map((x) => (
              <p className="fp-line" key={x.i}>
                {marks[x.i - 1]} <b>{score(x.score)}</b>
              </p>
            ))}
            <small>শিক্ষার্থী নিজে নম্বর দিয়েছেন। উচ্চারণের স্বয়ংক্রিয় স্কোর নেই।</small>
          </div>
        )}
        {r.skills?.map((x) => (
          <div className="m4-panel" key={x.skill}>
            <b>{skills[x.skill]}</b>
            <p>
              যাচাই {bn(x.tries)} · পাস {bn(x.tries - x.missed)} · সংশোধন {bn(x.missed)}
            </p>
            {x.self != null && <small>স্বমূল্যায়ন · {score(x.self)}</small>}
          </div>
        ))}
        <p>
          পাঠের লক্ষ্য · {goal}।{' '}
          {r.done >= 120
            ? 'যুক্তি দাঁড় করানো, বিকল্প ব্যাখ্যা ও আপত্তির জবাব।'
            : r.done >= 60
              ? 'অভিজ্ঞতা ব্যাখ্যা ও মতের পক্ষে কারণ বলা।'
              : 'পরিচিত বিষয়ে সংক্ষিপ্ত প্রশ্ন ও উত্তর।'}
        </p>
        <small>
          আনুষ্ঠানিক CEFR স্তর নির্ধারিত হয়নি। উচ্চারণ বা সাবলীলতার স্বাধীন মূল্যায়ন করতে শিক্ষককে রেকর্ড শোনান।
        </small>
      </details>
      {!day && !!r.trend?.length && (
        <details>
          <summary>৩০ দিন করে শেখার অগ্রগতি</summary>
          <small>
            শব্দের সংখ্যা সফলভাবে মনে করা কার্ড থেকে। ব্যাকরণে সব চেষ্টা এবং শোনায় শুনে উত্তর দেওয়ার সব চেষ্টা ধরা
            হয়েছে।
          </small>
          {r.trend.map((t) => (
            <div key={t.period} className="m4-panel">
              <b>
                দিন {bn(t.period * 30 - 29)}–{bn(t.period * 30)} · চর্চা {bn(t.days)} দিন
              </b>
              <p>
                শব্দ {bn(t.words)} · রেকর্ড {minutes(t.seconds * 1000)}
              </p>
              <p>
                ব্যাকরণ {score(t.grammar)} · শুনে উত্তর {score(t.listening)}
              </p>
              <small>স্বমূল্যায়ন {score(t.own)}</small>
            </div>
          ))}
        </details>
      )}
      <details>
        <summary>মুখের চর্চা ও পুনঃপরীক্ষার ইতিহাস</summary>
        <small>সাম্প্রতিক সর্বোচ্চ ১২০টি রেকর্ড বা সংশোধন। শব্দসংখ্যা শিক্ষার্থীর লেখা থেকে গণনা করা।</small>
        <div className="m4-scroll">
          {timeline.map((x) => (
            <div className="m4-panel" key={x.id}>
              <small>
                দিন {bn(x.d)} · {bn(x.occurred.slice(0, 10))} · চেষ্টা {bn(x.attempt)}
              </small>
              <p>
                <b>{titleFor(x.task)}</b> · {x.passed ? 'পাস' : 'আবার দিন'}
              </p>
              {x.duration_ms != null && (
                <p>
                  {minutes(x.duration_ms)} · শব্দ {bn(x.words)} · ভিন্ন {bn(x.variety)}
                </p>
              )}
              {x.grade != null && <small>নিজের নম্বর · {score(x.grade)}</small>}
              {x.feedback && <p>{errors[x.feedback]}</p>}
            </div>
          ))}
        </div>
      </details>
      <details>
        <summary>দৈনিক কুইজ ও সাপ্তাহিক–মাসিক ফল</summary>
        <div className="m4-scroll">
          {r.checkpoints?.map((t) => (
            <p key={t.d}>
              দিন {bn(t.d)} · {t.d % 30 === 0 ? 'মাসিক' : 'সাপ্তাহিক'} · পাস {bn(t.passed)}/৬ · ব্যর্থ চেষ্টা{' '}
              {bn(t.failed)} · স্বমূল্যায়ন {score(t.grade)}
            </p>
          ))}
          {r.quizzes?.map((t) => (
            <p className="fp-line" key={t.scope}>
              <span>
                {t.scope.includes(':') ? t.scope : 'দিন ' + bn(t.scope)} · {bn(t.date)}
              </span>
              <b>{score(t.result)}</b>
            </p>
          ))}
        </div>
      </details>
      {!admin && <Stored uid={uid} />}
    </>
  );
}
export default function MasteryReport({ uid, day, overview = false, admin = false }) {
  const [data, load] = useState(null),
    [message, warn] = useState(''),
    [run, reload] = useState(0);
  useEffect(() => {
    let live = true;
    warn('');
    load(null);
    async function sync() {
      try {
        const { data, error } = await supabase.rpc('lexspeak_progress_v4', {
          p_target: uid || null,
          p_day: day || null,
          p_overview: overview,
        });
        if (error) throw error;
        if (live) load(data);
      } catch (e) {
        if (live) warn(errorText(e));
      }
    }
    sync();
    return () => {
      live = false;
    };
  }, [uid, day, overview, run]);
  return (
    <section className="fp ap ap-stack m4">
      <div className="fp-line">
        <h3>{overview ? 'কোর্সের পরিসংখ্যান' : admin ? 'শিক্ষার্থীর চর্চা' : 'আমার অগ্রগতি'}</h3>
        <button
          type="button"
          className="fp-link"
          aria-label="ফল আবার দেখুন"
          onClick={() => reload((v) => v + 1)}
        >
          <RefreshCw size={16} />
        </button>
      </div>
      {message ? (
        <small role="alert">{message}</small>
      ) : !data ? (
        <small>লোড হচ্ছে…</small>
      ) : overview ? (
        <Summary r={data} />
      ) : (
        <LearnerReport r={data} {...{ day, uid, admin }} />
      )}
    </section>
  );
}
