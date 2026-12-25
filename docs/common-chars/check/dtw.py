# 波形分不出來的，用「頻譜＋音高」對齊後的距離比：距離小的那個音才是它唸的音
import sys; sys.path.insert(0,'/Users/ericmlyang/Coding/character-play-studio/docs/common-chars/check')
from poly import *
SR=16000; HOP=160; WIN=400; N=512
def mel(n=32):
    m=lambda f:2595*np.log10(1+f/700); im=lambda x:700*(10**(x/2595)-1)
    pts=im(np.linspace(m(80),m(7600),n+2)); bins=np.floor((N+1)*pts/SR).astype(int); fb=np.zeros((n,N//2+1))
    for i in range(n):
        a,b,c=bins[i],bins[i+1],bins[i+2]; fb[i,a:b]=np.linspace(0,1,max(b-a,1),False)[:b-a]; fb[i,b:c]=np.linspace(1,0,max(c-b,1),False)[:c-b]
    return fb
FB=mel(); H=np.hanning(WIN); CACHE={}
def feat(t):
    if t in CACHE: return CACHE[t]
    d=syn(t); d=np.pad(d,(0,WIN)); n=(len(d)-WIN)//HOP+1; fr=np.stack([d[i*HOP:i*HOP+WIN] for i in range(n)])*H
    sp=np.abs(np.fft.rfft(fr,N))**2; lm=np.log(sp@FB.T+1e3); lm=(lm-lm.mean(0))/3
    ac=np.fft.irfft(np.abs(np.fft.rfft(fr,1024))**2,1024)[:,:400]; lo,hi=SR//420,SR//110; k=ac[:,lo:hi].argmax(1)+lo; v=ac[np.arange(n),k]/(ac[:,0]+1e-6)>.45
    f0=np.where(v,np.log2(SR/k),0); mu=f0[v].mean() if v.any() else 0; f0=np.where(v,(f0-mu)*6,0)
    CACHE[t]=np.hstack([lm,f0[:,None]*1.5,(v*1.0)[:,None]]); return CACHE[t]
def dtw(a,b):
    A,B=feat(a),feat(b); n,m=len(A),len(B); C=np.sqrt(((A[:,None]-B[None])**2).sum(2)) if n*m<4e5 else np.stack([np.sqrt(((A[i]-B)**2).sum(1)) for i in range(n)])
    band=max(abs(n-m)+15,int(.12*max(n,m))); D=np.full((n+1,m+1),np.inf); D[0,0]=0
    for i in range(1,n+1):
        c=int(i*m/n); lo,hi=max(1,c-band),min(m,c+band)
        for j in range(lo,hi+1): D[i,j]=C[i-1,j-1]+min(D[i-1,j-1],D[i-1,j]+.3,D[i,j-1]+.3)
    return D[n,m]/(n+m)
if __name__=='__main__':
    rows=[l.split('|') for l in open('cards.txt',encoding='utf8').read().strip().split('\n')]
    words=[re.match(r'[\u4e00-\u9fff]+',w).group() for r in rows for w in r[4].split()]; hooks=[r[6] for r in rows]
    part,of=int(sys.argv[2]),int(sys.argv[3]); good,bad,un=run(list(dict.fromkeys(words if sys.argv[1]=='words' else hooks))[part::of],False)
    for t,ch,i,w,s,o in un:
        alts=[a for x in cases(t) if x[1]==i for a in x[4]]; d=dtw(t,sub(t,i,w)); e=min([(dtw(t,sub(t,i,a)),a) for a in alts],default=(9,''))
        print('✓' if d<e[0]*.97 else '✗✗' if e[0]<d*.97 else '？',t,ch,f'{w} {d:.2f}',f'{e[1]} {e[0]:.2f}')
