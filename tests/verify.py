from pathlib import Path
import json, re, math
root=Path(__file__).resolve().parent.parent
data=json.loads((root/'src/Lexspeak/contextVocabularyData.json').read_text())
assert [d['day'] for d in data]==list(range(1,181))
n=0
sql={}
for file in sorted((root/'sql').glob('0[2-7]*.sql')):
 for l in file.read_text().splitlines():
  m=re.match(r"^\((\d+),'(.*)'::jsonb,(\d+),(\d+)\)[,;]?$",l)
  if m: sql[int(m[1])]=(json.loads(m[2].replace("''","'")),int(m[3]),int(m[4]))
assert len(sql)==180
def norm(s):return ' '.join(re.findall(r"[a-z0-9]+(?:['-][a-z0-9]+)*",s.lower().replace('’',"'")))
for day in data:
 d=day['day'];items=day['items'];count=31 if d==6 else 30;n+=count
 assert len(items)==count
 assert len(set(norm(i['word']) for i in items))==count
 assert len(set(i['meaning'] for i in items))==count
 assert all(len(norm(i['word']).split())>=2 for i in items)
 assert all(re.search(r'\b'+re.escape(i['word'])+r'\b',i['example'],re.I) for i in items)
 assert all(i['gap'].count('________')==1 for i in items)
 assert all('প্রসঙ্গ:' not in i['translation'] and '*' not in i.get('story','') for i in items)
 assert all(i.get('story','@').count('@')==1 for i in items)
 assert len(day['storySections'])==len(day['generation'])==6
 for sections in (day['storySections'],day['generation']):
  assert sorted(i for s in sections for i in s['indices'])==list(range(count))
 assert all(5<=len(s['indices'])<=6 for s in day['storySections'])
 assert sql[d][0]==[[i['word'],i['meaning'],i['standalone']] for i in items]
 assert sql[d][1]==day['readingSeconds']>=120
 assert all(i['word'] and i['meaning'] and i['example'] and i['translation'] for i in items)
assert n==5401 and sum(v[2] for v in sql.values())==700
expected='new address|live in the city|live in a village|live near the river|live near the park|live near the market|at home|at work|at school|at the office|in court|turn left|turn right|straight ahead|next to the bank|opposite the school|between two shops|near the entrance|across from the hotel|far away|find my way|in my bedroom|in the living room|in the kitchen|on the balcony|a relative|my cousin|take care of|get along|in our household|feel at home'.split('|')
assert [i['word'] for i in data[5]['items']]==expected
print('PASS: 180 days, 5401 distinct-within-day chunks, 1080 story sections, 1080 speaking questions, 700 original pattern cards, 6101 total cards.')
print('PASS: exact day-six item sequence, unique answer keys, gap model matches, SQL/client concordance, dynamic reading durations',min(x['readingSeconds'] for x in data),'to',max(x['readingSeconds'] for x in data),'seconds.')
