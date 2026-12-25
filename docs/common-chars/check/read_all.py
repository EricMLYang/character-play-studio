import sys; sys.path.insert(0,'/Users/ericmlyang/Coding/character-play-studio/docs/common-chars/check')
from read import *
import time
items=json.load(open(sys.argv[1])); t=time.time()
H={c:[h for h in HOMO.get(py(z),[]) if h!=c][:3] for c,z in items}
print('新合成',synth_all([x for c,z in items for x in (c,*H[c])]),round(time.time()-t),'秒')
res=[]
for c,z in items:
    s=[(h,same(syn(c),syn(h))) for h in H[c]]; best=max(s,key=lambda x:x[1],default=('無',0)); res.append((c,z,best[0],best[1],''.join(H[c])))
json.dump(res,open(sys.argv[2],'w'),ensure_ascii=False)
bad=[x for x in res if x[3]<0.95]
print(len(res),'個字：唸的跟注音一樣',len(res)-len(bad),'；對不上',len(bad))
for x in bad: print(*x,'（沒有單音同音字）' if not x[4] else '')
