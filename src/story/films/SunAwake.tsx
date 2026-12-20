import {useId,type ReactNode} from 'react'
import {At,Pop,timing,ink,sin,cos,abs,PI,sides,seq,type Shot,type Reel} from './ReelKit'
import {achoo} from '../../lib/sfx'

// 《太陽不想睡》整本用程式畫的關節動畫。
// 太陽：圓臉（雀斑、眉毛、嘴可以張到很大）、一圈十二道光（各自伸縮擺動，可以炸開、垂下來、拉成一條橡皮筋）、兩隻手（上臂＋前臂）、兩條短腿（大腿＋小腿、紅球鞋）。
// 月公公：月亮就是他的頭和身體（坑坑洞洞），白眉毛白鬍子、長長的睡帽（尾巴的毛球慢半拍甩）、條紋睡衣、手腳、拖鞋。
// 動作寫成「關鍵格」，中間用不會衝過頭的平滑曲線補（跟《獅子的頭髮飛了》《山羊什麼都吃》同一套）。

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
  const keys=[...raw].sort((a,b)=>a[0]-b[0])
  const ts=keys.map(k=>k[0]), states:T[]=[]
  let cur={...base}
  for(const [,k] of keys){cur={...cur,...k} as T;states.push(cur)}
  const out={...base}
  for(const f in base)(out as Record<string,number>)[f]=curve(t,ts,states.map(s=>s[f]))
  return out
}
function mix(a:string,b:string,k:number){
  const p=(c:string,i:number)=>parseInt(c.slice(1+2*i,3+2*i),16)
  return '#'+[0,1,2].map(i=>Math.round(p(a,i)+(p(b,i)-p(a,i))*Math.max(0,Math.min(1,k))).toString(16).padStart(2,'0')).join('')
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const R=PI/180
const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
// 一段一段的位置（拋物線）：from → to，高 h
const toss=(k:number,from:readonly [number,number],to:readonly [number,number],h:number)=>[lerp(from[0],to[0],k),lerp(from[1],to[1],k)-h*sin(PI*k)] as const
type P2=readonly [number,number]

// ── 共用小零件 ──────────────────────────────────────
function limbEnd(x:number,y:number,a:number,e:number,l1:number,l2:number,s:number){
  const ex=x+s*l1*sin(a*R), ey=y+l1*cos(a*R)
  return {ex,ey,px:ex+s*l2*sin((a+e)*R),py:ey+l2*cos((a+e)*R)}
}
function Limb({x,y,a,e,l1,l2,s,w,color,stripe,children}:{x:number;y:number;a:number;e:number;l1:number;l2:number;s:number;w:number;color:string;stripe?:string;children?:ReactNode}){
  const {ex,ey,px,py}=limbEnd(x,y,a,e,l1,l2,s)
  const d=`M${x} ${y}L${ex} ${ey}L${px} ${py}`
  return <g>
    <path d={d} stroke={ink} strokeWidth={w+10} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    {stripe&&<path d={d} stroke={stripe} strokeWidth={w} fill="none" strokeDasharray="5 9" strokeLinejoin="round"/>}
    <At x={px} y={py} r={-s*(a+e)}>{children}</At>
  </g>
}
function Puff({x,y,k,s=1,color='#fff',edge='#c9d3ef'}:{x:number;y:number;k:number;s?:number;color?:string;edge?:string}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} s={s*(.5+.8*k)}>{seq(7).map(i=><circle key={i} cx={55*cos(i*.9)*(.6+k)} cy={40*sin(i*.9)*(.6+k)} r={30*(1-k*.6)}
    fill={color} stroke={edge} strokeWidth="4" opacity={1-k*.6}/>)}</At>
}
function Spark({x,y,s=1,r=0,c='#fff36b'}:{x:number;y:number;s?:number;r?:number;c?:string}){
  return <At x={x} y={y} s={s} r={r}><path d="M0 -22L6 -6L22 0L6 6L0 22L-6 6L-22 0L-6 -6Z" fill={c} stroke="#e0a400" strokeWidth="3" strokeLinejoin="round"/></At>
}
function StarDot({x,y,s=1,k=1}:{x:number;y:number;s?:number;k?:number}){
  if(k<=0)return null
  const pts=seq(10).map(i=>{const a=(i*36-90)*R, rr=i%2?7:16;return `${rr*cos(a)} ${rr*sin(a)}`}).join('L')
  return <At x={x} y={y} s={s*Math.min(1,k*1.6)*(1+.3*sin(PI*clamp(k)))}><path d={'M'+pts+'Z'} fill="#fff6a8" stroke="#e8c94a" strokeWidth="3" strokeLinejoin="round"/></At>
}
function Zzz({x,y,t,s=1,ph=0}:{x:number;y:number;t:number;s?:number;ph?:number}){
  return <g>{seq(3).map(i=>{const f=((t*.7+i/3+ph)%1);return <text key={i} x={x+30*f+8*sin(t*3+i)} y={y-70*f} fontSize={(20+16*f)*s} fontWeight="bold"
    fill="#fff" stroke={ink} strokeWidth="3" paintOrder="stroke" opacity={1-f*.8} textAnchor="middle">z</text>})}</g>
}

// ── 太陽 ────────────────────────────────────────────
const SUNY='#ffd43b', SUNO='#ff9f1c', RAY1='#ffb52e', RAY2='#ff8a1e', SHOE='#e8423a'
const SUN={x:520,y:250,s:.92,r:0,sq:1,w:1,lean:0,hy:0,hr:0,look:0,lookY:0,brow:0,jaw:0,
  ray:1,bristle:0,droop:0,spin:0,hide:-1,aL:20,eL:-30,aR:20,eR:-30,lL:4,kL:-4,lR:4,kR:-4,legL:1,legR:1,
  blush:0,dim:0,glow:1,tongue:0,tear:0,sweat:0,shiver:0,crab:0,crumb:0,wet:0,hug:0}
type SP=typeof SUN
type SFace='smile'|'grin'|'open'|'o'|'frown'|'laugh'|'yawn'|'tongue'|'chatter'|'scream'|'chew'|'sleep'|'pout'|'wavy'
type SEye='open'|'shut'|'happy'|'wide'|'dizzy'|'squeeze'|'half'|'sly'
type SF={face:SFace;eyes:SEye}
const sf=(face:SFace,eyes:SEye):SF=>({face,eyes})
const SUN_HIP=-40, SUN_C=-92, SUN_FR=64
// 太陽身上的點（舞台座標）。lx,ly 是太陽自己的座標（腳底中間是 0,0；face=true 表示跟著臉一起晃）
function spt(S:SP,lx:number,ly:number,face=false){
  let x=lx,y=ly
  if(face){const a=S.hr*R, cy=SUN_C+S.hy;const dx=lx, dy=ly-SUN_C;x=dx*cos(a)-dy*sin(a);y=cy+dx*sin(a)+dy*cos(a)}
  const a=S.lean*R, vy=y-SUN_HIP
  const lx2=x*cos(a)-vy*sin(a), ly2=x*sin(a)+vy*cos(a)+SUN_HIP
  const sx=S.w*S.s*(1+(1-S.sq)*.9), sy=S.s*S.sq
  const px=lx2*sx, py=ly2*sy, pv=SUN_C*S.s, rr=S.r*R
  const qx=px*cos(rr)-(py-pv)*sin(rr), qy=px*sin(rr)+(py-pv)*cos(rr)+pv
  return [S.x+qx,S.y+qy] as const
}
const sunFace=(S:SP)=>spt(S,0,SUN_C,true)
const sunMouth=(S:SP)=>spt(S,0,SUN_C+26+10*S.jaw,true)
const sunHand=(S:SP,side:number)=>{const e=limbEnd(side*54,SUN_C+22,side<0?S.aL:S.aR,side<0?S.eL:S.eR,24,22,side);return spt(S,e.px,e.py)}
const rayAng=(S:SP,i:number)=>i*30+S.spin
// 第 i 道光的根（臉邊）在舞台上的位置
const rayRoot=(S:SP,i:number)=>{const a=rayAng(S,i)*R;return spt(S,58*sin(a),SUN_C+S.hy-58*cos(a),true)}

