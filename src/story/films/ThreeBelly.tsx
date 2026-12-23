import {useId,type ReactNode} from 'react'
import {At,Pop,timing,ink,sin,cos,abs,PI,sides,seq,type Shot,type Reel} from './ReelKit'
import {dots,smooth as line,taper} from '../../anim/shape'
import {toot} from '../../lib/sfx'

// 《三個頭，一個肚子》整本用程式畫的關節動畫。
// 三頭犬（主角館 hero:cerberus）：紫藍色毛球身體、四條短短胖胖的腿、往上翹的蓬尾巴、寬寬的金項圈掛圓牌；肩上三條脖子各頂一顆大頭，
//   左＝愛睡（兩隻長耳垂下來、眼皮重重的）、中＝愛叫／老大（兩隻尖耳豎起來、粗眉、小虎牙）、右＝愛吃（一耳豎一耳折、大圓眼、吐舌頭）。
//   三條脖子各自伸長、彎、轉；吞下去的東西畫成脖子裡鼓起的一團，順著脖子滑進肚子，再從另一條脖子滑上去、撐開另一張嘴跑出來。
//   肚子會變大（餅、河水）；喝了整條河以後肚子上開一扇看得到裡面的窗：水和泡脹的餅。
// 老鼠：送吃的那一位，頭上從 bonk 起一直頂著那顆包子（自己不知道），到 found 才拿下來。
// 鏡頭不動：肚子變大就是真的變大，旁邊的樹和老鼠一直是同樣大小，看得出來有多大。
// 動作寫成「關鍵格」，中間用不會衝過頭的平滑曲線補（跟《山羊什麼都吃》《太陽不想睡》同一套）。

// ── 關鍵格 ──────────────────────────────────────────
export type Keys<T>=[number,Partial<T>][]
function curve(t:number,ts:number[],vs:number[]){
  const n=ts.length
  if(t<=ts[0])return vs[0]
  if(t>=ts[n-1])return vs[n-1]
  let i=0
  while(t>ts[i+1])i++
  const h=ts[i+1]-ts[i], u=(t-ts[i])/h
  const d=(j:number)=>(vs[j+1]-vs[j])/(ts[j+1]-ts[j])
  // 兩邊同方向才給速度，反方向就停在那一格（落地、轉身不會衝過頭）
  const m=(j:number)=>{if(j<=0||j>=n-1)return 0;const a=d(j-1),b=d(j);return a*b>0?2*a*b/(a+b):0}
  const m0=m(i)*h, m1=m(i+1)*h, u2=u*u, u3=u2*u
  return (2*u3-3*u2+1)*vs[i]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*vs[i+1]+(u3-u2)*m1
}
export function track<T extends Record<string,number>>(t:number,base:T,raw:Keys<T>):T{
  const keys=[...raw].sort((a,b)=>a[0]-b[0])
  const ts=keys.map(k=>k[0]), states:T[]=[]
  let cur={...base}
  for(const [,k] of keys){cur={...cur,...k} as T;states.push(cur)}
  const out={...base}
  for(const f in base)(out as Record<string,number>)[f]=curve(t,ts,states.map(s=>s[f]))
  return out
}
export function mix(a:string,b:string,k:number){
  const p=(c:string,i:number)=>parseInt(c.slice(1+2*i,3+2*i),16)
  return '#'+[0,1,2].map(i=>Math.round(p(a,i)+(p(b,i)-p(a,i))*Math.max(0,Math.min(1,k))).toString(16).padStart(2,'0')).join('')
}
export const clamp=(v:number)=>Math.max(0,Math.min(1,v))
export const R=PI/180
export const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
export type P=readonly [number,number]
// 拋物線：from → to，高 h
export const toss=(k:number,from:P,to:P,h:number)=>[lerp(from[0],to[0],k),lerp(from[1],to[1],k)-h*sin(PI*k)] as const
export const rot=(x:number,y:number,a:number)=>[x*cos(a*R)-y*sin(a*R),x*sin(a*R)+y*cos(a*R)] as const
export const smooth=(v:number)=>{const u=clamp(v);return u*u*(3-2*u)}

// ── 共用小零件 ──────────────────────────────────────
export function limbEnd(x:number,y:number,a:number,e:number,l1:number,l2:number,s:number){
  const ex=x+s*l1*sin(a*R), ey=y+l1*cos(a*R)
  return {ex,ey,px:ex+s*l2*sin((a+e)*R),py:ey+l2*cos((a+e)*R)}
}
export function Limb({x,y,a,e,l1,l2,s,w,color,children}:{x:number;y:number;a:number;e:number;l1:number;l2:number;s:number;w:number;color:string;children?:ReactNode}){
  const {ex,ey,px,py}=limbEnd(x,y,a,e,l1,l2,s)
  const d=`M${x} ${y}L${ex} ${ey}L${px} ${py}`
  return <g>
    <path d={d} stroke={ink} strokeWidth={w+10} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <At x={px} y={py} r={-s*(a+e)}>{children}</At>
  </g>
}
export function Puff({x,y,k,s=1,color='#fff',edge='#c9d3ef'}:{x:number;y:number;k:number;s?:number;color?:string;edge?:string}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} s={s*(.5+.8*k)}>{seq(7).map(i=><circle key={i} cx={55*cos(i*.9)*(.6+k)} cy={40*sin(i*.9)*(.6+k)} r={30*(1-k*.6)}
    fill={color} stroke={edge} strokeWidth="4" opacity={1-k*.6}/>)}</At>
}
export function Spark({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}><path d="M0 -22L6 -6L22 0L6 6L0 22L-6 6L-22 0L-6 -6Z" fill="#fff36b" stroke="#e0a400" strokeWidth="3" strokeLinejoin="round"/></At>
}
// 頭昏的星星：繞著一點轉
export function Dizzy({x,y,t,s=1}:{x:number;y:number;t:number;s?:number}){
  return <g>{seq(3).map(i=>{const a=t*6+i*2.1;return <Spark key={i} x={x+44*s*cos(a)} y={y+12*s*sin(a)} s={.5*s} r={t*200}/>})}</g>
}
export function Drop({x,y,s=1}:{x:number;y:number;s?:number}){
  return <At x={x} y={y} s={s}><path d="M0 -12Q8 0 6 6A6 6 0 0 1 -6 6Q-8 0 0 -12Z" fill="#8fdcff" stroke="#3a9fd0" strokeWidth="2.5"/></At>
}
// 噴出去的一道水：from → to 的弧，k 是水頭走到哪、tail 是水尾
export function Jet({from,to,h,k,w=14,color='#8fdcff',edge='#2f8fd0',tail=0}:{from:P;to:P;h:number;k:number;w?:number;color?:string;edge?:string;tail?:number}){
  const a=clamp(tail), b=clamp(k)
  if(b<=a)return null
  const pts=seq(15).map(i=>{const [x,y]=toss(a+(b-a)*i/14,from,to,h);return {x,y}})
  // 出口細、越往前越寬，兩頭圓；亮紋左右錯開（排成一直線會像馬路的虛線）
  const w0=w*.7,w1=w*1.35
  const body=(rim:number)=>`${taper(pts,w0+rim,w1+rim)}${dots([{...pts[0],r:(w0+rim)/2},{...pts[14],r:(w1+rim)/2}])}`
  return <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={body(7)} fill={edge}/>
    <path d={body(0)} fill={color}/>
    {[1,5,9].map((n,i)=><path key={n} d={line(pts.slice(n,n+4).map(p=>({x:p.x,y:p.y+(i%2?.2:-.2)*w})))} stroke="#fff" strokeWidth={Math.max(2,w*.17)} opacity=".85"/>)}
  </g>
}
// 問號（「咦？」）
export function Ask({x,y,s=1}:{x:number;y:number;s?:number}){
  return <At x={x} y={y} s={s}><g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M-11 -12Q-11 -28 2 -28Q15 -28 15 -15Q15 -6 5 -2Q0 1 0 8" stroke={ink} strokeWidth="14"/>
    <path d="M-11 -12Q-11 -28 2 -28Q15 -28 15 -15Q15 -6 5 -2Q0 1 0 8" stroke="#fff" strokeWidth="6"/>
    <circle cy="22" r="6" fill="#fff" stroke={ink} strokeWidth="4"/></g></At>
}
// 叫的聲音：嘴前面三道弧
export function Bark({x,y,k,dir=-1,s=1}:{x:number;y:number;k:number;dir?:number;s?:number}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} s={s} w={dir}><g fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" opacity={1-k*.7}>
    {[-1,0,1].map(i=><path key={i} d={`M${18+26*k} ${i*16-6}l${14+10*k} ${i*12-2}`}/>)}
  </g></At>
}
// 肚子咕嚕的波浪線
export function Rumble({x,y,k,s=1}:{x:number;y:number;k:number;s?:number}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} s={s}>{sides.map(d=><g key={d} transform={`scale(${d} 1)`} fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" opacity={1-k*.6}>
    {[0,1].map(i=><path key={i} d={`M${70+i*18+16*k} ${-16+i*30}q6 -8 0 -14q-6 -8 0 -14`}/>)}
  </g>)}</At>
}
// 打瞌睡：鼻涕泡泡和 Z
export function Snore({x,y,t,s=1,big=1}:{x:number;y:number;t:number;s?:number;big?:number}){
  const b=.5+.5*sin(t*3)
  return <g>
    <At x={x} y={y} s={s}><circle cx={-6-10*b*big} cy={6} r={(5+13*b)*big} fill="#e6f6ffcc" stroke="#7fb8d8" strokeWidth="3"/><circle cx={-10-10*b*big} cy={0} r={3*big} fill="#fff"/></At>
    {seq(2).map(i=>{const g=(t*.7+i*.5)%1;return <At key={i} x={x-30-26*g} y={y-40-50*g} s={s*(.5+.6*g)}>
      <path d="M-10 -10H10L-10 10H10" fill="none" stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity={1-g}/></At>})}
  </g>
}
function Crumbs({x,y,k,s=1,n=6}:{x:number;y:number;k:number;s?:number;n?:number}){
  if(k<=0||k>=1)return null
  return <g>{seq(n).map(i=>{const a=(i/n)*PI*1.2-PI*1.1;const d=30+40*k*(1+i%3*.3);return <circle key={i}
    cx={x+d*cos(a)*s} cy={y+d*sin(a)*s+60*k*k} r={(5-i%2)*s} fill="#d9a35b" stroke={ink} strokeWidth="2.5" opacity={1-k*.5}/>})}</g>
}

// ── 三頭犬 ──────────────────────────────────────────
export const FUR='#6b63d0', FUR2='#5a51ba', LIGHT='#c4b8ff', GOLD='#ffc93c', GOLD2='#e39a12', PINK='#ff8fa8', MOUTH='#8e2646'
export type HK='L'|'M'|'R'
export const HEADS:HK[]=['L','M','R']
export const HS=1.22  // 頭比身體大（照姿勢表）
// 每顆頭的數字：x/y 偏移、r 轉、s 大小、j 嘴張多大（1 大叫、3 吞得下一隻象）、b 脖子彎、red 臉紅、puff 鼓腮、tg 舌頭多長、ear 耳朵（正的豎、負的垂）、look 眼珠左右、up 眼珠上下
const headKeys=['x','y','r','s','j','b','red','puff','tg','ear','look','up'] as const
export type HKey=typeof headKeys[number]
type HeadNum=Record<`${HK}${HKey}`,number>
const headBase=Object.fromEntries(HEADS.flatMap(h=>headKeys.map(k=>[h+k,k==='s'?1:0]))) as HeadNum
export const DOG={x:450,y:405,s:.85,sq:1,r:0,rock:0,hop:0,belly:1,water:0,cookie:0,slosh:0,hot:0,
  fl:0,fr:0,bl:0,br:0,run:0,tail:0,wag:1,brow:.6,fishIn:0,fx:0,fy:0,fw:1,strain:0,...headBase}
export type DP=typeof DOG
export type Eye='open'|'half'|'shut'|'wide'|'happy'|'dizzy'|'cross'|'squeeze'|'mad'
export type Mouth='smile'|'flat'|'frown'|'open'|'o'|'grin'|'tongue'|'chew'|'whistle'|'wavy'
export type HF={e:Eye;m:Mouth}
export type Faces=Record<HK,HF>
export const hf=(e:Eye,m:Mouth):HF=>({e,m})
const FACE0:Faces={L:hf('half','smile'),M:hf('open','flat'),R:hf('open','tongue')}
export const faces=(o:Partial<Faces>={}):Faces=>({...FACE0,...o})
// 吞下去的一團：k 是哪條脖子（B 是肚子），u 沿著脖子（0 肩膀、1 頭）；肚子裡的用 bx/by（以肚子半徑為單位）
type Kind='round'|'frog'|'egg'|'ele'|'cookie'|'water'|'tea'|'fish'
export type Lump={k:HK|'B';u?:number;bx?:number;by?:number;r:number;kind?:Kind;crack?:number}
export const hk=(h:HK,k:HKey)=>`${h}${k}` as const

export function dogGeo(D:DP){
  const g=Math.max(0,D.belly-1)
  const rx=80+92*g, ry=62+72*g
  const big=Math.pow(clamp(g/1.1),1.5)
  const hip=-74
  const cy=lerp(hip-ry*.4,-ry-2,big)
  const shrink=1-.35*clamp(g/1.1)
  const base:Record<HK,P>={L:[-rx*.4,cy-ry*.76],M:[0,cy-ry*.92],R:[rx*.4,cy-ry*.76]}
  const off:Record<HK,P>={L:[-82*shrink,-50*shrink],M:[0,-86*shrink],R:[82*shrink,-50*shrink]}
  const head=Object.fromEntries(HEADS.map(h=>[h,[base[h][0]+off[h][0]+D[hk(h,'x')],base[h][1]+off[h][1]+D[hk(h,'y')]] as const])) as Record<HK,P>
  return {rx,ry,cy,base,head,hip,big}
}
function dogXf(D:DP){
  const {cy}=dogGeo(D)
  const sx=D.s*(1+(1-D.sq)*.9), sy=D.s*D.sq
  return {sx,sy,pv:cy*sy}
}
// 狗身上的一點（狗自己的座標 → 舞台座標）
export function wpt(D:DP,lx:number,ly:number){
  const {sx,sy,pv}=dogXf(D)
  let px=lx*sx, py=ly*sy
  ;[px,py]=rot(px,py-pv,D.r);py+=pv
  ;[px,py]=rot(px,py,D.rock)
  return [D.x+px,D.y-D.hop+py] as const
}
// 舞台座標 → 狗自己的座標
export function unw(D:DP,X:number,Y:number){
  const {sx,sy,pv}=dogXf(D)
  let px=X-D.x, py=Y-(D.y-D.hop)
  ;[px,py]=rot(px,py,-D.rock)
  py-=pv;[px,py]=rot(px,py,-D.r);py+=pv
  return [px/sx,py/sy] as const
}
// 頭上的一點（頭自己的座標，臉的半徑約 52）
export function hpt(D:DP,h:HK,lx:number,ly:number){
  const {head}=dogGeo(D)
  const s=D[hk(h,'s')]*HS
  const [x,y]=rot(lx*s,ly*s,D[hk(h,'r')])
  return wpt(D,head[h][0]+x,head[h][1]+y)
}
export const mouthY=(j:number)=>26+12*Math.min(j,3)
export const mouthOf=(D:DP,h:HK)=>hpt(D,h,0,mouthY(D[hk(h,'j')]))
export const headOf=(D:DP,h:HK)=>hpt(D,h,0,0)
export const noseOf=(D:DP,h:HK)=>hpt(D,h,0,4)
export const buttOf=(D:DP)=>{const {cy,rx,ry}=dogGeo(D);return wpt(D,rx*.85,cy+ry*.3)}
// 把一顆頭的嘴（mouth）或頭的中心（head）移到舞台上的某一點，k 是移過去多少
export function aim(D:DP,h:HK,[X,Y]:P,k=1,at:'mouth'|'head'='mouth'){
  if(k<=0)return
  const rest=dogGeo({...D,[hk(h,'x')]:0,[hk(h,'y')]:0})
  const [lx,ly]=unw(D,X,Y)
  const s=D[hk(h,'s')]*HS
  const [mx,my]=at==='mouth'?rot(0,mouthY(D[hk(h,'j')])*s,D[hk(h,'r')]):[0,0]
  D[hk(h,'x')]=lerp(D[hk(h,'x')],lx-mx-rest.head[h][0],k)
  D[hk(h,'y')]=lerp(D[hk(h,'y')],ly-my-rest.head[h][1],k)
}
// 脖子：肩膀 → 頭，二次曲線；b 讓它彎
export function neckCurve(D:DP,h:HK){
  const {base,head}=dogGeo(D)
  const [bx,by]=base[h], [hx,hy]=head[h]
  const dx=hx-bx, dy=hy-by, len=Math.hypot(dx,dy)||1
  const bend=(h==='L'?12:h==='R'?-12:0)+D[hk(h,'b')]
  return {bx,by,cx:(bx+hx)/2-dy/len*bend,cy:(by+hy)/2+dx/len*bend,hx,hy}
}
export function neckAt(D:DP,h:HK,u:number){
  const {bx,by,cx,cy,hx,hy}=neckCurve(D,h)
  const v=1-u
  return [v*v*bx+2*v*u*cx+u*u*hx,v*v*by+2*v*u*cy+u*u*hy] as const
}

