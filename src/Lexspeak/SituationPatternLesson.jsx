import React from 'react';
import { sceneInstruction, sceneTip } from './sceneGuidance';

const clean = value => String(value ?? '').trim();
const unique = rows => [...new Map(rows.filter(Boolean).map(row => [clean(row.en).toLowerCase(), row])).values()];

function explain(scene) {
  const pattern = clean(scene?.pattern);
  if (/^I(?:'m| am) based\b/i.test(pattern)) {
    return {
      formula: "I'm based + at/in + [কর্মস্থল, বিভাগ, শহর বা কাজের এলাকা]",
      explanation: "সহকর্মীকে আপনার কর্মস্থল, শাখা বা কাজের এলাকা কোথায়—তা জানাতে এই গঠন ব্যবহার করুন। I'm = I am। এখানে based অর্থ আপনার কর্মস্থল/কাজের অবস্থান নির্দিষ্ট কোনো জায়গার সঙ্গে যুক্ত।",
      rules: [
        'at + নির্দিষ্ট কর্মস্থল বা শাখা: at head office, at the Dhaka branch',
        'in + বিভাগ, শহর বা বিস্তৃত এলাকা: in the sales department, in Dhaka',
      ],
      examples: [
        { en: "I'm based at head office.", bn: 'আমি হেড অফিসে কর্মরত।' },
        { en: "I'm based in the sales department.", bn: 'আমি সেলস বিভাগে কর্মরত।' },
        { en: "I'm based at the Dhaka branch.", bn: 'আমি ঢাকা শাখায় কর্মরত।' },
        { en: "I'm based in Dhaka.", bn: 'আমার কর্মস্থল ঢাকায়।' },
      ],
      note: 'এখানে based মানে কর্মস্থল/অবস্থান নির্ধারিত। আর based on মানে “কোনো কিছুর ভিত্তিতে”—দুটি ব্যবহার আলাদা।',
    };
  }
  if (/^I(?:'m| am) staying\b/i.test(pattern)) {
    return {
      formula: "I'm staying + at/in/near/by + [অস্থায়ী থাকার জায়গা]",
      explanation: "I'm staying বললে বোঝায় আপনি সাময়িকভাবে কোথায় থাকছেন—যেমন ভ্রমণ বা স্বল্প সময়ের থাকার ব্যবস্থা।",
      rules: [
        'at + নির্দিষ্ট থাকার জায়গা: at a hotel, at my friend’s house',
        'in + শহর/এলাকা/কক্ষ: in Dhaka, in the city centre',
        'near + কাছাকাছি কোনো স্থান: near the airport',
      ],
      examples: [
        { en: "I'm staying at a hotel.", bn: 'আমি একটি হোটেলে থাকছি।' },
        { en: "I'm staying near the airport.", bn: 'আমি বিমানবন্দরের কাছে থাকছি।' },
        { en: "I'm staying in the city centre.", bn: 'আমি শহরের কেন্দ্রস্থলে থাকছি।' },
      ],
      note: 'staying সাধারণত সাময়িকভাবে কোথাও থাকা বোঝায়; based কর্মস্থল বা নিয়মিত কাজের অবস্থান বোঝাতে ব্যবহৃত হয়।',
    };
  }
  if (/^What makes\b/i.test(pattern)) {
    return {
      formula: 'What makes + [কোনো কাজ/বিষয়] + [কেমন/কী রকম]?',
      explanation: 'কোনো কাজ বা বিষয়কে কী সহজ, কঠিন, মজার বা আকর্ষণীয় করে—তার কারণ জানতে এই প্রশ্নটি ব্যবহার করুন। কাজকে বিষয় হিসেবে বললে verb-এর -ing রূপ বসে।',
      rules: [
        'What makes-এর পরে যে কাজ বা বিষয় নিয়ে জানতে চান সেটি বসান।',
        'কাজ বোঝালে speaking, waking, travelling-এর মতো -ing রূপ ব্যবহার করুন।',
        'শেষে easy, hard, fun-এর মতো গুণ বোঝানো শব্দ বসান।',
      ],
      examples: [
        { en: 'What makes speaking English easy?', bn: 'কোন বিষয় ইংরেজিতে কথা বলা সহজ করে?' },
        { en: 'What makes waking up early hard?', bn: 'কোন বিষয় সকালে তাড়াতাড়ি ঘুম থেকে ওঠা কঠিন করে?' },
        { en: 'What makes travelling fun?', bn: 'কোন বিষয় ভ্রমণকে আনন্দদায়ক করে?' },
      ],
      note: 'এখানে speaking / waking up / travelling হলো কাজকে বিষয় হিসেবে প্রকাশ করা -ing রূপ।',
    };
  }

  const slot = /_{2,}|\.{3,}|…|\[[^\]]+\]/.exec(pattern);
  let formula = pattern || 'আজকের পরিস্থিতির প্যাটার্ন';
  if (slot) {
    const before = pattern.slice(0, slot.index).trim();
    const after = pattern.slice(slot.index + slot[0].length).trim();
    formula = [before, '[প্রাসঙ্গিক শব্দ/তথ্য]', after].filter(Boolean).join(' + ');
  }
  return {
    formula,
    explanation: sceneInstruction(scene),
    rules: [sceneTip(scene)],
    examples: [],
    note: 'প্রথমে প্যাটার্নের স্থির অংশটি বলুন। তারপর ফাঁকা জায়গায় নিজের পরিস্থিতির সঙ্গে মেলে এমন শব্দ বা তথ্য বসান।',
  };
}

export default function SituationPatternLesson({ scene, title, speak, compact = false }) {
  if (!scene || !clean(scene.pattern)) return null;
  const detail = explain(scene);
  const sourceLines = Array.isArray(scene.lines) && scene.lines.length ? scene.lines : (scene.examples || []);
  const lines = unique(sourceLines.map(item =>
    typeof item === 'string' ? { en: item, bn: '' } : { en: item?.en, bn: item?.bn || '' }
  ));
  const examples = unique([...detail.examples, ...lines]);
  return (
    <section className="m4-panel ap-stack" aria-label="পরিস্থিতির প্যাটার্ন শেখা">
      {title && <b>{title} · পরিস্থিতির প্যাটার্ন</b>}
      <div>
        <small className="block font-semibold text-slate-600">কখন ও কেন বলবেন?</small>
        <p>{detail.explanation}</p>
      </div>
      <div>
        <small className="block font-semibold text-slate-600">সহজ সূত্র</small>
        <p className="font-semibold text-slate-800" lang="en">{detail.formula}</p>
      </div>
      {detail.rules.map((rule, i) => <p key={i} className="text-sm">{rule}</p>)}
      <div className="ap-stack">
        <small className="font-semibold text-slate-600">বাস্তব উদাহরণ</small>
        {examples.map((row, i) => (
          <div key={row.en} className="border-t border-slate-200 pt-2">
            {speak ? (
              <button type="button" className="fp-link" onClick={() => speak(row.en)}>
                <span lang="en">{row.en}</span>
              </button>
            ) : <b lang="en">{row.en}</b>}
            {row.bn && <p className="text-sm text-slate-600">{row.bn}</p>}
          </div>
        ))}
      </div>
      {detail.note && <small className="text-slate-600">{detail.note}</small>}
      {!compact && scene.chunks?.length > 0 && (
        <div>
          <small className="font-semibold text-slate-600">কথায় ব্যবহারযোগ্য অংশ</small>
          <p lang="en">{scene.chunks.join(' · ')}</p>
        </div>
      )}
    </section>
  );
}
