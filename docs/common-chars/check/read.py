# 每個字單獨唸：系統語音唸的跟注音一不一樣。拿「只有一個讀音」的同音字來比波形。
import json,threading,sys,subprocess,os,hashlib,wave,concurrent.futures as cf,collections
import numpy as np
R='/Users/ericmlyang/Coding/character-play-studio/'
MMAH=R+'node_modules/.cache/makemeahanzi-dictionary.txt'
INI=dict(zip('ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ','b p m f d t n l g k h j q x zh ch sh r z c s'.split()))
FIN={'ㄧㄚ':'ia','ㄧㄛ':'io','ㄧㄝ':'ie','ㄧㄠ':'iao','ㄧㄡ':'iu','ㄧㄢ':'ian','ㄧㄣ':'in','ㄧㄤ':'iang','ㄧㄥ':'ing','ㄨㄚ':'ua','ㄨㄛ':'uo','ㄨㄞ':'uai','ㄨㄟ':'ui','ㄨㄢ':'uan','ㄨㄣ':'un','ㄨㄤ':'uang','ㄨㄥ':'ong','ㄩㄝ':'ve','ㄩㄢ':'van','ㄩㄣ':'vn','ㄩㄥ':'iong','ㄚ':'a','ㄛ':'o','ㄜ':'e','ㄝ':'e','ㄞ':'ai','ㄟ':'ei','ㄠ':'ao','ㄡ':'ou','ㄢ':'an','ㄣ':'en','ㄤ':'ang','ㄥ':'eng','ㄦ':'er','ㄧ':'i','ㄨ':'u','ㄩ':'v','':'i'}
ZERO={'ia':'ya','ie':'ye','iao':'yao','iu':'you','ian':'yan','in':'yin','iang':'yang','ing':'ying','ua':'wa','uo':'wo','uai':'wai','ui':'wei','uan':'wan','un':'wen','uang':'wang','ong':'weng','ve':'yue','van':'yuan','vn':'yun','iong':'yong','i':'yi','u':'wu','v':'yu'}
def py(z):
    z=z.split('／')[0].split('/')[0].strip(); t=1
    for m,n in(('ˊ',2),('ˇ',3),('ˋ',4),('˙',5)):
        if m in z: t=n; z=z.replace(m,'')
    i=z[0] if z and z[0] in INI else ''; f=FIN[z[len(i):]]
    if i:
        s=INI[i]+f
        if INI[i] in 'jqx': s=s.replace('v','u')
    else: s=ZERO.get(f,f)
    return s,t
MARK={}
for base,row in {'a':'āáǎà','e':'ēéěè','i':'īíǐì','o':'ōóǒò','u':'ūúǔù','v':'ǖǘǚǜ'}.items():
    for k,ch in enumerate(row): MARK[ch]=(base,k+1)
def norm(p):
    t=5; s=''
    for ch in p:
        if ch in MARK: b,t=MARK[ch]; s+=b
        else: s+='v' if ch=='ü' else ch
    return s,t
D={}
for l in open(MMAH,encoding='utf8'):
    if l.strip(): e=json.loads(l); D[e['character']]=[norm(p) for p in e.get('pinyin',[])]
freq=[r[1] for r in json.load(open('freq.json'))]
HOMO=collections.defaultdict(list)
for c in freq:
    if len(D.get(c,[]))==1: HOMO[D[c][0]].append(c)
OUT='tts/'
def syn(t):
    p=OUT+hashlib.sha1(t.encode()).hexdigest()[:12]+'.wav'
    if not os.path.exists(p):
        q=f'{p[:-4]}.{os.getpid()}.{threading.get_ident()}.wav'
        subprocess.run(['say','-v','Meijia','-o',q,'--file-format=WAVE','--data-format=LEI16@16000','-f','-'],input=t.encode(),check=True); os.replace(q,p)
    w=wave.open(p); d=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float); w.close()
    k=np.flatnonzero(np.abs(d)>200); return d[k[0]:k[-1]+1] if len(k) else d
def same(a,b):
    n,m=len(a),len(b)
    if not n or not m: return 0
    L=1<<int(np.ceil(np.log2(n+m))); x=np.fft.irfft(np.fft.rfft(a,L)*np.conj(np.fft.rfft(b,L)),L)
    return float(round(x.max()/((a@a)*(b@b))**.5,3))

def synth_all(texts,n=6):
    todo=[t for t in dict.fromkeys(texts) if not os.path.exists(OUT+hashlib.sha1(t.encode()).hexdigest()[:12]+'.wav')]
    with cf.ThreadPoolExecutor(n) as ex: list(ex.map(syn,todo))
    return len(todo)
