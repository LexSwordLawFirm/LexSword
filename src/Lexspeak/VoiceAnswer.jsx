import {GrammarField} from "./GrammarField";
import React, { useEffect, useId, useRef, useState } from 'react';
import { Circle, Download, Keyboard, Mic, Square } from 'lucide-react';
import { scoreTranscript } from './lexspeakOfflineEngine';
import { normal } from './lexspeakCurriculum';
import { startAudio } from './audioSession';

const formats = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
const closeStream = (stream) => stream?.getTracks().forEach((track) => track.stop());

function makeRecorder(stream) {
  for (const mimeType of formats) {
    try {
      if (MediaRecorder.isTypeSupported?.(mimeType)) return new MediaRecorder(stream, { mimeType });
    } catch {
      // Some browsers report support but reject options on the actual input.
    }
  }
  return new MediaRecorder(stream);
}

function micError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'সাইটের সেটিংসে মাইক্রোফোনের অনুমতি দিন। চাইলে নিচে উত্তর লিখুন।';
    case 'NotFoundError':
      return 'মাইক্রোফোন পাওয়া যায়নি। সংযোগ দেখুন অথবা উত্তর লিখুন।';
    case 'NotReadableError':
    case 'AbortError':
      return 'মাইক্রোফোন ব্যস্ত। অন্য অ্যাপে মাইক বন্ধ করে আবার চেষ্টা করুন।';
    default:
      return 'রেকর্ড করা যায়নি। আবার চেষ্টা করুন অথবা নিচে উত্তর লিখুন।';
  }
}

