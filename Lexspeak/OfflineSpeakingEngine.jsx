import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildDailySpeakingTasks, scoreTranscript, getOfflineRoleplay, analyseRoleplayReply } from './lexspeakOfflineEngine';

export default function OfflineSpeakingEngine({ supabase, userId, lessonTitle = 'Everyday communication', dayNumber = 1, modelText = 'Could you please explain that again?', onSaved }) {
  const tasks = useMemo(() => buildDailySpeakingTasks(lessonTitle, dayNumber), [lessonTitle, dayNumber]);
  const [taskIndex, setTaskIndex] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [recognitionState, setRecognitionState] = useState('idle');
  const [recognitionError, setRecognitionError] = useState('');
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [roleReply, setRoleReply] = useState('');
  const [roleResult, setRoleResult] = useState(null);
  const [savedMessage, setSavedMessage] = useState('');
  const [selfRating, setSelfRating] = useState('3');
  const recognitionRef = useRef(null);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const startedAtRef = useRef(0);
  const task = tasks[taskIndex];
  const roleplay = useMemo(() => getOfflineRoleplay(dayNumber), [dayNumber]);
  const result = useMemo(() => scoreTranscript(transcript, modelText), [transcript, modelText]);
  const SpeechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

  useEffect(() => () => {
    try { recognitionRef.current?.stop(); } catch {}
    try { mediaRef.current?.stream?.getTracks()?.forEach(t => t.stop()); } catch {}
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  function speak(text) {
    if (!('speechSynthesis' in window)) { setRecognitionError('এই ব্রাউজারে Text-to-Speech সমর্থিত নয়।'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB'; utterance.rate = 0.88; utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => /^en-GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  function startRecognition() {
    setRecognitionError('');
    if (!SpeechRecognition) { setRecognitionError('এই ব্রাউজারে Speech Recognition নেই। Chrome বা Edge ব্যবহার করুন; না হলে নিচে নিজের উত্তর লিখুন এবং Record করুন।'); return; }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-GB'; recognition.continuous = true; recognition.interimResults = true;
      recognition.onstart = () => setRecognitionState('listening');
      recognition.onerror = e => { setRecognitionState('idle'); setRecognitionError(`Speech recognition: ${e.error}. আপনি চাইলে উত্তর লিখে বা রেকর্ড করে অনুশীলন চালাতে পারবেন।`); };
      recognition.onend = () => setRecognitionState('idle');
      recognition.onresult = e => {
        let finalText = '';
        for (let i = 0; i < e.results.length; i++) if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
        if (finalText) setTranscript(prev => `${prev} ${finalText}`.trim());
      };
      recognitionRef.current = recognition; recognition.start();
    } catch (e) { setRecognitionError(e.message || 'Could not start speech recognition.'); }
  }
  function stopRecognition() { try { recognitionRef.current?.stop(); } catch {} setRecognitionState('idle'); }

  async function startRecording() {
    setRecognitionError('');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setRecognitionError('এই ডিভাইসে অডিও রেকর্ডিং সমর্থিত নয়।'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream); chunksRef.current = []; startedAtRef.current = Date.now();
      recorder.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob)); stream.getTracks().forEach(t => t.stop());
      };
      mediaRef.current = recorder; recorder.start(); setRecording(true);
    } catch (e) { setRecognitionError('মাইক্রোফোন অনুমতি পাওয়া যায়নি: ' + e.message); }
  }
  function stopRecording() { if (mediaRef.current?.state === 'recording') mediaRef.current.stop(); setRecording(false); }

  async function savePractice() {
    if (!supabase || !userId) { setSavedMessage('লগইন বা Supabase সংযোগ নেই; এই অনুশীলন এখন সার্ভারে সেভ করা যায়নি।'); return; }
    const payload = {
      user_id: userId, task_id: task.id, transcript: transcript || null,
      duration_seconds: startedAtRef.current ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000)) : null,
      self_rating: Number(selfRating), fluency_score: transcript ? result.fluencyScore : null,
      feedback: { ...result, task_type: task.type, prompt: task.prompt, engine: 'browser-local-v1' }
    };
    const { error } = await supabase.from('english_learning_speaking_submissions').insert(payload);
    if (error) { setSavedMessage('সেভ হয়নি: ' + error.message); return; }
    setSavedMessage('আপনার Speaking Practice Supabase-এ সেভ হয়েছে।'); onSaved?.();
  }

  const roleAnalysis = roleResult;
  return <section className="mt-6 space-y-5">
    <div className="rounded-2xl border bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-amber-700">NO API · BROWSER-POWERED ENGINE</p><h3 className="mt-1 text-xl font-black">Speaking Practice Engine</h3><p className="mt-1 text-sm text-slate-500">প্রতিদিন ২০টি আলাদা speaking task · শুনুন, বলুন, রেকর্ড করুন, নিজের উন্নতি মাপুন।</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Local engine</span></div>
      <div className="mt-5 flex items-center justify-between gap-3"><span className="text-sm font-bold">Task {task.number} of 20 · {task.type}</span><span className="text-xs text-slate-500">Day {dayNumber}</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-700" style={{ width: `${(task.number / 20) * 100}%` }} /></div>
      <div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="font-semibold leading-7">{task.prompt}</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => speak(task.prompt)} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold">▶ Listen to instruction</button><button onClick={() => speak(modelText)} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold">🔊 Listen to model sentence</button></div></div>
      <div className="mt-4 flex flex-wrap gap-2"><button onClick={recognitionState === 'listening' ? stopRecognition : startRecognition} className={`rounded-lg px-4 py-3 text-sm font-bold text-white ${recognitionState === 'listening' ? 'bg-rose-600' : 'bg-blue-900'}`}>{recognitionState === 'listening' ? '■ Stop speech recognition' : '🎙 Start speaking (transcribe)'}</button><button onPointerDown={startRecording} onPointerUp={stopRecording} onPointerLeave={stopRecording} onPointerCancel={stopRecording} onContextMenu={e => e.preventDefault()} className={`touch-none select-none rounded-lg px-4 py-3 text-sm font-bold text-white ${recording ? 'bg-rose-600' : 'bg-slate-700'}`}>{recording ? 'Recording… release to stop' : 'Hold to record audio'}</button></div>
      {recognitionError && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{recognitionError}</p>}
      <label className="mt-4 block text-sm font-bold">Your spoken transcript / answer</label><textarea value={transcript} onChange={e => setTranscript(e.target.value)} rows={4} className="mt-2 w-full rounded-xl border p-3 text-sm" placeholder="Speak using the microphone or type your answer here…" />
      {audioUrl && <audio controls src={audioUrl} className="mt-3 w-full" />}
      <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Words spoken</p><p className="text-2xl font-black">{result.wordCount}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Transcript fluency index</p><p className="text-2xl font-black">{transcript ? `${result.fluencyScore}/100` : '—'}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Filler words</p><p className="text-2xl font-black">{result.fillerCount}</p></div></div>
      {transcript && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{result.feedback}<br/><span className="text-xs">{result.note}</span></p>}
      <div className="mt-4 flex flex-wrap items-center gap-3"><label className="text-sm">নিজের পারফরম্যান্স রেটিং</label><select value={selfRating} onChange={e => setSelfRating(e.target.value)} className="rounded-lg border p-2 text-sm">{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}/5</option>)}</select><button onClick={savePractice} className="rounded-lg bg-emerald-700 px-4 py-3 text-sm font-bold text-white">Save practice</button></div>
      {savedMessage && <p className="mt-3 text-sm font-semibold">{savedMessage}</p>}
      <div className="mt-5 flex justify-between gap-3"><button disabled={taskIndex === 0} onClick={() => setTaskIndex(i => i - 1)} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40">Previous task</button><button disabled={taskIndex === 19} onClick={() => { setTaskIndex(i => i + 1); setTranscript(''); setSavedMessage(''); }} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Next task →</button></div>
    </div>
    <div className="rounded-2xl border bg-white p-5 md:p-6"><p className="text-xs font-bold tracking-widest text-amber-700">SCRIPTED CONVERSATION · NO GENERATIVE AI</p><h3 className="mt-1 text-xl font-black">Role-play Partner: {roleplay.role}</h3><p className="mt-2 text-sm text-slate-500">Your partner: {roleplay.counterpart}</p><div className="mt-3 rounded-xl bg-amber-50 p-4 text-sm leading-6">“{roleplay.opening}”<p className="mt-2 text-xs text-amber-900">Your task: {roleplay.objective}</p></div><textarea value={roleReply} onChange={e => { setRoleReply(e.target.value); setRoleResult(null); }} rows={4} className="mt-3 w-full rounded-xl border p-3 text-sm" placeholder="Reply as the advocate / learner. Then speak your answer aloud…"/><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => speak(roleplay.opening)} className="rounded-lg border px-3 py-2 text-sm">🔊 Hear partner</button><button onClick={() => { setRoleResult(analyseRoleplayReply(roleReply, roleplay)); }} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-bold text-white">Analyse my reply</button></div>{roleAnalysis && <div className="mt-3 rounded-xl bg-slate-50 p-4 text-sm"><p className="font-bold">Practice score: {roleAnalysis.score}/100 · {roleAnalysis.wordCount} words</p><p className="mt-1">{roleAnalysis.feedback}</p><p className="mt-2 text-xs text-slate-500">Useful phrases found: {roleAnalysis.matched.join(', ') || 'None yet'} · Try to include: {roleAnalysis.missing.join(', ') || 'Good coverage'}</p></div>}</div>
  </section>;
}
