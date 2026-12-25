import React from 'react';
import { Volume2, Headphones } from 'lucide-react';
import VoiceAnswer from './VoiceAnswer';
import { writingTarget } from './writingRules';

function Listen({ text, speak, children }) {
  return (
    <button type="button" className="fp-link" onClick={() => speak(text)}>
      <Volume2 size={15} /> <span lang="en">{children || text}</span>
    </button>
  );
}

export default function SituationalTransfer({ units = [], stage, speak, value, onChange, day = 1 }) {
  if (!units.length) return null;
  return (
    <section className="fp-inset mt-4" aria-label="প্রাসঙ্গিক কথোপকথন অনুশীলন">
      <b>বাস্তব পরিস্থিতিতে প্রয়োগ</b>
      <p className="text-sm">আগে শেখা গঠন ব্যবহার করে নতুন পরিস্থিতিতে কথা বলুন। এখানে নতুন প্যাটার্নের ব্যাখ্যা পুনরাবৃত্তি করা হয় না।</p>
      {units.map((unit) => (
        <article key={unit.id} className="mt-3 border-t pt-3">
          <b>{unit.title}</b>
          <p>{unit.goal}</p>
          {stage === 0 && (
            <div className="text-sm">
              <b>যোগাযোগের লক্ষ্য</b>
              <p>{unit.goal}। নিচের অনুশীলনে আজকের শেখা গঠন স্বাভাবিকভাবে ব্যবহার করুন।</p>
            </div>
          )}
          {stage === 1 && (
            <div className="space-y-3">
              <b>নতুন প্রাসঙ্গিক বাক্য</b>
              {unit.examples.map((item, i) => (
                <div key={i}>
                  <Listen text={item.en} speak={speak} />
                  <p className="text-sm">{item.bn}</p>
                </div>
              ))}
            </div>
          )}
          {stage === 2 && (
            <div className="space-y-2">
              <b>কথোপকথনের চাংক</b>
              <p className="text-sm">বাক্যের মধ্যে এই শব্দগুচ্ছগুলো ব্যবহার করে বলুন।</p>
              <div className="flex flex-wrap gap-2">
                {unit.chunks.map((chunk) => (
                  <button key={chunk} type="button" className="ls-option" onClick={() => speak(chunk)}>
                    <Volume2 size={14} /> {chunk}
                  </button>
                ))}
              </div>
            </div>
          )}
          {stage === 3 && (
            <div className="space-y-2">
              <b>শুনুন ও অনুকরণ করুন</b>
              <Listen text={unit.examples[0].en} speak={speak} />
              <VoiceAnswer target={unit.examples[0].en} value={value} onChange={onChange} />
            </div>
          )}
          {stage === 4 && (
            <div className="space-y-2">
              <b>মডেল কথোপকথন</b>
              <Listen text={unit.dialogue.join(' ')} speak={speak}>
                <Headphones size={15} /> পুরো কথোপকথন শুনুন
              </Listen>
              {unit.dialogue.map((line, i) => (
                <div key={i} className={i % 2 ? 'fp-right' : ''}>
                  <b>{i % 2 ? 'B' : 'A'} · </b>
                  <Listen text={line} speak={speak} />
                </div>
              ))}
            </div>
          )}
          {stage === 5 && (
            <div className="space-y-2">
              <b>নিজে বলুন</b>
              <p>এই পরিস্থিতিতে নিজের বাস্তব তথ্য ব্যবহার করে অন্তত দুটি বাক্য বলুন।</p>
              <VoiceAnswer min={writingTarget(day).minWords} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} value={value} onChange={onChange} />
            </div>
          )}
          {stage === 6 && (
            <div className="space-y-2">
              <b>স্মরণ অনুশীলন</b>
              {unit.examples.map((item, i) => (
                <details key={i}>
                  <summary>{item.bn}</summary>
                  <Listen text={item.en} speak={speak} />
                </details>
              ))}
            </div>
          )}
          {stage === 7 && (
            <div className="space-y-2">
              <b>স্বাধীন Speaking Challenge</b>
              <p>{unit.goal} নিয়ে নোট না দেখে ৩০–৬০ সেকেন্ড কথা বলুন। অন্তত একটি চাংক ব্যবহার করুন।</p>
              <Listen text={unit.dialogue.join(' ')} speak={speak}>মডেলটি আবার শুনুন</Listen>
              <VoiceAnswer min={writingTarget(day).minWords} minUnique={writingTarget(day).minUnique} minSentences={writingTarget(day).minSentences} value={value} onChange={onChange} />
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
