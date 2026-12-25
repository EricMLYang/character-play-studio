#!/usr/bin/env python3
"""系統語音有沒有把字唸錯（多音字最常錯）。只有 macOS 能跑，要有 numpy。

做法：同一個音由 say 合成，波形幾乎一模一樣（相關係數 1.0）。把要查的那個字換成一定唸得對的寫法
（同音字，或直接寫注音），整句再合成一次來比；換成別的音反而比較像，就是唸錯。

  python3 -I docs/common-chars/check/reading.py chars [左右朋友]     單獨唸，跟字卡的注音對不對得上（不給字＝整個字庫）
  python3 -I docs/common-chars/check/reading.py lines [關鍵字]       會唸的每一句裡，RULE 列的多音字唸哪個音
  python3 -I docs/common-chars/check/reading.py spoken              換過讀音的句子（shared/voice-lines.mjs 的 READINGS）

句子很多時，最後加「第幾份 共幾份」（0 3、1 3、2 3）分開同時跑。合成過的放暫存資料夾，重跑很快。

讀結果：✗ 是真的唸錯。？ 是波形分不出來，改用「頻譜＋音高」的距離比，後面兩個數字是要的音、別的音，越小越像；
只有聲調不同的常常分不出來，？ 不等於唸錯，要自己聽一次。
"""
import collections, concurrent.futures as cf, hashlib, json, os, re, subprocess, sys, tempfile, threading, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
TTS = os.path.join(tempfile.gettempdir(), 'cps-reading')
os.makedirs(TTS, exist_ok=True)

def node(js):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT, text=True))

# ── 合成與比對 ──
def wav(text):
    path = os.path.join(TTS, hashlib.sha1(text.encode()).hexdigest()[:16] + '.wav')
    if not os.path.exists(path):
        tmp = f'{path[:-4]}.{os.getpid()}.{threading.get_ident()}.wav'
        subprocess.run(['say', '-v', 'Meijia', '-o', tmp, '--file-format=WAVE', '--data-format=LEI16@16000', '-f', '-'], input=text.encode(), check=True)
        os.replace(tmp, path)
    with wave.open(path) as w: data = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(float)
    loud = np.flatnonzero(np.abs(data) > 200)
    return data[loud[0]:loud[-1] + 1] if len(loud) else data

def warm(texts):
    todo = list(dict.fromkeys(texts))
    with cf.ThreadPoolExecutor(6) as pool: list(pool.map(wav, todo))

def same(a, b):
    a, b = wav(a), wav(b)
    if not (a @ a) * (b @ b): return 0.0      # 太冷門的字語音唸不出來，是一片安靜
    size = 1 << int(np.ceil(np.log2(len(a) + len(b))))
    x = np.fft.irfft(np.fft.rfft(a, size) * np.conj(np.fft.rfft(b, size)), size)
    return float(round(x.max() / ((a @ a) * (b @ b)) ** .5, 3))