function SEyeG({k,look,lookY,t}:{k:SEye;look:number;lookY:number;t:number}){
  if(k==='shut')return <path d="M-12 0Q0 9 12 0" fill="none" strokeWidth="6"/>
  if(k==='squeeze')return <path d="M-12 -8L7 0L-12 8" fill="none" strokeWidth="6"/>
  if(k==='happy')return <path d="M-12 5Q0 -12 12 5" fill="none" strokeWidth="6"/>
  if(k==='dizzy')return <g transform={`rotate(${t*500})`}><path d="M0 0m-10 0a10 10 0 1 0 10 -10a6 6 0 1 0 -4 8" fill="none" strokeWidth="4"/></g>
  if(k==='wide')return <g><circle r="17" fill="#fff" strokeWidth="5"/><circle cx={look*.8} cy={lookY*.8} r="7" fill={ink} stroke="none"/></g>
  if(k==='half')return <g><ellipse rx="10" ry="12" fill={ink} stroke="none" transform={`translate(${look*.6} 2)`}/><path d="M-15 -1H15V-17H-15Z" fill={SUNY} stroke="none"/><path d="M-13 -1H13" strokeWidth="5"/></g>
  if(k==='sly')return <g><ellipse cx={look*.6} cy="2" rx="9" ry="9" fill={ink} stroke="none"/><path d="M-15 -3Q0 -8 15 -1V-17H-15Z" fill={SUNY} stroke="none"/><path d="M-13 -3Q0 -8 13 -1" strokeWidth="5" fill="none"/></g>
  return <g transform={`translate(${look} ${lookY})`}>
    <ellipse rx="10" ry="14" fill={ink} stroke="none"/><circle cx="-3" cy="-5" r="4" fill="#fff" stroke="none"/>
  </g>
}
function SMouth({f,S,t}:{f:SFace;S:SP;t:number}){
  const j=S.jaw
  if(f==='open'||f==='laugh'||f==='yawn'||f==='scream'){
    const rx=(f==='yawn'?16:14)+(f==='scream'?26:20)*j, ry=6+(f==='yawn'?30:24)*j
    return <g>
      <ellipse cy={24+10*j} rx={rx} ry={ry} fill="#8e2646" strokeWidth="5"/>
      <ellipse cy={24+10*j+ry*.5} rx={rx*.55} ry={ry*.36} fill="#ff7b8f" stroke="none"/>
      {(f==='laugh'||f==='scream')&&<path d={`M${-rx*.7} ${24+10*j-ry*.55}H${rx*.7}`} stroke="#fff" strokeWidth="6"/>}
      {S.tongue>0&&<path d={`M-10 ${24+10*j+ry*.4}Q-12 ${24+10*j+ry+20*S.tongue} 0 ${24+10*j+ry+24*S.tongue}Q12 ${24+10*j+ry+20*S.tongue} 10 ${24+10*j+ry*.4}Z`} fill="#ff6f86" strokeWidth="4"/>}
    </g>
  }
  if(f==='grin')return <g><path d="M-24 18Q0 50 24 18Z" fill="#8e2646" strokeWidth="5"/><path d="M-20 19H20" stroke="#fff" strokeWidth="5"/><path d="M-10 34Q0 28 10 34Q0 42 -10 34Z" fill="#ff7b8f" stroke="none"/></g>
  if(f==='tongue')return <g><path d="M-18 22Q0 34 18 22" fill="none" strokeWidth="5"/>
    <g transform={`translate(4 27) rotate(${14*sin(t*16)})`}><path d="M-10 0Q-12 26 0 30Q12 26 10 0Z" fill="#ff6f86" strokeWidth="4"/><path d="M0 4V20" stroke="#d94a64" strokeWidth="3"/></g></g>
  if(f==='chew'){const c=abs(sin(t*13));return <g><path d={`M-12 ${24+3*c}Q0 ${30-4*c} 12 ${24+3*c}`} fill="none" strokeWidth="5"/>
    {sides.map(s=><circle key={s} cx={s*30} cy={22} r={5+8*(s<0?c:1-c)} fill={SUNY} strokeWidth="4"/>)}</g>}
  if(f==='chatter'){const q=abs(sin(t*40))*5;return <g><rect x="-17" y={20-q/2} width="34" height={12+q} rx="5" fill="#fff" strokeWidth="4"/><path d={`M-17 ${26}H17M-6 ${20-q/2}V${32+q/2}M6 ${20-q/2}V${32+q/2}`} strokeWidth="2"/></g>}
  if(f==='o')return <ellipse cy="28" rx="9" ry="11" fill="#8e2646" strokeWidth="5"/>
  if(f==='frown')return <path d="M-14 32Q0 22 14 32" fill="none" strokeWidth="5"/>
  if(f==='pout')return <g><path d="M-8 28Q-12 22 -4 22Q0 18 4 22Q12 22 8 28Q0 34 -8 28Z" fill="#ff7b8f" strokeWidth="4"/></g>
  if(f==='wavy')return <path d={`M-16 28Q-8 ${22+4*sin(t*30)} 0 28T16 28`} fill="none" strokeWidth="5"/>
  if(f==='sleep')return <g><ellipse cy={28} rx={5+4*j} ry={4+6*j} fill="#8e2646" strokeWidth="4"/></g>
  return <path d="M-16 22Q0 36 16 22" fill="none" strokeWidth="5"/>
}
// 一道光：從臉邊往外的火焰形
function RayShape({len,wid,c,kink=0}:{len:number;wid:number;c:string;kink?:number}){
  const k=kink*wid*.6
  return <path d={`M${-wid} 4C${-wid*.9} ${-len*.45} ${-wid*.3+k} ${-len*.8} 0 ${-len}C${wid*.3+k} ${-len*.8} ${wid*.9} ${-len*.45} ${wid} 4Z`} fill={c} stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
}
function Sun({S,f,t}:{S:SP;f:SF;t:number}){
  const sx=S.w*S.s*(1+(1-S.sq)*.9), sy=S.s*S.sq, pv=SUN_C*S.s
  const face=mix(SUNY,'#ffa94a',S.dim), edge=mix(SUNO,'#e8702a',S.dim)
  const cy=SUN_C+S.hy
  const shake=S.shiver*sin(t*70)*3
  const rays=seq(12).map(i=>{
    if(i===S.hide)return null
    let a=rayAng(S,i)+5*sin(t*5+i*1.7)*(1-S.droop)
    // 垂下來：每道光往下偏，越靠上偏越多，長度縮短
    const down=((a%360)+360)%360, toDown=down<=180?180-down:-(down-180)
    a+=toDown*.55*S.droop
    const base=(i%2?30:42)*S.ray*(1-.35*S.droop)*(1+.75*S.bristle)*(1-.25*S.dim)
    const len=base+(S.bristle>0?8*S.bristle*sin(t*40+i*2):0)+4*sin(t*4+i)
    const wid=(i%2?12:15)*(1-.35*S.bristle)
    return <At key={i} x={0} y={cy} r={a+(S.shiver?6*sin(t*60+i):0)}><At x={0} y={-56} r={0}>
      <RayShape len={len} wid={wid} c={mix(i%2?RAY2:RAY1,'#e8702a',S.dim)} kink={S.bristle*sin(i*2.3)}/>
    </At></At>
  })
  const legs=sides.map(s=>{const lk=s<0?S.legL:S.legR;if(lk<=0)return null;return <Limb key={s} x={s*20} y={SUN_HIP} a={s<0?S.lL:S.lR} e={s<0?S.kL:S.kR} l1={20*lk} l2={18*lk} s={s} w={14} color={edge}>
    <g stroke={ink} strokeWidth="5"><path d="M-6 -4H14Q22 -4 22 4V8H-10V2Q-10 -4 -6 -4Z" fill={SHOE}/><path d="M-10 8H22" stroke="#fff" strokeWidth="4"/></g>
  </Limb>})
  const arms=sides.map(s=><Limb key={s} x={s*54} y={SUN_C+22} a={s<0?S.aL:S.aR} e={s<0?S.eL:S.eR} l1={24} l2={22} s={s} w={13} color={edge}>
    {S.crab>.05?<g transform={`scale(${.4+.9*S.crab})`} stroke={ink} strokeWidth="5" strokeLinejoin="round">
      <path d="M0 0C-26 -10 -30 -46 -6 -50C-16 -36 -10 -24 4 -22C18 -26 24 -40 18 -50C38 -40 30 -6 0 0Z" fill="#ff5a3c" transform={`rotate(${18*sin(t*14)})`}/>
    </g>:<circle r="11" fill={face} stroke={ink} strokeWidth="5"/>}
  </Limb>)
  return <At x={S.x+shake} y={S.y}><g transform={`rotate(${S.r} 0 ${pv}) scale(${sx} ${sy})`} strokeLinecap="round" strokeLinejoin="round">
    {S.glow>0&&<circle cx={0} cy={cy} r={130+8*sin(t*3)} fill="#fff4b0" opacity={.32*S.glow}/>}
    {legs}
    <g transform={`rotate(${S.lean} 0 ${SUN_HIP})`}>
      <g transform={`rotate(${S.hr} 0 ${cy})`}>
        {rays}
        <circle cx={0} cy={cy} r={SUN_FR} fill={face} stroke={ink} strokeWidth="6"/>
        <circle cx={0} cy={cy} r={SUN_FR-12} fill="none" stroke={mix(face,'#ffffff',.35)} strokeWidth="6" opacity=".6"/>
        <g transform={`translate(0 ${cy})`} stroke={ink}>
          {S.wet>0&&seq(5).map(i=><path key={i} d={`M${-40+i*20} ${-20+(i%2)*10}q-4 ${10+10*S.wet} 0 ${16+12*S.wet}q4 -6 0 ${-16-12*S.wet}`} fill="#9fe0ff" strokeWidth="3" opacity={S.wet}/>)}
          {sides.map(s=><ellipse key={s} cx={s*36} cy={16} rx={12} ry={8} fill="#ff6f7d" stroke="none" opacity={.4+.5*S.blush}/>)}
          {[[-42,8],[-34,14],[-44,18],[34,14],[42,8],[44,18]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.6" fill="#d9822b" stroke="none"/>)}
          {S.crab<=.3&&sides.map(s=><path key={s} d={`M${s*10} ${-26-6*S.brow}L${s*32} ${-28-6*Math.max(S.brow,0)+6*Math.min(S.brow,0)}`} strokeWidth="6" fill="none"/>)}
          {/* 變成蟹：眼睛長在兩根柄上，伸到頭頂外面 */}
          {S.crab>.3?sides.map(s=><g key={s}><path d={`M${s*18} -14L${s*30} ${-14-74*S.crab}`} strokeWidth="7"/>
              <circle cx={s*30} cy={-14-74*S.crab} r={17} fill="#fff" strokeWidth="5"/>
              <g transform={`translate(${s*30} ${-14-74*S.crab}) scale(${.8*s} .8)`} strokeWidth="6"><SEyeG k={f.eyes} look={S.look*s} lookY={S.lookY} t={t}/></g></g>)
            :sides.map(s=><g key={s} transform={`translate(${s*22} -6) scale(${s} 1)`} strokeWidth="5"><SEyeG k={f.eyes} look={S.look*s} lookY={S.lookY} t={t}/></g>)}
          <g strokeWidth="5"><SMouth f={f.face} S={S} t={t}/></g>
          {S.crumb>0&&seq(5).map(i=><circle key={i} cx={-26+i*13} cy={40+(i%2)*8} r={4} fill="#d99a4e" strokeWidth="2" opacity={S.crumb}/>)}
          {S.tear>0&&sides.map(s=>seq(5).map(i=>{const g=((t*2.4+i/5)%1);return <ellipse key={s+'t'+i} cx={s*(26+90*g)} cy={-4-60*g+120*g*g} rx={7} ry={10} fill="#7fd6ff" strokeWidth="3" opacity={S.tear}/>}))}
          {S.sweat>0&&<path d={`M50 -40q8 12 0 18q-8 -6 0 -18Z`} fill="#9fe0ff" strokeWidth="3" opacity={S.sweat}/>}
        </g>
      </g>
      {arms}
    </g>
  </g></At>
}
// 被拉長的那一道光（畫在舞台上）：from 是臉邊的根，to 是被拉到的地方
function LongRay({from,to,t}:{from:P2;to:P2;t:number}){
  const dx=to[0]-from[0], dy=to[1]-from[1], L=Math.hypot(dx,dy), a=Math.atan2(dy,dx)/R
  const thin=Math.max(5,15-L/40)
  return <At x={from[0]} y={from[1]} r={a}>
    <path d={`M0 ${-thin-4}Q${L*.5} ${-thin*.4+2*sin(t*30)} ${L} -6L${L} 6Q${L*.5} ${thin*.4} 0 ${thin+4}Z`} fill={RAY1} stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
    <circle cx={L} cy={0} r={9} fill={RAY2} stroke={ink} strokeWidth="4"/>
  </At>
}

// ── 月公公 ──────────────────────────────────────────
const MOONC='#fff3c2', CRATER='#eadb9c', PJ='#7d9cf0', PJ2='#c9d6ff', CAP='#5b6fd6'
const MOON={x:660,y:405,s:.85,r:0,sq:1,w:1,lean:0,hop:0,look:0,lookY:0,brow:0,jaw:0,
  aL:16,eL:-20,aR:16,eR:-20,lL:4,kL:-4,lR:4,kR:-4,cap:1,capX:0,capY:0,capR:0,soot:0,frizz:0,hot:0,sweat:0,glow:0,bite:0,sit:0,blush:0,flat:0,tear:0}
type MP=typeof MOON
type MFace='smile'|'o'|'frown'|'yawn'|'grin'|'shock'|'laugh'|'cough'|'pout'|'sleep'|'whistle'|'strain'
type MEye='open'|'shut'|'happy'|'wide'|'dizzy'|'squeeze'|'half'|'blink'
type MF={face:MFace;eyes:MEye}
const mf=(face:MFace,eyes:MEye):MF=>({face,eyes})
const MOON_HIP=-40, MOON_C=-104, MOON_R=66
function mpt(M:MP,lx:number,ly:number){
  const a=M.lean*R, vy=ly-MOON_HIP
  const x2=lx*cos(a)-vy*sin(a), y2=lx*sin(a)+vy*cos(a)+MOON_HIP
  const sx=M.w*M.s*(1+(1-M.sq)*.9), sy=M.s*M.sq*(1-.6*M.flat), pv=MOON_C*M.s, rr=M.r*R
  const px=x2*sx, py=(y2+24*M.sit)*sy
  return [M.x+px*cos(rr)-(py-pv)*sin(rr), M.y-M.hop+px*sin(rr)+(py-pv)*cos(rr)+pv] as const
}
const moonHead=(M:MP)=>mpt(M,0,MOON_C-30)
const moonHand=(M:MP,side:number)=>{const e=limbEnd(side*60,MOON_C+24,side<0?M.aL:M.aR,side<0?M.eL:M.eR,24,22,side);return mpt(M,e.px,e.py)}
// 兩手伸過去碰舞台上的一點
function moonReach(M:MP,side:number,[tx,ty]:P2,k=1){
  if(k<=0)return M
  // 反算到月公公自己的座標（不管轉身與傾斜，只拿來算手的角度）
  const sx=M.w*M.s, sy=M.s*M.sq
  const lx=(tx-M.x)/sx, ly=(ty-(M.y-M.hop))/sy
  const dx=lx-side*60, dy=ly-(MOON_C+24)
  const a=Math.atan2(side*dx,dy)/R
  const out={...M}
  if(side<0){out.aL=lerp(M.aL,a,k);out.eL=lerp(M.eL,0,k)}else{out.aR=lerp(M.aR,a,k);out.eR=lerp(M.eR,0,k)}
  return out
}
function Moon({M,f,t,sky='#3f4185'}:{M:MP;f:MF;t:number;sky?:string}){
  const sx=M.w*M.s*(1+(1-M.sq)*.9), sy=M.s*M.sq*(1-.6*M.flat), pv=MOON_C*M.s
  const skin=mix(mix(MOONC,'#ffb08a',M.hot),'#3a3340',M.soot*.85), crat=mix(mix(CRATER,'#ff9a74',M.hot),'#2b2433',M.soot*.85)
  const cy=MOON_C
  const sitK=M.sit
  const id=useId()
  const legs=sides.map(s=><Limb key={s} x={s*24} y={MOON_HIP} a={(s<0?M.lL:M.lR)+70*sitK} e={(s<0?M.kL:M.kR)-70*sitK} l1={22} l2={20} s={s} w={18} color={PJ} stripe={PJ2}>
    <g stroke={ink} strokeWidth="5"><ellipse cx="8" cy="4" rx="18" ry="9" fill="#a86a4a"/><path d="M-6 0q14 -8 26 2" stroke="#e0a77e" strokeWidth="4" fill="none"/></g>
  </Limb>)
  const arms=sides.map(s=><Limb key={s} x={s*60} y={cy+24} a={s<0?M.aL:M.aR} e={s<0?M.eL:M.eR} l1={24} l2={22} s={s} w={16} color={PJ} stripe={PJ2}>
    <circle r="11" fill={skin} stroke={ink} strokeWidth="5"/>
  </Limb>)
  const capOn=M.cap
  const fz=M.frizz
  const beard=<g stroke={ink} strokeWidth="5">
    {fz>0.05?<path d={seq(16).map(i=>{const a=(i/16)*PI, rr=i%2?36+30*fz:44+46*fz;return `${i?'L':'M'}${-rr*cos(a)} ${30+rr*sin(a)*.9}`}).join('')+'Z'} fill="#f4f4f4"/>
      :<path d={`M-36 18C-40 50 -18 76 0 ${84+3*sin(t*4)}C18 76 40 50 36 18Q0 32 -36 18Z`} fill="#fbfbfb"/>}
    <path d="M-34 16Q-18 6 0 16Q18 6 34 16Q22 30 0 22Q-22 30 -34 16Z" fill="#fff" strokeWidth="4"/>
  </g>
  return <At x={M.x} y={M.y-M.hop}><g transform={`rotate(${M.r} 0 ${pv}) scale(${sx} ${sy}) translate(0 ${24*sitK})`} strokeLinecap="round" strokeLinejoin="round">
    {M.glow>0&&<circle cx={0} cy={cy} r={120+8*sin(t*2)} fill="#fff8d6" opacity={.35*M.glow}/>}
    {legs}
    <g transform={`rotate(${M.lean} 0 ${MOON_HIP})`}>
      <defs><clipPath id={id}><circle cx={0} cy={cy} r={MOON_R}/>
      </clipPath><clipPath id={'mb'+id.replace(/[^\w]/g,'')}><circle cx={0} cy={cy} r={MOON_R+10}/></clipPath></defs>
      {/* 月亮身體：被咬一口（bite）時右上缺一塊 */}
      <g>
        <circle cx={0} cy={cy} r={MOON_R+7} fill="#fffbe0" opacity=".5"/>
        <circle cx={0} cy={cy} r={MOON_R} fill={skin} stroke={ink} strokeWidth="6"/>
        <g clipPath={`url(#${id})`}>
          {[[-40,-30,13],[42,-36,10],[-50,4,8],[50,0,7]].map(([x,y,r],i)=><circle key={i} cx={x} cy={cy+y} r={r} fill={crat} stroke="none"/>)}
          {/* 睡衣上衣蓋住下半身 */}
          <path d={`M-80 ${cy+40}Q0 ${cy+26} 80 ${cy+40}V${cy+90}H-80Z`} fill={PJ}/>
          {seq(9).map(i=><path key={i} d={`M${-72+i*18} ${cy+36}V${cy+90}`} stroke={PJ2} strokeWidth="6"/>)}
          <path d={`M-80 ${cy+40}Q0 ${cy+26} 80 ${cy+40}`} stroke={ink} strokeWidth="5" fill="none"/>
        </g>
      </g>
      {/* 被咬一大口：左邊缺掉三分之一以上，缺口邊上有三個牙印，變成彎月 */}
      {M.bite>0&&<g clipPath={`url(#mb${id.replace(/[^\w]/g,'')})`}>
        <circle cx={-MOON_R*.98} cy={cy-6} r={MOON_R*.9*M.bite} fill={sky} stroke={ink} strokeWidth="6"/>
        {[-34,0,34].map((d,i)=>{const a=d*R, rr=MOON_R*.9*M.bite;return <circle key={i} cx={-MOON_R*.98+rr*cos(a)} cy={cy-6+rr*sin(a)} r={11*M.bite} fill={sky} stroke={ink} strokeWidth="5"/>})}
        <circle cx={-MOON_R*.98} cy={cy-6} r={Math.max(0,MOON_R*.9*M.bite-3)} fill={sky} stroke="none"/>
        {[-34,0,34].map((d,i)=>{const a=d*R, rr=MOON_R*.9*M.bite;return <circle key={'f'+i} cx={-MOON_R*.98+rr*cos(a)} cy={cy-6+rr*sin(a)} r={Math.max(0,11*M.bite-3)} fill={sky} stroke="none"/>})}
      </g>}
      <g transform={`translate(${26*M.bite} ${cy}) scale(${1-.2*M.bite})`} stroke={ink}>
        {/* 眉毛 */}
        {sides.map(s=><path key={s} d={`M${s*8} ${-26-6*M.brow}Q${s*22} ${-38-6*M.brow} ${s*38} ${-24-2*M.brow}`} stroke="#fff" strokeWidth="9" fill="none"/>)}
        {sides.map(s=><path key={'o'+s} d={`M${s*8} ${-26-6*M.brow}Q${s*22} ${-38-6*M.brow} ${s*38} ${-24-2*M.brow}`} stroke={ink} strokeWidth="2" fill="none" opacity=".5"/>)}
        {/* 眼睛 */}
        {sides.map(s=><g key={'e'+s} transform={`translate(${s*22+M.look} ${-10+M.lookY})`} strokeWidth="5">
          {f.eyes==='open'&&<g><ellipse rx="7" ry="10" fill={M.soot>.5?'#fff':ink} stroke="none"/><circle cx="-2" cy="-4" r="3" fill={M.soot>.5?ink:'#fff'} stroke="none"/></g>}
          {f.eyes==='blink'&&<g><circle r="11" fill="#fff"/><circle r="4" fill={ink} stroke="none"/></g>}
          {f.eyes==='wide'&&<g><circle r="13" fill="#fff"/><circle cx={M.look*.4} r="5.5" fill={ink} stroke="none"/></g>}
          {f.eyes==='shut'&&<path d="M-9 0Q0 7 9 0" fill="none"/>}
          {f.eyes==='happy'&&<path d="M-9 4Q0 -8 9 4" fill="none"/>}
          {f.eyes==='squeeze'&&<path d={`M${-9*s} -7L${6*s} 0L${-9*s} 7`} fill="none"/>}
          {f.eyes==='half'&&<g><ellipse cy="3" rx="7" ry="7" fill={ink} stroke="none"/><path d="M-10 0H10" fill="none"/><path d="M-9 10Q0 15 9 10" stroke="#b9a7d8" strokeWidth="4" fill="none"/></g>}
          {f.eyes==='dizzy'&&<g transform={`rotate(${t*500})`}><path d="M0 0m-8 0a8 8 0 1 0 8 -8a5 5 0 1 0 -3 6" fill="none" strokeWidth="3"/></g>}
        </g>)}
        {/* 鼻子 */}
        <ellipse cx="0" cy="6" rx="10" ry="8" fill={mix('#ffd29a','#2b2433',M.soot*.6)} strokeWidth="4"/>
        {sides.map(s=><ellipse key={'b'+s} cx={s*38} cy={8} rx={9} ry={6} fill="#ffa2a2" stroke="none" opacity={.45+.5*M.blush}/>)}
        {beard}
        {/* 嘴：在鬍子上面開 */}
        {f.face==='o'&&<ellipse cy="26" rx="7" ry="9" fill="#8e2646" strokeWidth="4"/>}
        {f.face==='shock'&&<ellipse cy="28" rx="11" ry="15" fill="#8e2646" strokeWidth="4"/>}
        {f.face==='yawn'&&<g><ellipse cy={30+6*M.jaw} rx={12+10*M.jaw} ry={8+20*M.jaw} fill="#8e2646" strokeWidth="4"/><ellipse cy={36+14*M.jaw} rx={7+5*M.jaw} ry={3+6*M.jaw} fill="#ff7b8f" stroke="none"/></g>}
        {f.face==='laugh'&&<g><path d="M-18 22Q0 50 18 22Z" fill="#8e2646" strokeWidth="4"/><ellipse cy="36" rx="7" ry="4" fill="#ff7b8f" stroke="none"/></g>}
        {f.face==='grin'&&<g><path d="M-16 22Q0 40 16 22Z" fill="#8e2646" strokeWidth="4"/><path d="M-12 23H12" stroke="#fff" strokeWidth="4"/></g>}
        {f.face==='frown'&&<path d="M-10 30Q0 22 10 30" fill="none" strokeWidth="4"/>}
        {f.face==='pout'&&<path d="M-8 26Q0 20 8 26Q0 32 -8 26Z" fill="#ff7b8f" strokeWidth="4"/>}
        {f.face==='smile'&&<path d="M-10 24Q0 32 10 24" fill="none" strokeWidth="4"/>}
        {f.face==='cough'&&<ellipse cy="26" rx="8" ry="6" fill="#8e2646" strokeWidth="4"/>}
        {f.face==='strain'&&<path d="M-12 26H12M-12 26l3 4M12 26l-3 4" fill="none" strokeWidth="4"/>}
        {f.face==='whistle'&&<g><ellipse cy="24" rx="6" ry="6" fill="#8e2646" strokeWidth="4"/><path d="M-30 -2l-12 -10" strokeWidth="0"/></g>}
        {f.face==='sleep'&&<ellipse cy="26" rx="5" ry="4" fill="#8e2646" strokeWidth="4"/>}
        {M.sweat>0&&<path d="M-48 -34q7 11 0 16q-7 -5 0 -16Z" fill="#9fe0ff" strokeWidth="3" opacity={M.sweat}/>}
        {M.tear>0&&sides.map(s=>seq(4).map(i=>{const g=((t*2+i/4)%1);return <ellipse key={s+'t'+i} cx={s*(24+70*g)} cy={-6-40*g+100*g*g} rx={6} ry={9} fill="#7fd6ff" strokeWidth="3" opacity={M.tear}/>}))}
      </g>
      {/* 睡帽 */}
      {capOn>0&&<g transform={`translate(${16+M.capX} ${cy-52+M.capY}) rotate(${18+M.capR}) scale(.8)`} stroke={ink} strokeWidth="5" opacity={capOn}>
        <path d={`M-56 10Q-50 -50 6 -64Q50 -70 ${84+8*sin(t*3)} ${-20+10*sin(t*3+.6)}Q40 -30 52 10Z`} fill={CAP}/>
        {[[-30,-14],[0,-34],[24,-10],[40,-40],[-14,-48]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5" fill="#fff" stroke="none"/>)}
        <rect x="-62" y="0" width="120" height="22" rx="11" fill="#fff"/>
        <circle cx={88+8*sin(t*3)} cy={-16+10*sin(t*3+.6)} r="15" fill="#fff"/>
      </g>}
      {arms}
    </g>
  </g></At>
}

// ── 小兔（一直頂著黑眼圈抱枕頭） ─────────────────────
const BUN={x:92,y:405,s:.8,r:0,sq:1,hop:0,ear:0,nod:0,pillow:1,pilY:0,jaw:0,blink:0}
type BP=typeof BUN
type BFace='flat'|'o'|'yawn'|'frown'|'smile'|'sleep'
type BEye='half'|'shut'|'wide'|'open'
function Bunny({B,face,eyes,t}:{B:BP;face:BFace;eyes:BEye;t:number}){
  return <At x={B.x} y={B.y-B.hop}><g transform={`rotate(${B.r} 0 -50) scale(${B.s*(1+(1-B.sq)*.6)} ${B.s*B.sq})`} stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="-40" cy="-16" rx="16" ry="14" fill="#fff"/>
    <ellipse cy="-46" rx="46" ry="44" fill="#f2eefa"/>
    {sides.map(s=><ellipse key={s} cx={s*24} cy={-4} rx={20} ry={11} fill="#f2eefa"/>)}
    <g transform={`translate(0 ${-102+16*B.nod}) rotate(${10*B.nod})`}>
      {sides.map(s=><At key={s} x={s*16} y={-30} r={s*(8+B.ear)+4*sin(t*3+s)}>
        <path d="M0 0C-16 -30 -12 -76 0 -80C12 -76 16 -30 0 0Z" fill="#f2eefa"/><path d="M0 -10C-7 -30 -6 -62 0 -66C6 -62 7 -30 0 -10Z" fill="#ffb7c6" stroke="none"/>
      </At>)}
      <circle r="40" fill="#f2eefa"/>
      {sides.map(s=><g key={s} transform={`translate(${s*16} -4)`}>
        <ellipse cy="7" rx="13" ry="10" fill="#9b8fc4" stroke="none" opacity=".75"/>
        {eyes==='half'&&<g><ellipse cy="2" rx="6" ry="6" fill={ink} stroke="none"/><path d="M-9 -1H9" strokeWidth="5"/></g>}
        {eyes==='shut'&&<path d="M-8 2Q0 7 8 2" fill="none"/>}
        {eyes==='wide'&&<g><circle r="11" fill="#fff"/><circle r="5" fill={ink} stroke="none"/></g>}
        {eyes==='open'&&<ellipse rx="6" ry="9" fill={ink} stroke="none"/>}
      </g>)}
      <path d="M-5 12Q0 8 5 12Q0 18 -5 12Z" fill="#ff8fa6" strokeWidth="3"/>
      {face==='flat'&&<path d="M-8 22H8" fill="none"/>}
      {face==='o'&&<ellipse cy="24" rx="5" ry="7" fill="#8e2646" strokeWidth="4"/>}
      {face==='yawn'&&<ellipse cy={24+4*B.jaw} rx={6+6*B.jaw} ry={5+12*B.jaw} fill="#8e2646" strokeWidth="4"/>}
      {face==='frown'&&<path d="M-8 26Q0 20 8 26" fill="none"/>}
      {face==='smile'&&<path d="M-8 20Q0 27 8 20" fill="none"/>}
      {face==='sleep'&&<path d="M-6 22Q0 26 6 22" fill="none"/>}
    </g>
    {B.pillow>0&&<g transform={`translate(0 ${-40+B.pilY})`}><rect x="-44" y="-24" width="88" height="48" rx="20" fill="#fff" />
      <path d="M-30 -8Q0 0 30 -8" stroke="#d7d0ee" strokeWidth="4" fill="none"/></g>}
  </g></At>
}

// ── 牛 ──────────────────────────────────────────────
const COW={x:250,y:405,s:.82,r:0,sq:1,w:1,hop:0,lean:0,hr:0,jaw:0,walk:0,spin:0,dizzy:0,blush:0,tail:0}
type CP=typeof COW
// 牛嘴在舞台上的位置（咬光的地方）
const cowMouth=(C:CP)=>{const a=C.r*R, lx=86+12*cos(C.hr*R), ly=-118+40*sin(C.hr*R);const px=lx*C.s*C.w, py=ly*C.s*C.sq;const pv=-80*C.s
  return [C.x+px*cos(a)-(py-pv)*sin(a), C.y-C.hop+px*sin(a)+(py-pv)*cos(a)+pv] as const}
function Cow({C,t,eyes='open'}:{C:CP;t:number;eyes?:'open'|'wide'|'shut'|'dizzy'|'squeeze'}){
  const step=C.walk*sin(t*16)
  const legs=[-46,-26,34,54].map((x,i)=><At key={i} x={x} y={-54} r={(i%2?1:-1)*24*step}>
    <path d="M-9 0V48H9V0Z" fill="#fff"/><path d="M-10 40H10V54H-10Z" fill="#4a3a3a"/>
  </At>)
  return <At x={C.x} y={C.y-C.hop}><g transform={`rotate(${C.r} 0 ${-80*C.s}) scale(${C.s*C.w*(1+(1-C.sq)*.6)} ${C.s*C.sq})`} stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <At x={-78} y={-96} r={-30+C.tail+20*sin(t*6)}><path d="M0 0Q-20 30 -10 56" fill="none" strokeWidth="6"/><ellipse cx="-10" cy="62" rx="8" ry="12" fill="#4a3a3a"/></At>
    {legs}
    <g transform={`rotate(${C.lean} 0 -60)`}>
      <ellipse cx="4" cy="-90" rx="88" ry="48" fill="#fff"/>
      <path d="M-60 -120Q-30 -132 -20 -104Q-34 -80 -64 -92Z" fill="#3a3a44" stroke="none"/>
      <path d="M20 -66Q44 -60 40 -44Q14 -40 10 -60Z" fill="#3a3a44" stroke="none"/>
      <ellipse cx="-14" cy="-52" rx="16" ry="9" fill="#ffb3c6"/>
      <g transform={`translate(86 -118) rotate(${C.hr})`}>
        {sides.map(s=><g key={s}><path d={`M${s*16} -34Q${s*30} -60 ${s*14} -66`} fill="none" stroke="#f0d9a8" strokeWidth="10"/><path d={`M${s*16} -34Q${s*30} -60 ${s*14} -66`} fill="none" stroke={ink} strokeWidth="2"/></g>)}
        {sides.map(s=><ellipse key={'e'+s} cx={s*42} cy={-22} rx={18} ry={9} fill="#fff" transform={`rotate(${s*20} ${s*42} -22)`}/>)}
        <ellipse cy="-14" rx="36" ry="34" fill="#fff"/>
        <path d="M-30 -36Q-10 -48 4 -30Q-10 -20 -30 -24Z" fill="#3a3a44" stroke="none"/>
        <ellipse cy={14+4*C.jaw} rx="32" ry={20+6*C.jaw} fill="#ffb3c6"/>
        {sides.map(s=><ellipse key={'n'+s} cx={s*12} cy={10} rx="5" ry="7" fill="#c05a7a" stroke="none"/>)}
        {C.jaw>.2&&<path d={`M-16 ${26+6*C.jaw}Q0 ${30+12*C.jaw} 16 ${26+6*C.jaw}`} fill="#8e2646" strokeWidth="4"/>}
        {sides.map(s=><g key={'y'+s} transform={`translate(${s*14} -20)`}>
          {eyes==='open'&&<ellipse rx="6" ry="9" fill={ink} stroke="none"/>}
          {eyes==='wide'&&<g><circle r="10" fill="#fff"/><circle r="4.5" fill={ink} stroke="none"/></g>}
          {eyes==='shut'&&<path d="M-7 0Q0 6 7 0" fill="none"/>}
          {eyes==='squeeze'&&<path d={`M${-7*s} -6L${6*s} 0L${-7*s} 6`} fill="none"/>}
          {eyes==='dizzy'&&<g transform={`rotate(${t*500})`}><path d="M0 0m-7 0a7 7 0 1 0 7 -7a4 4 0 1 0 -3 5" fill="none" strokeWidth="3"/></g>}
        </g>)}
        {C.blush>0&&sides.map(s=><ellipse key={'b'+s} cx={s*28} cy={-2} rx="8" ry="5" fill="#ff8f9e" stroke="none" opacity={C.blush}/>)}
      </g>
    </g>
  </g></At>
}

// ── 龜（站著走的，有殼；殼可以飛走） ───────────────────
const TUR={x:370,y:405,s:.85,r:0,sq:1,w:1,hop:0,lean:0,shell:1,walk:0,hide:0,blush:0,aL:20,eL:-20,aR:20,eR:-20,lL:4,lR:4,hr:0}
type TP=typeof TUR
const turHand=(T:TP,side:number)=>{const e=limbEnd(side*30,-78,side<0?T.aL:T.aR,side<0?T.eL:T.eR,18,16,side);const a=T.r*R
  const px=e.px*T.s*T.w, py=e.py*T.s*T.sq, pv=-60*T.s;return [T.x+px*cos(a)-(py-pv)*sin(a), T.y-T.hop+px*sin(a)+(py-pv)*cos(a)+pv] as const}
function Shell({t=0,spin=0}:{t?:number;spin?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" transform={`rotate(${spin})`}>
    <ellipse rx="54" ry="50" fill="#5aa84e"/>
    <path d="M0 -24L22 -10L16 16H-16L-22 -10Z" fill="#7cc865" strokeWidth="4"/>
    {seq(5).map(i=><path key={i} d={`M${24*cos((i*72-90)*R)} ${24*sin((i*72-90)*R)}L${50*cos((i*72-90)*R)} ${46*sin((i*72-90)*R)}`} strokeWidth="4"/>)}
    <ellipse rx="54" ry="50" fill="none" stroke="#3f7f38" strokeWidth="3" transform="scale(.92)"/>
    {t>0&&null}
  </g>
}
function Turtle({T,t,face='smile',eyes='open'}:{T:TP;t:number;face?:'smile'|'strain'|'o'|'shock'|'laugh'|'grin';eyes?:'open'|'wide'|'shut'|'squeeze'|'happy'}){
  const step=T.walk*sin(t*20)
  const G='#8fd06a'
  return <At x={T.x} y={T.y-T.hop}><g transform={`rotate(${T.r} 0 ${-60*T.s}) scale(${T.s*T.w*(1+(1-T.sq)*.6)} ${T.s*T.sq})`} stroke={ink} strokeLinejoin="round" strokeLinecap="round">
    {T.shell>0&&<At x={-6} y={-66}><Shell/></At>}
    {sides.map(s=><Limb key={s} x={s*16} y={-34} a={(s<0?T.lL:T.lR)+s*28*step} e={-10} l1={16} l2={14} s={s} w={16} color={G}>
      <ellipse cx="4" cy="2" rx="12" ry="7" fill={G} strokeWidth="4"/></Limb>)}
    <g transform={`rotate(${T.lean} 0 -40)`}>
      <ellipse cy="-64" rx="34" ry="40" fill={G} strokeWidth="5"/>
      {T.shell>0?<ellipse cy="-62" rx="26" ry="32" fill="#f3e3a0" strokeWidth="4"/>
        :<g><path d="M-30 -46Q0 -40 30 -46L28 -26Q0 -18 -28 -26Z" fill="#ff5a6a" strokeWidth="4"/>{seq(5).map(i=><circle key={i} cx={-20+i*10} cy={-36+(i%2)*4} r="3" fill="#fff" stroke="none"/>)}</g>}
      <g transform={`translate(0 ${-114+30*T.hide}) rotate(${T.hr})`} opacity={1}>
        <ellipse rx="30" ry="27" fill={G} strokeWidth="5"/>
        {sides.map(s=><g key={s} transform={`translate(${s*12} -6)`} strokeWidth="4">
          {eyes==='open'&&<ellipse rx="5" ry="8" fill={ink} stroke="none"/>}
          {eyes==='wide'&&<g><circle r="9" fill="#fff"/><circle r="4" fill={ink} stroke="none"/></g>}
          {eyes==='shut'&&<path d="M-6 0Q0 5 6 0" fill="none"/>}
          {eyes==='happy'&&<path d="M-6 3Q0 -5 6 3" fill="none"/>}
          {eyes==='squeeze'&&<path d={`M${-6*s} -5L${5*s} 0L${-6*s} 5`} fill="none"/>}
        </g>)}
        {face==='smile'&&<path d="M-10 10Q0 17 10 10" fill="none" strokeWidth="4"/>}
        {face==='grin'&&<path d="M-12 8Q0 22 12 8Z" fill="#8e2646" strokeWidth="4"/>}
        {face==='laugh'&&<ellipse cy="12" rx="11" ry={7+3*abs(sin(t*12))} fill="#8e2646" strokeWidth="4"/>}
        {face==='strain'&&<path d="M-10 12H10" fill="none" strokeWidth="4"/>}
        {face==='o'&&<ellipse cy="12" rx="5" ry="6" fill="#8e2646" strokeWidth="4"/>}
        {face==='shock'&&<ellipse cy="13" rx="8" ry="10" fill="#8e2646" strokeWidth="4"/>}
        {T.blush>0&&sides.map(s=><ellipse key={'b'+s} cx={s*20} cy={6} rx="7" ry="5" fill="#ff6f7d" stroke="none" opacity={T.blush}/>)}
      </g>
      {sides.map(s=><Limb key={s} x={s*30} y={-78} a={s<0?T.aL:T.aR} e={s<0?T.eL:T.eR} l1={18} l2={16} s={s} w={13} color={G}>
        <circle r="8" fill={G} strokeWidth="4"/></Limb>)}
    </g>
  </g></At>
}

// ── 熊（棕熊、黑熊） ─────────────────────────────────
const BEAR={x:220,y:405,s:.8,r:0,sq:1,w:1,hop:0,lean:0,hr:0,sit:0,aL:16,eL:-16,aR:16,eR:-16,lL:4,lR:4,walk:0,jaw:0,dark:0,look:0}
type RP=typeof BEAR
type RFace='smile'|'grin'|'o'|'yawn'|'shock'|'sleep'|'scream'
type REye='open'|'happy'|'shut'|'wide'|'half'
function Bear({B,black=false,face,eyes,t,part}:{B:RP;black?:boolean;face:RFace;eyes:REye;t:number;part?:'arms'}){
  const fur=black?mix('#4a4252','#141018',B.dark):'#b0703c', fur2=black?mix('#5a5262','#141018',B.dark):'#c98a52', muz=black?mix('#d8c2a0','#141018',B.dark*.9):'#f0d0a0'
  const step=B.walk*sin(t*14)
  const legs=sides.map(s=><Limb key={s} x={s*28} y={-50} a={(s<0?B.lL:B.lR)+24*step*s+70*B.sit} e={-6-60*B.sit} l1={22} l2={20} s={s} w={30} color={fur}>
    <ellipse cx="4" cy="4" rx="20" ry="11" fill={fur2} stroke={ink} strokeWidth="5"/></Limb>)
  const arms=sides.map(s=><Limb key={s} x={s*52} y={-126} a={s<0?B.aL:B.aR} e={s<0?B.eL:B.eR} l1={30} l2={28} s={s} w={26} color={fur}>
    <circle r="15" fill={fur2} stroke={ink} strokeWidth="5"/></Limb>)
  const eyeC=black&&B.dark>.5?'#fff':ink
  // 抱人的時候手畫在被抱的人前面
  if(part==='arms')return <At x={B.x} y={B.y-B.hop}><g transform={`rotate(${B.r} 0 -100) scale(${B.s*B.w*(1+(1-B.sq)*.6)} ${B.s*B.sq}) translate(0 ${36*B.sit})`} stroke={ink} strokeLinejoin="round" strokeLinecap="round">
    <g transform={`rotate(${B.lean} 0 -50)`}>{arms}</g></g></At>
  return <At x={B.x} y={B.y-B.hop}><g transform={`rotate(${B.r} 0 -100) scale(${B.s*B.w*(1+(1-B.sq)*.6)} ${B.s*B.sq}) translate(0 ${36*B.sit})`} stroke={ink} strokeLinejoin="round" strokeLinecap="round">
    {legs}
    <g transform={`rotate(${B.lean} 0 -50)`}>
      <ellipse cy="-104" rx="66" ry="72" fill={fur} strokeWidth="6"/>
      <ellipse cy="-90" rx="42" ry="46" fill={fur2} stroke="none"/>
      <g transform={`translate(0 -200) rotate(${B.hr})`}>
        {sides.map(s=><g key={s}><circle cx={s*42} cy={-36} r="20" fill={fur} strokeWidth="5"/><circle cx={s*42} cy={-36} r="10" fill={muz} stroke="none"/></g>)}
        <ellipse rx="56" ry="50" fill={fur} strokeWidth="6"/>
        <ellipse cy="18" rx="28" ry="22" fill={muz} strokeWidth="4"/>
        <ellipse cy="8" rx="11" ry="8" fill={black&&B.dark>.5?'#000':ink} stroke="none"/>
        {sides.map(s=><g key={'e'+s} transform={`translate(${s*22+B.look} -10)`} strokeWidth="5">
          {eyes==='open'&&<g><ellipse rx="7" ry="9" fill={eyeC} stroke="none"/>{black&&B.dark>.5&&<circle r="3" fill="#000" stroke="none"/>}</g>}
          {eyes==='wide'&&<g><circle r="12" fill="#fff"/><circle r="5" fill={black&&B.dark>.5?'#000':ink} stroke="none"/></g>}
          {eyes==='happy'&&<path d="M-8 4Q0 -7 8 4" fill="none" stroke={eyeC}/>}
          {eyes==='shut'&&<path d="M-8 0Q0 6 8 0" fill="none" stroke={eyeC}/>}
          {eyes==='half'&&<g><ellipse cy="3" rx="6" ry="6" fill={eyeC} stroke="none"/><path d="M-9 0H9" stroke={eyeC}/></g>}
        </g>)}
        {face==='smile'&&<path d="M-10 24Q0 32 10 24" fill="none" strokeWidth="4" stroke={black&&B.dark>.5?'#fff':ink}/>}
        {face==='grin'&&<g><path d="M-16 22Q0 42 16 22Z" fill="#8e2646" strokeWidth="4"/><path d="M-13 23H13" stroke="#fff" strokeWidth="5"/></g>}
        {face==='o'&&<ellipse cy="28" rx="6" ry="7" fill="#8e2646" strokeWidth="4"/>}
        {face==='yawn'&&<ellipse cy={28+4*B.jaw} rx={8+8*B.jaw} ry={6+14*B.jaw} fill="#8e2646" strokeWidth="4"/>}
        {face==='shock'&&<ellipse cy="30" rx="10" ry="13" fill="#8e2646" strokeWidth="4"/>}
        {face==='scream'&&<g><ellipse cy="30" rx="14" ry="16" fill="#8e2646" strokeWidth="4"/><path d="M-10 18H10" stroke="#fff" strokeWidth="5"/></g>}
        {face==='sleep'&&<path d="M-6 26Q0 30 6 26" fill="none" strokeWidth="4"/>}
      </g>
      {arms}
    </g>
  </g></At>
}

// ── 雷雲、燈、夢裡的東西 ───────────────────────────────
function Cloud({x,y,s=1,mad=0,t,sleep=0,laugh=0}:{x:number;y:number;s?:number;mad?:number;t:number;sleep?:number;laugh?:number}){
  const c=mix('#e9ecf6','#6c6f86',mad), e=mix('#b9c0d8','#3f4157',mad)
  return <At x={x} y={y} s={s*(1+.15*mad)}><g stroke={e} strokeWidth="5">
    {[[-50,8,34],[-20,-16,40],[22,-18,38],[52,6,32],[0,12,40]].map(([cx,cy,r],i)=><circle key={i} cx={cx} cy={cy+3*sin(t*3+i)} r={r} fill={c}/>)}
    <path d="M-78 22H78" stroke="none"/>
    <g stroke={ink} strokeWidth="4">
      {sleep>.5?sides.map(s=><path key={s} d={`M${s*20-8} 2Q${s*20} 8 ${s*20+8} 2`} fill="none"/>)
        :sides.map(s=><g key={s}><ellipse cx={s*20} cy={2} rx="6" ry="8" fill={ink} stroke="none"/>
          {mad>.3&&<path d={`M${s*8} -14L${s*32} ${-8+-6}`} strokeWidth="6"/>}</g>)}
      {laugh>.5?<path d="M-14 16Q0 34 14 16Z" fill="#8e2646"/>:mad>.3?<path d={`M-12 22Q0 ${14+3*sin(t*20)} 12 22`} fill="none"/>:<path d="M-8 18Q0 22 8 18" fill="none"/>}
    </g>
  </g></At>
}
// 燈掛在洞口裡面左上（沒點的時候在黑洞裡也看得到）
const LAMP:P2=[452,302]
function Lantern({lit,t,s=1}:{lit:number;t:number;s?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" transform={`translate(${LAMP[0]} ${LAMP[1]}) scale(${s}) translate(${-LAMP[0]} ${-LAMP[1]})`}>
    <path d={`M${LAMP[0]} ${LAMP[1]}V${LAMP[1]+6}`} stroke="#c9b48a" strokeWidth="4"/>
    <At x={LAMP[0]} y={LAMP[1]+6} r={4*sin(t*2)}>
      {lit>0&&<circle cy={34} r={46+5*sin(t*6)} fill="#ffe27a" opacity={.4*lit} stroke="none"/>}
      <path d="M0 0V8" strokeWidth="4"/>
      <rect x="-20" y="8" width="40" height="8" rx="3" fill="#c0392b"/>
      <path d="M-18 16Q-26 36 -18 56H18Q26 36 18 16Z" fill={mix('#ffe9c8','#ffd34d',lit)}/>
      <path d="M-6 16V56M6 16V56" stroke="#e0b070" strokeWidth="3"/>
      <rect x="-20" y="56" width="40" height="8" rx="3" fill="#c0392b"/>
      {lit>0&&<path d={`M0 ${48}q-9 -10 0 ${-22-3*sin(t*14)}q9 12 0 22Z`} fill="#ff8a2a" stroke="#e0502a" strokeWidth="3" opacity={lit}/>}
    </At>
  </g>
}
const flameOf=():P2=>[LAMP[0],LAMP[1]+44]
function Cookie({s=1}:{s?:number}){
  return <g transform={`scale(${s})`} stroke={ink} strokeWidth="5">
    <circle r="40" fill="#e0a45a"/><circle r="32" fill="none" stroke="#c98a40" strokeWidth="4"/>
    {[[-14,-12],[12,-16],[16,10],[-10,14],[0,0]].map(([x,y],i)=><ellipse key={i} cx={x} cy={y} rx="5" ry="4" fill="#6a3b1e" stroke="none"/>)}
  </g>
}
function Ball({r=0}:{r?:number}){
  return <g stroke={ink} strokeWidth="5" transform={`rotate(${r})`}>
    <circle r="32" fill="#fff"/>
    <path d="M0 -10L10 -3L6 9H-6L-10 -3Z" fill={ink} stroke="none"/>
    {seq(5).map(i=><path key={i} d="M0 -10L0 -31" strokeWidth="3" transform={`rotate(${i*72})`}/>)}
  </g>
}
function Crab({t}:{t:number}){
  const sn=abs(sin(t*10))
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    {sides.map(s=>seq(3).map(i=><path key={s+'l'+i} d={`M${s*24} ${4+i*6}l${s*18} ${6+4*sin(t*12+i)}l${s*6} 12`} fill="none" strokeWidth="5"/>))}
    {sides.map(s=><g key={s} transform={`translate(${s*34} -16) rotate(${s*(20+16*sn)})`}><path d="M0 0C-12 -6 -14 -26 -2 -28C-6 -20 -2 -14 6 -14C14 -16 16 -24 12 -30C24 -24 18 -4 0 0Z" fill="#ff5a3c" transform={`scale(${s} 1)`}/></g>)}
    <ellipse rx="32" ry="20" fill="#ff6a48"/>
    {sides.map(s=><g key={'e'+s}><path d={`M${s*10} -16V-30`}/><circle cx={s*10} cy={-32} r="6" fill="#fff"/><circle cx={s*10} cy={-32} r="2.5" fill={ink} stroke="none"/></g>)}
    <path d="M-8 4Q0 10 8 4" fill="none"/>
  </g>
}
// 夢的泡泡：從太陽頭上冒出一串小泡泡，大泡泡在上面
function Dream({from,at,k,t,children}:{from:P2;at:P2;k:number;t:number;children?:ReactNode}){
  if(k<=0)return null
  const big=clamp((k-.4)/.6)
  return <g>
    {[.15,.3,.45].map((f,i)=>k>f*.8&&<circle key={i} cx={lerp(from[0],at[0],f)+6*sin(t*2+i)} cy={lerp(from[1],at[1],f)} r={8+6*i} fill="#fff" stroke="#b7aee0" strokeWidth="4" opacity=".95"/>)}
    {big>0&&<At x={at[0]} y={at[1]+3*sin(t*2)} s={big}>
      {seq(10).map(i=>{const a=i/10*2*PI;return <circle key={i} cx={104*cos(a)} cy={66*sin(a)} r={34} fill="#fffaf0" stroke="#b7aee0" strokeWidth="6"/>})}
      <ellipse rx="112" ry="74" fill="#fffaf0"/>
      {children}
    </At>}
  </g>
}

// ── 舞台：傍晚到天黑的天空、一座大山（山頂是彈跳床）、山下的洞 ───
const PEAK:P2=[520,250]
const CAVE={x:520,w:112,top:292}
function Stage({t,dusk,dent=0,lamp=0,bed=1}:{t:number;dusk:number;dent?:number;lamp?:number;bed?:number}){
  const id=useId()
  const top=mix('#ff9e6b','#2a3170',dusk), bot=mix('#ffe2a0','#6b5aa6',dusk)
  const stars=clamp((dusk-.55)*2.6)
  const hill=mix('#c99a78','#4f5590',dusk), grass=mix('#9bd865','#4d8a6a',dusk)
  const mt=mix('#9b8ac0','#3e467e',dusk), mtEdge=mix('#7d6aa6','#2d3466',dusk)
  const pk=PEAK[1]+dent
  const inside=mix('#241834','#ffcf7a',lamp)
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={top}/><stop offset="1" stopColor={bot}/></linearGradient></defs>
    <rect x="-300" y="-300" width="1400" height="1050" fill={`url(#${id})`}/>
    {stars>0&&seq(26).map(i=><StarDot key={i} x={(i*173)%900-40} y={(i*67)%210+16} s={.5+.3*(i%3)} k={clamp(stars*1.6-(i%5)*.15)}/>)}
    {dusk<.6&&[0,1,2].map(i=><At key={i} x={(i*330+t*10)%1000-110} y={60+i*44} s={.7}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill={mix('#ffd0b0','#8a7fc0',dusk)} opacity={.8*(1-dusk)}/></At>)}
    <path d="M-300 360Q-80 270 120 330T420 320T1100 330V700H-300Z" fill={hill}/>
    {/* 大山：山頂圓圓平平，可以在上面跳 */}
    <path d={`M140 410C250 380 380 ${pk+60} ${PEAK[0]-46} ${pk+4}Q${PEAK[0]} ${pk-8} ${PEAK[0]+46} ${pk+4}C660 ${pk+60} 790 380 900 410Z`} fill={mt} stroke={mtEdge} strokeWidth="6" strokeLinejoin="round"/>
    <path d={`M${PEAK[0]-46} ${pk+4}Q${PEAK[0]} ${pk-8} ${PEAK[0]+46} ${pk+4}L${PEAK[0]+30} ${pk+22}L${PEAK[0]+12} ${pk+12}L${PEAK[0]-8} ${pk+24}L${PEAK[0]-28} ${pk+14}Z`} fill={mix('#ffffff','#c9d0f0',dusk)} opacity=".85"/>
    {/* 山下的洞：太陽的房間 */}
    <path d={`M${CAVE.x-CAVE.w} 406V${CAVE.top+50}Q${CAVE.x-CAVE.w} ${CAVE.top} ${CAVE.x} ${CAVE.top}Q${CAVE.x+CAVE.w} ${CAVE.top} ${CAVE.x+CAVE.w} ${CAVE.top+50}V406Z`} fill={inside} stroke={mtEdge} strokeWidth="8"/>
    {bed>0&&<g opacity={.22+.78*lamp} stroke={ink} strokeWidth="4" strokeLinejoin="round">
      <rect x={CAVE.x-90} y={350} width={180} height={52} rx="8" fill="#c98a52"/>
      <path d={`M${CAVE.x-86} 354Q${CAVE.x} 336 ${CAVE.x+86} 354V376H${CAVE.x-86}Z`} fill="#ff8fb1"/>
      <rect x={CAVE.x+16} y={322} width={70} height={30} rx="12" fill="#fff"/>
    </g>}
    <path d="M-300 400Q200 388 420 398T1100 396V800H-300Z" fill={grass}/>
    {seq(12).map(i=><circle key={i} cx={(i*137)%760+20} cy={420+(i*41)%26} r="5" fill={i%2?mix('#fff36b','#c9c26a',dusk):mix('#ff8fb1','#a07aa0',dusk)}/>)}
  </>
}

// ── 每一段戲 ───────────────────────────────────────
type Out={zoom?:number;zx?:number;zy?:number;dusk:number;lamp?:number;lampS?:number;dark?:number;blanket?:number;quilt?:number;
  S:SP;SF:SF;M:MP;MF:MF;B:BP;BF:BFace;BE:BEye;sunBack?:boolean;moonFront?:boolean;
  back?:ReactNode;mid?:ReactNode;front?:ReactNode;top?:ReactNode;longLeg?:P2|null;ray?:{i:number;to:P2}|null}
// 依時間挑一個（表情、眼睛）
function pick<T>(t:number,xs:[number,T][]){let v=xs[0][1];for(const [a,x] of xs)if(t>=a)v=x;return v}
const AK={aL:50,eL:-110,aR:50,eR:-110}            // 太陽兩手插腰
const HUGME={aL:20,eL:-125,aR:20,eR:-125}          // 太陽抱著自己
const CROSS={aL:30,eL:-150,aR:30,eR:-150}          // 太陽兩手交叉
const UP={aL:155,eL:15,aR:155,eR:15}               // 兩手舉高
const MAK={aL:50,eL:-120,aR:50,eR:-120}            // 月公公插腰
const SH:SP={...SUN}                               // 太陽站在山頂
const M0:MP={...MOON}, B0:BP={...BUN}
// 每一段開頭與結尾的樣子（換頁接得上）
const E1={S:{...SH,...AK,look:8},M:{...M0,...MAK,look:-6},B:{...B0,nod:.4}}
const E3={S:{...SH,...AK,look:-6},M:{...M0,...MAK,look:-8},B:{...B0,nod:.4},C:{...COW},T:{...TUR,x:410}}
const E4={S:{...SH,...HUGME,look:-4,lookY:10,shiver:.4,bristle:.2},M:{...M0,x:700,aL:60,eL:-125,aR:120,eR:150,look:-8,lookY:-6},B:{...B0,nod:.5}}
const E5={S:{...SH,x:680,y:405,...HUGME,look:-8,shiver:.4},M:{...M0,x:560,aR:170,eR:0,aL:40,eL:-20},B:{...B0,nod:.5}}
const E6={S:{...SH,x:520,y:405,...AK,look:6},M:{...M0,x:640,...MAK,look:-6},B:{...B0,nod:.5}}
const E7={S:{...SH,x:470,y:405,...UP},M:{...M0,x:640,aL:30,eL:-20,aR:30,eR:-20,sq:.94,sweat:1},B:{...B0,nod:.5,pilY:-60}}
const E8={S:{...SH,x:470,y:405,...CROSS,look:-8,shiver:.3},M:{...M0,x:640,...MAK,look:-6},B:{...B0,nod:.5,pilY:-60},
  R:{...BEAR,x:220,aL:110,eL:0,aR:110,eR:0},K:{...BEAR,x:330,aL:110,eL:0,aR:110,eR:0}}
const SLEEPY={droop:.5,dim:.3,glow:.7}
const E9={S:{...SH,x:480,y:405,...SLEEPY,aL:20,eL:-30,aR:20,eR:-30},M:{...M0,x:640,...MAK},B:{...B0,nod:.6,pilY:-60},
  R:{...BEAR,x:380},K:{...BEAR,x:270,sit:1,hr:16}}
// 太陽躺在床上（頭在右邊的枕頭上、腳在左邊）
const BEDDED={x:540,y:332,r:80,hr:-50,droop:.8,dim:.7,glow:.35,aL:20,eL:-40,aR:20,eR:-40}
const E10={S:{...SH,...BEDDED},M:{...M0,x:700,sq:.85,aL:30,eL:-30,aR:30,eR:-30,lookY:-10},B:{...B0,r:-75,y:410,pilY:0},
  R:{...BEAR,x:395,sit:1,hr:14},K:{...BEAR,x:270,sit:1,hr:16}}
const SKY_MOON={x:650,hop:150,glow:1}
const E11={S:E10.S,M:{...M0,...SKY_MOON,aL:60,eL:0,aR:60,eR:0},B:E10.B,R:E10.R,K:E10.K}
const skyAt=(dusk:number,y:number)=>mix(mix('#ff9e6b','#2a3170',dusk),mix('#ffe2a0','#6b5aa6',dusk),(y+300)/1050)
// 落地的塵土
const dusts=(t:number,at:number[],x:number|((i:number)=>number),y:number,s=.55)=>at.map((a,i)=>{const k=clamp((t-a)/.45);return <Puff key={'d'+i} x={typeof x==='number'?x:x(i)} y={y} k={k} s={s} color="#fff4d6" edge="#e0c9a0"/>})
// 打呼：吸氣光變長、吐氣變短，0～1
const breathe=(t:number,p=1.25)=>.5+.5*sin(t*2*PI/p)

function sceneA(page:string,c:string,t:number):Out{
  const {ease:e,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'bounce':{
    // 太陽在山頂當彈跳床：翻跟斗、大字跳、對月公公扮鬼臉、單腳轉圈、再翻一個；月公公指天、跺腳、扶額、揮拳；小兔一直被震醒
    const S=track(t,{...SH,sq:.82,y:256,aL:30,eL:-40,aR:30,eR:-40},[
      [0,{}],[.3,{y:150,sq:1.12,...UP,lL:-8,kL:0,lR:-8,kR:0,bristle:.4}],
      [.55,{y:118,r:180,sq:1,lL:50,kL:-70,lR:50,kR:-70}],[.8,{y:170,r:360,lL:4,kL:-4,lR:4,kR:-4}],
      [.95,{y:264,sq:.78,aL:100,eL:-30,aR:100,eR:-30,bristle:0}],
      [1.25,{y:140,sq:1.15,aL:150,eL:10,aR:150,eR:10,lL:50,kL:0,lR:50,kR:0}],
      [1.55,{y:264,sq:.8,aL:60,eL:-30,aR:60,eR:-30,lL:4,kL:-4,lR:4,kR:-4}],
      [1.8,{y:250,sq:1.02,look:8}],
      [2.0,{aL:140,eL:110,aR:140,eR:110,hr:-12,hy:-4}],[2.2,{hr:12}],[2.4,{hr:-12}],[2.6,{hr:0,hy:0,aL:90,eL:0,aR:90,eR:0}],
      [2.85,{w:-1,spin:90,lR:80,kR:-90}],[3.1,{w:1,spin:180}],[3.3,{lR:4,kR:-4,sq:.82,y:256,aL:30,aR:30,eL:-40,eR:-40}],
      [3.55,{y:120,sq:1.12,r:540,...UP}],[3.85,{y:150,r:720,lL:40,kL:-60,lR:40,kR:-60}],
      [4.05,{y:264,sq:.78,lL:4,kL:-4,lR:4,kR:-4,aL:100,aR:100,eL:-30,eR:-30}],[4.3,{y:250,sq:1.04}],
      [4.55,{sq:.85,y:256,aL:30,aR:30}],[4.8,{y:190,sq:1.1,lL:70,kL:0,lR:70,kR:0,aL:150,aR:150,eL:0,eR:0}],[5.05,{y:262,sq:.82,lL:4,kL:-4,lR:4,kR:-4}],
      [5.3,{y:250,sq:1,aR:95,eR:0,aL:50,eL:-110,lean:-10}],[5.6,{lean:-22,aR:100}],[5.85,{lean:4,...AK}],[6.2,{lean:0,look:8}]])
    const SF=sf(pick(t,[[0,'grin'],[.3,'laugh'],[.95,'grin'],[1.25,'laugh'],[1.8,'grin'],[2.0,'tongue'],[2.6,'laugh'],[3.3,'grin'],[3.55,'laugh'],[4.3,'grin'],[5.3,'laugh'],[5.85,'grin']] as [number,SFace][]),
      pick(t,[[0,'open'],[.3,'happy'],[.95,'open'],[2.0,'squeeze'],[2.6,'happy'],[4.3,'open'],[5.3,'happy'],[5.85,'open']] as [number,SEye][]))
    const M=track(t,{...M0},[[0,{}],[.4,{look:-6,lookY:-8}],[.7,{lean:-6}],[.9,{lean:6}],[1.1,{lean:-6,aR:170,eR:0}],[1.4,{lean:0}],
      [1.7,{aR:110,eR:-10,look:-8,lookY:-4}],[1.85,{hop:24,sq:1.06}],[2.0,{hop:0,sq:.9}],[2.15,{hop:20,sq:1.05}],[2.3,{hop:0,sq:.92}],[2.5,{sq:1,...MAK}],
      [3.0,{aR:150,eR:140,lean:10,look:0}],[3.5,{lean:-4}],[3.9,{aR:150,eR:40,lean:0,look:-8}],[4.1,{aR:120,eR:70}],[4.3,{aR:150,eR:40}],[4.5,{aR:120,eR:70}],[4.7,{aR:150,eR:40}],
      [5.0,{aR:30,eR:-20,aL:30,eL:-20,sq:.9,lean:8}],[5.5,{sq:1,lean:0}],[5.9,{...MAK,look:-6}],[6.2,{}]])
    const MF=mf(pick(t,[[0,'frown'],[1.1,'o'],[1.7,'shock'],[2.5,'frown'],[3.0,'frown'],[3.9,'shock'],[5.0,'frown']] as [number,MFace][]),
      pick(t,[[0,'open'],[1.7,'wide'],[2.5,'open'],[3.0,'shut'],[3.9,'open'],[5.0,'half'],[5.9,'open']] as [number,MEye][]))
    const B=track(t,{...B0,nod:.4},[[0,{}],[.5,{nod:.9}],[.95,{hop:18,nod:0,ear:-12}],[1.15,{hop:0}],[1.55,{hop:14,ear:-10}],[1.7,{hop:0,ear:0}],[2.0,{nod:.3}],[2.3,{jaw:1}],[2.8,{jaw:0,nod:.6}],
      [4.05,{hop:22,nod:0,ear:-14}],[4.25,{hop:0}],[4.5,{ear:6}],[5.2,{nod:.7}],[6.2,{nod:.4,ear:0}]])
    return {dusk:lerp(0,.05,t/6.2),S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[.95,'o'],[1.8,'frown'],[2.2,'yawn'],[2.9,'flat'],[4.05,'o'],[4.4,'frown'],[5.6,'flat']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[.5,'shut'],[.95,'wide'],[1.8,'half'],[2.2,'shut'],[2.9,'half'],[4.05,'wide'],[4.5,'half'],[5.2,'shut'],[5.8,'half']] as [number,BEye][]),
      front:<>{dusts(t,[.95,1.55,4.05,5.05],520,252)}</>}
  }
  case 'moon':{
    // 月公公想上天：跳一下、拍手當翅膀、再用力跳——太陽伸一道光點他的頭，月公公一屁股坐回地上，坐著跺腳耍脾氣
    const S=track(t,{...E1.S},[[0,{}],[.3,{lL:50,kL:-60,aR:140,eR:20,hr:-8}],[.6,{lL:4,kL:-4,lR:50,kR:-60,aL:140,eL:20,aR:50,eR:-110,hr:8}],
      [.9,{lR:4,kR:-4,lL:50,kL:-60,aR:140,eR:20,aL:50,eL:-110,hr:-8}],[1.2,{lL:4,kL:-4,lR:50,kR:-60,aL:140,eL:20,aR:50,eR:-110,hr:8}],
      [1.5,{y:200,sq:1.1,lR:4,kR:-4,hr:0,...UP}],[1.75,{y:262,sq:.82}],[2.0,{y:250,sq:1,look:10,lookY:4,hr:6,...AK}],
      [2.5,{lean:14,aR:100,eR:-20}],[2.8,{lean:18}],[3.05,{lean:4}],
      [3.3,{lean:-20,aL:30,eL:-120,aR:30,eR:-120,hy:-4}],[3.6,{lean:8}],[3.9,{lean:-22}],[4.2,{lean:6}],
      [4.6,{lean:-8,aR:100,eR:0,aL:50,eL:-110,look:10}],[4.85,{y:210,sq:1.1}],[5.1,{y:262,sq:.82}],[5.3,{y:250,sq:1,...AK}],
      [5.6,{aL:130,eL:110,aR:130,eR:110,hr:-12}],[5.8,{hr:12}],[6.0,{hr:-6,...AK}],[6.2,{hr:0,lean:0,look:8,hy:0}]])
    const SF=sf(pick(t,[[0,'grin'],[1.5,'laugh'],[2.0,'grin'],[2.5,'grin'],[3.3,'laugh'],[5.3,'grin'],[5.6,'tongue'],[6.0,'grin']] as [number,SFace][]),
      pick(t,[[0,'open'],[.3,'happy'],[2.0,'open'],[2.5,'sly'],[3.3,'happy'],[5.3,'open'],[5.6,'squeeze'],[6.0,'open']] as [number,SEye][]))
    const M=track(t,{...E1.M},[[0,{}],[.25,{look:-4,lookY:-8,aR:170,eR:0}],[.5,{sq:.85,aL:30,aR:30,eL:-30,eR:-30}],[.8,{hop:70,sq:1.1,...UP}],[1.1,{hop:90}],[1.35,{hop:0,sq:.82}],
      [1.55,{sq:1,aL:130,eL:0,aR:130,eR:0}],[1.7,{aL:60,aR:60,hop:18}],[1.85,{aL:130,aR:130,hop:0}],[2.0,{aL:60,aR:60,hop:18}],[2.15,{aL:130,aR:130,hop:0}],
      [2.35,{sq:.8,aL:30,aR:30}],[2.6,{hop:150,sq:1.15,x:650,...UP}],[2.8,{hop:178}],[3.0,{hop:120,r:-20}],
      [3.35,{hop:0,sit:1,sq:.75,r:0,x:660}],[3.55,{sq:1.05}],[3.7,{sq:1}],
      [3.85,{aL:150,eL:20,aR:60,eR:-20,lL:30,lR:-10}],[4.05,{aL:60,eL:-20,aR:150,eR:20,lL:-10,lR:30}],[4.25,{aL:150,eL:20,aR:60,eR:-20,lL:30,lR:-10}],[4.45,{aL:60,eL:-20,aR:150,eR:20,lL:-10,lR:30}],[4.65,{aL:150,aR:150,lL:4,lR:4}],
      [5.0,{sit:0,hop:24,sq:1.05}],[5.2,{hop:0,sq:.9}],[5.35,{sq:1,lR:30,kR:-40}],[5.5,{lR:4,kR:-4,sq:.9}],[5.7,{sq:1,aL:20,eL:-120,aR:20,eR:-120,look:10}],[6.2,{look:12}]])
    M.capY=t>2.85&&t<3.6?-90*sin(PI*clamp((t-2.85)/.75)):0
    M.capR=t>2.85&&t<3.6?200*clamp((t-2.85)/.75):0
    const MF=mf(pick(t,[[0,'frown'],[.25,'smile'],[.8,'grin'],[1.35,'strain'],[1.55,'grin'],[2.6,'grin'],[2.8,'shock'],[3.35,'strain'],[3.7,'frown'],[3.85,'pout'],[5.0,'frown'],[5.7,'pout']] as [number,MFace][]),
      pick(t,[[0,'open'],[.8,'happy'],[1.35,'squeeze'],[1.55,'happy'],[2.8,'wide'],[3.35,'squeeze'],[3.7,'open'],[3.85,'squeeze'],[5.0,'open'],[5.7,'shut']] as [number,MEye][]))
    const B=track(t,{...E1.B},[[0,{}],[1.35,{hop:12,nod:0}],[1.5,{hop:0}],[2.0,{nod:.6}],[3.35,{hop:30,nod:0,ear:-14,pilY:-40}],[3.6,{hop:0,pilY:0}],[4.0,{nod:.5,ear:0}],[5.5,{hop:10}],[5.65,{hop:0}],[6.2,{nod:.5}]])
    // 太陽的光點月公公的頭
    const root=rayRoot(S,4), head=moonHead(M)
    const g=span(2.5,2.95,.2)
    const tip:P2=[lerp(root[0],head[0],g),lerp(root[1],head[1]-20,g)]
    return {dusk:lerp(.05,.1,t/6.2),S:{...S,hide:g>.02?4:-1},SF,M,MF,B,BF:pick(t,[[0,'flat'],[1.35,'o'],[1.6,'flat'],[3.35,'o'],[3.8,'frown']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[1.35,'wide'],[1.6,'half'],[2.0,'shut'],[3.35,'wide'],[4.0,'half']] as [number,BEye][]),
      ray:g>.02?{i:4,to:tip}:null,
      front:<>{dusts(t,[1.35,3.35],660,402,.7)}{dusts(t,[1.75,5.1],520,252)}
        <Pop x={head[0]} y={head[1]-20} k={k(2.8,.35)} color="#ffe14d"/></>}
  }
  case 'sleepy':{
    // 小兔快睡著了，太陽每跳一下就「碰」一聲把他震醒；月公公打哈欠被打斷、搗耳朵；最後牛背著龜走進來
    const S=track(t,{...E1.S,look:-6},[[0,{}],[.4,{sq:.8,y:256,aL:30,eL:-40,aR:30,eR:-40}],[.7,{y:140,sq:1.15,...UP,lL:50,lR:50,kL:0,kR:0}],[1.0,{y:118}],
      [1.35,{y:268,sq:.74,lL:4,lR:4,kL:-4,kR:-4,aL:100,aR:100,eL:-30,eR:-30}],[1.6,{y:250,sq:1,...AK,look:-10,lookY:6}],
      [2.3,{sq:.82,y:256,aL:30,eL:-40,aR:30,eR:-40}],[2.6,{y:140,sq:1.12,...UP}],[2.85,{y:120,r:180,lL:50,kL:-70,lR:50,kR:-70}],[3.05,{y:170,r:360,lL:4,kL:-4,lR:4,kR:-4}],
      [3.15,{y:268,sq:.74}],[3.4,{y:250,sq:1}],[3.6,{y:200,r:540,aL:170,eL:0,aR:170,eR:0,lL:40,lR:40,kL:-20,kR:-20}],[3.85,{y:150,lL:-30,lR:-30}],[4.1,{lL:40,lR:40}],[4.3,{y:200,r:720}],
      [4.45,{y:256,sq:.85,aL:30,aR:30,eL:-40,eR:-40,lL:4,lR:4,kL:-4,kR:-4}],[4.75,{y:118,sq:1.15,aL:150,eL:0,aR:150,eR:0,lL:60,lR:60,kL:0,kR:0}],
      [5.25,{y:268,sq:.74,lL:4,lR:4,kL:-4,kR:-4}],[5.5,{y:250,sq:1}],[5.8,{...AK,look:-6}],[6.2,{}]])
    const SF=sf(pick(t,[[0,'grin'],[.7,'laugh'],[1.6,'grin'],[2.6,'laugh'],[3.4,'grin'],[3.6,'laugh'],[4.45,'grin'],[4.75,'laugh'],[5.5,'grin']] as [number,SFace][]),
      pick(t,[[0,'open'],[.7,'happy'],[1.6,'sly'],[2.6,'happy'],[3.4,'open'],[3.6,'happy'],[5.5,'open']] as [number,SEye][]))
    const M=track(t,{...E1.M,aL:20,eL:-120,aR:20,eR:-120,look:10},[[0,{}],[1.35,{hop:30,capY:-30,sq:1.06}],[1.55,{hop:0,capY:0,sq:.94}],[1.8,{sq:1,look:-8}],
      [2.0,{aL:160,eL:10,aR:160,eR:10,jaw:0}],[2.3,{jaw:1}],[3.0,{jaw:1}],[3.15,{jaw:0,hop:24,sq:1.08}],[3.35,{hop:0,sq:.94}],
      [3.6,{sq:1,aL:150,eL:130,aR:150,eR:130}],[3.9,{lean:-10}],[4.2,{lean:10}],[4.5,{lean:-10}],[4.8,{lean:0}],
      [5.25,{hop:30,sq:1.08}],[5.45,{hop:0,sq:.94}],[5.7,{sq:1,...MAK,look:-8}],[6.2,{}]])
    const MF=mf(pick(t,[[0,'pout'],[1.35,'shock'],[1.8,'frown'],[2.0,'yawn'],[3.15,'shock'],[3.6,'frown'],[5.25,'shock'],[5.7,'frown']] as [number,MFace][]),
      pick(t,[[0,'shut'],[1.35,'wide'],[1.8,'half'],[2.0,'shut'],[3.15,'wide'],[3.6,'squeeze'],[5.25,'wide'],[5.7,'open']] as [number,MEye][]))
    const B=track(t,{...E1.B},[[0,{}],[.3,{nod:1}],[1.35,{hop:42,nod:0,ear:-20,pilY:-70}],[1.65,{hop:0,pilY:0}],[1.9,{ear:0}],[2.2,{nod:1}],
      [3.15,{hop:40,nod:0,ear:-20}],[3.4,{hop:0}],[3.7,{pilY:-60}],[5.25,{hop:30}],[5.45,{hop:0}],[5.8,{nod:.5,ear:0}],[6.2,{nod:.4}]])
    // 牛背著龜走進來
    const C=track(t,{...COW,x:-150,walk:1},[[0,{}],[3.8,{x:-150}],[5.5,{x:250,walk:1}],[5.6,{walk:0}],[6.0,{hr:-16}],[6.2,{}]])
    const off=k(5.55,.45)
    const T={...TUR,...(off<1?{x:lerp(C.x-20,410,off),y:lerp(405-104,405,off)-70*sin(PI*off),r:-20*sin(PI*off)}:{x:410}),
      aL:off>0&&off<1?150:20,aR:off>0&&off<1?150:20,eL:off>0&&off<1?20:-20,eR:off>0&&off<1?20:-20}
    return {dusk:lerp(.1,.15,t/6.2),S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[.3,'sleep'],[1.35,'o'],[1.9,'frown'],[2.2,'sleep'],[3.15,'o'],[3.7,'frown']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[.3,'shut'],[1.35,'wide'],[1.9,'half'],[2.2,'shut'],[3.15,'wide'],[3.7,'half']] as [number,BEye][]),
      back:<><Cow C={C} t={t}/><Turtle T={T} t={t} face={off>0&&off<1?'grin':'smile'}/></>,
      front:<>{dusts(t,[1.35,3.15,5.25],520,252,.7)}{dusts(t,[6.0],410,402)}
        {[1.35,3.15,5.25].map((a,i)=>{const g=k(a,.5);return g>0&&g<1&&<g key={i}>{sides.map(s=><path key={s} d={`M${520+s*(70+60*g)} ${250-10*g}l${s*24} -8M${520+s*(70+60*g)} ${262}l${s*26} 4`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={1-g}/>)}</g>})}</>}
  }
  default:return sceneB(page,c,t)
  }
}

// 哈哈大笑：前後仰、抱肚子（從 a 秒到 b 秒）
function laughKeys(a:number,b:number,y=250):Keys<SP>{
  const out:Keys<SP>=[]
  for(let x=a,i=0;x<b-.1;x+=.3,i++)out.push([x,{lean:i%2?8:-20,y:i%3===2?y-24:y,sq:i%3===2?1.08:1,aL:30,eL:-120,aR:30,eR:-120,hy:-4}])
  return out
}
function sceneB(page:string,c:string,t:number):Out{
  const {ease:e,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'pull:牛':{
    // 牛咬住太陽垂下來的一道光用力拉，太陽真的被拉下來一點；太陽一挺，光像橡皮筋彈回去，牛飛上天翻一圈，一屁股坐扁月公公
    const S=track(t,{...E3.S},[[0,{}],[.6,{look:-8,lookY:6,hr:-6}],[1.2,{hr:0,aL:130,eL:60}],[1.5,{aL:50,eL:-110}],
      [2.1,{lean:-24,x:505,y:252,aL:150,eL:10,aR:60,eR:-40,brow:-1}],[2.5,{lean:-30,x:490,y:256,lL:40,kL:-30}],[2.9,{lean:-34,x:482,y:258,lR:-20}],
      [3.15,{lean:6,x:500,y:254,lL:4,kL:-4,lR:4,brow:0}],[3.3,{lean:24,x:522,y:236,sq:1.1,...UP}],[3.5,{lean:0,x:520,y:264,sq:.82}],[3.7,{y:250,sq:1.04}],
      ...laughKeys(3.9,4.5),[4.55,{lean:-6,aR:100,eR:0,aL:50,eL:-110,look:10,hy:0,y:250,sq:1}],[4.75,{lean:-24,y:226,sq:1.08}],[5.0,{lean:0,y:264,sq:.8}],
      ...laughKeys(5.25,6.6),[6.6,{lean:0,aL:130,eL:110,aR:130,eR:110,hr:-10,y:250,sq:1,hy:0}],[6.85,{hr:10}],[7.1,{hr:-8}],[7.35,{hr:0,...AK,look:-6,lookY:0}],[8,{}]])
    const SF=sf(pick(t,[[0,'grin'],[1.2,'grin'],[2.0,'wavy'],[2.9,'grin'],[3.3,'o'],[3.8,'laugh'],[4.55,'o'],[4.7,'laugh'],[6.6,'tongue'],[7.35,'grin']] as [number,SFace][]),
      pick(t,[[0,'open'],[1.2,'sly'],[2.0,'squeeze'],[2.9,'sly'],[3.3,'wide'],[3.8,'happy'],[4.55,'wide'],[4.7,'happy'],[6.6,'squeeze'],[7.35,'open']] as [number,SEye][]))
    let C=track(t,{...E3.C},[[0,{}],[.25,{lean:8,hop:6}],[.45,{lean:0,hop:0}],[.6,{lean:8,hop:6}],[.8,{hop:0,lean:0,walk:1}],[1.4,{x:300,walk:0}],[1.6,{hr:-34}],
      [1.95,{jaw:1}],[2.1,{jaw:.15}],[2.3,{lean:-12,walk:.6,x:292}],[2.6,{lean:-20,x:280}],[2.9,{lean:-24,x:272}],[3.2,{lean:-26,x:270,walk:0}]])
    const fly=k(3.25,1.3)
    if(t>=3.25&&t<4.55){const [x,y]=toss(fly,[270,405],[660,346],230);C={...C,x,y,lean:0,r:-360*e(3.25,1.3),walk:0,jaw:.15,hop:0}}
    else if(t>=4.55){
      C=track(t,{...C,x:660,y:346,r:-360,jaw:.15,lean:0,hr:-10,walk:0},[[4.55,{sq:.8}],[4.75,{sq:1.06,jaw:1}],[5.0,{sq:.95,jaw:.3}],[5.3,{sq:1}],
        [5.65,{x:560,y:405,sq:.85}],[5.8,{sq:1,w:-1,walk:1}],[6.9,{x:250,walk:1}],[7.0,{w:1,walk:0,hr:-16}],[7.25,{hop:16}],[7.45,{hop:0}],[8,{}]])
      if(t>5.3&&t<5.65){const g=k(5.3,.35);C.x=lerp(660,560,g);C.y=lerp(346,405,g)-60*sin(PI*g)}
      if(t>5.8&&t<6.9)C.r=-360+8*sin(t*10)
    }
    const M=track(t,{...E3.M},[[0,{}],[1.0,{look:-10,lookY:4}],[2.5,{...UP,hop:20}],[2.7,{hop:0}],[2.9,{hop:16}],[3.05,{hop:0}],[3.4,{...MAK,look:-10,lookY:-10}],
      [4.2,{aL:160,eL:0,aR:160,eR:0,lookY:-12}],[4.55,{flat:.62,aL:90,eL:0,aR:90,eR:0,lL:60,lR:60}],[5.3,{flat:.62}],[5.45,{flat:0,sq:1.2,hop:20}],[5.65,{sq:.9,hop:0}],
      [5.85,{sq:1,aL:40,eL:-20,aR:40,eR:-20,lL:4,lR:4}],[6.2,{lean:10}],[6.45,{lean:-10}],[6.7,{lean:0}],[7.0,{...MAK,look:-8,lookY:0}],[8,{}]])
    if(t>4.55&&t<5.3){M.lL+=30*sin(t*20);M.lR-=30*sin(t*20);M.aL+=30*sin(t*18);M.aR-=30*sin(t*18)}
    const MF=mf(pick(t,[[0,'frown'],[2.4,'grin'],[3.3,'o'],[4.2,'shock'],[4.55,'strain'],[5.45,'o'],[6.7,'frown']] as [number,MFace][]),
      pick(t,[[0,'open'],[2.4,'happy'],[3.3,'wide'],[4.55,'squeeze'],[5.45,'dizzy'],[6.7,'open']] as [number,MEye][]))
    const T=track(t,{...E3.T},[[0,{}],[3.2,{hide:0}],[3.4,{hide:1}],[4.9,{hide:1}],[5.1,{hide:0}],[5.5,{hop:10,aL:60,eL:-110,aR:60,eR:-110}],[5.7,{hop:0}],[5.9,{hop:10}],[6.1,{hop:0}],[6.3,{hop:10}],[6.5,{hop:0}],[7.2,{aL:20,eL:-20,aR:20,eR:-20}]])
    const B=track(t,{...E3.B},[[0,{}],[.8,{nod:.8}],[4.55,{hop:26,nod:0,ear:-12}],[4.8,{hop:0}],[5.6,{nod:.5,ear:0}],[8,{nod:.4}]])
    // 那一道光：伸下來 → 被牛咬住 → 彈回去
    const root=rayRoot(S,8), mouth=cowMouth(C)
    let ray:{i:number;to:P2}|null=null
    if(t>1.5&&t<3.6){
      const grow=k(1.5,.45), back=k(3.25,.35)
      const end:P2=t<3.25?[lerp(root[0],mouth[0],grow),lerp(root[1],mouth[1],grow)]:[lerp(mouth[0],root[0],back),lerp(mouth[1],root[1],back)]
      if(back<1)ray={i:8,to:end}
    }
    return {dusk:.15,S:{...S,hide:ray?8:-1},SF,M,MF,B,BF:pick(t,[[0,'flat'],[.8,'sleep'],[4.55,'o'],[5.2,'frown'],[6.2,'flat']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[.8,'shut'],[4.55,'wide'],[5.2,'half']] as [number,BEye][]),ray,zoom:1-.1*span(3.2,4.7,.3),
      back:<><Turtle T={T} t={t} face={pick(t,[[0,'smile'],[3.2,'o'],[5.1,'laugh'],[7.0,'smile']] as [number,'smile'|'o'|'laugh'][])} eyes={pick(t,[[0,'open'],[3.2,'wide'],[5.1,'happy'],[7.0,'open']] as [number,'open'|'wide'|'happy'][])}/></>,
      mid:<Cow C={C} t={t} eyes={pick(t,[[0,'open'],[2.1,'squeeze'],[3.25,'wide'],[4.55,'dizzy'],[7.0,'open']] as [number,'open'|'wide'|'squeeze'|'dizzy'][])}/>,
      moonFront:false,
      front:<>{t>2.2&&t<3.2&&seq(3).map(i=><Puff key={i} x={C.x+(i-1)*40} y={400} k={((t-2.2)*2.2+i*.33)%1} s={.35} color="#fff4d6" edge="#e0c9a0"/>)}
        <Pop x={mouth[0]} y={mouth[1]} k={k(3.25,.4)} color="#ffb52e"/>
        {dusts(t,[4.55],660,330,.8)}
        {t>5.45&&t<6.7&&seq(3).map(i=>{const [hx,hy]=moonHead(M);return <Spark key={'s'+i} x={hx+50*cos(t*7+i*2.1)} y={hy-10+14*sin(t*7+i*2.1)} s={.6} r={t*200}/>})}</>}
  }
  case 'pull:龜':{
    // 龜抓住光用力拉，太陽被拉下來一步；太陽一扯，龜從殼裡被拉出來（只穿內褲），殼像飛盤飛去打到月公公的頭再飛回來，龜追著殼跑、跳回殼裡
    const S=track(t,{...E3.S},[[0,{}],[.6,{look:-8,lookY:8,hr:-6}],[1.2,{hr:0,aL:130,eL:60}],[1.5,{aL:50,eL:-110}],
      [2.2,{lean:-18,x:510,y:251,aL:150,eL:10,aR:60,eR:-40,brow:-1}],[2.6,{lean:-26,x:500,y:253,lL:40,kL:-30}],[2.95,{lean:-30,x:496,y:254}],
      [3.15,{lean:-8,x:505,lL:4,kL:-4,brow:0}],[3.3,{lean:22,x:522,y:236,sq:1.08,...UP}],[3.5,{lean:0,x:520,y:262,sq:.86}],[3.65,{y:250,sq:1,aR:100,eR:0,aL:50,eL:-110,look:-8}],
      ...laughKeys(3.95,6.5),[6.6,{lean:0,aR:160,eR:20,aL:50,eL:-110,y:250,sq:1,hy:0,look:-8}],[6.8,{aR:160,eR:-30}],[7.0,{aR:160,eR:20}],[7.2,{aR:160,eR:-30}],[7.45,{...AK,look:-6,lookY:0}],[8,{}]])
    const SF=sf(pick(t,[[0,'grin'],[2.0,'wavy'],[2.95,'grin'],[3.3,'o'],[3.65,'laugh'],[6.6,'grin']] as [number,SFace][]),
      pick(t,[[0,'open'],[1.2,'sly'],[2.0,'squeeze'],[2.95,'sly'],[3.3,'wide'],[3.65,'happy'],[7.45,'open']] as [number,SEye][]))
    // 龜：走過去、舉手抓光、往後拉
    let T=track(t,{...E3.T},[[0,{}],[.25,{hop:14,aL:150,eL:60,aR:150,eR:60}],[.45,{hop:0}],[.65,{hop:14}],[.85,{hop:0,aL:20,eL:-20,aR:20,eR:-20,walk:1}],[1.5,{x:440,walk:0}],
      [1.75,{aL:165,eL:0,aR:165,eR:0}],[2.2,{lean:-18}],[2.5,{lean:-26,x:432}],[2.75,{lean:-20}],[2.95,{lean:-28,x:428}],[3.25,{lean:-28}]])
    // 3.3 秒以後：手掛在光的尾巴上（H 是手的位置）
    const lift=k(3.3,.3)
    const H:P2=t<3.95?[lerp(428,455,lift)+10*sin(t*9)*clamp((t-3.6)*3),lerp(311,226,lift)]:[455,226]
    if(t>=3.3){
      T={...T,shell:0,lean:0,walk:0}
      if(t<3.95){T.x=H[0];T.y=H[1]+96;T.aL=t<3.6?165:30;T.eL=t<3.6?0:-130;T.aR=165;T.eR=0;T.lL=20*sin(t*20);T.lR=-20*sin(t*20)}
      else if(t<4.35){const g=k(3.95,.4);T.x=lerp(455,440,g);T.y=lerp(H[1]+96,405,g*g);T.aL=30;T.eL=-130;T.aR=30;T.eR=-130;T.r=20*g}
      else if(t<6.0){
        T=track(t,{...T,x:440,y:405,aL:30,eL:-130,aR:30,eR:-130},[[4.35,{sq:.75,r:0}],[4.5,{sq:1}],[4.6,{walk:2,aL:150,eL:20,aR:150,eR:20}],[5.0,{x:580}],[5.1,{w:-1}],[5.9,{x:430,walk:2}],[6.0,{walk:0}]])
        T.hop=8*abs(sin(t*20))
      }else{
        T=track(t,{...E3.T,shell:1},[[6.0,{x:425,hide:1,sq:.8,blush:1}],[6.25,{x:410,sq:1.05}],[6.4,{sq:1}],[6.7,{hide:1}],[6.9,{hide:0}],[7.4,{blush:1}],[7.8,{blush:0}],[8,{}]])
      }
    }
    T.blush=t>3.55&&t<6.0?1:T.blush
    // 殼：飛出去打到月公公的頭，再飛回來落在原地
    const M=track(t,{...E3.M},[[0,{}],[2.3,{aL:100,eL:-100,aR:100,eR:-100}],[2.45,{aL:70,eL:-60,aR:70,eR:-60}],[2.6,{aL:100,eL:-100,aR:100,eR:-100}],[2.75,{aL:70,eL:-60,aR:70,eR:-60}],
      [3.1,{...MAK}],[3.6,{look:-10,lookY:-4}],[4.3,{lookY:-12,look:-6}],[4.6,{sq:.8,capY:16}],[4.75,{sq:1.06}],[4.9,{sq:1}],
      [5.8,{aR:150,eR:140}],[6.1,{aR:140,eR:150}],[6.4,{aR:150,eR:140}],[6.8,{...MAK,capY:0,look:-8,lookY:0}],[8,{}]])
    const [mhx,mhy]=moonHead(M)
    const a1=k(3.3,1.3), a2=k(4.6,1.4)
    const shellAt:P2|null=t<3.3||t>=6.0?null:t<4.6?toss(a1,[425,349],[mhx,mhy-14],200):toss(a2,[mhx,mhy-14],[425,363],150)
    const MF=mf(pick(t,[[0,'frown'],[2.3,'grin'],[3.1,'o'],[4.6,'strain'],[4.75,'o'],[5.8,'frown']] as [number,MFace][]),
      pick(t,[[0,'open'],[2.3,'happy'],[3.1,'wide'],[4.6,'squeeze'],[4.75,'dizzy'],[5.8,'squeeze'],[6.8,'open']] as [number,MEye][]))
    const C=track(t,{...E3.C},[[0,{}],[3.6,{hr:-10}],[3.9,{jaw:1,hop:12}],[4.1,{hop:0,jaw:.4}],[4.4,{hop:12,jaw:1}],[4.6,{hop:0}],[5.2,{hop:12,jaw:1}],[5.4,{hop:0}],[6.0,{hop:12}],[6.2,{hop:0,jaw:0}],[7.0,{hr:0}],[8,{}]])
    const B=track(t,{...E3.B},[[0,{}],[.8,{nod:.8}],[4.6,{hop:20,nod:0,ear:-12}],[4.8,{hop:0}],[5.6,{nod:.5,ear:0}],[8,{nod:.4}]])
    const root=rayRoot(S,7), hands=turHand(T,1), hands2=turHand(T,-1)
    const hand:P2=[(hands[0]+hands2[0])/2,(hands[1]+hands2[1])/2]
    let ray:{i:number;to:P2}|null=null
    if(t>1.5&&t<4.25){
      const grow=k(1.5,.45), back=k(3.95,.3)
      const tgt:P2=t<3.3?hand:H
      const end:P2=t<3.95?[lerp(root[0],tgt[0],grow),lerp(root[1],tgt[1],grow)]:[lerp(H[0],root[0],back),lerp(H[1],root[1],back)]
      ray={i:7,to:end}
    }
    return {dusk:.15,S:{...S,hide:ray?7:-1},SF,M,MF,B,BF:pick(t,[[0,'flat'],[.8,'sleep'],[4.6,'o'],[5.2,'frown'],[6.2,'flat']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[.8,'shut'],[4.6,'wide'],[5.2,'half']] as [number,BEye][]),ray,
      back:<Cow C={C} t={t} eyes={pick(t,[[0,'open'],[3.9,'squeeze'],[6.2,'open']] as [number,'open'|'squeeze'][])}/>,
      mid:<Turtle T={T} t={t} face={pick(t,[[0,'grin'],[1.75,'smile'],[2.1,'strain'],[3.3,'o'],[3.6,'shock'],[4.35,'strain'],[6.0,'smile']] as [number,'grin'|'smile'|'strain'|'o'|'shock'][])}
        eyes={pick(t,[[0,'open'],[2.1,'squeeze'],[3.3,'wide'],[3.95,'squeeze'],[4.5,'wide'],[6.0,'happy'],[7.4,'open']] as [number,'open'|'squeeze'|'wide'|'happy'][])}/>,
      front:<>{shellAt&&<At x={shellAt[0]} y={shellAt[1]} s={.85}><Shell spin={(t-3.3)*700}/></At>}
        <Pop x={mhx} y={mhy-14} k={k(4.6,.4)} color="#8fd06a"/>
        <Pop x={425} y={349} k={k(3.3,.35)} color="#fff"/>
        {dusts(t,[4.35,6.0],440,400)}
        {t>4.75&&t<5.8&&seq(3).map(i=><Spark key={'s'+i} x={mhx+50*cos(t*7+i*2.1)} y={mhy-20+14*sin(t*7+i*2.1)} s={.6} r={t*200}/>)}</>}
  }
  case 'cling':{
    // 牛背著龜走掉。月公公爬上山拉太陽的腳，太陽抱住山頂猛搖頭，腳被拉成一條麵；一滑手，腳彈回去，月公公滾下山。
    // 太陽偷偷往山下的洞看一眼，抖一下，抱住自己（下一頁：怕黑）
    const C=track(t,{...E3.C},[[0,{}],[.3,{hr:-10}],[.5,{hr:6}],[.7,{hr:0}],[.95,{w:-1}],[1.0,{walk:1}],[2.4,{x:-180,walk:1}]])
    const on=k(.45,.4)
    const T={...TUR,x:on<1?lerp(410,C.x+10,on):C.x+10*C.w,y:on<1?lerp(405,301,on)-60*sin(PI*on):301,w:t>.95?-1:1,
      aR:t>1.0?150+20*sin(t*12):20,eR:t>1.0?20:-20}
    const M=track(t,{...E3.M},[[0,{}],[.3,{aL:150,eL:130,aR:150,eR:130,hop:10}],[.45,{hop:0}],[.6,{aL:100,eL:-100,aR:100,eR:-100}],
      [.75,{x:640,lL:20,kL:-30}],[.9,{x:630,y:372,hop:0,lL:4,kL:-4,lR:20,kR:-30}],[1.1,{x:618,y:338,lR:4,kR:-4,lL:20,kL:-30}],[1.3,{x:606,y:308,lL:4,kL:-4,lR:20,kR:-30}],[1.5,{x:598,y:292,lR:4,kR:-4,lean:-8}],
      [1.75,{lean:14}],[2.1,{lean:22}],[2.4,{x:625,y:318,lean:26}],[2.8,{x:650,y:330,lean:30}],[3.15,{x:670,y:338,lean:34}],
      [3.25,{x:690,y:345,lean:50,r:40}],[3.6,{x:700,y:380,r:220,lean:0}],[3.95,{x:700,y:405,r:360,sit:1,sq:.8}],[4.15,{sq:1.06}],[4.35,{sq:1}],
      [4.8,{aR:150,eR:150,aL:40,eL:-20}],[5.0,{aR:140,eR:120}],[5.1,{sit:0,hop:12}],[5.3,{hop:0,aL:60,eL:-125,aR:120,eR:150}],[5.7,{look:-8,lookY:-6}],[6.2,{}]])
    const grabbing=t>1.5&&t<3.22
    if(grabbing){const tgt=spt({...SH,x:520,y:250},26,0);Object.assign(M,moonReach(moonReach(M,-1,tgt),1,tgt))}
    const MF=mf(pick(t,[[0,'frown'],[.3,'grin'],[.75,'strain'],[1.5,'strain'],[3.25,'shock'],[3.95,'o'],[4.8,'frown']] as [number,MFace][]),
      pick(t,[[0,'open'],[.3,'happy'],[.75,'open'],[1.5,'squeeze'],[3.25,'wide'],[3.95,'dizzy'],[4.8,'squeeze'],[5.3,'open']] as [number,MEye][]))
    const S=track(t,{...E3.S},[[0,{}],[.6,{look:10,lookY:6}],[1.0,{aL:120,eL:40,aR:120,eR:40,look:10,lookY:10}],
      [1.5,{lean:-24,sq:.85,y:256,aL:20,eL:-10,aR:40,eR:-10,droop:.7,hr:-14}],[1.7,{hr:14}],[1.9,{hr:-14}],[2.1,{hr:14}],[2.3,{hr:-14,lean:-30}],[2.5,{hr:14}],[2.7,{hr:-14}],[2.9,{hr:14,lean:-36}],[3.1,{hr:-14}],[3.2,{hr:0}],
      [3.35,{lean:10,sq:1.1,y:232,droop:0,...UP}],[3.55,{lean:0,y:264,sq:.8}],[3.75,{y:250,sq:1}],
      [3.9,{aL:130,eL:110,aR:130,eR:110,hr:-10}],[4.1,{hr:10}],[4.3,{hr:-10}],
      [4.5,{hr:0,aL:20,eL:-30,aR:20,eR:-30,lookY:12,look:-4,hy:8,lean:-6}],[4.75,{shiver:1,bristle:.8,hy:-6,lean:0,sq:1.1,y:244}],[5.0,{y:250,sq:1}],
      [5.2,{...HUGME,bristle:.2,shiver:.4,lookY:10,look:-4,hy:0}],[5.6,{look:6,lookY:0}],[5.9,{look:-4,lookY:10}],[6.2,{}]])
    if(grabbing)S.legR=0
    const SF=sf(pick(t,[[0,'grin'],[1.0,'o'],[1.5,'scream'],[3.25,'o'],[3.9,'tongue'],[4.5,'o'],[4.75,'chatter'],[5.2,'wavy']] as [number,SFace][]),
      pick(t,[[0,'open'],[1.0,'wide'],[1.5,'squeeze'],[3.25,'wide'],[3.9,'squeeze'],[4.5,'open'],[4.75,'wide']] as [number,SEye][]))
    if(t>1.5&&t<3.2)S.jaw=.7
    const B=track(t,{...E3.B},[[0,{}],[3.25,{hop:16,ear:-10,nod:0}],[3.45,{hop:0}],[3.95,{hop:12}],[4.1,{hop:0}],[4.8,{nod:.6,ear:0}],[6.2,{nod:.5}]])
    const hip=spt(S,20,SUN_HIP)
    const hands:P2=(()=>{const a=moonHand(M,-1),b=moonHand(M,1);return [(a[0]+b[0])/2,(a[1]+b[1])/2]})()
    return {dusk:lerp(.15,.2,t/6.2),S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[3.25,'o'],[3.8,'frown'],[4.8,'flat']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[3.25,'wide'],[4.1,'half'],[4.8,'shut'],[5.6,'half']] as [number,BEye][]),longLeg:grabbing?hands:null,
      back:<><Cow C={C} t={t}/><Turtle T={T} t={t} face={t>1?'grin':'smile'}/></>,
      front:<>{t>3.2&&t<3.6&&<path d={`M${hip[0]+10} ${hip[1]+10}q30 ${20*sin(t*60)} 60 0`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round"/>}
        {dusts(t,[3.95],700,402,.7)}
        {t>4.0&&t<4.8&&seq(3).map(i=>{const [hx,hy]=moonHead(M);return <Spark key={'s'+i} x={hx+50*cos(t*7+i*2.1)} y={hy-10+14*sin(t*7+i*2.1)} s={.6} r={t*200}/>})}
        {t>4.7&&t<5.1&&<g>{[0,1,2].map(i=><path key={i} d={`M${470+i*30} ${200-i*6}l-10 -14`} stroke={ink} strokeWidth="5" strokeLinecap="round"/>)}</g>}</>}
  }
  case 'peek':{
    // 月公公想到了：指著山下的洞叫太陽去睡。太陽跳下山、踮腳走進洞裡——好黑，只剩兩顆眼睛——大叫一聲跳進月公公懷裡發抖，
    // 月公公被壓得坐下去，拍拍他的頭；一朵睡著的雲飄進來（下一頁的雷）；太陽躲到月公公旁邊，月公公舉手：我有辦法！
    const M=track(t,{...E4.M},[[0,{}],[.25,{aR:150,eR:-40,hop:12,aL:40,eL:-20}],[.45,{hop:0}],[.6,{x:670,lL:20,kL:-30}],[.8,{x:640,lL:4,kL:-4,lR:20,kR:-30}],[1.0,{x:610,lR:4,kR:-4}],
      [1.15,{aL:95,eL:0,aR:150,eR:110}],[1.35,{aR:150,eR:50}],[1.55,{aR:150,eR:110}],[1.75,{aR:150,eR:50}],[1.95,{aR:40,eR:-20}],[2.4,{aL:40,eL:-20,look:-10,lookY:4}],
      [3.25,{aL:60,eL:-60,aR:60,eR:-60}],[3.4,{aL:20,eL:-100,aR:20,eR:-100,sq:.85}],[3.6,{sq:1}],[3.8,{sit:1,sq:.8}],[4.0,{sq:1}],
      [4.3,{aR:150,eR:100}],[4.5,{aR:150,eR:60}],[4.7,{aR:150,eR:100}],[4.9,{aR:20,eR:-100}],[5.2,{sit:0,hop:10,aL:40,eL:-20,aR:40,eR:-20}],[5.4,{hop:0,x:590,lL:20,kL:-30}],
      [5.6,{x:565,lL:4,kL:-4}],[5.8,{x:560,aR:170,eR:0,hop:12}],[6.0,{hop:0}],[6.2,{}]])
    const MF=mf(pick(t,[[0,'frown'],[.25,'grin'],[1.15,'smile'],[3.4,'shock'],[3.8,'o'],[4.2,'smile'],[5.8,'grin']] as [number,MFace][]),
      pick(t,[[0,'open'],[.25,'happy'],[1.15,'open'],[3.4,'wide'],[3.8,'squeeze'],[4.2,'happy'],[5.8,'open']] as [number,MEye][]))
    const S=track(t,{...E4.S},[[0,{}],[.6,{look:8,lookY:4}],[1.0,{hr:-12}],[1.2,{hr:12}],[1.4,{hr:0,sq:.82,y:256,aL:30,eL:-40,aR:30,eR:-40,shiver:0,bristle:0}],
      [1.65,{x:495,y:190,sq:1.1,...UP}],[1.95,{x:470,y:405,sq:.8}],[2.15,{sq:1.02,aL:20,eL:-30,aR:20,eR:-30}],[2.35,{x:495,lean:10,lL:30,kL:-40}],[2.55,{x:515,lL:4,kL:-4,lR:30,kR:-40,lean:6}],
      [2.7,{x:520,y:400,lR:4,kR:-4,lean:0}],[2.95,{look:-6}],
      [3.1,{y:300,x:550,sq:1.15,bristle:1.3,...UP}],[3.4,{x:590,y:392,sq:.9,bristle:1}],[3.6,{sq:1,shiver:1,bristle:.6,...HUGME}],[3.8,{y:402}],
      [4.5,{hr:-10}],[4.7,{hr:0}],[5.0,{shiver:.6}],[5.2,{x:640,y:330,sq:1.1,bristle:.3}],[5.45,{x:680,y:405,sq:.85}],[5.65,{sq:1,...HUGME,look:-8,shiver:.4}],[6.2,{}]])
    const SF=sf(pick(t,[[0,'wavy'],[1.0,'frown'],[1.4,'grin'],[2.35,'o'],[2.95,'scream'],[3.6,'chatter'],[5.2,'o'],[5.65,'wavy']] as [number,SFace][]),
      pick(t,[[0,'open'],[1.0,'open'],[1.4,'happy'],[1.95,'open'],[2.35,'wide'],[2.95,'wide'],[3.6,'squeeze'],[5.2,'wide']] as [number,SEye][]))
    if(t>2.95&&t<3.4)S.jaw=1
    if(t>3.6&&t<5.0)S.tear=1
    const B=track(t,{...E4.B},[[0,{}],[1.95,{hop:14,nod:0}],[2.1,{hop:0}],[2.95,{hop:36,ear:-24}],[3.2,{hop:0}],[3.6,{ear:0}],[4.5,{nod:.6}],[6.2,{nod:.5}]])
    const dark=span(2.5,3.0,.15)
    const cloudX=lerp(900,690,e(4.3,1.5))
    const eyes=dark>.3?[-1,1].map(s=>spt(S,s*22,SUN_C-6,true)):[]
    return {dusk:lerp(.2,.25,t/6.2),S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[2.95,'o'],[3.6,'frown'],[4.5,'flat']] as [number,BFace][]),
      BE:pick(t,[[0,'half'],[1.95,'wide'],[2.2,'half'],[2.95,'wide'],[3.6,'half'],[4.5,'shut'],[5.5,'half']] as [number,BEye][]),dark,sunBack:t>5.45,
      back:<Cloud x={cloudX} y={80} t={t} sleep={1}/>,
      top:<>{eyes.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={11} fill="#fff" stroke={ink} strokeWidth="3"/><circle cx={x+3*sin(t*9)} cy={y} r={5} fill={ink}/></g>)}
        {t>2.95&&t<3.5&&<text x={540} y={250} fontSize={60} fontWeight="bold" textAnchor="middle" fill="#fff" stroke={ink} strokeWidth="5" paintOrder="stroke" transform={`rotate(-10 540 250)`}>！！</text>}</>,
      front:<>{dusts(t,[1.95],470,402)}</>}
  }
  default:return sceneC(page,c,t)
  }
}