function Clock() {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => set(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="ls-clock">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
}

export default function VoiceAnswer({
  value,
  onChange,
  min,
  minUnique = 0,
  minSentences = 0,
  target,
  recordOnly = false,
  textOnly = false,
  onRecordingComplete,
  onReviewed,
  onRecordStart,
  shadowReplay = false,
}) {
  const id = useId();
  const [message, notify] = useState('');
  const [action, setAction] = useState('');
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState(null);
  const [pace, setPace] = useState(null);
  const current = useRef();
  const played = useRef();
  const releaseReplay = useRef();
  const callback = useRef(onChange);
  callback.current = onChange;
  const recordingComplete = useRef(onRecordingComplete);
  recordingComplete.current = onRecordingComplete;
  // Cloud/browser speech recognition is intentionally disabled: LexSpeak uses local recording and manual reflection only.
  const speech = null;
  const text = value?.text || '';
  const words = normal(text)
    .split(' ')
    .filter((w) => /[a-z]/.test(w)).length;
  const uniqueWords = new Set((text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []).map(w => w.toLowerCase())).size;
  const sentenceCount = text.split(/[.!?]+/).map(x => x.trim()).filter(x => /[A-Za-z]/.test(x)).length;
  const matches = target ? normal(text) === normal(target) : words >= (min || 0) && uniqueWords >= minUnique && sentenceCount >= minSentences;

  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );

  useEffect(() => {
    const blur = () => {
      const job = current.current;
      // A permission prompt itself may take focus before the microphone opens.
      if (job?.recorder || job?.recognition || job?.mode === 'hold') job.stop();
    };
    const leave = () => current.current?.stop();
    const hide = () => {
      if (document.hidden) leave();
    };
    const endPointer = (e) => {
      const job = current.current;
      if (job?.mode === 'hold' && job.pointer === e.pointerId) job.stop();
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    window.addEventListener('blur', blur);
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pointerup', endPointer);
      window.removeEventListener('pointercancel', endPointer);
      window.removeEventListener('blur', blur);
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hide);
      const job = current.current;
      current.current = null;
      job?.stop();
      try {
        job?.recognition?.abort();
      } catch {
        /* already ended */
      }
      releaseReplay.current?.();
    };
  }, []);

  async function start(mode, pointer) {
    if (current.current && !current.current.stopped) return;
    if (mode !== 'dictate' && onRecordStart) {
      onRecordStart();
      setClip(null);
      played.current = null;
    }
    const job = { mode, pointer };
    const live = () => current.current === job;
    job.stop = () => {
      if (job.stopped) return;
      job.stopped = true;
      clearTimeout(job.limit);
      job.endedAt = performance.now();
      job.release();
      try {
        if (job.recorder?.state === 'recording') job.recorder.stop();
        job.recognition?.stop();
      } catch {
        if (live()) notify('রেকর্ডিং বন্ধ হয়েছে। নিচে উত্তর লিখতে পারেন।');
      } finally {
        closeStream(job.stream);
      }
      if (!live()) return;
      setAction('');
      setRecording(false);
      if (!job.recorder && !job.recognition && !job.error) {
        notify('মাইকের অনুমতি দিয়ে আবার চেপে ধরুন অথবা ট্যাপ করে শুরু করুন।');
      }
    };
    job.release = startAudio(job.stop);
    current.current = job;
    setAction(mode);
    setPace(null);
    notify('');
    const error = (message) => {
      if (!live()) return;
      job.error = true;
      job.stop();
      notify(message);
    };

    // Mobile browsers commonly end a continuous SpeechRecognition session after
    // a short pause. Use one utterance per tap on phones and commit its final
    // transcript before resetting the control. Desktop keeps continuous dictation.
    if (mode === 'dictate') {
      try {
        if (!speech) throw new Error('SpeechRecognition unavailable');
        const sr = (job.recognition = new speech());
        const mobile =
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
          (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));
        const baseText = text.trim();
        sr.lang = 'en-US';
        sr.continuous = !mobile;
        sr.interimResults = true;
        sr.maxAlternatives = 1;
        sr.onstart = () => {
          job.startedAt = performance.now();
        };
        sr.onresult = (e) => {
          if (!live() || job.edited || job.error) return;
          const finalParts = [];
          const interimParts = [];
          for (let i = 0; i < e.results.length; i++) {
            const transcript = e.results[i]?.[0]?.transcript?.trim();
            if (!transcript) continue;
            (e.results[i].isFinal ? finalParts : interimParts).push(transcript);
          }
          const spoken = [...finalParts, ...interimParts].join(' ').trim();
          if (spoken) {
            job.gotText = true;
            job.finalTranscript = spoken;
            const combined = [baseText, spoken].filter(Boolean).join(' ').slice(0, 3000);
            callback.current({ text: combined, via: 'voice' });
          }
        };
        sr.onerror = (e) => {
          if (e?.error === 'aborted' && job.stopped) return;
          error(
            e?.error === 'not-allowed' || e?.error === 'service-not-allowed'
              ? 'মাইক্রোফোন ও Speech Recognition-এর অনুমতি দিন। চাইলে নিজে লিখুন।'
              : 'কথা থেকে লেখা তৈরি হয়নি। আবার ট্যাপ করুন অথবা নিজে লিখুন।',
          );
        };
        sr.onend = () => {
          if (!live() || job.edited || job.error) return;
          const elapsed = ((job.endedAt || performance.now()) - job.startedAt) / 1000;
          const spoken = scoreTranscript(job.finalTranscript).wordCount;
          if (elapsed >= 8 && spoken >= 5) setPace(Math.round((60 * spoken) / elapsed));
          job.stopped = true;
      clearTimeout(job.limit);
          job.release();
          current.current = null;
          setAction('');
          setRecording(false);
          notify(
            job.gotText
              ? 'কথা লেখা হয়েছে। প্রয়োজনে সম্পাদনা করুন বা আবার ট্যাপ করে আরও বলুন।'
              : 'কথা বোঝা যায়নি। আবার ট্যাপ করে স্পষ্টভাবে বলুন অথবা লিখুন।',
          );
        };
        sr.start();
      } catch {
        error('কথা থেকে লেখা চালু করা যায়নি। Chrome-এ মাইক্রোফোনের অনুমতি দিন অথবা নিজে লিখুন।');
      }
      return;
    }

    if (window.isSecureContext === false) return error('রেকর্ড করতে সাইটটি HTTPS দিয়ে খুলুন।');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return error('এই ব্রাউজারে রেকর্ডিং সুবিধা নেই। আপডেট করা ব্রাউজার ব্যবহার করুন অথবা উত্তর লিখুন।');
    }
    try {
      const stream = (job.stream = await navigator.mediaDevices.getUserMedia({ audio: true }));
      if (!live() || job.stopped || document.hidden) {
        closeStream(stream);
        job.stop();
        return;
      }
      const chunks = [];
      const rec = (job.recorder = makeRecorder(stream));
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onerror = (e) => error(micError(e.error));
      rec.onstop = () => {
        job.stop();
        if (!live() || job.error) return;
        if (!chunks.length) {
          notify('অডিও পাওয়া যায়নি। একটু বেশি সময় ধরে বলুন অথবা লিখুন।');
          return;
        }
        const type = chunks[0].type || rec.mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type });
        const url = URL.createObjectURL(blob);
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const seconds = Math.round(((job.endedAt || performance.now()) - job.startedAt) / 1000);
        setClip({ url, ext, seconds, blob });
        notify('রেকর্ড হয়েছে। শুনে ছন্দ ও বিরতি মিলিয়ে নিন।');
        recordingComplete.current?.({ url, ext, seconds });
      };
      stream.getAudioTracks()[0]?.addEventListener('ended', job.stop, { once: true });
      job.startedAt = performance.now();
      rec.start();
      if (onReviewed) job.limit = setTimeout(job.stop, shadowReplay ? 30000 : 178000);
      setRecording(true);
    } catch (err) {
      if (live()) error(micError(err));
      else closeStream(job.stream);
    }
  }

  const stopHold = (pointer) => {
    const job = current.current;
    if (job?.mode === 'hold' && job.pointer === pointer) job.stop();
  };
  const toggle = (mode) => (action === mode ? current.current?.stop() : start(mode));
  return (
    <div className="ls-answer">
      {!textOnly && (
        <div className="ls-mic-actions">
          <button
            type="button"
            disabled={!!action && action !== 'hold'}
            className="ls-hold-button"
            aria-pressed={action === 'hold'}
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary) return;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* window handles release */
              }
              start('hold', e.pointerId);
            }}
            onPointerUp={(e) => stopHold(e.pointerId)}
            onPointerCancel={(e) => stopHold(e.pointerId)}
            onLostPointerCapture={(e) => stopHold(e.pointerId)}
            onKeyDown={(e) => {
              if ([' ', 'Enter'].includes(e.key)) {
                e.preventDefault();
                if (!e.repeat) start('hold', 'key');
              }
            }}
            onKeyUp={(e) => {
              if ([' ', 'Enter'].includes(e.key)) stopHold('key');
            }}
            onBlur={() => stopHold('key')}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Mic size={17} />
            {action === 'hold' ? (recording ? 'বলুন…' : 'অপেক্ষা করুন') : 'চেপে ধরে বলুন'}
          </button>
          <button
            type="button"
            className="ls-tap"
            aria-pressed={action === 'tap'}
            disabled={!!action && action !== 'tap'}
            onClick={() => toggle('tap')}
          >
            {action === 'tap' ? (
              <>
                <Square size={13} fill="currentColor" /> থামান
              </>
            ) : (
              <>
                <Circle size={12} fill="currentColor" /> ট্যাপে শুরু
              </>
            )}
          </button>
        </div>
      )}
      <div className="ls-mic-msg" role="status">
        {recording ? (
          <>
            <Clock /> রেকর্ড হচ্ছে। {action === 'hold' ? 'শেষ হলে ছেড়ে দিন।' : 'শেষ হলে থামান।'}
          </>
        ) : action === 'dictate' ? (
          'ইংরেজিতে বলুন। লেখা তৈরি হচ্ছে…'
        ) : action ? (
          'মাইক্রোফোনের অনুমতি দিন…'
        ) : (
          onReviewed ? message.replace(/(?:চাইলে )?(?:অথবা )?(?:নিচে )?উত্তর লিখুন।|অথবা লিখুন।/g, 'রেকর্ড করে আবার চেষ্টা করুন।') : message
        )}
      </div>
      {!textOnly && clip && !action && (
        <div className="ls-replay">
          <audio
            key={clip.url}
            src={clip.url}
            controls
            preload="metadata"
            aria-label="নিজের রেকর্ড শুনুন"
            onPlay={(e) => {
              const player = e.currentTarget;
              releaseReplay.current = startAudio(() => player.pause());
            }}
            onPause={() => releaseReplay.current?.()}
            onEnded={(event) => {
              const player = event.currentTarget;
              // Seeking to the end does not constitute a playback review.
              if (onReviewed) {
                let listened = 0;
                for (let i = 0; i < player.played.length; i++)
                  listened += player.played.end(i) - player.played.start(i);
                const duration = Number.isFinite(player.duration) ? player.duration : player.currentTime;
                if (!listened || listened < duration * (shadowReplay ? 0.995 : 0.93)) {
                  notify('শুরু থেকে পুরো রেকর্ডটি শুনুন।');
                  return;
                }
                onReviewed(clip);
              }
              played.current = clip.url;
            }}
          />
          <a
            href={clip.url}
            download={'LexSpeak-' + id.replace(/[^a-z0-9]/gi, '') + '.' + clip.ext}
            aria-label="রেকর্ড ডাউনলোড করুন"
            title="রেকর্ড ডাউনলোড করুন"
          >
            <Download size={18} />
          </a>
        </div>
      )}
      {!recordOnly && (
        <>
          <div className="ls-write-row">
            <label htmlFor={id}>
              <Keyboard size={16} /> লিখে উত্তর দিন
            </label>
            {speech && (
              <button
                type="button"
                disabled={!!action && action !== 'dictate'}
                aria-pressed={action === 'dictate'}
                onClick={() => toggle('dictate')}
              >
                {action === 'dictate' ? 'লেখা থামান' : 'কথা থেকে লেখা'}
              </button>
            )}
          </div>
          <GrammarField as="textarea" grammarEnabled={!target||!matches}
            id={id}
            className="ls-textarea"
            value={text}
            rows={target ? 2 : 4}
            placeholder="ইংরেজিতে লিখুন…"
            maxLength={3000}
            lang="en"
            spellCheck={false}
            onChange={(e) => {
              const job = current.current;
              if (job) {
                job.edited = true;
                if (job.mode === 'dictate') job.stop();
              }
              notify('');
              setPace(null);
              onChange({
                text: e.target.value,
                via: clip && played.current === clip.url ? 'playback' : 'typed',
              });
            }}
          />
        </>
      )}
      {clip && !action && !textOnly && <small className="block">রেকর্ডের দৈর্ঘ্য {clip.seconds} সেকেন্ড</small>}
      {!recordOnly && text && (target || min) && (
        <p className={matches ? 'ls-match' : 'ls-check-text'}>
          {target
            ? matches
              ? '✓ নমুনার সঙ্গে শব্দগুলো মিলেছে।'
              : 'নমুনার সঙ্গে শব্দগুলো মিলিয়ে নিন।'
            : words + ' / ' + min + ' শব্দ' + (minUnique ? ' · ' + uniqueWords + '/' + minUnique + ' ভিন্ন শব্দ' : '') + (minSentences ? ' · ' + sentenceCount + '/' + minSentences + ' বাক্য' : '')}
        </p>
      )}
      {!recordOnly && words > 0 && !target && (
        <small className={matches ? 'ls-match' : 'ls-check-text'}>
          {minUnique ? (uniqueWords >= minUnique ? '✓ ভিন্ন শব্দের লক্ষ্য পূরণ' : 'আরও ' + (minUnique - uniqueWords) + 'টি ভিন্ন শব্দ লিখুন') : ''}
          {minSentences ? ' · ' + (sentenceCount >= minSentences ? '✓ বাক্যের লক্ষ্য পূরণ' : 'আরও ' + (minSentences - sentenceCount) + 'টি বাক্য লিখুন') : ''}
        </small>
      )}
      {!recordOnly && words >= 5 && !target && (
        <small className="block text-slate-700">
          {scoreTranscript(text).uniqueWords}টি ভিন্ন শব্দ
          {value?.via === 'voice' && pace != null ? ' · শেষবার আনুমানিক ' + pace + ' শব্দ/মিনিট (বিরতিসহ)' : ''}
          {value?.via === 'voice' && /\b(um|uh|erm)\b/i.test(text)
            ? ' · um/uh-এর বদলে ছোট বিরতি দিয়ে আবার বলুন।'
            : ''}
        </small>
      )}
      {target && value?.via === 'voice' && words > 0 && !matches && (
        <small>নমুনার সঙ্গে কথার লেখায় পার্থক্য আছে। যন্ত্রও ভুল শুনতে পারে। শুনে নিজে মিলিয়ে নিন।</small>
      )}
    </div>
  );
}