RATE, HOP, WIN, FFT = 16000, 160, 400, 512
def _mel(n=32):
    to = lambda f: 2595 * np.log10(1 + f / 700); back = lambda x: 700 * (10 ** (x / 2595) - 1)
    bins = np.floor((FFT + 1) * back(np.linspace(to(80), to(7600), n + 2)) / RATE).astype(int)
    bank = np.zeros((n, FFT // 2 + 1))
    for i in range(n):
        a, b, c = bins[i:i + 3]
        bank[i, a:b] = np.linspace(0, 1, max(b - a, 1), False)[:b - a]
        bank[i, b:c] = np.linspace(1, 0, max(c - b, 1), False)[:c - b]
    return bank
BANK, _seen = _mel(), {}
def feature(text):
    if text not in _seen:
        d = np.pad(wav(text), (0, WIN)); n = (len(d) - WIN) // HOP + 1
        frames = np.stack([d[i * HOP:i * HOP + WIN] for i in range(n)]) * np.hanning(WIN)
        mel = np.log((np.abs(np.fft.rfft(frames, FFT)) ** 2) @ BANK.T + 1e3); mel = (mel - mel.mean(0)) / 3
        ac = np.fft.irfft(np.abs(np.fft.rfft(frames, 1024)) ** 2, 1024)[:, :400]
        lo, hi = RATE // 420, RATE // 110; k = ac[:, lo:hi].argmax(1) + lo
        voiced = ac[np.arange(n), k] / (ac[:, 0] + 1e-6) > .45
        pitch = np.where(voiced, np.log2(RATE / k), 0); mid = pitch[voiced].mean() if voiced.any() else 0
        _seen[text] = np.hstack([mel, np.where(voiced, (pitch - mid) * 9, 0)[:, None], voiced[:, None] * 1.0])
    return _seen[text]

def distance(a, b):
    a, b = feature(a), feature(b); n, m = len(a), len(b)
    cost = np.stack([np.sqrt(((row - b) ** 2).sum(1)) for row in a])
    band = max(abs(n - m) + 15, int(.12 * max(n, m))); best = np.full((n + 1, m + 1), np.inf); best[0, 0] = 0
    for i in range(1, n + 1):
        mid = int(i * m / n)
        for j in range(max(1, mid - band), min(m, mid + band) + 1):
            best[i, j] = cost[i - 1, j - 1] + min(best[i - 1, j - 1], best[i - 1, j] + .3, best[i, j - 1] + .3)
    return best[n, m] / (n + m)

# ── 多音字：字 → [(出現在哪些詞裡，'.' 是其他全部；要的音；別的音…)]，前面的先比 ──
RULE = {
    '地': [('.', '弟', '的')], '得': [('[記覺跑跳笑站燒聽看走玩撞高做寫吃]得', '的', '德')], '著': [('.', 'ㄓㄜ˙', '住')], '漂': [('.', '票', '飄')],
    '覺': [('[睡午]覺', '叫', '決'), ('.', '決', '叫')], '為': [('.', '位', '圍')], '種': [('種[菜花樹]', '眾', '腫'), ('.', '腫', '眾')], '教': [('.', '叫', '交')],
    '樂': [('音樂', '月', '勒')], '長': [('[班隊]長|長[大出高]', '掌', '常'), ('.', '常', '掌')], '重': [('.', '眾', '蟲')], '中': [('.', '鐘', '眾')],
    '還': [('.', '孩', '環')], '空': [('空空|空的', '坑', '控')], '髮': [('.', 'ㄈㄚˇ', '發')], '差': [('郵差', '拆', '插')], '和': [('.', '漢', '合')],
    '倒': [('.', '島', '到')], '數': [('.', '暑', '樹')], '發': [('.', 'ㄈㄚ', '法')], '只': [('.', '紙', '知')], '假': [('.', '甲', '價')], '什': [('.', '神', '十')],
    '散': [('.', '傘', 'ㄙㄢˋ')], '會': [('.', '匯', '快')], '哪': [('.', 'ㄋㄚˇ', '那')], '那': [('.', '納', '哪')], '轉': [('.', 'ㄓㄨㄢˋ', 'ㄓㄨㄢˇ')], '乾': [('.', '甘', '前')],
}
def cases(text):
    for i, ch in enumerate(text):
        for pattern, want, *others in RULE.get(ch, []):
            if pattern == '.' or any(m.start() <= i < m.end() for m in re.finditer(pattern, text)):
                yield i, ch, want, others
                break
swap = lambda text, i, to: text[:i] + to + text[i + 1:]

def report(rows):
    """rows：（原句, 要的音那一句, [別的音那幾句]）"""
    warm(t for text, want, others in rows for t in (text, want, *others))
    good = 0
    for text, want, others in rows:
        a, b = same(text, want), max((same(text, o) for o in others), default=0)
        if a >= .9 and a >= b: good += 1
        elif b >= .9: print('✗', text, '｜要像', want, a, '｜卻像別的', b)
        else:
            near, far = distance(text, want), min((distance(text, o) for o in others), default=9)
            if near < far * .97: good += 1
            else: print('？', text, '｜要像', want, round(near, 2), '｜別的', round(far, 2))
    print(f'{len(rows)} 處，{good} 處沒問題')

# 注音 → 拼音（拆字資料 node_modules/.cache/makemeahanzi-dictionary.txt 用拼音；先跑過一次 npm run parts 才會有）
INITIAL = dict(zip('ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ', 'b p m f d t n l g k h j q x zh ch sh r z c s'.split()))
FINAL = dict(x.split('=') for x in 'ㄧㄚ=ia ㄧㄛ=io ㄧㄝ=ie ㄧㄠ=iao ㄧㄡ=iu ㄧㄢ=ian ㄧㄣ=in ㄧㄤ=iang ㄧㄥ=ing ㄨㄚ=ua ㄨㄛ=uo ㄨㄞ=uai ㄨㄟ=ui ㄨㄢ=uan ㄨㄣ=un ㄨㄤ=uang ㄨㄥ=ong ㄩㄝ=ve ㄩㄢ=van ㄩㄣ=vn ㄩㄥ=iong ㄚ=a ㄛ=o ㄜ=e ㄝ=e ㄞ=ai ㄟ=ei ㄠ=ao ㄡ=ou ㄢ=an ㄣ=en ㄤ=ang ㄥ=eng ㄦ=er ㄧ=i ㄨ=u ㄩ=v'.split())
ALONE = dict(x.split('=') for x in 'ia=ya ie=ye iao=yao iu=you ian=yan in=yin iang=yang ing=ying ua=wa uo=wo uai=wai ui=wei uan=wan un=wen uang=wang ong=weng ve=yue van=yuan vn=yun iong=yong i=yi u=wu v=yu'.split())
def pinyin(z):
    tone = next((n for m, n in (('ˊ', 2), ('ˇ', 3), ('ˋ', 4), ('˙', 5)) if m in z), 1)
    z = re.sub('[ˊˇˋ˙]', '', z); head = z[0] if z[0] in INITIAL else ''; tail = FINAL[z[1:]] if z[len(head):] and head else FINAL.get(z, 'i')
    if head: return INITIAL[head] + (tail if len(z) > 1 else 'i').replace(*('v', 'u') if INITIAL[head] in 'jqx' else ('', '')), tone
    return ALONE.get(tail, tail), tone
def twins_of():
    marks = {ch: (base, k + 1) for base, row in {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'v': 'ǖǘǚǜ'}.items() for k, ch in enumerate(row)}
    out = collections.defaultdict(list)
    for line in open(os.path.join(ROOT, 'node_modules/.cache/makemeahanzi-dictionary.txt'), encoding='utf8'):
        entry = json.loads(line) if line.strip() else {}
        if len(entry.get('pinyin', [])) != 1: continue
        tone, plain = 5, ''
        for ch in entry['pinyin'][0]:
            if ch in marks: base, tone = marks[ch]; plain += base
            else: plain += 'v' if ch == 'ü' else ch
        out[plain, tone].append(entry['character'])
    return out

def chars(only):
    cards = node("const {readFileSync}=await import('node:fs');console.log(JSON.stringify(JSON.parse(readFileSync('data/characters.json','utf8')).characters.map(c=>[c.char,c.zhuyin.split(/[／/]/)[0].trim()])))")
    spoken = node("const {READINGS}=await import('./shared/voice-lines.mjs');console.log(JSON.stringify(READINGS))")
    twins, todo = collections.defaultdict(list), [(c, z) for c, z in cards if not only or c in only]
    for ch, z in cards: twins[z].append(ch)
    say = lambda c: spoken.get(c, c)
    def left(rows, forms):
        warm(t for c, z in rows for t in (say(c), *forms(c, z)))
        return [(c, z) for c, z in rows if max((same(say(c), f) for f in forms(c, z)), default=0) < .95]
    mark = lambda z: z.replace('˙', '') + '˙' if '˙' in z else z      # 輕聲的點，語音要放在後面才看得懂
    odd = left(todo, lambda c, z: [mark(z), *[t for t in twins[z] if t != c and t not in spoken][:3]])
    if odd:
        others = twins_of()
        odd = left(odd, lambda c, z: [t for t in others[pinyin(z)] if t != c][:12])
    print(f'{len(todo)} 個字，{len(todo) - len(odd)} 個跟注音對得上')
    for c, z in odd: print('？', c, z, f'自己聽一次：say -v Meijia {say(c)}')

if __name__ == '__main__':
    mode, *rest = sys.argv[1:] or ['help']
    part = [int(x) for x in rest[-2:]] if len(rest) >= 2 and all(x.isdigit() for x in rest[-2:]) else [0, 1]
    word = rest[0] if rest and not rest[0].isdigit() else ''
    if mode == 'chars': chars(word)
    elif mode == 'lines':
        texts = [t for t in node("const {allVoiceTexts}=await import('./server/voice.mjs');console.log(JSON.stringify(allVoiceTexts()))") if word in t]
        done = {t for t, _ in node("const v=await import('./server/voice.mjs');const {readFileSync}=await import('node:fs');console.log(JSON.stringify([...v.spokenTexts(JSON.parse(readFileSync('data/characters.json','utf8')))]))")}
        rows = [(t, swap(t, i, want), [swap(t, i, o) for o in others]) for t in texts if t not in done for i, _, want, others in cases(t)]
        report(rows[part[0]::part[1]])
    elif mode == 'spoken':
        rows = node("const v=await import('./server/voice.mjs');const {readFileSync}=await import('node:fs');console.log(JSON.stringify([...v.spokenTexts(JSON.parse(readFileSync('data/characters.json','utf8')))]))")
        for text, spoken in rows: print(text, '→', spoken)
    else: print(__doc__)