function sceneC(page:string,c:string,t:number):Out{
  const {ease:e,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'light:燈':{
    // 月公公走到洞口敲敲燈，火字旁落在燈芯上，燈亮了——洞裡是一張床！太陽跑進去在床上彈兩下，跑出來抱月公公謝謝他：
    // 太陽好燙，月公公被燙得全身紅、睡帽像水壺蓋一樣跳，抱著頭跳來跳去
    const lit=e(1.95,.3)
    const M=track(t,{...E5.M},[[0,{}],[.3,{aR:40,eR:-20}],[.5,{x:548,lL:20,kL:-30}],[.7,{x:535,lL:4,kL:-4,lR:20,kR:-30}],[.9,{x:530,lR:4,kR:-4,lean:-12}],
      [1.2,{lookY:-6,look:-6}],[1.86,{}],[2.05,{hop:16,sq:1.06,lean:0}],[2.25,{hop:0,sq:1}],[2.5,{aL:100,eL:0,aR:40,eR:-20}],[2.9,{x:530,lR:20,kR:-30}],[3.2,{x:575,lR:4,kR:-4}],[3.4,{x:600,aL:40,eL:-20}],
      [4.45,{aL:60,eL:-100,aR:60,eR:-100}],[4.6,{hot:1,sq:.9}],[4.75,{capY:-46,hop:30,sq:1.1}],[4.95,{capY:0,hop:0,sq:.9,x:615}],[5.15,{capY:-46,hop:34,sq:1.1}],[5.35,{capY:0,hop:0,sq:.9,x:630}],
      [5.55,{capY:-36,hop:28,sq:1.1}],[5.75,{capY:0,hop:0,sq:1,aR:150,eR:60}],[5.95,{aR:150,eR:120}],[6.15,{aR:150,eR:60}],[6.35,{aR:150,eR:120}],[6.55,{aR:150,eR:60,hot:.3}],
      [6.8,{hot:0,x:640}],[7.2,{...MAK,look:-6,lookY:0}],[8,{}]])
    if(t>.95&&t<1.75){Object.assign(M,moonReach(M,-1,[LAMP[0]+4,LAMP[1]+30+6*sin(t*20)]))}
    const MF=mf(pick(t,[[0,'smile'],[1.2,'o'],[2.05,'grin'],[2.5,'smile'],[4.45,'grin'],[4.6,'shock'],[5.75,'o'],[6.8,'smile']] as [number,MFace][]),
      pick(t,[[0,'open'],[2.05,'happy'],[2.5,'open'],[4.45,'happy'],[4.6,'wide'],[5.75,'squeeze'],[6.8,'open']] as [number,MEye][]))
    const S=track(t,{...E5.S},[[0,{}],[.5,{x:660,lean:-8,lL:20,kL:-30}],[.9,{x:630,lL:4,kL:-4}],[1.2,{look:-10,lookY:-4,lean:-4}],
      [2.05,{y:385,sq:1.1,shiver:0,bristle:0,look:-10,lookY:-6,aL:130,eL:60,aR:130,eR:60}],[2.3,{y:405,sq:.95}],[2.6,{x:600,sq:1,lean:-6,lL:30,kL:-40}],[2.9,{x:570,lL:4,kL:-4,lR:30,kR:-40}],[3.1,{x:545,lR:4,kR:-4}],
      [3.3,{x:525,y:300,sq:1.1,...UP}],[3.55,{y:392,sq:.8}],[3.8,{y:300,sq:1.12}],[4.05,{y:392,sq:.8}],[4.25,{x:560,y:330,sq:1.1}],
      [4.45,{x:585,y:405,sq:.9,aL:60,eL:-120,aR:60,eR:-120,lean:0}],[4.8,{x:590,hr:-8}],[5.0,{x:560,look:8,hr:0,aL:20,eL:-30,aR:20,eR:-30}],
      ...laughKeys(5.3,6.7,405).map(([a,v]):[number,Partial<SP>]=>[a,{...v,x:550}]),[6.8,{lean:0,y:405,sq:1,hy:0,aL:20,eL:-30,aR:20,eR:-30}],[7.2,{x:520,...AK,look:6}],[8,{}]])
    if(t<2.0)S.shiver=.4*(1-k(1.95,.1))
    const SF=sf(pick(t,[[0,'wavy'],[2.05,'o'],[2.3,'grin'],[3.3,'laugh'],[4.45,'grin'],[5.0,'o'],[5.3,'laugh'],[7.2,'grin']] as [number,SFace][]),
      pick(t,[[0,'wide'],[2.05,'wide'],[2.3,'happy'],[4.45,'happy'],[5.0,'open'],[5.3,'happy'],[7.2,'open']] as [number,SEye][]))
    const B=track(t,{...E5.B},[[0,{}],[2.05,{nod:0,ear:-8}],[2.6,{ear:0}],[3.55,{hop:10}],[3.7,{hop:0}],[4.05,{hop:10}],[4.2,{hop:0}],[5.0,{nod:.5}]])
    const [hx,hy]=moonHead(M)
    // 燈亮的那一下放大彈一下，唸「有燈了」的時候燈夠大、看得清楚，最後再縮回原來大小接下一頁
    const lampS=t<1.95?1:t<2.12?lerp(1,1.9,(t-1.95)/.17):t<2.35?lerp(1.9,1.45,(t-2.12)/.23):t<6.8?1.45+.04*sin(t*8):lerp(1.45,1,clamp((t-6.8)/.5))
    return {dusk:.25,lamp:lit,lampS,S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[2.05,'smile'],[3.0,'flat']] as [number,BFace][]),BE:pick(t,[[0,'half'],[2.05,'open'],[3.0,'half']] as [number,BEye][]),
      back:<Cloud x={690} y={80} t={t} sleep={1}/>,moonFront:t>3.3&&t<4.45?false:undefined,
      front:<><Pop x={flameOf()[0]} y={flameOf()[1]} k={k(1.95,.45)} color="#ffd34d"/>
        {t>4.6&&t<6.6&&sides.map(s=>seq(3).map(i=>{const f=((t*2.2+i/3)%1);return <circle key={s+'h'+i} cx={hx+s*(30+50*f)} cy={hy-20-60*f} r={(10+18*f)} fill="#fff" stroke="#c9d3ef" strokeWidth="4" opacity={1-f*.7}/>}))}
        {t>4.5&&t<4.9&&<Pop x={588} y={300} k={k(4.45,.45)} color="#ff8a2a"/>}</>}
  }
  case 'light:雷':{
    // 月公公吹口哨叫醒雲，雨字頭落在雲上，雲變成黑黑的雷雲——雷打在月公公頭上：臉黑了、鬍子炸開、睡帽飛起來。
    // 太陽笑到躺在地上滾；雲也笑，雨下在太陽身上，冒白煙、光都垂下來；太陽像小狗一樣甩水，甩了月公公一臉
    const cl=track(t,{x:690,y:80,s:1,mad:0,sleep:1,laugh:0,jit:0},[[0,{}],[.6,{sleep:0}],[1.4,{x:560,y:96}],[2.0,{mad:1,jit:1}],[2.9,{jit:1}],[3.05,{jit:0}],[3.4,{laugh:1,mad:.4}],
      [4.6,{x:560}],[5.0,{x:660,y:104}],[5.9,{x:660}],[6.1,{laugh:0}],[6.8,{x:690,y:80,mad:0,sleep:1}],[8,{}]])
    const M=track(t,{...E5.M},[[0,{}],[.2,{aR:150,eR:150}],[.6,{aR:170,eR:0}],[1.0,{aR:150,eR:60}],[1.4,{aR:40,eR:-20,lookY:-12}],[2.0,{sq:.95}],[2.6,{sq:1,aL:60,eL:-60,aR:60,eR:-60}],
      [3.0,{soot:1,frizz:1,aL:90,eL:0,aR:90,eR:0,capY:-80,capR:30,sq:1.12,lL:30,lR:30,lookY:0}],[3.3,{capY:-60,sq:1}],[3.8,{capY:0,capR:0}],[4.2,{aL:40,eL:-20,aR:40,eR:-20,lL:4,lR:4}],
      [4.35,{sq:.92,lean:8}],[4.55,{sq:1,lean:0}],[5.5,{look:10}],[6.6,{aR:150,eR:150}],[6.9,{aR:150,eR:120}],[7.2,{soot:0,frizz:0,aR:150,eR:150}],[7.5,{aR:170,eR:0,aL:40,eL:-20,look:0}],[8,{}]])
    const MF=mf(pick(t,[[0,'smile'],[.2,'whistle'],[1.0,'smile'],[2.0,'o'],[3.0,'shock'],[3.4,'frown'],[4.3,'cough'],[4.8,'frown'],[6.0,'shock'],[6.6,'frown'],[7.5,'grin']] as [number,MFace][]),
      pick(t,[[0,'open'],[2.0,'wide'],[3.0,'blink'],[3.8,'open'],[6.0,'squeeze'],[6.6,'shut'],[7.5,'open']] as [number,MEye][]))
    const S=track(t,{...E5.S},[[0,{}],[1.0,{look:-8,lookY:-10}],[2.0,{shiver:1,aL:150,eL:150,aR:150,eR:150}],[2.95,{}],[3.05,{shiver:0,aL:20,eL:-30,aR:20,eR:-30,look:-10,lookY:0}],
      [3.5,{lean:10}],[3.9,{x:660,y:430,r:80,lean:0,lL:40,lR:-20,kL:-30,kR:-30}],[4.2,{r:66,lL:-20,lR:40}],[4.5,{r:84,lL:40,lR:-20}],[4.8,{r:66,lL:-20,lR:40}],[5.1,{r:84,lL:40,lR:-20}],
      [5.3,{wet:1,droop:.8,dim:.4,lL:4,lR:4}],[5.7,{x:680,y:405,r:0}],[6.0,{hr:-25}],[6.15,{hr:25}],[6.3,{hr:-25}],[6.45,{hr:25}],[6.6,{hr:0,wet:0,droop:0,dim:0}],
      [7.0,{...HUGME,look:-8,shiver:.4}],[8,{}]])
    const SF=sf(pick(t,[[0,'wavy'],[2.0,'chatter'],[3.05,'o'],[3.5,'laugh'],[5.2,'frown'],[6.0,'pout'],[6.6,'grin'],[7.0,'wavy']] as [number,SFace][]),
      pick(t,[[0,'wide'],[2.0,'squeeze'],[3.05,'wide'],[3.5,'happy'],[5.2,'squeeze'],[6.6,'open'],[7.0,'wide']] as [number,SEye][]))
    const B=track(t,{...E5.B},[[0,{}],[3.0,{hop:30,nod:0,ear:-20}],[3.2,{hop:0}],[3.6,{ear:0}],[4.6,{nod:.5}]])
    const [hx,hy]=moonHead(M)
    const [fx,fy]=sunFace(S)
    const bolt=t>3.0&&t<3.35&&(t*20)%2<1.4
    return {dusk:.25,S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[3.0,'o'],[3.6,'flat']] as [number,BFace][]),BE:pick(t,[[0,'half'],[3.0,'wide'],[3.6,'half']] as [number,BEye][]),sunBack:t<3.5||t>6.9,
      back:<Cloud x={cl.x+5*cl.jit*sin(t*50)} y={cl.y} s={1} t={t} mad={cl.mad} sleep={cl.sleep} laugh={cl.laugh}/>,
      front:<>{bolt&&<path d={`M${cl.x} ${cl.y+40}L${cl.x-24} ${(cl.y+hy)/2}L${cl.x+16} ${(cl.y+hy)/2+10}L${hx} ${hy-20}`} stroke="#ffe14d" strokeWidth="14" fill="none" strokeLinejoin="round"/>}
        {bolt&&<path d={`M${cl.x} ${cl.y+40}L${cl.x-24} ${(cl.y+hy)/2}L${cl.x+16} ${(cl.y+hy)/2+10}L${hx} ${hy-20}`} stroke="#fff" strokeWidth="5" fill="none" strokeLinejoin="round"/>}
        <Pop x={hx} y={hy-10} k={k(3.0,.45)} color="#ffe14d"/>
        {[3.4,3.7,4.35].map((a,i)=><Puff key={i} x={hx+(i-1)*30} y={hy-60-40*k(a,.6)} k={k(a,.6)} s={.4} color="#6b6370" edge="#3b3443"/>)}
        {t>4.9&&t<5.9&&seq(10).map(i=>{const f=((t*3+i/10)%1);return <path key={'r'+i} d={`M${cl.x-60+i*13} ${cl.y+40+f*(fy-cl.y-20)}l-4 14`} stroke="#5fb3e6" strokeWidth="5" strokeLinecap="round"/>})}
        {[5.05,5.35,5.65].map((a,i)=><Puff key={'st'+i} x={fx+(i-1)*40} y={fy-50} k={k(a,.6)} s={.55}/>)}
        {t>6.0&&t<6.6&&seq(8).map(i=>{const f=((t*4+i/8)%1);const a=(i*45)*R;return <circle key={'w'+i} cx={fx+(70+90*f)*cos(a)} cy={fy+(70+90*f)*sin(a)} r={7} fill="#9fe0ff" stroke={ink} strokeWidth="2"/>})}</>}
  }
  case 'still':{
    // 燈亮了，月公公指著床：睡吧。太陽倒在床上——眼睛又張開，在床上彈彈彈，翻出洞外，繞著月公公跑圈圈，
    // 月公公追到頭暈跌倒；太陽在旁邊扭屁股跳舞
    const S=track(t,{...E6.S},[[0,{}],[.35,{hr:16,hy:8}],[.5,{hr:0,hy:0}],[.7,{x:525,y:330,sq:1.1,...UP}],[.95,{x:565,y:437,r:80,sq:1,aL:20,eL:-40,aR:20,eR:-40}],[1.35,{}],
      [1.6,{x:520,y:330,r:0,sq:1.15,...UP}],[1.85,{y:395,sq:.8}],[2.1,{y:296,sq:1.15,r:360}],[2.35,{y:395,sq:.8}],[2.65,{x:610,y:240,sq:1.12,r:720}],[2.95,{x:720,y:405,sq:.85}],
      [3.1,{sq:1}],[3.35,{x:560}],[3.65,{x:720}],[3.95,{x:560}],[4.25,{x:600}],[4.45,{x:540,y:290,r:1080}],[4.75,{x:470,y:405,sq:.85,r:1080}],
      [4.9,{sq:1,...UP,lean:-18}],[5.15,{lean:18}],[5.4,{lean:-18}],[5.65,{lean:18}],[5.9,{lean:-10}],[6.2,{lean:0}]])
    if(t>3.0&&t<4.3){S.lL=4+40*sin(t*24);S.lR=4-40*sin(t*24);S.y=405-12*abs(sin(t*24));S.aL=60+40*sin(t*24);S.aR=60-40*sin(t*24);S.eL=-40;S.eR=-40}
    if(t>4.8){S.aL=155+20*sin(t*12);S.aR=155-20*sin(t*12)}
    const left=(t>3.1&&t<3.35)||(t>3.65&&t<3.95)
    const SF=sf(pick(t,[[0,'grin'],[.95,'smile'],[1.4,'o'],[1.6,'laugh'],[4.9,'tongue'],[5.6,'grin']] as [number,SFace][]),
      pick(t,[[0,'open'],[.95,'shut'],[1.4,'wide'],[1.6,'happy'],[4.9,'squeeze'],[5.6,'open']] as [number,SEye][]))
    const M=track(t,{...E6.M},[[0,{}],[.2,{aL:100,eL:0,lookY:2}],[.5,{jaw:1}],[.9,{jaw:0}],[1.1,{aL:40,eL:-20,aR:150,eR:150,x:660}],[1.4,{x:680}],[1.6,{look:-10}],
      [2.0,{aL:150,eL:20,aR:150,eR:20,hop:16}],[2.2,{hop:0}],[3.0,{x:640}],[3.35,{w:-1}],[3.65,{w:1}],[3.95,{w:-1}],[4.2,{w:1,x:630}],[4.35,{r:-80,x:600,y:430}],[4.6,{r:-90,sq:.9}],
      [5.2,{r:-90}],[5.5,{r:0,x:640,y:405,sq:1}],[5.8,{sweat:1,sq:.94,aL:30,eL:-20,aR:30,eR:-20}],[6.2,{}]])
    if(t>3.0&&t<4.3){M.lL=4+30*sin(t*20);M.lR=4-30*sin(t*20)}
    const MF=mf(pick(t,[[0,'smile'],[.5,'yawn'],[1.1,'smile'],[1.6,'shock'],[2.2,'frown'],[3.0,'strain'],[4.35,'o'],[5.5,'yawn'],[6.0,'frown']] as [number,MFace][]),
      pick(t,[[0,'open'],[.5,'shut'],[1.1,'happy'],[1.6,'wide'],[3.0,'open'],[3.8,'dizzy'],[5.5,'shut'],[6.0,'half']] as [number,MEye][]))
    M.jaw=t>5.5&&t<6.0?1:M.jaw
    const B=track(t,{...E6.B},[[0,{}],[1.85,{hop:14}],[2.0,{hop:0}],[2.35,{hop:14}],[2.5,{hop:0}],[2.95,{hop:20,ear:-12}],[3.15,{hop:0}],[3.6,{pilY:-60,ear:0}],[4.75,{hop:12}],[4.9,{hop:0}]])
    return {dusk:lerp(.25,.3,t/6.2),lamp:1,S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[1.85,'o'],[2.5,'frown']] as [number,BFace][]),BE:pick(t,[[0,'half'],[1.85,'wide'],[2.5,'half']] as [number,BEye][]),
      sunBack:left,back:<Cloud x={690} y={80} t={t} sleep={1}/>,
      front:<>{dusts(t,[1.85,2.35],520,400)}{dusts(t,[2.95,4.75],(i)=>i?470:720,400)}{dusts(t,[4.35],620,402,.8)}
        {t>3.0&&t<4.3&&<Puff x={S.x} y={400} k={((t-3)*3)%1} s={.4} color="#fff4d6" edge="#e0c9a0"/>}
        {t>4.4&&t<5.4&&seq(3).map(i=>{const [hx,hy]=moonHead(M);return <Spark key={'s'+i} x={hx+50*cos(t*7+i*2.1)} y={hy+14*sin(t*7+i*2.1)} s={.6} r={t*200}/>})}</>}
  }
  case 'call':{
    // 月公公手指放嘴裡吹口哨，棕熊和黑熊走進來。黑熊一秀肌肉，太陽嚇一跳；月公公示範抱一抱；太陽搖頭；兩隻熊張開手
    const R0={...BEAR}
    // 3.3 秒以後兩隻熊搶著抱：棕熊張手往前，撞到黑熊；黑熊用屁股頂回去，棕熊再頂一次，黑熊被頂向太陽。
    // 太陽左看右看往後退，撞到月公公的肚子被彈回來；兩隻熊退回原位、張開手等著
    const OPEN={aL:110,eL:0,aR:110,eR:0}
    const Rb=track(t,{...R0,x:-140,walk:1},[[0,{}],[2.4,{x:220,walk:1}],[2.6,{walk:0}],[2.8,{aR:160,eR:20}],[3.0,{aR:160,eR:-30}],[3.2,{aR:160,eR:20}],
      [3.3,{...OPEN,walk:1}],[3.72,{x:285,walk:0}],[3.85,{lean:10}],[4.12,{x:240,r:-14,hop:18,lean:-10}],[4.3,{r:0,hop:0,lean:0}],[4.45,{x:250,lean:-14}],[4.58,{x:305,lean:20,hop:14}],
      [4.78,{hop:0,lean:0}],[5.0,{walk:1}],[5.6,{x:220,walk:0}],[5.8,{hop:10}],[5.95,{hop:0}],[6.2,{...OPEN}]])
    const Kb=track(t,{...R0,x:-260,walk:1},[[0,{}],[2.6,{x:330,walk:1}],[2.8,{walk:0}],[2.95,{aL:120,eL:110,aR:120,eR:110,hop:10}],[3.1,{hop:0}],[3.25,{aL:100,eL:130,aR:100,eR:130}],
      [3.5,{aL:16,eL:-16,aR:16,eR:-16}],[3.7,{}],[3.8,{x:362,sq:.85,lean:18,r:8}],[3.95,{sq:1,lean:0,r:0}],[4.12,{x:335,hop:20,lean:-22,...OPEN}],[4.25,{hop:0}],[4.48,{lean:-8}],
      [4.6,{x:400,r:16,hop:30,sq:.9}],[4.82,{x:420,hop:0,r:0,sq:1,lean:0}],[5.0,{walk:1}],[5.6,{x:330,walk:0}],[5.85,{hop:10}],[6.0,{hop:0}],[6.2,{...OPEN}]])
    const S=track(t,{...E7.S},[[0,{}],[.3,{lean:0,aL:20,eL:-30,aR:20,eR:-30,look:-8}],[1.2,{lookY:-4}],[2.9,{y:378,sq:1.1,bristle:.8,aL:120,eL:60,aR:120,eR:60}],[3.1,{y:405,sq:.9}],[3.3,{bristle:0,sq:1}],
      [3.6,{look:-10,lean:-6}],[3.9,{look:10,lean:6}],[4.15,{look:-10,lean:-6,...HUGME}],[4.45,{x:470,lean:0}],[4.72,{x:540,lean:-14,y:398}],[4.82,{x:548,sq:.82,y:405}],
      [5.0,{x:505,y:330,sq:1.12,lean:8}],[5.22,{x:470,y:405,sq:.88,lean:0}],[5.4,{sq:1,shiver:.6,look:-10,...CROSS}],[6.2,{shiver:.3,look:-8}]])
    const SF=sf(pick(t,[[0,'grin'],[.3,'o'],[1.2,'smile'],[2.9,'scream'],[3.3,'o'],[3.6,'wavy'],[4.6,'scream'],[4.82,'o'],[5.22,'wavy']] as [number,SFace][]),
      pick(t,[[0,'open'],[2.9,'wide'],[3.6,'open'],[4.6,'wide'],[4.82,'squeeze'],[5.0,'wide'],[6.0,'open']] as [number,SEye][]))
    const M=track(t,{...E7.M},[[0,{}],[.3,{aR:150,eR:150,sq:1,sweat:0}],[.9,{aR:40,eR:-20,aL:100,eL:0}],[2.6,{aL:40,eL:-20}],[3.4,{aL:30,eL:-125,aR:30,eR:-125}],[3.6,{lean:-14}],[3.85,{lean:14}],[4.1,{lean:-10}],[4.3,{lean:0}],
      [4.5,{...MAK}],[4.72,{}],[4.84,{sq:.84,x:660,lean:14}],[5.0,{sq:1.08,lean:-6}],[5.15,{sq:1,x:640,lean:0}],[5.6,{...UP,hop:14}],[5.8,{hop:0}],[6.2,{...MAK,look:-6}]])
    const MF=mf(pick(t,[[0,'frown'],[.3,'whistle'],[.9,'grin'],[3.4,'smile'],[4.5,'smile'],[4.84,'shock'],[5.15,'grin']] as [number,MFace][]),
      pick(t,[[0,'half'],[.3,'squeeze'],[.9,'open'],[3.4,'happy'],[4.5,'open'],[4.84,'wide'],[5.15,'happy'],[6.0,'open']] as [number,MEye][]))
    const B=track(t,{...E7.B},[[0,{}],[1.4,{nod:0,ear:-6}],[2.4,{nod:.5,ear:0}]])
    const notes=t>.3&&t<1.0
    const [hx,hy]=moonHead(M)
    return {dusk:lerp(.3,.35,t/6.2),lamp:1,S,SF,M,MF,B,BF:'flat',BE:pick(t,[[0,'half'],[1.4,'open'],[2.4,'half']] as [number,BEye][]),
      back:<Cloud x={690} y={80} t={t} sleep={1}/>,
      mid:<><Bear B={Rb} face={pick(t,[[0,'smile'],[2.8,'grin'],[3.6,'smile']] as [number,RFace][])} eyes={pick(t,[[0,'open'],[2.8,'happy'],[3.6,'open']] as [number,REye][])} t={t}/>
        <Bear B={Kb} black face={pick(t,[[0,'smile'],[2.95,'grin']] as [number,RFace][])} eyes="open" t={t}/></>,
      front:<><Pop x={318} y={330} k={k(3.78,.35)} color="#fff"/><Pop x={290} y={330} k={k(4.1,.35)} color="#fff"/><Pop x={360} y={320} k={k(4.58,.35)} color="#fff"/><Pop x={600} y={330} k={k(4.82,.35)} color="#ffe14d"/>
        {notes&&seq(3).map(i=>{const f=((t*2+i/3)%1);return <text key={i} x={hx-40-80*f} y={hy+10-40*f} fontSize={34} fill="#fff" stroke={ink} strokeWidth="3" paintOrder="stroke" opacity={1-f}>♪</text>})}</>}
  }
  default:return sceneD(page,c,t)
  }
}

