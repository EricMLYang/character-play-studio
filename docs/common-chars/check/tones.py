import sys,time; sys.path.insert(0,'/Users/ericmlyang/Coding/character-play-studio/docs/common-chars/check')
from read import *
t0=time.time(); bad=[]
for f in sys.argv[1:]: bad+=[x for x in json.load(open(f)) if x[3]<0.95]
M={1:'',2:'ˊ',3:'ˇ',4:'ˋ'}
def form(z,k):
    b=z.strip('˙ˊˇˋ').replace('ˊ','').replace('ˇ','').replace('ˋ',''); return '˙'+b if k==5 else b+M[k]
want={x[0]:form(x[1],py(x[1])[1]) for x in bad}
print('第一輪合成',synth_all([*want,*want.values()]),round(time.time()-t0),'秒')
ok=[c for c in want if same(syn(c),syn(want[c]))>=0.95]; left=[x for x in bad if x[0] not in ok]
print('注音直接合成來比，通過',len(ok),''.join(ok)); print('還要細查',len(left),''.join(x[0] for x in left)); sys.stdout.flush()
opts={}
for c,z,*_ in left:
    s,_t=py(z); d={form(z,k):form(z,k) for k in(1,2,3,4,5)}
    for k in(1,2,3,4):
        for h in [h for h in HOMO.get((s,k),[]) if h!=c][:1]: d[h]=form(z,k)
    opts[c]=d
print('第二輪合成',synth_all([v for d in opts.values() for v in d]),round(time.time()-t0),'秒')
for c,z,*_ in left:
    sc=sorted(((same(syn(c),syn(v)),v,r) for v,r in opts[c].items()),reverse=True)[:3]
    print(c,'要教',z,'｜最像',' '.join(f'{v}（{r}）{a}' for a,v,r in sc),'｜長',round(len(syn(c))/16000,2))
