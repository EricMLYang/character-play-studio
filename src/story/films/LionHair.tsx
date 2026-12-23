import {useId,type ReactNode} from 'react'
import {Mouse} from '../../play/bonus/shows/cake'
import {At,Icon,Pop,timing,ink,sin,cos,abs,PI,sides,seq,type Shot,type Reel} from './ReelKit'
import {rumble} from '../../lib/sfx'

// 《獅子的頭髮飛了》整本用程式畫的關節動畫。
// 獅子的頭、身體、手（上臂＋前臂）、腳（大腿＋小腿）、尾巴、耳朵、每一撮頭髮都各自動；
// 動作寫成「關鍵格」，中間用不會衝過頭的平滑曲線補，動作才連續、有預備有收尾。

// ── 關鍵格 ──────────────────────────────────────────
type Keys<T>=[number,Partial<T>][]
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
function track<T extends Record<string,number>>(t:number,base:T,raw:Keys<T>):T{
  // 關鍵格照時間排好（同一段裡分兩行寫的也不會亂）
  const keys=[...raw].sort((a,b)=>a[0]-b[0])
  const ts=keys.map(k=>k[0]), states:T[]=[]
  let cur={...base}
  for(const [,k] of keys){cur={...cur,...k} as T;states.push(cur)}
  const out={...base}
  for(const f in base)(out as Record<string,number>)[f]=curve(t,ts,states.map(s=>s[f]))
  return out
}
function pick<V>(t:number,steps:[number,V][]):V{
  let v=steps[0][1]
  for(const [at,x] of steps)if(t>=at)v=x
  return v
}
function mix(a:string,b:string,k:number){
  const p=(c:string,i:number)=>parseInt(c.slice(1+2*i,3+2*i),16)
  return '#'+[0,1,2].map(i=>Math.round(p(a,i)+(p(b,i)-p(a,i))*Math.max(0,Math.min(1,k))).toString(16).padStart(2,'0')).join('')
}
const R=PI/180

// ── 獅子 ────────────────────────────────────────────
const gold='#f8b93f', cream='#fff2cc', pink='#ff9aa4'
const LION={x:470,y:400,s:1,r:0,sq:1,lean:0,drop:0,hr:0,hx:0,hy:0,hs:1,look:0,lookY:0,open:1,mouth:0,brow:0,
  aL:14,eL:-8,aR:14,eR:-8,lL:4,kL:-4,lR:4,kR:-4,tail:0,fluff:0,wind:0,grow:1,blush:0,ear:0,earS:1,swell:0,wet:0,hot:0,w:1,
  slapL:0,slapR:0,markL:0,markR:0,jab:0,eaten:0,beard:0,reach:1}
type LP=typeof LION
type Face='smile'|'grin'|'open'|'o'|'frown'|'roar'|'chatter'|'laugh'
type EyeK='open'|'shut'|'happy'|'wide'|'dizzy'|'squeeze'
type ManeK='hair'|'none'|'snake'|'bee'|'flower'|'candy'|'snow'
type Look={face:Face;eyes:EyeK;mane:ManeK}

function Limb({x,y,a,e,l1,l2,s,w,color,children}:{x:number;y:number;a:number;e:number;l1:number;l2:number;s:number;w:number;color:string;children:ReactNode}){
  const a2=a+e
  const ex=x+s*l1*sin(a*R), ey=y+l1*cos(a*R)
  const px=ex+s*l2*sin(a2*R), py=ey+l2*cos(a2*R)
  const d=`M${x} ${y}L${ex} ${ey}L${px} ${py}`
  return <g>
    <path d={d} stroke={ink} strokeWidth={w+11} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <At x={px} y={py} r={-s*a2}>{children}</At>
  </g>
}
const Paw=({color}:{color:string})=><g stroke={ink} strokeWidth="5">
  <ellipse cy="5" rx="16" ry="14" fill={color}/><path d="M-5 13v5M5 13v5" strokeWidth="3"/>
</g>

function Hair({t,fluff=0,grow=1,wind=0}:{t:number;fluff?:number;grow?:number;wind?:number}){
  const n=16
  return <g transform={`scale(${grow*(1+fluff*.22)})`} stroke={ink} strokeLinejoin="round">
    {seq(n).map(i=><g key={i} transform={`rotate(${i*360/n+8*sin(t*4.4-i*.9)+wind*(.7+.3*sin(i*2))})`}>
      <path d="M-27 -30C-36 -74 -10 -100 10 -106C1 -94 5 -86 15 -84C31 -74 31 -48 27 -30Z" fill="#d6531d" strokeWidth="5"/>
    </g>)}
    {seq(n).map(i=><g key={'b'+i} transform={`rotate(${(i+.5)*360/n+7*sin(t*4.4-i*.9-1)+wind*.8})`}>
      <path d="M-20 -32C-25 -62 -7 -80 6 -84C2 -73 23 -62 20 -32Z" fill="#f8902f" strokeWidth="4"/>
      <path d="M-4 -46Q2 -62 8 -70" fill="none" stroke="#ffd27a" strokeWidth="4" strokeLinecap="round"/>
    </g>)}
  </g>
}

const SNAKE_A=[-80,-40,0,40,80]
function Snake({t,i,L,swing}:{t:number;i:number;L:number;swing:number}){
  const pts=seq(11).map(k=>{const s=k/10;return [13*sin(t*7+i*1.7-s*4)*s+10*s*s*(i%2?1:-1),-L*s] as const})
  const d='M'+pts.map(p=>p.join(' ')).join('L')
  const [x1,y1]=pts[9],[x2,y2]=pts[10]
  const ang=Math.atan2(x2-x1,-(y2-y1))/R
  return <g transform={`rotate(${SNAKE_A[i]+swing}) translate(0 -40)`}>
    <path d={d} stroke={ink} strokeWidth="22" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={d} stroke="#5cc45a" strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={d} stroke="#c9f06a" strokeWidth="4" strokeDasharray="6 9" fill="none"/>
    <At x={x2} y={y2} r={ang}>
      {abs(sin(t*5+i))>.6&&<path d="M0 -14V-26l-5 -6M0 -26l5 -6" stroke="#e8364d" strokeWidth="3" fill="none"/>}
      <ellipse cy="-4" rx="14" ry="16" fill="#5cc45a" stroke={ink} strokeWidth="4"/>
      {sides.map(s=><g key={s}><circle cx={s*6} cy="-8" r="5" fill="#fff" stroke={ink} strokeWidth="2"/><circle cx={s*6} cy="-9" r="2.4" fill={ink}/></g>)}
    </At>
  </g>
}
function Snakes({t,grow,slapL,slapR,front}:{t:number;grow:number;slapL:number;slapR:number;front:boolean}){
  return <>{SNAKE_A.map((_,i)=>{
    const slap=i===0?slapL:i===4?slapR:0
    if((slap>.02)!==front)return null
    const swing=i===0?-120*slapL:i===4?120*slapR:0
    return <Snake key={i} t={t} i={i} L={(66+30*slap)*grow} swing={swing}/>
  })}</>
}
export function Bee({t,ph=0}:{t:number;ph?:number}){
  const f=sin(t*70+ph)
  return <g stroke={ink} strokeWidth="3">
    <ellipse cx="-3" cy="-13" rx="8" ry={7+5*f} fill="#f2fbff" opacity=".95" transform="rotate(-25)"/>
    <ellipse cx="6" cy="-13" rx="7" ry={6+4*f} fill="#f2fbff" opacity=".95" transform="rotate(20)"/>
    <ellipse rx="16" ry="12" fill="#ffd23a"/>
    <path d="M-5 -11V11M5 -11V11" strokeWidth="5"/>
    <path d="M-16 0h-9" strokeWidth="4"/>
    <circle cx="11" cy="-2" r="2.6" fill={ink} stroke="none"/>
  </g>
}
function Bees({t,grow,jab}:{t:number;grow:number;jab:number}){
  return <>{seq(11).map(i=>{
    const a=(i*360/11+t*60)*R, r=(96-40*jab)*grow+7*sin(t*9+i)
    return <At key={i} x={r*sin(a)} y={-r*cos(a)} s={1.7*Math.min(1,grow*1.4)} w={cos(a)>0?1:-1}><Bee t={t} ph={i}/></At>
  })}</>
}
function Flower({t,grow}:{t:number;grow:number}){
  return <g stroke={ink} strokeWidth="4" transform={`scale(${grow})`}>
    {seq(14).map(i=><ellipse key={i} cy="-80" rx="24" ry="38" fill={i%2?'#ff6fa5':'#ffd83a'} transform={`rotate(${i*360/14+6*sin(t*3+i)})`}/>)}
    {seq(14).map(i=><ellipse key={'b'+i} cy="-60" rx="15" ry="22" fill="#ff9a3c" transform={`rotate(${(i+.5)*360/14})`}/>)}
  </g>
}
function Candy({t,grow,eaten}:{t:number;grow:number;eaten:number}){
  // 被吃的不會整顆不見，而是一顆一顆被咬出一個缺口（朝外）：吃到最後還是一整圈，只是缺一口一口的
  const n=14, bitten=Math.round(eaten*12)
  const order=[0,7,3,10,5,12,1,8,4,11,2,9,6,13]
  const bit=new Set(order.slice(0,bitten))
  const r=34, p=(deg:number)=>`${(r*Math.cos(deg*R)).toFixed(1)} ${(r*Math.sin(deg*R)).toFixed(1)}`
  const bite=`M0 -6L${p(-48)}A${r} ${r} 0 1 1 ${p(-132)}Z`
  return <g stroke="#b45a91" strokeWidth="4" transform={`scale(${grow*(1-.06*eaten)})`}>
    {seq(n).map(i=><g key={i} transform={`rotate(${i*360/n}) translate(0 ${-74+3*sin(t*5+i)})`}>
      {bit.has(i)?<path d={bite} fill={['#ffb3dc','#dcb0ff','#ffd3ec'][i%3]} strokeLinejoin="round"/>:<circle r={r} fill={['#ffb3dc','#dcb0ff','#ffd3ec'][i%3]}/>}
      <circle cx="-10" cy={bit.has(i)?4:-12} r="9" fill="#fff" stroke="none" opacity=".7"/>
      <rect x="6" y="2" width="9" height="4" rx="2" fill={['#4fd1ff','#ffe14d','#7ee36b'][i%3]} stroke="none" transform="rotate(30)"/>
    </g>)}
  </g>
}
function Snow({t,grow}:{t:number;grow:number}){
  return <g stroke="#9cb6d4" strokeWidth="4" transform={`scale(${grow})`}>
    {seq(14).map(i=><circle key={i} r="32" fill="#fff" transform={`rotate(${i*360/14}) translate(0 ${-72+3*sin(t*4+i)})`}/>)}
    {seq(14).map(i=><circle key={'b'+i} r="18" fill="#eef7ff" stroke="none" transform={`rotate(${(i+.5)*360/14}) translate(0 -66)`}/>)}
  </g>
}

function Eye({k,open,look,lookY,t}:{k:EyeK;open:number;look:number;lookY:number;t:number}){
  if(k==='shut')return <path d="M-12 -2Q0 7 12 -2" fill="none" strokeWidth="6"/>
  if(k==='squeeze')return <path d="M-12 -7L6 0L-12 7" fill="none" strokeWidth="6"/>
  if(k==='happy')return <path d="M-12 5Q0 -12 12 5" fill="none" strokeWidth="6"/>
  if(k==='dizzy')return <g transform={`rotate(${t*500})`}><path d="M0 0m-11 0a11 11 0 1 0 11 -11a7 7 0 1 0 -4 9" fill="none" strokeWidth="4"/></g>
  if(k==='wide')return <g><circle r="17" fill="#fff" strokeWidth="5"/><circle cx={look*.9} cy={lookY*.9} r="7.5" fill={ink} stroke="none"/></g>
  return <g transform={`translate(${look} ${lookY}) scale(1 ${Math.max(.08,open)})`}>
    <ellipse rx="10.5" ry="14" fill={ink} stroke="none"/><circle cx="-3" cy="-6" r="4.2" fill="#fff" stroke="none"/>
  </g>
}
function Mouth({f,m,t}:{f:Face;m:number;t:number}){
  if(f==='grin')return <g><path d="M-24 30Q0 64 24 30Z" fill="#a52f4f" strokeWidth="5"/><path d="M-12 46Q0 40 12 46Q0 58 -12 46Z" fill="#ff7b8f" stroke="none"/></g>
  if(f==='laugh')return <g><ellipse cy="42" rx={18+6*m} ry={10+8*m} fill="#a52f4f" strokeWidth="5"/><ellipse cy={48+4*m} rx="9" ry="5" fill="#ff7b8f" stroke="none"/></g>
  if(f==='open')return <ellipse cy={36+6*m} rx={9+9*m} ry={5+15*m} fill="#8e2646" strokeWidth="5"/>
  if(f==='roar')return <g><ellipse cy={40} rx={20+8*m} ry={10+16*m} fill="#8e2646" strokeWidth="5"/>
    {sides.map(s=><path key={s} d={`M${s*13} ${30-8*m}l${s*-5} 11l${s*-5} -11Z`} fill="#fff" strokeWidth="2"/>)}</g>
  if(f==='o')return <ellipse cy="38" rx="8" ry="10" fill="#8e2646" strokeWidth="5"/>
  if(f==='frown')return <path d="M-13 41Q0 31 13 41" fill="none" strokeWidth="5"/>
  if(f==='chatter'){const j=abs(sin(t*40))*5;return <g><rect x="-16" y={30-j/2} width="32" height={12+j} rx="5" fill="#fff" strokeWidth="4"/><path d={`M-16 ${36}H16M-6 ${30-j/2}V${42+j/2}M6 ${30-j/2}V${42+j/2}`} strokeWidth="2"/></g>}
  return <path d="M0 15V29M-15 29Q-7 38 0 29Q7 38 15 29" fill="none" strokeWidth="5"/>
}