function sceneD(page:string,c:string,t:number):Out{
  const {ease:e,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'hug:棕':{
    // 棕熊揮揮手走過來，從後面一把抱住太陽：光被擠得往兩邊噴，臉擠扁——然後軟掉、臉紅、打一個好大的哈欠；
    // 哈欠一個傳一個：棕熊、月公公（睡帽滑下來蓋住眼睛）、小兔、黑熊（坐下去就睡著）
    const Rb=track(t,{...E8.R},[[0,{}],[.3,{aR:160,eR:20,aL:16,eL:-16}],[.5,{aR:160,eR:-20}],[.7,{aR:160,eR:20}],[.9,{aR:16,eR:-16,walk:1}],[1.7,{x:380,walk:0}],
      [2.0,{hop:22}],[2.2,{hop:0}],[2.35,{walk:1}],[2.9,{x:440,walk:0,aL:120,eL:0,aR:120,eR:0}],[3.1,{x:478,aL:60,eL:-130,aR:60,eR:-130}],
      [3.6,{lean:-14}],[4.0,{lean:14}],[4.3,{lean:-10}],[4.55,{lean:0,jaw:1,sq:1.14,hop:24}],[4.9,{sq:1.16,hop:30}],[5.05,{jaw:0,sq:.86,hop:0}],[5.2,{sq:1}],
      [5.45,{lean:-12}],[5.75,{lean:12}],[6.05,{lean:-10}],[6.4,{lean:0}],
      [6.5,{x:450,aL:16,eL:-16,aR:16,eR:-16,walk:1}],[7.2,{x:380,walk:0}],[8,{}]])
    const Kb=track(t,{...E8.K},[[0,{}],[.8,{aL:100,eL:-20,aR:16,eR:-16}],[1.0,{aL:16,eL:-16}],[4.85,{w:1}],[5.0,{walk:1,w:-1}],[5.65,{w:-1}],[5.8,{x:270,walk:0,w:1}],[6.0,{jaw:1,sq:1.12,aL:150,eL:0,aR:150,eR:0}],[6.3,{sq:1.12}],[6.45,{jaw:0,sit:1,sq:.85,aL:16,eL:-16,aR:16,eR:-16}],[6.6,{sq:1}],[6.8,{hr:16}],[8,{}]])
    const hugK=span(3.05,6.4,.12)
    const S=track(t,{...E8.S},[[0,{}],[.4,{look:-10}],[1.0,{lean:6}],[2.0,{look:-10,lean:10,x:484}],[2.9,{shiver:.6}],
      [3.1,{y:392,sq:.84,bristle:.7,shiver:0,lean:0,x:478}],[3.4,{bristle:0,sq:1,blush:1,y:380,aL:20,eL:-30,aR:20,eR:-30}],
      [4.0,{jaw:1,...UP,sq:1.08}],[4.6,{jaw:0,aL:20,eL:-30,aR:20,eR:-30,sq:1,...SLEEPY}],
      [6.4,{y:405,x:470}],[6.6,{aR:150,eR:150}],[6.8,{aR:140,eR:120}],[7.0,{aR:150,eR:150}],[7.3,{aR:20,eR:-30,x:480}],[8,{}]])
    if(hugK>0){S.x=Rb.x+(S.x-Rb.x)*(1-hugK);S.lean=Rb.lean*hugK;S.y-=(Rb.hop+(Rb.sq-1)*150)*hugK}
    const SF=sf(pick(t,[[0,'wavy'],[3.1,'o'],[3.4,'smile'],[4.0,'yawn'],[4.6,'smile'],[6.6,'wavy'],[7.3,'smile']] as [number,SFace][]),
      pick(t,[[0,'open'],[2.9,'wide'],[3.1,'squeeze'],[3.4,'happy'],[4.0,'shut'],[4.6,'half']] as [number,SEye][]))
    const M=track(t,{...E8.M},[[0,{}],[3.1,{...UP,hop:14}],[3.3,{hop:0}],[3.5,{...MAK}],[4.9,{}],[5.05,{jaw:1,...UP,capY:30,hop:26,sq:1.12,lean:-12}],[5.3,{lean:12,hop:20}],[5.5,{jaw:0,...MAK,hop:0,sq:.92,lean:0}],[5.65,{sq:1}],[6.3,{aR:150,eR:120}],[6.5,{capY:0,aR:50,eR:-120}],[8,{}]])
    const MF=mf(pick(t,[[0,'smile'],[3.1,'grin'],[3.5,'smile'],[5.05,'yawn'],[5.5,'smile']] as [number,MFace][]),pick(t,[[0,'open'],[3.1,'happy'],[3.5,'open'],[5.05,'shut'],[6.5,'half']] as [number,MEye][]))
    const B=track(t,{...E8.B},[[0,{}],[5.45,{}],[5.6,{jaw:1,pilY:-120,hop:26,nod:0,ear:-20}],[5.9,{hop:20}],[6.1,{jaw:0,hop:0,pilY:-60,ear:0}],[6.5,{nod:.6}],[8,{}]])
    return {dusk:.35,lamp:1,S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[5.6,'yawn'],[6.1,'flat']] as [number,BFace][]),BE:pick(t,[[0,'half'],[5.6,'shut'],[6.1,'half']] as [number,BEye][]),
      back:<><Cloud x={690} y={80} t={t} sleep={1}/><Bear B={Kb} black face={pick(t,[[0,'smile'],[6.0,'yawn'],[6.4,'sleep']] as [number,RFace][])} eyes={pick(t,[[0,'open'],[6.0,'shut']] as [number,REye][])} t={t}/>
        <Bear B={Rb} face={pick(t,[[0,'smile'],[2.0,'grin'],[3.1,'smile'],[4.7,'yawn'],[5.2,'smile']] as [number,RFace][])} eyes={pick(t,[[0,'open'],[2.0,'happy'],[4.7,'shut'],[5.2,'happy'],[6.5,'half']] as [number,REye][])} t={t}/></>,
      front:<>{hugK>0&&<Bear B={Rb} part="arms" face="smile" eyes="open" t={t}/>}
        <Pop x={478} y={320} k={k(3.05,.4)} color="#ffb52e"/>{dusts(t,[5.05,6.45],i=>i?270:478,405)}
        {t>6.6&&<Zzz x={Kb.x+40} y={260} t={t}/>}</>}
  }
  case 'hug:黑':{
    // 四點落在黑熊身上，黑熊黑到只剩眼睛和牙齒，張開手走過來——太陽大叫，跳到月公公的頭上抱著發抖；
    // 黑熊被太陽的叫聲嚇到，也大叫，跳進棕熊懷裡；月公公頂著太陽東倒西歪
    const dark=span(1.95,6.3,.3)
    let Kb=track(t,{...E8.K},[[0,{}],[.3,{aL:120,eL:110,aR:120,eR:110,hop:10}],[.55,{hop:0}],[.8,{walk:1}],[1.5,{x:380,walk:0}],[2.0,{aL:110,eL:0,aR:110,eR:0}],[2.2,{walk:1}],[2.9,{x:410,walk:0}],[3.2,{hop:20}]])
    // 第二個笑點：棕熊抱不動黑熊，兩隻一起往後倒（4.55～5.45），倒在地上踢腳，再爬起來
    const Rb=track(t,{...E8.R},[[0,{}],[3.4,{aL:110,eL:0,aR:110,eR:0}],[3.9,{sq:.86,aL:70,eL:-110,aR:70,eR:-110}],[4.1,{sq:1}],[4.35,{lean:-10}],[4.55,{lean:14,x:232}],
      [4.85,{r:-78,x:214,y:438,lean:0,lL:40,lR:-20}],[5.0,{r:-70,lL:-20,lR:40}],[5.15,{r:-78,lL:40,lR:-20}],[5.3,{lL:4,lR:4}],[5.45,{r:0,x:220,y:405,hop:14}],[5.6,{...E8.R}],[8,{}]])
    const jmp=k(3.3,.6)
    if(t>=3.3&&t<5.5){
      if(jmp<1){const [x,y]=toss(jmp,[410,405],[220,330],120);Kb={...Kb,x,y,hop:0,walk:0,aL:150,eL:20,aR:150,eR:20}}
      else{
        // 黑熊抱在棕熊懷裡：跟著棕熊的身體一起轉
        const a=Rb.r*R, cx=Rb.x+75*sin(a), cy=Rb.y-80-Rb.hop-75*cos(a)
        Kb={...Kb,x:cx+4*sin(t*30),y:cy+80,r:Rb.r+6*sin(t*20),aL:60,eL:-120,aR:60,eR:-120,walk:0}
      }
    }else if(t>=5.5){
      Kb=track(t,{...Kb,x:220,y:330,r:0},[[5.5,{}],[5.85,{x:260,y:405,sq:.85}],[6.0,{sq:1,walk:1}],[6.6,{x:330,walk:0}],[6.8,{aR:150,eR:150}],[7.1,{aR:140,eR:120}],[7.4,{aR:150,eR:150}],[7.6,{...E8.K}],[8,{}]])
      if(t<5.85){const g=k(5.5,.35);Kb.y=lerp(330,405,g)-50*sin(PI*g)}
    }
    Kb.dark=dark
    // 月公公被太陽壓得一節一節矮下去，帽子被燙得冒煙、彈起來轉一圈；5.5 秒彈回來把太陽彈下去
    const MK:[number,Partial<MP>][]=[[0,{}],[3.5,{look:-8,lookY:-10}],[3.65,{sq:.8,aL:150,eL:20,aR:150,eR:20}],[3.85,{sq:1}],[4.0,{sq:.86,lean:-8,lL:30}],[4.12,{sq:.9}],
      [4.3,{sq:.74,lean:8,lR:30,lL:4}],[4.42,{sq:.78}],[4.6,{sq:.62,lean:-6,lR:4,lL:30}],[4.72,{sq:.66}],[4.9,{sq:.55,lean:0,lL:4}],[5.3,{sq:.55}],[5.5,{sq:1.2}],[5.7,{sq:.95}],[6.0,{...MAK,sq:1,look:-6,lookY:0}],[8,{}]]
    const M=track(t,{...E8.M},MK)
    const M55=track(5.5,{...E8.M},MK)
    if(t>3.65&&t<5.6){const g=clamp((t-4.95)/.45);M.capY=14-110*sin(PI*g);M.capR=360*g}
    let S=track(t,{...E8.S},[[0,{}],[1.0,{look:-10}],[2.0,{shiver:.5}],[2.6,{shiver:1,lean:10}],[2.95,{}],[3.05,{sq:.85,y:410,lean:0}],
      [3.2,{y:300,x:520,sq:1.15,bristle:1.3,...UP}],[3.45,{y:225,x:600}],[3.65,{x:640,y:240,sq:.85}],[3.8,{sq:1,shiver:1,...HUGME,bristle:.8}],
      [5.5,{}],[5.95,{x:470,y:405,sq:.85}],[6.15,{sq:1,bristle:0,shiver:.4}],[6.6,{...CROSS}],[8,{}]])
    if(t>3.65&&t<5.5){const [hx,hy]=moonHead(M);S={...S,x:hx,y:hy-38,lean:M.lean}}
    else if(t>=5.5&&t<5.95){const [hx,hy]=moonHead(M55);const g=k(5.5,.45);S={...S,x:lerp(hx,470,g),y:lerp(hy-38,405,g)-150*sin(PI*g)}}
    const SF=sf(pick(t,[[0,'wavy'],[2.0,'chatter'],[3.05,'scream'],[3.8,'chatter'],[5.95,'frown'],[6.6,'pout']] as [number,SFace][]),
      pick(t,[[0,'open'],[2.0,'wide'],[3.8,'squeeze'],[5.95,'open']] as [number,SEye][]))
    if(t>3.05&&t<3.6)S.jaw=1
    const MF=mf(pick(t,[[0,'smile'],[3.5,'o'],[3.65,'strain'],[4.0,'shock'],[5.5,'o'],[6.0,'smile']] as [number,MFace][]),pick(t,[[0,'open'],[3.65,'squeeze'],[4.0,'dizzy'],[5.5,'open']] as [number,MEye][]))
    const B=track(t,{...E8.B},[[0,{}],[3.05,{hop:34,nod:0,ear:-24,pilY:-90}],[3.3,{hop:0,pilY:-60}],[3.7,{ear:0}],[4.6,{nod:.5}]])
    return {dusk:.35,lamp:1,S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[3.05,'o'],[3.8,'frown']] as [number,BFace][]),BE:pick(t,[[0,'half'],[3.05,'wide'],[3.8,'half']] as [number,BEye][]),
      back:<><Cloud x={690} y={80} t={t} sleep={1}/><Bear B={Rb} face={pick(t,[[0,'smile'],[3.9,'shock'],[4.4,'strain'],[4.75,'scream'],[5.0,'shock'],[5.6,'smile']] as [number,RFace][])} eyes={pick(t,[[0,'open'],[3.9,'wide'],[4.4,'squeeze'],[4.75,'wide'],[5.6,'open']] as [number,REye][])} t={t}/></>,
      mid:<Bear B={Kb} black face={pick(t,[[0,'grin'],[3.1,'scream'],[3.9,'shock'],[5.85,'smile']] as [number,RFace][])} eyes={pick(t,[[0,'open'],[3.1,'wide'],[5.85,'happy'],[7.6,'open']] as [number,REye][])} t={t}/>,
      front:<>{t>3.9&&t<5.5&&<Bear B={Rb} part="arms" face="smile" eyes="open" t={t}/>}
        {t>3.05&&t<3.6&&<text x={500} y={210} fontSize={60} fontWeight="bold" textAnchor="middle" fill="#fff" stroke={ink} strokeWidth="5" paintOrder="stroke">！！</text>}
        {t>4.0&&t<4.9&&seq(3).map(i=>{const [hx,hy]=moonHead(M);return <Spark key={'s'+i} x={hx+70*cos(t*7+i*2.1)} y={hy+20+14*sin(t*7+i*2.1)} s={.6} r={t*200}/>})}
        {t>4.7&&t<5.6&&seq(4).map(i=>{const [hx,hy]=moonHead(M);const f=((t*1.8+i/4)%1);return <Puff key={'m'+i} x={hx+20+30*sin(i*2+t*3)} y={hy-40-90*f} k={.3+.5*f} s={.5} color="#d9d4e6" edge="#9a93b0"/>})}
        <Pop x={150} y={395} k={k(4.85,.4)} color="#fff"/>{dusts(t,[4.85,5.5],i=>i?470:170,405)}</>}
  }
  case 'yawn':{
    // 太陽打一個超大的哈欠，光慢慢垂下來、變暗，天跟著黑了。棕熊牽他進洞、抱上床、蓋被子，自己坐在床邊睡著；
    // 小兔終於倒在枕頭上睡著；月公公開心地跳舞，然後蹲下來準備上天
    const S0y=track(t,{...E9.S},[[0,{}],[.2,{jaw:1,...UP,sq:1.12,y:396}],[1.0,{jaw:1}],[1.2,{jaw:0,sq:1,y:405,aL:20,eL:-30,aR:20,eR:-30,droop:.7,dim:.6,glow:.5}],
      [1.4,{x:495,hr:20,hy:8}],[1.6,{hr:0,hy:0}],[1.9,{x:510}],[2.1,{hr:-20,hy:8}],[2.3,{hr:0,hy:0}],[2.6,{x:515,y:380}],[3.0,{...BEDDED}],[8,{}]])
    // 蓋好被子以後：太陽一打呼被子整張鼓起來（3.85、5.5）；棕熊踮腳去幫他脫鞋，被腳燙到跳起來、甩手跑回來坐好；
    // 黑熊坐著睡，往棕熊身上倒，被棕熊推回去
    const snore=Math.max(sin(PI*k(3.8,.55)),sin(PI*k(5.45,.55)))
    const S=t>3.4?{...S0y,ray:.85+.45*breathe(t)+.6*snore,sq:.96+.06*breathe(t),bristle:.6*snore}:S0y
    const SF=sf(pick(t,[[0,'smile'],[.2,'yawn'],[1.2,'smile'],[3.0,'smile'],[3.4,'sleep']] as [number,SFace][]),pick(t,[[0,'half'],[.2,'shut'],[1.2,'half'],[1.6,'shut'],[1.7,'half'],[2.1,'shut'],[2.3,'half'],[3.0,'shut']] as [number,SEye][]))
    if(t>3.4)S.jaw=Math.max(breathe(t),snore)
    const TIP={aL:120,eL:70,aR:120,eR:70}
    const Rb=track(t,{...E9.R},[[0,{}],[1.3,{aR:60,eR:-40}],[1.4,{walk:1}],[2.5,{x:430,walk:0}],[2.7,{aL:60,eL:-60,aR:60,eR:-60}],[3.0,{aL:110,eL:-40,aR:110,eR:-40,lean:16}],[3.3,{lean:0,aL:16,eL:-16,aR:16,eR:-16}],
      [3.5,{aR:120,eR:20}],[3.75,{aR:16,eR:-16}],[3.95,{hop:16,x:438,lean:-8,...TIP}],[4.1,{hop:0}],[4.25,{hop:16,x:452,lean:8}],[4.4,{hop:0,lean:22,aR:60,eR:-10}],[4.62,{lean:26}],
      [4.8,{hop:60,lean:-6,aR:165,eR:10,aL:40,eL:-60}],[5.0,{hop:0,x:430}],[5.12,{hop:26,x:415,aR:150,eR:60}],[5.25,{hop:0,aR:165,eR:10}],[5.38,{hop:22,x:398}],[5.5,{hop:0,x:395,lean:0,aL:16,eL:-16,aR:16,eR:-16}],
      [5.7,{sit:1,hr:-8}],[5.82,{lean:-12}],[5.98,{lean:6,aL:100,eL:0}],[6.2,{lean:0,hr:14,aL:16,eL:-16}]])
    const Kb=track(t,{...E9.K},[[0,{}],[5.5,{}],[5.8,{r:30,x:302}],[5.98,{r:-8,x:268}],[6.1,{r:0,x:270}],[6.2,{}]])
    const foot=spt(S,20,SUN_HIP+36)
    // 踮腳去脫鞋那一段，棕熊畫在床和被子前面才看得到
    const tiptoe=t>3.85&&t<5.45
    const brown=<Bear B={Rb} face={pick(t,[[0,'smile'],[3.95,'grin'],[4.8,'scream'],[5.5,'frown'],[5.7,'sleep'],[5.8,'o'],[6.0,'sleep']] as [number,RFace][])} eyes={pick(t,[[0,'half'],[3.95,'happy'],[4.8,'wide'],[5.5,'half'],[5.7,'shut'],[5.8,'wide'],[6.0,'shut']] as [number,REye][])} t={t}/>
    const M=track(t,{...E9.M},[[0,{}],[.4,{aL:100,eL:-100,aR:100,eR:-100}],[.55,{aL:70,eL:-60,aR:70,eR:-60}],[.7,{aL:100,eL:-100,aR:100,eR:-100}],[.85,{aL:70,eL:-60,aR:70,eR:-60}],[1.0,{...MAK}],
      [2.6,{x:660,lL:20,kL:-30}],[3.0,{x:690,lL:4,kL:-4}],[3.3,{x:700}],[3.8,{...UP,hop:20}],[4.0,{hop:0,lean:-14}],[4.2,{hop:20,lean:14}],[4.4,{hop:0,lean:-14}],[4.6,{hop:20,lean:0}],[4.8,{hop:0}],
      [5.4,{sq:.85,aL:30,eL:-30,aR:30,eR:-30,lookY:-10}],[6.2,{}]])
    const MF=mf(pick(t,[[0,'smile'],[.4,'grin'],[1.0,'smile'],[3.8,'grin'],[5.4,'grin']] as [number,MFace][]),pick(t,[[0,'half'],[.4,'happy'],[1.0,'open'],[3.8,'happy'],[5.4,'open']] as [number,MEye][]))
    const B=track(t,{...E9.B},[[0,{}],[.4,{jaw:1,nod:0}],[1.0,{jaw:0}],[2.2,{r:-75,y:410,nod:0,pilY:0}],[6.2,{}]])
    const blanket=e(3.3,.45)
    return {dusk:lerp(.35,.9,e(.6,3.4)),lamp:1,S,SF,M,MF,B,BF:pick(t,[[0,'flat'],[.4,'yawn'],[1.0,'flat'],[2.2,'sleep']] as [number,BFace][]),BE:pick(t,[[0,'half'],[.4,'shut'],[1.0,'half'],[2.2,'shut']] as [number,BEye][]),blanket,
      quilt:snore,
      back:<><Cloud x={690} y={80} t={t} sleep={1}/><Bear B={Kb} black face="sleep" eyes="shut" t={t}/>
        {!tiptoe&&brown}</>,
      front:<>{t>3.6&&<Zzz x={600} y={300} t={t}/>}{t>2.6&&<Zzz x={120} y={330} t={t} s={.7} ph={.3}/>}{t>5.7&&<Zzz x={420} y={230} t={t} s={.8} ph={.6}/>}<Zzz x={300} y={250} t={t} s={.7} ph={.1}/>
        {tiptoe&&brown}<Pop x={foot[0]} y={foot[1]} k={k(4.68,.4)} color="#ff8a2a"/><Pop x={290} y={300} k={k(5.8,.35)} color="#fff"/>
        {t>4.75&&t<5.6&&seq(3).map(i=>{const f=((t*2.5+i/3)%1);return <Puff key={'h'+i} x={Rb.x+40+10*sin(i*3)} y={405-Rb.hop-215-60*f} k={.3+.5*f} s={.4} color="#eee" edge="#aaa"/>})}</>}
  }
  case 'up':{
    // 月公公終於上天：一蹬腳飄起來、拍手、把睡著的雲頂開、翻一個跟斗，亮起來；揮手說晚安、噓——太陽在洞裡打呼，光一伸一縮
    // 月公公亮起來以後：在天上伸大懶腰把睡帽甩飛又接住（3.3～4.35）；太陽一打呼就吹出一陣風，把月公公吹得晃（4.4、4.9）；
    // 星星一顆一顆圍過來；月公公噓一聲，自己卻打了個大哈欠（5.2～5.85），星星散回去
    const gusts=[4.35,4.85], gk=gusts.map(a=>k(a,.6))
    const snoreUp=Math.max(...gusts.map(a=>sin(PI*k(a-.15,.4))))
    const S={...E10.S,ray:.85+.45*breathe(t)+.6*snoreUp,sq:.96+.06*breathe(t),jaw:Math.max(breathe(t),snoreUp),bristle:.5*snoreUp}
    const M=track(t,{...E10.M},[[0,{}],[.3,{hop:40,sq:1.1,...UP}],[.8,{hop:110,x:680}],[1.2,{aL:120,eL:60,aR:120,eR:60}],[1.4,{hop:150,x:665,aL:160,eL:0,aR:160,eR:0}],[1.6,{aL:120,eL:60,aR:120,eR:60}],
      [1.8,{hop:160,aL:160,eL:0,aR:160,eR:0}],[2.0,{hop:150,x:655}],[2.4,{r:0}],[3.0,{r:360}],[3.1,{glow:1,sq:1.1}],[3.3,{sq:1}],
      [3.55,{...UP,sq:1.16,lean:-12}],[3.75,{sq:1.16,lean:12}],[3.95,{sq:.92,lean:0,aL:60,eL:0,aR:60,eR:0}],[4.15,{aL:150,eL:30,aR:150,eR:30,sq:1}],[4.35,{aL:60,eL:0,aR:60,eR:0}],
      [4.55,{lean:22,x:675,sq:.95}],[4.8,{lean:-6,x:658,sq:1}],[5.05,{lean:26,x:680,sq:.95}],[5.25,{lean:0,x:650,sq:1,aR:150,eR:150}],
      [5.4,{jaw:1,...UP,sq:1.14,hop:166}],[5.7,{jaw:1,sq:1.16}],[5.85,{jaw:0,sq:1,hop:150,aL:60,eL:0,aR:60,eR:0}],[6.2,{}]])
    M.lookY=t<3.1?-10:6; M.look=t<3.1?0:-8
    // 睡帽：伸懶腰時甩飛、轉一圈，4.2 秒落回頭上
    if(t>3.6&&t<4.2){const g=(t-3.6)/.6;M.capY=-150*sin(PI*g);M.capX=-30*g;M.capR=360*g}
    const MF=mf(pick(t,[[0,'grin'],[2.4,'laugh'],[3.1,'grin'],[3.55,'yawn'],[3.95,'o'],[4.2,'grin'],[4.5,'o'],[5.25,'whistle'],[5.4,'yawn'],[5.85,'smile']] as [number,MFace][]),
      pick(t,[[0,'happy'],[3.1,'open'],[3.55,'shut'],[3.95,'wide'],[4.2,'happy'],[4.5,'squeeze'],[5.25,'happy'],[5.4,'shut'],[5.85,'happy']] as [number,MEye][]))
    const [mhx,mhy]=moonHead(M)
    const ring=Math.min(k(4.4,.7),1-k(5.85,.35))
    const cx=lerp(690,960,e(1.75,1.2))
    return {dusk:lerp(.9,1,t/6.2),lamp:1,S,SF:sf('sleep','shut'),M,MF,B:E10.B,BF:'sleep',BE:'shut',blanket:1,
      back:<><Cloud x={cx} y={80-10*span(1.75,3,.3)} t={t} sleep={t>1.75&&t<2.6?0:1} mad={t>1.75&&t<2.6?.4:0}/><Bear B={E10.K} black face="sleep" eyes="shut" t={t}/><Bear B={E10.R} face="sleep" eyes="shut" t={t}/></>,
      front:<><Pop x={672} y={110} k={k(1.75,.4)} color="#fff"/><Zzz x={600} y={300} t={t}/><Zzz x={120} y={330} t={t} s={.7} ph={.3}/><Zzz x={420} y={230} t={t} s={.8} ph={.6}/><Zzz x={300} y={250} t={t} s={.7} ph={.1}/>
        {gk.map((g,j)=>g>0&&g<1&&seq(4).map(i=>{const h=clamp(g*1.3-i*.1);return h>0&&h<1&&<Puff key={'g'+j+i} x={lerp(575,mhx-40,h)} y={lerp(300,mhy+20,h)-30*sin(PI*h)+i*10} k={.4+.4*h} s={.45} color="#fff6d6" edge="#e0c9a0"/>}))}
        {ring>0&&seq(6).map(i=>{const a=i*60*R+t*1.2, far=[[100,40],[760,60],[420,30],[780,200],[240,120],[520,90]][i];const rx=mhx+110*cos(a), ry=mhy-10+80*sin(a);
          return <StarDot key={'r'+i} x={lerp(far[0],rx,ring)} y={lerp(far[1],ry,ring)} s={2} k={Math.min(1,ring*2)}/>})}</>}
  }
  default:return sceneE(page,c,t)
  }
}