function Ear({h,s,ear,t}:{h:HK;s:number;ear:number;t:number}){
  const sw=5*sin(t*3+s+(h==='R'?2:0))
  const up=Math.max(0,ear), down=Math.max(0,-ear)
  if(h==='M'){
    // 老大：尖尖豎起來的三角耳
    return <At x={s*28} y={-34} r={s*(10+50*down-6*up)+sw*.5}>
      <path d={`M${-s*18} 6Q${s*2} ${-88-20*up} ${s*14} -35L${s*20} 4Z`} fill={FUR} stroke={ink} strokeWidth="6" strokeLinejoin="round"/>
      <path d={`M${-s*9} 2L${s*2} ${-34-10*up}L${s*11} 2Z`} fill={LIGHT} stroke="none"/>
    </At>
  }
  if(h==='L'){
    // 愛睡：軟軟長長垂下來的耳朵（ear 正的時候會飛起來）
    return <At x={s*40} y={-26} r={s*(-6-130*up)+sw}>
      <path d={`M${-s*4} -8C${s*26} -12 ${s*36} 18 ${s*32} 56C${s*30} 76 ${s*8} 78 ${s*2} 58C${-s*4} 36 ${-s*8} 10 ${-s*4} -8Z`} fill={FUR2} stroke={ink} strokeWidth="6" strokeLinejoin="round"/>
    </At>
  }
  // 愛吃：靠中間那隻豎起來、外面那隻折下來
  if(s<0)return <At x={-30} y={-34} r={-10+sw*.5+30*down}>
    <path d="M-17 6Q-9 -70 5 -35L18 2Z" fill={FUR} stroke={ink} strokeWidth="6" strokeLinejoin="round"/>
    <path d="M-9 2L-4 -31L10 0Z" fill={LIGHT} stroke="none"/>
  </At>
  return <At x={34} y={-34} r={8+sw*.6-50*up+20*down}>
    <path d="M-17 6Q-4 -44 20 -17L23 8Z" fill={FUR} stroke={ink} strokeWidth="6" strokeLinejoin="round"/>
    <path d="M-3 -19C13 -35 44 -13 40 13C37 36 13 34 12 11Q11 -5 -3 -19Z" fill={FUR2} stroke={ink} strokeWidth="6" strokeLinejoin="round"/>
  </At>
}
function DogEye({k,look,up,t,h,lid}:{k:Eye;look:number;up:number;t:number;h:HK;lid:string}){
  if(k==='shut')return <path d="M-11 0Q0 9 11 0" fill="none" strokeWidth="5.5"/>
  if(k==='happy')return <path d="M-11 4Q0 -10 11 4" fill="none" strokeWidth="5.5"/>
  if(k==='squeeze')return <path d="M-11 -8L7 0L-11 8" fill="none" strokeWidth="5.5"/>
  if(k==='dizzy')return <g transform={`rotate(${t*520})`}><path d="M0 0m-10 0a10 10 0 1 0 10 -10a6 6 0 1 0 -4 8" fill="none" strokeWidth="3.5"/></g>
  if(k==='cross')return <g><circle r="13" fill="#fff" strokeWidth="4.5"/><circle cx={-6} cy={2} r="6.5" fill={ink} stroke="none"/></g>
  if(k==='mad')return <g><circle r="11" fill="#fff" strokeWidth="4.5"/><circle cx={look*.5} cy={2-up*.4} r="6" fill={ink} stroke="none"/>
    <path d="M-15 -12L14 -2Q14 -17 0 -17Q-9 -17 -15 -12Z" fill={lid} stroke="none"/><path d="M-14 -12L13 -2" strokeWidth="5"/></g>
  if(k==='open'){
    const blink=Math.max(0,1-abs(((t+{L:0,M:.85,R:1.6}[h])%3.7)-2.1)*13)
    return <g transform={`scale(${h==='R'?1.09:1} ${1-.94*blink})`}>
      <ellipse rx="13" ry="15" fill="white" strokeWidth="3.5"/>
      <g transform={`translate(${look*.48-1} ${1-up*.48})`} stroke="none">
        <ellipse rx="9.6" ry="11.6" fill="#231437"/>
        <path d="M-7 5Q0 10 7 5Q0 15 -7 5" fill="#9466bc"/>
        <circle cx="-3" cy="-5" r="4" fill="white"/><circle cx="4" cy="3" r="1.8" fill="white"/>
      </g>
    </g>
  }
  if(k==='wide')return <g><circle r="15" fill="#fff" strokeWidth="4.5"/>
    <circle cx={look*.55} cy={-up*.55} r="7.5" fill={ink} stroke="none"/><circle cx={look*.55-2.5} cy={-up*.55-3} r="2.4" fill="#fff" stroke="none"/></g>
  if(k==='half')return <g transform={`translate(${look*.4} 0)`}>
    <circle r="12" cy="1" fill="#fff" strokeWidth="4.5"/><circle cy="4" r="6.5" fill={ink} stroke="none"/>
    <path d="M-15 1A15 16 0 0 1 15 1Z" fill={lid} stroke="none"/><path d="M-13 1Q0 -4 13 1" strokeWidth="5" fill="none"/>
  </g>
  return null
}
function DogMouth({m,j,tg,h,t}:{m:Mouth;j:number;tg:number;h:HK;t:number}){
  const fang=h==='M'
  // 舌頭：從下嘴唇垂下來，tg 越大越長（有上限，不要蓋到別的地方）
  const tongue=(x:number,y:number,raw:number,rr=0)=>{const len=Math.min(1.15,.2+raw*.45);return <g transform={`translate(${x} ${y}) rotate(${rr+8*sin(t*9)})`}>
    <path d={`M-9 0Q-11 ${10+16*len} 0 ${13+18*len}Q11 ${10+16*len} 9 0Z`} fill={PINK} strokeWidth="4"/>
    <path d={`M0 3V${8+14*len}`} stroke="#d85c7a" strokeWidth="2.5"/></g>}
  if(m==='open'||m==='grin'||j>.12){
    const jj=Math.max(j,m==='grin'?.45:m==='open'?.35:j)
    const rx=11+19*Math.min(jj,2.2), ry=5+19*jj, cy=mouthY(jj)-4
    return <g>
      <ellipse cy={cy} rx={rx} ry={ry} fill={MOUTH} strokeWidth="5"/>
      <ellipse cy={cy+ry*.5} rx={rx*.6} ry={ry*.36} fill="#ff7b95" stroke="none"/>
      {fang&&jj<1.6&&<path d={`M${rx*.5} ${cy-ry*.8}l4 11l4 -11Z`} fill="#fff" strokeWidth="2.5"/>}
      {(h==='R'||tg>0)&&jj<1.8&&tongue(rx*.35,cy+ry*.5,.5+tg,-10)}
    </g>
  }
  const stem=<path d="M0 12V16" strokeWidth="4"/>
  if(m==='o')return <g>{stem}<ellipse cy="24" rx="7" ry="8" fill={MOUTH} strokeWidth="4.5"/></g>
  if(m==='whistle')return <g>{stem}<circle cx="4" cy="22" r="5" fill={MOUTH} strokeWidth="4"/></g>
  if(m==='frown')return <g>{stem}<path d="M-13 27Q0 16 13 27" fill="none" strokeWidth="4.5"/>{fang&&<path d="M6 21l3 9l4 -9Z" fill="#fff" strokeWidth="2.5"/>}</g>
  if(m==='wavy')return <g>{stem}<path d={`M-14 21Q-9 ${17+3*sin(t*30)} -4 21T6 21T16 21`} fill="none" strokeWidth="4"/></g>
  if(m==='chew'){const c=abs(sin(t*13));return <g><path d={`M-11 ${19+3*c}Q0 ${24-4*c} 11 ${19+3*c}`} fill="none" strokeWidth="4.5"/></g>}
  if(m==='flat')return <g>{stem}<path d="M-12 19Q0 23 12 19" fill="none" strokeWidth="4.5"/>{fang&&<path d="M5 20l3 9l4 -9Z" fill="#fff" strokeWidth="2.5"/>}</g>
  return <g>
    {(m==='tongue'||tg>0)&&tongue(7,21,.4+tg,-14)}
    <path d="M-14 17Q-7 26 0 18Q7 26 14 17" fill="none" strokeWidth="4.5"/>
    {fang&&<path d="M6 21l3 9l4 -9Z" fill="#fff" strokeWidth="2.5"/>}
  </g>
}
function DogHead({D,h,f,t}:{D:DP;h:HK;f:HF;t:number}){
  const j=D[hk(h,'j')], big=Math.max(0,Math.min(j,3)-1)
  const red=Math.max(D[hk(h,'red')],D.hot*.9), puff=D[hk(h,'puff')], ear=D[hk(h,'ear')]
  const face=mix(FUR,'#ef4a6a',red*.75)
  // 頭：毛茸茸的圓臉；嘴張很大的時候下巴往下撐
  const shade=useId()
  const tuft=h==='L'?'Q-32 -55 -14 -50Q-18 -57 -25 -59Q-8 -63 6 -51Q30 -53 42 -29'
    :h==='R'?'Q-31 -56 -12 -49Q-6 -61 10 -61L4 -54Q31 -56 42 -29'
    :'Q-28 -50 -10 -48L-17 -56Q-2 -57 9 -48L16 -55L16 -47Q32 -46 42 -29'
  const chin=48+22*big, wide=1+.12*big
  const head=`M-42 -29${tuft}Q52 -17 52 -3L57 -7L53 5L59 4Q54 ${chin} 0 ${chin}Q-54 ${chin} -59 4L-53 5L-57 -7L-52 -3Q-52 -17 -42 -29Z`
  const ears=sides.map(s=><Ear key={s} h={h} s={s} ear={ear} t={t}/>)
  return <g stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    {h!=='L'&&ears}
    {h==='L'&&<g>{ears[0]}</g>}
    <defs>
      <radialGradient id={shade} cx=".37" cy=".25" r=".78">
        <stop stopColor={mix(face,'#d9ceff',.38)}/>
        <stop offset=".6" stopColor={face}/>
        <stop offset="1" stopColor={mix(face,'#241051',.46)}/>
      </radialGradient>
    </defs>
    <path d={head} transform={`scale(${wide} 1)`} fill={`url(#${shade})`} strokeWidth="4.5"/>
    <path d="M-38 -26Q-32 -39 -18 -40M-12 -42l3 1" fill="none" stroke="#fff" opacity=".4" strokeWidth="4"/>
    {puff>0&&sides.map(s=><circle key={s} cx={s*(34+12*puff)} cy={20} r={8+18*puff} fill={face} strokeWidth="5"/>)}
    <ellipse cy={18+6*big} rx={35*wide} ry={24+8*big} fill={mix(LIGHT,'#ffb0c0',red*.6)} stroke="none"/>
    {sides.map(s=><ellipse key={s} cx={s*40} cy={12} rx="9" ry="5" fill="#ff9ab8" stroke="none" opacity={.45+.4*red}/>)}
    {sides.map(s=><g key={s} transform={`translate(${s*20} -10) scale(${s} 1)`} strokeWidth="4.5">
      <DogEye k={f.e} look={D[hk(h,'look')]*s} up={D[hk(h,'up')]} t={t} h={h} lid={face}/></g>)}
    {h==='M'&&sides.map(s=><path key={s} d={`M${s*8} ${-26+5*D.brow}L${s*32} ${-31-7*D.brow}`} strokeWidth="9"/>)}
    <ellipse cy="5" rx="12" ry="8.5" fill={ink} stroke="none"/><ellipse cx="-3.5" cy="2" rx="3.5" ry="2" fill="#fff" stroke="none"/>
    <DogMouth m={f.m} j={j} tg={D[hk(h,'tg')]} h={h} t={t}/>
    {h==='L'&&<g>{ears[1]}</g>}
  </g>
}
// 脖子裡、肚子裡鼓起來的一團
function LumpShape({l,t}:{l:Lump;t:number}){
  const r=l.r
  if(l.kind==='ele')return <g strokeWidth="6">
    <circle r={r} fill={mix(LIGHT,'#c9d0dc',.4)}/>
    {sides.map(s=><path key={s} d={`M${s*r*.55} ${-r*.75}q${s*r*.5} ${-r*.1} ${s*r*.42} ${r*.5}`} fill="none" stroke={ink} strokeWidth="4" opacity=".55"/>)}
    <path d={`M${-r*.1} ${r*.2}q${r*.25+r*.15*sin(t*8)} ${r*.5} ${r*.05} ${r*.75}`} fill="none" stroke={ink} strokeWidth="4" opacity=".55"/>
    <path d={`M${-r*.55} ${-r*.4}Q${-r*.3} ${-r*.65} 0 ${-r*.68}`} stroke="#fff" strokeWidth="5" fill="none" opacity=".6"/>
  </g>
  // 一團比脖子、肚子淺，一眼看得出鼓起來；顏色帶一點裡面那樣東西的味道
  const fill=l.kind==='egg'?'#efeaff':l.kind==='tea'?'#ff8a7a':l.kind==='water'||l.kind==='fish'?'#a8e4ff':l.kind==='cookie'?mix(LIGHT,'#e0a75a',.45):l.kind==='frog'?mix(LIGHT,'#9fe07a',.55):LIGHT
  return <g strokeWidth="6">
    {l.kind==='frog'&&sides.map(s=><circle key={s} cx={s*r*.42} cy={-r*.78} r={r*.32} fill={fill}/>)}
    <ellipse rx={l.kind==='egg'?r*.82:l.kind==='cookie'?r*1.15:r} ry={l.kind==='cookie'?r*.7:r} fill={fill}/>
    <path d={`M${-r*.55} ${-r*.35}Q${-r*.3} ${-r*.62} 0 ${-r*.65}`} stroke="#fff" strokeWidth="5" fill="none" opacity=".6"/>
    {l.kind==='fish'&&<At x={0} y={0} s={r/34}><Fish t={t} flop={.4}/></At>}
    {l.kind==='cookie'&&seq(4).map(i=><circle key={i} cx={(i%2?.45:-.4)*r} cy={(i<2?-.2:.25)*r} r={r*.12} fill={ink} stroke="none" opacity=".45"/>)}
    {(l.crack??0)>0&&<path d={`M${-r*.6} ${-r*.05}l${r*.25} ${r*.22}l${r*.22} ${-r*.28}l${r*.22} ${r*.28}l${r*.25} ${-r*.22}`} fill="none" stroke={ink} strokeWidth="4" opacity={l.crack}/>}
  </g>
}
export function Dog({D,f,t,lumps=[]}:{D:DP;f:Faces;t:number;lumps?:Lump[]}){
  const {rx,ry,cy,base,head,hip}=dogGeo(D)
  const {sx,sy,pv}=dogXf(D)
  const g=Math.max(0,D.belly-1)
  const bodyC=mix(FUR,'#ef4a6a',D.hot*.5)
  // 腿：後腿在外、前腿在內，都畫在身體後面（肚子大了自然被蓋住）；run 是原地跑
  const legs=([[-58-40*g,D.bl,0],[58+40*g,D.br,1],[-22-16*g,D.fl,2],[22+16*g,D.fr,3]] as const).map(([x,a,i])=>{
    const s=x<0?-1:1, step=D.run*24*sin(t*26+(i%2?PI:0)+(i>1?PI/2:0))
    // 肚子大到坐在地上時，腳縮到肚子後面（「腳都不見了」）
    const legK=1-.8*smooth((g-.6)/.5)
    return <Limb key={i} x={x} y={hip} a={s*3+a+step} e={-s*3-abs(step)*.6} l1={36*legK} l2={34*legK} s={1} w={32} color={i<2?FUR2:FUR}>
      <g stroke={ink} strokeWidth="5"><ellipse cy="3" rx="21" ry="13" fill={LIGHT}/><path d="M-9 13Q-11 6 -6 4M5 13Q3 6 8 4" strokeWidth="3"/></g>
    </Limb>
  })
  const fluffy='M'+seq(44).map(i=>{const a=i/44*2*PI;const k=1+.03*(i%2?1:-.5);return `${(rx*k*cos(a)).toFixed(1)} ${(cy+ry*k*sin(a)).toFixed(1)}`}).join('L')+'Z'
  const order:HK[]=['R','L','M']
  const necks=order.map(h=>{
    const {bx,by,cx,cy:qy,hx,hy}=neckCurve(D,h)
    const d=`M${bx} ${by}Q${cx} ${qy} ${hx} ${hy}`
    const ls=lumps.filter(l=>l.k===h)
    return <g key={'n'+h}>
      <path d={d} stroke={ink} strokeWidth="52" fill="none" strokeLinecap="round"/>
      {ls.map((l,i)=>{const [x,y]=neckAt(D,h,l.u??0);return <circle key={i} cx={x} cy={y} r={l.r+6} fill={ink}/>})}
      <path d={d} stroke={h==='M'?bodyC:mix(FUR2,'#ef4a6a',D.hot*.5)} strokeWidth="40" fill="none" strokeLinecap="round"/>
      <path d={d} stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".12" transform="translate(-9 0)"/>
      {ls.map((l,i)=>{const [x,y]=neckAt(D,h,l.u??0);return <At key={'l'+i} x={x} y={y} r={8*sin(t*7+i)}><g stroke={ink}><LumpShape l={l} t={t}/></g></At>})}
    </g>
  })
  const bl=lumps.filter(l=>l.k==='B')
  const water=clamp(D.water), win={x:-rx*.06,y:cy+ry*.12,rx:rx*.7,ry:ry*.66}
  const wTop=win.y+win.ry-2*win.ry*water
  const clip=useId()
  const collar=`M${base.L[0]-30} ${base.L[1]+18}Q0 ${base.M[1]+46} ${base.R[0]+30} ${base.R[1]+18}`
  return <At x={D.x} y={D.y-D.hop}><g transform={`rotate(${D.rock}) rotate(${D.r} 0 ${pv}) scale(${sx} ${sy})`} strokeLinecap="round" strokeLinejoin="round">
    {/* 尾巴 */}
    <At x={rx*.8} y={cy+ry*.1} r={-10+D.tail+14*D.wag*sin(t*9)}>
      <path d="M0 0C8 -30 26 -58 52 -66C66 -70 76 -58 66 -48C80 -44 76 -26 62 -28C52 -10 30 8 10 14Z" fill={FUR} stroke={ink} strokeWidth="6"/>
    </At>
    {legs}
    {/* 象在肚子裡：兩隻大耳朵從身體兩邊撐出來 */}
    {bl.filter(l=>l.kind==='ele').map((l,i)=>sides.map(s=><ellipse key={i+'e'+s} cx={s*rx*.95} cy={cy+(l.by??0)*ry} rx={l.r*.55} ry={l.r*.85} fill={FUR} stroke={ink} strokeWidth="6"
      transform={`rotate(${s*18+10*sin(t*12)} ${s*rx*.95} ${cy+(l.by??0)*ry})`}/>))}
    <defs><radialGradient id={clip+'fur'} cx=".35" cy=".28" r=".74">
      <stop stopColor={mix(bodyC,'#bcaaff',.55)}/><stop offset=".62" stopColor={bodyC}/>
      <stop offset="1" stopColor={mix(bodyC,'#28105c',.55)}/>
    </radialGradient></defs>
    <path d={fluffy} fill={`url(#${clip}fur)`} stroke={ink} strokeWidth="5"/>
    <ellipse cx={-rx*.06} cy={cy+ry*.3} rx={rx*.58} ry={ry*.56} fill={mix(LIGHT,'#ffb0c0',D.hot*.5)} stroke="none"/>
    {/* 肚子裡的水和泡脹的餅：一扇看得見的大窗 */}
    {water>0&&<g opacity={clamp(water/.3)}>
      <defs><clipPath id={clip}><ellipse cx={win.x} cy={win.y} rx={win.rx} ry={win.ry}/></clipPath></defs>
      <ellipse cx={win.x} cy={win.y} rx={win.rx} ry={win.ry} fill={mix(LIGHT,'#e4f6ff',.6)}/>
      <g clipPath={`url(#${clip})`}>
        <path d={`M${win.x-win.rx-10} ${wTop}`+seq(8).map(i=>{const w=win.rx*2/8+2.5;return `q${w/2} ${(i%2?-9:9)*(1+D.slosh)*(.6+.4*sin(t*4+i))} ${w} 0`}).join('')+`V${win.y+win.ry+20}H${win.x-win.rx-10}Z`} fill="#6fcaf6"/>
        {seq(6).map(i=><circle key={i} cx={win.x-win.rx*.6+i*win.rx*.24} cy={win.y+win.ry-((t*50+i*41)%(win.ry*2*water+1))} r={4+i%3*2} fill="#fff" opacity=".7"/>)}
        {D.fishIn>0&&<At x={win.x+D.fx*win.rx*.72} y={Math.max(wTop+20,win.y+D.fy*win.ry*.62)} s={1.5*D.fishIn} w={D.fw}><Fish t={t} flop={.35}/></At>}
        {D.cookie>0&&<At x={win.x+win.rx*.12+6*sin(t*2)} y={Math.max(wTop+26*D.cookie,win.y-win.ry*.2)+5*sin(t*3)} s={D.cookie} r={12*sin(t*1.5)}><Cookie r={26} soggy={clamp((D.cookie-1)*1.4)}/></At>}
      </g>
      <ellipse cx={win.x} cy={win.y} rx={win.rx} ry={win.ry} fill="none" stroke={ink} strokeWidth="5"/>
      <path d={`M${win.x-win.rx*.62} ${win.y-win.ry*.45}Q${win.x-win.rx*.4} ${win.y-win.ry*.75} ${win.x-win.rx*.05} ${win.y-win.ry*.8}`} stroke="#fff" strokeWidth="10" fill="none" opacity=".85"/>
    </g>}
    {bl.map((l,i)=><At key={'b'+i} x={(l.bx??0)*rx} y={cy+(l.by??0)*ry} r={6*sin(t*6+i)}><g stroke={ink}><LumpShape l={l} t={t}/></g></At>)}
    {necks}
    {/* 項圈：寬寬的金圈掛一個圓牌 */}
    <g transform={`translate(0 ${3*D.strain*sin(t*70)})`}>
      <path d={collar} stroke={ink} strokeWidth="27" fill="none"/>
      <path d={collar} stroke={mix(GOLD,'#ff6a3a',D.strain*.6)} strokeWidth="16" fill="none"/>
      <path d={collar} stroke="#fff3b0" strokeWidth="4" fill="none" opacity=".8" transform="translate(0 -4)"/>
    </g>
    {D.strain>.05&&sides.map(s=><g key={'st'+s} stroke={ink} strokeWidth="6" opacity={D.strain}>
      {[-1,0,1].map(i=><path key={i} d={`M${s*(base.R[0]+48)} ${base.R[1]+18+i*20}l${s*(22+8*abs(sin(t*30+i)))} ${i*10}`}/>)}</g>)}
    <At x={0} y={(base.L[1]+18+base.M[1]+46)/2+16-26*D.strain*abs(sin(t*18))} r={10*sin(t*4)+30*D.strain*sin(t*25)}>
      <circle cy="12" r="16" fill={GOLD} stroke={ink} strokeWidth="5"/><circle cy="12" r="9" fill="none" stroke={GOLD2} strokeWidth="3"/><circle cx="-5" cy="7" r="4" fill="#fff3b0" stroke="none"/>
    </At>
    {order.map(h=><g key={'h'+h} transform={`translate(${head[h][0]} ${head[h][1]}) rotate(${D[hk(h,'r')]}) scale(${D[hk(h,'s')]*HS})`}>
      <DogHead D={D} h={h} f={f[h]} t={t}/></g>)}

  </g></At>
}

// ── 老鼠（頭上頂著包子） ─────────────────────────────
const MOUSE={x:250,y:405,s:.72,w:1,r:0,hop:0,sq:1,run:0,aL:20,eL:0,aR:20,eR:0,lL:0,lR:0,hr:0,hx:0,look:0,
  tail:0,ear:0,flat:0,reach:1,sit:0,bun:1,wet:0}