function Lion({p,f,t}:{p:LP;f:Look;t:number}){
  const hip=-50+p.drop
  const face=mix(gold,'#ff9a8c',p.swell)
  const tailA=p.tail+10*sin(t*3)
  const mane=f.mane
  const arms=sides.map(s=><Limb key={s} x={s*40} y={-108+p.drop} a={s<0?p.aL:p.aR} e={s<0?p.eL:p.eR} l1={33*p.reach} l2={32*p.reach} s={s} w={21} color={gold}>
    <Paw color={gold}/>
  </Limb>)
  return <At x={p.x} y={p.y}><g transform={`rotate(${p.r} 0 -100) scale(${p.w*p.s*(1+(1-p.sq)*.9)} ${p.s*p.sq})`} strokeLinecap="round" strokeLinejoin="round">
    <g transform={`rotate(${tailA} 22 ${hip+8})`}>
      <path d={`M22 ${hip+8}Q96 ${hip+20} 100 ${hip-34}Q104 ${hip-70} ${92+8*sin(t*4)} ${hip-80}`} fill="none" stroke={ink} strokeWidth="17"/>
      <path d={`M22 ${hip+8}Q96 ${hip+20} 100 ${hip-34}Q104 ${hip-70} ${92+8*sin(t*4)} ${hip-80}`} fill="none" stroke={gold} strokeWidth="8"/>
      <At x={92+8*sin(t*4)} y={hip-86} r={20*sin(t*4)}><path d="M0 18C-22 10 -20 -16 0 -22C8 -10 22 -6 14 12Z" fill="#d6531d" stroke={ink} strokeWidth="5"/></At>
    </g>
    {sides.map(s=><Limb key={s} x={s*24} y={hip} a={s<0?p.lL:p.lR} e={s<0?p.kL:p.kR} l1={24} l2={26} s={s} w={24} color={gold}>
      <g stroke={ink} strokeWidth="5"><ellipse cy="6" rx="21" ry="13" fill={gold}/><path d="M-7 13v5M0 14v5M7 13v5" strokeWidth="3"/></g>
    </Limb>)}
    {p.hot>0&&<ellipse cy={hip+12} rx={44} ry={20} fill="#ff3b3b" opacity={.8*p.hot} stroke="none"/>}
    <g transform={`rotate(${p.lean} 0 ${hip})`}>
      <ellipse cy={-88+p.drop} rx="48" ry="50" fill={gold} stroke={ink} strokeWidth="6"/>
      <ellipse cy={-74+p.drop} rx="30" ry="33" fill={cream}/>
      {p.hs>1.25&&arms}
      <g transform={`translate(${p.hx} ${-150+p.drop+p.hy}) rotate(${p.hr}) scale(${p.hs})`} stroke={ink}>
        {mane==='hair'&&<Hair t={t} fluff={p.fluff} grow={p.grow} wind={p.wind}/>}
        {mane==='snake'&&<Snakes t={t} grow={p.grow} slapL={p.slapL} slapR={p.slapR} front={false}/>}
        {mane==='bee'&&<Bees t={t} grow={p.grow} jab={p.jab}/>}
        {mane==='flower'&&<Flower t={t} grow={p.grow}/>}
        {mane==='candy'&&<Candy t={t} grow={p.grow} eaten={p.eaten}/>}
        {mane==='snow'&&<Snow t={t} grow={p.grow}/>}
        {sides.map(s=><At key={s} x={s*44} y={-36} r={s*p.ear}>
          <g transform={s>0?`translate(0 ${-16*(p.earS-1)}) scale(1 ${p.earS})`:undefined}>
            <circle r="18" fill={face} strokeWidth="5"/><circle r="9" fill={pink} stroke="none"/>
          </g>
        </At>)}
        <ellipse rx="60" ry="52" fill={face} strokeWidth="6"/>
        {mane==='none'&&<path d="M-34 -36Q-18 -47 2 -46" fill="none" stroke="#fff" strokeWidth="7" opacity=".75"/>}
        {sides.map(s=><ellipse key={s} cx={s*40} cy="15" rx="13" ry="8" fill="#ff6f86" stroke="none" opacity={.35+.6*p.blush}/>)}
        {sides.map(s=><path key={s} d={`M${s*11} ${-28-7*p.brow}L${s*35} ${-31-7*Math.max(p.brow,0)+5*Math.min(p.brow,0)}`}
          stroke={mane==='snow'?'#fff':ink} strokeWidth={mane==='snow'?12:6} fill="none"/>)}
        {sides.map(s=><g key={s} transform={`translate(${s*23} -8)`} strokeWidth="5"><Eye k={f.eyes} open={p.open} look={p.look} lookY={p.lookY} t={t}/></g>)}
        {sides.map(s=><ellipse key={s} cx={s*14} cy="20" rx="19" ry="15" fill={cream} strokeWidth="4"/>)}
        {sides.map(s=><g key={s} fill={ink} stroke="none">{[0,1,2].map(i=><circle key={i} cx={s*(10+i*6)} cy={22+(i%2)*5} r="1.8"/>)}</g>)}
        <g strokeWidth="5"><Mouth f={f.face} m={p.mouth} t={t}/></g>
        <path d="M-12 4Q0 -3 12 4Q5 15 0 16Q-5 15 -12 4Z" fill="#6e3326" strokeWidth="3"/>
        {mane==='snow'&&p.beard>0&&<path d={`M-44 22Q-38 ${60+90*p.beard} ${4*sin(t*3)} ${70+130*p.beard}Q38 ${60+90*p.beard} 44 22Q0 44 -44 22Z`}
          fill="#fff" stroke="#9cb6d4" strokeWidth="5"/>}
        {sides.map(s=>{const k=s<0?p.markL:p.markR;return k>0&&<g key={s} opacity={k} transform={`translate(${s*38} 6)`}>
          {[-1,0,1].map(j=><path key={j} d={`M${j*7} -12v24`} stroke="#ff4d5e" strokeWidth="5"/>)}</g>})}
        {mane==='snake'&&<Snakes t={t} grow={p.grow} slapL={p.slapL} slapR={p.slapR} front/>}
      </g>
      {p.hs<=1.25&&arms}
    </g>
    {p.wet>0&&seq(6).map(i=><ellipse key={i} cx={-50+i*20} cy={-40+((t*180+i*37)%90)} rx="4" ry="7" fill="#7fdcff" stroke={ink} strokeWidth="2" opacity={p.wet}/>)}
  </g></At>
}
// 頭的中心在舞台上的位置（擺東西到頭上用）
function headAt(p:LP){
  const hip=-50+p.drop
  const lx=p.hx, ly=-150+p.drop+p.hy-hip
  const a=p.lean*R
  const x=lx*cos(a)-ly*sin(a), y=lx*sin(a)+ly*cos(a)+hip
  const sx=p.w*p.s*(1+(1-p.sq)*.9), sy=p.s*p.sq
  return [p.x+x*sx,p.y+y*sy] as const
}

// ── 配角與道具 ──────────────────────────────────────
const MOUSE={x:70,y:405,r:0,s:.6,run:0,hop:0,w:1,laugh:0,wet:0,nib:0}
type MP=typeof MOUSE
function Mus({m,t,ph}:{m:MP;t:number;ph:number}){
  const lr=m.laugh
  // 笑：往後仰、抖著跳；笑到超過 1 就整隻倒在地上踢腳
  const roll=Math.max(0,lr-1)
  const rr=m.r-(22+60*roll)*Math.min(lr,1)+12*Math.min(lr,1)*sin(t*19+ph)
  const hy=m.hop+18*Math.min(lr,1)*abs(sin(t*10+ph))*(1-roll)
  return <At x={m.x} y={m.y-hy} r={rr} s={m.s} w={m.w}>
    <g transform="translate(0 -94)"><Mouse t={t+ph} run={Math.max(m.run,lr*.7)} crawl={0} nibble={m.nib} contact={0}/></g>
    {m.wet>0&&seq(4).map(i=><ellipse key={i} cx={-40+i*26} cy={-60+((t*160+i*29)%70)} rx="6" ry="10" fill="#7fdcff" stroke={ink} strokeWidth="3" opacity={m.wet}/>)}
  </At>
}
function Swallow({t,flap=1}:{t:number;flap?:number}){
  const f=sin(t*24)*flap
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <g transform={`rotate(${-20+50*f} -4 -6)`}><path d="M-4 -6Q-28 -62 -64 -60Q-30 -30 -14 2Z" fill="#22397e"/></g>
    <path d="M-20 0L-80 -18L-52 5L-82 26Z" fill="#22397e"/>
    <ellipse rx="31" ry="17" fill="#2d4ba0"/>
    <ellipse cx="-2" cy="8" rx="22" ry="8" fill="#fff" stroke="none"/>
    <circle cx="27" cy="-6" r="15" fill="#2d4ba0"/>
    <circle cx="33" cy="3" r="8" fill="#ec4a3c" stroke="none"/>
    <circle cx="31" cy="-10" r="4" fill="#fff" stroke="none"/><circle cx="32" cy="-10" r="2.2" fill={ink} stroke="none"/>
    <path d="M41 -7L54 -3L41 1Z" fill={ink}/>
    <g transform={`rotate(${25-55*f} 0 -6)`}><path d="M0 -6Q-8 -66 -44 -74Q-20 -36 -10 2Z" fill="#3e62c4"/></g>
  </g>
}
function Baby({t,ph,open}:{t:number;ph:number;open:number}){
  // 張大嘴討吃的小燕子：嘴一直是開的，開開合合
  const b=open*(.65+.35*abs(sin(t*9+ph)))
  return <g stroke={ink} strokeWidth="3.5">
    <circle r="17" fill="#6f7fae"/><circle cy="9" r="9" fill="#fff" stroke="none"/>
    {sides.map(s=><g key={s}><circle cx={s*9} cy={-7} r={5} fill="#fff" strokeWidth="2.5"/><circle cx={s*9} cy={-6} r={2.6} fill={ink} stroke="none"/></g>)}
    <path d={`M-13 2Q0 ${10+12*b} 13 2Z`} fill="#ff6f86" strokeWidth="2.5"/>
    <path d={`M-13 2L0 ${-6-8*b}L13 2Z`} fill="#ffcb2f" transform={`translate(0 ${-2*b})`}/>
    <path d={`M-12 3L0 ${10+12*b}L12 3`} fill="none" stroke="#ffa21f" strokeWidth="4"/>
  </g>
}
function Nest({t,babies,cheer}:{t:number;babies:number;cheer:number}){
  return <g>
    {babies>0&&seq(3).map(i=><At key={i} x={(i-1)*62} y={-118-(62-14*abs(i-1))*babies-16*cheer*abs(sin(t*10+i))} s={1.95}><Baby t={t} ph={i*1.3} open={1}/></At>)}
    <g transform="translate(0 -62) scale(.78)"><Hair t={t*.5}/><circle r="36" fill="#7a3216" stroke={ink} strokeWidth="5"/></g>
  </g>
}
function CloudGuy({t,gray,strain}:{t:number;gray:number;strain:number}){
  const c=mix('#ffffff','#8e97ad',gray)
  return <g stroke={mix('#c9d3ff','#5b627a',gray)} strokeWidth="7" strokeLinejoin="round">
    <path d="M-120 22C-160 0 -128 -48 -86 -38C-82 -96 4 -104 20 -58C56 -96 120 -64 104 -30C150 -32 152 20 112 26Z" fill={c}/>
    <g stroke={ink} strokeWidth="4" transform={`translate(${3*strain*sin(t*50)} 0)`}>
      {sides.map(s=>strain>.4?<path key={s} d={`M${s*28-9} -12l9 6l-9 6`} transform={s<0?'scale(-1 1) translate(0 0)':undefined} fill="none" strokeWidth="5"/>
        :<ellipse key={s} cx={s*26} cy="-8" rx="6" ry="9" fill={ink} stroke="none"/>)}
      <path d={strain>.4?'M-14 12Q-7 6 0 12Q7 18 14 12':'M-12 8Q0 20 12 8'} fill="none" strokeWidth="5"/>
      {sides.map(s=><ellipse key={s} cx={s*46} cy="8" rx="10" ry="6" fill="#ff9cb4" stroke="none" opacity=".7"/>)}
    </g>
  </g>
}
function Cup({t,steam}:{t:number;steam:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <ellipse cy="-4" rx="102" ry="17" fill="#ffe3ee"/>
    <path d="M70 -76C122 -84 120 -24 64 -30" fill="none" strokeWidth="18"/>
    <path d="M70 -76C122 -84 120 -24 64 -30" fill="none" stroke="#fff" strokeWidth="9"/>
    <path d="M-80 -100Q-78 -10 0 -10Q78 -10 80 -100Z" fill="#fff"/>
    <path d="M-76 -62Q0 -44 76 -62" fill="none" stroke="#ff8db3" strokeWidth="9"/>
    <ellipse cy="-99" rx="78" ry="15" fill="#b8682a"/>
    {steam>0&&seq(3).map(i=><path key={i} d={`M${-40+i*40} -120q-14 -20 0 -40t0 -40`} transform={`translate(${6*sin(t*5+i)} ${-((t*40+i*20)%30)})`}
      fill="none" stroke="#fff" strokeWidth="7" opacity={steam*.85}/>)}
  </g>
}
function Fish({t}:{t:number}){
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <path d={`M-30 0L-52 ${-16+6*sin(t*20)}L-50 ${16+6*sin(t*20)}Z`} fill="#ff8c3a"/>
    <ellipse rx="34" ry="20" fill="#ffb03a"/>
    <path d="M-6 -18Q4 -6 -6 18" fill="none" stroke="#ff8c3a" strokeWidth="5"/>
    <circle cx="18" cy="-4" r="6" fill="#fff"/><circle cx="19" cy="-4" r="3" fill={ink} stroke="none"/>
    <ellipse cx="32" cy="6" rx="4" ry="5" fill="#d2465e" stroke="none"/>
  </g>
}
function Drops({x,y,k,n=10,spread=150,color='#7fdcff',dir=0}:{x:number;y:number;k:number;n?:number;spread?:number;color?:string;dir?:number}){
  if(k<=0||k>=1)return null
  return <>{seq(n).map(i=>{
    const a=(dir+(i/(n-1)-.5)*spread)*R, d=40+150*k*(.7+.3*sin(i*3))
    return <ellipse key={i} cx={x+d*sin(a)} cy={y-d*cos(a)+120*k*k} rx={8*(1-k*.5)} ry={12*(1-k*.5)} fill={color} stroke={ink} strokeWidth="3"/>
  })}</>
}
function Puff({x,y,k,s=1,color='#fff'}:{x:number;y:number;k:number;s?:number;color?:string}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} s={s*(.5+.8*k)}>{seq(7).map(i=><circle key={i} cx={55*cos(i*.9)*(.6+k)} cy={40*sin(i*.9)*(.6+k)} r={30*(1-k*.6)}
    fill={color} stroke="#c9d3ef" strokeWidth="4" opacity={1-k*.6}/>)}</At>
}