// 三個結局：太陽在床上做夢，頭上冒出夢的泡泡；夢到什麼，身體就跟著做什麼
const BUBBLE:P2=[360,112]
function sceneE(page:string,c:string,t:number):Out{
  const {ease:e,k,span}=timing(t)
  const snore=(S:SP)=>({...S,ray:.85+.35*breathe(t),sq:.97+.05*breathe(t)})
  const base=(S:SP,SF:SF,M:MP,MF:MF,inside:ReactNode,more:Partial<Out>):Out=>{
    const z=e(7.0,.45)
    // 躺在床上做夢的時候頭一直左右蹭、月公公在天上跟著搖，開頭和等部件的那幾秒也有動作
    if(S.r>60)S={...S,hr:S.hr+10*sin(t*5)*(1-.6*z)}
    if(t<3.4)M={...M,lean:M.lean+12*sin(t*3.6)}
    const [fx,fy]=sunFace(S)
    return {dusk:1,lamp:1,S,SF,M,MF,B:E11.B,BF:'sleep',BE:'shut',blanket:1,zoom:1+.35*z,zx:575,zy:330,...more,
      top:<>{more.top}<Dream from={[fx,fy-60]} at={BUBBLE} k={e(.2,1)} t={t}>{inside}</Dream></>}
  }
  const sleepers=(R:RP=E11.R,rf:RFace='sleep',re:REye='shut',K:RP=E11.K,kNode?:ReactNode)=><><Bear B={K} black face="sleep" eyes="shut" t={t}/>{kNode}<Bear B={R} face={rf} eyes={re} t={t}/></>
  const zz=<><Zzz x={120} y={330} t={t} s={.7} ph={.3}/><Zzz x={300} y={250} t={t} s={.7} ph={.1}/></>
  switch(page+(c?':'+c:'')){
  case 'dream:餅':{
    // 夢裡一個大餅，小太陽一口咬下去。床上的太陽跟著咂嘴、流口水，夢遊爬上山頂，張大嘴——咬了月公公一口！
    // 月公公變成彎彎的月亮，摸著缺的地方；太陽嚼一嚼打一個嗝，噴月公公一臉餅屑，走回床上抱著熊……不對，抱著枕頭睡回去
    const walk=t>2.95&&t<6.7
    let S=snore(E11.S)
    if(walk)S=track(t,{...E11.S,ray:1},[[2.95,{}],[3.3,{x:520,y:405,r:0,hr:0,aL:120,eL:-10,aR:120,eR:-10,droop:.4}],[3.5,{x:500,lL:30,kL:-40}],[3.7,{x:480,y:360,lL:4,kL:-4,lR:30,kR:-40}],
      [3.9,{x:476,y:318,lR:4,kR:-4,lL:30,kL:-40}],[4.1,{x:494,y:280,lL:4,kL:-4,lR:30,kR:-40}],[4.3,{x:520,y:250,lR:4,kR:-4,lean:10}],[4.45,{lean:26,jaw:1}],[4.55,{lean:34,jaw:0,x:530}],
      [4.75,{lean:4,x:520}],[5.3,{lean:-6}],[5.45,{lean:14,jaw:1,sq:1.08}],[5.6,{lean:0,jaw:0,sq:1}],[5.8,{x:500,y:300}],[6.0,{x:490,y:350}],[6.2,{x:500,y:405}],[6.4,{x:530}],[6.7,{...E11.S}]])
    const SF=sf(pick(t,[[0,'sleep'],[1.9,'chew'],[2.95,'open'],[4.55,'chew'],[5.45,'open'],[5.6,'chew'],[6.7,'chew'],[7.1,'open'],[7.3,'smile']] as [number,SFace][]),'shut')
    if(t>1.9&&t<2.95)S.jaw=.3
    S.crumb=e(4.6,.3)
    const M=track(t,{...E11.M},[[0,{}],[3.5,{look:-8,lookY:6}],[4.0,{x:625}],[4.3,{x:622}],[4.55,{hop:178,sq:.8,bite:1}],[4.78,{hop:236,sq:1.16,aL:165,eL:20,aR:165,eR:20,lean:-10}],[4.98,{hop:158,sq:.88,lean:0}],[5.12,{sq:1,aL:70,eL:-150,aR:60,eR:0,tear:1}],[5.2,{look:-10,lookY:4}],
      [5.45,{sq:.9}],[5.6,{sq:1}],[5.9,{x:650,hop:150,tear:0}],[6.1,{lean:-10}],[6.35,{lean:10}],[6.6,{lean:0,...UP}],[7.0,{aL:70,eL:-150,aR:60,eR:0}],[8,{}]])
    if(t<4.55)M.bite=0
    const MF=mf(pick(t,[[0,'smile'],[3.5,'o'],[4.55,'shock'],[5.45,'cough'],[5.9,'frown'],[6.1,'laugh']] as [number,MFace][]),pick(t,[[0,'happy'],[3.5,'open'],[4.55,'wide'],[5.45,'squeeze'],[5.9,'open'],[6.1,'happy']] as [number,MEye][]))
    const [mx,my]=sunMouth(S)
    const nib=k(1.4,.4)
    const inside=<g>
      <At x={30} y={6} s={1.2} r={8*sin(t*3)}><Cookie/>{nib>=1&&<circle cx={-34} cy={-10} r={16} fill="#fffaf0"/>}</At>
      <At x={-48} y={4} s={.32} r={-10}><Sun S={{...SUN,x:0,y:90,aL:120,eL:-20,aR:120,eR:-20,jaw:nib>0&&nib<1?1:0}} f={sf(nib>0&&nib<.6?'open':'chew','happy')} t={t}/></At>
    </g>
    return base(S,SF,M,MF,inside,{sunBack:false,blanket:walk?0:1,zy:250,
      back:<>{sleepers()}</>,
      front:<>{zz}<Pop x={mx+20} y={my} k={k(4.55,.4)} color="#e0a45a"/>
        {seq(7).map(i=>{const g=k(4.55+.03*i,.8);if(g<=0||g>=1)return null;const p=toss(g,[mx+20,my],[mx-80+30*i,405],60);return <circle key={'c'+i} cx={p[0]} cy={p[1]} r={7} fill="#e0a45a" stroke={ink} strokeWidth="3"/>})}
        {[5.45,5.6,7.15].map((a,i)=><Puff key={'b'+i} x={lerp(mx,600,k(a,.5))} y={my-10} k={k(a,.5)} s={.4} color="#f0c890" edge="#c98a40"/>)}
        {t>7.0&&<Zzz x={600} y={300} t={t}/>}</>})
  }
  case 'dream:球':{
    // 夢裡小太陽踢球。床上的太陽腳一直踢——一腳踢到坐在床邊睡覺的棕熊，熊飛上天，一屁股坐在月公公頭上（還在睡）；
    // 再一腳，被子飛起來，蓋在黑熊頭上變成粉紅色的鬼
    let S=snore(E11.S)
    S=track(t,S,[[0,{}],[2.0,{lL:20,lR:-10}],[2.3,{lL:-10,lR:20}],[2.6,{lL:20,lR:-10}],[2.95,{lL:-30,kL:-60,lR:4}],[3.3,{lL:70,kL:0}],[3.6,{lL:20,kL:-20}],
      [4.8,{lR:-30,kR:-60}],[5.15,{lR:80,kR:0}],[5.5,{lR:30,kR:-20}],[6.4,{lL:60,kL:0,lR:-10,kR:-10}],[8,{}]])
    const kick=k(3.3,1.1)
    let R=E11.R
    const M=track(t,{...E11.M},[[0,{}],[3.3,{look:-10,lookY:8}],[3.9,{hop:120,x:640,...UP}],[4.4,{hop:104,sq:.72,capY:10,capR:-50}],[4.6,{sq:.92,aL:110,eL:80,aR:110,eR:80,capY:-6,capR:-40}],[4.8,{sq:.86,lean:-12}],[5.1,{lean:12}],[5.4,{lean:-10}],[5.7,{lean:10}],[6.0,{lean:-6}],[6.4,{lean:0}],[8,{}]])
    const [hx,hy]=moonHead(M)
    if(t>=3.3){
      if(kick<1){const [x,y]=toss(kick,[395,405],[hx,hy-58],230);R={...R,x,y,r:lerp(0,-360,kick),sit:1,hr:0}}
      else R={...R,x:hx,y:hy-58,r:-360+M.lean,sit:1,hr:14}
    }
    const fly=k(5.15,1.0)
    // 被子蓋到黑熊頭上變成粉紅色的鬼，鬼搖搖晃晃走向小兔，小兔嚇得彈起來又倒回去睡
    const K=track(t,{...E11.K},[[0,{}],[6.2,{}],[6.35,{sit:0,hr:0,hop:10}],[6.5,{hop:0,walk:1,lean:-8}],[6.9,{x:200,walk:0,lean:8}],[7.1,{lean:0}],[8,{}]])
    const [kx,ky]=[K.x,405-180+36*K.sit-K.hop]
    const Bn=track(t,{...E11.B},[[0,{}],[6.6,{}],[6.75,{hop:60,r:-40,ear:-24}],[6.95,{hop:0,r:-75,ear:0}],[8,{}]])
    const SF=sf(pick(t,[[0,'sleep'],[2.95,'grin'],[3.6,'smile'],[5.15,'grin'],[5.6,'smile']] as [number,SFace][]),'shut')
    const MF=mf(pick(t,[[0,'smile'],[3.3,'o'],[4.4,'strain'],[4.6,'o'],[5.4,'grin']] as [number,MFace][]),pick(t,[[0,'happy'],[3.3,'wide'],[4.4,'squeeze'],[4.6,'wide'],[5.4,'happy']] as [number,MEye][]))
    const bx=-30+60*sin(t*2.2), kickIn=abs(sin(t*2.2))>.9
    const inside=<g>
      <At x={-50} y={6} s={.3}><Sun S={{...SUN,x:0,y:90,lR:kickIn?70:4,kR:kickIn?0:-4,aL:120,eL:0,aR:120,eR:0}} f={sf('grin','happy')} t={t}/></At>
      <At x={30+bx*.5} y={10-30*abs(sin(t*2.2))} s={1}><Ball r={t*300}/></At>
    </g>
    const [fx,fy]=sunFace(S)
    const blanketAt:P2|null=t<5.15?null:fly<1?toss(fly,[540,350],[kx,ky],200):[kx,ky]
    const boo=t>6.6&&t<7.0
    return base(S,SF,M,MF,inside,{blanket:t<5.15?1:0,B:Bn,zy:270,BF:boo?'o':'sleep',BE:boo?'wide':'shut',
      back:<>{sleepers(t<3.3?E11.R:{...E11.R,x:-400},'sleep','shut',K)}</>,
      mid:t>=3.3?<Bear B={R} face={t<3.6?'shock':'sleep'} eyes={t<3.6?'wide':'shut'} t={t}/>:null,
      front:<>{zz}<Pop x={445} y={350} k={k(3.3,.4)} color="#ffe14d"/><Pop x={hx} y={hy} k={k(4.4,.4)} color="#fff"/>
        {blanketAt&&<At x={blanketAt[0]} y={blanketAt[1]} r={fly<1?fly*360:K.lean}><path d="M-70 -10Q-60 -60 0 -64Q60 -60 70 -10L74 90Q50 76 30 92Q10 76 -10 92Q-30 76 -50 92Q-66 80 -74 90Z" fill="#ff8fb1" stroke={ink} strokeWidth="5" strokeLinejoin="round" opacity={fly<1?1:.95}/>
          {fly>=1&&sides.map(s=><ellipse key={s} cx={s*22} cy={0} rx={8} ry={11} fill={ink}/>)}</At>}
        {t>4.6&&<Zzz x={hx+60} y={hy-120} t={t} s={.8}/>}{boo&&<text x={150} y={250} fontSize={56} fontWeight="bold" fill="#fff" stroke={ink} strokeWidth="5" paintOrder="stroke">！</text>}<Zzz x={fx+40} y={fy-60} t={t} s={.8} ph={.5}/></>})
  }
  default:{
    // 夢裡一隻蟹揮大鉗子。床上的太陽手變成大鉗子、眼睛長到頭上，閉著眼睛橫著走：夾一下棕熊的鼻子（熊跳起來又睡回去），
    // 橫著走到另一邊、再橫著走回床上，抱著大鉗子睡
    const walk=t>3.4&&t<6.9
    let S=snore(E11.S)
    S.crab=e(2.95,.45)
    if(walk){
      S=track(t,{...E11.S,crab:1,ray:1},[[3.4,{}],[3.7,{x:520,y:405,r:0,hr:0,aL:110,eL:30,aR:110,eR:30,droop:.6}],[3.9,{x:500,lL:40,lR:-10}],[4.1,{x:480,lL:-10,lR:40}],[4.3,{x:492,lL:30,lR:4,aL:100,eL:0}],
        [4.45,{aL:120,eL:30}],[4.7,{x:500,lL:-10,lR:40,aL:110,eL:30}],[4.9,{x:540,lL:40,lR:-10}],[5.1,{x:580,lL:-10,lR:40}],[5.3,{x:620,lL:40,lR:-10}],[5.5,{x:660,lL:-10,lR:40}],
        [5.7,{x:670,lL:4,lR:4,aL:150,eL:0,aR:150,eR:0}],[5.9,{aL:110,eL:30,aR:110,eR:30}],[6.1,{x:640,lL:40,lR:-10}],[6.3,{x:610,lL:-10,lR:40}],[6.5,{x:585,lL:40,lR:-10}],[6.9,{...E11.S,crab:1}]])
      S.y-=8*abs(sin(t*16))*(t>3.8&&t<6.6?1:0)
    }
    // 回到床上還在夢：大鉗子喀嚓喀嚓夾兩下空氣，才抱著鉗子睡好
    const snap=t>7.0&&t<7.45
    if(snap){const g=(t-7.0)/.45;S.aR=40+70*sin(PI*g);S.eR=30+40*sin(2*PI*g)}
    const SF=sf(pick(t,[[0,'sleep'],[2.95,'smile'],[3.7,'grin'],[6.9,'smile'],[7.0,'grin'],[7.45,'smile']] as [number,SFace][]),'shut')
    let R=E11.R
    R=track(t,R,[[0,{}],[4.4,{}],[4.5,{hop:34,sit:0,hr:0,aL:150,eL:20,aR:150,eR:20}],[4.75,{hop:0,sit:.6,aL:16,eL:-16,aR:16,eR:-16}],[5.2,{sit:1,hr:14}],[8,{}]])
    const M=track(t,{...E11.M},[[0,{}],[4.4,{lean:-10}],[4.7,{lean:10}],[5.0,{lean:-10}],[5.3,{lean:10}],[5.6,{lean:0}],[6.4,{aR:150,eR:20}],[6.6,{aR:150,eR:-30}],[6.8,{aR:150,eR:20}],[7.0,{aR:60,eR:0}],[8,{}]])
    const MF=mf(pick(t,[[0,'smile'],[3.7,'o'],[4.4,'laugh'],[5.8,'grin']] as [number,MFace][]),pick(t,[[0,'happy'],[3.7,'wide'],[4.4,'happy']] as [number,MEye][]))
    const inside=<g><At x={30} y={10} s={1.6} r={8*sin(t*4)}><Crab t={t}/></At>
      <At x={-60} y={4} s={.28}><Sun S={{...SUN,x:0,y:90,crab:1,aL:120,eL:30,aR:120,eR:30}} f={sf('grin','happy')} t={t}/></At></g>
    const nose:P2=[R.x+8,405-170]
    return base(S,SF,M,MF,inside,{blanket:walk?0:1,
      // 被夾的那一下棕熊畫在太陽前面，看得到牠跳起來大叫
      sunBack:t>4.3&&t<4.95,
      back:<>{sleepers({...R,x:-400})}</>,
      mid:<Bear B={R} face={t>4.45&&t<4.9?'scream':'sleep'} eyes={t>4.45&&t<4.9?'wide':'shut'} t={t}/>,
      front:<>{zz}<Pop x={nose[0]} y={nose[1]} k={k(4.45,.4)} color="#ff5a3c"/>
        {t>4.45&&t<4.8&&<text x={nose[0]-30} y={nose[1]-60} fontSize={56} fontWeight="bold" fill="#fff" stroke={ink} strokeWidth="5" paintOrder="stroke">！</text>}
        {[7.12,7.32].map((a,i)=>{const [hx,hy]=sunHand(S,1);return <Pop key={'n'+i} x={hx} y={hy} k={k(a,.3)} color="#ff5a3c"/>})}
        {t>7.0&&<Zzz x={600} y={300} t={t}/>}</>})
  }
  }
}