type MP=typeof MOUSE
type MFace='smile'|'o'|'cry'|'laugh'|'grin'|'frown'|'strain'|'shock'|'pinch'
type MEye='open'|'shut'|'happy'|'wide'|'dizzy'|'squeeze'
type MF={face:MFace;eyes:MEye}
const mf=(face:MFace,eyes:MEye):MF=>({face,eyes})
function mpt(m:MP,lx:number,ly:number,head=false){
  let x=lx,y=ly
  if(head){const a=m.hr*R;x=m.hx+lx*cos(a)-ly*sin(a);y=-112+lx*sin(a)+ly*cos(a)}
  const sx=m.w*m.s*(1+(1-m.sq)*.9), sy=m.s*m.sq*(1-.7*m.flat), pv=-60*m.s, rr=m.r*R
  const px=x*sx, py=y*sy
  return [m.x+px*cos(rr)-(py-pv)*sin(rr), m.y-m.hop+20*m.sit*m.s+px*sin(rr)+(py-pv)*cos(rr)+pv] as const
}
const pawOf=(m:MP,side:number)=>{const e=limbEnd(side*22,-66,side<0?m.aL:m.aR,side<0?m.eL:m.eR,20*m.reach,18*m.reach,side);return mpt(m,e.px,e.py)}
const heldUp=(m:MP)=>{const [ax,ay]=pawOf(m,-1),[bx,by]=pawOf(m,1);return [(ax+bx)/2,(ay+by)/2-18] as const}
const bunOf=(m:MP)=>mpt(m,4,-72,true)
const M0={...MOUSE}
function Mouse({m,f,t}:{m:MP;f:MF;t:number}){
  const gray='#aaa3b9', pink='#ffb0b5', cream='#fff0dc'
  const sx=m.w*m.s*(1+(1-m.sq)*.9), sy=m.s*m.sq*(1-.7*m.flat), pv=-60*m.s
  const step=m.run*sin(t*24)
  return <At x={m.x} y={m.y-m.hop+20*m.sit*m.s}><g transform={`rotate(${m.r} 0 ${pv}) scale(${sx} ${sy})`} stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M14 -34C50 -30 60 ${-60+10*sin(t*5)} ${44+m.tail} ${-80+8*sin(t*4)}`} fill="none" stroke={ink} strokeWidth="9"/>
    <path d={`M14 -34C50 -30 60 ${-60+10*sin(t*5)} ${44+m.tail} ${-80+8*sin(t*4)}`} fill="none" stroke={pink} strokeWidth="4"/>
    {sides.map(s=><Limb key={s} x={s*13} y={-28} a={(s<0?m.lL:m.lR)+s*30*step+70*m.sit} e={-10-60*m.sit} l1={14} l2={13} s={s} w={11} color={gray}>
      <ellipse cx="4" cy="3" rx="12" ry="7" fill={pink} strokeWidth="4"/>
    </Limb>)}
    <ellipse cy="-54" rx="31" ry="32" fill={gray} strokeWidth="5"/>
    <ellipse cy="-48" rx="19" ry="21" fill={cream} stroke="none"/>
    <g transform={`translate(${m.hx} -112) rotate(${m.hr})`}>
      {sides.map(s=><At key={s} x={s*38} y={-30} r={s*(m.ear+8*sin(t*5))}>
        <circle r="25" fill={gray} strokeWidth="5"/><circle r="15" fill={pink} stroke="none"/>
      </At>)}
      <ellipse rx="44" ry="37" fill={gray} strokeWidth="5"/>
      <ellipse cy="14" rx="30" ry="20" fill={cream} stroke="none"/>
      {sides.map(s=><g key={s} transform={`translate(${s*16+m.look} -6) scale(${s} 1)`} strokeWidth="4">
        {f.eyes==='open'&&<g><ellipse rx="7" ry="10" fill={ink} stroke="none"/><circle cx="-2" cy="-4" r="3" fill="#fff" stroke="none"/></g>}
        {f.eyes==='wide'&&<g><circle r="11" fill="#fff"/><circle cx={m.look*.5} r="5" fill={ink} stroke="none"/></g>}
        {f.eyes==='shut'&&<path d="M-8 0Q0 6 8 0" fill="none" strokeWidth="5"/>}
        {f.eyes==='happy'&&<path d="M-8 4Q0 -8 8 4" fill="none" strokeWidth="5"/>}
        {f.eyes==='squeeze'&&<path d="M-8 -6L5 0L-8 6" fill="none" strokeWidth="5"/>}
        {f.eyes==='dizzy'&&<g transform={`rotate(${t*500})`}><path d="M0 0m-8 0a8 8 0 1 0 8 -8a5 5 0 1 0 -3 6" fill="none" strokeWidth="3"/></g>}
      </g>)}
      <ellipse cy="9" rx="8" ry="6" fill="#ff7b93" strokeWidth="3"/>
      {sides.map(s=><path key={s} d={`M${s*22} 14l${s*30} -6M${s*22} 20l${s*30} 6`} strokeWidth="3" fill="none"/>)}
      {f.face==='smile'&&<path d="M-10 20Q0 28 10 20" fill="none" strokeWidth="4"/>}
      {f.face==='grin'&&<g><path d="M-14 18Q0 36 14 18Z" fill={MOUTH} strokeWidth="4"/><path d="M-4 18h8v6h-8Z" fill="#fff" strokeWidth="2"/></g>}
      {(f.face==='o'||f.face==='shock')&&<ellipse cy="24" rx={f.face==='shock'?9:6} ry={f.face==='shock'?12:7} fill={MOUTH} strokeWidth="4"/>}
      {f.face==='frown'&&<path d="M-10 26Q0 18 10 26" fill="none" strokeWidth="4"/>}
      {f.face==='strain'&&<path d="M-12 22H12M-12 22l4 4M12 22l-4 4" fill="none" strokeWidth="4"/>}
      {f.face==='pinch'&&<path d="M-8 24Q0 20 8 24" fill="none" strokeWidth="4"/>}
      {(f.face==='cry'||f.face==='laugh')&&<g><ellipse cy="26" rx="15" ry={10+4*abs(sin(t*12))} fill={MOUTH} strokeWidth="4"/><ellipse cy="31" rx="8" ry="4" fill="#ff7b8f" stroke="none"/></g>}
      {m.bun>0&&<At x={4} y={-28} r={-4+3*sin(t*3)} s={m.bun*1.18}><Bun t={t} steam={.5}/></At>}
    </g>
    {sides.map(s=><Limb key={s} x={s*22} y={-66} a={s<0?m.aL:m.aR} e={s<0?m.eL:m.eR} l1={20*m.reach} l2={18*m.reach} s={s} w={10} color={gray}>
      <circle r="8" fill={pink} strokeWidth="4"/>
    </Limb>)}
  </g>
  {m.wet>0&&seq(5).map(i=>{const g=((t*1.5+i*.2)%1);return <Drop key={i} x={(-36+i*18)*m.s*1.4} y={-130*m.s+90*m.s*g} s={.9*m.wet}/>})}
  </At>
}
function reachTo(m:MP,[tx,ty]:P,k=1){
  if(k<=0)return m
  const s=m.s, pv=-60*s, rr=-m.r*R
  const dx0=tx-m.x, dy0=ty-(m.y-m.hop)-pv
  const qx=dx0*cos(rr)-dy0*sin(rr), qy=dx0*sin(rr)+dy0*cos(rr)+pv
  const lx=qx/(m.w*s*(1+(1-m.sq)*.9)), ly=qy/(s*m.sq*(1-.7*m.flat))
  const out={...m}
  let len=0
  for(const side of sides){
    const dx=lx-side*22, dy=ly+66
    const a=Math.atan2(side*dx,dy)/R
    len=Math.max(len,Math.hypot(dx,dy))
    if(side<0){out.aL=lerp(m.aL,a,k);out.eL=lerp(m.eL,0,k)}else{out.aR=lerp(m.aR,a,k);out.eR=lerp(m.eR,0,k)}
  }
  // 手臂最多拉到平常的 1.3 倍，搆不到就停在半路（東西都畫在手真正到的地方）
  out.reach=lerp(m.reach,Math.min(1.3,Math.max(1,len/38)),k)
  return out
}

// ── 道具 ────────────────────────────────────────────
// 包子：白白圓圓、頂上有摺（底在 0）
function Bun({t=0,steam=.4}:{t?:number;steam?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d="M-36 0C-38 -30 -16 -44 0 -46C16 -44 38 -30 36 0Q0 8 -36 0Z" fill="#fffdf4"/>
    <path d="M-8 -38Q0 -50 8 -38M-16 -34Q-6 -30 0 -40M16 -34Q6 -30 0 -40" fill="none" strokeWidth="3.5"/>
    <path d="M-26 -12Q-24 -26 -14 -32" stroke="#fff" strokeWidth="5" fill="none"/>
    {steam>0&&seq(3).map(i=><path key={i} d={`M${-14+i*14} ${-56-((t*26+i*9)%18)}q-6 -7 0 -14`} stroke="#ffffff" strokeWidth="4" fill="none" opacity={steam*.9}/>)}
  </g>
}
function Frog({t,leap=0,blink=0,croak=0}:{t:number;leap?:number;blink?:number;croak?:number}){
  return <g stroke={ink} strokeWidth="4.5" strokeLinejoin="round">
    {sides.map(s=><path key={s} d={leap>0?`M${s*14} 6L${s*30} ${18+10*leap}L${s*42} ${24+14*leap}`:`M${s*14} 4Q${s*34} -4 ${s*30} 14H${s*16}`} fill="none" stroke="#3a9a35" strokeWidth="9"/>)}
    <ellipse cy="2" rx="26" ry="18" fill="#5fcf4f"/>
    <ellipse cy="8" rx="16" ry="9" fill="#e9f7a6" stroke="none"/>
    {croak>0&&<ellipse cy={14} rx={10+8*croak} ry={6+6*croak} fill="#ffe0a8" strokeWidth="3.5"/>}
    {sides.map(s=><g key={s}><circle cx={s*12} cy={-16} r="10" fill="#5fcf4f"/>
      {blink>.5?<path d={`M${s*12-6} -16H${s*12+6}`} strokeWidth="3"/>:<><circle cx={s*12} cy={-16} r="5" fill={ink} stroke="none"/><circle cx={s*12-2} cy={-18} r="1.8" fill="#fff" stroke="none"/></>}</g>)}
    <path d="M-10 4Q0 12 10 4" fill="none" strokeWidth="3.5"/>
  </g>
}
function Egg({crack=0}:{crack?:number}){
  return <g stroke={ink} strokeWidth="4.5"><ellipse rx="20" ry="26" fill="#fffaf0"/><path d="M-9 -13Q-5 -20 2 -22" stroke="#fff" strokeWidth="5" fill="none"/>
    {seq(3).map(i=><circle key={i} cx={[-6,8,2][i]} cy={[4,-6,14][i]} r="3" fill="#bfe3f5" stroke="none"/>)}
    {crack>0&&<path d="M-19 0l7 -6l6 6l7 -7l7 6l8 -5" fill="none" strokeWidth="3.5"/>}</g>
}
function Bird({t,shell=1,flap=1}:{t:number;shell?:number;flap?:number}){
  const w=sin(t*30)*flap
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    {sides.map(s=><ellipse key={s} cx={s*17} cy={2} rx="11" ry={5+5*abs(w)} fill="#ffd23a" transform={`rotate(${s*(20+35*w)} ${s*12} 0)`}/>)}
    <circle r="17" fill="#ffe14d"/>
    {sides.map(s=><circle key={s} cx={s*6} cy={-3} r="2.8" fill={ink} stroke="none"/>)}
    <path d="M-5 3L0 11L5 3Z" fill="#ff8a2a" strokeWidth="3"/>
    {shell>0&&<path d="M-18 -6L-12 -14L-6 -8L0 -16L6 -8L12 -14L18 -6Q16 -26 0 -28Q-16 -26 -18 -6Z" fill="#fffaf0" strokeWidth="3.5"/>}
  </g>
}
// 兩半蛋殼：小鳥坐進下半，把上半拉下來蓋住自己（lift 上半掀多高、crack 裂縫多清楚、eyes 縫裡的眼睛、bird 小鳥露出來多少）
type Hatch={rise:number;lift:number;crack:number;eyes:number;blink:number;bird:number;wob:number}
const ZIG='M-20 0L-13 -6L-7 0L0 -7L7 -1L13 -6L20 0'
function EggHalves({h,t}:{h:Hatch;t:number}){
  const top=`${ZIG}A20 26 0 0 0 -20 0Z`, bottom=`${ZIG}A20 26 0 0 1 -20 0Z`
  return <g stroke={ink} strokeWidth="4.5" strokeLinejoin="round" transform={`rotate(${h.wob})`}>
    {h.bird>0&&<At x={0} y={-4-14*h.bird} s={.62+.2*h.bird}><Bird t={t} shell={0} flap={0}/></At>}
    {h.eyes>0&&<ellipse cx={0} cy={-6} rx={17} ry={9*h.eyes} fill="#2a2140" stroke="none"/>}
    {h.eyes>0&&sides.map(s=><g key={s} opacity={h.eyes}>{h.blink>.5?<path d={`M${s*7-5} -6H${s*7+5}`} stroke="#fff" strokeWidth="3.5"/>:<g><circle cx={s*7} cy={-6} r="5" fill="#fff" stroke="none"/><circle cx={s*7+1} cy={-6} r="2.6" fill={ink} stroke="none"/></g>}</g>)}
    <g transform={`translate(0 ${18*(1-h.rise)}) scale(1 ${.4+.6*h.rise})`}><path d={bottom} fill="#fffaf0"/>
      {seq(2).map(i=><circle key={i} cx={[8,2][i]} cy={[6,14][i]} r="3" fill="#bfe3f5" stroke="none"/>)}</g>
    <g transform={`translate(${-6*h.lift} ${-22*h.lift}) rotate(${-24*h.lift})`}><path d={top} fill="#fffaf0"/>
      <path d="M-9 -13Q-5 -20 2 -22" stroke="#fff" strokeWidth="5" fill="none"/><circle cx="-6" cy="-10" r="3" fill="#bfe3f5" stroke="none"/></g>
    {h.lift<.05&&h.crack<1&&<g opacity={1-h.crack}><Egg/></g>}
    {h.lift<.05&&<path d={ZIG} fill="none" strokeWidth="3.5" opacity={h.crack}/>}
  </g>
}
function Nest({kind,t,hatch,wob=0}:{kind:NestKind;t:number;hatch?:Hatch;wob?:number}){
  return <g>
    {kind==='egg'&&<At x={0} y={-14} r={wob}><Egg/></At>}
    {kind==='hatch'&&hatch&&<At x={0} y={-14}><EggHalves h={hatch} t={t}/></At>}
    {kind==='bird'&&<At x={0} y={-16+2*sin(t*6)} s={.85}><Bird t={t} flap={.15}/></At>}
    <path d="M-34 -10Q0 4 34 -10Q30 14 0 16Q-30 14 -34 -10Z" fill="#b07a44" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
    <path d="M-26 -4L20 6M-20 6L26 -4M-6 -6L8 10" stroke="#7c5228" strokeWidth="3" fill="none"/>
  </g>
}
function Elephant({t,walk=0,trunk=0,spray=0}:{t:number;walk?:number;trunk?:number;spray?:number}){
  const st=walk*sin(t*10)
  const G='#a9b3c4', G2='#8e98ab'
  const tr=`M-30 8C-48 ${30+10*trunk} ${-44-20*trunk} ${56-40*trunk} ${-30-36*trunk} ${70-74*trunk}`
  return <g stroke={ink} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
    {[[-46,1],[34,-1]].map(([x,s],i)=><g key={i}><path d={`M${x} 10L${x+8*st*s} 62`} stroke={ink} strokeWidth="34"/><path d={`M${x} 10L${x+8*st*s} 62`} stroke={G2} strokeWidth="24"/></g>)}
    <path d="M62 -10Q86 -6 84 18" stroke={ink} strokeWidth="9" fill="none"/>
    <ellipse cx="0" cy="-6" rx="70" ry="50" fill={G}/>
    {[[-30,-1],[50,1]].map(([x,s],i)=><g key={'f'+i}><path d={`M${x} 14L${x-8*st*s} 64`} stroke={ink} strokeWidth="34"/><path d={`M${x} 14L${x-8*st*s} 64`} stroke={G} strokeWidth="24"/></g>)}
    <g transform="translate(-58 -40)">
      <ellipse cx="22" cy="0" rx="30" ry="40" fill={G2} transform={`rotate(${-10+12*walk*sin(t*12)} 22 0)`}/>
      <circle r="38" fill={G}/>
      <path d={tr} stroke={ink} strokeWidth="24" fill="none"/>
      <path d={tr} stroke={G} strokeWidth="14" fill="none"/>
      {spray>0&&<ellipse cx={-30-36*trunk} cy={70-74*trunk} rx="9" ry="6" fill="#8fdcff" strokeWidth="3"/>}
      <circle cx="-8" cy="-8" r="5" fill={ink} stroke="none"/><circle cx="-10" cy="-10" r="1.8" fill="#fff" stroke="none"/>
      <path d="M-16 18Q-4 28 6 16" fill="none" strokeWidth="4"/>
      <ellipse cx="4" cy="8" rx="7" ry="4" fill="#ffb3c2" stroke="none"/>
    </g>
  </g>
}
function Cookie({r=60,soggy=0}:{r?:number;soggy?:number}){
  const wob=seq(18).map(i=>{const a=i/18*2*PI;const rr=r*(1+.05*(i%2?1:-1)+.08*soggy*sin(i*3));return `${(rr*cos(a)).toFixed(1)} ${(rr*sin(a)).toFixed(1)}`}).join('L')
  return <g stroke={ink} strokeWidth={Math.max(3,Math.min(6,r*.08))} strokeLinejoin="round">
    <path d={'M'+wob+'Z'} fill={mix('#e0a75a','#f2d9a6',soggy)}/>
    <circle r={r*.78} fill="none" stroke="#c98a3e" strokeWidth={r*.05} opacity=".6"/>
    {[[-.4,-.35],[.3,-.45],[.45,.15],[-.1,.1],[-.45,.4],[.15,.5]].map(([x,y],i)=><ellipse key={i} cx={x*r} cy={y*r} rx={r*.1} ry={r*.08} fill="#5a3320" stroke="none"/>)}
  </g>
}
function Teapot({t,tilt=0}:{t:number;tilt?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" transform={`rotate(${tilt})`}>
    <path d="M30 -4Q54 -8 58 -32" stroke={ink} strokeWidth="13" fill="none"/>
    <path d="M30 -4Q54 -8 58 -32" stroke="#ff5a4e" strokeWidth="6" fill="none"/>
    <path d="M-30 -20Q-52 -20 -50 0Q-48 16 -30 14" fill="none" strokeWidth="9"/>
    <ellipse cy="0" rx="36" ry="28" fill="#ff5a4e"/>
    {[[-14,-6],[10,8],[16,-12],[-6,14]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill="#fff" stroke="none"/>)}
    <ellipse cy="-26" rx="18" ry="6" fill="#ff7b70"/><circle cy="-34" r="6" fill="#ffd23a"/>
    {seq(3).map(i=><path key={i} d={`M${54+i*8} ${-40-((t*30+i*10)%22)}q-6 -7 0 -14`} stroke="#fff" strokeWidth="4" fill="none" opacity=".9"/>)}
  </g>
}
function Fish({t,flop=1}:{t:number;flop?:number}){
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round" transform={`rotate(${30*flop*sin(t*14)})`}>
    <path d="M14 0L30 -12V12Z" fill="#ff9a3a"/>
    <ellipse rx="20" ry="12" fill="#ffb35a"/>
    <circle cx="-9" cy="-3" r="3" fill={ink} stroke="none"/>
    <path d="M-2 -10Q4 0 -2 10" fill="none" strokeWidth="3"/>
  </g>
}
function Rainbow({k}:{k:number}){
  if(k<=0)return null
  const cols=['#ff5a5a','#ffa53a','#ffe14d','#6fd36a','#5ab4ff','#9a7aff']
  return <g opacity={Math.min(.9,k*2)} fill="none" strokeLinecap="round">
    {cols.map((c,i)=><path key={i} d={`M${30+i*13} 330A${370-i*13} ${290-i*12} 0 0 1 ${770-i*13} 330`} stroke={c} strokeWidth="13" pathLength={100} strokeDasharray={`${100*k} 200`}/>)}
  </g>
}

// ── 舞台：草地、左邊一條河、右邊一棵大樹（樹上有鳥窩） ──────────
const NEST:P=[668,150]
// 河：從遠方彎到左邊；lv 1 滿、0 見底（乾河床、石頭）
function riverPath(w:number){
  const pts=[[268,300],[205,314],[135,326],[60,338],[-30,350]] as const
  const ws=[7,14,21,27,33].map(v=>v*w)
  const left=pts.map(([x,y],i)=>`${x} ${y-ws[i]}`), right=pts.map(([x,y],i)=>`${x} ${y+ws[i]}`).reverse()
  return `M${left.join('L')}L${right.join('L')}Z`
}
const RIVER:P=[198,316]  // 愛睡的頭喝水的地方
type NestKind='egg'|'bird'|'none'|'hatch'
function Stage({t,lv,nest,hatch,wob=0,shake=0}:{t:number;lv:number;nest:NestKind;hatch?:Hatch;wob?:number;shake?:number}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#7fd3fb"/><stop offset="1" stopColor="#fff6c9"/></linearGradient></defs>
    <rect x="-300" y="-300" width="1400" height="1050" fill={`url(#${id})`}/>
    <circle cx="560" cy="62" r="32" fill="#fff1a2" stroke="#fffbe455" strokeWidth="16"/>
    {[0,1,2].map(i=><At key={i} x={(i*330+t*12)%1000-110} y={46+i*30} s={.7}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#ffffffcc"/></At>)}
    <path d="M-300 310Q-40 240 240 290T700 274T1100 290V700H-300Z" fill="#c4e6cc"/>
    <path d="M-300 322Q100 296 420 314T1100 308V800H-300Z" fill="#a9df7c"/>
    {/* 河床（乾的時候看得到）與河水 */}
    <path d={riverPath(1.12)} fill="#e6cf9c" stroke="#c4a46a" strokeWidth="4"/>
    {lv<.98&&seq(9).map(i=><ellipse key={i} cx={[248,215,188,160,128,100,72,44,14][i]} cy={[302,312,317,322,328,332,337,342,346][i]+(i%2?7:-6)} rx={6+i%3*3} ry={4+i%2*2} fill="#c9b285" stroke="#9c8558" strokeWidth="2"/>)}
    {lv<.5&&<path d="M210 312l10 6l-8 7M150 324l12 5l-4 9M80 334l12 5" stroke="#b08f5a" strokeWidth="3" fill="none" opacity={1-lv*2}/>}
    {lv>0&&<g>
      <path d={riverPath(.95*Math.sqrt(lv))} fill="#5ec4f2"/>
      {seq(6).map(i=><path key={i} d={`M${236-i*44+((t*24+i*13)%30)} ${306+i*8}q10 3 22 0`} stroke="#ffffffbb" strokeWidth="4" fill="none" opacity={lv}/>)}
    </g>}
    <path d="M-300 396Q200 384 420 396T1100 392V800H-300Z" fill="#b9e886" opacity=".7"/>
    {seq(12).map(i=><circle key={i} cx={(i*137)%560+250} cy={420+(i*41)%22} r="5" fill={i%2?'#fff36b':'#ff8fb1'}/>)}
    {/* 大樹（shake：被撐大的肚子頂到，整棵樹晃） */}
    <g transform={`rotate(${shake} 730 400)`}>
    <path d="M708 400Q712 280 706 160L742 160Q738 280 752 400Z" fill="#9b6a45" stroke={ink} strokeWidth="6"/>
    <path d="M712 196Q690 176 664 166" stroke={ink} strokeWidth="16" fill="none" strokeLinecap="round"/>
    <path d="M712 196Q690 176 664 166" stroke="#9b6a45" strokeWidth="7" fill="none" strokeLinecap="round"/>
    {[[-22,128,60],[44,120,56],[14,76,66],[-40,70,46],[60,64,44]].map(([x,y,r],i)=>
      <circle key={i} cx={724+x+3*sin(t*1.5+i)} cy={y} r={r} fill={i%2?'#58b36c':'#6cc47a'} stroke="#3f8f55" strokeWidth="5"/>)}
    <At x={NEST[0]} y={NEST[1]}><Nest kind={nest} t={t} hatch={hatch} wob={wob}/></At>
    </g>
  </>
}

// ── 每一段戲 ───────────────────────────────────────
type Out={D:DP;F:Faces;M:MP;MF:MF;lumps?:Lump[];lv?:number;nest?:NestKind;hatch?:Hatch;nestWob?:number;treeShake?:number;fish?:P|null
  behind?:ReactNode;onDog?:ReactNode;front?:ReactNode;mouseBack?:boolean;held?:ReactNode}
export const D0:DP={...DOG}
const MF0=mf('smile','open')
// 頭的關鍵格好寫一點：H('M',{y:-20,j:1}) → {My:-20,Mj:1}
export function H(h:HK,o:Partial<Record<HKey,number>>){
  return Object.fromEntries(Object.entries(o).map(([k,v])=>[h+k,v])) as Partial<DP>
}
export const H3=(o:Partial<Record<HKey,number>>)=>({...H('L',o),...H('M',o),...H('R',o)})
// 一團沿著脖子走：down＝從頭往肩膀（吞下去），否則從肩膀往頭（跑上來）
function along(t:number,t0:number,t1:number,h:HK,down:boolean,r:number,kind?:Kind,crack=0):Lump[]{
  if(t<t0||t>t1)return []
  const u=smooth((t-t0)/(t1-t0))
  return [{k:h,u:down?1-u:u,r,kind,crack}]
}
// 一團在肚子裡從 a 走到 b
function inside(t:number,t0:number,t1:number,a:P,b:P,r:number,kind?:Kind,crack=0):Lump[]{
  if(t<t0||t>t1)return []
  const u=smooth((t-t0)/(t1-t0))
  return [{k:'B',bx:lerp(a[0],b[0],u),by:lerp(a[1],b[1],u),r,kind,crack}]
}
const NB:Record<HK,P>={L:[-.38,-.78],M:[0,-.92],R:[.38,-.78]}  // 肚子裡各條脖子的入口
// 河水的高低（喝光以後到結局都是乾的）
const DRY_FISH:P=[138,328]

// 老鼠兩隻手的中間（捧東西的地方）
const hands=(m:MP)=>{const [ax,ay]=pawOf(m,-1),[bx,by]=pawOf(m,1);return [(ax+bx)/2,(ay+by)/2] as const}
// 老鼠把手伸到身體前面（朝狗那邊）捧東西；up 是舉多高
const holdOut=(m:MP,up=0,k=1)=>reachTo(m,[m.x+30*(m.w<0?-1:1),m.y-72-up],k)
// 脖子拉長讓肚子裡的一團看得見：頭往上抬
const rise=(D:DP,h:HK,k:number,dy=-62)=>{D[hk(h,'y')]+=dy*k;D[hk(h,'x')]+=(h==='L'?-40:h==='R'?40:0)*k}
const HOME=215, LEFT=76  // 老鼠站的地方：前半本在狗的左前方；big 以後退到河邊（左下角）

function scene(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'growl':{
    // 肚子咕嚕 → 三顆頭輪流叫 → 肚子又叫，三顆頭一起低頭看 → 老大對肚子兇 → 肚子回一聲大的，整隻跳起來、老大嚇到
    const D=track(t,{...D0},[
      [0,{}],[.12,{sq:.95}],[.26,{sq:1.04,hop:6}],[.4,{sq:.97,hop:0}],[.5,{sq:1}],
      [.78,{...H('L',{y:-30,r:-16,j:1.1,ear:.5})}],[1.02,{...H('L',{y:-6,r:-4,j:.25,ear:0})}],
      [1.22,{...H('R',{y:-32,r:16,j:1.1,x:8,ear:.5})}],[1.46,{...H('R',{y:-4,r:4,j:.25,x:0,ear:0})}],
      [1.72,{...H('M',{y:-44,j:1.3,ear:.8}),brow:1,hop:10}],[1.98,{...H('M',{y:-10,j:.3,ear:0}),hop:0}],
      [2.22,{...H('L',{y:-28,j:1.1}),...H('M',{y:0,j:.2}),...H('R',{y:-4,j:.2})}],
      [2.46,{...H('L',{y:-2,j:.2}),...H('M',{y:-34,j:1.2}),...H('R',{y:0,j:.15})}],
      [2.7,{...H('L',{y:0,j:.15}),...H('M',{y:-4,j:.2}),...H('R',{y:-30,j:1.1})}],
      [2.98,{...H('L',{y:-28,j:1.1}),...H('M',{y:-36,j:1.25}),...H('R',{y:-30,j:1.1}),hop:12}],
      [3.3,{...H3({y:0,j:0,r:0}),hop:0}],
      [3.55,{sq:.95}],[3.7,{sq:1.04}],[3.85,{sq:1}],
      [4.05,{...H('L',{x:30,y:36,r:30,up:-8}),...H('M',{y:30,up:-9}),...H('R',{x:-30,y:36,r:-30,up:-9})}],
      [4.4,{...H('M',{y:52,j:.7,r:8}),brow:1}],[4.72,{...H('M',{y:58,j:.9,r:-8})}],
      [4.84,{sq:.86}],
      [5.02,{hop:40,sq:1.07,...H('M',{y:-40,j:.6,ear:-1,r:-10}),...H('L',{x:0,y:-16,r:0,ear:.7}),...H('R',{x:0,y:-16,r:0,ear:.7})}],
      [5.24,{hop:0,sq:.9}],[5.42,{sq:1,...H3({y:0,ear:0,x:0,r:0,up:0})}],
      [5.8,{...H('L',{r:-10,y:8}),...H('R',{r:10,tg:.5})}],[6.2,{...H('L',{r:-14,y:14}),...H('R',{r:6,tg:.8}),...H('M',{look:4})}]])
    const F=faces({
      L:hf(t<.6?'shut':t>4.9&&t<5.5?'wide':t>3.9&&t<4.85?'half':t<3.4?'shut':'half',t>5.6?'frown':'smile'),
      M:hf(t>4.85&&t<5.6?'wide':'mad',t>5.6?'frown':'flat'),
      R:hf(t>4.9&&t<5.5?'wide':t>5.6?'happy':'open','tongue')})
    const b=bellyAt(D)
    return {D,F,M:{...M0,x:-200},MF:MF0,nest:'egg',front:<>
      <Rumble x={b[0]} y={b[1]} k={k(.05,.5)}/>
      <Rumble x={b[0]} y={b[1]} k={k(3.5,.5)} s={1.1}/>
      <Rumble x={b[0]} y={b[1]} k={k(4.8,.5)} s={1.4}/>
      {([[.75,'L'],[1.2,'R'],[1.7,'M'],[2.2,'L'],[2.45,'M'],[2.7,'R'],[2.96,'L'],[2.96,'M'],[2.96,'R']] as const).map(([at,h],i)=>{
        const [mx,my]=mouthOf(D,h);return <Bark key={i} x={mx} y={my-6} k={k(at,.35)} dir={h==='R'?1:-1} s={h==='M'?1.2:1}/>})}
    </>}
  }
  case 'bun':{
    // 老鼠捧著冒煙的包子跑進來 → 三顆頭聞到，脖子一起伸過去 → 包子往左、往右、往上，三顆頭跟著擺 → 三顆頭往後拉，準備撲
    const M=track(t,{...M0,x:HOME,bun:0},[
      [0,{x:-70,run:1}],[.85,{x:HOME,run:1}],[.95,{run:0,sq:.9}],[1.1,{sq:1}],
      [2.0,{}],[2.4,{x:HOME-26,r:-8,hr:-6}],[3.0,{x:HOME+24,r:8,hr:6}],[3.5,{x:HOME,r:0,hr:0}],[3.62,{hop:0}],[3.8,{hop:22}],[4.0,{hop:0}],
      [4.3,{r:-10,hr:-8}],[4.55,{r:10,hr:8}],[4.8,{r:0,hr:0}],[6.2,{}]])
    const Mh=holdOut(M,70*a(3.55,.6))
    const bun=hands(Mh)
    const D=track(t,{...D0},[
      [0,{}],[.9,{...H3({up:0})}],[1.05,{...H3({y:-8,r:0,look:-6})}],[1.3,{...H3({y:-14})}],
      [5.0,{}],[5.5,{...H('L',{x:-14,y:-32,r:-12}),...H('M',{y:-44}),...H('R',{x:14,y:-32,r:12}),...H3({look:-8})}],
      [6.2,{...H('L',{x:-20,y:-40,r:-16}),...H('M',{y:-52}),...H('R',{x:20,y:-40,r:16}),...H3({look:-8})}]])
    // 1.3～5 秒三顆頭跟著包子走：嘴停在包子上面一點
    const follow=e(1.2,.5)-e(4.85,.5)
    aim(D,'L',[bun[0]-40,bun[1]-48],follow*.95)
    aim(D,'M',[bun[0]+26,bun[1]-104],follow*.95)
    aim(D,'R',[bun[0]+96,bun[1]-54],follow*.95)
    D.Lj+=.5*follow;D.Mj+=.4*follow;D.Rj+=.6*follow;D.Ltg+=.8*follow;D.Rtg+=1.1*follow
    D.Lr+=-10*follow;D.Rr+=10*follow
    const F=faces({L:hf(t<1.0?'shut':t<5?'wide':'mad',t<1?'smile':'open'),M:hf(t<5?'open':'mad',t<1?'flat':'open'),R:hf(t<5?'wide':'mad','open')})
    const MF=mf(t<1.5?'smile':t<4.2?'o':'shock',t<1.5?'open':'wide')
    return {D,F,M:{...Mh,bun:0},MF,nest:'egg',held:<At x={bun[0]} y={bun[1]+10} s={1.15}><Bun t={t} steam={1}/></At>,front:<>
      {t>1.6&&t<4.8&&HEADS.map((h,i)=>{const [mx,my]=mouthOf(D,h);const g=(t*1.3+i*.37)%1;return <Drop key={h} x={mx+6} y={my+18+40*g} s={.8*(1-g)}/>})}
    </>}
  }
  case 'bonk':{
    // 三顆頭一起撲 → 撞成一團（星星）→ 包子被撞飛，掉在老鼠頭上（老鼠不知道）→ 「咦？」三顆頭抬起來看嘴裡 →
    // 找包子：老大鑽到地上聞、愛睡的頭往後找、愛吃的頭看天，然後咬起愛睡的耳朵往下看 → 互相怪 → 脖子打結，轉一圈才解開
    const fly=k(.45,.85)
    const Mbase=track(t,{...M0,x:HOME,bun:0},[
      [0,{}],[.4,{sq:.92}],[.55,{sq:1}],[1.28,{flat:0}],[1.34,{flat:.35,sq:.9}],[1.55,{flat:0,sq:1}],
      [1.75,{hr:-16,look:-6}],[2.05,{hr:16,look:6}],[2.35,{hr:-6,look:0}],[2.8,{aL:120,eL:40,aR:-20}],[3.2,{aL:20,eL:0,aR:20}],
      [4.3,{r:0,hop:0}],[4.6,{r:26,hx:6}],[5.5,{r:26}],[5.9,{r:0,hx:0}],[6.2,{}]])
    const handsUp=1-e(.42,.2)
    const Mb=holdOut(Mbase,0,handsUp)
    const M={...Mb,bun:fly>=1?1:0}
    const from=hands(holdOut(Mbase))
    const [hx,hy]=bunOf(M)
    const bunAt=toss(smooth(fly),from,[hx,hy+30],230)
    const hit:P=[from[0]+6,from[1]-112]
    const D=track(t,{...D0},[
      [0,{...H('L',{x:-20,y:-40,r:-16}),...H('M',{y:-52}),...H('R',{x:20,y:-40,r:16})}],
      [.62,{...H3({x:0,y:0,r:0})}],
      [1.02,{}],[1.2,{...H3({y:-28,j:.9,ear:.8})}],[1.4,{...H3({y:-6,j:.2,ear:0})}],
      // 1.4～1.85 分頭找：愛睡的頭往後面找、愛吃的頭抬頭看天（老大鑽地上見下面）
      [1.7,{...H('L',{x:-96,y:6,r:-44,look:-8}),...H('R',{y:-70,r:26,up:-8})}],
      // 1.85～2.35 愛吃的頭咬起愛睡的耳朵往下看
      [1.95,{...H('L',{x:-30,y:0,r:-10,look:0}),...H('R',{up:6,r:0})}],[2.3,{...H('L',{x:-30,y:0,r:-14})}],
      [2.5,{...H3({x:0,y:0,r:0,look:0,up:0}),...H('L',{look:6}),...H('R',{look:-6})}],
      // 2.6～3.3 互相怪
      [2.65,{...H('M',{x:30,r:20,j:.5}),...H('R',{x:-10,r:-12})}],[2.85,{...H('R',{x:-30,r:-20,j:.4}),...H('L',{x:20,r:14})}],[3.05,{...H('L',{x:24,r:18,j:.3}),...H('M',{x:-26,r:-18,j:.5})}],
      [3.28,{...H('L',{x:-8,r:-8,look:0}),...H('M',{x:8,r:8}),...H('R',{x:0,r:0,look:0})}],
      // 3.5～4.4 脖子打結：左頭跑到右邊、右頭跑到左邊
      [3.55,{...H3({x:0,r:0,j:0})}],[3.95,{...H('L',{x:180,y:-14,r:20}),...H('R',{x:-180,y:-14,r:-20}),...H('M',{y:30}),Lb:40,Rb:40}],
      [4.4,{hop:0,r:0}],[4.58,{hop:36,r:-14}],[4.8,{...H3({x:0,y:0,r:0}),Lb:0,Rb:0,hop:20,r:10}],[4.98,{hop:0,r:0,sq:.9}],[5.15,{sq:1}],
      // 5.3 三顆頭「哼！」各自把頭扭開 → 5.85 肚子咕嚕一聲，三顆頭一起低頭看肚子、整隻跳一下
      [5.3,{...H3({x:0,r:0,y:0})}],[5.5,{...H('L',{x:-40,r:-36,y:-8}),...H('R',{x:40,r:36,y:-8}),...H('M',{y:-26,up:-8})}],[5.75,{...H('M',{y:-22})}],
      [5.88,{...H3({x:0,r:0,y:34,up:10}),sq:.94,hop:0}],[6.02,{hop:12,sq:1.04}],[6.2,{...H3({y:0,up:0}),hop:0,sq:1}]])
    // 撲過去撞在一起：0～.4 秒從後拉的位置撲到包子上方，.62 秒彈回來
    const lunge=e(0,.4)*(1-e(.4,.22))
    aim(D,'L',[hit[0]-70,hit[1]+16],lunge,'head')
    aim(D,'M',[hit[0],hit[1]-26],lunge,'head')
    aim(D,'R',[hit[0]+70,hit[1]+16],lunge,'head')
    const squash=a(.36,.2)
    D.Ls+=-.12*squash;D.Ms+=-.12*squash;D.Rs+=-.12*squash
    D.Lj+=.7*(1-e(.36,.05));D.Mj+=.7*(1-e(.36,.05));D.Rj+=.8*(1-e(.36,.05))
    // 老大鑽到地上聞（鼻子貼地左右掃）
    const dive=e(1.38,.3)*(1-e(2.3,.25))
    aim(D,'M',[392+34*sin(t*9),366],dive,'head')
    D.Mr+=26*dive;D.Mj+=.3*dive
    // 愛吃的頭咬起愛睡的那隻長耳朵：耳朵飛起來，嘴跟著耳朵尖
    const lift=e(1.85,.18)*(1-e(2.3,.15))
    D.Lear+=1.1*lift
    {const up=Math.max(0,D.Lear), a=-6-130*up
      const [ex,ey]=rot(-4,60,a)
      aim(D,'R',hpt(D,'L',40+ex,-26+ey),lift)}
    D.Rj+=.4*lift
    const dizzy=t>.42&&t<1.1
    const blame=t>2.6&&t<3.3
    const F=faces({
      L:hf(t<.38?'wide':dizzy?'dizzy':t>3.5&&t<4.9?'cross':t>1.85&&t<2.35?'squeeze':t>1.1&&t<1.5?'wide':blame?'mad':t>5.85?'wide':t>5.35?'shut':'half',t>5.85?'o':blame||t>5.3?'frown':t>1.85&&t<2.35?'wavy':t>1.1&&t<1.5?'o':'smile'),
      M:hf(t<.38?'open':dizzy?'dizzy':t>3.5&&t<4.9?'cross':t>1.1&&t<1.5?'wide':blame?'mad':t>5.85?'wide':t>5.35?'shut':'open',t>5.85?'o':blame?'open':t>5.3?'frown':t>1.1&&t<1.5?'o':'flat'),
      R:hf(t<.38?'wide':dizzy?'dizzy':t>3.5&&t<4.9?'cross':t>1.1&&t<1.5?'wide':blame?'mad':t>5.85?'wide':t>5.35?'shut':'open',t>5.85?'o':t>5.3?'frown':t>1.85&&t<2.35?'open':t>1.1&&t<1.5?'o':'tongue')})
    const MF=mf(t<.4?'o':t<1.6?'shock':t<3.6?'o':t<4.4?'frown':'o',t>1.3&&t<1.55?'dizzy':t<1.3?'wide':'open')
    const [mnx,mny]=noseOf(D,'M')
    return {D,F,M,MF,nest:'egg',held:fly<1?<At x={bunAt[0]} y={bunAt[1]} r={fly*360} s={1.15}><Bun t={t}/></At>:null,front:<>
      <Pop x={hit[0]} y={hit[1]-10} k={k(.38,.4)}/>
      {dizzy&&HEADS.map(h=>{const [x,y]=headOf(D,h);return <Dizzy key={h} x={x} y={y-56} t={t} s={.9}/>})}
      {t>1.12&&t<1.45&&HEADS.map(h=>{const [x,y]=headOf(D,h);return <Ask key={h} x={x+40} y={y-74}/>})}
      {dive>.6&&seq(3).map(i=>{const g=(t*2.4+i*.33)%1;return <circle key={i} cx={mnx-30+60*((i*37)%3)/2} cy={mny+20-30*g} r={5+4*g} fill="none" stroke="#c4a46a" strokeWidth="3" opacity={1-g}/>})}
      {t>4.5&&t<5.2&&<Spark x={D.x} y={D.y-300} s={1.4*a(4.5,.7)}/>}
      <Rumble x={bellyAt(D)[0]} y={bellyAt(D)[1]} k={k(5.82,.38)} s={1.1}/>
    </>}
  }
  case 'sneak:蛙':{
    // 蛙從右邊跳來 → 愛吃的頭偷看老大一眼，一口吞了 → 一團滑下右邊脖子 → 在肚子裡跳 → 滑上中間脖子 → 撐開老大的嘴，蛙坐在嘴裡 → 跳回河裡
    const FROG:P=[618,368]
    const hop1=k(0,.4), hop2=k(.45,.4)
    const frogAt=t<.4?toss(hop1,[860,FROG[1]],[730,FROG[1]],70):toss(hop2,[730,FROG[1]],FROG,60)
    const D=track(t,{...D0},[
      [0,{}],[.5,{...H('R',{r:14,look:5,up:-6,tg:.6})}],[1.0,{...H('R',{tg:1.2})}],
      [1.25,{...H('R',{look:-7,r:-6})}],[1.55,{...H('R',{look:5,r:10})}],[1.8,{...H('R',{x:-12,y:-24,r:-6})}],
      [2.05,{...H('R',{puff:0})}],[2.3,{...H('R',{x:0,y:0,r:-14,puff:.8,tg:0,look:0,up:0})}],[2.42,{...H('R',{puff:0,r:-18})}],[2.85,{...H('R',{r:0})}],
      [2.85,{sq:1,hop:0}],[2.93,{sq:.92,hop:12}],[3.0,{sq:1.05,hop:0}],[3.07,{sq:.94,hop:10}],[3.14,{sq:1,hop:0}],
      [3.15,{...H('M',{up:-8})}],[3.4,{...H('M',{puff:.9})}],
      [3.5,{...H('M',{puff:0,j:1.7,ear:.7,up:-8,look:-3})}],[4.3,{...H('M',{j:1.7})}],
      [4.42,{...H('M',{j:.2,ear:0,up:0,look:0,r:0})}],[4.65,{...H('M',{r:14,tg:1})}],[4.85,{...H('M',{r:-14})}],[5.05,{...H('M',{r:12})}],[5.25,{...H('M',{r:0,tg:0})}],
      [3.6,{...H('R',{r:0,look:0})}],[3.9,{...H('R',{r:-10,up:8,look:4})}],[5.3,{...H('R',{r:-10})}],
      [5.6,{...H('M',{x:44,r:26}),brow:1,...H('R',{r:-16,x:6})}],[6.4,{...H('M',{x:52,r:30})}],[6.65,{...H('R',{r:6,y:6})}],
      [6.9,{...H('M',{j:.6})}],[7.1,{...H('M',{j:0})}],[7.5,{...H('M',{x:0,r:0}),...H('R',{x:0,r:0,y:0,up:0,look:0})}],[8,{}]])
    // 2.05 秒一口咬下去；吞的時候脖子拉長，看得到一團滑下去；跑上中間脖子時換老大的脖子拉長
    const strike=e(1.85,.2)*(1-e(2.08,.3))
    aim(D,'R',[FROG[0],FROG[1]-8],strike)
    D.Rj+=1.0*(e(1.6,.25)-e(2.0,.06))
    rise(D,'R',e(2.1,.25)*(1-e(2.85,.3)))
    rise(D,'M',e(3.0,.2)*(1-e(3.6,.4)),-50)
    const lumps=[...along(t,2.4,2.8,'R',true,30,'frog'),
      ...inside(t,2.8,2.92,[.35,-.45],[.25,.05],46,'frog'),...inside(t,2.92,3.0,[.25,.05],[-.3,.1],46,'frog'),...inside(t,3.0,3.08,[-.3,.1],[.05,.25],46,'frog'),...inside(t,3.08,3.16,[.05,.25],[0,-.6],46,'frog'),
      ...along(t,3.16,3.5,'M',false,30,'frog')]
    const inMouth=t>3.5&&t<4.38
    const out=k(4.38,.85)
    const [mx,my]=mouthOf(D,'M')
    const frogOut=toss(out,[mx,my],[150,326],150)
    const F=faces({
      L:hf('shut','smile'),
      M:hf(t<3.1?'open':t<3.5?'wide':inMouth?'cross':t<5.3?'squeeze':'mad',t<3.3?'flat':t<4.4?'open':t<5.3?'wavy':'frown'),
      R:hf(t<1.2?'wide':t<1.5?'open':t<1.85?'wide':t<2.1?'squeeze':t<2.85?'happy':t<3.6?'wide':t<6.5?'happy':'open',t<1.6?'tongue':t<2.1?'open':t<2.4?'chew':t<3.6?'smile':t<6.5?'whistle':'grin')})
    const MF=mf(t<1?'smile':t<3.5?'o':t<5.2?'laugh':'smile',inMouth?'happy':t<2?'open':'wide')
    const Mm=track(t,{...M0,x:HOME},[[0,{look:6}],[.5,{hr:8}],[3.4,{hr:0}],[3.6,{hop:14}],[3.8,{hop:0}],[4.1,{hop:10}],[4.3,{hop:0}],[5.2,{hop:0}],[5.3,{hop:20,sq:1.1}],[5.45,{hop:0,sq:1}],[6,{hr:-10}],[8,{hr:0}]])
    return {D,F,M:Mm,MF,nest:'egg',lumps,front:<>
      {t<2.05&&<At x={frogAt[0]} y={frogAt[1]} s={1.35} w={-1}><Frog t={t} leap={t<.85?1:0} blink={t>1.3&&t<1.4?1:0}/></At>}
      {inMouth&&<At x={mx} y={my-4} s={.95+.08*abs(sin(t*9))}><Frog t={t} croak={abs(sin(t*7))}/></At>}
      {out>0&&out<1&&<At x={frogOut[0]} y={frogOut[1]} s={1.1} r={-out*30}><Frog t={t} leap={1}/></At>}
      {t>2.85&&t<3.16&&<g>{sides.map(s2=><Bark key={s2} x={bellyAt(D)[0]} y={bellyAt(D)[1]+10} k={(t-2.85)/.31} dir={s2} s={1.3}/>)}</g>}
      <Puff x={150} y={326} k={k(5.22,.5)} s={.55} color="#bfeaff" edge="#5ec4f2"/>
    </>}
  }
  case 'sneak:蛋':{
    // 愛吃的頭看到樹上的蛋 → 脖子偷偷伸上去叼走 → 吞下去 → 蛋在肚子裡裂開 → 小鳥順著左邊脖子爬上去 → 從睡著的愛睡的頭嘴裡冒出來 → 啄鼻子 → 飛回窩
    const D=track(t,{...D0},[
      [0,{}],[.5,{...H('R',{r:14,up:10,look:4,tg:.8})}],[1.0,{...H('R',{tg:1.3})}],
      [1.3,{...H('R',{look:-7})}],[1.6,{...H('R',{look:5})}],
      [2.1,{}],[2.35,{...H('R',{r:-10,puff:.7,tg:0,up:0})}],[2.45,{...H('R',{r:-18,puff:0})}],[2.85,{...H('R',{r:0})}],
      [2.82,{sq:1}],[2.92,{sq:.94}],[3.02,{sq:1.03}],[3.12,{sq:1}],
      [3.25,{...H('L',{up:0})}],[3.45,{...H('L',{puff:.8})}],[3.58,{...H('L',{puff:0,j:1.3,r:-8})}],
      [4.25,{...H('L',{j:1.3})}],[4.4,{...H('L',{j:.2,r:10,ear:.8})}],[4.7,{...H('L',{r:-4,ear:0})}],[5.0,{...H('L',{r:-10,j:0})}],
      [3.6,{...H('R',{r:-10,up:8})}],[5.4,{...H('R',{r:-10})}],
      [5.7,{...H('M',{x:40,r:26}),brow:1,...H('R',{r:-16,x:6})}],[6.6,{...H('M',{x:48,r:30})}],[6.9,{...H('R',{r:8,y:6})}],[7.5,{...H('M',{x:0,r:0}),...H('R',{x:0,r:0,y:0,up:0,look:0})}],[8,{}]])
    // 1.0～2.05 秒脖子慢慢伸上去，2.05 秒叼到；吞的時候右邊脖子拉長，跑上來時左邊脖子拉長
    // 1.85 秒先停在窩的左下方（看得到蛋，部件落在蛋上），1.9～2.05 秒一口叼過去
    const reach=e(1.0,.85)*(1-e(2.1,.3)), snap=e(1.88,.17)*(1-e(2.1,.3))
    aim(D,'R',[NEST[0]-78,NEST[1]+50],reach)
    aim(D,'R',[NEST[0],NEST[1]-8],snap)
    D.Rj+=.9*(e(1.75,.25)-e(2.0,.06))
    rise(D,'R',e(2.2,.2)*(1-e(2.85,.3)))
    rise(D,'L',e(3.05,.2)*(1-e(3.7,.4)),-56)
    const lumps=[...along(t,2.42,2.82,'R',true,28,'egg'),
      ...inside(t,2.82,3.1,[.35,-.45],[-.05,.1],44,'egg',k(2.92,.12)),...inside(t,3.1,3.18,[-.05,.1],[-.35,-.55],42,'egg',1),
      ...along(t,3.18,3.58,'L',false,28,'egg',1)]
    const inMouth=t>3.58&&t<4.6
    const [mx,my]=mouthOf(D,'L')
    const flyK=k(4.6,1.0)
    const birdAt=toss(smooth(flyK),[mx,my-10],[NEST[0],NEST[1]-16],120)
    const peck=t>4.15&&t<4.45
    const F=faces({
      L:hf(t>4.35&&t<4.75?'wide':'shut',t<3.45?'o':t<4.4?'open':t<4.75?'o':'smile'),
      M:hf(t<5.6?'open':'mad',t<5.6?'flat':'frown'),
      R:hf(t<1.25?'wide':t<1.55?'open':t<2.1?'wide':t<2.85?'happy':t<3.6?'wide':t<6.8?'happy':'open',t<1.75?'tongue':t<2.05?'open':t<2.4?'chew':t<3.6?'smile':t<6.8?'whistle':'grin')})
    const MF=mf(t<2?'smile':t<3.5?'o':t<5.6?'laugh':'grin',t>3.6&&t<5.6?'happy':'open')
    const Mm=track(t,{...M0,x:HOME},[[0,{}],[1,{hr:10,look:6}],[2.2,{hr:8}],[3.5,{hr:-6,look:-4}],[4.2,{hop:0}],[4.35,{hop:14}],[4.5,{hop:0}],[5.6,{hr:10,look:6,aL:20,aR:20}],[5.8,{aL:150,aR:150,eL:20,eR:20}],[6,{aL:110,aR:110}],[6.2,{aL:150,aR:150}],[6.4,{aL:20,aR:20,eL:0,eR:0}],[8,{hr:0,look:0}]])
    // 小鳥飛回窩：坐進下半個蛋殼、把上半拉下來蓋住自己 → 縫裡露出眼睛眨一下 → 裂縫不見，又是一顆蛋（之後每一段窩裡都是蛋）
    const hatch:Hatch={rise:e(5.7,.25),bird:t<6.3?1-.75*e(5.95,.25):0,lift:Math.max(1-e(6.15,.25),.55*(e(6.7,.15)-e(7.25,.1))),
      crack:1-e(7.45,.4),eyes:e(6.75,.1)*(1-e(7.25,.08)),blink:t>6.98&&t<7.08?1:0,wob:12*sin(t*30)*(a(6.4,.25)+a(7.33,.2))}
    return {D,F,M:Mm,MF,nest:t<2.05?'egg':flyK<1?'none':t<7.9?'hatch':'egg',hatch,lumps,front:<>
      {t>.6&&t<3.5&&<Snore x={mx-10} y={my-20} t={t} s={.9}/>}
      {inMouth&&<At x={mx} y={my-8+(peck?-14*abs(sin(t*30)):0)} s={1.15} r={peck?-14:6*sin(t*8)}><Bird t={t} flap={.3}/></At>}
      {flyK>0&&flyK<1&&<At x={birdAt[0]} y={birdAt[1]} s={1}><Bird t={t}/></At>}
      {t>2.92&&t<3.1&&<Spark x={bellyAt(D)[0]-10} y={bellyAt(D)[1]-10} s={.6}/>}
      {t>4.3&&t<4.6&&<Spark x={mx-30} y={my-44} s={.7}/>}
    </>}
  }
  case 'boss':{
    // 老大把頭伸得高高的 → 左撞一下、右撞一下 → 抬頭挺胸 → 大叫，結果只吱一聲 → 兩邊偷笑，老大臉紅 → 吸飽氣大叫 → 老鼠跌坐，敬禮
    const D=track(t,{...D0},[
      [0,{}],[.4,{...H('M',{y:-46,ear:.8}),brow:1}],
      [.55,{...H('M',{x:-50,y:-30,r:-24})}],[.68,{...H('L',{x:-46,y:6,r:-30})}],[.8,{...H('M',{x:0,y:-40,r:0})}],
      [.95,{...H('M',{x:50,y:-30,r:24})}],[1.08,{...H('R',{x:46,y:6,r:30})}],[1.25,{...H('M',{x:0,y:-46,r:0})}],
      [1.45,{...H('L',{x:-14,y:0,r:10}),...H('R',{x:14,y:0,r:-10})}],[1.7,{...H('L',{x:0,r:0}),...H('R',{x:0,r:0})}],
      [1.9,{...H('M',{y:-56,r:-14}),r:-4}],[2.3,{...H('M',{y:-58,r:-16})}],
      [2.45,{...H('M',{j:.35,y:-50,r:0})}],[2.6,{...H('M',{j:.1})}],
      [2.7,{...H('L',{y:8,r:10}),...H('R',{y:8,r:-10})}],[2.85,{...H('L',{y:-6}),...H('R',{y:-6})}],[3.0,{...H('L',{y:8}),...H('R',{y:8})}],[3.15,{...H('L',{y:-6}),...H('R',{y:-6})}],[3.3,{...H('L',{y:6,r:6}),...H('R',{y:6,r:-6})}],
      [2.9,{...H('M',{red:.9,y:-40,ear:-.5})}],[3.4,{...H('M',{red:.9})}],
      [3.5,{...H('M',{puff:0,y:-40,red:.6})}],[3.95,{...H('M',{puff:1,y:-60,r:-14,red:.2,ear:0}),r:-6}],
      [4.05,{...H('M',{puff:0,j:1.5,y:-30,x:-24,r:8,red:0,ear:-.6}),r:4,...H('L',{x:-30,y:-6,r:-20,ear:1}),...H('R',{x:30,y:-6,r:20,ear:1})}],
      [4.6,{...H('M',{j:1.4})}],[4.8,{...H('M',{j:0,x:0,y:-40,r:-10,ear:.6}),r:0,...H('L',{x:0,y:0,r:0,ear:0}),...H('R',{x:0,y:0,r:0,ear:0})}],
      [5.2,{...H('L',{r:16,y:4}),...H('R',{r:-16,y:4})}],[5.4,{...H('L',{y:16,r:4}),...H('R',{y:16,r:-4})}],[5.6,{...H('L',{y:0}),...H('R',{y:0})}],[5.8,{...H('L',{y:16}),...H('R',{y:16})}],[6.0,{...H('L',{y:0}),...H('R',{y:0})}],
      [6.2,{...H('M',{y:-30,r:-8})}]])
    const F=faces({
      L:hf(t>.6&&t<1.5?'squeeze':t>2.65&&t<3.4?'happy':t>4&&t<4.8?'squeeze':t>5.1?'open':'half',t>2.65&&t<3.4?'grin':t>4&&t<4.8?'o':'smile'),
      M:hf(t>1.85&&t<2.42?'happy':t>2.9&&t<4.05?'squeeze':t>4.8?'happy':'mad',t>2.42&&t<2.62?'o':t>2.62&&t<3.5?'wavy':t>4.8?'grin':'flat'),
      R:hf(t>1.0&&t<1.5?'squeeze':t>2.65&&t<3.4?'happy':t>4&&t<4.8?'squeeze':t>5.1?'wide':'open',t>2.65&&t<3.4?'grin':'tongue')})
    const M=track(t,{...M0,x:HOME},[[0,{}],[4.05,{sit:0,r:0,ear:0}],[4.15,{sit:1,r:-12,ear:-30,hop:0}],[4.6,{r:-6}],[4.9,{sit:0,r:0,ear:0}],[5.1,{aR:150,eR:60,hr:-4}],[6.2,{aR:150,eR:60}]])
    const MF=mf(t<2.4?'o':t<3.4?'laugh':t<4.05?'o':t<4.9?'shock':'grin',t>2.6&&t<3.4?'happy':t>4.05&&t<4.6?'squeeze':'open')
    const [mx,my]=mouthOf(D,'M')
    return {D,F,M,MF,nest:'egg',front:<>
      <Pop x={headOf(D,'L')[0]+30} y={headOf(D,'L')[1]-10} k={k(.62,.35)}/>
      <Pop x={headOf(D,'R')[0]-30} y={headOf(D,'R')[1]-10} k={k(1.02,.35)}/>
      {t>2.45&&t<2.9&&<At x={mx-34} y={my-10} s={.5}><circle r="10" fill="#fff" stroke={ink} strokeWidth="5"/></At>}
      <Bark x={mx} y={my} k={k(4.05,.55)} dir={-1} s={1.8}/>
      <Bark x={mx} y={my} k={k(4.05,.55)} dir={1} s={1.8}/>
    </>}
  }
  case 'big':{
    // 老大轉向老鼠說話，嘴越張越大 → 張到比頭還大 → 用鼻子畫一個大大的圓 → 愛睡的頭打哈欠被老大撞一下 → 老鼠敬禮，跑到河邊對外面喊
    const loop:Keys<DP>=[[2.05,{...H('M',{x:-60,y:-60})}],[2.35,{...H('M',{x:0,y:-90})}],[2.65,{...H('M',{x:60,y:-60})}],[2.95,{...H('M',{x:60,y:20})}],[3.25,{...H('M',{x:0,y:40})}],[3.5,{...H('M',{x:-50,y:-10})}]]
    const D=track(t,{...D0},[
      [0,{...H('M',{y:-30,r:-8})}],[.45,{...H('M',{x:-40,y:-10,r:-14,j:.6})}],[.9,{...H('M',{j:1.1})}],
      [1.35,{...H('M',{j:2.4,s:1.14,y:-20}),...H('L',{x:-14,r:-14}),...H('R',{x:14,r:14})}],[1.8,{...H('M',{j:2.4,s:1.14})}],
      [2.05,{...H('M',{j:.3,s:1,x:-60,y:-60})}],...loop.slice(1),
      [3.3,{...H('L',{x:0,r:0})}],[3.55,{...H('L',{j:1.3,y:-16,r:-10}),...H('R',{x:0,r:0})}],[3.85,{...H('L',{j:1.3})}],
      [3.95,{...H('M',{x:-40,y:0,r:-24,j:.4})}],[4.05,{...H('L',{j:0,x:-30,y:10,r:-30})}],[4.3,{...H('M',{x:0,y:-20,r:0,j:0}),...H('L',{x:0,y:0,r:0})}],
      // 4.6 兩邊點頭說好 → 5.05 老大挺胸一跳 → 5.7 三顆頭一起看老鼠跑去河邊
      [4.6,{...H('R',{y:-22,r:14,tg:1}),...H('L',{y:-16,r:-10})}],[4.85,{...H('R',{y:0,r:0}),...H('L',{y:0,r:0})}],
      [5.05,{hop:18,sq:1.05,...H('M',{y:-46,look:-6,ear:.6}),brow:1}],[5.25,{hop:0,sq:.93}],[5.42,{sq:1}],
      [5.75,{...H3({look:-8}),...H('L',{x:-20,r:-12}),...H('R',{x:-10,r:-6}),...H('M',{y:-30,ear:0})}],[6.2,{...H('M',{y:-34})}]])
    const F=faces({
      L:hf(t>3.45&&t<3.95?'shut':t>3.95&&t<4.5?'dizzy':t>1.3&&t<2?'wide':'half',t>4.5?'o':'smile'),
      M:hf(t<1.3?'mad':t<1.95?'squeeze':t<3.5?'open':t<4.3?'mad':'open',t<2?'open':t<3.95?'flat':t<4.3?'frown':'flat'),
      R:hf(t>1.3&&t<2?'wide':'open','tongue')})
    const Mm=track(t,{...M0,x:HOME},[[0,{aR:150,eR:60}],[.4,{aR:20,eR:0,look:6}],[1.3,{ear:-30,flat:.15}],[1.9,{ear:0,flat:0}],
      [2.0,{hr:-8}],[2.35,{hr:0,look:0}],[2.65,{hr:8}],[3.25,{hr:0}],
      [4.4,{aR:150,eR:60}],[4.6,{aR:20,eR:0,w:1}],[4.66,{w:-1,run:1}],[5.3,{x:LEFT,run:1}],[5.4,{run:0}],
      [5.6,{aL:150,eL:40,aR:150,eR:40,hr:-10}],[5.9,{hr:-14}],[6.2,{hr:-10}]])
    const MF=mf(t<1.3?'smile':t<2?'shock':t<4.4?'o':t<5.5?'grin':'laugh',t<1.3?'open':t<2?'wide':'open')
    const [nx,ny]=noseOf(D,'M')
    const trail=t>2.0&&t<3.9
    return {D,F,M:Mm,MF,nest:'egg',front:<>
      {trail&&<path d={seq(24).map(i=>{const tt=Math.max(2.05,t-i*.05);const p=noseOf(track(tt,{...D0},loop),'M');return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}).join('')}
        stroke="#ffffff" strokeWidth="9" fill="none" strokeLinecap="round" opacity={.85*(1-k(3.5,.4))} strokeDasharray="2 16"/>}
      {t>2&&t<3.6&&<Spark x={nx} y={ny-10} s={.5}/>}
      <Bark x={mouthOf(D,'M')[0]} y={mouthOf(D,'M')[1]} k={k(.45,.5)} dir={-1}/>
      {t>5.6&&<Bark x={hands(Mm)[0]} y={hands(Mm)[1]} k={(t-5.6)%.5/.5} dir={-1} s={.8}/>}
    </>}
  }
  case 'biggest:象':{
    // 好大的象走進來（比三頭犬的身體還高），老鼠跳起來騎到象背上 → 老大的頭變大、嘴張到最大，把象吸進嘴裡 → 好大一團滑下中間脖子 →
    // 肚子撐成超大的象形狀，兩邊撐出象耳朵，項圈快繃斷，肚子頂到大樹、樹晃、葉子掉、窩裡的蛋晃 → 滑上右邊脖子 →
    // 從愛吃的頭嘴裡走出來（愛吃的頭趕快把頭抬開）→ 噴老大一臉水，走掉
    const ES=1.5                       // 象的大小
    const ELE:P=[200,412-79*ES]        // 腳踩在地上
    const OUT:P=[650,412-79*ES]        // 走出來站的地方（狗的右邊）
    const walkIn=e(0,.95)
    const eleX=lerp(-220,ELE[0],walkIn)
    const D=track(t,{...D0},[
      [0,{...H('M',{y:-24,look:-8})}],[1.0,{...H('M',{look:-8,up:-4})}],[.55,{...H('L',{x:0,y:0,r:0})}],[.9,{...H('L',{x:56,y:44,r:30,ear:.8})}],[1.2,{...H('R',{r:14}),...H('L',{ear:0})}],[1.4,{...H('R',{r:-14})}],[1.6,{...H('R',{r:14})}],
      [1.5,{...H('M',{s:1})}],[1.85,{...H('M',{s:1.6})}],[2.1,{...H('M',{s:1.6,puff:1})}],[2.3,{...H('M',{s:1.1,puff:.3,r:-10})}],[2.5,{...H('M',{s:1,puff:0,r:0,y:0})}],
      [2.45,{...H('L',{x:56,y:44,r:30})}],[2.65,{...H('L',{x:0,r:0,y:0})}],
      // 2.62～3.0 肚子撐到最大，整隻被推得往右滑，頂到樹
      [2.62,{belly:1,sq:1,x:450,strain:0}],[2.82,{belly:2.24,sq:.9,x:505,strain:1}],[2.95,{sq:.99}],[3.05,{belly:2.2,sq:.97,x:505,strain:1}],[3.25,{belly:1.2,x:470,strain:.2}],[3.45,{belly:1,x:450,strain:0}],
      [2.62,{...H3({ear:0})}],[2.82,{...H3({ear:1.2})}],[3.2,{...H3({ear:0})}],
      // 象從愛吃的頭嘴裡出來：頭先往上撐開，出來以後趕快抬高、往右閃開
      [3.05,{...H('R',{up:-8,r:0})}],[3.35,{...H('R',{puff:.9})}],[3.48,{...H('R',{puff:0,j:3,s:1.2,r:16})}],
      [4.2,{...H('R',{j:3,s:1.2})}],[4.4,{...H('R',{j:.4,s:1,r:-20,tg:1.4,x:-60,y:-70})}],[5.2,{...H('R',{x:-60,y:-70})}],[5.6,{...H('R',{j:.3,r:0,tg:.6,x:0,y:0})}],
      [4.6,{...H('M',{r:-8})}],[4.75,{...H('M',{r:10,ear:-.6})}],[5.2,{...H('M',{r:0,ear:0})}],[5.7,{...H('M',{r:12})}],[5.9,{...H('M',{r:-12})}],[6.1,{...H('M',{r:8})}],[6.3,{...H('M',{r:0})}],
      // 6.5～7.3 兩邊的頭輪流對濕答答的老大叫（都是你啦！），老大縮成一團
      [6.5,{...H('L',{r:0,x:0,j:0}),...H('R',{r:0,x:0,j:0,tg:0}),...H('M',{s:1,ear:0})}],
      [6.62,{...H('L',{r:26,x:34,y:-10,j:1.3}),...H('M',{s:.88,ear:-.8,y:10})}],[6.8,{...H('L',{r:6,x:6,y:0,j:.2})}],
      [6.87,{...H('R',{r:-26,x:-34,y:-10,j:1.3})}],[7.05,{...H('R',{r:-6,x:-6,y:0,j:.2})}],
      [7.12,{...H('L',{r:26,x:34,y:-10,j:1.3}),...H('R',{r:-26,x:-34,y:-10,j:1.3})}],[7.35,{...H('L',{r:0,x:0,y:0,j:0}),...H('R',{r:0,x:0,y:0,j:0})}],
      [7.5,{...H('M',{s:1,ear:0,y:0})}],[7.75,{...H('M',{y:-24,look:-8})}],[8,{...H('M',{y:-24,look:-8})}]])
    // 1.6～2.05：老大的頭（變大）到象的上方，嘴張到最大，象被吸上去
    const over=e(1.45,.4)*(1-e(2.12,.35))
    aim(D,'M',[ELE[0]+125,ELE[1]-140],over)
    D.Mj+=3.0*(e(1.45,.4)-e(2.02,.08))
    rise(D,'M',e(2.2,.15)*(1-e(2.66,.25)),-46)
    rise(D,'R',e(2.95,.15)*(1-e(3.5,.3)),-54)
    const suck=k(1.86,.19)
    const lumps=[...along(t,2.25,2.65,'M',true,56,'ele'),
      ...inside(t,2.65,3.05,[0,-.5],[0,.12],96,'ele'),...inside(t,3.05,3.12,[0,.12],[.35,-.55],60,'ele'),
      ...along(t,3.12,3.48,'R',false,56,'ele')]
    // 頂到樹：樹晃、葉子掉、窩裡的蛋跟著晃
    const bump=e(2.78,.08)*(1-e(3.1,.25))
    const treeShake=bump*7*sin(t*38)
    const outK=k(3.5,.9)
    const [rmx,rmy]=mouthOf(D,'R')
    const exitPath=toss(smooth(outK),[rmx,rmy],OUT,40)
    const sprayK=k(4.7,.55)
    const gone=k(5.4,1.1)
    const [mmx,mmy]=mouthOf(D,'M')
    const F=faces({
      L:hf(t>.8&&t<1.4?'wide':t>1.4&&t<2.6?'squeeze':t>2.62&&t<3.1?'wide':t>6.5&&t<7.4?'mad':'half',t>.8&&t<2.6||t>2.62&&t<3.1?'o':t>6.5&&t<7.4?'open':'smile'),
      M:hf(t<1.45?'happy':t<2.1?'squeeze':t<2.62?'happy':t<3.1?'wide':t<4.6?'open':t<5.3?'squeeze':t<6.5?'cross':t<7.4?'squeeze':'open',t<1.45?'open':t<2.5?'chew':t<4.6?'smile':t<5.3?'wavy':'frown'),
      R:hf(t>1.1&&t<1.7?'wide':t<3.0?'open':t<3.45?'wide':t<4.4?'squeeze':t<5.4?'dizzy':t>6.5&&t<7.4?'mad':'open',t<3.4?'tongue':t<5.4||t>6.5&&t<7.4?'open':'tongue')})
    // 老鼠：.42 跳起來 → .95 象剛好走到，落在象背上，兩手舉高騎象 → 1.95 象被吸走，老鼠掉下來 → 2.3 屁股著地、頭昏 → 走回河邊
    const Mt=track(t,{...M0,x:LEFT,w:-1},[[0,{aL:150,eL:40,aR:150,eR:40,hr:-10}],[.2,{aL:20,eL:0,aR:20,eR:0,w:-1}],[.26,{w:1}],[.32,{sq:.85}],[.45,{sq:1,aL:160,aR:160,eL:0,eR:0}],[.95,{sq:.86}],[1.05,{sq:1}],
      [1.95,{aL:160,aR:160}],[2.1,{aL:150,aR:150,eL:40,eR:40,x:LEFT}],[2.3,{sq:.8,aL:20,aR:20,eL:0,eR:0}],[2.45,{sq:1}],
      [2.95,{run:0,w:1}],[3.0,{w:-1,run:1}],[3.55,{run:1}],[3.6,{run:0,w:1}],
      [3.6,{hr:10}],[4.4,{hop:0}],[4.55,{hop:24,aL:150,aR:150}],[4.75,{hop:0,aL:20,aR:20}],
      [5.6,{aR:160,eR:30}],[5.8,{aR:120}],[6.0,{aR:160}],[6.2,{aR:120}],[6.4,{aR:20,eR:0,hr:0}],
      [7.3,{w:1}],[7.36,{w:-1,aL:20,aR:20}],[7.8,{aL:150,eL:40,aR:150,eR:40,hr:-10}],[8,{}]])
    const jumpK=k(.42,.53), fallK=k(1.95,.35)
    const onBack:P=[ELE[0]+32,ELE[1]-52*ES+6]
    const fallTo:P=[ELE[0]-40,405]
    const pos:P=t<.42?[LEFT,405]:jumpK<1?toss(jumpK,[LEFT,405],onBack,120):t<1.95?[onBack[0],onBack[1]-3*abs(sin(t*9))]:fallK<1?toss(fallK,onBack,fallTo,30):
      [lerp(fallTo[0],LEFT,smooth((t-3.0)/.6)),405]
    const Mm={...Mt,x:pos[0],y:pos[1],r:Mt.r-20*a(.42,.53)+(fallK>0&&fallK<1?-200*fallK:0)}
    const MF=mf(t<.42?'o':t<.95?'shock':t<1.95?'laugh':t<2.3?'shock':t<2.9?'o':t<3.5?'frown':t<5.4?'laugh':'smile',
      t<.95?'wide':t<1.95?'happy':t<2.3?'wide':t<2.9?'dizzy':t>3.6&&t<5.4?'happy':'open')
    const eleIn=t<2.05?(suck>0?toss(suck,ELE,[mmx,mmy],20):[eleX,ELE[1]] as const):null
    const landed=outK>=1
    return {D,F,M:Mm,MF,nest:'egg',nestWob:bump*14*sin(t*30),treeShake,lumps,behind:<>
      {landed&&<At x={lerp(OUT[0],1000,gone)} y={OUT[1]} s={ES} w={t<5.4?1:-1}><Elephant t={t} walk={gone>0?1:.4} trunk={sprayK>0&&sprayK<1?1:0} spray={sprayK}/></At>}
    </>,front:<>
      {eleIn&&<At x={eleIn[0]} y={eleIn[1]} s={ES*(1-.75*suck)} r={-suck*50} w={-1} h={1+.4*suck}><Elephant t={t} walk={walkIn<1?1:.15} trunk={t>1.4?.4+.3*sin(t*6):0}/></At>}
      {outK>0&&!landed&&<At x={exitPath[0]} y={exitPath[1]} s={ES*lerp(.25,1,outK)} r={(1-outK)*-30}><Elephant t={t}/></At>}
      {sprayK>0&&sprayK<1&&<Jet from={[OUT[0]-124*ES,OUT[1]-44*ES]} to={[mmx+20,mmy-30]} h={60} k={sprayK*1.6} tail={Math.max(0,sprayK*1.6-.7)} w={14}/>}
      {t>2.3&&t<2.9&&<Dizzy x={Mm.x} y={Mm.y-130} t={t} s={.6}/>}
      <Puff x={fallTo[0]} y={402} k={k(2.3,.35)} s={.5} color="#fff4d6" edge="#e0c98a"/>
      {(['L','R'] as const).map((h,i)=>{const at=[6.62,6.87][i];const p=mouthOf(D,h);return <g key={h}><Bark x={p[0]} y={p[1]-20} k={clamp((t-at)/.4)} dir={h==='L'?1:-1} s={.8}/>{t>7.12&&<Bark x={p[0]} y={p[1]-20} k={clamp((t-7.12)/.4)} dir={h==='L'?1:-1} s={.8}/>}</g>})}
      {t>5.1&&t<6.5&&seq(4).map(i=>{const g=((t*1.6+i*.25)%1);const [hx,hy]=headOf(D,'M');return <Drop key={i} x={hx-40+i*26} y={hy+10+60*g}/>})}
      <Puff x={OUT[0]} y={400} k={k(4.4,.5)} s={.8} color="#fff4d6" edge="#e0c98a"/>
      <Puff x={ELE[0]} y={400} k={k(.95,.4)} s={.8} color="#fff4d6" edge="#e0c98a"/>
      {t>2.8&&t<4.2&&seq(6).map(i=>{const g=clamp((t-2.8-i*.08)/1.1);const x=660+i*22+18*sin(t*5+i);const y=lerp(90+i*12,395,g);return g>0&&g<1?<ellipse key={i} cx={x} cy={y} rx="9" ry="5" fill={i%2?'#58b36c':'#6cc47a'} stroke="#3f8f55" strokeWidth="3" transform={`rotate(${t*200+i*60} ${x} ${y})`}/>:null})}
    </>}
  }
  case 'biggest:餅':{
    // 好大的餅滾進來，老鼠跳過去 → 老大把兩邊推開，嘴張到最大，一口吸進去 → 圓圓的一團滑下中間脖子 → 肚子變大變圓 → 打嗝，三張嘴一起噴出餅屑 →
    // 口好乾：三顆頭輪流咳餅屑噴對方 → 兩顆頭用耳朵幫愛睡的頭搧風，搧到它睡著 → 老大一頭撞醒它 → 三顆頭一起喘（接 thirsty）
    const CK:P=[300,344]
    const roll=e(0,.95)
    const ckX=lerp(-90,CK[0],roll)
    const D=track(t,{...D0},[
      [0,{...H('M',{y:-24,look:-8})}],[1.0,{...H('M',{look:-8,up:-4,y:-24}),...H3({tg:.6})}],
      [1.25,{...H('L',{x:-30,y:-10,r:-16}),...H('R',{x:30,y:-10,r:16})}],[1.4,{...H('L',{x:-50,r:-30}),...H('R',{x:50,r:30})}],[1.7,{...H('L',{x:-10,r:-10,tg:0}),...H('R',{x:10,r:10,tg:0})}],
      [1.5,{...H('M',{s:1})}],[1.85,{...H('M',{s:1.3})}],[2.1,{...H('M',{s:1.3,puff:1})}],[2.3,{...H('M',{s:1.05,puff:.3,r:-10,tg:0})}],[2.5,{...H('M',{s:1,puff:0,r:0})}],
      [2.78,{belly:1,sq:1}],[2.92,{belly:1.36,sq:.88,hop:0}],[3.08,{sq:1.06,hop:12}],[3.24,{sq:.96,hop:0}],[3.4,{sq:1,belly:1.3}],
      [3.4,{...H('L',{x:0,r:0}),...H('R',{x:0,r:0}),...H('M',{tg:.8})}],[3.75,{...H('M',{tg:0})}],
      [3.85,{...H3({y:0})}],[3.95,{...H3({y:-22,j:.9}),hop:8}],[4.15,{...H3({y:0,j:0}),hop:0}],
      [4.8,{...H3({y:0})}],[4.9,{...H3({y:-18,j:.8}),hop:6}],[5.1,{...H3({y:0,j:0}),hop:0}],
      // 5.3 愛睡咳向老大 → 5.75 老大咳向愛吃 → 6.2 愛吃咳回去
      [5.2,{...H3({x:0,r:0,j:0})}],[5.32,{...H('L',{x:24,r:26,j:1.1,y:-8})}],[5.42,{...H('M',{x:18,r:16,y:-6})}],[5.6,{...H('L',{x:0,r:0,j:.2,y:0})}],
      [5.77,{...H('M',{x:10,r:24,j:1.1,y:-10})}],[5.87,{...H('R',{x:22,r:20,y:-8})}],[6.05,{...H('M',{x:0,r:0,j:.2,y:0})}],
      [6.22,{...H('R',{x:-18,r:-26,j:1.1,y:-10})}],[6.32,{...H('M',{x:-14,r:-14}),...H('L',{x:-14,r:-14})}],[6.5,{...H('R',{x:0,r:0,j:.2,y:0}),...H('M',{x:0,r:0}),...H('L',{x:0,r:0})}],
      // 6.6～7.1 兩顆頭轉向愛睡的頭搧耳朵，它舒服得垂下來睡著
      [6.65,{...H('M',{x:-28,r:-30,y:-10}),...H('R',{x:-56,r:-34,y:-14}),...H('L',{j:.2})}],[7.05,{...H('L',{y:40,r:-22,j:.5})}],
      // 7.2 老大一頭撞醒它
      [7.12,{...H('M',{x:-10,r:-10})}],[7.24,{...H('M',{x:-60,r:-34,y:10}),...H('L',{y:40})}],[7.34,{...H('L',{x:-30,y:-20,r:-24,ear:1})}],
      [7.55,{...H3({x:0,r:0,ear:0}),...H('M',{y:0})}],[7.9,{...H3({j:.4,tg:1.2,y:8})}],[8,{...H3({j:.4,tg:1.2,y:8})}]])
    const over=e(1.45,.4)*(1-e(2.12,.35))
    aim(D,'M',[CK[0]+24,CK[1]-96],over)
    D.Mj+=2.8*(e(1.45,.4)-e(2.02,.08))
    rise(D,'M',e(2.2,.15)*(1-e(2.8,.25)),-46)
    // 搧風：兩顆頭的耳朵一直拍
    const fan=e(6.55,.1)*(1-e(7.1,.1))
    D.Mear+=fan*1.1*sin(t*34);D.Rear+=fan*1.1*sin(t*34+1)
    D.hop+=5*a(7.34,.25)
    const suck=k(1.86,.19)
    const [mmx,mmy]=mouthOf(D,'M')
    const ckAt=suck>0?toss(suck,CK,[mmx,mmy],10):[ckX,CK[1]] as const
    const lumps=[...along(t,2.3,2.78,'M',true,34,'cookie'),...inside(t,2.78,3.1,[0,-.6],[0,.12],52,'cookie')]
    const burp=(t>3.9&&t<4.25)||(t>4.85&&t<5.2)
    const cough=(at:number)=>t>at-.05&&t<at+.25, hit=(at:number)=>t>at+.08&&t<at+.4
    const F=faces({
      L:hf(t>1.25&&t<1.8||burp||cough(5.3)||hit(6.2)?'squeeze':t>6.75&&t<7.24?'shut':t>7.24&&t<7.7?'wide':'half',t>6.75&&t<7.24?'smile':t>5.2?'open':'smile'),
      M:hf(t<1.45?'happy':t<2.1?'squeeze':t<3.4?'happy':burp||hit(5.3)||cough(5.75)||hit(6.2)?'squeeze':t>7.15&&t<7.5?'mad':'open',t<2.05?'open':t<2.6?'chew':t<3.8?'smile':'open'),
      R:hf(t>1.25&&t<1.8||burp||hit(5.75)||cough(6.2)?'squeeze':'open',t>5.2?'open':'tongue')})
    // 咳出來的餅屑飛到對方臉上
    const spit=(at:number,from:HK,to:HK)=>{const kk=k(at,.32);if(kk<=0||kk>=1)return null;const p=mouthOf(D,from),q=headOf(D,to)
      return <g key={'sp'+at}>{seq(6).map(i=>{const r=toss(kk,p,[q[0]+((i*29)%40)-20,q[1]+((i*17)%30)-10],24+i*4);return <circle key={i} cx={r[0]} cy={r[1]} r="5.5" fill="#d9a35b" stroke={ink} strokeWidth="2.5"/>})}</g>}
    const Mm=track(t,{...M0,x:LEFT,w:-1},[[0,{aL:150,eL:40,aR:150,eR:40,hr:-10}],[.25,{aL:20,eL:0,aR:20,eR:0,hop:0}],[.32,{w:1}],[.45,{hop:90,r:-20}],[.8,{hop:0,r:0,sq:.88}],[.95,{sq:1}],
      [1.5,{look:6}],[2.1,{ear:-20,hr:-6}],[2.5,{ear:0,hr:0}],[3.95,{flat:0,r:0}],[4.1,{flat:.2,r:-10}],[4.4,{flat:0,r:0}],[4.95,{r:-8}],[5.3,{r:0}],
      [5.8,{hr:8}],[7.2,{hop:0}],[7.32,{hop:16}],[7.46,{hop:0}],[8,{hr:6}]])
    const MF=mf(t<1?'o':t<2.1?'shock':t<3.9?'grin':t<4.4?'shock':t<5.4?'frown':t<7.2?'smile':'laugh',t<1?'wide':t>3.95&&t<4.4?'squeeze':t>7.2&&t<7.8?'happy':'open')
    return {D,F,M:Mm,MF,nest:'egg',lumps,front:<>
      {t<2.05&&<At x={ckAt[0]} y={ckAt[1]} r={roll*540} s={1-.55*suck} h={1-.3*suck}><Cookie r={56}/></At>}
      <Crumbs x={mmx} y={mmy} k={k(2.05,.6)} s={1.1} n={8}/>
      {HEADS.map(h=><g key={h}><Crumbs x={mouthOf(D,h)[0]} y={mouthOf(D,h)[1]} k={k(3.95,.55)} s={.9}/><Crumbs x={mouthOf(D,h)[0]} y={mouthOf(D,h)[1]} k={k(4.9,.55)} s={.8}/></g>)}
      {spit(5.3,'L','M')}{spit(5.75,'M','R')}{spit(6.2,'R','L')}
      {fan>.3&&(['M','R'] as const).map(h=>{const [hx,hy]=headOf(D,h);return <g key={h} fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity=".9">
        {seq(3).map(i=>{const g=(t*3+i*.33)%1;return <path key={i} d={`M${hx-50-40*g} ${hy-30+i*22}q-14 -6 -28 0`} opacity={1-g}/>})}</g>})}
      {t>6.95&&t<7.24&&<Snore x={mouthOf(D,'L')[0]-6} y={mouthOf(D,'L')[1]-16} t={t} s={.8}/>}
      <Pop x={headOf(D,'L')[0]+20} y={headOf(D,'L')[1]-30} k={k(7.24,.35)}/>
    </>}
  }
  case 'thirsty':{
    // 老大咳出餅屑噴到老鼠 → 三顆頭一起吐舌頭喘 → 看到河，三顆頭一起轉過去、耳朵豎起來 → 整隻往河邊衝 →
    // 圓肚子一絆往前趴，後腳翹在空中踩，三顆頭伸長舌頭也搆不到 → 往後彈回去一屁股坐倒、頭昏 → 喘；愛睡的頭又睡著
    const D=track(t,{...D0,belly:1.3},[
      [0,{...H3({j:.4,tg:1.2,y:8})}],[.25,{...H('M',{y:-10,r:-16,j:.9,x:-16,tg:0})}],[.4,{...H('M',{y:6,r:0,j:.2})}],[.7,{...H('M',{y:-10,r:-16,j:.9})}],[.85,{...H('M',{y:6,r:0,j:.3,x:0})}],
      [1.2,{...H3({tg:1.4})}],
      [1.4,{...H3({look:0,ear:0,y:8})}],[1.6,{...H3({look:-8,ear:1,y:-20}),hop:12}],[1.76,{hop:0}],
      // 1.85～2.45 往左衝
      [1.86,{x:450,run:0,rock:0}],[1.96,{run:1.3,rock:-6}],[2.45,{x:300,run:1.3,rock:-8}],
      // 2.55 絆倒往前趴，3.05 還在空中踩
      [2.58,{r:-34,hop:-16,rock:0,sq:.92}],[3.08,{r:-36,hop:-16,sq:.94}],
      // 3.2 往後彈回去，3.6 一屁股坐倒
      [3.25,{r:0,hop:34,sq:1.05,run:0}],[3.62,{x:450,r:14,hop:0,sq:.84}],[3.82,{r:8,sq:1}],[4.3,{r:0}],
      [3.62,{...H3({ear:-.6,look:0,y:16})}],[4.3,{...H3({ear:0,y:8})}],
      // 4.4 甩頭把頭昏甩掉 → 5.05 兩顆頭望著河、耳朵豎起來 → 5.4 洩氣垂下來
      [4.3,{rock:0}],[4.42,{...H('M',{r:-28}),...H('R',{r:28}),rock:-7}],[4.57,{...H('M',{r:28}),...H('R',{r:-28}),rock:7}],[4.72,{...H('M',{r:-14}),...H('R',{r:14}),rock:-4}],[4.85,{...H('M',{r:0}),...H('R',{r:0}),rock:0}],
      [5.08,{...H('M',{look:-8,ear:.7}),...H('R',{look:-8,ear:.7})}],
      [5.45,{...H('M',{x:0,y:30,r:-10,ear:-.4}),...H('R',{x:0,y:30,r:10,ear:-.4}),...H3({tg:1.8,look:0})}],[6.2,{...H('M',{y:40,r:-14,ear:0}),...H('R',{y:40,r:14,ear:0})}]])
    // 趴下去的時候三顆頭伸長舌頭往河裡搆，差一點點
    const reachK=e(2.5,.2)*(1-e(3.15,.12))
    aim(D,'L',[RIVER[0]+44,RIVER[1]-26],reachK*.9)
    aim(D,'M',[RIVER[0]+84,RIVER[1]-44],reachK*.85)
    aim(D,'R',[RIVER[0]+124,RIVER[1]-34],reachK*.85)
    HEADS.forEach(h=>{D[hk(h,'tg')]+=1.4*reachK;D[hk(h,'j')]+=.5*reachK})
    if(reachK>.6){D.Lx+=3*sin(t*60);D.Mx+=3*sin(t*55);D.Rx+=3*sin(t*50)}
    // 5.0 老大和愛吃的頭再一次把脖子伸向河，還是搆不到，5.4 洩氣
    const again=e(4.95,.2)*(1-e(5.35,.15))
    aim(D,'M',[RIVER[0]+150,RIVER[1]-70],again*.55)
    aim(D,'R',[RIVER[0]+190,RIVER[1]-40],again*.5)
    D.Mtg+=1.2*again;D.Rtg+=1.2*again
    const charge=e(1.45,.2)*(1-e(3.6,.3))
    pant(D,t,clamp((t-.9)/.4)*(1-charge))
    D.Lr+=-8*e(4.6,.6);D.Ly+=20*e(4.6,.6)
    const dizzy=t>3.62&&t<4.3
    const F=faces({
      L:hf(t>1.45&&t<1.9||t>3.2&&t<3.62?'wide':t>1.9&&t<3.2?'squeeze':dizzy?'dizzy':t<4.5?'half':'shut',t>1.45&&t<1.9?'o':t<4.5?'open':'o'),
      M:hf(t<.95?'squeeze':t<1.45?'half':t<1.9||t>3.2&&t<3.62?'wide':t<3.2?'squeeze':dizzy?'dizzy':'half',t>1.45&&t<1.9?'o':'open'),
      R:hf(t<1.45?'open':t<1.9||t>3.2&&t<3.62?'wide':t<3.2?'squeeze':dizzy?'dizzy':'half',t>1.45&&t<1.9?'o':'open')})
    const crumb=(at:number,from:P)=>{const kk=k(at,.5);if(kk<=0||kk>=1)return null;return seq(5).map(i=>{const p=toss(kk,from,[LEFT+i*6-12,300+i*4],60+i*10);return <circle key={at+'c'+i} cx={p[0]} cy={p[1]} r="5" fill="#d9a35b" stroke={ink} strokeWidth="2.5"/>})}
    const mm=mouthOf(D,'M')
    const Mm=track(t,{...M0,x:LEFT},[[0,{hr:6}],[.7,{flat:0}],[.78,{flat:.2,r:-10}],[.95,{flat:0,r:0}],[1.25,{flat:.15,r:-8}],[1.35,{flat:0,r:0}],[1.6,{r:12}],[1.75,{r:-12}],[1.9,{r:10}],[2.05,{r:0}],
      [2.25,{hop:0}],[2.4,{hop:30,aL:150,aR:150,eL:30,eR:30}],[2.6,{hop:0}],[2.9,{aL:20,aR:20,eL:0,eR:0}],
      [3.62,{hop:0}],[3.75,{hop:10}],[3.9,{hop:0}],[4.6,{look:6,hr:10}],[6.2,{}]])
    const MF=mf(t<1.4?'shock':t<2.1?'frown':t<2.3?'o':t<3.6?'shock':t<4.5?'smile':'laugh',t<1.4?'squeeze':t>2.3&&t<3.6?'wide':t>4.6?'happy':'open')
    return {D,F,M:Mm,MF,nest:'egg',front:<>
      {crumb(.25,mm)}{crumb(.7,mm)}
      {t>.78&&t<2.1&&seq(6).map(i=><circle key={i} cx={Mm.x-22+i*9+(t>1.6?4*sin(t*40):0)} cy={Mm.y-70-30*((i*37)%5)/5} r="4" fill="#d9a35b" stroke={ink} strokeWidth="2"/>)}
      {t>1.45&&t<1.9&&HEADS.map(h=>{const [hx,hy]=headOf(D,h);return <Spark key={h} x={hx-30} y={hy-70} s={.7}/>})}
      {t>2.5&&t<3.15&&HEADS.map((h,i)=>{const [hx,hy]=headOf(D,h);const g=(t*2+i*.33)%1;return <Drop key={h} x={hx+40} y={hy-40+30*g} s={.9}/>})}
      {dizzy&&HEADS.map(h=>{const [x,y]=headOf(D,h);return <Dizzy key={h} x={x} y={y-56} t={t} s={.8}/>})}
      {t>4.6&&<Snore x={mouthOf(D,'L')[0]-6} y={mouthOf(D,'L')[1]-18} t={t} s={.85}/>}
      {D.run>.2&&D.hop>=-1&&<Puff x={D.x+40} y={402} k={(t*3)%1} s={.5} color="#fff4d6" edge="#e0c98a"/>}
      <Puff x={D.x-60} y={398} k={k(2.56,.4)} s={.6} color="#fff4d6" edge="#e0c98a"/>
      <Puff x={D.x} y={400} k={k(3.62,.4)} s={.7} color="#fff4d6" edge="#e0c98a"/>
    </>}
  }
  case 'drink':{
    // 愛睡的頭第一次睜大眼、耳朵飛起來 → 把另外兩顆頭撞開（骨牌）→ 脖子一節一節、扭著波浪伸向河，每伸一節就把另外兩顆頭扯歪，兩顆頭拼命往回拉 →
    // 整隻往前傾，舌頭碰到水 → 另外兩顆頭眼睛發亮，也拼命往河邊擠，撞在一起 → 愛睡的頭用耳朵把它們搧回去
    const D=track(t,{...D0,belly:1.3},[
      [0,{...H('M',{y:40,r:-14}),...H('R',{y:40,r:14}),...H3({tg:1.4,j:.4}),...H('L',{r:-8,y:20,j:0,tg:0})}],
      [.28,{...H('L',{y:-36,r:0,ear:1.2,j:.2}),hop:14}],[.5,{hop:0,...H('L',{ear:.3})}],
      [.7,{...H('L',{x:-20,y:-20,r:-14})}],[.88,{...H('L',{x:40,y:-10,r:22}),...H('M',{x:10})}],[1.0,{...H('M',{x:60,y:20,r:26}),...H('R',{x:6})}],[1.12,{...H('R',{x:50,y:30,r:30})}],
      [1.35,{...H('L',{x:0,y:-10,r:0,ear:0})}],[1.6,{...H('M',{x:30,y:24,r:16}),...H('R',{x:30,y:30,r:20})}],
      [3.0,{rock:0,r:0}],[3.5,{rock:-7,r:-6}],[3.9,{rock:-9,r:-7}],[4.2,{rock:-8}],
      // 碰到水以後：另外兩顆頭轉過來、耳朵豎起來（擠過去的動作見下面）
      [4.0,{...H('M',{x:30,y:24,r:16}),...H('R',{x:30,y:30,r:20})}],[4.2,{...H('M',{x:0,y:-10,r:0,ear:1,look:-8}),...H('R',{x:0,y:-10,r:0,ear:1,look:-8})}],
      [5.6,{...H('M',{ear:1}),...H('R',{ear:1})}],[5.75,{...H('M',{ear:-.6,y:10}),...H('R',{ear:-.6,y:10})}],
      [6.2,{...H('M',{j:.6,tg:1.3,x:-10,y:0,ear:0,look:0}),...H('R',{j:.7,tg:1.6,x:-10,y:0,ear:0,look:0})}]])
    // 一節一節伸：1.3～2.95 秒分四下，每一下脖子扭一個波浪
    const steps=[1.3,1.72,2.14,2.56]
    const reach=steps.reduce((s,at)=>s+e(at,.22),0)/steps.length
    aim(D,'L',[RIVER[0]+28,RIVER[1]-34],reach*.98)
    const last=e(3.4,.5)
    aim(D,'L',[RIVER[0]+4,RIVER[1]-14],last)
    D.Lr+=-30*reach;D.Ltg=reach*(.5+1.6*e(2.6,.3)*(1-last*.5));D.Lj=.3+.3*reach
    D.Lb+=46*sin((t-1.3)*16)*e(1.3,.15)*(1-e(2.85,.25))
    // 每伸一節就把另外兩顆頭扯過去，兩顆頭再拼命往回拉
    const pull=steps.reduce((s,at)=>s+a(at,.38),0)
    const back=steps.reduce((s,at)=>s+a(at+.24,.26),0)
    D.Mx+=-40*pull+18*back;D.Mr+=-22*pull+14*back;D.Rx+=-52*pull+22*back;D.Rr+=-28*pull+18*back
    D.rock+=-5*pull+3*back
    // 3.25～3.9 最後一點點：另外兩顆頭往後仰當秤錘，愛睡的頭舌頭伸得長長的
    const lean=e(3.2,.25)*(1-e(3.85,.2))
    D.Mx+=34*lean;D.Mr+=24*lean;D.Rx+=46*lean;D.Rr+=30*lean;D.My+=-16*lean;D.Ry+=-10*lean
    D.Ltg+=1.2*lean
    // 碰到水（3.9）以後：兩顆頭眼睛發亮，兩次往河邊擠（4.3、4.95），撞在一起；5.45 愛睡的頭甩耳朵把它們搧回去
    const shove=e(4.25,.25)*(1-e(4.62,.15))+e(4.85,.22)*(1-e(5.3,.2))
    aim(D,'M',[RIVER[0]+70,RIVER[1]-74],shove*.8)
    aim(D,'R',[RIVER[0]+110,RIVER[1]-60],shove*.75)
    D.Mj+=.6*shove;D.Rj+=.7*shove;D.Mtg+=1.2*shove;D.Rtg+=1.4*shove
    const swat=a(5.4,.3)
    D.Lear+=1.4*swat
    D.Mx+=40*swat;D.Rx+=50*swat;D.Mr+=18*swat;D.Rr+=24*swat
    const strain=t>1.3&&t<3.1||t>3.25&&t<3.85
    const F=faces({
      L:hf(t<.25?'half':t<2.4?'wide':t<3.5?'squeeze':t>5.3&&t<5.7?'mad':'wide',t<.25?'smile':'open'),
      M:hf(t>.95&&t<1.3?'dizzy':strain?'squeeze':t>4.2&&t<5.4?'wide':t>5.4&&t<5.9?'dizzy':t>3.9?'wide':'half',strain?'wavy':'open'),
      R:hf(t>1.05&&t<1.3?'dizzy':strain?'squeeze':t>4.2&&t<5.4?'wide':t>5.4&&t<5.9?'dizzy':t>3.9?'wide':'half',strain?'wavy':'open')})
    const Mm=track(t,{...M0,x:LEFT},[[0,{}],[.3,{hop:18}],[.5,{hop:0}],[1.4,{look:6,hr:8}],[2.4,{hr:12}],[3.5,{hr:8}],[3.95,{hop:0}],[4.1,{hop:14}],[4.25,{hop:0}],
      [4.9,{hr:-8}],[5.05,{hr:8,hop:0}],[5.2,{hop:10}],[5.35,{hop:0}],[6.2,{look:6,hr:6}]])
    const MF=mf(t<.5?'shock':t<2.4?'o':t<3.9?'strain':t<5.4?'grin':'laugh',t<.5?'wide':'open')
    const [mx,my]=mouthOf(D,'L')
    return {D,F,M:Mm,MF,nest:'egg',front:<>
      <Pop x={headOf(D,'L')[0]} y={headOf(D,'L')[1]-40} k={k(.25,.4)}/>
      {steps.map((at,i)=>{const p=neckAt(D,'L',.5);return <Puff key={i} x={p[0]} y={p[1]-30} k={k(at+.1,.3)} s={.22} color="#fff" edge="#c9d3ef"/>})}
      {t>3.9&&seq(2).map(i=>{const g=((t-3.9)*.9+i*.5)%1;return <ellipse key={i} cx={RIVER[0]} cy={RIVER[1]+4} rx={14+36*g} ry={4+9*g} fill="none" stroke="#fff" strokeWidth="4" opacity={1-g}/>})}
      {t>2.6&&t<3.5&&<Drop x={mx-10} y={my+30} s={.8}/>}
      {t>4.2&&t<5.4&&(['M','R'] as const).map(h=>{const [hx,hy]=headOf(D,h);return <g key={h}>{sides.map(s=><Spark key={s} x={hx+s*22} y={hy-14} s={.35+.15*abs(sin(t*12))}/>)}</g>})}
      <Pop x={(headOf(D,'M')[0]+headOf(D,'R')[0])/2} y={headOf(D,'M')[1]-20} k={k(4.98,.35)}/>
    </>}
  }
  case 'water:茶':{
    // 老鼠跳一下，變出冒煙的紅茶壺頂在頭上（包子上面），兩手張開保持平衡 → 愛睡的頭轉過來，老鼠點頭倒茶 → 熱熱的一團滑下脖子 →
    // 三張臉一個一個變紅、耳朵豎起來 → 三張嘴一起噴向老鼠 → 老鼠甩乾（6 秒前就乾了），頭往後一甩，茶壺滑掉飛出畫面 → 兩顆頭偷笑
    const D=track(t,{...D0,belly:1.3},[
      [0,{rock:-8,r:-6,...H('M',{j:.6,tg:1.3,x:-10}),...H('R',{j:.7,tg:1.6,x:-10})}],[1.0,{...H('L',{r:-20})}],
      [2.6,{hot:0}],[2.75,{hot:.35}],
      [2.9,{...H('L',{red:1,ear:1,j:.9,tg:1.6})}],[3.1,{...H('M',{red:1,ear:1,j:.9,tg:1.6,x:0})}],[3.3,{...H('R',{red:1,ear:1,j:.9,tg:1.8,x:0}),hot:.6}],
      [3.5,{...H('M',{y:-20,r:-16}),...H('R',{y:-16,r:-20}),hop:8}],[4.2,{hop:0,...H('M',{y:-10}),...H('R',{y:-10})}],
      [4.6,{hot:.2,...H3({red:.3,ear:0})}],[5.4,{hot:0,...H3({red:0,j:.3,tg:.6})}],
      [6.0,{...H('M',{y:0,r:0,x:-10,j:.6,tg:1.3}),...H('R',{y:0,r:0,x:-10,j:.7,tg:1.6})}],
      // 回到原來的樣子以後：兩顆頭偷看老鼠、偷笑一下，又回去喘
      [6.55,{...H('M',{r:-16,y:-12,look:-8}),...H('R',{r:-20,y:-8,look:-8})}],[6.75,{...H('M',{y:-2}),...H('R',{y:2})}],[6.9,{...H('M',{y:-12}),...H('R',{y:-8})}],
      [7.3,{...H('M',{y:0,r:0,look:0}),...H('R',{y:0,r:0,look:0})}],[8,{}]])
    const Mt=track(t,{...M0,x:LEFT},[[0,{look:6,hr:6}],[.12,{sq:.86,hr:0}],[.3,{sq:1,hop:22}],[.42,{hop:0,sq:.86}],[.56,{sq:1}],
      [1.75,{hr:0}],[1.95,{hr:24}],[2.25,{hr:24}],[2.45,{hr:0}],
      [3.6,{r:0,flat:0}],[3.75,{r:-16,flat:.15,hop:0}],[4.2,{r:-12}],[4.7,{r:0,flat:0}],
      [5.0,{r:14}],[5.12,{r:-14}],[5.24,{r:14}],[5.36,{r:-14}],[5.48,{r:10}],[5.6,{r:0}],
      [5.72,{hr:0}],[5.86,{hr:-28}],[6.15,{hr:0}],
      [6.9,{hop:0}],[7.05,{hop:16,sq:1.08,r:-8}],[7.2,{hop:0,sq:.92,r:8}],[7.32,{sq:1,r:0}],[7.6,{look:6,hr:6}],[8,{}]])
    // 頂著茶壺：兩手張開晃來晃去保持平衡（不用把手拉長去舉）
    const bal=e(.3,.25)*(1-e(5.6,.3))
    const Mm={...Mt,aL:lerp(Mt.aL,140+16*sin(t*7),bal),aR:lerp(Mt.aR,140-16*sin(t*7),bal),eL:lerp(Mt.eL,30,bal),eR:lerp(Mt.eR,30,bal)}
    // 茶壺底貼在包子頂上，跟著老鼠的頭一起歪；1.95～2.25 點頭倒茶
    const potOn=t>=.3&&t<5.86
    const base=mpt(Mm,4,-80,true)
    const tilt=Mm.hr+Mm.r
    const slide=k(5.86,.5)
    const potAt:P=slide>0?toss(slide,base,[-90,330],70):base
    const [sx,sy]=rot(58*.85,-60*.85,tilt)
    const spout:P=[base[0]+sx,base[1]+sy]
    const pour=e(1.9,.15)*(1-e(2.25,.2))
    const sip=e(1.05,.7)*(1-e(2.4,.5))
    aim(D,'L',[spout[0]+26,spout[1]+8],sip)
    const back=t<2?1:e(5.8,1.2)
    aim(D,'L',[RIVER[0]+4,RIVER[1]-14],(1-sip)*back)
    D.Lr+=-30*(1-sip)*back;D.Lj+=.5+.6*sip
    rise(D,'L',e(2.3,.2)*(1-e(2.75,.3)),-30)
    pant(D,t,.6*e(6.2,.5))
    const lumps=[...along(t,2.25,2.65,'L',true,26,'tea')]
    const spray=k(3.5,.7)
    const F=faces({
      L:hf(t<1.2?'wide':t<2.3?'happy':t<2.85?'wide':t<4.4?'squeeze':t<5.6?'happy':'wide','open'),
      M:hf(t<3.05?'half':t<4.4?'squeeze':t<5.6?'happy':'half','open'),
      R:hf(t<3.25?'half':t<4.4?'squeeze':t<5.6?'happy':'half','open')})
    const MF=mf(t<.3?'o':t<1.85?'grin':t<3.5?'o':t<4.6?'shock':t<5.8?'frown':t<6.3?'o':'smile',t>3.6&&t<4.6?'squeeze':t>5&&t<5.6?'squeeze':'open')
    // 6 秒前就甩乾：包子帽回到白白的
    const wet=e(3.7,.2)*(1-e(5.3,.5))
    return {D,F,M:{...Mm,wet},MF,nest:'egg',lumps,held:potOn||slide>0&&slide<1?<At x={potAt[0]} y={potAt[1]} r={slide>0?tilt-slide*300:tilt} s={.85}><g transform="translate(0 -28)"><Teapot t={t}/></g></At>:null,front:<>
      <Pop x={base[0]} y={base[1]-30} k={k(.26,.35)}/>
      {pour>.2&&<Jet from={spout} to={mouthOf(D,'L')} h={-6} k={1} w={9} color="#e8894a" edge="#a0522d"/>}
      {HEADS.map((h,i)=>{const p=mouthOf(D,h);return <Jet key={h} from={[p[0]-8,p[1]]} to={[Mm.x+(i-1)*12,Mm.y-95]} h={i===0?16:40+i*8} k={spray*2.2} tail={Math.max(0,spray*2.2-1.2)} w={11} color="#f0a868" edge="#b0602d"/>})}
      {t>2.9&&t<4.6&&HEADS.map(h=>{const [hx,hy]=headOf(D,h);return <g key={h}>{sides.map(s=><Puff key={s} x={hx+s*50} y={hy-50} k={((t*1.5)+(s>0?.5:0))%1} s={.25} color="#fff" edge="#ddd"/>)}</g>})}
      {t>5&&t<5.7&&seq(6).map(i=>{const g=((t-5)*2+i*.17)%1;const a2=i*1.05;return <Drop key={i} x={Mm.x+(30+70*g)*cos(a2)} y={Mm.y-60+(30+50*g)*sin(a2)} s={.7}/>})}
    </>}
  }
  case 'water:河':{
    // 愛睡的頭把嘴伸進河裡 → 咕嘟咕嘟，水一團一團滑下脖子，連河裡的魚都吸進去 → 河見底，肚子變成超大水球，窗裡看得到水、餅和那條魚 →
    // 另外兩顆頭鼓腮噴水 → 三顆頭輪流低頭看窗，魚衝過來，一個一個嚇一跳 → 肚子一晃，三顆頭像坐水床一樣此起彼落 →
    // 魚游上老大的脖子，老大打嗝，連水帶魚噴到老鼠身上，魚掉在乾河床上跳 → 老鼠甩乾
    const drain=smooth((t-2.0)/1.6)
    const lv=1-drain
    const grow=smooth((t-2.1)/1.8)
    const D=track(t,{...D0,belly:1.3},[
      [0,{rock:-8,r:-6,...H('M',{j:.6,tg:1.3,x:-10}),...H('R',{j:.7,tg:1.6,x:-10})}],
      [1.2,{...H('L',{puff:0})}],[1.8,{...H('L',{puff:.6})}],[2.0,{...H('L',{puff:0})}],
      [2.1,{...H('M',{look:-8,j:.2,tg:0}),...H('R',{look:-8,j:.2,tg:0})}],
      [3.6,{rock:-4,r:-3}],[4.0,{rock:0,r:0}],
      [3.7,{...H('M',{puff:0}),...H('R',{puff:0})}],[3.95,{...H('M',{puff:1}),...H('R',{puff:1})}],[4.1,{...H('M',{puff:0,j:.9,y:-16}),...H('R',{puff:0,j:.9,y:-16})}],[4.45,{...H('M',{j:.2,y:0,x:0}),...H('R',{j:.2,y:0,x:0})}],
      // 嚇一跳：頭彈起來、耳朵豎起來，整隻跳一下
      [4.85,{hop:0}],[4.95,{hop:14}],[5.1,{hop:0}],[5.25,{hop:0}],[5.35,{hop:14}],[5.5,{hop:0}],[5.65,{hop:0}],[5.75,{hop:14}],[5.9,{hop:0}],
      // 6.2 老大鼓腮，6.5 打嗝
      [6.15,{...H('M',{puff:0})}],[6.42,{...H('M',{puff:1,y:-10})}],[6.52,{...H('M',{puff:0,j:1.4,y:-24,r:-14})}],[6.85,{...H('M',{j:.3,y:0,r:0})}],
      [7.0,{rock:0}],[7.3,{rock:5}],[7.6,{rock:-2}],[8,{rock:3}],
      // 7.4～7.9 三顆頭笑濕答答的老鼠，一上一下
      [7.4,{...H3({y:0})}],[7.5,{...H('L',{y:-26,r:-10}),...H('R',{y:-26,r:10})}],[7.6,{...H('L',{y:0,r:0}),...H('R',{y:0,r:0}),...H('M',{y:-26})}],
      [7.7,{...H('L',{y:-26,r:-10}),...H('R',{y:-26,r:10}),...H('M',{y:0})}],[7.82,{...H3({y:-6,r:0})}],[8,{...H3({y:0})}]])
    D.belly=1.3+.8*grow;D.water=.85*grow;D.cookie=1+.6*smooth((t-2.6)/2)
    const drinkK=1-e(3.65,.7)
    aim(D,'L',[RIVER[0]+4,RIVER[1]-10],drinkK)
    D.Lr+=-30*drinkK;D.Lj+=.4*drinkK
    // 魚在肚子的窗裡游：3.55 掉進來，往右游 → 4.5 往左游 → 5.2 往右 → 6.15 游上老大的脖子
    D.fishIn=e(3.5,.12)*(1-e(6.12,.1))
    D.fx=track(t,{v:-.7},[[3.55,{v:-.7}],[4.3,{v:.6}],[4.75,{v:-.55}],[5.15,{v:.05}],[5.55,{v:.6}],[6.1,{v:0}]]).v
    D.fy=.25+.25*sin(t*3)
    D.fw=t<4.3||(t>4.75&&t<5.15)||(t>5.15&&t<5.55)?-1:1
    // 三顆頭輪流低頭看窗（愛睡 4.6、老大 5.0、愛吃 5.4），魚衝過來就嚇得彈起來
    const g0=dogGeo(D)
    const look=(h:HK,at:number,lx:number)=>{
      const kk=e(at,.2)*(1-e(at+.3,.12))
      const p=wpt(D,lx*g0.rx*.7,g0.cy-g0.ry*.54)
      aim(D,h,[p[0],p[1]-40],kk*.9,'head')
      D[hk(h,'up')]+=10*kk;D[hk(h,'r')]+=(lx<0?30:lx>0?-30:0)*kk
      const jump=a(at+.3,.32)
      D[hk(h,'y')]+=-86*jump;D[hk(h,'ear')]+=1.4*jump
    }
    look('L',4.55,-.32);look('M',4.95,0);look('R',5.35,.32)
    // 水床：6.0 以前肚子一晃，三顆頭此起彼落
    const bed=e(5.9,.12)*(1-e(6.35,.12))
    const w=(t-5.9)*14
    D.Ly+=42*bed*sin(w);D.My+=42*bed*sin(w+2.1);D.Ry+=42*bed*sin(w+4.2)
    D.Lr+=14*bed*sin(w+1);D.Rr+=-14*bed*sin(w+3)
    // 魚游上老大的脖子：脖子伸長，看得到一團魚往上走
    rise(D,'M',e(6.08,.12)*(1-e(6.6,.2)),-46)
    D.slosh=1.2*e(4.6,.4)+2.2*bed
    const lumps:Lump[]=[]
    for(let i=0;i<7;i++)lumps.push(...along(t,2.0+i*.22,2.0+i*.22+.42,'L',true,25,'water'))
    lumps.push(...along(t,3.1,3.5,'L',true,30,'fish'),...along(t,6.12,6.42,'M',false,30,'fish'))
    const startled=(at:number)=>t>at+.28&&t<at+.62
    const looking=(at:number)=>t>at&&t<at+.3
    const F=faces({
      L:hf(t<2?'shut':t<3.6?'squeeze':startled(4.55)?'wide':t<4.55?'happy':t>7.4&&t<7.9?'happy':'open',t<3.6?'o':startled(4.55)?'o':t>7.4&&t<7.9?'open':'smile'),
      M:hf(t<3.9?'wide':t<4.5?'squeeze':startled(4.95)?'wide':looking(4.95)?'happy':t>6.4&&t<6.85?'squeeze':t>7.4&&t<7.9?'happy':'open',t<3.9?'o':startled(4.95)?'o':'open'),
      R:hf(t<3.9?'wide':t<4.5?'squeeze':startled(5.35)?'wide':looking(5.35)?'happy':t>7.4&&t<7.9?'happy':'open',t<3.9?'o':startled(5.35)?'o':'open')})
    // 魚：2.85 被吸起來飛進愛睡的嘴；6.52 從老大嘴裡噴出來，7.0 掉在乾河床上
    const [lmx,lmy]=mouthOf(D,'L'), [mmx,mmy]=mouthOf(D,'M')
    const inK=k(2.85,.25), outK=k(6.52,.48)
    const Mm=track(t,{...M0,x:LEFT},[[0,{look:6}],[2.4,{hr:8,look:6}],[3.6,{hr:12}],[4.0,{hop:0}],[4.15,{hop:16}],[4.3,{hop:0}],
      [5.6,{hr:6}],[6.62,{flat:0,r:0}],[6.7,{flat:.2,r:-12}],[6.95,{flat:0,r:0}],
      [7.05,{r:14}],[7.15,{r:-14}],[7.25,{r:14}],[7.35,{r:-12}],[7.45,{r:0}],
      // 被笑了：跺腳、揮拳
      [7.5,{hop:0,aR:20,eR:0}],[7.58,{hop:12,aR:165,eR:50}],[7.66,{hop:0,aR:140}],[7.74,{hop:12,aR:165}],[7.82,{hop:0,aR:140}],[8,{look:6,hr:0,aR:20,eR:0}]])
    const wet=e(6.7,.12)*(1-e(7.35,.35))
    const MF=mf(t<2?'smile':t<4.6?'o':t<6.6?'laugh':t<7.5?'shock':'frown',t<2?'open':t>6.65&&t<7.5?'squeeze':t>4.6&&t<6.6?'happy':t>7.5?'squeeze':'wide')
    return {D,F,M:{...Mm,wet},MF,nest:'egg',lv,fish:t>=6.99?DRY_FISH:null,lumps,front:<>
      {t>2&&t<3.6&&seq(3).map(i=>{const g=((t-2)*1.8+i*.33)%1;return <ellipse key={i} cx={RIVER[0]} cy={RIVER[1]} rx={10+44*g} ry={4+10*g} fill="none" stroke="#fff" strokeWidth="4" opacity={(1-g)*lv}/>})}
      {inK>0&&inK<1&&(()=>{const p=toss(inK,[RIVER[0]-50,RIVER[1]+10],[lmx,lmy],60);return <At x={p[0]} y={p[1]} r={-inK*200}><Fish t={t}/></At>})()}
      {(['M','R'] as const).map((h,i)=>{const p=mouthOf(D,h);const kk=k(4.08,.6);return <Jet key={h} from={p} to={[p[0]+(i?60:-60),p[1]-10]} h={70} k={kk*1.8} tail={Math.max(0,kk*1.8-.8)} w={10}/>})}
      {(()=>{const kk=k(6.52,.4);return <Jet from={[mmx,mmy]} to={[Mm.x+6,Mm.y-90]} h={80} k={kk*1.8} tail={Math.max(0,kk*1.8-.8)} w={14}/>})()}
      {outK>0&&outK<1&&(()=>{const p=toss(outK,[mmx,mmy],DRY_FISH,140);return <At x={p[0]} y={p[1]} r={outK*540}><Fish t={t} flop={0}/></At>})()}
      <Puff x={DRY_FISH[0]} y={DRY_FISH[1]+6} k={k(7.0,.35)} s={.35} color="#bfeaff" edge="#5ec4f2"/>
      {(['L','M','R'] as const).map((h,i)=>{const at=4.55+i*.4;if(!startled(at))return null;const [hx,hy]=headOf(D,h);return <g key={h}>{sides.map(s=><Spark key={s} x={hx+s*44} y={hy-58} s={.6}/>)}</g>})}
      {t>7.05&&t<7.5&&seq(6).map(i=>{const g=((t-7.05)*2.2+i*.17)%1;const a2=i*1.05;return <Drop key={i} x={Mm.x+(30+60*g)*cos(a2)} y={Mm.y-60+(30+40*g)*sin(a2)} s={.7}/>})}
    </>}
  }
  case 'fat':{
    // 超大的水肚子晃來晃去 → 三顆頭低頭找腳，看不到 → 肚子裡的餅越泡越大 → 老鼠來推，肚子凹進去，砰一聲把老鼠彈飛 → 整隻晃回來
    const D=track(t,{...D0,belly:2.1,water:.85,cookie:1.6},[
      [0,{rock:3}],[.4,{rock:-6}],[.8,{rock:5}],[1.2,{rock:-3}],[1.5,{rock:0}],
      [.6,{...H('L',{x:20,y:34,r:24,up:-10}),...H('M',{y:40,up:-10}),...H('R',{x:-20,y:34,r:-24,up:-10})}],
      [1.1,{...H('L',{x:-20,r:-10}),...H('R',{x:20,r:10}),...H('M',{x:-16})}],[1.5,{...H('L',{x:20,r:30}),...H('R',{x:-20,r:-30}),...H('M',{x:16})}],[1.9,{...H3({x:0,y:0,r:0,up:0})}],
      [2.0,{cookie:1.6}],[2.8,{cookie:2.05}],
      [3.6,{sq:1,rock:0,r:0}],[3.75,{sq:.97,rock:4}],[3.85,{sq:1.05,rock:-2}],[4.0,{sq:1}],
      [4.0,{rock:10}],[4.45,{rock:-9}],[4.9,{rock:7}],[5.3,{rock:-5}],[5.7,{rock:3}],[6.2,{rock:0}],
      [4.1,{...H3({ear:.8})}],[4.6,{...H3({ear:0})}],[5.4,{...H3({look:-8})}]])
    D.slosh=1+.8*abs(sin(t*2))
    // 老鼠推肚子：2.15 走過去，3.0～3.7 推（肚子在左邊凹進去），3.75 被彈飛，落在 HOME
    const g0=dogGeo(D)
    const leftEdge=wpt(D,-g0.rx*.97,g0.cy+g0.ry*.3)
    const dent=e(3.0,.6)*(1-e(3.72,.06))
    const flyK=k(3.76,.7)
    const Mt=track(t,{...M0,x:LEFT},[[0,{look:6}],[1.2,{hr:8}],[2.0,{hr:0}],[2.15,{run:1}],[2.9,{x:leftEdge[0]-46,run:1}],[3.0,{run:0,r:14}],[3.7,{r:20,x:leftEdge[0]-40}]])
    const push=e(2.95,.15)*(1-e(3.74,.05))
    let Mm=reachTo(Mt,[leftEdge[0]+2,leftEdge[1]-20],push)
    if(flyK>0){
      const p=toss(flyK,[Mt.x,Mt.y],[HOME,405],170)
      Mm={...Mm,x:p[0],y:p[1],r:flyK<1?-flyK*360:0,run:0,aL:150,aR:150,eL:0,eR:0,reach:1}
      if(flyK>=1){Mm.sit=1-e(4.6,.4);Mm.r=0;Mm.aL=20;Mm.aR=20}
    }
    if(t>4.46&&t<4.6)Mm={...Mm,sq:.85}
    const F=faces({
      L:hf(t<1.9?'wide':t<3.75?'half':t<4.6?'dizzy':'half',t<1.9?'o':'smile'),
      M:hf(t<1.9?'wide':t<3.75?'open':t<4.6?'dizzy':'open',t<1.9?'o':'flat'),
      R:hf(t<1.9?'wide':t<3.75?'open':t<4.6?'dizzy':'open',t<1.9?'o':'tongue')})
    const MF=mf(t<2.9?'o':t<3.75?'strain':t<4.5?'shock':t<5.2?'frown':'smile',t<2.9?'open':t<3.75?'squeeze':t<4.5?'wide':t<5.2?'dizzy':'open')
    const b=bellyAt(D)
    return {D,F,M:Mm,MF,nest:'egg',lv:0,fish:DRY_FISH,front:<>
      {dent>0&&<ellipse cx={leftEdge[0]+8} cy={leftEdge[1]-8} rx={12*dent} ry={30*dent} fill={LIGHT} stroke={ink} strokeWidth="5" opacity={dent}/>}
      <Pop x={leftEdge[0]} y={leftEdge[1]-20} k={k(3.74,.35)}/>
      {t>1.9&&t<3&&<At x={b[0]+30} y={b[1]-40}><circle r={8+10*abs(sin(t*4))} fill="#e6f6ff" stroke="#7fb8d8" strokeWidth="3"/></At>}
      <Puff x={HOME} y={402} k={k(4.46,.5)} s={.5} color="#fff4d6" edge="#e0c98a"/>
    </>}
  }
  case 'found':{
    // 愛吃的頭聞到香味 → 三顆頭一起看老鼠的頭 → 老鼠往後看、往上看，兩手拍拍頭：咦？ → 發現包子還在頭上，得意地扭頭 →
    // 包子左右晃，三顆頭也跟著左右晃、流口水（肚子太大動不了）→ 輪流張嘴「我要！」（包子一直戴在老鼠頭上，結局直接從頭上咬）
    const D=track(t,{...D0,belly:2.1,water:.85,cookie:2.05},[
      [0,{...H('M',{look:-8}),...H('L',{look:-8})}],[.2,{...H('R',{r:-10,y:-10,x:-10})}],[.38,{...H('R',{r:10,x:6})}],[.56,{...H('R',{r:-14,x:-20})}],[.8,{...H('R',{r:-20,x:-40,y:10,look:-8})}],
      [1.0,{...H('L',{r:-12,x:-10}),...H('M',{r:-10,x:-14})}],[1.25,{...H3({up:4})}],[1.5,{...H('L',{ear:.6}),...H('M',{ear:.8}),...H('R',{ear:.8})}],[1.8,{...H3({ear:0})}],
      [2.6,{...H3({tg:0,j:0})}],[3.0,{...H3({tg:1.3,j:.5})}],
      [4.55,{...H('L',{j:.4,y:0})}],[4.7,{...H('L',{j:1.1,y:-20})}],[4.95,{...H('L',{j:.4,y:0}),...H('M',{j:1.2,y:-24})}],[5.3,{...H('M',{j:.4,y:-6}),...H('R',{j:1.1,y:-10})}],[5.65,{...H('R',{j:.4,y:10})}],
      [5.85,{...H3({j:1.1}),...H('L',{y:-16}),...H('M',{y:-26}),...H('R',{y:-6})}],[6.2,{...H3({j:.8})}]])
    // 老鼠：1.0 轉身往後看 → 1.4 往上看 → 1.8～2.4 兩手拍拍頭 → 2.6 發現了，咧嘴笑 → 3.0～4.5 得意地左右扭頭，包子跟著晃 → 4.6 跳一下
    const sway=e(3.0,.25)*(1-e(4.45,.2))
    const Mt=track(t,{...M0,x:HOME},[[0,{}],[1.0,{w:1,hr:0}],[1.06,{w:-1}],[1.36,{w:1}],[1.4,{hr:-14,look:-6}],[1.6,{hr:-24,look:0}],[2.4,{hr:-20}],[2.6,{hr:0,hop:0}],[2.72,{hop:14}],[2.86,{hop:0}],
      [4.55,{hop:0}],[4.7,{hop:20}],[4.86,{hop:0}],[6.2,{}]])
    const pat=e(1.8,.15)*(1-e(2.4,.15))
    const Mm={...Mt,hr:Mt.hr+26*sway*sin((t-3.0)*6.5),r:Mt.r+12*sway*sin((t-3.0)*6.5),
      aL:lerp(Mt.aL,150,pat),aR:lerp(Mt.aR,150,pat),eL:lerp(Mt.eL,25+18*sin(t*26),pat),eR:lerp(Mt.eR,25+18*sin(t*26+1.5),pat),reach:lerp(1,1.2,pat)}
    // 三顆頭盯著包子，包子晃到哪、頭就跟到哪
    const bun=mpt(Mm,4,-50,true)
    // 三顆頭各自往左伸（愛睡的最近、老大從上面、愛吃的從最右邊拉長脖子），不擠成一團；包子晃，三顆頭跟著一起晃
    const strain=e(2.6,.4)
    aim(D,'L',[bun[0]+64,bun[1]-24],strain*.45)
    aim(D,'M',[bun[0]+150,bun[1]-120],strain*.3)
    aim(D,'R',[bun[0]+300,bun[1]-80],strain*.25)
    rise(D,'R',strain*.6,-40)
    const follow=50*sway*sin((t-3.0)*6.5-.5)
    HEADS.forEach(h=>{D[hk(h,'x')]+=-follow;D[hk(h,'r')]+=-.6*follow;D[hk(h,'look')]=-8*strain})
    if(strain>.5&&sway<.1){D.Lx+=2*sin(t*60);D.Mx+=2*sin(t*55);D.Rx+=2*sin(t*50)}
    D.rock+=4*sway*sin((t-3.0)*6.5)
    const F=faces({
      L:hf(t<1.2?'half':t<2.8?'wide':'happy',t<3?'o':'open'),
      M:hf(t<1.2?'open':t<2.8?'wide':'happy',t<3?'o':'open'),
      R:hf(t<1.2?'happy':t<2.8?'wide':'happy',t<3?'o':'open')})
    const MF=mf(t<1.4?'smile':t<2.5?'o':t<3?'grin':t<4.5?'laugh':'smile',t<1.8?'open':t<2.5?'wide':t<4.5?'happy':'open')
    return {D,F,M:{...Mm,bun:1},MF,nest:'egg',lv:0,fish:DRY_FISH,front:<>
      {t>2.6&&t<4.6&&HEADS.map((h,i)=>{const [mx,my]=mouthOf(D,h);const g=(t*1.3+i*.37)%1;return <Drop key={h} x={mx+6} y={my+20+40*g} s={.8*(1-g)}/>})}
      {t>1.25&&t<1.8&&HEADS.map(h=>{const [hx,hy]=headOf(D,h);return <Spark key={h} x={hx} y={hy-80} s={.6}/>})}
      {t>1.8&&t<2.5&&<Ask x={bun[0]-30} y={bun[1]-56} s={.8*e(1.8,.15)}/>}
      <Pop x={bun[0]} y={bun[1]-10} k={k(2.6,.4)}/>
      {t>2.6&&seq(3).map(i=>{const g=((t-2.6)*1.2+i*.33)%1;return <path key={i} d={`M${bun[0]-14+i*14} ${bun[1]-30-40*g}q8 -8 0 -16q-8 -8 0 -16`} fill="none" stroke="#fff" strokeWidth="4" opacity={(1-g)*.9}/>})}
    </>}
  }
  default:return ending(page,c,t)
  }
}
// 肚子中心（舞台座標）
export function bellyAt(D:DP){const {cy}=dogGeo(D);return wpt(D,0,cy)}
// 喘氣：三張嘴一開一合、頭上下晃
export function pant(D:DP,t:number,k:number){
  if(k<=0)return
  HEADS.forEach((h,i)=>{D[hk(h,'j')]+=k*(.25+.25*abs(sin(t*9+i*.9)));D[hk(h,'y')]+=k*5*sin(t*18+i);D[hk(h,'tg')]=Math.max(D[hk(h,'tg')],1.3*k)})
}

// ── 三個結局 ─────────────────────────────────────────
function ending(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k}=timing(t)
  // 開頭：包子還戴在老鼠頭上，老鼠仰著頭不敢動；被選中的那顆頭伸過來，2.05 秒從頭上一口咬走（手不用舉）
  const START={...D0,belly:2.1,water:.85,cookie:2.05}
  const Mt={...M0,x:HOME}
  const freeze=e(.6,.4)*(1-e(2.05,.15))
  const wear=(m:MP):MP=>({...m,bun:t<2.05?1:0,hr:m.hr-12*freeze-14*a(2.06,.34),flat:m.flat+.25*a(2.06,.34),look:m.look-3*freeze})
  const Mstart=wear({...Mt})
  const BUN=mpt({...Mt,hr:-12},4,-50,true)
  const who:HK=c==='叫'?'M':c==='睡'?'L':'R'
  const bite=(D:DP)=>{
    const reach=e(1.0,.95)*(1-e(2.1,.4))
    aim(D,who,[BUN[0]+4,BUN[1]-6],reach)
    D[hk(who,'j')]+=.9*(e(1.6,.3)-e(2.0,.06))
    for(const h of HEADS)if(h!==who)D[hk(h,'j')]+=.7*(1-e(.9,.5))
  }
  // 包子被咬走時，頭上冒一圈小星星
  const snatch=<Pop x={BUN[0]} y={BUN[1]-6} k={k(2.05,.35)}/>
  const MF0s=(after:MF):MF=>t<2.05?mf(t<1.4?'grin':'o',t<1.4?'open':'squeeze'):after
  switch(page+':'+c){
  case 'who:叫':{
    // 老大一口吃掉包子 → 吸一口氣、頭仰起來 → 大叫，肚子裡的水從嘴裡噴成一道大水柱，越過愛睡的頭飛回河裡 → 河水回來、魚跳回去、彩虹 → 肚子變回來 →
    // 三條魚一條一條跳過彩虹 → 最後一滴水打在老鼠頭上 → 三顆頭一起仰天大叫，叫到整隻往後倒，再彈回來
    const blast=smooth((t-2.95)/1.3)
    const D=track(t,{...START},[
      [0,{}],[2.3,{...H('M',{puff:.5})}],[2.5,{...H('M',{puff:0})}],
      [2.55,{...H('M',{y:-10,r:-6})}],[2.85,{...H('M',{y:-34,r:-30,puff:1}),...H('L',{r:-10}),...H('R',{r:10})}],
      [3.0,{...H('M',{y:-30,r:-38,puff:0,j:1.6,ear:-.6}),...H('L',{x:-16,y:24,r:-24,ear:1}),...H('R',{x:20,r:24,ear:1})}],
      [4.2,{...H('M',{j:1.5,r:-38})}],[4.45,{...H('M',{j:.3,r:0,y:-10,ear:.6}),...H('L',{x:0,y:0,r:0,ear:0}),...H('R',{x:0,r:0,ear:0})}],
      [5.0,{...H('L',{y:-20}),...H('R',{y:-20})}],[5.25,{...H('L',{y:0}),...H('R',{y:0})}],
      // 5.6～6.6 三顆頭跟著跳過彩虹的魚，一起抬頭往左上看、一條一條點頭
      [5.55,{...H3({look:-8,up:8,r:-8})}],[5.8,{...H3({r:-24,y:-16})}],[6.0,{...H3({r:-8,y:0})}],[6.2,{...H3({r:-24,y:-16})}],[6.4,{...H3({r:-8,y:0})}],[6.6,{...H3({r:-24,y:-16})}],
      // 6.85 老鼠被水滴打到，三顆頭笑 → 7.0 一起仰天大叫 → 7.3 往後倒 → 7.6 彈回來
      [6.9,{...H3({look:-8,r:-10,j:.3})}],[7.0,{...H3({look:0,r:0,j:.3}),r:0,hop:0,sq:1}],
      [7.15,{...H('L',{r:-34,y:-30,j:1.5}),...H('M',{r:0,y:-50,j:1.6,up:-10}),...H('R',{r:34,y:-30,j:1.5}),r:6}],
      [7.35,{r:18,hop:6,sq:.96}],[7.5,{r:-6,hop:0,sq:1.04}],[7.62,{r:2,sq:.98},],[7.75,{r:0,sq:1,...H3({j:.3,y:0,r:0,up:0})}],
      [8,{...H('M',{y:-10})}]])
    bite(D)
    D.belly=2.1-.8*blast;D.water=.85*(1-blast);D.cookie=2.05-1.05*blast
    const lv=smooth((t-3.4)/1.2)
    const [mx,my]=mouthOf(D,'M')
    const jetK=e(3.0,.4)*(1-e(4.3,.35))
    const fishK=k(4.0,.7)
    const fishAt=fishK<1?toss(fishK,DRY_FISH,[150,326],80):null
    // 三條魚從河裡跳出來，劃一個大弧線跳過彩虹，掉回河的另一頭
    const leap=(at:number,i:number)=>{const kk=k(at,.75);if(kk<=0||kk>=1)return null
      const p=toss(kk,[260+i*14,342],[44+i*22,350],250+i*15)
      return <g key={'lp'+i}><At x={p[0]} y={p[1]} r={50-100*kk} s={1.5}><Fish t={t} flop={.3}/></At></g>}
    // 最後一滴水：從天上掉下來打在老鼠頭上
    const dropK=k(6.55,.32)
    const F=faces({
      L:hf(t<2.1?'open':t<3?'wide':t<4.45?'squeeze':'happy',t<4.45?'o':'grin'),
      M:hf(t<2.55?'happy':t<4.45?'squeeze':'happy',t<2.05?'open':t<2.5?'chew':t<3?'flat':t<4.45?'open':'grin'),
      R:hf(t<3?'wide':t<4.45?'squeeze':'happy',t<4.45?'o':'grin')})
    const Mm=track(t,{...Mstart},[[2.3,{}],[3.9,{hr:0,flat:0}],[4.05,{flat:.25,hr:-10}],[4.4,{flat:0}],[5.0,{aL:160,aR:160,eL:10,eR:10,hop:0}],[5.2,{hop:26}],[5.4,{hop:0,aL:120,aR:120}],
      [5.6,{aL:20,aR:20,eL:0,eR:0,hop:0}],[5.9,{hr:-16,look:6}],[6.5,{hr:-16,look:-6}],
      [6.85,{flat:0,sq:1}],[6.9,{flat:.35,sq:.86,hr:0}],[7.2,{flat:0,sq:1}],[7.45,{hop:0,aL:20,aR:20}],[7.6,{hop:10,aL:150,aR:150,eL:0,eR:0}],[7.8,{hop:0,aL:20,aR:20}],[8,{hr:6}]])
    const wet=Math.max(e(4.0,.2)*(1-e(6.0,.6)),e(6.87,.05)*(1-e(7.4,.5)))
    const MF=MF0s(mf(t<3?'o':t<4.5?'shock':t<5.55?'laugh':t<6.85?'o':t<7.3?'frown':'laugh',t>4.5&&t<5.55?'happy':t>4&&t<4.4?'squeeze':t>5.55&&t<6.85?'wide':t>6.85&&t<7.3?'squeeze':t>7.3?'happy':'open'))
    const landing:P=[RIVER[0]-40,RIVER[1]+8]
    return {D,F,M:{...Mm,wet},MF,nest:'egg',mouseBack:t<2.05,lv,fish:fishK>=1?[150+14*sin(t*2),326-50*abs(sin((t-4.7)*2.4))]:fishAt,behind:<Rainbow k={smooth((t-3.6)/1.4)}/>,front:<>
      {snatch}
      {jetK>0&&<Jet from={[mx-6,my-16]} to={landing} h={230} k={Math.min(1,jetK*1.6)} tail={Math.max(0,(t-4.1)/.6)} w={28}/>}
      <Puff x={landing[0]} y={landing[1]} k={k(3.35,.5)} s={.7} color="#bfeaff" edge="#5ec4f2"/>
      <Puff x={150} y={326} k={k(4.7,.4)} s={.4} color="#bfeaff" edge="#5ec4f2"/>
      {leap(5.55,0)}{leap(5.95,1)}{leap(6.35,2)}
      {seq(3).map(i=><g key={i}><Puff x={260+i*14} y={342} k={k(5.55+i*.4,.3)} s={.3} color="#bfeaff" edge="#5ec4f2"/><Puff x={44+i*22} y={350} k={k(6.3+i*.4,.35)} s={.4} color="#bfeaff" edge="#5ec4f2"/></g>)}
      {dropK>0&&dropK<1&&<Drop x={Mm.x+2} y={lerp(-20,Mm.y-150,dropK*dropK)} s={1.5}/>}
      <Puff x={Mm.x} y={Mm.y-150} k={k(6.87,.35)} s={.5} color="#bfeaff" edge="#5ec4f2"/>
      {t>7.1&&t<7.6&&HEADS.map(h=>{const p=mouthOf(D,h);return <Bark key={h} x={p[0]} y={p[1]-30} k={clamp((t-7.1)/.5)} s={.9}/>})}
    </>}
  }
  case 'who:睡':{
    // 愛睡的頭吃了包子就睡著（鼻涕泡泡），頭靠在肚子左邊 → 老鼠跳上大水肚子當彈簧床 → 每跳一下，另外兩顆頭就被擠出一道水噴對方
    const D=track(t,{...START},[[0,{}],[2.3,{...H('L',{puff:.4})}],[2.5,{...H('L',{puff:0})}]])
    bite(D)
    // 吃完頭垂到肚子左邊靠著睡
    const droop=e(2.35,.6)
    aim(D,'L',[312,300],droop,'head')
    D.Lr+=-34*droop
    // 跳床：3.3 秒第一次落在肚子左上，之後每 .6 秒一下
    const g0=dogGeo(D)
    const top=wpt(D,-g0.rx*.74,g0.cy-g0.ry*.67)
    const start=toss(k(2.85,.45),[Mt.x,Mt.y],top,120)
    const per=.6, n=Math.floor((t-3.3)/per), ph=((t-3.3)%per)/per
    const bouncing=t>=3.3
    const land=bouncing&&ph<.14
    const press=bouncing&&ph<.14?sin(ph/.14*PI):0
    D.sq=1-.07*press;D.slosh=1+2*press
    // 落地那一下，另外兩顆頭輪流噴水（M 噴 R、R 噴 M）
    const shooter:HK=n%2?'R':'M', target:HK=n%2?'M':'R'
    const jetK=bouncing?clamp(ph/.55):0
    if(bouncing){
      D[hk(shooter,'puff')]+=ph<.12?.8*ph/.12:0
      D[hk(shooter,'j')]+=ph>.1&&ph<.7?.9:0
      D[hk(shooter,'r')]+=shooter==='M'?14:-14
      D[hk(target,'r')]+=ph>.3&&ph<.8?(target==='M'?-14:14):0
      D[hk(target,'ear')]+=ph>.3&&ph<.8?.8:0
    }
    const hopH=n%3===2?72:56
    const flip=n%3===2
    const my=bouncing?top[1]-hopH*sin(PI*ph):start[1]
    const mx=bouncing?top[0]+5*sin(n*1.7):start[0]
    const Mm=t<2.85?Mstart:{...M0,x:mx,y:my+(land?4:0),bun:0,r:flip?-ph*360:0,aL:ph<.5?150:120,aR:ph<.5?150:120,eL:0,eR:0,sq:land?.82:1,lL:-20,lR:-20}
    const F=faces({
      L:hf(t<2.05?'open':t<2.5?'happy':'shut',t<2.05?'open':t<2.5?'chew':'o'),
      M:hf(bouncing&&target==='M'&&ph>.3&&ph<.8?'squeeze':t>3.3?'mad':'open',bouncing&&shooter==='M'?'open':'frown'),
      R:hf(bouncing&&target==='R'&&ph>.3&&ph<.8?'squeeze':t>3.3?'mad':'open',bouncing&&shooter==='R'?'open':'tongue')})
    const MF=MF0s(mf(t<2.85?'shock':'laugh',t<2.85?'wide':'happy'))
    const from=mouthOf(D,shooter), to=headOf(D,target)
    return {D,F,M:Mm,MF,nest:'egg',mouseBack:t<2.05,lv:0,fish:DRY_FISH,front:<>
      {snatch}
      {t>2.6&&<Snore x={mouthOf(D,'L')[0]-8} y={mouthOf(D,'L')[1]-14} t={t} s={1} big={1+.4*press}/>}
      {bouncing&&jetK>0&&jetK<1&&<Jet from={from} to={[to[0],to[1]-10]} h={50} k={jetK*1.8} tail={Math.max(0,jetK*1.8-.8)} w={11}/>}
      {bouncing&&ph>.45&&ph<.9&&seq(3).map(i=><Drop key={i} x={to[0]-30+i*30} y={to[1]+10+(ph-.45)*120}/>)}
      {land&&<Spark x={mx} y={top[1]+8} s={.6}/>}
    </>}
  }
  case 'who:吃':{
    // 愛吃的頭一口吃掉包子 → 肚子咕嚕咕嚕、尾巴豎起來 → 噗！一個大屁，三頭犬像放了氣的氣球，邊消氣邊在天上翻一圈 → 砰一聲落地，變回原來大小 → 三顆頭互相怪，老鼠捏鼻子
    const D=track(t,{...START},[
      [0,{}],[2.4,{...H('R',{puff:.5})}],[2.55,{...H('R',{puff:0,y:-10})}],
      [2.6,{sq:1,tail:0}],[2.7,{sq:.96,...H3({up:-8,y:20})}],[2.8,{sq:1.03}],[2.9,{sq:.95,tail:-40}],[3.0,{sq:1.05}],
      [3.25,{...H('L',{x:22,y:46,ear:-1}),...H('M',{y:50,ear:-1}),...H('R',{x:-22,y:46,ear:-1}),sq:1}],
      [4.75,{...H('L',{x:22,y:46,ear:-1}),...H('M',{y:50,ear:-1}),...H('R',{x:-22,y:46,ear:-1})}],
      [5.05,{sq:1,...H3({x:0,y:0,ear:0,up:0})}],[5.12,{sq:.82}],[5.3,{sq:1.06}],[5.45,{sq:1}],
      [5.8,{...H('L',{r:24,x:20}),...H('R',{r:-10})}],[6.1,{...H('M',{r:24,x:20}),...H('L',{r:0,x:0})}],[6.4,{...H('R',{r:-24,x:-20}),...H('M',{r:-24,x:-20})}],[6.7,{...H3({r:0,x:0})}],
      [6.95,{...H3({ear:.8})}],[7.2,{...H('L',{r:24,x:20}),...H('M',{r:24,x:24}),...H('R',{r:-6,y:6,ear:0})}],[8,{...H('L',{r:20,x:16,ear:0}),...H('M',{r:20,x:20,ear:0}),...H('R',{r:-10,y:10})}]])
    bite(D)
    // 3.0 秒噗一聲：肚子先很快消一大半，3.1～4.75 秒以肚子中心為軸翻一整圈，4.75～5.05 落地
    D.belly=t<3?2.1:lerp(2.1,1.3,smooth((t-3.0)/.35))-.3*smooth((t-3.35)/1.4)
    D.water=.85*(1-smooth((t-3.0)/.35)); D.cookie=2.05-1.05*smooth((t-3.0)/.35)
    const fl=t>3.0&&t<5.05
    if(fl){
      const g0=dogGeo(D)
      const home=wpt({...D,x:450,y:405,r:0,rock:0,hop:0,sq:1},0,g0.cy)
      const th=smooth((t-3.1)/1.65)*2*PI
      const lift=smooth((t-3.0)/.25)*(1-smooth((t-4.75)/.3))
      const cxp=lerp(home[0],428+118*sin(th),lift), cyp=lerp(home[1],226+24*cos(th),lift)
      D.r=-th/R
      D.x=cxp; D.y=cyp-g0.cy*D.s*D.sq; D.hop=0
    }
    const landK=k(5.05,.3)
    const butt=buttOf(D)
    const F=faces({
      L:hf(t<2.6?'open':t<3?'wide':fl?'squeeze':t<5.6?'dizzy':t<6.9?'mad':'wide',fl?'o':t<5.6?'o':'frown'),
      M:hf(t<2.6?'open':t<3?'wide':fl?'squeeze':t<5.6?'dizzy':t<6.9?'mad':'wide',fl?'open':t<5.6?'o':'frown'),
      R:hf(t<2.05?'wide':t<2.6?'happy':t<3?'wide':fl?'happy':t<5.6?'dizzy':t<7.2?'mad':'happy',t<2.05?'open':t<2.55?'chew':fl?'grin':t<7.2?'frown':'grin')})
    const Mm=track(t,{...Mstart},[[2.3,{}],[3.0,{flat:0,hr:0}],[3.1,{flat:.2,hr:-10}],[3.4,{flat:0,hr:0,look:4}],[5.05,{hop:0}],[5.15,{hop:24}],[5.35,{hop:0}],[8,{hr:-6}]])
    const pinch=e(5.6,.3)
    const Mm2=pinch>0?reachTo(Mm,mpt(Mm,0,8,true),pinch):Mm
    const MF=MF0s(mf(t<3?'o':t<5.1?'shock':t<5.6?'o':'pinch',t<3?'open':t<5.1?'wide':t>5.6?'squeeze':'open'))
    const trail=fl?seq(6).map(i=>{const back=rot(30+i*16,0,D.r);return <Puff key={i} x={butt[0]+back[0]} y={butt[1]+back[1]} k={clamp(.15+i*.13)} s={.3+.07*i} color="#f6eeb4" edge="#d8c879"/>}):null
    return {D,F,M:Mm2,MF,nest:'egg',mouseBack:t<2.05,lv:0,fish:DRY_FISH,front:<>
      {snatch}
      <Rumble x={bellyAt(D)[0]} y={bellyAt(D)[1]} k={k(2.6,.45)} s={1.4}/>
      <Puff x={butt[0]+40} y={butt[1]} k={k(3.0,.6)} s={1.1} color="#f6eeb4" edge="#d8c879"/>
      {trail}
      <Puff x={D.x-150} y={400} k={landK} s={.55} color="#fff4d6" edge="#e0c98a"/>
      <Puff x={D.x+150} y={400} k={landK} s={.55} color="#fff4d6" edge="#e0c98a"/>
      {t>5.6&&seq(3).map(i=>{const g=((t-5.6)*.8+i*.33)%1;return <path key={i} d={`M${Mm.x+40+20*g} ${Mm.y-60-40*g}q8 -8 0 -16q-8 -8 0 -16`} fill="none" stroke="#c8b85a" strokeWidth="4" opacity={1-g}/>})}
      {t>6.95&&t<7.2&&<Puff x={butt[0]+20} y={butt[1]} k={(t-6.95)/.25} s={.3} color="#f6eeb4" edge="#d8c879"/>}
    </>}
  }
  default:return {D:{...D0},F:faces(),M:{...M0},MF:MF0}
  }
}

// 腳離地時影子留在地面，跳得越高，影子越小。
export function GroundShadow({x,y,hop,r}:{x:number;y:number;hop:number;r:number}){
  const k=1-clamp(hop/300)*.64
  return <ellipse cx={x} cy={y} rx={r*k} ry={r*.14*k} fill="#314757" opacity={.23*k}/>
}

export function ThreeBelly({page,c,t,pulse,hits}:Shot){
  const s=scene(page,c,t)
  s.M={...s.M,w:s.M.w<0?-1:1}
  const D={...s.D}, F={...s.F}
  // 點畫面：跳一下、耳朵甩起來；第三下三顆頭一起張大嘴叫，屁股噗一小團
  const big=hits>0&&hits%3===0&&pulse>.01
  const jump=40*pulse
  for(const h of HEADS)D[hk(h,'ear')]+=1.2*pulse
  if(big){for(const h of HEADS){D[hk(h,'j')]=Math.max(D[hk(h,'j')],1.1);F[h]=hf('squeeze','open')}}
  else if(pulse>.3&&hits>0)for(const h of HEADS)F[h]={...F[h],e:'happy'}
  const [bx,by]=buttOf(D)
  return <>
    <rect width="800" height="450" fill="#7fd3fb"/>
    <Stage t={t} lv={s.lv??1} nest={s.nest??'egg'} hatch={s.hatch} wob={s.nestWob} shake={s.treeShake}/>
    {s.fish&&<At x={s.fish[0]} y={s.fish[1]}><Fish t={t} flop={(s.lv??1)>.5?0:1}/></At>}
    <GroundShadow x={D.x} y={406} hop={D.hop+jump+405-D.y} r={D.s*dogGeo(D).rx*1.3}/>
    <GroundShadow x={s.M.x} y={409} hop={s.M.hop+405-s.M.y} r={48*s.M.s}/>
    {s.behind}
    {s.mouseBack&&<Mouse m={s.M} f={s.MF} t={t}/>}
    <g transform={`translate(0 ${-jump})`}>
      <Dog D={D} f={F} t={t} lumps={s.lumps}/>
      {s.onDog}
    </g>
    {!s.mouseBack&&<Mouse m={s.M} f={s.MF} t={t}/>}
    {s.held}
    {s.front}
    {pulse>.01&&!big&&<Spark x={D.x+150} y={D.y-260-40*pulse} s={1.3*pulse}/>}
    {big&&<Puff x={bx+30} y={by-jump} k={1-pulse} s={.7} color="#f6eeb4" edge="#d8c879"/>}
  </>
}

export const reels: Reel[] = [{
  id: 'threebelly', Scene: ThreeBelly, hero: '三頭犬', thirdTap: toot, quickReturn: true,
  // 部件落在那樣東西上：跳過來的蛙、樹上窩裡的蛋、走進來的象、滾進來的大餅、老鼠捧的茶壺、左邊的河，
  // 結局落在湊到包子前的那顆頭（口字旁落在嘴、目字旁落在眼睛）。座標照逐格截圖量過，部件會落在這附近
  spots: { 蛙: [645, 370], 蛋: [672, 118], 象: [194, 285], 餅: [323, 355], 茶: [96, 270], 河: [188, 335], 叫: [244, 295], 睡: [235, 240], 吃: [252, 288] },
  // 象的部首是小孩不認得的豕，整個字一起飛
  pieces: { 象: 'whole' },
}]
