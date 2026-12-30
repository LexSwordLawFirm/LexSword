"""Generate local fallback speech for each line, then pack by ten course days.
Requires FFmpeg built with flite and libmp3lame; runtime needs neither.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, struct, subprocess, tempfile
ROOT=Path(__file__).resolve().parents[1]
lessons=json.loads((ROOT/'src/Lexspeak/contextVocabularyData.json').read_text())
articles=json.loads((ROOT/'src/Lexspeak/articleNarratives.json').read_text())
source=(ROOT/'src/Lexspeak/rolePlayOpenings.txt').read_text().splitlines()
result=[]
for day,(row,lesson,article) in enumerate(zip(source,lessons,articles),1):
    number,*lines=row.split('|')
    assert int(number)==lesson['day']==article['day']==day and len(lines)==4
    extra=(day-1)//30
    # Follow-up exchanges draw on the same article's existing speaking models,
    # with more exchanges progressively added at each 30-day band.
    if extra:
        for item in lesson['generation'][-extra:]:
            lines.extend([item['question'],item['starter']])
    result.append({'day':day,'title':article['title'],'lines':lines})
assert len(result)==180
(ROOT/'src/Lexspeak/dailyRolePlayData.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
out=ROOT/'public/lexspeak/roleplay';out.mkdir(parents=True,exist_ok=True)
def clip(item):
    key,text,index=item
    with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',suffix='.txt') as f:
        f.write(text.replace('’',"'").replace('“','"').replace('”','"').replace('–','-'));f.flush()
        # Two distinct prerecorded fallback voices: A (rms), B (slt).
        voice='slt' if index%2 else 'rms'
        proc=subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i',f'flite=textfile={f.name}:voice={voice}','-af','apad=pad_dur=0.08','-ar','22050','-ac','1','-codec:a','libmp3lame','-b:a','32k','-f','mp3','pipe:1'],capture_output=True,check=True)
    assert len(proc.stdout)>1000
    return key,proc.stdout
for group in range(18):
    items=[(f"{d['day']}:{i}",line,i) for d in result[group*10:group*10+10] for i,line in enumerate(d['lines'])]
    with ThreadPoolExecutor(max_workers=4) as pool:
        records=list(pool.map(clip,items))
    index={}; offset=0; chunks=[]
    for key,data in records:
        index[key]=[offset,len(data)];offset+=len(data);chunks.append(data)
    header=json.dumps(index,separators=(',',':')).encode()
    (out/f'voice-{group+1:02d}.bin').write_bytes(struct.pack('<I',len(header))+header+b''.join(chunks))
    print(f'Voice pack {group+1:02d}: {len(items)} voices, {offset//1024} KiB',flush=True)