export function SunAwake({page,c,t,pulse,hits}:Shot){
  const s=sceneA(page,c,t)
  const S={...s.S}, F={...s.SF}
  if(abs(S.w)<.5)S.w=S.w<0?-1:1
  // 點畫面：太陽跳一下、光炸開；第三下光像風車一樣轉一圈、吐舌頭
  const big=hits>0&&hits%3===0&&pulse>.01
  S.y-=40*pulse
  S.bristle=Math.max(S.bristle,.8*pulse)
  if(big){S.spin+=360*pulse;F.face='tongue';F.eyes='squeeze'}
  else if(pulse>.3&&hits>0)F.eyes='happy'
  const z=s.zoom??1
  const [fx,fy]=sunFace(S)
  // 太陽踩在山頂上：山頂跟著凹下去
  const dent=abs(S.x-PEAK[0])<50&&S.y>PEAK[1]&&S.y<PEAK[1]+30&&abs(S.r%360)<30?S.y-PEAK[1]:0
  const M=s.M
  const sky=skyAt(s.dusk,mpt(M,0,MOON_C)[1])
  const blanket=s.blanket??0, qp=34*(s.quilt??0)
  const ray=s.ray, legTo=s.longLeg
  const sun=<>
    {ray&&<LongRay from={rayRoot(S,ray.i)} to={ray.to} t={t}/>}
    {legTo&&(()=>{const hip=spt(S,20,SUN_HIP);return <g><path d={`M${hip[0]} ${hip[1]}Q${(hip[0]+legTo[0])/2} ${(hip[1]+legTo[1])/2+20*sin(t*20)} ${legTo[0]} ${legTo[1]}`} stroke={ink} strokeWidth={14*S.s+10} fill="none" strokeLinecap="round"/>
      <path d={`M${hip[0]} ${hip[1]}Q${(hip[0]+legTo[0])/2} ${(hip[1]+legTo[1])/2+20*sin(t*20)} ${legTo[0]} ${legTo[1]}`} stroke={SUNO} strokeWidth={14*S.s} fill="none" strokeLinecap="round"/>
      <At x={legTo[0]} y={legTo[1]} s={S.s} r={-30}><path d="M-6 -4H14Q22 -4 22 4V8H-10V2Q-10 -4 -6 -4Z" fill={SHOE} stroke={ink} strokeWidth="5"/></At></g>})()}
    <Sun S={S} f={F} t={t}/>
  </>
  return <>
    <rect width="800" height="450" fill="#2a3170"/>
    <g transform={`translate(${s.zx??400} ${s.zy??430}) scale(${z}) translate(${-(s.zx??400)} ${-(s.zy??430)})`}>
      <Stage t={t} dusk={s.dusk} dent={dent} lamp={s.lamp}/>
      <Lantern lit={s.lamp??0} t={t} s={s.lampS??1}/>
      {s.back}
      <Bunny B={s.B} face={s.BF} eyes={s.BE} t={t}/>
      {s.sunBack&&sun}
      {!s.moonFront&&<Moon M={M} f={s.MF} t={t} sky={sky}/>}
      {s.mid}
      {!s.sunBack&&sun}
      {blanket>0&&<g opacity={Math.min(1,blanket*2)}><path d={`M${448-6*qp/34} ${402}V${lerp(340,322,blanket)-qp}Q${480} ${lerp(330,300,blanket)-2*qp} ${lerp(490,572,blanket)} ${lerp(340,314,blanket)-qp}Q${lerp(500,598,blanket)+qp/2} ${lerp(360,340,blanket)} ${lerp(502,604,blanket)+6*qp/34} 402Z`}
        fill="#ff8fb1" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
        {seq(3).map(i=><circle key={i} cx={476+i*40*blanket} cy={366-qp} r={6} fill="#fff" opacity=".8"/>)}</g>}
      {s.moonFront&&<Moon M={M} f={s.MF} t={t} sky={sky}/>}
      {s.front}
      {(s.dark??0)>0&&<path d={`M${CAVE.x-CAVE.w} 406V${CAVE.top+50}Q${CAVE.x-CAVE.w} ${CAVE.top} ${CAVE.x} ${CAVE.top}Q${CAVE.x+CAVE.w} ${CAVE.top} ${CAVE.x+CAVE.w} ${CAVE.top+50}V406Z`} fill="#140c22" opacity={.92*(s.dark??0)}/>}
      {s.top}
      {pulse>.01&&!big&&<Spark x={fx+110} y={fy-40-50*pulse} s={1.4*pulse}/>}
      {big&&seq(6).map(i=><Spark key={i} x={fx+(90+80*(1-pulse))*cos(i*60*R)} y={fy+(90+80*(1-pulse))*sin(i*60*R)} s={pulse} r={i*30}/>)}
    </g>
  </>
}

// 給封面用：得意耍賴的太陽
export function SunCover({t=1.3}:{t?:number}){
  const S={...SUN,x:224,y:362,s:1.6,glow:0,lean:-6,hr:-8,aL:150,eL:40,aR:-30,eR:-110,lL:-10,kL:30,lR:14,kR:-8,look:4,brow:.6,bristle:.25}
  return <Sun S={S} f={sf('tongue','sly')} t={t}/>
}

export const reels: Reel[] = [{
  id: 'sunawake', Scene: SunAwake, hero: '太陽', thirdTap: achoo,
  // 部件落在那樣東西上：牛、龜整個字落在牠身上，火字旁落在燈芯，雨字頭落在雲上，木字旁落在棕熊、四點落在黑熊，
  // 夢裡的餅、球、蟹。座標照逐格截圖量過，部件會落在這附近
  spots: { 牛: [330, 300], 龜: [430, 320], 燈: [462, 342], 雷: [640, 150], 棕: [410, 250], 黑: [385, 262], 餅: [405, 135], 球: [372, 100], 蟹: [405, 95] },
}]