// ── 舞台：草地、河、大樹（cy＝鏡頭往上看多少） ───────────────
const BRANCH_Y=-48
function Land({t,cx,cy,bend}:{t:number;cx:number;cy:number;bend:number}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="450" gradientUnits="userSpaceOnUse"><stop stopColor="#5fc6f6"/><stop offset="1" stopColor="#fff6c4"/></linearGradient></defs>
    <rect x="-400" y="-300" width="1600" height="1050" fill={`url(#${id})`}/>
    <circle cx="330" cy={64+cy*.15} r="40" fill="#fff1a2" stroke="#fffbe455" strokeWidth="16"/>
    {[0,1,2].map(i=><At key={i} x={(i*330+t*14)%1000-110} y={56+i*44+cy*.3} s={.8}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#ffffffaa"/></At>)}
    <g transform={`translate(${cx*.5} ${cy*.55})`}>
      <path d="M-320 290Q-150 230 -20 300Q120 200 260 268T560 250T820 262T1120 262V700H-320Z" fill="#7cc4b4"/>
      <path d="M-320 320Q-160 280 -20 320Q160 262 330 312T820 296T1120 300V700H-320Z" fill="#62bb8a"/>
    </g>
    <g transform={`translate(${cx} ${cy})`}>
      <path d="M-300 342Q210 324 420 340T1100 334V800H-300Z" fill="#9bd865"/>
      {seq(12).map(i=><circle key={i} cx={(i*137)%560+20} cy={372+(i*41)%70} r="6" fill={i%2?'#fff36b':'#ff8fb1'}/>)}
      <path d="M745 356Q757 100 749 -310L795 -310Q787 100 801 356Z" fill="#8b5a3c" stroke={ink} strokeWidth="6"/>
      <path d="M500 470Q522 382 612 354Q690 332 1100 336V470Z" fill="#43b9dc" stroke="#2b8fb8" strokeWidth="6"/>
      {seq(8).map(i=><path key={i} d={`M${560+i*29%220+12*sin(t*2+i)} ${378+i*17%70}q14 5 40 0`} stroke="#ffffff99" strokeWidth="4" fill="none"/>)}
      <path d={`M756 ${BRANCH_Y-8}Q580 ${BRANCH_Y-6+bend*.6} 388 ${BRANCH_Y+bend}`} stroke={ink} strokeWidth="30" fill="none" strokeLinecap="round"/>
      <path d={`M756 ${BRANCH_Y-8}Q580 ${BRANCH_Y-6+bend*.6} 388 ${BRANCH_Y+bend}`} stroke="#9b6544" strokeWidth="20" fill="none" strokeLinecap="round"/>
      <ellipse cx={420} cy={BRANCH_Y-14+bend} rx="26" ry="12" fill="#5fbf5a" stroke={ink} strokeWidth="4" transform={`rotate(-20 420 ${BRANCH_Y-14+bend})`}/>
      {[[690,-330,90],[780,-370,84],[830,-300,80],[640,-260,70],[810,-210,76],[730,-230,80],[815,-40,56],[840,10,50]].map(([x,y,r],i)=>
        <circle key={i} cx={x+4*sin(t*1.5+i)} cy={y} r={r} fill={i%2?'#3f9a5c':'#4fae63'} stroke="#2d7a4a" strokeWidth="5"/>)}
    </g>
  </>
}

// ── 每一段戲 ───────────────────────────────────────
const HOME={x:470,y:400}
const ST={x:480,y:BRANCH_Y} // 站在樹枝上
const HANG={x:440,y:BRANCH_Y+202} // 吊在樹枝上（腳的位置）
const M1={...MOUSE,x:85}, M2={...MOUSE,x:350,w:1}
const CUP_X=215, NEST_X=650
type Out={zoom?:number;cy:number;L:LP;F:Look;m1:MP;m2:MP;bend?:number;back?:ReactNode;mid?:ReactNode;front?:ReactNode;nest?:number;babies?:number;cheer?:number;cup?:number;water?:number}
const look=(face:Face,eyes:EyeK,mane:ManeK):Look=>({face,eyes,mane})
const run=(t:number,k:number)=>({lL:4+26*k*sin(t*16),lR:4-26*k*sin(t*16),kL:-4-20*k*abs(sin(t*16)),kR:-4-20*k*abs(cos(t*16))})

function scene(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const L0={...LION}
  const giggle=(m:MP,amt:number)=>({...m,laugh:amt})
  switch(page+(c?':'+c:'')){
  case 'proud':{
    const L=track(t,{...L0,aL:42,eL:-100,aR:42,eR:-100},[
      [0,{}],[.35,{hr:-14,lean:-6,sq:.94,wind:20}],[.75,{hr:18,hy:-8,lean:8,sq:1.06,wind:-40}],[1.1,{hr:0,hy:0,lean:0,sq:1,wind:0}],
      [1.45,{aL:95,eL:85,aR:95,eR:85,sq:.92}],[1.9,{sq:1.04,hs:1.06,fluff:.2}],
      [2.15,{sq:.84,aL:60,eL:0,aR:60,eR:0,hs:1,fluff:0}],[2.5,{y:330,sq:1.1,w:-1,lL:30,lR:30,kL:-50,kR:-50,wind:60}],[2.85,{y:400,w:1,sq:.82,lL:4,lR:4,kL:-4,kR:-4,wind:-30}],[3.1,{sq:1,wind:0}],
      [3.35,{aR:155,eR:80,hr:-10,aL:42,eL:-100}],[3.6,{aR:120,eR:60,hr:-4,fluff:.25}],[3.85,{aR:160,eR:85,hr:-12,fluff:0}],[4.1,{aR:125,eR:60,hr:-4,fluff:.25}],
      [4.45,{aL:105,eL:5,aR:105,eR:5,lean:-6,hs:1.08,fluff:.35,hr:0,sq:1.03}],[4.9,{hr:12,look:7,lookY:-3}],
      [5.3,{hr:-6,look:-2,lookY:4,hs:1.04,fluff:.1,aL:40,eL:-20,aR:40,eR:-20}],[5.7,{hy:-8,lean:-10,mouth:.4,aL:60,aR:60}],[6.2,{hy:-12,lean:-14,mouth:.6,aL:70,aR:70,sq:1.04}]])
    const F=look(t<1.4?'smile':t<4.9?'grin':t<5.6?'o':'open',t>.6&&t<.9?'shut':t>2.3&&t<2.8?'happy':'open','hair')
    const seed=k(4.4,1.1)
    return {cy:0,L,F,m1:{...M1,nib:abs(sin(t*3))},m2:{...M2,hop:20*a(2.4,.6)},nest:0,front:<>
      {t>4.3&&seed<1&&<At x={700-205*seed+18*sin(t*6)} y={190+20*seed-24*sin(seed*PI)} r={t*90}>
        <circle r="4" fill="#fff" stroke={ink} strokeWidth="2"/>{seq(8).map(i=><path key={i} d="M0 0L0 -16" stroke="#fff" strokeWidth="3" transform={`rotate(${i*45})`}/>)}
      </At>}
      {seed>=1&&t<6.2&&<At x={495+3*sin(t*30)} y={268} r={t*60}><circle r="4" fill="#fff" stroke={ink} strokeWidth="2"/>{seq(8).map(i=><path key={i} d="M0 0L0 -14" stroke="#fff" strokeWidth="3" transform={`rotate(${i*45})`}/>)}</At>}
    </>}
  }
  case 'sneeze':{
    const L=track(t,{...L0,hy:-12,lean:-14,mouth:.6,aL:70,eL:-20,aR:70,eR:-20,sq:1.04},[
      [0,{}],[.45,{lean:-20,hy:-16,mouth:.85,sq:1.08,aL:95,aR:95,fluff:.25}],[.7,{lean:-12,hy:-10,mouth:.5,sq:1.02,fluff:.1}],
      [1.15,{lean:-26,hy:-18,mouth:1,sq:1.12,aL:110,aR:110,fluff:.35}],
      [1.32,{lean:24,hy:12,sq:.8,x:455,aL:20,eL:-20,aR:20,eR:-20,fluff:0,mouth:1}],[1.6,{lean:8,hy:4,sq:.92,x:440}],[1.85,{lean:0,hy:0,sq:1,mouth:0,x:445}],
      [2.15,{aL:150,eL:80,aR:150,eR:80,hr:6,look:4,lookY:-6}],[2.5,{hr:-8}],[2.85,{hr:8,sq:1.08,hs:1.08,mouth:1}],
      [3.25,{aL:60,eL:40,aR:60,eR:40,sq:1.12,hs:1.12,mouth:1,brow:1,hr:0}],
      [3.6,{sq:.84,aL:30,aR:30,eL:0,eR:0,hs:1,lookY:-8,look:6,hr:-10}],[4.0,{y:330,sq:1.12,aR:172,eR:0,x:470,lL:20,lR:20,kL:-40,kR:-40}],[4.35,{y:400,sq:.84,lL:4,lR:4,kL:-4,kR:-4}],
      [4.6,{sq:.86,aL:30,aR:30}],[5.0,{y:310,sq:1.14,aL:172,aR:172,eL:0,eR:0,lL:24,lR:24,kL:-50,kR:-50}],[5.35,{y:400,sq:.82,lL:4,lR:4,kL:-4,kR:-4}],
      [5.65,{sq:.92,aL:150,eL:85,aR:150,eR:85,hr:12,look:-6,mouth:.3,brow:.6}],[5.95,{hr:-12,look:6}],[6.2,{hr:0,look:0,sq:.94}]])
    const F=look(t<1.3?'open':t<1.85?'roar':t<2.85?'o':t<3.6?'open':t<5.65?'o':'frown',t<1.32&&t>1.0?'squeeze':t<1.85&&t>=1.32?'shut':t>2.85&&t<3.6?'wide':'open',t<1.32?'hair':'none')
    const fly=k(1.32,1.9)
    const [hx,hy]=headAt(L)
    return {cy:0,L,F,m1:{...M1,hop:30*a(1.4,.5),nib:t<1.3?abs(sin(t*3)):0},m2:{...M2,hop:36*a(1.45,.5),r:-20*span(1.4,2.5)},nest:Number(t>2.4),front:<>
      <Puff x={hx+30} y={hy+30} k={k(1.3,.7)} s={1.1}/>
      {t>=1.32&&fly<1&&<At x={(1-fly)**2*hx+2*fly*(1-fly)*690+fly*fly*780} y={(1-fly)**2*(hy-20)+2*fly*(1-fly)*110+fly*fly*-150} r={600*fly} s={1-.3*fly}><Hair t={t} wind={30}/></At>}
      {t>1.32&&t<1.9&&sides.map(s=><path key={s} d={`M${hx+s*70} ${hy-70}l${s*24} -24`} stroke={ink} strokeWidth="6" strokeLinecap="round"/>)}
    </>}
  }
  case 'cat':{
    const L=track(t,{...L0,x:470,sq:.94,aL:150,eL:85,aR:150,eR:85,mouth:.3,brow:.6},[
      [0,{}],[.35,{aL:20,eL:-10,aR:20,eR:-10,sq:1,brow:0,mouth:0}],[.8,{hr:-14,look:-8,lookY:2}],[1.25,{brow:-1,hr:-10,sq:.98}],
      [1.75,{sq:.84,lean:6,aL:40,eL:-40,aR:40,eR:-40}],[2.2,{sq:1.12,lean:-10,aL:135,eL:40,aR:135,eR:40,hs:1.12,mouth:1,ear:-10}],[2.6,{sq:1.1}],
      [3.0,{sq:.9,lean:6,aL:12,eL:-6,aR:12,eR:-6,hs:1,mouth:0,ear:30,brow:.8,blush:1,hr:0}],
      [3.5,{aL:150,eL:85,aR:150,eR:85,lean:14,sq:.88,hr:10}],[3.9,{hr:-10}],[4.3,{hr:10}],
      // 4.7 不服氣，再跳起來吼一次 → 還是喵 → 垂頭喪氣
      [4.7,{lean:0,sq:.84,aL:40,eL:-40,aR:40,eR:-40,ear:10,brow:-1,hr:0,blush:0}],[5.0,{y:330,sq:1.14,aL:150,eL:20,aR:150,eR:20,hs:1.12,mouth:1,lL:20,lR:20,kL:-40,kR:-40}],
      [5.3,{y:400,sq:.86,lL:4,lR:4,kL:-4,kR:-4}],[5.55,{sq:1,hs:1,mouth:0}],[5.85,{sq:.9,aL:14,aR:14,eL:-8,eR:-8,hy:8,blush:1,brow:.8}],[6.2,{sq:1,hy:0,blush:.3}]])
    const F=look(t<1.25?'smile':t<1.75?'frown':t<2.95?'roar':t>=4.95&&t<5.55?'roar':'frown',t>3.4&&t<4.6?'squeeze':t>=4.95&&t<5.55?'squeeze':'open','none')
    const lm1=track(t,{...M1,laugh:0},[[0,{}],[.5,{hop:20}],[.9,{hop:0,laugh:1}],[2.9,{laugh:1}],[3.3,{laugh:1.3,r:-60,x:165}],[5.6,{laugh:1,x:165}],[6.2,{laugh:.5,r:0,x:M1.x}]])
    const lm2=track(t,{...M2,laugh:0},[[0,{}],[.6,{hop:26}],[1.0,{hop:0,laugh:1}],[3.0,{laugh:1}],[3.3,{laugh:1.4}],[6.2,{laugh:.5}]])
    const [hx,hy]=headAt(L)
    return {cy:0,L,F,m1:lm1,m2:lm2,nest:1,front:<>
      {t>2.2&&t<3.2&&<At x={hx-165} y={hy-50} s={1.3*span(2.2,3.15,.2)} r={-6+4*sin(t*20)}>
        <path d="M-58 -44H58Q74 -44 74 -28V28Q74 44 58 44H40L66 70L14 44H-58Q-74 44 -74 28V-28Q-74 -44 -58 -44Z" fill="#fff" stroke={ink} strokeWidth="6"/>
        <Icon x={0} y={0} s={62}>🐱</Icon>
      </At>}
      {t>5.05&&t<6&&<At x={hx-150} y={hy-40} s={span(5.05,5.95,.15)} r={8*sin(t*20)}>
        <path d="M-58 -44H58Q74 -44 74 -28V28Q74 44 58 44H40L66 70L14 44H-58Q-74 44 -74 28V-28Q-74 -44 -58 -44Z" fill="#fff" stroke={ink} strokeWidth="6"/>
        <Icon x={0} y={0} s={62}>🐱</Icon>
      </At>}
    </>}
  }
  case 'fake:蛇':{
    const L=track(t,{...L0},[
      [0,{}],[.3,{aR:150,eR:85,hr:-10,look:-8,lookY:-4}],[.55,{hr:-4}],[.8,{hr:-10}],[1.05,{aR:14,eR:-8,look:-10,lookY:-8,hr:-14}],
      [1.5,{look:-2,lookY:-10,hr:-4}],[1.75,{sq:.86,hr:6,aL:120,eL:60,aR:120,eR:60}],[1.95,{sq:.9}],
      [2.25,{sq:1,aL:14,eL:-8,aR:150,eR:85,hr:0,lookY:-8}],[2.6,{aL:42,eL:-100,aR:42,eR:-100,lean:-6,hs:1.05}],[2.9,{hr:8,lean:-8}],
      [3.05,{hr:2}],[3.25,{hr:26,hx:8,x:480,sq:.94,markL:1}],[3.55,{hr:6,hx:0}],[3.75,{hr:-26,hx:-8,x:462,markR:1}],[4.0,{hr:-6,hx:0}],
      [4.2,{sq:.8,hy:10}],[4.4,{sq:1.05,hy:0,aL:160,aR:160,eL:20,eR:20}],[5.5,{x:470,aL:150,aR:170}],
      [5.75,{hr:-24}],[5.95,{hr:24}],[6.15,{hr:-24}],[6.35,{hr:20}],[6.6,{hr:0,aL:40,aR:40,eL:-10,eR:-10,sq:.92}],
      [7.0,{aL:140,eL:100,aR:140,eR:100,sq:1,lean:4}],[7.2,{y:335,lean:-16,lL:40,kL:-60,sq:1.1}],[7.4,{y:400,lean:0,lL:4,kL:-4,sq:.86}],
      [7.6,{y:335,lean:16,lR:40,kR:-60,sq:1.1,markL:.3,markR:.3}],[7.8,{y:400,lean:0,lR:4,kR:-4,sq:.94}],[8,{...L0,lean:0,markL:0,markR:0}]])
    const runK=span(4.4,5.6,.2)
    L.x+=95*sin((t-4.4)*4.6)*runK; Object.assign(L,(()=>{const r=run(t,runK);return {lL:L.lL+r.lL-4,lR:L.lR+r.lR-4,kL:L.kL+r.kL+4,kR:L.kR+r.kR+4}})())
    L.y-=18*runK*abs(sin(t*8))
    L.grow=e(1.9,.5)
    L.slapL=a(3.0,.45); L.slapR=a(3.5,.45)
    const flee=k(6.0,.8)
    const F=look(t<1.75?'frown':t<2.25?'o':t<3.05?'grin':t<6.6?'open':'frown',t>1.65&&t<2.0?'squeeze':t>6.5&&t<7.0?'dizzy':t>3.1&&t<4.4?'wide':'open',t<1.9||t>=6.0?'none':'snake')
    L.mouth=t>4.4&&t<6.6?.8+.2*sin(t*20):L.mouth
    const [hx,hy]=headAt(L)
    return {cy:0,L,F,m1:giggle(M1,.5+.5*span(3.2,6.5)),m2:giggle(M2,.5+.5*span(3.3,6.5)),nest:1,front:<>
      {flee>0&&flee<1&&SNAKE_A.map((ang,i)=><At key={i} x={hx+sin(ang*R)*(60+520*flee)} y={hy-cos(ang*R)*(60+380*flee)+300*flee*flee} r={ang+720*flee}>
        <g transform="translate(0 40)"><Snake t={t} i={i} L={66} swing={0}/></g></At>)}
      <Pop x={hx} y={hy-60} k={k(1.86,.45)} color="#7be36b"/>
    </>}
  }
  case 'fake:蜂':{
    const L=track(t,{...L0},[
      [0,{}],[.3,{aL:30,eL:-150,hr:8,look:-8,lookY:-4}],[.6,{hr:2}],[.9,{hr:8}],[1.15,{aL:14,eL:-8,hr:-12,look:-10,lookY:-8}],
      [1.55,{lookY:-10,hr:-4}],[1.8,{sq:.86,aL:120,eL:60,aR:120,eR:60}],[2.0,{sq:.92}],
      [2.3,{sq:1,aL:14,eL:-8,aR:14,eR:-8,lookY:-8,hr:0}],[2.55,{aL:100,eL:60,aR:40,eR:-30,lean:8}],[2.75,{aL:40,eL:-30,aR:100,eR:60,lean:-8}],[2.95,{aL:100,eL:60,aR:40,eR:-30,lean:6}],
      [3.15,{lean:0,aL:60,eL:0,aR:60,eR:0,jab:0}],[3.3,{jab:1,sq:.9}],[3.45,{jab:0}],[3.6,{jab:1}],[3.8,{jab:0,swell:.4,hs:1.25}],
      [4.3,{hs:1.85,swell:1,aL:110,aR:110,eL:30,eR:30,sq:1.02}],[4.5,{y:390}],[5.2,{y:362,x:450,lL:30,lR:10,kL:-40,kR:-10,r:8}],[5.45,{y:352,x:440,r:-6}],
      [5.6,{hs:1.7}],[6.0,{x:330,y:300,r:-160,hs:1.35}],[6.35,{x:540,y:300,r:-330,hs:1.15}],[6.7,{x:420,y:340,r:-560,hs:1.02,swell:.2}],
      [6.95,{x:470,y:400,r:-720,hs:1,sq:.68,swell:0,lL:40,lR:40,kL:-20,kR:-20,aL:100,aR:100}],[7.25,{sq:1.1,lL:4,lR:4,kL:-4,kR:-4}],[7.5,{sq:.95,aL:30,aR:30,eL:-10,eR:-10}],
      [7.7,{hr:-16,lean:-10}],[7.85,{hr:14,lean:8}],[8,{...L0,r:-720}]])
    L.r=((L.r%360)+360)%360; if(L.r>180)L.r-=360
    const legs=span(4.4,5.6,.2)
    L.lL+=25*legs*sin(t*14); L.lR-=25*legs*sin(t*14)
    L.y+=8*legs*sin(t*5)
    const floatK=span(4.5,6.9,.3)
    L.grow=e(1.9,.6)*(1-e(4.4,.6))
    const F=look(t<1.8?'smile':t<2.3?'o':t<3.2?'grin':t<4.4?'o':t<5.6?'open':t<6.95?'roar':'frown',t>1.7&&t<2.05?'squeeze':t>=3.2&&t<4.4?'wide':t>6.95&&t<7.6?'dizzy':'open',t<1.9||t>=4.9?'none':'bee')
    L.mouth=t>=5.6&&t<6.95?.6+.3*sin(t*30):L.mouth
    const [hx,hy]=headAt(L)
    const away=k(4.4,.9)
    return {cy:0,L,F,m1:giggle(M1,.5+.5*span(4.3,7)),m2:{...giggle(M2,.5),hop:40*a(6.9,.4)},nest:1,front:<>
      {away>0&&away<1&&seq(9).map(i=><At key={i} x={hx+(90+600*away)*cos(i*.7)} y={hy+(90+400*away)*sin(i*.7)-200*away} w={cos(i*.7)>0?1:-1} s={1.1}><Bee t={t} ph={i}/></At>)}
      {t>3.25&&t<4.4&&[0,1,2].map(i=><Icon key={i} x={hx+[-70,60,0][i]} y={hy+[-40,-50,-95][i]} s={34*a(3.25+i*.25,.5)}>💥</Icon>)}
      {t>5.6&&t<6.95&&[0,1,2,3].map(i=><Puff key={i} x={hx-90*cos((t-i*.1)*9)} y={hy+40*sin((t-i*.1)*7)} k={(t*2.4+i*.25)%1} s={.5}/>)}
      <Puff x={470} y={392} k={k(6.95,.6)} s={.9} color="#fff4d6"/>
      {floatK>0&&<ellipse cx={L.x} cy={404} rx={60*(1-.004*(400-L.y))} ry={10} fill="#2f5d2a" opacity={.25*floatK}/>}
    </>}
  }
  default:return scene2(page,c,t)
  }
}

function scene2(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const L0={...LION}
  const S5={...L0,aL:160,eL:0,aR:160,eR:0,hy:-6,lookY:-8,look:4,hr:-8}
  const giggle=(m:MP,amt:number)=>({...m,laugh:amt})
  switch(page+(c?':'+c:'')){
  case 'spot':{
    const L=track(t,{...L0},[
      [0,{}],[.3,{aR:150,eR:0,hy:-6,lookY:-8,look:5,hr:-10}],[.8,{aR:165,lean:-6}],[1.2,{aR:140,lean:0}],[1.6,{aR:165,hr:-14,aL:40,eL:-20}],[2.0,{aR:140}],[2.4,{aR:165}],
      [2.9,{aR:150,aL:14,eL:-8}],[3.3,{sq:.84,aL:40,aR:40,eR:-20}],[3.65,{y:300,sq:1.15,aL:176,eL:0,aR:176,eR:0,lL:10,lR:10,kL:-30,kR:-30}],[3.95,{y:290}],[4.2,{y:400,sq:.82,lL:4,lR:4,kL:-4,kR:-4}],
      [4.45,{sq:.86,aL:50,aR:50}],[4.8,{y:260,sq:1.18,aL:176,aR:176,lL:20,lR:20,kL:-50,kR:-50}],[5.1,{y:405,sq:.75,drop:30,lL:70,lR:70,kL:-30,kR:-30,aL:90,aR:90,eL:20,eR:20}],
      [5.35,{sq:1.05}],[5.6,{drop:0,lL:4,lR:4,kL:-4,kR:-4,y:400,sq:1,aL:60,aR:60}],[6.2,{...S5}]])
    L.y-=6*abs(sin(t*9))*e(5.7,.4)
    // 鏡頭往上看、同時拉遠：樹頂的頭髮和下面的獅子同一個畫面
    const cy=130*span(.5,2.5,1)
    const zoom=1-.3*span(.5,2.5,1)
    const F=look(t<2.9?'o':t<5.1?'open':t<5.6?'o':'o',t>5.05&&t<5.4?'squeeze':'open','none')
    const sw=t*2.2
    return {zoom,cy,L,F,m1:giggle(M1,.3+.6*a(5.05,1)),m2:giggle(M2,.3+.6*a(5.1,1)),nest:1,front:<>
      <At x={NEST_X+130*cos(sw)} y={-170+50*sin(sw*2)} w={-sin(sw)>0?1:-1} s={1}><Swallow t={t}/></At>
      <Puff x={470} y={400} k={k(5.1,.6)} s={.9} color="#fff4d6"/>
    </>}
  }
  case 'lift:雲':{
    const L=track(t,{...S5},[
      [0,{}],[.2,{sq:.86}],[.45,{y:340,sq:1.12,lL:10,lR:10,kL:-30,kR:-30}],[.7,{y:400,sq:.86,lL:4,lR:4,kL:-4,kR:-4}],[.95,{sq:1}],
      [1.3,{look:-4,lookY:-10,hr:-14,aL:14,aR:14,eL:-8,eR:-8}],[1.86,{look:0,lookY:-10,hr:0}],[2.0,{sq:1,aL:60,aR:60}],
      [2.35,{sq:.84}],[2.6,{y:372,sq:1.12,aL:172,aR:172,eL:0,eR:0,lL:14,lR:14,kL:-20,kR:-20,reach:1.45}],
      [3.0,{y:380}],[4.4,{y:275,lL:30,lR:6,kL:-50,kR:-10}],[4.75,{y:268,lL:6,lR:30,kL:-10,kR:-50}],
      [5.0,{y:272}],[5.65,{y:400,reach:1,sq:.55,aL:100,aR:100,eL:0,eR:0,lL:60,lR:60,kL:-20,kR:-20}],[6.0,{sq:.62}],
      [6.3,{sq:1.12,lL:4,lR:4,kL:-4,kR:-4,aL:30,aR:30}],[6.55,{sq:.94}],[6.8,{hr:-22,sq:1}],[7.0,{hr:22}],[7.2,{hr:-16}],[7.45,{hr:0}],[8,{...S5}]])
    const lift=e(3,1.6)*(1-k(4.9,.75))
    const cy=Math.max(0,70*lift)
    const fall=k(5.0,.65)
    const legs=span(3.1,4.9,.3)
    L.lL+=20*legs*sin(t*12); L.lR-=20*legs*sin(t*12)
    // 雲：落點那一刻冒出來 → 降到他手上 → 抓住以後跟著他的手（雲在手上方）
    const paws=L.y-108-65*L.reach
    const cloudY=t<2.6?110+(paws-40-110)*e(2.0,.6):paws-40
    const F=look(t<1.3?'o':t<2.6?'smile':t<4.4?'grin':t<5.0?'o':t<6.3?'open':'frown',t>5.6&&t<6.2?'squeeze':t>=4.4&&t<5.6?'wide':'open','none')
    const pop=e(1.86,.4)
    const gone=t>4.95
    return {cy,L,F,m1:giggle(M1,.3+.7*span(5.6,7.6)),m2:giggle(M2,.3+.7*span(5.65,7.6)),nest:1,mid:<>
      {!gone&&<At x={470+8*sin(t*2)*(t<2.6?1:0)} y={cloudY} s={1.3*pop*(1+.06*sin(t*3))} r={4*sin(t*2)}><CloudGuy t={t} gray={e(4.3,.6)} strain={e(3.4,.5)}/></At>}
    </>,front:<>
      <Puff x={470} y={cloudY} k={k(4.95,.6)} s={1.8} color="#cfd6e8"/>
      {t>4.95&&t<7.2&&seq(26).map(i=><ellipse key={i} cx={330+i*37%300} cy={(cloudY+cy+(t-4.95)*420+i*53%160)%460-cy} rx="5" ry="13" fill="#7fd6ff" stroke={ink} strokeWidth="2"/>)}
      <Drops x={470} y={395} k={k(5.65,.6)} n={9} spread={140}/>
      {fall>0&&fall<1&&<path d={`M${440} ${L.y-260}v-50M500 ${L.y-260}v-60`} stroke="#fff" strokeWidth="6" strokeLinecap="round"/>}
    </>}
  }
  case 'lift:燕':{
    const L=track(t,{...S5},[
      [0,{}],[.3,{aL:160,eL:30,aR:120,eR:-30,lean:-6}],[.6,{aL:120,eL:-30,aR:160,eR:30,lean:6}],[.9,{aL:160,eL:30,aR:120,eR:-30,lean:-6}],
      [1.2,{lean:0,aL:40,eL:-10,aR:40,eR:-10,hr:10,look:8,lookY:-6}],[1.6,{hr:-14,look:-6,lookY:-4}],[1.9,{hr:14,look:8,lookY:-8}],
      [2.15,{hr:20,hs:1.04,sq:1.12,earS:2.0,aL:30,aR:110,eR:40}],[2.45,{sq:1,earS:1.3,hr:8}],[2.8,{sq:1.16,earS:2.3,hr:22}],
      [3.2,{y:360,sq:1.1,earS:2.1,lL:20,lR:20,kL:-40,kR:-40}],[5.6,{x:ST.x,y:ST.y-30,sq:1.06,earS:2.0,hr:16}],
      [6.0,{y:ST.y,sq:.8,earS:1,hr:0,lL:4,lR:4,kL:-4,kR:-4,aL:90,aR:90,eL:0,eR:0}],[6.25,{sq:1.05}],
      [6.5,{lean:-30,aL:170,aR:30,lR:40,kR:-60}],[6.85,{lean:28,aL:30,aR:170,lR:4,kR:-4,lL:40,kL:-60}],[7.15,{lean:-20,aL:170,aR:60,lL:4,kL:-4}],[7.45,{lean:12,aL:60,aR:150}],[7.75,{lean:-4,sq:.92}],[8,{x:ST.x,y:ST.y,lean:0,aL:85,aR:85,eL:0,eR:0,hr:0,look:6,lookY:0,hy:0,sq:1}]])
    // 鏡頭跟著他往上：腳一直留在畫面下半，最後停在樹枝的高度
    const cy=Math.min(330,Math.max(0,370-L.y))*(t<3?0:1)
    const legs=span(3.2,5.7,.3)
    L.lL+=26*legs*sin(t*13); L.lR-=26*legs*sin(t*13)
    const [hx,hy]=headAt(L)
    // 燕子：飛進來 → 停在部件落點（尾巴碰到四點）→ 咬耳朵往上拉 → 放到樹枝上 → 回巢
    const bird=track(t,{x:880,y:60,w:-1,flap:1},[[0,{}],[1.0,{x:640,y:120}],[1.4,{x:520,y:90,w:-1}],[1.86,{x:540,y:178,w:-1}],[2.05,{x:hx+64,y:hy-62,w:-1}]])
    let bx=bird.x,by=bird.y
    if(t>2.05&&t<6.0){bx=hx+64+4*sin(t*20);by=hy-62}
    if(t>=6.0){const g=e(6.0,1.2);bx=hx+64+(NEST_X-(hx+64))*g;by=hy-62+(BRANCH_Y-190-(hy-62))*g-40*sin(g*PI)}
    const flap=t>2.05&&t<6?2.2:1
    const F=look(t<1.2?'o':t<2.1?'smile':t<3.2?'o':t<6.0?'open':t<7.6?'o':'grin',t>2.1&&t<3.0?'squeeze':t>=6.4&&t<7.6?'wide':'open','none')
    L.mouth=t>3.2&&t<6?.5+.3*sin(t*10):L.mouth
    return {cy,L,F,m1:{...M1,hop:30*a(3.2,.5)},m2:{...M2,hop:30*a(3.3,.5)},nest:1,bend:22*a(6.0,.5)+14*span(6,7.8)*sin(t*9),front:<>
      <At x={bx} y={by} w={t>=6.4?(bx<600?1:-1):bird.w} s={1.05} r={t>2.05&&t<6?-14:0}><Swallow t={t} flap={flap}/></At>
      <Pop x={540} y={178} k={k(1.86,.4)} color="#9fd2ff"/>
    </>}
  }
  default:return scene3(page,c,t)
  }
}

function scene3(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const L0={...LION}
  const S6={...L0,x:ST.x,y:ST.y,aL:85,aR:85,eL:0,eR:0,look:6}
  const giggle=(m:MP,amt:number)=>({...m,laugh:amt})
  const CY=330
  switch(page+(c?':'+c:'')){
  case 'nest':{
    const L=track(t,{...S6},[
      [0,{}],[.35,{lean:-8,aL:120,aR:60}],[.6,{lean:0,aL:20,eL:-8,aR:20,eR:-8,hr:10,look:8}],[1.15,{x:530,hr:12}],
      [1.6,{lean:16,aR:65,eR:-30,hr:16,look:9,lookY:4}],[1.95,{lean:20,aR:60,eR:-40}],
      [2.25,{lean:-8,y:ST.y-50,x:505,aL:160,aR:160,eR:10,eL:10,hr:-10,sq:1.1,earS:1}],[2.5,{y:ST.y,sq:.86,lean:-22,lR:40,kR:-30}],
      [2.8,{lean:20,aL:60,aR:160}],[3.1,{lean:-18,aL:160,aR:60}],[3.4,{lean:12,aL:80,aR:140,lR:4,kR:-4}],[3.75,{lean:0,aL:40,aR:40,sq:1}],
      [4.1,{lean:14,hr:14,look:9,lookY:4,blush:.8}],[4.5,{lean:18,hr:8}],[4.8,{lean:18,hr:16}],
      [5.0,{lean:-4,hr:-16,hy:-10,sq:1.06,aL:110,aR:110}],[5.3,{hy:0,sq:.95,aL:30,eL:-100,aR:30,eR:-100,hr:0}],[5.7,{sq:1.04,lean:-4}],[6.2,{sq:.96,lean:4}]])
    L.sq+=.04*sin(t*20)*k(5.3,.3)
    L.lL+=18*span(.6,1.2,.15)*sin(t*16); L.lR-=18*span(.6,1.2,.15)*sin(t*16)
    const F=look(t<1.95?'smile':t<2.25?'o':t<3.75?'open':t<5.0?'grin':t<5.3?'o':'laugh',t>=2.05&&t<3.75?'wide':t>5&&t<5.3?'squeeze':t>=5.3?'happy':'open','none')
    return {cy:CY,L,F,m1:M1,m2:M2,nest:1,babies:e(2.0,.3),cheer:span(2,4.5),front:<>
      <At x={NEST_X+60*sin(t*2)} y={BRANCH_Y-200+20*sin(t*4)} s={1} w={cos(t*2)>0?1:-1}><Swallow t={t}/></At>
      {t>4.75&&t<5.2&&<Icon x={575} y={BRANCH_Y-130} s={40}>💥</Icon>}
    </>}
  }
  case 'give':{
    const S7={...L0,x:530,y:ST.y,aL:30,eL:-100,aR:30,eR:-100,lean:4,sq:.96}
    const L=track(t,{...S7},[
      [0,{}],[.3,{hy:10,lean:6,sq:1,aL:20,aR:20,eL:-8,eR:-8}],[.5,{hy:-6}],[.7,{hy:10}],[.9,{hy:0}],
      [1.3,{aL:80,eL:-10,aR:80,eR:-10,lean:12,hr:12,look:8}],[1.7,{aL:100,aR:100,lean:16}],
      [2.1,{lean:0,hr:-6,look:4,aL:30,eL:-100,aR:30,eR:-100}],[2.35,{blush:1,hr:-14,sq:.94}],[2.6,{hr:8}],
      [2.9,{x:470,aR:160,eR:30,aL:20,eL:-8,hr:0,look:8}],[3.1,{eR:-30}],[3.3,{x:430,eR:30}],[3.5,{x:415,eR:-30}],
      [3.7,{lean:-30,lL:60,kL:-20,aL:150,aR:120,eR:0,y:ST.y+10}],[4.0,{y:ST.y+120,lean:0,aL:172,aR:172,eL:0,eR:0,lL:30,lR:30,x:HANG.x,reach:1.25}],
      [4.2,{y:HANG.y+20,sq:1.06,lL:10,lR:10,kL:-10,kR:-10,reach:1.6}],[4.45,{y:HANG.y-6,sq:.98,reach:1.4}],[4.6,{y:HANG.y,reach:1.45,lookY:16,look:-4}],
      // 往下看：好高！腳縮起來 → 樹枝一彎、右手滑掉 → 兩腳亂踢、右手抓回去
      [4.85,{lL:85,lR:85,kL:-110,kR:-110,sq:.92,hy:6}],[5.25,{lL:85,lR:85,kL:-110,kR:-110,lookY:16}],[5.4,{lL:4,lR:4,kL:-4,kR:-4,sq:1.06,hy:0,lookY:0,look:0}],
      [5.5,{aR:60,eR:-30}],[5.65,{aR:40,eR:-10}],[5.85,{aR:150,eR:20}],[6.05,{aR:172,eR:0}],[6.2,{x:HANG.x,y:HANG.y,aL:172,aR:172,eL:0,eR:0,sq:1,reach:1.45,lL:4,lR:4,kL:-4,kR:-4}]])
    const dang=k(4.3,.3)*(1-span(4.75,5.4,.1))
    L.lL+=22*dang*sin(t*9); L.lR-=22*dang*sin(t*9+1)
    const flail=span(5.4,6.1,.1)
    L.lL+=55*flail*sin(t*22); L.lR-=55*flail*sin(t*22+1); L.kL-=30*flail*abs(sin(t*22)); L.kR-=30*flail*abs(cos(t*22))
    // 樹枝被壓彎，手跟著往下
    const bend=26*a(5.3,.7)
    L.y+=.85*bend
    if(t<.9)L.sq+=.02*sin(t*30)
    // 4.7～5.3 鏡頭拉遠，地上的茶杯（冒煙）和河一起亮相
    const pull=e(4.65,.35)*(1-e(5.3,.35))
    const cy=(CY-80*e(3.75,.8))*(1-pull)+20*pull
    const zoom=1-.25*pull
    const F=look(t<1.3?'smile':t<2.1?'grin':t<2.9?'smile':t<3.7?'grin':t<5.4?'o':'chatter',t>=2.2&&t<2.7?'happy':t>=5.4&&t<6.0?'squeeze':t>=3.7?'wide':'open','none')
    const kiss=e(1.7,.5)*(1-e(2.6,.5))
    const [hx,hy]=headAt(L)
    return {zoom,cy,L,F,m1:M1,m2:M2,nest:1,babies:1,bend,cheer:span(1.2,3.6),front:<>
      {t>4.75&&t<5.45&&<At x={690+40*k(4.8,.55)} y={400-110*sin(k(4.8,.55)*PI)} r={-200*k(4.8,.55)} s={1.1}><Fish t={t}/></At>}
      {t>4.8&&t<6.1&&[0,1].map(i=><Icon key={i} x={hx+(i?70:-70)} y={hy-40+30*((t*2+i*.5)%1)} s={30}>💦</Icon>)}
      <At x={NEST_X+(hx+60-NEST_X)*kiss+60*sin(t*2)*(1-kiss)} y={BRANCH_Y-200+(hy-20-(BRANCH_Y-200))*kiss+20*sin(t*4)} s={1} w={kiss>.5?-1:cos(t*2)>0?1:-1}><Swallow t={t}/></At>
      <Icon x={hx+40} y={hy-40-40*k(2.15,.6)} s={44*span(2.1,2.9,.2)}>❤️</Icon>
    </>}
  }
  case 'fall:茶':{
    const H={...L0,x:HANG.x,y:HANG.y,aL:172,aR:172,eL:0,eR:0,reach:1.45}
    const L=track(t,{...H},[
      [0,{}],[.3,{lL:30,lR:-10,kL:-30}],[.6,{lL:-10,lR:30,kR:-30,aL:120,eL:30}],[.9,{aL:150,eL:20,lL:30,lR:30,kL:-20,kR:-20}],
      [2.05,{x:CUP_X,y:352,aL:140,aR:140,eL:10,eR:10,lL:50,lR:50,r:-12,reach:1}],[2.15,{sq:.74,r:0,drop:24,lL:70,lR:70,kL:-20,kR:-20}],[2.4,{sq:1.02}],[2.6,{sq:.96,aL:30,aR:30}],
      [2.85,{sq:1.12,hs:1.1,brow:1,swell:.7}],[3.1,{sq:.8}],/* 往右一點，臉才不會被字卡遮住 */[3.35,{x:CUP_X+75,y:250,sq:1.25,drop:0,aL:20,aR:20,eL:-60,eR:-60,r:-10}],
      [4.2,{x:HANG.x,y:HANG.y-30,r:20,sq:1.1,reach:1.2}],[4.5,{y:HANG.y,aL:172,aR:172,eL:0,eR:0,r:0,sq:1,reach:1.45}],
      // 4.5～5.3 屁股還在冒火，吊著用兩隻腳拚命往屁股搧
      [4.7,{lL:100,kL:-10,lR:-55,kR:0,lean:-16,hr:-14}],[4.9,{lL:-55,kL:0,lR:100,kR:-10,lean:16,hr:14}],[5.1,{lL:100,kL:-10,lR:-55,kR:0,lean:-16,hr:-14}],[5.3,{lL:10,lR:10,kL:-10,kR:-10,lean:0,hr:0}],
      // 5.35 右手滑掉，單手吊著晃一大圈（風把火吹熄）→ 7.3 右手抓回去
      [5.5,{aR:60,eR:-20}],[5.75,{aR:25,eR:-10,lL:30,lR:-20}],[6.3,{swell:0,lL:4,lR:4}],[6.55,{lookY:-14,hy:-6}],[6.75,{hy:10,sq:.9,lookY:0,wet:1}],[6.95,{hr:-22,hy:0,sq:1}],[7.1,{hr:22,aR:30,eR:-10}],[7.25,{hr:-12}],[7.4,{hr:0}],[7.3,{aR:172,eR:0,lL:4,lR:4,kL:-4,kR:-4}],[7.7,{wet:0}],[8,{...H}]])
    const kick=span(.0,.9,.2)
    L.lL+=26*kick*sin(t*9); L.lR-=26*kick*sin(t*9)
    // 單手晃：以左手抓樹枝的點為軸整隻轉，左手留在原地
    const swing=46*sin((t-5.35)*6)*k(5.35,.2)*(1-k(5.95,.35))
    if(swing!==0){
      const th=swing*R, vx=-40, vy=-100
      L.r+=swing; L.x+=vx-(vx*cos(th)-vy*sin(th)); L.y+=vy-(vx*sin(th)+vy*cos(th))
    }
    L.hot=span(2.4,6.0,.4)
    const cy=250*(1-e(.95,.8))+250*e(3.25,1.1)
    const F=look(t<.9?'o':t<2.15?'open':t<2.6?'o':t<3.35?'roar':t<4.5?'open':t<5.35?'roar':t<6.3?'o':t<6.75?'o':t<7.3?'chatter':'o',
      t>2.6&&t<3.35?'squeeze':t>=3.35&&t<4.5?'wide':t>=4.5&&t<5.35?'squeeze':t>=5.35&&t<6.3?'wide':t>=6.75&&t<7.3?'squeeze':t>=7.3?'wide':'open','none')
    L.mouth=t>=.95&&t<2.15?.8:t>=3.35&&t<4.5?.9:t>=4.5&&t<5.35?.7:L.mouth
    const [hx,hy]=headAt(L)
    const steam=span(2.3,7,.4)
    const butt=[L.x,L.y-40] as const
    const inCup=t>2.08&&t<3.3
    // 6.15～6.6 燕子叼一大滴水飛來，想替他澆屁股 → 水從上面掉，先打到的是他的頭（6.75）→ 他甩頭噴水
    const bird=track(t,{x:900,y:hy-90,w:-1,flap:2},[[6.1,{}],[6.55,{x:L.x+10,y:hy-100}],[6.9,{x:L.x-80,y:hy-150}],[7.4,{x:NEST_X,y:BRANCH_Y-200}]])
    const dropY=t<6.55?bird.y+18:hy-82+52*k(6.55,.2)
    return {cy,L,F,m1:{...M1,hop:60*a(2.1,.6),r:-30*a(2.1,.6),laugh:.8*span(3.2,8)},m2:{...M2,hop:70*a(2.15,.6),laugh:.8*span(3.3,8)},nest:1,babies:1,cup:steam,front:<>
      {t>6.1&&t<7.45&&<At x={bird.x} y={bird.y} w={t<6.9?-1:1} s={1.05}><Swallow t={t} flap={2}/></At>}
      {t>6.1&&t<6.75&&<ellipse cx={t<6.55?bird.x-8:L.x+2} cy={dropY} rx={30} ry={38} fill="#7fdcff" stroke="#2b8fb8" strokeWidth="6"/>}
      <Drops x={hx} y={hy-40} k={k(6.75,.6)} n={14} spread={200}/>
      <Drops x={hx} y={hy} k={k(6.95,.5)} n={8} spread={160}/>
      {t>4.5&&t<5.35&&[0,1].map(i=><Icon key={'f'+i} x={L.x+(i-.5)*30} y={L.y+22+8*sin(t*30+i)} s={34*(1-k(5.1,.25))} r={180}>🔥</Icon>)}

      {inCup&&<At x={CUP_X} y={406} s={.85}><Cup t={t} steam={0}/></At>}
      <Drops x={CUP_X} y={300} k={k(2.1,.7)} n={10} spread={160} color="#c27a3a"/>
      {t>3.1&&t<4.5&&[0,1,2].map(i=><Icon key={i} x={L.x+(i-1)*34} y={L.y+30+12*sin(t*30+i)} s={60-10*abs(i-1)} r={180}>🔥</Icon>)}
      {t>3.3&&t<5.2&&[0,1,2,3].map(i=><Puff key={i} x={butt[0]-20*i*sin(L.r*R)} y={butt[1]+30+i*36} k={(t*2+i*.25)%1} s={.45} color="#fff"/>)}
      {t>4.5&&t<6.6&&<Puff x={butt[0]} y={butt[1]+10} k={(t*1.4)%1} s={.35} color="#fff"/>}
      {t>2.15&&t<3.3&&<Icon x={hx} y={hy-95} s={50*a(2.5,.8)}>❗</Icon>}
    </>}
  }
  case 'fall:河':{
    const H={...L0,x:HANG.x,y:HANG.y,aL:172,aR:172,eL:0,eR:0,reach:1.45}
    const IN={x:645,y:458}
    const L=track(t,{...H},[
      [0,{}],[.35,{x:HANG.x-30,lean:-12,lL:20,lR:20,kL:-40,kR:-40}],[.75,{x:HANG.x+30,lean:14}],
      [.95,{aL:150,aR:150}],[1.85,{reach:1,x:IN.x,y:IN.y,aL:150,aR:150,eL:10,eR:10,lL:40,lR:40,lean:0,r:14}],[2.0,{sq:.8,r:0,drop:24,lL:70,lR:70,kL:-20,kR:-20}],
      [2.3,{sq:1.06,aL:20,eL:-110,aR:20,eR:-110}],[2.6,{sq:1}],
      [3.3,{lookY:-12,look:0}],[3.9,{sq:.9,hy:6}],[4.1,{sq:1,hy:0}],
      [5.05,{aR:150,eR:60,hr:10}],[5.25,{aR:20,eR:-110,hr:0}],
      [5.9,{hr:-10,hy:-10,lean:-8}],[6.15,{hr:10,hy:8,lean:10,sq:.92}],[6.5,{hr:0,hy:0,lean:0,sq:1}],[6.8,{y:IN.y+120,sq:.9}],[7.05,{y:IN.y+120}],[7.35,{y:IN.y-40,sq:1.12}],[7.6,{y:IN.y,sq:.94}],[7.8,{sq:1}],[8,{x:IN.x,y:IN.y,drop:24,lL:70,lR:70,kL:-20,kR:-20,aL:20,eL:-110,aR:20,eR:-110,lookY:-12}]])
    const shiver=k(2.3,.2)*(t>5.0&&t<5.3?0:1)
    L.x+=(3+4*k(6.8,.5))*shiver*sin(t*55)
    L.sq+=.03*shiver*sin(t*13)
    L.wet=k(2,.2)
    L.y-=10*k(2.6,.4)*abs(sin(t*4.5))
    const cy=250*(1-e(.95,.8))
    // 6.6 起：氣得整隻沉下去、只剩魚浮在水面拍尾巴 → 7.1 噗地冒出來，魚又落回頭上
    const F=look(t<.95?'o':t<2.0?'open':t<6.15?'chatter':t<6.6?'roar':t<7.3?'o':'chatter',t>5.9&&t<6.4?'squeeze':t>=2&&t<2.4?'squeeze':t>=6.6&&t<7.3?'squeeze':'open','none')
    L.mouth=t<2?.8:L.mouth
    const [hx,hy]=headAt(L)
    const fishPath=():[number,number,number]=>{
      if(t<3.2)return [700,480,0]
      if(t<3.9){const g=k(3.2,.7);return [700+(hx-700)*g,480+(hy-62-480)*g-200*sin(g*PI),-200*g]}
      if(t>6.6)return [hx+4*sin(t*9),Math.min(hy-62,392-14*abs(sin(t*12))),(hy-62>392?40:22)*sin(t*14)]
      if(t<5.15||t>5.75)return [hx+4*sin(t*9),hy-62,22*sin(t*14)]
      const g=k(5.15,.6);return [hx+30*sin(g*PI),hy-62-110*sin(g*PI),360*g]
    }
    const [fx,fy,fr]=fishPath()
    return {cy,L,F,m1:{...M1,laugh:.5*span(4,8)},m2:{...M2,laugh:.5*span(4,8)},nest:1,babies:1,water:k(1.85,.05),front:<>
      <Drops x={IN.x} y={410} k={k(1.9,.7)} n={12} spread={170}/>
      {t>=3.2&&<At x={fx} y={fy} r={fr} s={1.15}><Fish t={t}/></At>}
      {t>2.4&&t<3.2&&<path d={`M${hx+10} ${hy+40}q40 -30 80 10`} stroke="#7fdcff" strokeWidth="9" fill="none" strokeLinecap="round"/>}
      <Puff x={hx+50} y={hy+30} k={k(6.15,.6)} s={.6}/>
      <Drops x={IN.x} y={405} k={k(6.7,.6)} n={8} spread={140}/>
      <Drops x={IN.x} y={405} k={k(7.15,.7)} n={12} spread={190}/>
    </>}
  }
  default:return scene4(page,c,t)
  }
}

function scene4(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const L0={...LION}
  const giggle=(m:MP,amt:number)=>({...m,laugh:amt})
  const SIT={drop:30,lL:62,lR:62,kL:-34,kR:-34,y:400}
  const COVER={aL:132,eL:108,aR:132,eR:108}
  switch(page+(c?':'+c:'')){
  case 'shake':{
    const IN={x:645,y:458,drop:24,lL:70,lR:70,kL:-20,kR:-20,aL:20,eL:-110,aR:20,eR:-110,lookY:-12}
    const L=track(t,{...L0,...IN,wet:1},[
      [0,{}],[.4,{sq:.82}],[.75,{x:560,y:300,sq:1.15,drop:0,lL:20,lR:20,kL:-40,kR:-40,aL:150,aR:150,eL:0,eR:0,lookY:0}],[1.15,{x:470,y:400,sq:.8,lL:4,lR:4,kL:-4,kR:-4}],[1.35,{sq:1,aL:60,aR:60}],
      [2.9,{aL:60,aR:60}],[3.2,{aL:14,aR:14,eL:-8,eR:-8,wet:.3}],[3.6,{sq:.95,aR:150,eR:85,hr:-10,blush:.8}],[3.95,{sq:1,hr:-4}],
      [4.15,{lean:-24,hr:-22,sq:.88,aL:110,aR:110,eL:50,eR:50,wet:1,blush:.8}],[4.5,{lean:0,hr:0,sq:1,aL:14,aR:14,eL:-8,eR:-8}],
      [4.75,{sq:.84}],[5.05,{y:300,sq:1.12,aL:150,aR:150,eL:0,eR:0,lL:20,lR:20,kL:-40,kR:-40}],[5.4,{y:400,sq:.82,lL:4,lR:4,kL:-4,kR:-4}],[5.6,{sq:1}],
      [6.2,{aL:42,eL:-100,aR:42,eR:-100,blush:.4,hr:-6,wet:0}]])
    const sh=span(1.35,2.95,.15)
    L.lean+=22*sh*sin(t*26); L.hr-=26*sh*sin(t*26); L.x+=6*sh*sin(t*26)
    // 3.7 起：兩隻老鼠也甩水，噴回獅子臉上 → 他往後一仰，大笑跳起來
    const F=look(t<1.35?'o':t<2.95?'roar':t<4.0?'smile':t<4.5?'o':'grin',t>1.35&&t<2.95?'squeeze':t>=2.95&&t<3.6?'dizzy':t>=4.0&&t<4.5?'squeeze':t>4.6?'happy':'open','none')
    const hit=k(2.0,.3)
    const mice=(m:MP,dx:number,ph:number)=>track(t,{...m},[[0,{}],[1.9,{}],[2.25,{x:m.x-14+dx,r:-30,wet:1}],[2.9,{r:-20}],[3.6,{r:0}],[3.75,{x:m.x}],[6.2,{wet:.4}]])
    const m1=mice(M1,0,0), m2=mice(M2,-6,1)
    const ang=(ms:MP,ph:number)=>({...ms,r:ms.r+(t>3.6&&t<4.3?34*sin(t*34+ph):0),hop:ms.hop+(t>3.6&&t<4.3?16*abs(sin(t*17+ph)):0)+(t>4.6?24*abs(sin(t*6+ph)):0),laugh:t>4.6?.9:0})
    return {cy:0,L,F,m1:ang(m1,0),m2:ang(m2,1),nest:1,babies:1,water:1-k(.6,.2),front:<>
      <Drops x={640} y={420} k={k(.5,.6)} n={8} spread={120}/>
      <At x={660+80*k(.6,.6)} y={360-140*sin(k(.6,.6)*PI)+80*k(.6,.6)} r={300*k(.6,.6)} s={.8*(1-k(1.15,.1))}><Fish t={t}/></At>
      {sh>0&&seq(16).map(i=>{const f=((t*3+i*.37)%1), ang2=(i*137)%360*R;return <ellipse key={i} cx={470+(60+170*f)*cos(ang2)} cy={290+(60+140*f)*sin(ang2)} rx="6" ry="10" fill="#7fdcff" stroke={ink} strokeWidth="2" opacity={sh*(1-f)}/>})}
      {hit>0&&hit<1&&<path d={`M420 300Q${300-60*hit} 290 ${200-120*hit} 340`} stroke="#7fdcff" strokeWidth={34*(1-hit)} fill="none" strokeLinecap="round"/>}
      <Drops x={350} y={330} k={k(2.1,.7)} n={10} spread={150}/><Drops x={90} y={330} k={k(2.25,.7)} n={8} spread={150}/>
      <Drops x={350} y={340} k={k(3.65,.6)} n={10} spread={120}/><Drops x={90} y={340} k={k(3.7,.6)} n={10} spread={120}/>
      {[0,1].map(i=>{const g=k(3.85+.08*i,.3);return g>0&&g<1&&<path key={i} d={`M${[350,90][i]} 320Q${[400,260][i]} ${250-20*i} ${[350,90][i]+(440-[350,90][i])*g} ${320-70*g}`} stroke="#7fdcff" strokeWidth={26*(1-g)+6} fill="none" strokeLinecap="round"/>})}
    </>}
  }
  case 'help':{
    const S10={...L0,aL:42,eL:-100,aR:42,eR:-100,blush:.4,hr:-6}
    const L=track(t,{...S10},[
      [0,{}],[.5,{hr:-10,look:-8,lookY:8,hy:6,aL:14,eL:-8,aR:14,eR:-8,blush:0}],[1.2,{look:-4,lookY:6}],[1.4,{sq:1.1,hy:-6,look:0,lookY:-10}],[1.8,{sq:1,lookY:-14,hy:4,hr:0}],
      [2.3,{hr:6}],[2.7,{hr:-6}],[3.0,{aL:150,eL:10,aR:150,eR:10,hr:0,blush:.6,sq:1.04}],[3.4,{sq:.85}],[3.8,{y:320,sq:1.12,lL:20,lR:20,kL:-50,kR:-50}],[4.2,{y:400,sq:.84,lL:4,lR:4,kL:-4,kR:-4}],
      [4.5,{sq:1,aL:100,aR:100,eL:0,eR:0}],[4.8,{w:-1}],[5.1,{w:1}],[5.5,{aL:30,eL:-110,aR:30,eR:-110,lean:-4}],[5.85,{lean:4}],[6.2,{lean:0,aL:42,eL:-100,aR:42,eR:-100}]])
    // 1.85～2.95：頭上那隻老鼠在光頭上跳三下量一量，每踩一下頭就被壓扁一下
    const dr=span(1.85,2.95,.08), hv=abs(sin((t-1.85)*3*PI))
    const squash=dr*Math.pow(1-hv,4)
    L.hy+=20*squash; L.sq-=.12*squash; L.hs-=.08*squash
    const F=look(t<1.3?'smile':t<1.9?'o':t<2.9?(squash>.4?'o':'smile'):t<6.2?'grin':'grin',t>=1.3&&t<1.8?'wide':dr>0&&t<2.9?(squash>.4?'squeeze':'wide'):t>=2.9&&t<4.6?'happy':'open','none')
    const [hx,hy]=headAt(L)
    const m1=track(t,{...M1},[[0,{}],[1.0,{x:320,run:1}],[1.3,{run:0}],[3.6,{hop:0}],[3.85,{hop:50}],[4.15,{hop:0}],[6.2,{}]])
    m1.hop+=t>1.3?14*abs(sin(t*7)):0
    // 第二隻爬上頭頂拍拍
    let m2:MP={...M2}
    if(t<.9){m2={...M2,x:350+40*e(0,.9),run:1}}
    else if(t<1.8){const g=e(.9,.9);m2={...M2,x:390+(hx-390)*g,y:405+(hy-48-405)*g-90*sin(g*PI),r:-30*sin(g*PI)}}
    else{m2={...M2,x:hx,y:hy-48,r:L.hr+10*sin(t*8)*Number(t<3),hop:t<3?(t<1.85?10*abs(sin(t*12)):60*dr*hv):60*a(3.75,.6),laugh:dr*.6}}
    if(t>5.4){const g=e(5.4,.8);m2={...m2,x:hx+(400-hx)*g,y:(hy-48)+(405-(hy-48))*g-70*sin(g*PI),r:0,hop:0}}
    return {cy:0,L,F,m1,m2,nest:1,babies:1,front:<>
      {t>1.9&&t<3&&<Icon x={hx+60} y={hy-80} s={36*a(1.9,1.1)}>✨</Icon>}
    </>}
  }
  case 'wait':{
    const S11={...L0,aL:42,eL:-100,aR:42,eR:-100}
    const L=track(t,{...S11},[
      [0,{}],[.35,{sq:1.05,aL:60,aR:60,eL:0,eR:0}],[.65,{...SIT,sq:.84}],[.85,{sq:1}],[1.25,{...COVER}],
      [1.7,{aR:90,eR:60,look:-8,hr:-8}],[2.05,{look:8,hr:6}],[2.35,{...COVER,hr:0,look:0}],[2.5,{sq:.9}],[2.7,{sq:1}],
      [3.2,{hr:-8,sq:1.03}],[3.6,{hr:8}],[4.0,{hr:-8,sq:.98}],[4.4,{hr:8}],[4.8,{hr:-6}],[5.2,{hr:6}],[5.6,{hr:-6}],[6.2,{hr:0}]])
    const F=look(t<.65?'smile':t<1.7?'grin':t<2.35?'grin':'grin',t>=1.7&&t<2.35?'open':'open','none')
    const [hx,hy]=headAt(L)
    const whirl=e(2.1,.3)
    const m1=track(t,{...M1},[[0,{}],[.5,{}],[1.1,{x:-80,run:1}],[1.35,{x:-80,w:-1}],[1.95,{x:300,run:1,w:1}],[2.1,{x:330}]])
    const m2=track(t,{...M2},[[0,{}],[.6,{}],[1.2,{x:880,run:1}],[1.45,{x:880,w:-1}],[1.95,{x:hx+50,run:1,w:-1}],[2.1,{x:hx+40}]])
    const pushK=a(1.95,.3)
    const carry=(x:number,y:number,i:string,on:boolean)=>on&&<Icon x={x} y={y} s={38}>{i}</Icon>
    const inWhirl=t>2.2
    // 「一」花瓣炸出來、「二」糖、「三」雪花；之後每 0.4 秒煙裡就有一個大動作
    const busy=cloudBusy(t,L,[[2.2,'burst',0,'🌸'],[2.25,'arm',1],[2.8,'burst',0,'🍬'],[2.85,'stomp',-1],[3.45,'burst',0,'❄️'],[3.5,'tail',0],[3.55,'arm',-1],
      [3.95,'mouse',-1],[4.3,'tool',1,'✂️'],[4.6,'stomp',1],[4.95,'arm',1],[5.3,'mouse',1],[5.55,'tool',-1,'🎀'],[5.85,'stomp',-1],[5.9,'tail',0]],hx,hy)
    return {cy:0,L,F,m1:inWhirl?{...m1,s:0}:m1,m2:inWhirl?{...m2,s:0}:{...m2,y:m2.y-60*pushK},nest:1,babies:1,front:<>
      {!inWhirl&&carry(m1.x+4,m1.y-108,'🌸',t>1.35)}{!inWhirl&&carry(m2.x,m2.y-108-60*pushK,'🍬',t>1.45)}{!inWhirl&&carry(m2.x+30,m2.y-90-60*pushK,'❄️',t>1.45)}
      {whirl>0&&<Whirl x={hx} y={hy} t={t} k={whirl} pulse={busy.pulse}/>}
      {busy.els}
    </>}
  }
  default:return scene5(page,c,t)
  }
}

// 老鼠在頭上忙成一團的煙
function Whirl({x,y,t,k,clear=0,pulse=0}:{x:number;y:number;t:number;k:number;clear?:number;pulse?:number}){
  const s=k*(1+.6*clear+.3*pulse), o=1-clear
  if(o<=0)return null
  return <At x={x} y={y} s={s}>
    {seq(9).map(i=>{const a=i*40*R+t*5;return <circle key={i} cx={70*cos(a)} cy={-20+46*sin(a)} r={46} fill="#fff8e6" stroke="#e5c99a" strokeWidth="5" opacity={o}/>})}
    {seq(4).map(i=>{const a=i*90*R-t*7;return <At key={'m'+i} x={86*cos(a)} y={-20+56*sin(a)} r={a/R+90} s={.35}>
      <g opacity={o}><Mouse t={t*3+i} run={1} crawl={0} nibble={0} contact={0}/></g></At>})}
    {seq(5).map(i=>{const a=i*72*R+t*4;return <Icon key={'s'+i} x={100*cos(a)} y={-30+70*sin(a)} s={30} r={t*200}>{['⭐','🌸','🍬','❄️','✨'][i]}</Icon>})}
  </At>
}

// 煙團裡的戲：每個事件是一個看得見的大動作（踩腳、手伸出來亂揮、老鼠探頭、工具飛出來、尾巴甩、整團炸大噴東西）
type Busy=[number,'stomp'|'arm'|'mouse'|'tool'|'tail'|'burst',number,string?]
function cloudBusy(t:number,L:LP,evs:Busy[],hx:number,hy:number){
  const hump=(at:number,d:number)=>{const g=(t-at)/d;return g>0&&g<1?sin(g*PI):0}
  let pulse=0
  const els:ReactNode[]=[]
  evs.forEach(([at,kind,side,icon],i)=>{
    const h=hump(at,.5)
    if(kind==='stomp'){
      if(side<0){L.lL+=70*h;L.kL-=80*h}else{L.lR+=70*h;L.kR-=80*h}
      els.push(<Puff key={i} x={L.x+side*30} y={L.y-4} k={(t-at-.42)/.4} s={.6} color="#fff4d6"/>)
    }
    if(kind==='arm'){
      const w=h*(1+.15*sin(t*40))
      if(side<0){L.aL+=(95-L.aL)*h;L.eL+=(30*sin(t*30)-L.eL)*h;L.reach=Math.max(L.reach,1+.8*w)}
      else{L.aR+=(95-L.aR)*h;L.eR+=(30*sin(t*30)-L.eR)*h;L.reach=Math.max(L.reach,1+.8*w)}
    }
    if(kind==='tail')L.tail+=70*h*sin((t-at)*24)
    if(kind==='mouse'&&h>0)els.push(<At key={i} x={hx+side*45} y={hy-95-55*h} s={.42} r={side*15*sin(t*20)}><Mouse t={t*2} run={0} crawl={0} nibble={1} contact={0}/></At>)
    if(kind==='tool'){const g=(t-at)/.7;if(g>0&&g<1)els.push(<Icon key={i} x={hx+side*(60+260*g)} y={hy-60-200*sin(g*PI*.8)+120*g*g} s={66} r={side*600*g}>{icon??""}</Icon>)}
    if(kind==='burst'){pulse=Math.max(pulse,hump(at,.45))
      const g=(t-at)/.8
      if(g>0&&g<1)seq(7).map(j=>{const ang=(j/7)*2*PI-PI/2+.3
        els.push(<Icon key={i+'b'+j} x={hx+cos(ang)*(80+230*g)} y={hy-20+sin(ang)*(60+170*g)+140*g*g} s={44*(1-.3*g)} r={j*50+300*g}>{icon??""}</Icon>)})
      els.push(<Pop key={i+'p'} x={hx} y={hy-20} k={(t-at)/.45} color="#fff36b"/>)
    }
  })
  return {pulse,els}
}

function scene5(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const L0={...LION}
  const SIT={drop:30,lL:62,lR:62,kL:-34,kR:-34,y:400}
  const COVER={aL:132,eL:108,aR:132,eR:108}
  const start={...L0,...SIT,...COVER}
  const mane:ManeK=c==='花'?'flower':c==='糖'?'candy':'snow'
  // 共用的前半：煙越轉越快 → 部件落在頭上 → 碰！煙散開、新頭髮長出來 → 拿開手往上看
  const keys:Keys<LP>=[
    [0,{}],[.4,{hr:-8}],[.8,{hr:8}],[1.2,{hr:-8}],[1.6,{hr:6,sq:.95}],[1.9,{hr:0,sq:1.08}],[2.2,{aL:40,eL:-20,aR:40,eR:-20,sq:1}],
    [2.6,{lookY:-14,hy:-4,aL:150,eL:85,aR:150,eR:85}],[2.9,{hr:-8}]]
  const kick=span(0,1.9,.3)
  let L:LP, F:Look, front:ReactNode=null
  let m1:MP={...M1,x:330,s:0}, m2:MP={...M2,x:400,s:0}
  const out=(g:number,from:[number,number],to:[number,number])=>({...MOUSE,x:from[0]+(to[0]-from[0])*g,y:from[1]+(to[1]-from[1])*g-120*sin(g*PI),r:-360*g})
  if(c==='花'){
    L=track(t,{...start,grow:0},[...keys,[3.2,{drop:0,lL:4,lR:4,kL:-4,kR:-4,sq:1.06,aL:42,eL:-100,aR:42,eR:-100,lookY:0,hy:0,hr:0}],[3.5,{sq:1}],
      [3.7,{w:-1,y:360,sq:1.08}],[4.0,{w:1,y:400,sq:.88}],[4.2,{sq:1}],
      [4.5,{hr:20,look:9}],[4.75,{sq:.84,aL:120,eL:100,aR:120,eR:100,hr:0,look:0}],[5.2,{sq:.86}],
      [5.45,{sq:1.04,blush:1,aL:42,eL:-100,aR:42,eR:-100}],[5.8,{lean:-12,aL:160,aR:60,eL:0,eR:0}],[6.2,{lean:12,aL:60,aR:160}],[6.6,{lean:-12,aL:160,aR:60}],[7.0,{lean:12,aL:60,aR:160}],
      [7.4,{lean:0,aL:110,aR:110,eL:10,eR:10,hs:1.06,y:380,sq:1.1}],[7.7,{y:400,sq:.94}],[8,{sq:1.02}]])
    L.grow=e(1.9,.7)
    F=look(t<1.9?'grin':t<2.6?'o':t<4.5?'grin':t<4.75?'o':t<5.45?'frown':'laugh',t>=4.75&&t<5.45?'squeeze':t>=5.45?'happy':'open','flower')
    const [hx,hy]=headAt(L)
    m1=t<1.9?m1:{...out(e(1.9,.6),[hx,hy],[350,405]),laugh:.6}
    m2=t<1.9?m2:{...out(e(1.9,.6),[hx,hy],[95,405]),w:1,laugh:.6}
    const beeIn=e(4.3,.6)
    front=<>
      {t>4.2&&seq(3).map(i=>{const kissK=a(5.2,.7)
        const tx=hx+[-70,70,0][i]*(1-.25*kissK), ty=hy+[10,10,-80][i]
        const ox=hx+520+i*60, oy=hy-120+i*30
        const orbit=e(5.9,.4)
        const ang=t*4+i*2.1
        const bx=(ox+(tx-ox)*beeIn)*(1-orbit)+(hx+130*cos(ang))*orbit, by=(oy+(ty-oy)*beeIn)*(1-orbit)+(hy+20+90*sin(ang))*orbit
        return <At key={i} x={bx} y={by} s={1.3} w={i===0?1:-1}><Bee t={t} ph={i}/></At>})}
      {t>5.2&&t<6.2&&[-1,1].map(s=><Icon key={s} x={hx+s*55} y={hy-20-40*k(5.25,.8)} s={38*span(5.2,6.1,.2)}>❤️</Icon>)}
    </>
  }else if(c==='糖'){
    L=track(t,{...start,grow:0},[...keys,[3.2,{drop:0,lL:4,lR:4,kL:-4,kR:-4,sq:1.04,aL:42,eL:-100,aR:42,eR:-100,lookY:0,hy:0,hr:0}],
      [3.6,{lean:-12}],[3.9,{lean:12}],[4.2,{lean:-12}],[4.5,{lean:12}],[4.8,{lean:0}],
      [5.05,{aR:150,eR:90,hr:10}],[5.35,{aR:40,eR:-150,hr:0}],[5.5,{hs:1.05}],[5.65,{hs:1}],[5.8,{hs:1.05}],[5.95,{hs:1}],
      [6.3,{aL:30,eL:-100,aR:30,eR:-100}],[6.6,{y:360,sq:1.1,lL:20,lR:20,kL:-40,kR:-40}],[6.9,{y:400,sq:.88,lL:4,lR:4,kL:-4,kR:-4}],[7.2,{y:360,sq:1.1,lL:20,lR:20,kL:-40,kR:-40}],[7.5,{y:400,sq:.88,lL:4,lR:4,kL:-4,kR:-4}],[7.8,{sq:1.05}],[8,{sq:1}]])
    L.grow=e(1.9,.7); L.eaten=e(3.6,3)
    F=look(t<1.9?'grin':t<2.6?'o':t<5.35?'laugh':t<6.0?'open':'laugh',t>=3.4&&t<5?'happy':t>=6.2?'happy':'open','candy')
    L.mouth=t>5.35&&t<6?.3+.5*abs(sin(t*20)):.6
    const [hx,hy]=headAt(L)
    const perch=(side:number,g:number)=>({...MOUSE,x:hx+side*78,y:hy-30+8*abs(sin(t*14+side)),r:side*-20,w:side<0?1:-1,nib:abs(sin(t*12+side)),s:.5})
    if(t<1.9){/* 還在煙裡 */}
    else if(t<3.3){const g=e(1.9,.6);m1={...out(g,[hx,hy],[350,405]),laugh:.5};m2={...out(g,[hx,hy],[95,405]),laugh:.5}}
    else if(t<3.7){const g=e(3.3,.4);const p1=perch(-1,1),p2=perch(1,1);m1={...p1,x:350+(p1.x-350)*g,y:405+(p1.y-405)*g-80*sin(g*PI)};m2={...p2,x:95+(p2.x-95)*g,y:405+(p2.y-405)*g-80*sin(g*PI)}}
    else if(t<6.4){m1=perch(-1,1);m2=perch(1,1)}
    else{const g=e(6.4,.7);const p1=perch(-1,1),p2=perch(1,1);m1={...p1,x:p1.x+(350-p1.x)*g,y:p1.y+(405-p1.y)*g-60*sin(g*PI),r:-80*g,s:.5+.08*g,laugh:g};m2={...p2,x:p2.x+(95-p2.x)*g,y:p2.y+(405-p2.y)*g-60*sin(g*PI),r:80*g,s:.5+.08*g,laugh:g}}
    front=<>
      {t>3.7&&t<6.4&&seq(6).map(i=>{const f=((t*2+i*.17)%1);return <circle key={i} cx={hx+(i%2?80:-80)+(i%2?1:-1)*30*f} cy={hy-20+90*f} r={6} fill="#ffb3dc" stroke="#b45a91" strokeWidth="2" opacity={1-f}/>})}
      {t>5.3&&t<6&&<circle cx={hx+18} cy={hy+44} r={10} fill="#ffb3dc" stroke="#b45a91" strokeWidth="3"/>}
    </>
  }else{
    L=track(t,{...start,grow:0,beard:0},[...keys,[3.2,{drop:0,lL:4,lR:4,kL:-4,kR:-4,sq:1,aL:20,eL:-8,aR:20,eR:-8,lookY:0,hy:0,hr:0,beard:.35}],
      [3.55,{lean:16,sq:.9,hy:10,lL:16,lR:16,kL:-30,kR:-30,aR:40,eR:-50}],[3.9,{x:505,hy:16,sq:.86}],[4.15,{x:525,hy:4,sq:.96}],
      [4.35,{lean:36,hy:24,sq:.82,aL:110,eL:90,beard:.6}],[4.6,{lean:2,hy:-8,sq:1.1}],[4.85,{lean:22,hy:12,sq:.9,aL:20,eL:-8}],[5.1,{x:490,beard:1}],
      [5.35,{lean:40,x:470,lL:30,kL:-10,aL:120,aR:120,eL:0,eR:0}],[5.6,{lean:70,y:410,sq:.86,hy:20}],[5.9,{lean:66}],
      [6.3,{lean:10,y:400,sq:1.05,hy:0}],[6.55,{sq:1.12,lean:0}],[6.8,{sq:.94}],[7.1,{aL:95,eL:85,aR:95,eR:85,sq:1.04,lean:0,lL:4,lR:4,kL:-4,kR:-4}],[7.35,{y:350,sq:1.12,lL:20,lR:20,kL:-40,kR:-40,hs:1.06}],[7.6,{y:400,sq:.88,lL:4,lR:4,kL:-4,kR:-4}],[7.8,{sq:1.02,hs:1}],[8,{sq:1}]])
    L.grow=e(1.9,.7)
    const shuffle=span(3.6,5.3,.2)
    L.lL+=14*shuffle*sin(t*10); L.lR-=14*shuffle*sin(t*10); L.x+=8*shuffle*sin(t*40); L.hy+=4*shuffle*sin(t*33)
    L.beard=Math.min(L.beard,1)
    // 4.35 腰一彎「卡」一聲 → 4.6 硬挺直
    F=look(t<1.9?'grin':t<2.6?'o':t<3.5?'o':t>=4.35&&t<4.75?'o':t<5.35?'frown':t<6.3?'o':'grin',t>=5.5&&t<6.3?'squeeze':t>=4.35&&t<4.75?'squeeze':t>=3.5&&t<5.3?'shut':'open','snow')
    const [hx,hy]=headAt(L)
    m1=t<1.9?m1:{...out(e(1.9,.6),[hx,hy],[350,405]),laugh:.5+.5*span(5.6,8)}
    m2=t<1.9?m2:{...out(e(1.9,.6),[hx,hy],[95,405]),laugh:.5+.5*span(5.6,8)}
    const cane=e(3.3,.4)
    const pawR=[L.x+60*(L.w),L.y-30] as const
    front=<>
      {cane>0&&t<5.4&&<path d={`M${pawR[0]+10} ${pawR[1]-40}Q${pawR[0]+30} ${pawR[1]-60} ${pawR[0]+26} ${pawR[1]-30}L${pawR[0]+20} ${L.y+4}`} stroke={ink} strokeWidth="18" fill="none" strokeLinecap="round" opacity={cane}/>}
      {cane>0&&t<5.4&&<path d={`M${pawR[0]+10} ${pawR[1]-40}Q${pawR[0]+30} ${pawR[1]-60} ${pawR[0]+26} ${pawR[1]-30}L${pawR[0]+20} ${L.y+4}`} stroke="#b97a4e" strokeWidth="10" fill="none" strokeLinecap="round" opacity={cane}/>}
      <Pop x={L.x-30} y={L.y-130} k={k(4.4,.4)} color="#ffe14d"/>
      <Puff x={hx+30} y={hy+120} k={k(5.6,.7)} s={1} color="#fff"/>
    </>
  }
  const [hx,hy]=headAt(L)
  L.lL+=8*kick*sin(t*11); L.lR-=8*kick*sin(t*11)
  // 部件飛過來的這 1.9 秒，煙裡照樣在忙：踩腳、老鼠探頭、剪刀飛出來、手伸出來亂揮、尾巴甩
  const busy=cloudBusy(t,L,[[.05,'stomp',-1],[.3,'mouse',1],[.6,'tool',-1,'✂️'],[.9,'arm',1],[1.2,'stomp',1],[1.25,'tail',0],[1.45,'mouse',-1],[1.5,'arm',-1]],hx,hy)
  return {cy:0,L,F:t<1.9?look(F.face,F.eyes,'none'):F,m1,m2,nest:1,babies:1,front:<>
    <Whirl x={hx} y={hy} t={t} k={1} clear={e(1.86,.5)} pulse={busy.pulse}/>
    {t<1.9&&busy.els}
    <Pop x={hx} y={hy-40} k={k(1.86,.6)} color="#fff36b"/>
    {front}
  </>}
}

export function LionHair({page,c,t,pulse,hits}:Shot){
  const s=scene(page,c,t)
  const L={...s.L}, F={...s.F}
  // 點畫面：跳一下、頭髮炸開；第三下大吼（嘴張到最大、頭變大）
  const roar=hits>0&&hits%3===0&&pulse>.01
  L.y-=48*pulse
  L.fluff+=.6*pulse
  if(roar){F.face='roar';L.mouth=1;L.hs*=1+.2*pulse;F.eyes='squeeze'}
  else if(pulse>.3&&hits>0){F.eyes='happy'}
  const [hx,hy]=headAt(L)
  const z=s.zoom??1
  // 越往上看，鏡頭也越往右移：樹頂的戲（獅子、頭髮、小燕子）擺回畫面中間
  const cx=-110*Math.min(1,Math.max(0,s.cy/330))
  return <>
    <rect width="800" height="450" fill="#5fc6f6"/>
    <g transform={`translate(400 450) scale(${z}) translate(-400 -450)`}>
    <Land t={t} cx={cx} cy={s.cy} bend={s.bend??0}/>
    <g transform={`translate(${cx} ${s.cy})`}>
      {(s.nest??0)>0&&<At x={NEST_X} y={BRANCH_Y-6} s={s.nest}><Nest t={t} babies={s.babies??0} cheer={s.cheer??0}/></At>}
      {(s.cup??-1)>=0&&<At x={CUP_X} y={406} s={.85}><Cup t={t} steam={s.cup??0}/></At>}
      {s.cup===undefined&&<At x={CUP_X} y={406} s={.85}><Cup t={t} steam={.6}/></At>}
      <Mus m={s.m1} t={t} ph={0}/>
      <Mus m={s.m2} t={t} ph={1.7}/>
    </g>
    <g transform={`translate(${cx} ${s.cy})`}>
      {s.mid}
      <Lion p={L} f={F} t={t}/>
      {(s.water??0)>0&&<g opacity={s.water}>
        <path d="M530 414H812V470H504Z" fill="#43b9dc"/>
        {/* 水圈收在河裡，不畫到草地上 */}
        <ellipse cx={645} cy={414} rx={102+6*sin(t*6)} ry={17} fill="#6fd0ee" stroke="#2b8fb8" strokeWidth="5"/>
        {[0,1].map(i=><ellipse key={i} cx={650} cy={416} rx={106+24*((t*.8+i*.5)%1)} ry={20+8*((t*.8+i*.5)%1)} fill="none" stroke="#fff" strokeWidth="4" opacity={1-((t*.8+i*.5)%1)}/>)}
      </g>}
      {s.front}
      <Pop x={hx} y={hy} k={roar?1-pulse:0} color="#ffb347"/>
      {pulse>.01&&!roar&&<Icon x={hx+110} y={hy-30-50*pulse} s={60*pulse}>⭐</Icon>}
      {roar&&<Icon x={hx-120} y={hy-20} s={70*pulse}>💥</Icon>}
    </g>
    </g>
  </>
}

export const reels: Reel[] = [{
  id: 'lionhair', Scene: LionHair, hero: '獅子', thirdTap: rumble,
  spots: { 蛇: [498, 192], 蜂: [498, 192], 雲: [470, 140], 燕: [540, 140], 茶: [215, 352], 河: [658, 398], 花: [470, 262], 糖: [498, 246], 雪: [470, 252] },
}]
