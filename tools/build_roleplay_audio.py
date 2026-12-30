"""Build article-based role play dialogues and corresponding custom speech.
Existing clips are reused where text and role match. No lesson source is edited.
Run with ffmpeg (flite, libmp3lame). The immutable four-line openings remain separate.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, struct, subprocess, tempfile, os
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'src/Lexspeak'; OUT=ROOT/'public/lexspeak/roleplay'
lessons=json.loads((SRC/'contextVocabularyData.json').read_text())
articles=json.loads((SRC/'articleNarratives.json').read_text())
openings=(SRC/'rolePlayOpenings.txt').read_text().splitlines()
old=json.loads((SRC/'dailyRolePlayData.json').read_text())
# Original first-day scene: a friend asks about Tanim's first morning at work.
day1=["Is this your first morning in the city?", "Yes. I woke up early for my new job.",
"Did you get ready in a hurry?", "No. I took my time and ate breakfast.",
"What happened during rush hour?", "I was stuck in traffic on the bus.",
"Did you arrive on time?", "Yes, I arrived just in time.",
"Were you nervous at the office?", "A little. I took a deep breath.",
"How did you break the ice?", "I smiled and said hello to my colleague.",
"How did you learn the new work?", "I paid close attention and took notes.",
"Did you take a short break?", "Yes. We had a quick chat over tea.",
"When did you head back home?", "I went home after work.",
"What did you learn from the day?", "I can move one step at a time."]
templates=[
  'Could you give me an example of "{chunk}" in this situation?',
  'You mentioned "{chunk}". What might that look like in practice?',
  'How might "{chunk}" relate to the story? Give me an example.',
  'What is a practical example of "{chunk}" here?',
  'Can you connect "{chunk}" to a moment in this situation?',
]
result=[]
for n,(row,lesson,article) in enumerate(zip(openings,lessons,articles),1):
    num,*base=row.split('|');assert int(num)==lesson['day']==article['day']==n and len(base)==4
    # Two original scene exchanges, six topic-specific questions/models, plus
    # progressively more concrete follow-ups drawn from today's chunk examples.
    extra=2+(n-1)//45
    extra_sections=[0,3,1,4,2,5][:extra]
    lines=list(base)
    for j,g in enumerate(lesson['generation']):
        lines.extend((g['question'],g['starter']))
        if j in extra_sections:
            indices=g['indices']
            # Prefer a chunk not already used verbatim in the preceding model.
            choices=[lesson['items'][idx] for idx in indices if lesson['items'][idx]['word'].lower() not in g['starter'].lower()]
            it=(choices or [lesson['items'][idx] for idx in indices])[(n+j)%len(choices or indices)]
            question=templates[(n+j)%len(templates)].format(chunk=it['word'])
            lines.extend((question,it['example']))
    if n==1:lines=day1
    assert len(lines)==(10+(n-1)//45)*2
    assert len(set(lines))==len(lines), n
    result.append({'day':n,'title':article['title'],'lines':lines})
assert len(result)==180
OUT.mkdir(parents=True,exist_ok=True)
# Save old pack entries before replacing each group; reuse only matching role/text.
def old_clips(group):
    p=OUT/f'voice-{group+1:02d}.bin'
    if not p.exists():return {}
    raw=p.read_bytes();size=struct.unpack_from('<I',raw)[0];idx=json.loads(raw[4:4+size])
    out={}
    for d in old[group*10:group*10+10]:
        for i,line in enumerate(d['lines']):
            e=idx.get(f"{d['day']}:{i}")
            if e:
                offset,length=e; out[(d['day'],line,i%2)]=raw[4+size+offset:4+size+offset+length]
    return out
tmpdir=ROOT/'tools'/'.voice_tmp';tmpdir.mkdir(exist_ok=True)
def clip(item):
    day,i,line,reuse=item
    key=f'{day}:{i}'
    saved=reuse.get((day,line,i%2))
    if saved:return key,saved
    with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',suffix='.txt',dir=tmpdir) as f:
        f.write(line.replace('’',"'").replace('“','"').replace('”','"').replace('–','-').replace('—',', '));f.flush()
        voice='slt' if i%2 else 'rms'
        proc=subprocess.run(['ffmpeg','-v','error','-threads','1','-filter_threads','1','-f','lavfi','-i',f'flite=textfile={f.name}:voice={voice}','-af','apad=pad_dur=0.08','-ar','22050','-ac','1','-codec:a','libmp3lame','-b:a','32k','-f','mp3','pipe:1'],capture_output=True,check=True)
    assert len(proc.stdout)>1000,(day,i)
    return key,proc.stdout
for group in range(18):
    reuse=old_clips(group)
    items=[(d['day'],i,line,reuse) for d in result[group*10:group*10+10] for i,line in enumerate(d['lines'])]
    with ThreadPoolExecutor(max_workers=8) as pool:records=list(pool.map(clip,items))
    idx={};offset=0;chunks=[]
    for key,data in records:
        idx[key]=[offset,len(data)];offset+=len(data);chunks.append(data)
    header=json.dumps(idx,separators=(',',':')).encode()
    p=OUT/f'voice-{group+1:02d}.bin';temp=p.with_suffix('.tmp')
    temp.write_bytes(struct.pack('<I',len(header))+header+b''.join(chunks));temp.replace(p)
    print(f'Voice pack {group+1:02d}: {len(items)} voices, {offset//1024} KiB',flush=True)
(SRC/'dailyRolePlayData.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
tmpdir.rmdir()
