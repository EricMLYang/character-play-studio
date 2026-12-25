#!/usr/bin/env python3
"""別家的字裡面，哪些也看得到這一家的部首（加、路 裡面都有口）。

shared/radicals.mjs 的 ALSO_IN 是照這支的輸出寫的；加新家、加家人之後跑一次，跟表對一對：
  python3 -I docs/common-chars/check/also_in.py            印出整張表
  python3 -I docs/common-chars/check/also_in.py --check    只說跟 ALSO_IN 差在哪裡

用拆字資料（node_modules/.cache/makemeahanzi-dictionary.txt，跑過 npm run parts 就有）一層一層拆到底。
"""
import json, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
SAME = {'水': '氵氺', '手': '扌龵', '心': '忄⺗', '火': '灬', '犬': '犭', '刀': '刂', '人': '亻', '示': '礻', '衣': '衤', '金': '釒', '言': '訁', '食': '飠', '肉': '⺼', '竹': '⺮', '足': '⻊'}
made_of = {}
for line in open(os.path.join(ROOT, 'node_modules/.cache/makemeahanzi-dictionary.txt'), encoding='utf8'):
    if line.strip():
        entry = json.loads(line)
        made_of[entry['character']] = entry.get('decomposition', '')

memo = {}
def inside(ch, depth=0):
    if ch not in memo:
        memo[ch] = set()
        for x in made_of.get(ch, ''):
            if x in '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻？?' or x == ch: continue
            memo[ch] |= {x} | (inside(x, depth + 1) if depth < 8 else set())
    return memo[ch]

js = "const m=await import('./shared/radicals.mjs');const all=m.RADICALS.flatMap(r=>Object.keys(r.members));console.log(JSON.stringify(m.RADICALS.map(r=>[r.id,r.forms,Object.keys(r.members),all.filter(c=>m.alsoHas(r.id,c))])))"
families = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT, text=True))
everyone = list(dict.fromkeys(c for _, _, members, _ in families for c in members))
wrong = 0
for fid, forms, members, listed in families:
    want = set(forms) | set(''.join(SAME.get(f, '') for f in forms))
    hit = [c for c in everyone if c not in members and (inside(c) & want or c in want)]
    if '--check' not in sys.argv: print(f"  {fid}: '{''.join(hit)}',") if hit else None
    elif set(hit) != set(listed):
        wrong += 1
        print(fid, '少寫了', ''.join(c for c in hit if c not in listed) or '（沒有）', '多寫了', ''.join(c for c in listed if c not in hit) or '（沒有）')
if '--check' in sys.argv: print('跟 ALSO_IN 一樣' if not wrong else f'{wrong} 家要改')
