import {useId,type ReactNode} from 'react'
import {At,Pop,timing,ink,sin,cos,abs,PI,sides,seq,type Shot,type Reel} from './ReelKit'
import {achoo} from '../../lib/sfx'
import {track,mix,clamp,R,lerp,toss,rot,smooth,limbEnd,Limb,Puff,Spark,Dizzy,Drop,Ask,Bark,Rumble,Snore,
  Dog,GroundShadow,DOG,HEADS,HS,hk,hf,faces,H,H3,aim,hpt,headOf,noseOf,mouthOf,mouthY,bellyAt,pant,neckCurve,wpt,FUR,FUR2,PINK,
  type DP,type HK,type Faces,type P} from './ThreeBelly'

// 《門後有寶》整本用程式畫的關節動畫。三頭犬直接用《三個頭，一個肚子》的那一隻（同一個元件，長相一模一樣）。
// 三頭犬：左＝愛睡的頭、中＝愛叫的頭（老大）、右＝愛吃的頭；坐在大門左前方看門。
// 小偷：灰紫色的貓，紅眼罩、藍白條紋衣服、背一個布袋。被整的都是他：被打、被坐扁、被噴飛、被口水舔、吃到苦瓜臉變綠。
//   最後三個結局各有一個樣子：四腳著地的馬（背上有馬鞍、頭上戴馬耳朵）、縮成條紋球（臉和眼罩一直露在前面）、包成一顆糖（頭露在上面）。
// 大門：白色大理石的門（兩根柱子、三角形屋頂、兩扇木門）；門後的「寶」是籃子裡的三頭犬寶寶。
// 黑傘：night:黑 撐開以後一直插在三頭犬後面，到結局都在同一個位置（傘面底下是深藍的夜空，掛著星星）。
// 動作寫成「關鍵格」，中間用不會衝過頭的平滑曲線補（跟《三個頭，一個肚子》同一套）。

// ── 小偷（橘貓） ─────────────────────────────────────
const COAT='#756183', COAT2='#534468', CREAM='#fff3dc', NAVY='#34407e', MASK='#c33246', CPINK='#ff8a9c', MOUTH='#8e2646'
const SACK='#c99b5c', SACK2='#9a7038'
// 貓自己的座標：腳底 0、屁股 -34、身體中心 -62、脖子 -92、頭的中心 -122。w 是面向（1 朝右）
export const CAT={x:120,y:410,s:.88,w:1,r:0,hop:0,sq:1,flat:0,run:0,tip:0,crouch:0,sit:0,
  aL:20,eL:0,aR:20,eR:0,lL:0,lR:0,hr:0,look:0,up:0,tail:0,ear:0,reach:1,
  sack:1,maskR:0,green:0,fluff:0,swirl:0,sweat:0,cheek:0,drip:0,
  ball:0,spin:0,wrap:0,horse:0,gal:0,pop:0,tuft:0,wet:0}
export type CP=typeof CAT
type CMouth='smile'|'grin'|'o'|'shock'|'laugh'|'frown'|'strain'|'wavy'|'bleh'|'puff'|'chew'|'kiss'|'shh'
type CEye='open'|'wide'|'shut'|'happy'|'squeeze'|'dizzy'|'sly'|'heart'|'star'
type CF={m:CMouth;e:CEye}
const cf=(m:CMouth,e:CEye):CF=>({m,e})
function cxf(C:CP){
  const sx=C.s*(1+(1-C.sq)*.9)*(1+.9*C.flat), sy=C.s*C.sq*(1-.78*C.flat)
  return {sx,sy,pv:-62*C.s,low:12*C.crouch+24*C.sit}
}
// 貓身上的一點 → 舞台座標（head：頭自己的座標，以頭的中心為原點）
export function cpt(C:CP,lx:number,ly:number,head=false){
  let x=lx,y=ly
  const {sx,sy,pv,low}=cxf(C)
  if(head){const [rx,ry]=rot(lx,ly-30,C.hr);x=rx;y=-92+ry}
  if(head||y<-34)y+=low
  let px=x*sx*C.w, py=y*sy
  ;[px,py]=rot(px,py-pv,C.r);py+=pv
  return [C.x+px,C.y-C.hop+py] as const
}
const handOf=(C:CP,side:number)=>{const e=limbEnd(side*24,-80,side<0?C.aL:C.aR,side<0?C.eL:C.eR,22*C.reach,20*C.reach,side);return cpt(C,e.px,e.py)}
const faceOf=(C:CP)=>cpt(C,6,0,true)
const catMouth=(C:CP)=>cpt(C,7,16,true)
// 把手伸到某一點（side 0 兩隻手、-1 左手、1 右手）；手臂最多拉到平常的 1.3 倍，搆不到就停在半路
function reachTo(C:CP,[tx,ty]:P,k=1,side=0){
  if(k<=0)return C
  const {sx,sy,pv,low}=cxf(C)
  let px=tx-C.x, py=ty-(C.y-C.hop)
  py-=pv;[px,py]=rot(px,py,-C.r);py+=pv
  const lx=px/(sx*C.w), ly=py/sy-low
  const out={...C}
  let len=0
  for(const s of side?[side]:sides){
    const dx=lx-s*24, dy=ly+80
    const a=Math.atan2(s*dx,dy)/R
    len=Math.max(len,Math.hypot(dx,dy))
    if(s<0){out.aL=lerp(C.aL,a,k);out.eL=lerp(C.eL,0,k)}else{out.aR=lerp(C.aR,a,k);out.eR=lerp(C.eR,0,k)}
  }
  out.reach=lerp(C.reach,Math.min(1.3,Math.max(1,len/42)),k)
  return out
}
function CatEye({e,s,look,up,t}:{e:CEye;s:number;look:number;up:number;t:number}){
  const w='#fff'
  if(e==='shut')return <path d="M-8 -1Q0 6 8 -1" fill="none" stroke={w} strokeWidth="4"/>
  if(e==='happy')return <path d="M-8 4Q0 -7 8 4" fill="none" stroke={w} strokeWidth="4"/>
  if(e==='squeeze')return <path d={`M${-8*s} -6L${6*s} 0L${-8*s} 6`} fill="none" stroke={w} strokeWidth="4"/>
  if(e==='dizzy')return <g transform={`rotate(${t*500})`}><path d="M0 0m-7 0a7 7 0 1 0 7 -7a4 4 0 1 0 -3 5" fill="none" stroke={w} strokeWidth="3"/></g>
  if(e==='heart')return <At x={0} y={0} s={1+.15*sin(t*14)}><path d="M0 8C-14 -2 -10 -12 -4 -11Q-1 -10 0 -6Q1 -10 4 -11C10 -12 14 -2 0 8Z" fill="#ff4f7b" stroke="#fff" strokeWidth="2"/></At>
  if(e==='star')return <At x={0} y={0} r={t*90}><path d="M0 -11L3 -3L11 -3L5 2L7 10L0 5L-7 10L-5 2L-11 -3L-3 -3Z" fill="#ffd84a" stroke="#fff" strokeWidth="1.5"/></At>
  if(e==='sly')return <g><path d="M-9 0A9 8 0 0 0 9 0Z" fill={w} stroke="none"/><circle cx={look*.4+3} cy={2} r="3.6" fill={ink} stroke="none"/><path d="M-10 0H10" stroke={w} strokeWidth="3"/></g>
  if(e==='wide')return <g><circle r="11.5" fill={w} stroke="none"/><circle cx={look*.4} cy={-up*.4} r="3.8" fill={ink} stroke="none"/></g>
  return <g><ellipse rx="9" ry="9.5" fill={w} stroke="none"/><circle cx={look*.45} cy={1-up*.45} r="5.2" fill={ink} stroke="none"/><circle cx={look*.45-2} cy={-2-up*.45} r="1.8" fill={w} stroke="none"/></g>
}
function CatMouth({m,t}:{m:CMouth;t:number}){
  if(m==='grin')return <g><path d="M-15 0Q0 18 15 0Z" fill={MOUTH} strokeWidth="4"/><path d="M-11 1H11V5H-11Z" fill="#fff" strokeWidth="2.5"/></g>
  if(m==='o')return <ellipse cy="6" rx="5" ry="6" fill={MOUTH} strokeWidth="3.5"/>
  if(m==='shock')return <ellipse cy="9" rx="9" ry="12" fill={MOUTH} strokeWidth="4"/>
  if(m==='laugh')return <g><path d={`M-14 0Q0 ${24+4*abs(sin(t*14))} 14 0Z`} fill={MOUTH} strokeWidth="4"/><ellipse cy="11" rx="7" ry="4" fill="#ff7b95" stroke="none"/></g>
  if(m==='frown')return <path d="M-9 9Q0 1 9 9" fill="none" strokeWidth="4"/>
  if(m==='strain')return <g><path d="M-13 2H13V10H-13Z" fill="#fff" strokeWidth="3.5"/><path d="M-4 2V10M5 2V10" strokeWidth="2.5"/></g>
  if(m==='wavy')return <path d={`M-13 6Q-8 ${2+3*sin(t*30)} -3 6T7 6T15 6`} fill="none" strokeWidth="4"/>
  if(m==='bleh')return <g><path d="M-11 2Q0 10 11 2" fill={MOUTH} strokeWidth="4"/><path d={`M-6 4Q-8 ${22+3*sin(t*20)} 1 ${23+3*sin(t*20)}Q9 22 6 4Z`} fill="#ff8fa8" strokeWidth="3.5"/></g>
  if(m==='puff')return <g>{sides.map(s=><circle key={s} cx={s*24} cy={2} r={11} fill={COAT} strokeWidth="3.5"/>)}<circle cy="5" r="3.5" fill={MOUTH} strokeWidth="3"/></g>
  if(m==='chew'){const c=abs(sin(t*13));return <path d={`M-9 ${3+3*c}Q0 ${10-4*c} 9 ${3+3*c}`} fill="none" strokeWidth="4"/>}
  if(m==='kiss')return <path d="M-3 0Q4 2 1 5Q5 8 -2 10" fill="none" strokeWidth="3.5"/>
  if(m==='shh')return <ellipse cy="5" rx="4" ry="3" fill={MOUTH} strokeWidth="3"/>
  return <path d="M-10 2Q-5 9 0 3Q5 9 10 2" fill="none" strokeWidth="4"/>
}
// 頭（自己的座標：中心 0,0；臉朝 +x 偏一點）
function CatHead({C,f,t,horse=0}:{C:CP;f:CF;t:number;horse?:number}){
  const face=mix(COAT,'#7fc94a',C.green)
  const fx=6
  return <g stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    {horse>0&&<g>{sides.map(s=><At key={'h'+s} x={s*16-4} y={-30} r={s*24+6*sin(t*14+s)} s={horse}>
      <path d="M-9 4Q-12 -26 0 -44Q12 -26 9 4Z" fill="#9b6236" strokeWidth="5"/><path d="M-4 0Q-5 -20 0 -32Q5 -20 4 0Z" fill="#f0a3a8" stroke="none"/></At>)}
      <path d="M-40 -18H40" stroke="#e8453c" strokeWidth="7" opacity={horse}/></g>}
    {sides.map(s=><At key={s} x={s*30} y={-26} r={s*(10-18*C.ear)+3*sin(t*5+s)}>
      <path d="M-16 6L-1 -34L17 4Z" fill={face} strokeWidth="5"/><path d="M-8 2L-1 -21L9 2Z" fill={CPINK} stroke="none"/></At>)}
    {C.tuft>0&&<At x={4} y={-30} s={C.tuft} r={-6+10*sin(t*13)*Math.min(1,C.tuft)}>
      <path d="M-15 6C-20 -26 -8 -56 14 -70C30 -78 34 -56 20 -50C10 -46 8 -58 16 -60C2 -48 -2 -24 13 6Z" fill={face} strokeWidth="5"/>
      <path d="M-5 0C-8 -22 0 -42 10 -54" fill="none" stroke={COAT2} strokeWidth="3.5"/></At>}
    {C.fluff>0&&<At x={2} y={-34} s={.3+.8*C.fluff} r={6*sin(t*12)}><path d="M-24 10L-22 -16L-10 2L-4 -28L4 0L14 -22L18 2L28 -10L24 10Z" fill={face} strokeWidth="5"/></At>}
    <ellipse rx="48" ry="40" fill={face} strokeWidth="5.5"/>
    {sides.map(s=><path key={'c'+s} d={`M${s*44} 2L${s*56} 8L${s*45} 15L${s*54} 21L${s*40} 25`} fill={face} strokeWidth="4.5"/>)}
    {C.swirl>0&&<At x={4} y={-30} s={C.swirl}><circle r="17" fill="#fff" strokeWidth="4"/>
      <path d={`M0 0m-2 0a2 2 0 1 1 4 1a6 6 0 1 1 -9 -4a10 10 0 1 1 14 10`} fill="none" stroke="#ff5f96" strokeWidth="5"/></At>}
    <ellipse cx={fx} cy={14} rx="21" ry="14" fill={CREAM} stroke="none"/>
    {sides.map(s=><ellipse key={'b'+s} cx={fx+s*30} cy={12} rx="8" ry="5" fill="#ff7d8f" stroke="none" opacity={.4+.5*C.cheek}/>)}
    <g transform={`rotate(${C.maskR} 0 -12)`}>
      {seq(2).map(i=><path key={i} d={`M-46 ${-16+i*6}Q-62 ${-20+i*10} ${-72+4*sin(t*9+i)} ${-12+i*14+6*sin(t*7+i)}`} fill="none" stroke={MASK} strokeWidth="6"/>)}
      <path d="M-49 -26Q-21 -37 0 -25Q22 -37 49 -26L47 -4Q26 7 0 -3Q-26 7 -47 -4Z" fill={MASK} strokeWidth="4"/>
      {sides.map(s=><g key={s} transform={`translate(${fx+s*17} ${-13-6*C.pop})${C.pop>0?` scale(${1+.45*C.pop})`:''}`}><CatEye e={f.e} s={s} look={C.look} up={C.up} t={t}/></g>)}
    </g>
    <path d={`M${fx-6} 1H${fx+7}L${fx+1} 8Z`} fill={CPINK} strokeWidth="3"/>
    <g transform={`translate(${fx+1} 10)`} strokeWidth="4"><CatMouth m={f.m} t={t}/></g>
    {sides.map(s=><path key={'w'+s} d={`M${fx+s*20} 12l${s*28} -6M${fx+s*20} 17l${s*28} 5`} fill="none" strokeWidth="2.5"/>)}
    {C.sweat>0&&seq(2).map(i=>{const g=(t*1.6+i*.5)%1;return <Drop key={i} x={(i?52:-50)+(i?6:-6)*g} y={-30+30*g} s={C.sweat*(1-.4*g)}/>})}
  </g>
}
// 尾巴：從屁股後面往上翹，一節一節深色的環
function CatTail({C,t}:{C:CP;t:number}){
  const sw=10*sin(t*4)
  const d=`M-16 -44C-52 -42 ${-66+C.tail*.3} ${-66+sw} ${-50+C.tail} ${-104+sw*.6}`
  return <g fill="none"><path d={d} stroke={ink} strokeWidth="21"/><path d={d} stroke={C.green>0?mix(COAT,'#7fc94a',C.green):COAT} strokeWidth="12"/>
    <path d={d} stroke={C.green>0?mix(COAT2,'#4f9a32',C.green):COAT2} strokeWidth="12" strokeDasharray="10 14" strokeDashoffset="-30"/></g>
}
function Sack({open=0,wet=0}:{open?:number;wet?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d={`M-28 20Q-34 -14 -12 -24L${-8-8*open} ${-32-4*open}Q0 ${-38-2*open} ${8+8*open} ${-32-4*open}L12 -24Q34 -14 28 20Q0 32 -28 20Z`} fill={wet>0?mix(SACK,'#6f86a8',wet*.7):SACK}/>
    {wet>0&&<path d="M-20 -6Q-6 2 4 -8Q14 -16 22 -4Q20 10 6 8Q-10 14 -20 -6Z" fill="#9fd6ff" stroke="none" opacity={.75*wet}/>}
    {open>0&&<ellipse cy={-33-3*open} rx={14*open} ry={5*open} fill="#5a3d22" strokeWidth="3.5"/>}
    <path d="M-10 -23Q0 -19 10 -23" fill="none" stroke={SACK2} strokeWidth="4" opacity={1-open}/>
    <path d="M6 0h12v12h-12Z" fill="#e2c08a" strokeWidth="3" transform="rotate(10)"/>
  </g>
}
// 縮成球：條紋球轉（spin），臉和眼罩一直露在前面
function BallCat({C,f,t}:{C:CP;f:CF;t:number}){
  const clip=useId()
  const r=58
  return <At x={C.x} y={C.y-C.hop-r*C.s*C.sq} s={C.s}><g stroke={ink} strokeLinecap="round" strokeLinejoin="round" transform={`scale(${1+(1-C.sq)*.8} ${C.sq})`}>
    <path d={`M${-r+6} 20Q${-r-30} 0 ${-r-14} ${-34+8*sin(t*6)}`} fill="none" stroke={ink} strokeWidth="20"/>
    <path d={`M${-r+6} 20Q${-r-30} 0 ${-r-14} ${-34+8*sin(t*6)}`} fill="none" stroke={COAT} strokeWidth="11"/>
    <defs><clipPath id={clip}><circle r={r}/></clipPath></defs>
    <circle r={r+9} fill="#fff" stroke="none"/>
    <circle r={r} fill="#fff"/>
    <g clipPath={`url(#${clip})`} transform={`rotate(${C.spin})`}>{[-3,-2,-1,0,1,2,3].map(i=><rect key={i} x={-r-4} y={i*20-5} width={2*r+8} height="10" fill={NAVY} stroke="none"/>)}</g>
    <circle r={r} fill="none" strokeWidth="5.5"/>
    {sides.map(s=><ellipse key={s} cx={s*30} cy={r-6} rx="13" ry="8" fill={CREAM} strokeWidth="4"/>)}
    <g transform={`rotate(${C.r}) translate(0 -6) scale(.78)`}><CatHead C={C} f={f} t={t}/></g>
  </g></At>
}
// 四腳著地當馬：側面，背上有馬鞍、頭上戴馬耳朵
function HorseCat({C,f,t}:{C:CP;f:CF;t:number}){
  const ph=t*15
  const legs=([[-40,0,1],[-30,PI,0],[36,PI*.5,1],[46,PI*1.5,0]] as const).map(([x,p,back],i)=>{
    const a=C.gal*34*sin(ph+p)+(x<0?-1:1)*80*C.flat
    return <Limb key={i} x={x} y={-44} a={a} e={-C.gal*30*Math.max(0,sin(ph+p+1))*(1-C.flat)} l1={20} l2={19} s={1} w={15} color={back?COAT2:COAT}>
      <ellipse cx={4} cy={3} rx={12} ry={7} fill={CREAM} strokeWidth="4"/></Limb>
  })
  const bob=C.gal*6*sin(ph*2)
  const tail=`M-60 -60C-84 -64 -92 ${-86+8*sin(t*9)} ${-84} ${-104+6*sin(t*9)}`
  return <At x={C.x} y={C.y-C.hop} s={C.s} w={C.w}><g transform={`scale(${1+(1-C.sq)*.8} ${C.sq}) rotate(${C.r} 0 -56) translate(0 ${bob+30*C.flat})`} stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    <path d={tail} fill="none" stroke={ink} strokeWidth="20"/><path d={tail} fill="none" stroke={COAT} strokeWidth="11"/>
    {legs.filter((_,i)=>i%2===0)}
    <ellipse cx={0} cy={-62} rx={60} ry={30} fill="#fff" strokeWidth="5.5"/>
    {[-36,-16,4,24,42].map(x=><path key={x} d={`M${x} ${-62-28*Math.sqrt(1-(x/62)**2)}V${-62+28*Math.sqrt(1-(x/62)**2)}`} stroke={NAVY} strokeWidth="9"/>)}
    <ellipse cx={0} cy={-62} rx={60} ry={30} fill="none" strokeWidth="5.5"/>
    {legs.filter((_,i)=>i%2===1)}
    <path d="M-26 -88Q-6 -100 18 -88L16 -78Q-6 -86 -24 -78Z" fill="#e8453c" strokeWidth="4.5"/>
    <path d="M-30 -84Q-6 -70 22 -84" fill="none" stroke="#ffc93c" strokeWidth="5"/>
    <path d="M-4 -80V-56" stroke="#7a4a20" strokeWidth="3"/><path d="M-10 -56H2" stroke="#ffc93c" strokeWidth="5"/>
    <g transform={`translate(66 -92) rotate(${C.hr}) scale(.86)`}><CatHead C={C} f={f} t={t} horse={clamp((C.horse-.5)*2)}/></g>
  </g></At>
}
export function Cat({C,f,t}:{C:CP;f:CF;t:number}){
  if(C.ball>.5)return <BallCat C={C} f={f} t={t}/>
  if(C.horse>.5)return <HorseCat C={C} f={f} t={t}/>
  const {sx,sy,pv,low}=cxf(C)
  const clip=useId()
  const wrap=C.wrap>.5
  const coat=C.green>0?mix(COAT,'#7fc94a',C.green):COAT
  const legs=sides.map((s,i)=>{
    const step=C.run*30*sin(t*24+(i?PI:0))
    const lift=C.tip*Math.max(0,sin(t*6+(i?PI:0)))
    const a=(s<0?C.lL:C.lR)+s*step+40*C.crouch+70*C.sit+70*lift
    const e=-80*C.crouch-30*C.sit-115*lift
    return <Limb key={s} x={s*13} y={-34+low} a={a} e={e} l1={17} l2={16} s={s} w={14} color={coat}>
      <ellipse cx={4} cy={3} rx={13} ry={7} fill={CREAM} strokeWidth="4.5"/></Limb>
  })
  const stripes=[-21,-7,7,21]
  const bob=C.tip*9*abs(sin(t*6)), sw=C.tip*22*sin(t*6)
  return <At x={C.x} y={C.y-C.hop-bob}><g transform={`rotate(${C.r} 0 ${pv}) scale(${sx*C.w} ${sy})`} stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    {!wrap&&legs}
    <g transform={`translate(0 ${low})`}>
      {!wrap&&<CatTail C={C} t={t}/>}
      {C.sack>0&&!wrap&&<At x={-36} y={-66} r={-14} s={C.sack}><Sack wet={C.wet}/></At>}
      {!wrap&&<g>
        <ellipse cy={-62} rx={31} ry={32} fill="#fff" strokeWidth="5"/>
        {stripes.map(dy=>{const hw=31*Math.sqrt(1-(dy/32)**2)-2;return <path key={dy} d={`M${-hw} ${-62+dy}H${hw}`} stroke={NAVY} strokeWidth="8" strokeLinecap="butt"/>})}
        <ellipse cy={-62} rx={31} ry={32} fill="none" strokeWidth="5"/>
        {C.sack>0&&<path d="M-24 -86L22 -40" stroke={SACK2} strokeWidth="7" opacity={C.sack}/>}
      </g>}
      {wrap&&<g>
        <defs><clipPath id={clip}><ellipse cy={-56} rx={60} ry={46}/></clipPath></defs>
        {sides.map(s=><g key={s} transform={`translate(${s*56} -56) rotate(${s*8*sin(t*10)+C.spin*s})`}>
          <path d={`M0 0L${s*46} -34Q${s*58} 0 ${s*46} 34Z`} fill="#ffb3d1" strokeWidth="5"/>
          {[-18,0,18].map(y=><path key={y} d={`M${s*10} 0L${s*44} ${y}`} stroke="#e0679a" strokeWidth="3"/>)}
          <circle r="11" fill="#ff86b6" strokeWidth="4.5"/></g>)}
        <ellipse cy={-56} rx={60} ry={46} fill="#ff9ec4" strokeWidth="5.5"/>
        <g clipPath={`url(#${clip})`}>{seq(7).map(i=><path key={i} d={`M${-90+i*30} 0L${-50+i*30} -110`} stroke="#fff" strokeWidth="11"/>)}</g>
        {seq(5).map(i=><circle key={'d'+i} cx={[-34,-8,22,38,-20][i]} cy={[-70,-40,-74,-46,-90][i]} r="4" fill="#fff36b" stroke="none"/>)}
        <ellipse cy={-56} rx={60} ry={46} fill="none" strokeWidth="5.5"/>
        {sides.map(s=><ellipse key={'f'+s} cx={s*18} cy={-6} rx={12} ry={7} fill={CREAM} strokeWidth="4"/>)}
      </g>}
      <g transform={`translate(0 -92) rotate(${C.hr}) translate(0 -30)`}><CatHead C={C} f={f} t={t}/></g>
      {!wrap&&sides.map(s=><Limb key={s} x={s*24} y={-80} a={(s<0?C.aL:C.aR)+s*sw} e={s<0?C.eL:C.eR} l1={22*C.reach} l2={20*C.reach} s={s} w={12} color={coat}>
        <circle r="9.5" fill={CREAM} strokeWidth="4.5"/></Limb>)}
    </g>
  </g>
  {C.drip>0&&seq(4).map(i=>{const g=(t*1.4+i*.25)%1;return <Drop key={i} x={(-30+i*20)*C.s} y={-150*C.s+100*C.s*g} s={.8*C.drip}/>})}
  </At>
}

// ── 道具 ────────────────────────────────────────────
// 燕子：深藍的背、白肚子、紅喉嚨、剪刀尾巴（朝右）
function Swallow({t,flap=1}:{t:number;flap?:number}){
  const w=sin(t*28)*flap
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-18 -2L-56 -14L-42 1L-58 14Z" fill="#2d3a8c"/>
    <path d={`M-4 -6Q-16 ${-28-18*w} -32 ${-32-28*w}Q-4 ${-20-10*w} 8 -6Z`} fill="#3b4aa8"/>
    <ellipse rx="27" ry="14" fill="#2d3a8c"/>
    <path d="M-14 6Q4 16 24 4Q16 13 -14 10Z" fill="#fff" stroke="none"/>
    <circle cx="20" cy="-5" r="13.5" fill="#2d3a8c"/>
    <path d="M23 2Q32 5 29 11Q22 11 18 6Z" fill="#e8453c" stroke="none"/>
    <circle cx="24" cy="-8" r="4" fill="#fff" stroke="none"/><circle cx="25.5" cy="-8" r="2.2" fill={ink} stroke="none"/>
    <path d="M32 -6L44 -2L32 2Z" fill="#ffc93c" strokeWidth="3"/>
    <path d={`M-2 -8Q10 ${-34-24*w} -8 ${-44-32*w}Q14 ${-30-12*w} 14 -6Z`} fill="#4b5cc0"/>
  </g>
}
// 豹子：金黃色、咖啡色的花斑，側面朝右（腳底 0）
function Leopard({t,run=0,dizzy=0,crouch=0,wink=0}:{t:number;run?:number;dizzy?:number;crouch?:number;wink?:number}){
  const Y='#f7c948', Y2='#e9a93a', SP='#7a4a20'
  const ph=t*22
  const low=14*crouch
  const legs=([[-40,0,1],[-30,PI,0],[38,PI*.5,1],[48,PI*1.5,0]] as const).map(([x,p,back],i)=>
    <Limb key={i} x={x} y={-36+low} a={run*40*sin(ph+p)+(back?10:-10)*crouch} e={-run*34*Math.max(0,sin(ph+p+1))-30*crouch} l1={18-4*crouch} l2={18} s={1} w={14} color={back?Y2:Y}>
      <ellipse cx={4} cy={2} rx={11} ry={6} fill="#fff4d6" strokeWidth="4"/></Limb>)
  const tail=`M-58 ${-56+low}C-96 ${-60+low} -100 ${-100+10*sin(t*7)} ${-80+8*sin(t*5)} ${-116+6*sin(t*7)}`
  return <g stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    <path d={tail} fill="none" strokeWidth="20"/><path d={tail} fill="none" stroke={Y} strokeWidth="11"/>
    <path d={tail} fill="none" stroke={SP} strokeWidth="11" strokeDasharray="6 16"/>
    {legs.filter((_,i)=>i%2===0)}
    <ellipse cx={0} cy={-56+low} rx={62} ry={25} fill={Y} strokeWidth="5"/>
    {seq(7).map(i=><circle key={i} cx={[-40,-20,0,20,40,-28,10][i]} cy={[-60,-50,-64,-52,-62,-70,-44][i]+low} r={6} fill={Y2} stroke={SP} strokeWidth="3.5"/>)}
    {legs.filter((_,i)=>i%2===1)}
    <g transform={`translate(66 ${-78+low})`}>
      {[-1,1].map(s=><circle key={s} cx={s*16} cy={-22} r={9} fill={Y} strokeWidth="4.5"/>)}
      <circle r={28} fill={Y} strokeWidth="5"/>
      {seq(3).map(i=><circle key={i} cx={[-14,0,14][i]} cy={[-14,-20,-12][i]} r={3.5} fill={SP} stroke="none"/>)}
      <ellipse cx={8} cy={10} rx={16} ry={11} fill="#fff4d6" stroke="none"/>
      {[-1,1].map(s=>dizzy>.5?<g key={s} transform={`translate(${4+s*12} -4) rotate(${t*500})`}><path d="M0 0m-6 0a6 6 0 1 0 6 -6a4 4 0 1 0 -3 5" fill="none" strokeWidth="3"/></g>
        :wink>.5&&s<0?<path key={s} d="M-14 -4Q-8 0 -2 -4" fill="none" strokeWidth="3.5"/>
        :<g key={s}><circle cx={4+s*12} cy={-4} r={5} fill={ink} stroke="none"/><circle cx={3+s*12} cy={-6} r={1.8} fill="#fff" stroke="none"/></g>)}
      <path d="M6 3H16L11 8Z" fill={ink} strokeWidth="2"/>
      <path d="M2 13Q11 20 20 12" fill="none" strokeWidth="3.5"/>
      {[-1,1].map(s=><path key={'w'+s} d={`M${10+s*12} 10l${s*18} ${-3}M${10+s*12} 14l${s*18} 4`} strokeWidth="2.2" fill="none"/>)}
    </g>
  </g>
}
// 黑傘：插在三頭犬後面（傘頂 UX,UY）；o 是張開多少（打呼會把它吹得收一點又彈開）
const UX=330, UY=22
function Umbrella({o,t,swing=0}:{o:number;t:number;swing?:number}){
  const W=196*o+12, rim=UY+70+30*(1-o), n=8
  const rp=(i:number)=>{const u=i/n;return [UX-W+2*W*u,rim-6*sin(PI*u)] as const}
  const top=`M${UX-W} ${rim}C${UX-W*.88} ${UY+22} ${UX-W*.42} ${UY} ${UX} ${UY}C${UX+W*.42} ${UY} ${UX+W*.88} ${UY+22} ${UX+W} ${rim}`
    +seq(n).map(i=>{const [x0,y0]=rp(n-i),[x1,y1]=rp(n-i-1);return `Q${(x0+x1)/2} ${(y0+y1)/2-12} ${x1} ${y1}`}).join('')+'Z'
  const under=`M${UX-W} ${rim}Q${UX} ${rim+50*o} ${UX+W} ${rim}`+seq(n).map(i=>{const [x0,y0]=rp(n-i),[x1,y1]=rp(n-i-1);return `Q${(x0+x1)/2} ${(y0+y1)/2-12} ${x1} ${y1}`}).join('')+'Z'
  return <g stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${UX} ${UY}V398`} strokeWidth="14"/><path d={`M${UX} ${UY}V398`} stroke="#4a4458" strokeWidth="7"/>
    <path d={under} fill="#22306a" strokeWidth="5"/>
    {o>.5&&<g opacity={clamp((o-.5)*2)}>
      <path d={`M${UX-W*.62} ${rim+8}a14 14 0 1 0 14 18a11 11 0 1 1 -14 -18Z`} fill="#fff1a2" stroke="none"/>
      {seq(6).map(i=><At key={i} x={UX-W*.3+i*W*.13} y={rim+6+(i%2?14:4)+2*sin(t*4+i)} s={.35+.08*(i%3)} r={t*40+i*20}>
        <path d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z" fill="#fff36b" stroke="none"/></At>)}
    </g>}
    <path d={top} fill="#2c2a3a" strokeWidth="6"/>
    {seq(n-1).map(i=>{const [x,y]=rp(i+1);return <path key={i} d={`M${UX} ${UY}Q${lerp(UX,x,.5)} ${UY+6} ${x} ${y}`} stroke="#5d5772" strokeWidth="3" fill="none"/>})}
    {seq(3).map(i=><At key={'p'+i} x={UX+[-110,0,110][i]*o} y={UY+[48,26,48][i]} s={.5*o}><path d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z" fill="#fff36b" stroke="none"/></At>)}
    <circle cx={UX} cy={UY-4} r="7" fill="#4a4458" strokeWidth="4"/>
    {[1,3,5,7].map(i=>{const [x,y]=rp(i);const L=24+(i%3)*10;const a=(8*sin(t*3+i)+swing*28*sin(t*11+i))*R
      const ex=x+L*sin(a), ey=y+L*cos(a)
      return <g key={'d'+i}><path d={`M${x} ${y}L${ex} ${ey}`} stroke="#5d5772" strokeWidth="2.5"/>
        <At x={ex} y={ey+8} s={.62} r={a/R}><path d="M0 -14L4 -4L14 -3L6 4L8 14L0 8L-8 14L-6 4L-14 -3L-4 -4Z" fill="#ffd84a" strokeWidth="3.5"/></At></g>})}
  </g>
}
// 收起來的黑傘（手把在 0，傘尖朝 -y）
function Furled(){
  return <g stroke={ink} strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 -24V14Q0 28 -12 28Q-22 28 -22 18" fill="none" strokeWidth="13"/>
    <path d="M0 -24V14Q0 28 -12 28Q-22 28 -22 18" fill="none" stroke="#a0662e" strokeWidth="7"/>
    <path d="M0 -26Q-17 -80 -4 -168L0 -186L4 -168Q17 -80 0 -26Z" fill="#2c2a3a" strokeWidth="5"/>
    <path d="M-4 -60Q-7 -110 -2 -160" stroke="#5d5772" strokeWidth="3" fill="none"/>
    <At x={2} y={-96} s={.45}><path d="M0 -14L4 -4L14 -3L6 4L8 14L0 8L-8 14L-6 4L-14 -3L-4 -4Z" fill="#ffd84a" stroke="none"/></At>
  </g>
}
// 下雪的雲（綁在一條線上，像氣球）
function SnowCloud({t,face='o'}:{t:number;face?:'o'|'grin'|'shock'}){
  return <g stroke="#6f7fae" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Q0 14 -84 0Z" fill="#eef3ff"/>
    <path d="M-60 -6Q-20 4 40 -4" fill="none" stroke="#c9d6f5" strokeWidth="6"/>
    {sides.map(s=><path key={s} d={`M${s*16-6} -26Q${s*16} ${-32+2*sin(t*6)} ${s*16+6} -26`} fill="none" stroke={ink} strokeWidth="4"/>)}
    {sides.map(s=><ellipse key={'c'+s} cx={s*30} cy={-16} rx="8" ry="5" fill="#ffb3c4" stroke="none"/>)}
    {face==='o'&&<ellipse cy={-12} rx={6} ry={7+2*sin(t*8)} fill={MOUTH} stroke={ink} strokeWidth="3.5"/>}
    {face==='grin'&&<path d="M-10 -16Q0 -4 10 -16Z" fill={MOUTH} stroke={ink} strokeWidth="3.5"/>}
    {face==='shock'&&<ellipse cy={-12} rx={9} ry={11} fill={MOUTH} stroke={ink} strokeWidth="3.5"/>}
  </g>
}
function Flake({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}><path d="M0 -9V9M-8 -4.5L8 4.5M-8 4.5L8 -4.5" stroke="#fff" strokeWidth="4.5" strokeLinecap="round"/>
    <path d="M0 -9V9M-8 -4.5L8 4.5M-8 4.5L8 -4.5" stroke="#9fc3ef" strokeWidth="1.5" strokeLinecap="round"/></At>
}
// 棒棒糖（糖的中心在 0，棍子往下 60）
function Lolly({t=0,r=26}:{t?:number;r?:number}){
  return <g stroke={ink} strokeLinecap="round">
    <path d="M0 0V62" strokeWidth="11"/><path d="M0 0V62" stroke="#fff6e0" strokeWidth="5"/>
    <circle r={r} fill="#fff" strokeWidth="5"/>
    <g transform={`rotate(${t*60})`}><path d={`M0 0m-2 0a3 3 0 1 1 5 1a8 8 0 1 1 -12 -5a14 14 0 1 1 20 13`} fill="none" stroke="#ff5f96" strokeWidth="7"/>
      <path d={`M0 0m4 2a6 6 0 1 1 -8 3a12 12 0 1 1 17 -7`} fill="none" stroke="#5fc7ff" strokeWidth="4" opacity=".8"/></g>
    <circle r={r} fill="none" strokeWidth="5"/>
  </g>
}
// 苦瓜：長長的、綠色、一顆一顆疙瘩（橫的，中心在 0）
function Melon({bite=0}:{bite?:number}){
  return <g stroke={ink} strokeLinejoin="round">
    <path d="M-48 0Q-46 -18 -10 -19Q30 -20 46 -6Q52 0 46 6Q30 20 -10 19Q-46 18 -48 0Z" fill="#6cc24a" strokeWidth="5"/>
    {seq(9).map(i=><circle key={i} cx={-36+i*9} cy={i%2?-7:6} r={4} fill="#8fdc6a" strokeWidth="2.5"/>)}
    <path d="M-48 0L-60 -4M-52 -2L-58 -12" stroke="#4f8a32" strokeWidth="5" strokeLinecap="round"/>
    {bite>0&&<g fill="#a9df7c" stroke={ink} strokeWidth="3"><circle cx={46} cy={-6} r={9}/><circle cx={48} cy={6} r={9}/></g>}
  </g>
}
// 金籃子（底在 0）：back＝後面的籃口；front＝前面的籃身
function BasketBack(){
  return <ellipse cx={0} cy={-56} rx={66} ry={16} fill="#b97a1a" stroke={ink} strokeWidth="5"/>
}
function BasketFront({t}:{t:number}){
  return <g stroke={ink} strokeLinejoin="round">
    <path d="M-66 -56Q-60 -4 -44 0H44Q60 -4 66 -56Q0 -36 -66 -56Z" fill="#f2b42c" strokeWidth="5"/>
    {seq(5).map(i=><path key={i} d={`M${-54+i*27} -48Q${-50+i*27} -24 ${-46+i*25} -2`} fill="none" stroke="#c98a14" strokeWidth="4"/>)}
    <path d="M-62 -34Q0 -16 62 -34" fill="none" stroke="#c98a14" strokeWidth="4"/>
    <path d="M-66 -56Q0 -36 66 -56" fill="none" stroke="#ffe08a" strokeWidth="6"/>
    {seq(3).map(i=><Spark key={i} x={[-40,8,46][i]} y={[-30,-14,-28][i]} s={.35+.15*sin(t*5+i*2)} r={t*60}/>)}
  </g>
}
// 寶寶的被子：粉紅色、白點點、金星星（蓋在籃子上，lift 掀起來）
function Blanket({t,lift=0,wig=0}:{t:number;lift?:number;wig?:number}){
  const bump=6*wig*sin(t*14)
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" transform={`translate(${30*lift} ${-150*lift}) rotate(${50*lift})`}>
    <path d={`M-74 -50Q-60 ${-100+bump} -10 ${-104-bump}Q50 ${-104+bump} 72 -52Q40 -38 0 -40Q-40 -38 -74 -50Z`} fill="#ff9ec4"/>
    {seq(6).map(i=><circle key={i} cx={-48+i*19} cy={[-70,-86,-62,-88,-72,-64][i]} r="5" fill="#fff" stroke="none"/>)}
    {seq(3).map(i=><Spark key={'s'+i} x={[-30,10,44][i]} y={[-84,-94,-74][i]} s={.32} r={t*80+i*40}/>)}
  </g>
}
// 從布袋裡丟出來的雜物
function Junk({i,t}:{i:number;t:number}){
  if(i===0)return <g stroke={ink} strokeWidth="4" strokeLinejoin="round"><path d="M-8 -22H8V6Q8 14 18 14V22H-4Q-8 22 -8 14Z" fill="#ff8fb1"/><path d="M-8 -14H8M-8 -6H8" stroke="#fff" strokeWidth="4"/></g>
  if(i===1)return <g stroke={ink} strokeWidth="4" strokeLinejoin="round"><ellipse cx={2} cy={4} rx={20} ry={13} fill="#ffd84a"/><circle cx={-10} cy={-12} r={11} fill="#ffd84a"/>
    <path d="M-20 -12L-30 -9L-20 -6Z" fill="#ff8a2a" strokeWidth="3"/><circle cx={-12} cy={-14} r="2.5" fill={ink} stroke="none"/></g>
  if(i===2)return <g stroke={ink} strokeWidth="4"><circle r={18} fill="#9fe0ff"/><circle r={13} fill="#fff" strokeWidth="2.5"/>
    <path d={`M0 0V-9M0 0L${7*cos(t*9)} ${7*sin(t*9)}`} strokeWidth="3"/>{sides.map(s=><circle key={s} cx={s*13} cy={-17} r={6} fill="#ffd84a" strokeWidth="3"/>)}</g>
  if(i===3)return <g stroke={ink} strokeWidth="4" strokeLinejoin="round"><path d="M-30 -14Q0 -22 30 -14Q34 0 30 14Q0 22 -30 14Q-34 0 -30 -14Z" fill="#fff"/><path d="M-16 -6Q0 -2 16 -6" stroke="#cfd8f0" fill="none"/></g>
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round"><path d="M-20 6Q-6 -18 20 -10Q4 -6 -4 10Z" fill="#ffe14d"/><path d="M-4 10L-8 16" strokeWidth="5"/></g>
}

// ── 舞台：白天的草地，右邊一座白色大理石的大門 ────────────
const GX=640, DL=558, DR=722, DT=184, GB=398
const RING:P=[GX-16,322]  // 左扇門上的門環
function Gate({t,doors,glow,crack,inside}:{t:number;doors:number;glow:number;crack:number;inside?:ReactNode}){
  const gid=useId()
  const MB='#f7f4ee', MB2='#dcd6ca'
  const col=(x:number)=><g key={x}>
    <path d={`M${x-22} 388H${x+22}V398H${x-22}Z`} fill={MB}/>
    <path d={`M${x-17} 176H${x+17}V388H${x-17}Z`} fill={MB}/>
    {[-9,0,9].map(d=><path key={d} d={`M${x+d} 182V382`} stroke={MB2} strokeWidth="3"/>)}
    <path d={`M${x-28} 164H${x+28}V178H${x-28}Z`} fill={MB}/>
    {sides.map(s=><g key={s}><circle cx={x+s*26} cy={174} r={9} fill={MB}/><circle cx={x+s*26} cy={174} r={3.5} fill={MB2} stroke="none"/></g>)}
  </g>
  const leaf=(side:number)=>{
    const hinge=side<0?DL:DR, x0=side<0?DL:GX, x1=side<0?GX:DR
    const k=1-.84*doors
    return <g key={side} transform={`translate(${hinge} 0) scale(${k} 1) translate(${-hinge} 0)`}>
      <path d={`M${x0} ${DT}H${x1}V${GB}H${x0}Z`} fill={mix('#b8743c','#7a4a24',doors*.6)}/>
      {seq(3).map(i=><path key={i} d={`M${lerp(x0,x1,(i+1)/4)} ${DT+6}V${GB-6}`} stroke="#8e5428" strokeWidth="3"/>)}
      {seq(4).map(i=>sides.map(s=><circle key={i+'_'+s} cx={lerp(x0,x1,s<0?.22:.78)} cy={DT+30+i*56} r={4.5} fill="#ffc93c" strokeWidth="2.5"/>))}
      <circle cx={side<0?GX-16:GX+16} cy={322} r={12} fill="none" stroke="#ffc93c" strokeWidth="6"/>
      <circle cx={side<0?GX-16:GX+16} cy={322} r={12} fill="none" strokeWidth="2"/>
      <circle cx={side<0?GX-16:GX+16} cy={308} r={5} fill="#ffc93c" strokeWidth="3"/>
    </g>
  }
  return <g stroke={ink} strokeLinejoin="round" strokeWidth="5">
    <defs><radialGradient id={gid} cx=".5" cy=".75" r=".8"><stop stopColor="#fff6c2"/><stop offset=".55" stopColor="#ffd25a"/><stop offset="1" stopColor="#e0951c"/></radialGradient></defs>
    <path d={`M486 398H794V414H486Z`} fill={MB}/>
    <path d={`M540 166H740V398H540Z`} fill="#ece5d8"/>
    <path d={`M${DL} ${DT}H${DR}V${GB}H${DL}Z`} fill={glow>0?`url(#${gid})`:'#5b3a52'}/>
    {inside}
    {leaf(-1)}{leaf(1)}
    {crack>0&&doors<.05&&<g stroke="none">
      <path d={`M${GX} ${DT+4}V${GB-4}`} stroke="#ffe46b" strokeWidth={18+40*crack} opacity={.25*crack+.1*sin(t*5)*crack}/>
      <path d={`M${GX} ${DT+4}V${GB-4}`} stroke="#fff3a0" strokeWidth={5+9*crack*(.8+.2*sin(t*12))}/>
      <path d={`M${GX} ${DT+4}V${GB-4}`} stroke="#fff" strokeWidth={2+3*crack}/>
      {seq(3).map(i=>{const g=(t*.6+i/3)%1;return <Spark key={i} x={GX+4*sin(t*3+i)} y={GB-20-g*(GB-DT-40)} s={(.25+.35*crack)*sin(PI*g)} r={t*120}/>})}
    </g>}
    <path d={`M${GX} ${DT}V${GB}`} strokeWidth="4" opacity={1-doors}/>
    {col(528)}{col(752)}
    <path d="M486 138H794V166H486Z" fill={MB}/>
    <path d="M492 156H788" stroke="#ffc93c" strokeWidth="5"/>
    <path d="M480 140L800 140L640 50Z" fill={MB}/>
    <path d="M512 130L768 130L640 66Z" fill="none" stroke={MB2} strokeWidth="4"/>
    <circle cx={GX} cy={106} r={20} fill="#ffc93c"/>
    <g fill="#c98a14" stroke="none"><ellipse cx={GX} cy={112} rx={8} ry={6.5}/>{[-9,-3,3,9].map((d,i)=><circle key={d} cx={GX+d} cy={i===0||i===3?102:98} r={3.6}/>)}</g>
  </g>
}
function Stage({t,doors,glow,crack,inside}:{t:number;doors:number;glow:number;crack:number;inside?:ReactNode}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#7fd3fb"/><stop offset="1" stopColor="#fff6c9"/></linearGradient></defs>
    <rect x="-300" y="-300" width="1400" height="1050" fill={`url(#${id})`}/>
    <circle cx="78" cy="62" r="30" fill="#fff1a2" stroke="#fffbe455" strokeWidth="16"/>
    {[0,1,2].map(i=><At key={i} x={(i*330+t*12)%1000-110} y={46+i*28} s={.7}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#ffffffcc"/></At>)}
    <path d="M-300 310Q-40 240 240 290T700 274T1100 290V700H-300Z" fill="#c4e6cc"/>
    <path d="M-300 322Q100 296 420 314T1100 308V800H-300Z" fill="#a9df7c"/>
    {seq(7).map(i=><ellipse key={i} cx={40+i*76} cy={420+(i%2)*8} rx={30} ry={8} fill="#e9dcc0" stroke="#c9b48a" strokeWidth="3"/>)}
    <path d="M-300 396Q200 384 420 396T1100 392V800H-300Z" fill="#b9e886" opacity=".55"/>
    {seq(10).map(i=><circle key={i} cx={(i*151)%760+20} cy={432+(i*37)%14} r="5" fill={i%2?'#fff36b':'#ff8fb1'}/>)}
    <Gate t={t} doors={doors} glow={glow} crack={crack} inside={inside}/>
    {glow>0&&<g opacity={.45*glow}>{seq(7).map(i=>{const a=(-60+i*20+4*sin(t*2+i))*R;return <path key={i}
      d={`M${GX} 300L${GX+330*sin(a-.06)} ${300-330*cos(a-.06)}L${GX+330*sin(a+.06)} ${300-330*cos(a+.06)}Z`} fill="#fff3a8"/>})}</g>}
  </>
}

// ── 三頭犬寶寶：同一隻三頭犬縮小、頭比較大，頭頂一撮捲毛，嘴裡含奶嘴 ──────────
const BABY:DP={...DOG,x:GX,y:372,s:.5,...H3({s:1.2})}
// 寶寶身後一圈淡淡的金光（「寶」會發光；畫在大三頭犬前面、小偷後面，寶寶在大狗前面也分得出來）
function BabyGlow({B}:{B:DP}){
  const gid=useId()
  const [gx,gy]=hpt(B,'M',0,110)
  return <g>
    <defs><radialGradient id={gid}><stop stopColor="#fff8cf" stopOpacity=".95"/><stop offset=".55" stopColor="#ffe27a" stopOpacity=".55"/><stop offset="1" stopColor="#ffe27a" stopOpacity="0"/></radialGradient></defs>
    <circle cx={gx} cy={gy} r={140*B.s/.44} fill={`url(#${gid})`}/>
  </g>
}
function Baby({B,f,t,paci=0}:{B:DP;f:Faces;t:number;paci?:number}){
  return <g>
    <Dog D={B} f={f} t={t}/>
    {/* 寶寶的蝴蝶結縫在胸前，跟著身體轉，頭伸出去也不會飄走。 */}
    <At x={wpt(B,0,-106)[0]} y={wpt(B,0,-106)[1]} s={B.s} r={B.rock+B.r}>
      {sides.map(side=><At key={side} x={0} y={0} w={side} r={side*6*sin(t*6)}>
        <path d="M0 0Q55 -49 41 21Q34 36 0 0Z" stroke={ink} strokeWidth="5" fill="#ff6686"/>
        <path d="M8 1L27 -4" stroke="#c52759" strokeWidth="5"/>
      </At>)}
      <circle r="14" fill="#ffb1bf" stroke={ink} strokeWidth="5"/>
    </At>
    {HEADS.map(h=>{const [x,y]=hpt(B,h,4,-50);const sc=B.s*HS*B[hk(h,'s')];return <At key={'c'+h} x={x} y={y} s={sc} r={B[hk(h,'r')]}>
      <path d="M-4 4Q-14 -14 2 -18Q16 -18 12 -6Q8 2 0 -4" fill="none" stroke={ink} strokeWidth="11" strokeLinecap="round"/>
      <path d="M-4 4Q-14 -14 2 -18Q16 -18 12 -6Q8 2 0 -4" fill="none" stroke="#7d74e0" strokeWidth="5" strokeLinecap="round"/></At>})}
    {paci>0&&HEADS.map(h=>{const [x,y]=hpt(B,h,0,mouthY(B[hk(h,'j')])-6);const sc=B.s*HS*B[hk(h,'s')]*paci;return <At key={'p'+h} x={x} y={y} s={sc} r={B[hk(h,'r')]}>
      <g stroke={ink} strokeWidth="4.5"><ellipse rx="20" ry="11" fill="#7fd3ff"/><circle cy="13" r="9" fill="none" stroke="#ff8fb1" strokeWidth="6"/><circle cy="13" r="9" fill="none" strokeWidth="2"/><circle r="5" fill="#fff"/></g></At>})}
  </g>
}

// ── 每一段戲 ───────────────────────────────────────
// 鏡頭：z 放大幾倍、(x,y) 是放大後擺在畫面正中間的那一點；平常是 {z:1,x:400,y:225}
type Cam={z:number;x:number;y:number}
const CAM0:Cam={z:1,x:400,y:225}
// 寶寶那一頁推近以後、三個結局一開始的鏡頭（主戲在畫面中間）
const CAMB:Cam={z:1.08,x:420,y:236}
const LX=520  // 小偷被寶寶撲倒、躺著的地方
type Out={cam?:Cam;D:DP;F:Faces;C:CP;CF:CF;umb?:number;swing?:number;doors?:number;glow?:number;crack?:number;
  B?:DP;BF?:Faces;paci?:number;inBasket?:boolean;blanket?:number;wig?:number;basket?:boolean;
  behind?:ReactNode;onDog?:ReactNode;front?:ReactNode;held?:ReactNode;catBack?:boolean;babyFront?:boolean}
const DG:DP={...DOG,x:330}
const CB:CP={...CAT}
const CF0=cf('smile','open')
const TX=120, TD=592  // 小偷站的地方：左邊（家）、門口（伸手摸得到門環）
const CR=.35          // 門縫平常一直透出一點光
// 拿在手上的布袋（手抓著袋口）
const sackAt=([x,y]:P,s:number,r=0,open=0)=><At x={x} y={y+26*s} s={s} r={r}><Sack open={open}/></At>
// 上一段最後一格（接戲用）：直接拿上一段在最後一刻畫出來的樣子
const ends:Record<string,Out>={}
// 愛吃的頭嘴裡含著的棒棒糖（feed:甜 以後一直含著；ph＝從 feed:甜 開始算的時間，接戲不跳）
const lollyR=(D:DP,ph:number)=>{const rm=mouthOf(D,'R');return <At x={rm[0]} y={rm[1]+4} s={.8} r={-150+10*sin(ph*8)}><Lolly t={ph}/></At>}
// 當馬的小偷背上馬鞍的位置（寶寶坐這裡）
function saddleOf(C:CP,t:number):P{
  const bob=C.gal*6*sin(t*30)
  const [x,y]=rot(-4,-92+bob+30*C.flat+56,C.r)
  return [C.x+x*C.s*C.w*(1+(1-C.sq)*.8),C.y-C.hop+(y-56)*C.s*C.sq]
}
// 當馬的小偷頭上的一點（頭自己的座標）→ 舞台座標
function horsePt(C:CP,t:number,lx:number,ly:number):P{
  const bob=C.gal*6*sin(t*30)
  let [x,y]=rot(lx*.86,ly*.86,C.hr);x+=66;y+=-92+bob+30*C.flat
  ;[x,y]=rot(x,y+56,C.r);y-=56
  x*=1+(1-C.sq)*.8;y*=C.sq
  return [C.x+x*C.s*(C.w<0?-1:1),C.y-C.hop+y*C.s]
}
// 寶寶喊方向的對話框：箭頭往左（-1）、往右（1）、轉圈（0）
function ArrowBubble({x,y,k,dir}:{x:number;y:number;k:number;dir:number}){
  if(k<=0||k>=1)return null
  const s=Math.min(1,k*6)*(k>.8?(1-k)/.2:1)
  return <At x={x} y={y} s={s}><g stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-30 -22Q-30 -36 -16 -36H16Q30 -36 30 -22V0Q30 14 16 14H8L0 26L-8 14H-16Q-30 14 -30 0Z" fill="#fff"/>
    {dir===0?<path d="M10 -18A13 13 0 1 0 12 -2M10 -18L2 -22M10 -18L14 -10" fill="none" stroke="#e8453c" strokeWidth="5.5"/>
      :<path d={`M${-16*dir} -11H${14*dir}M${4*dir} -21L${15*dir} -11L${4*dir} -1`} fill="none" stroke="#e8453c" strokeWidth="5.5"/>}
  </g></At>
}
function Heart({x,y,s=1,o=1}:{x:number;y:number;s?:number;o?:number}){
  return <At x={x} y={y} s={s}><path d="M0 8C-14 -2 -10 -12 -4 -11Q-1 -10 0 -6Q1 -10 4 -11C10 -12 14 -2 0 8Z" fill="#ff4f7b" stroke={ink} strokeWidth="2.5" opacity={o}/></At>
}
// 被子丟在地上（右下角，壓扁的）
const BLK:P=[735,446]
const blanketAt=([x,y]:P,r:number,sx:number,sy:number,t:number)=><g transform={`translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})`}><Blanket t={t}/></g>
const endOf=(beat:string,at:number)=>{const [p,c='']=beat.split(':');return ends[beat]??=scene(p,c,at)}
// 每一段接在哪一段後面（第一格的表情要跟那一段的最後一格一樣，.12 秒後才換）
const PREV:Record<string,[string,number]>={brag:['gate',6.2],spot:['brag',6.2],'look:燕':['spot',6.2],'look:豹':['spot',6.2],tired:['look:豹',8],plan:['tired',6.2],
  'night:黑':['plan',6.2],'night:冷':['plan',6.2],tiptoe:['night:黑',8],hungry:['tiptoe',6.2],'feed:甜':['hungry',6.2],'feed:苦':['hungry',6.2],open:['feed:甜',8],baby:['open',6.2],
  'play:馬':['baby',6.2],'play:球':['baby',6.2],'play:糖':['baby',6.2]}
function scene(page:string,c:string,t:number):Out{
  const o=scene0(page,c,t), prev=PREV[page+(c?':'+c:'')]
  if(prev&&t<.12)o.CF=endOf(prev[0],prev[1]).CF
  return o
}
function scene0(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'gate':{
    // 三顆頭輪流左右巡邏 → 愛睡的頭打瞌睡，老大用頭把它撞醒 → 三顆頭立正 → 門縫大亮、金光點點飛出來，三顆頭一起回頭看 → 轉回來，老大得意叫一聲
    const D=track(t,{...DG},[
      [0,{}],
      [.45,{...H('L',{x:-40,y:-10,r:-28,look:-8}),...H('M',{x:-20,y:-22,r:-14,look:-7}),...H('R',{x:36,y:-10,r:26,look:8})}],
      [.95,{...H('L',{x:20,y:-6,r:18,look:8}),...H('M',{x:24,y:-10,r:16,look:8}),...H('R',{x:-20,y:-4,r:-20,look:-8})}],
      [1.4,{...H3({x:0,r:0,look:0}),...H('M',{y:0})}],
      [1.95,{...H('L',{x:-8,y:36,r:-32})}],
      [2.2,{...H('M',{x:-26,y:4,r:-22})}],
      [2.42,{...H('M',{x:-70,y:26,r:-44})}],
      [2.6,{...H('L',{x:-14,y:-34,r:10,ear:1}),...H('M',{x:-22,y:0,r:-10}),hop:16}],
      [2.85,{...H('L',{x:0,y:0,r:0,ear:0}),...H('M',{x:0,r:0}),hop:0}],
      [3.05,{...H3({look:-8}),sq:1.05}],[3.3,{sq:1}],
      [3.75,{...H('L',{x:34,y:-12,r:18,look:8}),...H('M',{x:30,y:-22,r:16,look:8}),...H('R',{x:44,y:-26,r:22,look:8}),tail:-16}],
      [4.5,{...H('L',{x:44,y:-18,r:22}),...H('M',{x:42,y:-32,r:20}),...H('R',{x:58,y:-32,r:28})}],
      [4.85,{...H3({x:0,y:0,r:0,look:-6}),tail:0}],
      [5.1,{...H('M',{y:-32,j:1.1,ear:.8}),brow:1,hop:8}],[5.4,{...H('M',{y:-4,j:.15,ear:0}),hop:0}],
      [5.55,{...H('L',{y:-22,r:-10,j:.5})}],[5.75,{...H('L',{y:0,r:0,j:0}),...H('M',{y:-22,j:.5})}],[5.95,{...H('M',{y:0,j:0}),...H('R',{y:-22,r:10,j:.5,tg:.8})}],
      [6.2,{...H3({y:0,r:0,j:0,look:0}),...H('R',{tg:0}),brow:.6}]])
    const wow=t>3.6&&t<4.8
    const F=faces({
      L:hf(t>1.6&&t<2.42?'shut':t>=2.42&&t<2.95?'wide':wow?'wide':'half',t>=2.42&&t<2.95?'o':wow?'open':'smile'),
      M:hf(t>2.1&&t<2.7?'mad':wow?'wide':'open',wow?'open':'flat'),
      R:hf(wow?'wide':'open','tongue')})
    const [mx,my]=mouthOf(D,'M')
    const [lx,ly]=headOf(D,'L'), [hx,hy]=headOf(D,'M')
    return {D,F,C:{...CB,x:-200},CF:CF0,crack:CR+(1-CR)*span(3.35,4.9,.3),front:<>
      <Pop x={(lx+hx)/2} y={(ly+hy)/2} k={k(2.42,.35)}/>
      {t>1.6&&t<2.42&&<Snore x={lx-30} y={ly+20} t={t} s={.8}/>}
      {seq(9).map(i=>{const kk=k(3.45+i*.13,.9);if(kk<=0||kk>=1)return null
        const [x,y]=toss(kk,[GX,210+i*20],[GX-(30+i*26),110+i*24],80+i*8);return <Spark key={i} x={x} y={y} s={.55+.3*(1-kk)} r={t*200}/>})}
      <Bark x={mx} y={my-6} k={k(5.1,.4)} s={1.3}/>
    </>}
  }
  case 'brag':{
    // 小偷踮著腳尖溜進來 → 站好、挺胸比讚（我最會偷！）→ 把布袋拿下來甩兩圈，第三圈打到自己的頭 → 三顆頭笑翻 → 撿起布袋揹回去、整理眼罩
    const C0=track(t,{...CB},[
      [0,{x:-60,tip:1,crouch:.6,aL:140,eL:-70,aR:140,eR:-70,r:-8,hr:-6}],
      [1.45,{x:TX,tip:1,crouch:.6}],
      [1.6,{tip:0,crouch:0,aL:20,eL:0,aR:20,eR:0,r:0,hr:0}],
      [1.85,{sq:1.06,r:-8,aR:168,eR:-30,aL:50,eL:30,hr:-8}],
      [2.3,{sq:1.03}],
      [2.45,{sq:1,r:0,hr:0,aL:20,eL:0,aR:20,eR:0}],
      [3.44,{sq:1,flat:0}],[3.5,{sq:.8,flat:.14}],[3.7,{sq:1,flat:0}],
      [3.9,{r:-10,hr:-12}],[4.15,{r:9,hr:12}],[4.4,{r:-6,hr:-6}],[4.6,{r:0,hr:0}],
      [4.95,{crouch:.9}],[5.2,{crouch:0}],
      [5.45,{aL:160,eL:-95,aR:160,eR:-95}],[5.6,{aL:150,eL:-80,aR:150,eR:-80,hr:5}],[5.72,{aL:160,eL:-95,aR:160,eR:-95,hr:-3}],
      [5.85,{crouch:.7,aL:110,eL:-60,aR:110,eR:-60,hr:0}],[6.02,{crouch:0,hop:22,aL:40,eL:0,aR:40,eR:0}],[6.2,{hop:0,aL:20,aR:20}]])
    // 布袋：2.45 拿到右手 → 繞著肩膀甩兩圈 → 3.45 砸在自己頭上 → 掉到地上 → 4.95 撿起來 → 5.35 甩回背上
    const sh=cpt(C0,24,-80), top=cpt(C0,0,-40,true)
    const GROUND:P=[TX+62,392]
    let sp:P|null=null, sr=0
    if(t>=2.45&&t<3.35){const ang=(110+800*smooth((t-2.45)/.9))*R;sp=[sh[0]+70*sin(ang),sh[1]-70*cos(ang)];sr=ang/R}
    else if(t>=3.35&&t<3.45){const u=(t-3.35)/.1;const ang=(110+800)*R;sp=[lerp(sh[0]+70*sin(ang),top[0],u),lerp(sh[1]-70*cos(ang),top[1]-20,u)-20*sin(PI*u)]}
    else if(t>=3.45&&t<3.6)sp=[top[0],top[1]-20]
    else if(t>=3.6&&t<5.2){sp=toss(smooth((t-3.6)/.35),[top[0],top[1]-20],GROUND,40) as P;sr=-30*smooth((t-3.6)/.35)}
    const held=t>=2.45&&t<3.45
    let C=held&&sp?reachTo(C0,sp,1,1):C0
    if(t>=4.7&&t<5.2)C=reachTo(C,[GROUND[0],GROUND[1]-30],e(4.7,.25),1)
    if(t>=5.2&&t<5.4)sp=toss((t-5.2)/.2,handOf(C,1),cpt(C,-36,-66),50) as P
    C={...C,sack:t<2.45||t>=5.4?1:0}
    const D=track(t,{...DG},[
      [0,{}],[.3,{...H('M',{y:-20,r:-10,ear:.8}),...H('L',{x:-20,r:-14}),...H('R',{x:16,r:16})}],[.7,{...H3({look:-8,x:0,r:0}),...H('M',{ear:.6})}],[1.0,{...H('L',{y:-10}),...H('M',{y:-14}),...H('R',{y:-10})}],
      [1.6,{...H('L',{x:-16,r:-10}),...H('M',{x:-14,r:-8,ear:0}),...H('R',{x:-12,r:-6})}],
      [2.3,{...H('M',{x:-24,r:-14,y:-4}),brow:1}],
      [3.45,{}],
      [3.6,{...H3({j:.8,y:-20,r:0}),hop:10}],[3.8,{...H3({j:.3,y:0}),hop:0}],[4.0,{...H3({j:.9,y:-18}),hop:10,...H('L',{r:-16}),...H('R',{r:16})}],
      [4.2,{...H3({j:.3,y:0}),hop:0}],[4.4,{...H3({j:.8,y:-16}),hop:8}],[4.6,{...H3({j:.15,y:0}),hop:0,...H('L',{r:0}),...H('R',{r:0})}],
      [5.2,{...H3({x:-10,look:-8}),...H('M',{x:-10,r:-6}),brow:.6}],
      [6.2,{...H3({x:0,r:0,look:0,j:0,y:0})}]])
    const laugh=t>3.5&&t<4.7
    const F=faces({L:hf(laugh?'happy':t>.8&&t<2.5?'open':'half',laugh?'grin':'smile'),M:hf(laugh?'happy':t>1.7&&t<3.4?'mad':'open',laugh?'grin':'flat'),R:hf(laugh?'happy':'open',laugh?'grin':'tongue')})
    const CF=t<1.5?cf('grin','sly'):t<2.45?cf('grin','happy'):t<3.45?cf('laugh','happy'):t<4.7?cf('wavy','dizzy'):t<5.4?cf('frown','open'):cf('smile','open')
    return {D,F,C,CF,crack:CR,front:<>
      {sp&&!(t>=5.4)&&sackAt(sp,C.s,sr)}
      <Pop x={top[0]} y={top[1]-10} k={k(3.45,.3)}/>
      {t>3.5&&t<4.7&&<Dizzy x={top[0]} y={top[1]-14} t={t} s={.9}/>}
      {t>1.75&&t<2.4&&<Spark x={handOf(C,1)[0]+18} y={handOf(C,1)[1]-24} s={.7+.3*sin(t*20)} r={t*300}/>}
    </>}
  }
  case 'spot':{
    // 小偷蹲低往前溜 → 愛睡的頭突然張大眼、低頭瞪他，他倒退 → 再衝一次，愛吃的頭伸過來舔他一大口（毛豎起來）→ 擦臉 →
    // 跳起來想從上面過，老大一聲大叫把他吹回去，翻一圈屁股著地、眼罩歪了 → 扶正眼罩、站起來
    const C=track(t,{...CB},[
      [0,{}],[.3,{crouch:.7,tip:1,aL:130,eL:-60,aR:130,eR:-60}],
      [1.0,{x:205}],[1.1,{tip:0}],
      [1.22,{sq:1.12,crouch:0,hop:14,ear:-1,fluff:.8,aL:165,eL:-20,aR:165,eR:-20}],[1.38,{hop:0,sq:1}],
      [1.5,{}],[2.0,{x:150,run:.6,r:-4}],[2.1,{run:0,r:0,fluff:0,ear:0,aL:20,eL:0,aR:20,eR:0}],
      [2.2,{crouch:.5,r:12}],[2.55,{x:262,crouch:.3,run:1,r:14}],[2.65,{run:0}],
      [2.78,{r:-16,sq:.9,fluff:1,hr:-14,crouch:0}],
      [2.98,{r:0,sq:1,hr:0,x:248}],
      [3.05,{aL:150,eL:-110,aR:150,eR:-110}],[3.2,{aL:118,eL:-80,aR:118,eR:-80}],[3.35,{aL:150,eL:-110,aR:150,eR:-110}],[3.5,{aL:20,eL:0,aR:20,eR:0,fluff:.3}],
      [3.62,{x:236,crouch:.9}],[3.76,{crouch:0,hop:96,x:262,aL:170,eL:0,aR:170,eR:0,sq:1.08}],[3.88,{hop:106,sq:1}],
      [4.2,{x:190,hop:150,r:-200,aL:120,aR:120}],
      [4.55,{x:TX,hop:0,r:-360,sit:1,sq:.84,maskR:28,aL:60,eL:0,aR:60,eR:0,fluff:0}],[4.72,{sq:1}],
      [5.0,{aL:150,eL:-100,aR:150,eR:-100}],[5.3,{maskR:0,hr:-8}],[5.45,{aL:40,eL:0,aR:40,eR:0,hr:8}],[5.6,{hr:0}],
      [5.8,{sit:0,hop:18,aL:-30,eL:0,aR:20}],[5.95,{hop:0}],[6.05,{aL:40}],[6.2,{aL:20}]])
    const D=track(t,{...DG},[
      [0,{}],[.35,{...H('L',{y:10,r:-10}),...H('M',{x:16,r:14,look:8}),...H('R',{x:20,r:20,look:8})}],[.7,{...H('M',{x:-6,r:-8,look:-6}),...H('R',{x:0,r:4})}],[.95,{...H3({x:0,r:0,look:0}),...H('L',{y:0})}],
      [2.2,{}],[2.4,{...H('R',{x:-30,y:20,r:-10})}],[3.0,{}],[3.35,{...H('R',{x:0,y:0,r:0,tg:0,j:0})}],
      [3.7,{...H('M',{y:-10})}],[3.88,{...H('M',{x:-30,y:-34,j:1.6,r:-18,ear:.8}),brow:1,hop:10}],[4.3,{...H('M',{j:1.5})}],[4.5,{...H('M',{x:0,y:0,j:.2,r:0,ear:0}),hop:0}],
      [4.8,{...H('M',{y:-12}),sq:1.05,brow:1}],[5.2,{sq:1}],
      [5.5,{...H('L',{y:-10,j:1.2,r:-10})}],[5.9,{...H('L',{y:0,j:0,r:0}),...H('R',{tg:.6})}],[6.2,{...H('M',{y:0}),...H('R',{tg:0}),brow:.6,...H3({look:0})}]])
    // 愛睡的頭低頭瞪他（臉貼臉）；愛吃的頭伸過去舔一大口
    const fc=faceOf(C)
    aim(D,'L',[fc[0]+58,fc[1]-6],e(1.0,.2)*(1-e(1.95,.3)),'head')
    D.Lear+=.8*span(1.0,1.95,.2)
    aim(D,'R',[fc[0]+26,fc[1]-36],e(2.5,.25)*(1-e(2.95,.35)))
    D.Rtg+=1.5*span(2.55,2.95,.15);D.Rj+=.5*span(2.55,2.95,.15)
    const F=faces({L:hf(t>1.05&&t<2.0?'wide':'half',t>1.05&&t<2.0?'frown':'smile'),M:hf(t>3.8&&t<4.5?'mad':t>4.7&&t<5.3?'happy':'open',t>4.7&&t<5.3?'grin':'flat'),R:hf(t>2.5&&t<3.1?'happy':'open','tongue')})
    const CF=t<1.1?cf('grin','sly'):t<2.15?cf('shock','wide'):t<2.7?cf('grin','open'):t<3.5?cf('wavy','squeeze'):t<3.9?cf('grin','happy'):t<4.55?cf('shock','wide'):t<5.5?cf('frown','dizzy'):cf('smile','open')
    const [mx,my]=mouthOf(D,'M')
    const blow=k(3.9,.6)
    return {D,F,C,CF,crack:CR,front:<>
      {seq(3).map(i=><Bark key={i} x={mx-10} y={my-6} k={k(3.88+i*.12,.4)} s={1.6}/>)}
      {blow>0&&blow<1&&seq(4).map(i=><path key={i} d={`M${mx-60-200*blow} ${my-30+i*22}h${-70}`} stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity={1-blow}/>)}
      {t>2.98&&t<3.5&&seq(3).map(i=>{const g=((t-2.98)*3+i*.33)%1;return <Drop key={i} x={fc[0]-30+i*30} y={fc[1]+10+30*g} s={.8}/>})}
      {t>4.55&&t<5.5&&<Dizzy x={cpt(C,0,-40,true)[0]} y={cpt(C,0,-40,true)[1]} t={t} s={.8}/>}
      <Puff x={C.x} y={404} k={k(4.55,.5)} s={.5} color="#fff4d6" edge="#e0c98a"/>
      {t>1.05&&t<1.6&&<Ask x={fc[0]-10} y={fc[1]-90} s={.9}/>}
    </>}
  }
  case 'look:燕':{
    // 小偷指天上「看！」→ 燕子飛進來停在愛睡的頭上面拍翅膀 → 燕子繞著三顆頭飛 8 字，三條脖子跟著轉、打結 → 小偷趁機溜過去 →
    // 燕子飛走，脖子一彈開，三顆頭一起打下來打到小偷 → 他被打回去坐在地上 → 燕子又飛回來停在他頭上啄眼罩 → 飛走，他跳起來站好
    const SW:P=[230,100]
    let sw:P=[-80,30], sd=1, flap=1
    if(t<.45)sw=[-80,30]
    else if(t<1.3)sw=toss(smooth((t-.45)/.85),[-80,30],SW,-60) as P
    else if(t<4.35){
      const hv:P=[SW[0]+12*sin(t*4),SW[1]+9*sin(t*7)]
      const u=(t-3.15)/1.2, th=2*PI*u
      const f8:P=[330-170*sin(th),170+70*sin(2*th)]
      const b=e(3.15,.3)
      sw=[lerp(hv[0],f8[0],b),lerp(hv[1],f8[1],b)]
      sd=t<3.15?1:-cos(th)<0?1:-1
    }
    else if(t<4.85){const u=smooth((t-4.35)/.5);sw=[lerp(330,860,u),lerp(170,-40,u)];sd=1}
    else if(t<5.55)sw=[-80,20]
    else if(t<5.9)sw=toss(smooth((t-5.55)/.35),[-80,20],[TX+4,256],-40) as P
    else if(t<6.6){sw=[TX+4+3*sin(t*30)*(t>5.95?1:0),256];flap=.15}
    else{const u=smooth((t-6.6)/.5);sw=[lerp(TX+4,-90,u),lerp(256,10,u)];sd=-1}
    const C=track(t,{...CB},[
      [0,{}],[.22,{aR:178,eR:-6,hop:22,sq:1.08,up:8,r:-10}],[.45,{hop:0,sq:1,r:0}],[1.2,{aR:165,eR:-10}],[1.5,{aR:20,eR:0,up:0}],
      [2.6,{}],[2.9,{crouch:.6,tip:1,aL:130,eL:-60,aR:130,eR:-60}],[4.5,{x:420,crouch:.6}],
      [4.56,{}],[4.64,{sq:1.3,pop:1,tip:0,crouch:0,hop:10,aL:150,eL:-20,aR:150,eR:-20}],[4.86,{sq:1.24,pop:1}],[4.94,{sq:1,pop:0}],
      [5.1,{x:280,hop:150,r:-200,aL:150,aR:150,eL:0,eR:0}],
      [5.45,{x:TX,hop:0,r:-360,sit:1,sq:.85,aL:60,aR:60}],[5.6,{sq:1}],
      [5.9,{up:8,hr:-6}],[6.0,{hr:6}],[6.15,{hr:-6}],[6.3,{hr:6}],[6.45,{hr:-4}],[6.6,{hr:0,up:6}],
      [6.85,{sit:0,hop:30,up:0}],[7.0,{hop:0,sq:.92}],[7.12,{sq:1}],
      [7.25,{aR:175,eR:-30,lR:-30,hop:10}],[7.38,{lR:0,hop:0,aR:150}],[7.5,{aR:178,lL:30,hop:10}],[7.62,{lL:0,hop:0,aR:150}],[7.75,{aR:170}],[8,{aR:20,eR:0,aL:20,eL:0}]])
    const D=track(t,{...DG},[
      [0,{}],[.3,{...H3({up:6,look:-4})}],[.9,{...H('L',{y:-14,r:-10,up:8,look:-8}),...H('M',{y:-20,up:8,look:-8}),...H('R',{y:-14,r:-14,up:8,look:-8})}],
      [2.0,{...H('L',{x:-20,y:-26,r:-16}),...H('M',{x:-24,y:-30,r:-12}),...H('R',{x:-30,y:-22,r:-20})}],
      [2.9,{...H('L',{x:-10,y:-30,r:-8}),...H('M',{x:-16,y:-34,r:-6}),...H('R',{x:-20,y:-26,r:-12}),...H3({j:.4})}],
      [3.3,{...H('L',{x:150,y:-110,r:24}),...H('M',{x:-80,y:10,r:-20}),...H('R',{x:-150,y:-100,r:-28}),Lb:20,Rb:20}],
      [3.6,{...H('L',{x:215,y:-150,r:22}),...H('M',{x:-150,y:50,r:-24}),...H('R',{x:-215,y:-150,r:-22}),Lb:30,Rb:30}],
      [4.05,{strain:.7,...H('L',{x:200,y:-138,r:16}),...H('R',{x:-200,y:-138,r:-16}),...H('M',{x:-144,y:46,r:-30})}],
      [4.4,{strain:.9,rock:-4}],
      [4.55,{...H('L',{x:-70,y:-40,r:-30}),...H('R',{x:70,y:-40,r:30}),...H('M',{y:-60,r:0}),Lb:0,Rb:0,strain:0,rock:6,hop:16,...H3({j:0})}],
      [4.7,{rock:-4,hop:0}],[4.9,{rock:0}],
      [5.6,{...H3({x:0,y:0,r:0,up:0,look:-8})}],
      [5.9,{...H('L',{y:-12,j:.7}),...H('M',{y:-18,j:.7}),...H('R',{y:-12,j:.7})}],[6.1,{...H3({y:0,j:.2})}],[6.3,{...H('L',{y:-12,j:.8}),...H('M',{y:-18,j:.8}),...H('R',{y:-12,j:.8})}],[6.5,{...H3({y:0,j:.2})}],
      [6.7,{...H('L',{y:-10,j:.6}),...H('M',{y:-14,j:.6}),...H('R',{y:-10,j:.6})}],[6.9,{...H3({y:0,j:.1})}],
      [7.25,{...H('L',{y:-20,j:.3,tg:1,r:-12}),...H('R',{y:-20,j:.3,tg:1.2,r:12})}],[7.6,{...H3({y:0,j:0,tg:0,r:0,look:0})}],[8,{}]])
    // 三顆頭一起打到小偷：脖子彈開以後，左、右、上三張臉夾住他的頭（臉露在中間）
    const top=cpt(C,0,-36,true), fcw=faceOf(C)
    const hit=e(4.55,.12)*(1-e(4.85,.4))
    aim(D,'L',[fcw[0]-80,fcw[1]+4],hit,'head');aim(D,'M',[fcw[0]-4,fcw[1]-84],hit,'head');aim(D,'R',[fcw[0]+80,fcw[1]+4],hit,'head')
    const knot=t>3.6&&t<4.55
    // 打結：左右兩條脖子像麻花一樣扭在一起（越扭越緊），兩顆頭換了邊
    const kn=span(3.36,4.5,.06)
    let braid:ReactNode=null
    if(kn>0){
      const cl=neckCurve(D,'L'), cr=neckCurve(D,'R')
      const BL=wpt(D,cl.bx,cl.by), BRt=wpt(D,cr.bx,cr.by), HL=headOf(D,'L'), HR=headOf(D,'R')
      const chin=(H:readonly [number,number],B:readonly [number,number]):P=>{const dx=B[0]-H[0],dy=B[1]-H[1],l=Math.hypot(dx,dy)||1;return [H[0]+dx/l*46,H[1]+dy/l*46]}
      const EL=chin(HL,BL), ER=chin(HR,BRt)
      const N=1+(t>3.75?1:0), W=28*D.s/.85
      const pt=(u:number,side:number):P=>{
        const m:P=[lerp((BL[0]+BRt[0])/2,(EL[0]+ER[0])/2,u),lerp((BL[1]+BRt[1])/2,(EL[1]+ER[1])/2,u)]
        const r=lerp(Math.hypot(BL[0]-BRt[0],BL[1]-BRt[1])/2+6,Math.hypot(EL[0]-ER[0],EL[1]-ER[1])/2,u*u*u)
        const c=-cos(PI*N*u)*side
        return [m[0]+r*c,m[1]]
      }
      // 一段一段畫：同一段裡在前面的那條後畫；每段畫成一整條線，外框才不會一節一節
      const n=36, segs:ReactNode[]=[]
      const run=(i0:number,i1:number,side:number,col:string,key:string)=>{const d=seq(i1-i0+1).map(j=>{const q=pt((i0+j)/n,side);return `${j?'L':'M'}${q[0]} ${q[1]}`}).join('');return <g key={key}>
        <path d={d} fill="none" stroke={ink} strokeWidth={W+10} strokeLinecap="round" strokeLinejoin="round"/>
        <path d={d} fill="none" stroke={col} strokeWidth={W} strokeLinecap="round" strokeLinejoin="round"/></g>}
      let i0=0
      for(let i=1;i<=n;i++){const f=(j:number)=>sin(PI*N*(j+.5)/n)>0?1:-1
        if(i===n||f(i)!==f(i0)){const fr=f(i0);segs.push(run(i0,i,-fr,'#5248b4','b'+i0),run(i0,i,fr,'#7d74e0','f'+i0));i0=i}}
      braid=<g opacity={Math.min(1,kn*3)}>{segs}</g>
    }
    const laugh=t>5.8&&t<7.2
    const F=faces({L:hf(knot?'cross':laugh?'happy':t>4.6&&t<5.4?'mad':t>.8&&t<3.6?'wide':'half',laugh?'grin':knot?'wavy':t>.8&&t<3.6?'o':'smile'),
      M:hf(knot?'cross':laugh?'happy':t>4.6&&t<5.4?'mad':t>.8&&t<3.6?'wide':'open',laugh?'grin':knot?'wavy':t>.8&&t<3.6?'o':'flat'),
      R:hf(knot?'cross':laugh?'happy':t>4.6&&t<5.4?'mad':t>.8&&t<3.6?'wide':'open',laugh?'grin':knot?'wavy':'tongue')})
    const CF=t<1.5?cf(t<.6?'shock':'grin','open'):t<2.9?cf('grin','sly'):t<4.6?cf('grin','sly'):t<4.94?cf('shock','wide'):t<5.4?cf('shock','squeeze'):t<6.6?cf('frown','dizzy'):t<7.8?cf('frown','open'):cf('smile','open')
    const Cv={...C,look:t>5.6&&t<6.7?2:C.look}
    return {D,F,C:Cv,CF,crack:CR,onDog:braid,front:<>
      <At x={sw[0]} y={sw[1]} w={sd} s={2.1}><Swallow t={t} flap={flap}/></At>
      <Pop x={fcw[0]} y={fcw[1]-150} k={k(4.66,.35)}/>
      {t>5.4&&t<6.7&&<Dizzy x={top[0]} y={top[1]-30} t={t} s={.8}/>}
      {t>5.95&&t<6.55&&seq(4).map(i=>{const kk=k(5.95+i*.15,.15);return kk>0&&kk<1?<Spark key={i} x={sw[0]+20} y={sw[1]+16} s={.4*(1-kk)} r={i*40}/>:null})}
    </>}
  }
  case 'look:豹':{
    // 小偷指右邊「看！」→ 豹子從門後衝出來，在門前擺姿勢 → 豹子繞著三頭犬跑圈，好快！三顆頭跟著轉、整隻原地打轉 → 小偷趁機溜到狗肚子底下 →
    // 三頭犬轉昏了，跳起來一屁股坐下去，剛好坐在小偷身上（只露出手腳亂揮）→ 豹子也昏了，晃晃地走掉 → 三頭犬站起來，小偷啵一聲彈回原形，暈暈地走回去
    const LP:P=[505,405]
    let lx=860, ly=405, lw=-1, ls=1, lrun=1, back=false, ldz=0, lcr=0, lr=0
    const th0=Math.acos((LP[0]-330)/230)
    if(t<.4){lx=860}
    else if(t<1.2){lx=lerp(860,LP[0],smooth((t-.4)/.8));lrun=1}
    else if(t<3.1){lx=LP[0];lrun=0;lcr=.4+.3*sin(t*5);ly=405-(t>2.1&&t<2.5?30*sin(PI*(t-2.1)/.4):0)}
    else if(t<4.5){const th=th0+2*PI*2*smooth((t-3.1)/1.4);lx=330+240*cos(th);ly=402+24*sin(th);back=sin(th)<0;ls=back?.82:1;lw=sin(th)>0?-1:1}
    else if(t<5.9){const u=(t-4.5)/1.4;lx=lerp(330+240*cos(th0+4*PI),880,u*u);lrun=.5;ldz=1;lw=1;lr=10*sin(t*9);ly=405}
    else lx=900
    const C=track(t,{...CB},[
      [0,{}],[.2,{aR:120,eR:-10,hop:10,sq:1.05,look:6}],[.45,{hop:0,sq:1}],[1.3,{aR:110}],[1.6,{aR:20,eR:0,look:0}],
      [2.9,{}],[3.1,{crouch:.6,tip:1,aL:130,eL:-60,aR:130,eR:-60}],[4.45,{x:330,crouch:.6}],
      [4.6,{crouch:0,tip:0,aL:165,eL:-10,aR:165,eR:-10,up:8}],
      [4.74,{}],[4.8,{flat:.86,aL:92,eL:0,aR:92,eR:0,lL:70,lR:70,reach:1.3,up:0}],
      [6.1,{flat:.86}],[6.25,{flat:0,sq:1.25,hop:50,aL:150,aR:150,lL:0,lR:0,reach:1}],[6.42,{sq:.9,hop:0}],[6.55,{sq:1}],
      [6.9,{x:260,r:-12,hr:-10}],[7.2,{x:190,r:10,hr:10}],[7.5,{x:TX,r:-6,hr:-6}],[7.7,{r:0,hr:0,aL:20,aR:20,eL:0,eR:0}],[8,{}]])
    // 手腳在屁股底下亂揮
    const wig=span(4.85,6.1,.1)
    const Cw={...C,aL:C.aL+22*wig*sin(t*22),aR:C.aR+22*wig*sin(t*22+1.5),lL:C.lL+18*wig*sin(t*19),lR:C.lR+18*wig*sin(t*19+2)}
    const spinK=span(3.1,4.5,.2)
    const th=th0+2*PI*2*smooth((t-3.1)/1.4)
    const D=track(t,{...DG},[
      [0,{}],[.3,{...H3({look:6})}],[1.2,{...H('L',{x:20,r:10}),...H('M',{x:24,y:-14,r:12}),...H('R',{x:30,y:-10,r:18})}],
      [3.0,{...H3({x:0,r:0,y:0})}],
      [4.45,{hop:0,sq:1}],[4.62,{hop:64,sq:1.05}],[4.78,{hop:-24,sq:.84}],[4.95,{hop:-20,sq:.9}],
      [5.5,{...H3({y:20,up:-8})}],[5.8,{...H3({y:26,up:-8})}],
      [6.1,{hop:-20,sq:.9}],[6.28,{hop:30,sq:1.05,...H3({y:-10,up:0})}],[6.45,{hop:0,sq:1,...H3({y:0})}],
      [7.0,{...H3({look:-8})}],[7.6,{...H('L',{y:-10,j:.5}),...H('M',{y:-14,j:.5}),...H('R',{y:-10,j:.5})}],[8,{...H3({y:0,j:0,look:0})}]])
    if(spinK>0){
      HEADS.forEach((h,i)=>{D[hk(h,'x')]+=spinK*(90*cos(th+i*.5)-0);D[hk(h,'r')]+=spinK*30*cos(th+i*.5);D[hk(h,'y')]+=spinK*(-20+14*sin(th*2+i))})
      D.rock+=spinK*10*sin(th);D.hop+=spinK*16*abs(sin(th*2));D.tail+=spinK*40*sin(th)
    }
    const dz=t>3.9&&t<6.5
    const F=faces({L:hf(dz?'dizzy':t>.3&&t<3.9?'wide':'half',dz?'wavy':t>.3&&t<3.9?'o':'smile'),M:hf(dz?'dizzy':'wide',dz?'wavy':t>.3&&t<3.9?'o':'flat'),R:hf(dz?'dizzy':'wide',dz?'wavy':'tongue')})
    const CF=t<1.6?cf(t<.6?'shock':'grin','open'):t<4.6?cf('grin','sly'):t<4.8?cf('shock','wide'):t<6.1?cf('strain','squeeze'):t<7.6?cf('wavy','dizzy'):cf('smile','open')
    const leo=<At x={lx} y={ly} w={lw} s={ls*1.15}><g transform={`rotate(${lr})`}><Leopard t={t} run={lrun} dizzy={ldz} crouch={lcr} wink={t>1.6&&t<2.6?1:0}/></g></At>
    const dust=(at:number,x:number)=><Puff x={x} y={404} k={k(at,.5)} s={.45} color="#fff4d6" edge="#e0c98a"/>
    // 被坐扁的時候：身體整個在狗屁股底下，只看到兩隻手、兩隻腳、尾巴從旁邊伸出來亂揮
    const under=t>=4.8&&t<6.12
    const paws=under?<g stroke={ink} strokeLinecap="round" strokeLinejoin="round">
      {sides.map(s=>{const a=s*(12*sin(t*22+s)), x0=330+s*60, x1=330+s*(124+8*sin(t*18+s)), y1=392+a
        return <g key={s}><path d={`M${x0} 398L${x1} ${y1}`} strokeWidth="24"/><path d={`M${x0} 398L${x1} ${y1}`} stroke={COAT} strokeWidth="14"/>
          <circle cx={x1} cy={y1} r={11} fill={CREAM} strokeWidth="4.5"/></g>})}
      {sides.map(s=><ellipse key={'f'+s} cx={330+s*(34+6*sin(t*20+s))} cy={420+3*sin(t*24+s)} rx={14} ry={8} fill={CREAM} strokeWidth="4.5"/>)}
      <path d={`M300 404Q250 ${396+10*sin(t*9)} 236 ${372+8*sin(t*7)}`} fill="none" strokeWidth="18"/><path d={`M300 404Q250 ${396+10*sin(t*9)} 236 ${372+8*sin(t*7)}`} fill="none" stroke={COAT} strokeWidth="10"/>
    </g>:null
    return {D,F,C:under?{...Cw,s:.001}:Cw,CF,crack:CR,catBack:t>4.6&&t<6.2,behind:<>{back&&t>3.1&&t<4.5&&leo}{paws}</>,front:<>
      {!(back&&t>3.1&&t<4.5)&&t>.4&&t<5.9&&leo}
      {t>3.1&&t<4.5&&seq(3).map(i=><path key={i} d={`M${lx+lw*80} ${ly-70+i*22}h${lw*(50+i*14)}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".9"/>)}
      {dust(1.15,LP[0]-60)}{dust(4.78,250)}{dust(4.78,410)}
      {t>4.5&&t<5.9&&<Dizzy x={lx+lw*66} y={ly-120} t={t} s={.7}/>}
      {t>4.0&&t<6.3&&<Dizzy x={headOf(D,'M')[0]} y={headOf(D,'M')[1]-70} t={t} s={1}/>}
      {t>6.4&&t<7.7&&<Dizzy x={cpt(C,0,-40,true)[0]} y={cpt(C,0,-40,true)[1]} t={t} s={.8}/>}
      <Pop x={C.x} y={360} k={k(6.22,.35)}/>
      {t>5.3&&t<6.1&&<Ask x={headOf(D,'M')[0]+50} y={headOf(D,'M')[1]-60} s={.8}/>}
    </>}
  }
  case 'tired':{
    // 愛睡的頭打一個大哈欠，另外兩顆頭跟著打（小偷也跟著打）→ 愛睡的頭垂下去 → 老大用鼻子把它頂起來，眼睛張開一下又閉上 →
    // 愛吃的頭從上面繞過去，用鼻子撐它的眼皮 → 又打一個大哈欠，整顆頭倒下去睡著了 → 小偷想到好點子（頭上一顆星），搓手偷笑
    const D=track(t,{...DG},[
      [0,{}],[.45,{...H('L',{y:-34,r:-14,j:1.9,ear:.7})}],
      [.75,{...H('M',{y:-22,j:1.4})}],[.95,{...H('L',{y:-10,j:.4,ear:0}),...H('R',{y:-20,j:1.4,r:10})}],
      [1.2,{...H('M',{y:0,j:0}),...H('L',{y:0,j:0})}],[1.4,{...H('R',{y:0,j:0,r:0})}],
      [1.9,{...H('L',{x:-6,y:44,r:-34})}],
      [2.15,{...H('M',{x:-70,y:70,r:-20})}],[2.45,{...H('M',{x:-78,y:40,r:-10}),...H('L',{y:-6,r:-6})}],
      [2.7,{}],[3.2,{...H('L',{y:40,r:-30}),...H('M',{x:-74,y:80,r:-24})}],[3.4,{...H('M',{x:0,y:0,r:0})}],
      [3.6,{...H('R',{x:-80,y:-70,r:-30})}],[3.85,{...H('R',{x:-160,y:-30,r:-40}),...H('L',{y:20,r:-20})}],
      [4.05,{...H('L',{y:-26,r:-6,j:2.0,ear:.6}),...H('R',{x:-120,y:-60,r:-30})}],
      [4.35,{...H('R',{x:0,y:0,r:0}),...H('L',{y:-20,j:1.8})}],
      [4.6,{...H('L',{y:40,r:-30,j:0,ear:0})}],
      [4.9,{...H('M',{r:14,look:8}),...H('R',{r:-14,look:-8})}],[5.2,{...H('M',{r:8,ear:-.6}),...H('R',{r:-8,ear:-.6})}],
      [5.5,{...H('M',{r:0,look:-6,y:6,ear:0}),...H('R',{r:0,look:-6,y:6,ear:0})}],
      [5.7,{...H('M',{y:-18,j:1.3})}],[5.95,{...H('M',{y:6,j:0}),...H('R',{y:-16,j:1.2,r:8})}],
      [6.2,{...H('L',{y:36,r:-28}),...H('M',{look:-4}),...H('R',{look:-4,y:6,j:0,r:0})}]])
    const [lhx,lhy]=headOf(D,'L')
    const F=faces({
      L:hf(t<1.3?'shut':t<1.95?'half':t>2.4&&t<2.75?'wide':t<2.75?'shut':t>3.85&&t<4.0?'half':'shut',t<1.2&&t>.1?'open':t>3.95&&t<4.45?'open':t>4.6?'o':'smile'),
      M:hf(t>.6&&t<1.2?'shut':t>4.85&&t<5.5?'open':t>5.5?'half':'open',t>.6&&t<1.2?'open':t>5.1&&t<5.5?'frown':'flat'),
      R:hf(t>.8&&t<1.35?'shut':t>5.5?'half':'open',t>.8&&t<1.35?'open':'tongue')})
    const yawn=span(.5,1.25,.2)
    const C=track(t,{...CB},[
      [0,{}],[.9,{aL:170,eL:-40,aR:170,eR:-40,sq:1.06,hr:-10}],[1.4,{aL:20,eL:0,aR:20,eR:0,sq:1,hr:0}],
      [2.5,{}],[2.7,{aR:150,eR:-110,r:-6}],[3.4,{}],[3.6,{aR:20,eR:0,r:0}],
      [4.6,{}],[4.75,{hop:24,ear:1,aR:175,eR:-20}],[4.9,{hop:0}],[5.1,{ear:0,aR:20,eR:0}],
      [5.3,{aL:125,eL:-85,aR:125,eR:-85,crouch:.3,r:6}],[6.2,{}]])
    const rub=span(5.3,9,.2)
    const Cr={...C,aL:C.aL+16*rub*sin((t-6.2)*16),aR:C.aR-16*rub*sin((t-6.2)*16),hop:C.hop+10*rub*abs(sin((t-6.2)*9)),hr:C.hr+6*rub*sin((t-6.2)*9)}
    const CF=t<.75?cf('smile','open'):t<1.4?cf('shock','shut'):t<2.6?cf('smile','open'):t<3.6?cf('laugh','happy'):t<4.6?cf('smile','open'):t<5.2?cf('o','wide'):cf('grin','sly')
    return {D,F,C:Cr,CF,crack:CR,front:<>
      {t>1.5&&t<2.15&&<Snore x={lhx-34} y={lhy+18} t={t} s={.8}/>}
      {t>2.8&&t<3.5&&<Snore x={lhx-34} y={lhy+18} t={t} s={.8}/>}
      {t>4.6&&<Snore x={lhx-34} y={lhy+18} t={t} s={.8} big={1+.6*k(4.6,1.6)}/>}
      {t>2.45&&t<2.75&&<Spark x={lhx} y={lhy-70} s={.8} r={t*200}/>}
      {yawn>0&&<path d={`M${cpt(C,8,-6,true)[0]} ${cpt(C,8,-6,true)[1]}h0`} stroke="none"/>}
      {t>4.7&&t<5.6&&<Spark x={cpt(C,0,-60,true)[0]} y={cpt(C,0,-60,true)[1]-20*k(4.7,.3)} s={1.3*Math.min(1,(t-4.7)*5)} r={t*90}/>}
    </>}
  }
  case 'plan':{
    // 小偷摀著嘴偷笑（肩膀一抖一抖）→ 把布袋放到前面、打開 → 整顆頭鑽進去找，東西一樣一樣往後丟（襪子、小鴨、鬧鐘、枕頭、香蕉皮）→
    // 探出頭來比「睡覺」的手勢（三顆頭的計畫）→ 又鑽回去找，屁股一扭一扭
    const SK:P=[TX+44,404]
    const C0=track(t,{...endOf('tired',6.2).C},[
      [0,{}],[.25,{aL:20,eL:0,hop:0,crouch:0,r:0}],[.4,{w:-1}],[.95,{w:-1}],[1.0,{w:1}],
      [1.0,{}],[1.15,{sack:0}],
      [1.55,{crouch:.6,r:20}],[1.85,{r:62,crouch:1,hr:14}],
      [4.3,{r:62}],[4.55,{r:0,crouch:0,hr:0,hop:18}],[4.7,{hop:0}],
      [4.8,{hr:-22}],[5.15,{hr:-22}],[5.3,{hr:0}],
      [5.55,{r:62,crouch:1,hr:14}],[6.2,{}]])
    // 肩膀一抖一抖地偷笑；鑽進布袋時屁股扭
    const sn=span(.15,1.0,.1), dig=span(1.85,4.3,.15)+e(5.55,.2)
    let C={...C0,sq:C0.sq+.05*sn*sin(t*30),hop:C0.hop+4*sn*abs(sin(t*15)),x:C0.x+5*dig*sin((t-6.2)*12),r:C0.r+5*dig*sin((t-6.2)*12)}
    if(t<1.0)C=reachTo(C,cpt(C,10,20,true),e(.1,.2),1)
    if(t>=1.0&&t<1.3)C=reachTo(C,[SK[0],SK[1]-60],e(1.0,.15),1)
    if(dig>0)C=reachTo(C,[SK[0]+4*sin(t*20),SK[1]-40],dig)
    if(t>4.75&&t<5.3)C=reachTo(C,cpt(C,-30,4,true),span(4.75,5.3,.12))
    const SI:P=[SK[0],SK[1]-56]
    const junk=[[2.15,0],[2.65,1],[3.15,2],[3.65,3],[4.05,4],[5.85,0]] as const
    const D=track(t,{...endOf('tired',6.2).D},[
      [0,{}],[.4,{...H('M',{x:-60,y:20,r:-24,look:-8}),...H('R',{x:-40,y:12,r:-18,look:-8})}],[.8,{...H('M',{x:-50,y:14,r:-14}),...H('R',{x:-30,y:6,r:-10})}],[1.2,{...H('M',{x:0,y:0,r:0}),...H('R',{x:0,y:0,r:0})}],
      [2.3,{...H('M',{x:-30,y:-20,r:-16,up:6}),...H('R',{x:-20,y:-16,r:-14,up:6})}],
      [2.8,{...H('M',{x:-50,y:-40,r:-26,up:8}),...H('R',{x:-36,y:-30,r:-24})}],
      [3.3,{...H('M',{x:-34,y:-30,r:-12}),...H('R',{x:-50,y:-44,r:-30})}],
      [3.8,{...H('M',{x:-56,y:-36,r:-26}),...H('R',{x:-30,y:-26,r:-16})}],
      [4.4,{...H('M',{x:-20,y:0,r:0,up:0}),...H('R',{x:-14,y:0,r:0,up:0})}],
      [4.9,{...H('M',{r:-20}),...H('R',{r:20})}],[5.2,{...H('M',{r:-10}),...H('R',{r:10})}],
      [5.6,{...H('M',{x:-24,y:10,r:-8,look:-8}),...H('R',{x:-18,y:10,r:-8,look:-8})}],[6.2,{...H('M',{x:-30,y:14,r:-12}),...H('R',{x:-24,y:12,r:-10})}]])
    const [lhx,lhy]=headOf(D,'L')
    const F=faces({L:hf('shut','o'),M:hf(t<1.2?'half':'open',t>2.2&&t<4.3?'o':'flat'),R:hf(t<1.2?'half':t>2.2&&t<4.3?'wide':'open','tongue')})
    const CF=t<1.0?cf('laugh','happy'):t<1.8?cf('grin','sly'):t<4.5?cf('grin','sly'):t<5.35?cf('smile','shut'):cf('grin','sly')
    return {D,F,C,CF,crack:CR,front:<>
      {t>=1.0&&t<1.15&&sackAt(toss((t-1.0)/.15,cpt(C,-36,-66),[SK[0],SK[1]-60],30) as P,1.1)}
      {t>=1.15&&sackAt([SK[0],SK[1]-34],1.35,0,e(1.4,.3))}
      <Snore x={lhx-34} y={lhy+18} t={t} s={.8} big={1.4}/>
      {junk.map(([at,i])=>{const kk=k(at,.75);if(kk<=0||kk>=1)return null;const [x,y]=toss(kk,SI,[-70,120+40*i],150);return <At key={at} x={x} y={y} r={kk*500} s={1.1}><Junk i={i} t={t}/></At>})}
      {t>4.8&&t<5.35&&seq(2).map(i=>{const g=((t-4.8)*1.6+i*.5)%1;const [hx,hy]=cpt(C,0,-50,true);return <At key={i} x={hx-20-30*g} y={hy-30-40*g} s={.5+.5*g}>
        <path d="M-10 -10H10L-10 10H10" fill="none" stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity={1-g}/></At>})}
      {t>4.85&&t<5.5&&<Ask x={headOf(D,'M')[0]+30} y={headOf(D,'M')[1]-80} s={.8}/>}
    </>}
  }
  case 'night:黑':{
    // 小偷從布袋裡抽出一把大黑傘 → 像丟標槍一樣丟過去，插在三頭犬後面，啵！撐開——傘底下是夜空和星星 →
    // 三顆頭抬頭看「天黑了」，一顆一顆睡著（老大點頭點到一半還驚醒一次）→ 睡著了還一直有戲：
    // 愛睡的頭的鼻涕泡越吹越大，破掉噴到湊過來看的小偷；老大打呼把傘吹得一收一開、睡夢裡小聲叫；小偷擦乾淨，退回去比讚
    const P=endOf('plan',6.2)
    const C0=track(t,{...P.C},[
      [0,{}],[.35,{r:0,crouch:0,hr:0,hop:22,sq:1.06,aL:20,eL:0,aR:20,eR:0,reach:1}],[.5,{hop:0,sq:1}],
      [.8,{r:-16,hr:-8}],[1.0,{r:16,hr:6}],[1.2,{r:0,hr:0}],
      [2.0,{}],[2.3,{crouch:.5}],[2.6,{crouch:.5,sack:1}],[3.0,{crouch:.3,x:110}],
      [3.2,{tip:1,crouch:.5}],[3.9,{x:188,tip:1}],[4.0,{tip:0,crouch:.2}],
      [4.8,{r:10,hr:10}],[5.5,{r:16,hr:14}],
      [5.75,{r:-14,hop:8,sq:.94,hr:-14}],[5.9,{r:0,hop:0,sq:1,hr:0}],
      [6.5,{crouch:.5}],[7.2,{x:TX,tip:1,r:0}],[7.3,{tip:0,crouch:0}],[7.45,{hop:20,sq:1.05}],[7.6,{hop:0,sq:1}],[7.8,{crouch:.2}],[8,{crouch:.5}]])
    // 傘：.35～1.0 拿在右手、1.0 丟出去、1.45 插進地上、1.6 撐開
    const thrown=k(1.0,.45)
    let C=C0
    if(t<1.0)C=reachTo(C,cpt(C,40,-150-30*e(.5,.3)),e(0,.3)*(1-e(.85,.15)),1)
    if(t>=.82&&t<1.1)C=reachTo(C,cpt(C,40,-140),1,1)
    if(t>=2.0&&t<2.6)C=reachTo(C,[TX+44,370],span(2.0,2.6,.15),1)
    if(t>=2.6&&t<3.0)C=reachTo(C,cpt(C,10,16,true),span(2.6,3.0,.1),1)
    const P0=endOf('plan',6.2), [lx0,ly0]=headOf(P0.D,'L')
    if(t>=4.0&&t<4.75)C=reachTo(C,[lx0-34+16*sin(t*22),ly0+36],span(4.0,4.75,.1),1)
    if(t>=5.9&&t<6.5)C=reachTo(C,cpt(C,8,10,true),span(5.9,6.5,.1))
    if(t>=7.3&&t<7.85){const u=span(7.3,7.85,.1);C={...C,aR:lerp(C.aR,172,u),eR:lerp(C.eR,-10,u),aL:lerp(C.aL,172,u),eL:lerp(C.eL,-10,u)}}
    if(t>=7.85){const u=e(7.85,.15);C={...C,aL:lerp(172,130,u),eL:lerp(-10,-60,u),aR:lerp(172,130,u),eR:lerp(-10,-60,u)}}
    const sackK=t>=2.6?1:0
    C={...C,sack:sackK}
    const hand=handOf(C,1)
    const UP:P=[UX,398]
    let fur:ReactNode=null
    if(t<1.0)fur=<At x={hand[0]} y={hand[1]+12} s={1.35} r={lerp(0,-30,e(.55,.3))+lerp(0,60,e(.85,.15))}><Furled/></At>
    else if(t<1.45){const [x,y]=toss(smooth(thrown),hand,UP,190);fur=<At x={x} y={y} s={lerp(1.35,2,thrown)} r={lerp(30,0,thrown)}><Furled/></At>}
    else if(t<1.62)fur=<At x={UP[0]} y={UP[1]} s={2} r={8*sin((t-1.45)*60)*(1-(t-1.45)/.17)}><Furled/></At>
    const umb=t<1.62?undefined:track(t,{o:0},[[1.62,{o:.2}],[1.76,{o:1.12}],[1.9,{o:.96}],[2.0,{o:1}],
      [4.75,{o:1}],[4.95,{o:.74}],[5.15,{o:1.04}],[5.25,{o:1}],[6.25,{o:1}],[6.45,{o:.72}],[6.65,{o:1.05}],[6.75,{o:1}]]).o
    const swing=span(1.7,2.6,.2)+span(4.8,5.6,.2)+span(6.3,7.2,.2)
    const D=track(t,{...P.D},[
      [0,{}],[.4,{...H('M',{y:-10,ear:.6}),...H('R',{y:-8})}],[1.2,{...H('M',{x:-10,y:-20,r:-20,look:-8,up:4}),...H('R',{x:0,y:-16,r:-10,look:-8,up:4})}],
      [1.5,{...H('M',{x:0,r:0}),...H('R',{x:0,r:0})}],[1.8,{...H('M',{y:-36,up:9,ear:0}),...H('R',{y:-30,up:9}),hop:10}],[2.0,{hop:0}],
      [2.7,{...H('M',{y:-26,up:6}),...H('R',{y:-22,up:6})}],
      [2.95,{...H('R',{y:-40,j:1.3,r:10})}],[3.3,{...H('R',{y:-10,j:0})}],[3.5,{...H('R',{y:34,r:24,up:0,look:0})}],
      [3.6,{...H('M',{y:20,r:6,up:0,look:0})}],[3.85,{...H('M',{y:-20,r:-4,ear:1,j:.6})}],[4.0,{...H('M',{j:0,ear:0})}],[4.4,{...H('M',{y:30,r:6}),tail:90,wag:.25}],
      [6.75,{}],[6.85,{...H('M',{y:22,j:.5,ear:.8}),fl:-14}],[6.95,{...H('M',{y:30,j:0,ear:0}),fl:0}],[7.05,{...H('M',{y:22,j:.5,ear:.8}),fr:14}],[7.15,{...H('M',{y:30,j:0,ear:0}),fr:0}],
      [7.3,{...H('M',{y:24,j:.4,ear:.6})}],[7.45,{...H('M',{y:30,j:0,ear:0})}],[8,{}]])
    // 睡著了在呼吸
    const br=e(3.5,.6)
    D.sq+=.025*br*sin(t*3.2);D.Ly+=3*br*sin(t*3.2);D.My+=3*br*sin(t*3.2+1);D.Ry+=3*br*sin(t*3.2+2)
    const F=faces({L:hf('shut','o'),
      M:hf(t<1.6?'open':t<2.7?'half':t>3.85&&t<4.0?'wide':t<3.6?'half':'shut',t>3.85&&t<4.0?'o':t>6.8&&t<7.5?'o':t<1.6?'flat':'smile'),
      R:hf(t<1.6?'open':t<2.95?'half':'shut',t>2.95&&t<3.3?'open':'tongue')})
    const CF=t<.6?cf('grin','happy'):t<1.3?cf('grin','sly'):t<2.0?cf('o','wide'):t<3.0?cf('shh','sly'):t<5.6?cf('grin','sly'):t<6.5?cf('bleh','squeeze'):t<7.3?cf('grin','sly'):cf('grin','happy')
    const [lhx,lhy]=headOf(D,'L'), [mhx,mhy]=headOf(D,'M'), [rhx,rhy]=headOf(D,'R')
    // 鼻涕泡：越吹越大 → 5.6 破掉 → 一坨飛到小偷臉上（5.75 黏在臉上，6.4 擦掉）
    const bub=t<5.6?.4+1.6*smooth((t-3.4)/2.2):0
    const fc=faceOf(C)
    const goo=k(5.6,.15)
    return {D,F,C,CF,crack:CR,umb,swing,behind:t<1.62&&t>=1.0?fur:null,front:<>
      {t<2.42&&sackAt([TX+44,370],1.35,0,1-e(2.2,.2))}
      {t>=2.42&&t<2.6&&sackAt(toss((t-2.42)/.18,[TX+44,340],cpt(C,-36,-66),40) as P,1.1)}
      {t<1.0&&fur}
      {t>3.5&&<Snore x={rhx+30} y={rhy+20} t={t+1} s={.7}/>}
      {t>4.4&&<Snore x={mhx-26} y={mhy+24} t={t+2} s={.8}/>}
      {bub>0&&<g><circle cx={lhx-40-14*bub} cy={lhy+22} r={6+16*bub*(1+.06*sin(t*6))} fill="#e6f6ffcc" stroke="#7fb8d8" strokeWidth="3"/>
        <circle cx={lhx-46-18*bub} cy={lhy+14} r={2+3*bub} fill="#fff"/></g>}
      {t>=5.6&&t<5.75&&<At x={lerp(lhx-70,fc[0],goo)} y={lerp(lhy+20,fc[1],goo)-30*sin(PI*goo)}><circle r={12} fill="#d6f0c8" stroke="#8fbf7f" strokeWidth="3"/></At>}
      <Pop x={lhx-70} y={lhy+20} k={k(5.6,.3)} color="#cfeefb"/>
      {t>=5.75&&t<6.4&&<At x={fc[0]} y={fc[1]+4} s={1-e(6.1,.3)}><path d="M-26 -10Q-10 -30 10 -18Q30 -22 26 0Q30 18 6 14Q-14 22 -24 8Q-36 0 -26 -10Z" fill="#d6f0c8" stroke="#8fbf7f" strokeWidth="3" opacity=".9"/></At>}
      {seq(3).map(i=><Bark key={i} x={mouthOf(D,'M')[0]-6} y={mouthOf(D,'M')[1]} k={k(6.85+i*.2,.3)} s={.7}/>)}
      <Pop x={UP[0]} y={UP[1]-10} k={k(1.45,.3)} color="#fff"/>
      <Pop x={UX} y={UY+60} k={k(1.62,.35)} color="#fff36b"/>
      {t>4.75&&t<5.2&&seq(3).map(i=><path key={i} d={`M${mhx-10} ${mhy-40-i*16}q${10+i*4} ${-18-i*6} ${0} ${-36-i*8}`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity={1-k(4.75+i*.05,.4)}/>)}
      {t>6.25&&t<6.7&&seq(3).map(i=><path key={i} d={`M${mhx-10} ${mhy-40-i*16}q${10+i*4} ${-18-i*6} ${0} ${-36-i*8}`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity={1-k(6.25+i*.05,.4)}/>)}
    </>}
  }
  case 'night:冷':{
    // 小偷從布袋裡拉出一朵綁著線的雪雲，放它飄到三顆頭上 → 下雪了，三顆頭頭頂積雪、冷得發抖（小偷湊近偷笑）→
    // 三顆頭一個接一個「哈——」往後仰 → 哈啾！三顆頭一起噴，小偷被噴飛，頭朝下插進雪堆，兩隻腳在外面踢 → 雪雲也被吹走 →
    // 三頭犬抖掉身上的雪；小偷從雪堆跳出來，像狗一樣甩掉身上的雪，氣呼呼走回布袋，又鑽進去找
    const P=endOf('plan',6.2)
    const C0=track(t,{...P.C},[
      [0,{}],[.35,{r:0,crouch:0,hr:0,hop:22,sq:1.06,aL:20,eL:0,aR:20,eR:0,reach:1}],[.5,{hop:0,sq:1}],
      [1.5,{}],[2.4,{x:205,r:0}],[2.6,{}],
      [3.4,{}],[3.55,{hop:14,ear:1,sq:1.05}],[3.7,{hop:0,x:190,ear:0,sq:1}],
      [3.88,{}],[4.2,{x:120,hop:80,r:300}],[4.5,{x:78,hop:0,r:540}],
      [5.4,{}],[5.65,{x:84,hop:60,r:720,sq:1.1}],[5.82,{hop:0,sq:.9}],[5.95,{sq:1}],
      [6.1,{hr:-20}],[6.2,{hr:20}],[6.3,{hr:-20}],[6.4,{hr:20}],[6.5,{hr:-10}],[6.6,{hr:0}],
      [7.2,{x:TX,run:.4}],[7.3,{run:0}],[7.6,{r:722,crouch:1,hr:14}],[8,{}]])
    // 7.3 以後回到鑽進布袋找東西的姿勢（跟 plan 的最後一格一樣）
    const back=e(7.3,.3)
    let C={...C0,r:t>=7.3?lerp(720,P.C.r+720,back):C0.r,hr:t>=7.3?lerp(0,P.C.hr,back):C0.hr,crouch:t>=7.3?lerp(0,P.C.crouch,back):C0.crouch}
    if(t>=7.3)C={...C,aL:lerp(C.aL,P.C.aL,back),eL:lerp(C.eL,P.C.eL,back),aR:lerp(C.aR,P.C.aR,back),eR:lerp(C.eR,P.C.eR,back),reach:lerp(C.reach,P.C.reach,back)}
    if(t<.9)C=reachTo(C,cpt(C,30,-150),span(.1,.9,.2),1)
    const legsUp=t>=4.5&&t<5.4
    if(legsUp)C={...C,lL:30*sin(t*20),lR:30*sin(t*20+2)}
    if(t>1.5&&t<3.4)C={...C,aL:125+16*sin(t*16),eL:-85,aR:125-16*sin(t*16),eR:-85}
    const dig=e(7.6,.2)
    C={...C,x:C.x+5*dig*sin((t-8)*12),r:C.r+5*dig*sin((t-8)*12)}
    // 雪雲：.9 放手 → 飄到三顆頭上面 → 3.9 被噴嚏吹走
    const CLD:P=[345,92]
    const hand=handOf(C,1)
    const rel=e(.9,.6)
    let cl:P=[lerp(hand[0],CLD[0],rel),lerp(hand[1]-50,CLD[1],rel)-40*sin(PI*rel)]
    let cs=lerp(.42,1.1,rel), cr=0
    if(t>3.9){const u=e(3.9,.8);cl=[lerp(CLD[0],-120,u),lerp(CLD[1],-60,u)];cs=1.1-.5*u;cr=-200*u}
    const snow=span(1.4,3.9,.3)
    const cap=t<3.86?smooth((t-1.6)/1.2):0
    const D=track(t,{...P.D},[
      [0,{}],[.5,{...H('M',{x:-20,y:0,up:6}),...H('R',{x:-10,y:-4,up:6})}],[1.4,{...H('M',{x:0,y:-10,up:8,r:0}),...H('R',{x:0,y:-8,up:8,r:0})}],
      [1.8,{...H('L',{y:0,r:-6,ear:-.5}),...H('M',{ear:-.6}),...H('R',{ear:-.6})}],
      [2.9,{}],[3.25,{...H('L',{y:-26,r:-22,j:.7})}],[3.45,{...H('M',{y:-34,r:-12,j:.7})}],[3.65,{...H('R',{y:-26,r:10,j:.7})}],[3.82,{...H3({j:.9})}],
      [3.9,{...H('L',{x:-30,y:20,r:-30,j:1.4}),...H('M',{x:-50,y:26,r:-24,j:1.4}),...H('R',{x:-80,y:20,r:-30,j:1.4}),hop:12,rock:-6,...H3({up:0})}],
      [4.2,{...H3({j:.2}),hop:0,rock:0}],[4.5,{...H3({x:0,y:0,r:0})}],
      [4.6,{rock:8}],[4.7,{rock:-8}],[4.8,{rock:8}],[4.9,{rock:-8}],[5.0,{rock:6}],[5.1,{rock:-4}],[5.2,{rock:0,...H3({ear:0})}],
      [6.0,{...H('M',{x:-24,y:10,r:-8,look:-8}),...H('R',{x:-18,y:10,r:-8,look:-8})}],
      [6.4,{...H('L',{y:-20,j:1.4})}],[6.8,{...H('L',{y:36,r:-28,j:0})}],
      [7.6,{...H('M',{x:-30,y:14,r:-12}),...H('R',{x:-24,y:12,r:-10})}],[8,{}]])
    if(t>1.6&&t<3.85){const sh=smooth((t-1.6)/.6);D.rock+=2.5*sh*sin(t*50);for(const h of HEADS)D[hk(h,'x')]+=3*sh*sin(t*47+h.charCodeAt(0))}
    {const u=e(7.4,.5);if(u>0)for(const key of Object.keys(D) as (keyof DP)[])D[key]=lerp(D[key],P.D[key],u)}
    const F=faces({
      L:hf(t>1.7&&t<2.9?'open':t>=2.9&&t<4.2?'squeeze':t>4.2&&t<6.6?'open':'shut',t>1.7&&t<2.9?'wavy':t>=2.9&&t<4.2?'open':t>4.2&&t<6.6?'frown':'o'),
      M:hf(t>=3.0&&t<4.2?'squeeze':'open',t>1.7&&t<3.0?'wavy':t>=3.0&&t<4.2?'open':'flat'),
      R:hf(t>=3.2&&t<4.2?'squeeze':'open',t>1.7&&t<3.2?'wavy':t>=3.2&&t<4.2?'open':'tongue')})
    const CF=t<1.5?cf('grin','happy'):t<3.5?cf('grin','sly'):t<3.9?cf('shock','wide'):t<5.6?cf('shock','squeeze'):t<6.6?cf('strain','squeeze'):t<7.3?cf('frown','open'):cf('grin','sly')
    const [lhx,lhy]=headOf(D,'L')
    // 雪堆：4.45 出現在左邊 → 5.6 小偷跳出來、雪堆散掉
    const pile=t<4.4?0:t<5.6?Math.min(1,(t-4.4)*9):1-e(5.6,.4)
    const snowy=t<5.6?0:1-e(5.95,.6)
    const blast=k(3.88,.5)
    return {D,F,C,CF,crack:CR,front:<>
      {sackAt([TX+44,370],1.35,0,1)}
      {t<4.7&&<g>
        {t<3.9&&<path d={`M${hand[0]} ${hand[1]}Q${lerp(hand[0],cl[0],.5)-20} ${lerp(hand[1],cl[1],.5)+40} ${cl[0]} ${cl[1]+10*cs}`} fill="none" stroke={ink} strokeWidth="3" opacity={1-rel*.6}/>}
        <At x={cl[0]} y={cl[1]} s={cs} r={cr}><SnowCloud t={t} face={t>3.3&&t<3.9?'shock':t>1.4?'grin':'o'}/></At>
      </g>}
      {snow>0&&seq(16).map(i=>{const g=((t*.9+i*.37)%1);return <Flake key={i} x={220+(i*53)%260+8*sin(t*3+i)} y={130+g*190} s={.8*snow*(1-g*.3)} r={t*90+i*30}/>})}
      {cap>0&&HEADS.map(h=>{const [x,y]=hpt(D,h,0,-44);const sc=D.s*HS*D[hk(h,'s')];return <At key={h} x={x} y={y} s={sc*cap} r={D[hk(h,'r')]}>
        <path d="M-40 6Q-38 -22 0 -26Q38 -22 40 6Q0 14 -40 6Z" fill="#fff" stroke="#9fc3ef" strokeWidth="4"/></At>})}
      {t>3.86&&t<4.4&&HEADS.map((h,i)=>{const [x,y]=hpt(D,h,0,-44);return seq(4).map(j=>{const kk=k(3.86,.5);return <Flake key={h+j} x={x+(j-1.5)*30*kk*2} y={y-60*kk+90*kk*kk} s={.9*(1-kk)} r={j*40+kk*200}/>})})}
      {blast>0&&blast<1&&HEADS.map((h,i)=>{const [mx,my]=mouthOf(D,h);return <g key={h}>
        <Puff x={lerp(mx,200,blast)} y={lerp(my,300,blast)} k={blast} s={.55}/>
        {seq(3).map(j=><path key={j} d={`M${mx-30-240*blast} ${my-20+j*20}h${-60}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={1-blast}/>)}</g>})}
      {pile>0&&<At x={78} y={414} s={pile}><path d="M-70 0Q-72 -40 -40 -56Q-10 -78 24 -60Q64 -50 70 0Z" fill="#fff" stroke="#9fc3ef" strokeWidth="5"/>
        <path d="M-40 -34Q-20 -46 0 -40M14 -48Q30 -50 44 -34" fill="none" stroke="#d6e6fb" strokeWidth="5"/></At>}
      <Puff x={84} y={380} k={k(5.6,.6)} s={.8} color="#fff" edge="#9fc3ef"/>
      {snowy>0&&<g opacity={snowy}>{seq(5).map(i=>{const [x,y]=cpt(C,[-20,10,-30,26,0][i],[-40,-30,-10,0,-60][i],true);return <circle key={i} cx={x} cy={y} r={9} fill="#fff" stroke="#9fc3ef" strokeWidth="3"/>})}</g>}
      {t>6.0&&t<6.7&&seq(6).map(i=>{const g=((t-6)*2+i*.17)%1;const [x,y]=faceOf(C);return <Flake key={i} x={x+(i%2?1:-1)*(30+60*g)} y={y-20+40*g} s={.6*(1-g)} r={i*50}/>})}
      {legsUp&&seq(2).map(i=>{const g=((t-4.5)*2+i*.5)%1;return <path key={i} d={`M${60+i*40} ${300-30*g}l${(i?8:-8)} -14`} stroke={ink} strokeWidth="4" strokeLinecap="round" opacity={1-g}/>})}
      {t>3.5&&t<3.9&&<Spark x={faceOf(C)[0]} y={faceOf(C)[1]-80} s={.8} r={t*300}/>}
    </>}
  }
  case 'tiptoe':{
    // 小偷踮腳尖走過去 → 老大打呼一吹，把他吹回去 → 他頂著風一步一步往前 → 愛睡的頭再打一聲呼，又被吹回去 →
    // 縮成一團從三顆頭底下鑽過去（憋氣、流汗）→ 抬腳跨過尾巴，尾巴在睡夢裡一甩，他嚇得跳起來 → 踮腳走到門口，伸手摸門環，偷偷握拳
    const N=endOf('night:黑',8)
    const C0=track(t,{...N.C},[
      [0,{}],[.15,{tip:1}],[1.0,{x:200}],
      [1.05,{tip:0,r:-18,fluff:.7,hr:-10}],[1.35,{x:150,r:-10,run:.3}],
      [1.5,{r:22,run:.7,fluff:.2,hr:6}],[2.3,{x:250,r:24}],
      [2.35,{r:-20,run:0,fluff:.8,hr:-12}],[2.65,{x:212,r:-6,hop:16}],[2.75,{hop:0}],
      [2.9,{crouch:1,r:14,fluff:0,hr:0,tip:1}],[3.7,{x:396,crouch:1}],
      [3.85,{crouch:.4,lR:-50,tip:0,r:0}],
      [4.05,{x:428}],[4.15,{hop:56,lR:0,lL:-40,sq:1.1,fluff:.9,ear:1}],[4.4,{x:478,hop:0,lL:0,sq:.92}],[4.5,{sq:1,crouch:.5}],
      [4.6,{tip:1,fluff:0,ear:0}],[5.35,{x:TD,tip:1}],[5.45,{tip:0,crouch:0,aL:20,eL:0,aR:20,eR:0}],
      [5.75,{aL:20}],[5.85,{aL:150,eL:-120,hop:8}],[5.95,{aL:120,hop:0}],[6.05,{aL:150,hop:6}],[6.2,{aL:20,eL:0,hop:0,look:-8}]])
    let C=reachTo(C0,RING,e(5.4,.3),1)
    if(t<2.9){const w=span(1.05,1.4,.1)+span(2.35,2.7,.1);C={...C,aL:C.aL+w*(150-C.aL),aR:C.aR+w*(150-C.aR),eL:C.eL*(1-w),eR:C.eR*(1-w)}}
    const D=track(t,{...N.D},[
      [0,{}],[.85,{...H('M',{y:16,j:0})}],[1.05,{...H('M',{y:8,j:.9})}],[1.4,{...H('M',{y:30,j:0})}],
      [2.15,{...H('L',{y:26,j:0})}],[2.35,{...H('L',{y:20,j:.9})}],[2.7,{...H('L',{y:36,j:0})}],
      [4.05,{tail:90}],[4.13,{tail:20,wag:1}],[4.35,{tail:90,wag:.25}],
      [5.4,{}],[5.6,{...H('R',{y:30,r:30})}],[5.9,{...H('R',{y:34,r:24})}],[6.2,{}]])
    breathe(D,t,8)
    const F=faces({L:hf('shut',t>2.3&&t<2.7?'open':'o'),M:hf('shut',t>1.0&&t<1.4?'open':'smile'),R:hf('shut','tongue')})
    const CF=t<1.05?cf('grin','sly'):t<1.45?cf('shock','squeeze'):t<2.3?cf('strain','squeeze'):t<2.8?cf('shock','squeeze'):t<3.85?cf('puff','wide'):t<4.5?cf('shock','wide'):t<5.45?cf('grin','sly'):cf('grin','happy')
    const [mhx,mhy]=headOf(D,'M'), [lhx,lhy]=headOf(D,'L'), [rhx,rhy]=headOf(D,'R')
    const umb=1-.26*a(1.0,.35)-.26*a(2.3,.35)
    const gust=(at:number,[x,y]:P)=>{const g=k(at,.45);return g>0&&g<1?seq(4).map(i=><path key={at+'_'+i} d={`M${x-20-120*g} ${y-10+i*18}h${-60}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={1-g}/>):null}
    return {D,F,C,CF,crack:CR,umb,swing:span(1.0,1.8,.2)+span(2.3,3.1,.2),front:<>
      <Snore x={rhx+30} y={rhy+20} t={t+9} s={.7}/>
      <Snore x={mhx-26} y={mhy+24} t={t+10} s={.8}/>
      <Snore x={lhx-34} y={lhy+18} t={t+3} s={.8} big={smooth(t/1.5)}/>
      {gust(1.02,[mhx-30,mhy+20])}{gust(2.32,[lhx-40,lhy+20])}
      {t>2.9&&t<3.85&&<Drop x={cpt(C,-40,-30,true)[0]} y={cpt(C,-40,-30,true)[1]+10*((t*2)%1)} s={1}/>}
      {t>4.1&&t<4.6&&<At x={cpt(C,0,-80,true)[0]} y={cpt(C,0,-80,true)[1]-24} s={.9+.2*sin(t*30)}><path d="M-4 -40L4 -40L2 -8L-2 -8Z" fill={ink} stroke={ink} strokeWidth="4" strokeLinejoin="round"/><circle cy={4} r={5} fill={ink}/></At>}
    </>}
  }
  case 'hungry':{
    // 肚子咕嚕一聲（小偷嚇到不敢動）→ 愛吃的頭眼睛一亮、耳朵豎起來 → 脖子像蛇一樣扭過來，鼻子對鼻子，口水滴下來 →
    // 從腳一路聞到頭（小偷手舉高、不敢動）→ 小偷往左閃，頭跟到左；往右閃，頭跟到右 → 頭繞到後面，舌頭舔一下布袋，布袋濕了、一直滴水 →
    // 肚子又咕嚕一大聲，整隻狗震一下，另外兩顆頭差點醒來 → 小偷撲上去捂住愛吃的頭的嘴，兩顆頭又睡回去 → 鬆手，鼻子又對回鼻子
    const T=endOf('tiptoe',6.2)
    const keys:[number,Partial<CP>][]=[
      [0,{}],[.1,{hop:14,fluff:1,ear:1,sq:1.06}],[.3,{hop:0,sq:1}],
      [1.3,{}],[1.6,{w:-1,fluff:.4,ear:0,look:0,aL:120,eL:-70,aR:120,eR:-70}],[1.9,{r:6}],
      [2.2,{sweat:1}],
      // 2.3～3.15 從腳聞到頭：手舉高、身體挺直，眼睛往下看著那顆頭
      [2.4,{r:0,hr:0,aL:168,eL:-10,aR:168,eR:-10,up:-9,fluff:.6}],[2.8,{up:-2}],[3.1,{up:6,fluff:.9}],
      // 3.2～3.55 往左閃、3.6～3.95 往右閃
      [3.2,{fluff:.3}],[3.38,{x:T.C.x-34,r:-16,hr:-12,crouch:.35,look:-7,hop:8}],[3.46,{hop:0}],[3.55,{}],
      [3.73,{x:T.C.x+30,r:18,hr:12,crouch:.35,look:7,hop:8}],[3.81,{hop:0}],[3.95,{}],[4.15,{x:T.C.x,r:0,hr:0,crouch:0,look:0}],
      // 4.2～4.85 布袋被舔：嚇一跳、回頭看，臉皺起來
      [4.4,{}],[4.5,{hop:16,fluff:1,ear:1,hr:-18,look:8,sq:1.05}],[4.62,{hop:0,sq:1}],[4.85,{wet:1}],[5.05,{fluff:.3,ear:0,hr:0,look:0}],
      // 5.1 肚子大咕嚕 → 跳起來撲過去捂嘴 → 5.9 鬆手、擦汗
      [5.12,{}],[5.2,{hop:24,fluff:1,ear:1,sq:1.06}],[5.32,{hop:0,sq:1,crouch:.25}],[5.88,{crouch:.25,wet:.5}],[6.0,{fluff:.5,ear:0}],
      [6.2,{r:8,hr:4,crouch:0,fluff:0,aL:120,eL:-70,aR:120,eR:-70,wet:0,up:0}]]
    const C0=track(t,{...T.C},keys)
    const C=reachTo(C0,RING,1-e(1.3,.25),1)
    const fc=faceOf(C)
    // 頭跟著小偷閃：慢半拍
    const lag=span(3.2,4.3,.1), fl=faceOf(track(Math.max(0,t-.14),{...T.C},keys))
    const fcLag:P=[lerp(fc[0],fl[0],lag),lerp(fc[1],fl[1],lag)]
    const D=track(t,{...T.D},[
      [0,{}],[.1,{sq:.95}],[.25,{sq:1.04}],[.4,{sq:.97}],[.55,{sq:1}],
      [.65,{...H('R',{y:6,ear:1})}],[.8,{...H('R',{y:-14,ear:1})}],[.9,{...H('R',{y:-8})}],[1.0,{...H('R',{y:-16})}],
      [5.1,{sq:1}],[5.16,{sq:.92,hop:12}],[5.26,{sq:1.07,hop:0}],[5.36,{sq:.96}],[5.46,{sq:1.02}],[5.56,{sq:1}],[6.2,{}]])
    breathe(D,t,14.2)
    // 5.1 震一下：另外兩顆頭抬起來、半睜眼 → 5.75 又睡回去
    const stir=span(5.14,5.75,.15)
    D.Ly-=30*stir;D.Lr+=22*stir;D.My-=26*stir;D.Mr-=8*stir
    D.rock+=4*sin((t-5.1)*42)*span(5.1,5.5,.04)
    // 愛吃的頭扭過來，鼻子對著小偷的鼻子（小偷閃的時候頭慢半拍跟過去）
    const come=e(1.0,1.1)
    aim(D,'R',[fcLag[0]-84,fcLag[1]-2],come,'head')
    D.Rb+=come*(1-e(2.1,.3))*50*sin(t*9);D.Rr=lerp(D.Rr,-10,come);D.Rj+=.25*come;D.Rtg+=1*e(2.2,.3)
    D.Rlook=lerp(D.Rlook,8,come)
    // 2.3～3.2 從腳聞到頭
    const sn=span(2.28,3.2,.15), su=smooth(clamp((t-2.4)/.75))
    if(sn>0){aim(D,'R',[lerp(C.x-80,fc[0]-78,su)+4*sin(t*34),lerp(C.y-40,fc[1]-2,su)],sn,'head');D.Rup=lerp(D.Rup,su*8-6,sn)}
    // 4.2～4.9 頭繞到小偷後面，舌頭舔布袋
    const sk=cpt(C,-36,-66)
    const lk=span(4.2,4.92,.14)
    if(lk>0)aim(D,'R',[sk[0]+34,sk[1]-58],lk,'head')
    // 5.25～5.9 被捂住嘴：頭被拉近，嘴巴閉起來
    const cov=span(5.24,5.9,.1)
    if(cov>0){aim(D,'R',[fc[0]-66,fc[1]-14],cov,'head');D.Rj=lerp(D.Rj,0,cov);D.Rtg=lerp(D.Rtg,0,cov)}
    if(t<2.28||t>3.2)D.Rx+=4*e(2.2,.2)*sin(t*14)*(1-lk)*(1-cov)
    let Cc=C
    if(cov>0){const m=mouthOf(D,'R');Cc=reachTo(C,[m[0]+4,m[1]-6],cov)}
    const F=faces({L:hf(stir>.4?'half':'shut',stir>.4?'frown':'o'),M:hf(stir>.4?'half':'shut',stir>.4?'frown':'smile'),
      R:hf(t<.6?'shut':t<1.0?'wide':cov>.3?'wide':lk>.5?'happy':'open',t<.6?'tongue':cov>.3?'wavy':'open')})
    const CF=t<.4?cf('shock','wide'):t<1.6?cf('strain','wide'):t<2.3?cf('wavy','wide'):t<3.2?cf('strain','squeeze'):t<3.5?cf('grin','sly'):t<3.68?cf('shock','wide'):t<3.85?cf('grin','sly'):t<4.4?cf('shock','wide'):
      t<4.7?cf('shock','wide'):t<5.12?cf('frown','squeeze'):t<5.3?cf('shock','wide'):t<5.9?cf('strain','squeeze'):cf('wavy','wide')
    const b=bellyAt(D), [mx,my]=mouthOf(D,'R'), [mhx,mhy]=headOf(D,'M'), [lhx,lhy]=headOf(D,'L'), [rhx,rhy]=headOf(D,'R')
    const sb=cpt(Cc,-36,-46)
    const tl=span(4.36,4.82,.08)
    return {D,F,C:{...Cc,look:t>2.2&&t<2.4?6*sin(t*7):Cc.look},CF,crack:CR,umb:1,front:<>
      <Rumble x={b[0]} y={b[1]} k={k(.05,.55)} s={1.1}/>
      <Rumble x={b[0]} y={b[1]} k={k(5.1,.55)} s={1.5}/>
      {stir<.3&&<Snore x={mhx-26} y={mhy+24} t={t+16.2} s={.8}/>}
      {stir<.3&&<Snore x={lhx-34} y={lhy+18} t={t+9.2} s={.8}/>}
      {t<.6&&<Snore x={rhx+30} y={rhy+20} t={t+15.2} s={.7}/>}
      {t>1.8&&lk<.2&&cov<.2&&(t<2.3||t>3.2)&&seq(2).map(i=>{const g=((t-1.8)*1.3+i*.5)%1;return <Drop key={i} x={mx+4} y={my+20+50*g} s={.9*(1-g*.5)}/>})}
      {t>.65&&t<1.2&&<Spark x={rhx+40} y={rhy-50} s={.7} r={t*200}/>}
      {sn>.5&&seq(3).map(i=>{const g=((t*2.6)+i/3)%1;const [nx,ny]=noseOf(D,'R');return <path key={i} d={`M${nx+30+10*g} ${ny-10+i*12}q8 -5 16 0`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity={1-g}/>})}
      {tl>0&&<g strokeLinecap="round" fill="none">
        <path d={`M${mx} ${my}Q${mx-10} ${(my+sb[1])/2} ${lerp(mx,sb[0],tl)} ${lerp(my,sb[1],tl)}`} stroke={ink} strokeWidth="22"/>
        <path d={`M${mx} ${my}Q${mx-10} ${(my+sb[1])/2} ${lerp(mx,sb[0],tl)} ${lerp(my,sb[1],tl)}`} stroke={PINK} strokeWidth="14"/></g>}
      {Cc.wet>.05&&seq(3).map(i=>{const g=((t-4.6)*1.6+i/3)%1;const p=cpt(Cc,-36-8+i*8,-40);return <Drop key={'w'+i} x={p[0]} y={p[1]+60*g} s={.8*Cc.wet*(1-g*.5)}/>})}
      {t>5.2&&t<5.7&&<Ask x={mhx+40} y={mhy-70} s={.7}/>}
    </>}
  }
  case 'feed:甜':{
    // 小偷從背後的布袋拿出一支跟狗頭一樣大的棒棒糖 → 愛吃的頭伸舌頭舔，舔一下糖就轉一圈（一直舔）→ 好甜！眼睛冒愛心，
    // 一大口連小偷的臉也舔下去，頭頂的毛被舔成一撮翹起來 → 愛吃的頭把棒棒糖吸進嘴裡含著睡著 → 小偷擦臉、像小狗一樣甩頭甩口水 →
    // 兩手把那撮毛壓平，一放手又彈起來；再用力壓，彈得更高 → 放棄，聳聳肩，轉身抓門環 → 那撮毛自己慢慢倒下去（他沒看到），回頭看一眼
    const Hg=endOf('hungry',6.2)
    const C0=track(t,{...Hg.C},[
      [0,{}],[.3,{r:0,hr:0,aR:-40,eR:20}],[.7,{aR:60,eR:-40,sweat:.6}],
      [3.4,{}],[3.55,{r:-12,hr:-16,tuft:1.45,maskR:22,sq:.94,drip:1}],[3.75,{r:0,hr:0,sq:1,tuft:.95}],[3.9,{tuft:1.1}],[4.0,{tuft:1}],
      [4.3,{}],[5.0,{drip:0}],[5.4,{maskR:0,sweat:0,look:0,up:0}],
      // 第一次壓：壓扁 → 5.8 放手，啵地彈起來
      [5.5,{}],[5.72,{tuft:.15,crouch:.3,hr:6}],[5.8,{tuft:.15}],[5.86,{tuft:1.45,hop:12,crouch:0,hr:0,fluff:.6}],[5.95,{hop:0,tuft:1.05}],[6.02,{tuft:1.15,fluff:0}],
      // 第二次用力壓 → 6.42 放手，彈得更高
      [6.1,{}],[6.32,{tuft:.08,crouch:.45,sq:.92,hr:-6}],[6.4,{tuft:.08}],[6.46,{tuft:1.75,hop:18,crouch:0,sq:1.05,hr:0,ear:1}],[6.56,{hop:0,tuft:1.25,sq:1}],[6.64,{tuft:1.38,ear:0}],
      // 放棄：聳聳肩、嘆氣
      [6.7,{aL:20,eL:0,aR:20,eR:0}],[6.82,{aL:62,eL:-92,aR:62,eR:-92,hr:10,hop:6}],[6.92,{hop:0}],[7.05,{aL:20,eL:0,aR:20,eR:0,hr:0}],
      // 轉身抓門環；那撮毛自己慢慢倒下去 → 回頭看一眼
      [7.1,{w:1}],[7.3,{tuft:1.38}],[7.5,{tuft:.7}],[7.6,{look:0,hr:0}],[7.62,{tuft:.85}],[7.72,{hr:-12,look:-8}],[7.8,{tuft:0}],[7.82,{hr:-12}],[7.95,{hr:0,look:0}],[8,{}]])
    const holdK=span(.6,3.72,.15)
    let C=C0
    // 拿棒棒糖的手：伸到身體前面（朝狗那邊）
    if(holdK>0)C=reachTo(C,cpt(C,66,-66),holdK,1)
    if(t>4.3&&t<4.9)C=reachTo(C,cpt(C,8,6+10*sin(t*18),true),span(4.3,4.9,.1))
    // 4.9～5.42 像小狗甩水一樣甩頭，口水甩得到處都是
    const shake=span(4.9,5.42,.06)
    if(shake>0){const q=sin((t-4.9)*44);C={...C,hr:C.hr+20*q*shake,r:C.r+5*sin((t-4.9)*44+1)*shake,aL:lerp(C.aL,110,shake)+20*q*shake,aR:lerp(C.aR,110,shake)-20*q*shake,eL:lerp(C.eL,-40,shake),eR:lerp(C.eR,-40,shake)}}
    // 兩手壓頭頂那撮毛
    const press=span(5.5,5.82,.08)+span(6.1,6.42,.08)
    if(press>0)C=reachTo(C,cpt(C,4,-56,true),press)
    if(t>7.05)C=reachTo(C,RING,e(7.05,.3),1)
    const hand=handOf(C,1)
    // 棒棒糖（2 倍大）：手抓著棍子，糖往狗那邊斜
    const LS=2, LR=-25
    const LD:P=[hand[0]+rot(0,-60*LS,LR)[0],hand[1]+rot(0,-60*LS,LR)[1]]
    // 舔四下：每舔一下，舌頭從糖的左下掃到右上，糖轉一圈
    const licks=[.95,1.55,2.15,2.75]
    const sweep=(L:number)=>clamp((t-L-.12)/.3)
    const spin=licks.reduce((s,L)=>s+360*smooth(sweep(L)),0)
    const lw=licks.reduce((m,L)=>Math.max(m,span(L,L+.55,.12)),0)
    const sw=licks.reduce((m,L)=>t>L&&t<L+.55?smooth(sweep(L)):m,0)
    const D=track(t,{...Hg.D},[[0,{}],[3.75,{}],[4.6,{...H('R',{x:0,y:34,r:24,j:0,tg:0,look:0,ear:0,b:0})}],[8,{}]])
    const lickK=e(.7,.3)*(1-e(3.72,.4))
    // 頭在糖的左上方，舔的時候跟著舌頭往右上一抬
    aim(D,'R',[LD[0]-78+24*sw,LD[1]-92-12*sw+6*sin(t*16)*(1-lw)],lickK*(t<3.4?1:1-e(3.4,.15)),'head')
    // 3.4～3.72 一大口舔到小偷的臉
    const fc=faceOf(C)
    aim(D,'R',[fc[0]-30,fc[1]-60],span(3.4,3.72,.12),'head')
    D.Rj+=(.5*lw+.3*span(.85,3.72,.15))*(t<3.75?1:0)
    if(t>3.75){D.Rj+=.2*(1-e(4.6,.3))}
    D.Rr=lerp(D.Rr,-14,lickK)
    breathe(D,t,20.4)
    const F=faces({L:hf('shut','o'),M:hf('shut','smile'),R:hf(t<.7?'open':t<4.4?'happy':'shut',t<.7?'open':t<3.75?'open':'smile')})
    const CF=t<.7?cf('smile','open'):t<3.4?cf('smile','open'):t<4.3?cf('wavy','squeeze'):t<5.45?cf('frown','squeeze'):
      t<5.82?cf('strain','squeeze'):t<6.05?cf('shock','wide'):t<6.42?cf('strain','squeeze'):t<6.66?cf('shock','wide'):t<7.05?cf('frown','shut'):t<7.6?cf('grin','sly'):t<7.95?cf('o','wide'):cf('grin','open')
    const rm=mouthOf(D,'R'), [rhx,rhy]=headOf(D,'R'), [mhx,mhy]=headOf(D,'M'), [lhx,lhy]=headOf(D,'L')
    // 舌頭：從嘴巴伸出來，舔到糖上（舔小偷的臉那一下也是）
    const tip:P=[LD[0]-30+56*sw,LD[1]+24-60*sw]
    const tf=span(3.4,3.72,.06)
    const tipF:P=[fc[0]+20,fc[1]+10-70*clamp((t-3.42)/.26)]
    const tongue=(to:P,w:number)=>w>0?<g strokeLinecap="round" fill="none">
      <path d={`M${rm[0]} ${rm[1]}Q${lerp(rm[0],to[0],.5)-14} ${lerp(rm[1],to[1],.5)+16} ${lerp(rm[0],to[0],w)} ${lerp(rm[1],to[1],w)}`} stroke={ink} strokeWidth="27"/>
      <path d={`M${rm[0]} ${rm[1]}Q${lerp(rm[0],to[0],.5)-14} ${lerp(rm[1],to[1],.5)+16} ${lerp(rm[0],to[0],w)} ${lerp(rm[1],to[1],w)}`} stroke={PINK} strokeWidth="18"/>
      <path d={`M${rm[0]} ${rm[1]}Q${lerp(rm[0],to[0],.5)-14} ${lerp(rm[1],to[1],.5)+16} ${lerp(rm[0],to[0],w*.8)} ${lerp(rm[1],to[1],w*.8)}`} stroke="#d85c7a" strokeWidth="3"/></g>:null
    // 3.72～3.92 棒棒糖被吸進嘴裡（變小），之後含著
    const su=smooth(clamp((t-3.72)/.2))
    const lol=t<.3?null:t<.6?<At x={lerp(cpt(C,-36,-66)[0],LD[0],e(.3,.3))} y={lerp(cpt(C,-36,-66)[1],LD[1],e(.3,.3))} s={LS*e(.3,.2)} r={LR}><Lolly t={spin/60}/></At>
      :t<3.72?<At x={LD[0]} y={LD[1]} s={LS} r={LR}><Lolly t={spin/60}/></At>
      :t<3.92?<At x={lerp(LD[0],rm[0],su)} y={lerp(LD[1],rm[1]+4,su)} s={lerp(LS,.8,su)} r={lerp(LR,-150,su)}><Lolly t={t}/></At>
      :lollyR(D,t)
    return {D,F,C,CF,crack:CR,umb:1,onDog:t>=3.92?lol:null,front:<>
      {t<3.92&&lol}
      {tongue(tip,lw*(t<3.4?1:0))}{tongue(tipF,tf)}
      <Snore x={mhx-26} y={mhy+24} t={t+22.4} s={.8}/>
      <Snore x={lhx-34} y={lhy+18} t={t+15.4} s={.8}/>
      {t>4.6&&<Snore x={rhx+40} y={rhy-10} t={t} s={.7} big={e(4.6,.6)}/>}
      {t>4.95&&t<5.7&&seq(8).map(i=>{const g=clamp((t-4.95-(i%4)*.08)/.45);const an=-PI*.95+i*PI*.9/7;const fc=faceOf(C);return g>0&&g<1?<Drop key={'s'+i} x={fc[0]+cos(an)*(40+90*g)} y={fc[1]+sin(an)*(30+60*g)+60*g*g} s={.9*(1-g*.3)}/>:null})}
      {t>2.9&&t<4.4&&seq(4).map(i=>{const g=((t-2.9)*1.2+i*.25)%1;return <At key={i} x={rhx-20+i*14+10*sin(t*5+i)} y={rhy-50-60*g} s={(.6+.3*(i%2))*(1-g*.4)}>
        <path d="M0 8C-14 -2 -10 -12 -4 -11Q-1 -10 0 -6Q1 -10 4 -11C10 -12 14 -2 0 8Z" fill="#ff4f7b" stroke={ink} strokeWidth="2.5" opacity={1-g}/></At>})}
      {licks.map(L=><Spark key={L} x={LD[0]+30} y={LD[1]-40} s={.6*span(L+.3,L+.5,.05)} r={t*200}/>)}
      <Pop x={fc[0]} y={fc[1]-40} k={k(3.55,.3)} color="#ff8fb1"/>
      <Pop x={rm[0]} y={rm[1]} k={k(3.82,.3)} color="#ff8fb1"/>
      {[5.86,6.46].map(tc=><Pop key={tc} x={cpt(C,4,-90,true)[0]} y={cpt(C,4,-90,true)[1]} k={k(tc,.3)}/>)}
      {t>6.7&&t<7.1&&<path d={`M${fc[0]+50} ${fc[1]+10}q14 -4 22 6`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity={span(6.7,7.1,.1)}/>}
    </>}
  }
  case 'feed:苦':{
    // 小偷拿出一條苦瓜 → 愛吃的頭聞了又聞、歪頭想一想（小偷一直點頭說好吃）→ 一口咬下去 → 好苦！整張臉皺起來 →
    // 「呸！」苦瓜飛出去，打到老大的頭、彈到愛睡的頭（兩顆頭都醒了），再飛回來掉進笑得張大嘴的小偷嘴裡 → 小偷臉變綠，抓著喉嚨跳來跳去 →
    // 吞下去、臉色慢慢變回來；兩顆頭瞪他、笑他，又打哈欠睡回去；愛吃的頭舔舔嘴巴，又把鼻子湊回小偷面前
    const Hg=endOf('hungry',6.2)
    const C0=track(t,{...Hg.C},[
      [0,{}],[.3,{r:0,hr:0,aR:-40,eR:20}],[.7,{aR:60,eR:-40}],
      [1.0,{hr:8}],[1.2,{hr:-4}],[1.4,{hr:8}],[1.6,{hr:-4}],[1.8,{hr:8}],[2.0,{hr:0}],
      [2.15,{hr:14,hop:12}],[2.3,{hr:-4,hop:0}],[2.45,{hr:14,hop:12}],[2.6,{hr:0,hop:0}],
      [3.3,{}],[3.5,{r:-6,hr:-14}],[4.35,{r:-10,hr:-18}],
      // 4.42 苦瓜掉進嘴裡：整個人變綠，跳得好高、手亂揮
      [4.45,{r:0,hr:0,sq:.88}],[4.62,{sq:1.06,green:1,hop:62,aL:165,eL:-20,aR:165,eR:-20,sweat:0,fluff:1,ear:1,pop:1}],[4.8,{hop:0,sq:.86,pop:.4}],[4.9,{sq:1}],
      [5.05,{hop:54,r:14,aL:120,aR:170}],[5.22,{hop:0,sq:.88,r:0}],[5.32,{sq:1}],[5.47,{hop:50,r:-14,aL:170,aR:120}],[5.64,{hop:0,sq:.88,r:0,pop:0}],[5.74,{sq:1}],
      // 5.75～6.45 吐舌頭、用手搧嘴巴，頭上冒煙；跺腳
      [5.9,{aL:40,eL:-20,hop:8}],[6.0,{hop:0}],[6.1,{hop:8}],[6.2,{hop:0}],[6.3,{hop:8}],[6.4,{hop:0,fluff:.6,ear:0}],
      // 6.45～6.6 吞下去，顏色變回來
      [6.5,{sq:.9}],[6.62,{sq:1,green:0,fluff:0}],
      // 6.75～7.35 愛吃的頭又湊上來聞他，他往後縮
      [6.75,{aL:20,eL:0,aR:20,eR:0}],[6.95,{r:16,hr:14,crouch:.25,sweat:1,aL:120,eL:-70,aR:120,eR:-70}],[7.3,{r:16}],
      [7.75,{...pick(Hg.C,['r','hr','aL','eL','aR','eR','sweat','crouch','fluff'])}],[8,{}]])
    const holdK=span(.6,2.85,.15)
    let C=C0
    if(holdK>0)C=reachTo(C,cpt(C,42,-88),holdK,1)
    // 一手在嘴巴前面拚命搧
    const fan=span(5.75,6.45,.1)
    if(fan>0)C=reachTo(C,cpt(C,46,4+12*sin(t*34),true),fan,1)
    const hand=handOf(C,1)
    const MH:P=[hand[0]-12,hand[1]-8]
    const sniff=span(.8,2.6,.2)
    const D=track(t,{...Hg.D},[
      [0,{}],[2.0,{}],[2.2,{...H('R',{r:26,y:-12})}],[2.42,{...H('R',{r:-26,y:-12})}],[2.62,{...H('R',{r:-10,y:0})}],
      [3.3,{}],[3.4,{...H('R',{j:.9})}],[3.5,{...H('R',{j:.2,puff:0})}],
      [3.6,{}],[3.66,{...H('M',{y:-30,x:-10,r:-16,ear:1})}],[3.85,{...H('M',{y:-6,x:0,r:0,ear:0})}],
      [3.9,{}],[3.96,{...H('L',{y:4,x:-20,r:-30,ear:1})}],[4.2,{...H('L',{y:0,x:0,r:0,ear:0})}],
      [5.0,{...H('L',{x:20,r:10,look:8}),...H('M',{x:20,r:10,look:8})}],
      [5.3,{...H('L',{y:-14,j:.7}),...H('M',{y:-18,j:.7})}],[5.5,{...H('L',{y:0,j:.2}),...H('M',{y:0,j:.2})}],[5.7,{...H('L',{y:-12,j:.6}),...H('M',{y:-14,j:.6})}],
      [5.9,{...H('L',{y:0,j:0,x:0,r:0,look:0}),...H('M',{y:0,j:0,x:0,r:0,look:0})}],
      [6.1,{...H('L',{y:-20,j:1.5})}],[6.4,{...H('L',{y:36,r:-28,j:0}),...H('M',{y:-18,j:1.4})}],[6.8,{...H('M',{y:30,r:6,j:0})}],[8,{}]])
    // 愛吃的頭：聞苦瓜 → 3.0 一口咬住 → 3.4 吐掉 → 舔嘴巴 → 7.6 鼻子回到小偷面前（跟 hungry 的最後一格一樣）
    const fc=faceOf(C)
    const near=span(.7,3.0,.3)
    const sn=4*sin(t*20)*sniff
    // .9～1.7 鼻子從苦瓜的這頭聞到那頭，再回到中間
    const along=t<1.7?lerp(-40,34,smooth(clamp((t-.9)/.8))):lerp(34,0,smooth(clamp((t-1.7)/.25)))
    aim(D,'R',[MH[0]-58+along+10*span(1.9,2.2,.1)*-3+sn,MH[1]-36],near*(1-e(2.75,.1)))
    aim(D,'R',[MH[0]-20,MH[1]-40],span(2.75,3.45,.1))
    const home=e(6.8,.8)
    const Rg={x:D.Rx,y:D.Ry,r:D.Rr,j:D.Rj,tg:D.Rtg,b:D.Rb,look:D.Rlook}
    if(t>3.45){
      // 吐完：頭甩一甩、舔嘴巴，再湊回去
      D.Rr+=span(3.5,4.6,.2)*16*sin(t*14);D.Rtg+=1.2*span(4.6,6.0,.2);D.Ry+=-10*span(3.5,4.4,.2)
      D.Rx=lerp(D.Rx,Hg.D.Rx,home);D.Ry=lerp(D.Ry,Hg.D.Ry,home);D.Rr=lerp(D.Rr,Hg.D.Rr,home);D.Rj=lerp(D.Rj,Hg.D.Rj,home);D.Rtg=lerp(D.Rtg,Hg.D.Rtg,home);D.Rb=lerp(D.Rb,Hg.D.Rb,home);D.Rlook=lerp(D.Rlook,Hg.D.Rlook,home)
    }
    void Rg
    // 6.75～7.4 又湊上來聞一聞（鼻子動來動去），再縮回去
    const sniff2=span(6.75,7.45,.2)
    if(sniff2>0){aim(D,'R',[fc[0]-60+4*sin(t*30),fc[1]-4],sniff2,'head');D.Rj=lerp(D.Rj,.1,sniff2)}
    D.Rpuff=.9*span(3.0,3.4,.1)
    breathe(D,t,20.4,1-e(7.3,.6))
    {const u=e(7.4,.55);if(u>0)for(const key of Object.keys(D) as (keyof DP)[])D[key]=lerp(D[key],Hg.D[key],u)}
    const awake=t>3.66&&t<6.4
    const F=faces({L:hf(t>3.96&&t<6.1?(t<4.6?'wide':t<5.0?'mad':'happy'):t>=6.1&&t<6.4?'shut':'shut',t>3.96&&t<4.6?'o':t>=4.6&&t<5.0?'frown':t>=5.0&&t<6.1?'grin':t>=6.1&&t<6.4?'open':'o'),
      M:hf(awake?(t<4.6?'wide':t<5.0?'mad':t<6.4?'happy':'shut'):t>=6.4&&t<6.8?'shut':'shut',awake?(t<4.6?'o':t<5.0?'frown':'grin'):t>=6.4&&t<6.8?'open':'smile'),
      R:hf(t<3.0?'open':t<3.5?'squeeze':t<4.6?'cross':'open',t<3.0?'open':t<3.5?'wavy':t<4.6?'wavy':'open')})
    const CF=t<.7?cf('smile','open'):t<2.75?cf('grin','happy'):t<3.4?cf('grin','sly'):t<4.4?cf('laugh','happy'):t<4.6?cf('puff','wide'):t<5.7?cf('shock','wide'):t<6.45?cf('bleh','squeeze'):t<6.62?cf('puff','squeeze'):t<6.8?cf('wavy','open'):t<7.45?cf('strain','wide'):Hg.CF
    // 苦瓜：手上 → 2.95 被咬住 → 3.45 吐出去 → 3.66 打到老大 → 3.96 打到愛睡的頭 → 4.42 掉進小偷嘴裡
    const rm=mouthOf(D,'R'), mh=headOf(D,'M'), lh=headOf(D,'L'), cm=catMouth(C)
    let mel:ReactNode=null
    if(t>=.3&&t<.6)mel=<At x={lerp(cpt(C,-36,-66)[0],MH[0],e(.3,.3))} y={lerp(cpt(C,-36,-66)[1],MH[1],e(.3,.3))} s={1.15*e(.3,.2)}><Melon/></At>
    else if(t>=.6&&t<2.95)mel=<At x={MH[0]} y={MH[1]} s={1.15} r={-10}><Melon/></At>
    else if(t>=2.95&&t<3.45)mel=<At x={rm[0]} y={rm[1]} s={1.15} r={-10}><Melon bite={1}/></At>
    else if(t>=3.45&&t<4.42){
      const seg=t<3.66?[3.45,3.66,rm,[mh[0]+10,mh[1]-30],60]:t<3.96?[3.66,3.96,[mh[0]+10,mh[1]-30],[lh[0]-10,lh[1]-40],70]:[3.96,4.42,[lh[0]-10,lh[1]-40],cm,160]
      const [t0,t1,f0,f1,hh]=seg as [number,number,P,P,number]
      const [x,y]=toss((t-t0)/(t1-t0),f0,f1,hh)
      mel=<At x={x} y={y} s={1.1-.5*k(3.96,.46)} r={t*900}><Melon bite={1}/></At>
    }
    const [mhx,mhy]=headOf(D,'M'), [lhx,lhy]=headOf(D,'L')
    return {D,F,C,CF,crack:CR,umb:1,front:<>
      {t>2.05&&t<2.75&&<Ask x={headOf(D,'R')[0]+20} y={headOf(D,'R')[1]-78} s={.7*Math.min(1,(t-2.05)*8)}/>}
      {mel}
      {t<3.66&&<Snore x={mhx-26} y={mhy+24} t={t+22.4} s={.8}/>}
      {t<3.96&&<Snore x={lhx-34} y={lhy+18} t={t+15.4} s={.8}/>}
      {t>6.8&&<Snore x={mhx-26} y={mhy+24} t={t+22.4} s={.8} big={e(6.8,.6)}/>}
      {t>6.4&&<Snore x={lhx-34} y={lhy+18} t={t+15.4} s={.8} big={e(6.4,.6)}/>}
      <Pop x={mh[0]+10} y={mh[1]-30} k={k(3.66,.3)}/>
      <Pop x={lh[0]-10} y={lh[1]-40} k={k(3.96,.3)}/>
      <Pop x={cm[0]} y={cm[1]} k={k(4.42,.3)} color="#9be36a"/>
      <Pop x={rm[0]} y={rm[1]} k={k(2.95,.3)} color="#9be36a"/>
      {t>4.6&&t<6.5&&seq(4).map(i=>{const g=((t-4.6)*1.4+i*.25)%1;const top=cpt(C,(i-1.5)*22,-70,true);return <Puff key={i} x={top[0]+8*sin(t*6+i)} y={top[1]-70*g} k={.3+.4*g} s={.28*(1-g*.3)} color="#cfd3dc" edge="#8b90a0"/>})}
      {t>4.6&&t<6.5&&seq(3).map(i=>{const g=((t-4.6)*1.5+i*.33)%1;return <path key={'g'+i} d={`M${fc[0]+(i-1)*22} ${fc[1]-70-30*g}q6 -8 0 -16q-6 -8 0 -16`} fill="none" stroke="#7fc94a" strokeWidth="4.5" opacity={1-g}/>})}
      {fan>.5&&seq(3).map(i=>{const g=((t*3)+i/3)%1;return <path key={'f'+i} d={`M${fc[0]-60-30*g} ${fc[1]+10+(i-1)*14}h-18`} stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity={1-g}/>})}
      {sniff2>.5&&seq(3).map(i=>{const g=((t*2.6)+i/3)%1;const [nx,ny]=noseOf(D,'R');return <path key={'s'+i} d={`M${nx+30+10*g} ${ny-10+i*12}q8 -5 16 0`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity={1-g}/>})}
    </>}
  }
  case 'open':{
    // 小偷兩手抓門環用力拉，拉不動（門只抖一抖，門縫的光越來越亮）→ 再用力一拉，門突然整個打開，小偷往後飛、一屁股坐在地上 →
    // 門裡金光一閃（三顆頭在睡夢裡皺眉、把臉轉開）→ 小偷眼睛冒星星，爬起來跳勝利舞 → 回頭比「噓」→
    // 踮腳走到門裡的金籃子旁邊，伸手要掀被子——被子底下有東西在動！嚇一跳 → 又伸手抓住被子的邊
    const Fd=endOf('feed:甜',8), ph=t+8
    const dd=track(t,{d:0},[[1.25,{d:0}],[1.5,{d:1.06}],[1.62,{d:.97}],[1.72,{d:1}]]).d
    const doors=dd+.015*abs(sin(t*25))*span(.4,1.25,.1)
    const ring:P=[DL+(RING[0]-DL)*(1-.84*doors),RING[1]]
    const C0=track(t,{...Fd.C},[
      [0,{}],[.3,{crouch:.3,r:-4,hr:0,look:0,w:1}],[.6,{r:-14,hr:-10}],[1.2,{r:-18,hr:-14,sweat:1}],
      [1.3,{r:-26,hr:-20}],[1.5,{x:556,hop:46,r:-50,sweat:0,fluff:.7,crouch:0}],[1.75,{x:516,hop:0,r:-4,sit:1,sq:.86}],[1.9,{sq:1,r:0,hr:0,fluff:0}],
      [2.6,{}],[3.0,{sit:0}],[3.1,{hop:30,sq:1.06}],[3.25,{hop:0,sq:.94}],[3.4,{hop:34,sq:1.06}],[3.55,{hop:0,sq:.94}],[3.7,{hop:38,sq:1.06}],[3.85,{hop:0,sq:1}],
      [4.0,{hr:-10,look:-8}],[4.3,{hr:0,look:0}],
      [4.35,{tip:1}],[4.62,{x:522,tip:1}],[4.7,{tip:0,hr:-12,look:-8,sweat:1,crouch:.3}],[4.95,{hr:-12,look:-8}],[5.05,{tip:1,hr:0,look:0,crouch:0}],[5.25,{x:532,sweat:.3}],[5.3,{tip:0}],
      [5.55,{}],[5.62,{hop:16,fluff:1,ear:1,sweat:1}],[5.8,{hop:0,fluff:.3,ear:0}],[6.2,{fluff:0,sweat:.5}]])
    const AR=track(t,{aL:20,eL:0,aR:20,eR:0},[[1.32,{aL:150,eL:-40,aR:150,eR:-40}],[1.75,{}],[1.9,{aL:40,eL:-30,aR:40,eR:-30}],[2.6,{}],
      [3.0,{aL:20,eL:0,aR:20,eR:0}],[3.1,{aL:165,eL:-20,aR:165,eR:-20}],[3.85,{}],[4.0,{aL:20,eL:0,aR:20,eR:0}]])
    let C=C0
    if(t<1.32){C=reachTo(C,ring,1,1);C=reachTo(C,[ring[0]-6,ring[1]+6],e(0,.3),-1)}
    else{const d=t>3.1&&t<3.85?22*sin(t*20):0;C={...C,aL:AR.aL+d,eL:AR.eL,aR:AR.aR-d,eR:AR.eR,reach:lerp(C.reach,1,e(1.32,.2))}}
    if(t>3.95&&t<4.4)C=reachTo(C,cpt(C,8,16,true),span(3.95,4.4,.1),1)
    const BLE:P=[GX-58,GB-60]
    if(t>5.2)C=reachTo(C,BLE,e(5.2,.3)*(1-.85*span(5.58,6.0,.1)),1)
    const fl=span(1.55,3.2,.25)
    const D=track(t,{...Fd.D},[[0,{}],[4.6,{}],[4.7,{...H('M',{j:.6,ear:.8,y:Fd.D.My-8})}],[4.8,{...H('M',{j:.1})}],[4.9,{...H('M',{j:.5})}],[5.05,{...H('M',{j:0,ear:Fd.D.Mear,y:Fd.D.My})}]])
    D.Lr-=26*fl;D.Lx-=10*fl;D.Mr-=10*fl;D.Mear-=.7*fl;D.Rr+=14*fl
    breathe(D,t,28.4)
    const F=faces({L:hf('shut',fl>.3?'frown':'o'),M:hf('shut',fl>.3?'frown':t>4.68&&t<5.0?'o':'smile'),R:hf('shut',fl>.3?'frown':'smile')})
    const CF=t<.3?cf('grin','sly'):t<1.3?cf('strain','squeeze'):t<1.75?cf('shock','wide'):t<2.6?cf('o','star'):t<3.0?cf('grin','star'):t<3.9?cf('laugh','happy'):t<4.35?cf('shh','sly'):t<5.58?cf('grin','sly'):t<5.95?cf('shock','wide'):cf('grin','sly')
    const glow=track(t,{g:0},[[1.3,{g:0}],[1.6,{g:1}],[2.5,{g:1}],[3.2,{g:.35}]]).g
    const crack=CR+(1-CR)*e(.5,.7)
    const [mhx,mhy]=headOf(D,'M'), [lhx,lhy]=headOf(D,'L'), [rhx,rhy]=headOf(D,'R')
    return {D,F,C,CF,doors,glow,crack,umb:1,basket:true,wig:1.6*(span(3.45,3.95,.1)+span(5.55,6.0,.1)),onDog:lollyR(D,ph),front:<>
      <Snore x={mhx-26} y={mhy+24} t={t+30.4} s={.8}/>
      <Snore x={lhx-34} y={lhy+18} t={t+23.4} s={.8}/>
      <Snore x={rhx+40} y={rhy-10} t={ph} s={.7}/>
      {t>1.5&&t<2.7&&seq(10).map(i=>{const g=((t-1.5)*.9+i*.1)%1;const an=-PI*.95+i*.21;return <Spark key={i} x={GX+(40+300*g)*cos(an)} y={292+(40+200*g)*sin(an)} s={.6*(1-g)} r={t*200+i*40}/>})}
      <Pop x={C.x} y={C.y-10} k={k(1.75,.3)}/>
      {t>1.9&&t<2.6&&<Dizzy x={faceOf(C)[0]} y={faceOf(C)[1]-50} t={t} s={.8}/>}
      {t>5.6&&t<6.0&&<At x={GX} y={GB-130}><path d="M-4 -40L4 -40L2 -8L-2 -8Z" fill={ink} stroke={ink} strokeWidth="4" strokeLinejoin="round"/><circle cy={4} r={5} fill={ink}/></At>}
    </>}
  }
  case 'baby':{
    // 小偷一把掀開被子丟到旁邊（鏡頭推近）→ 籃子裡是三頭犬寶寶！三顆小頭含著奶嘴睡覺 → 眼睛張開，看著小偷 → 小偷嚇一跳，又笑他只是個寶寶 →
    // 三個奶嘴一起「啵」掉出來，寶寶開心得扭屁股 → 蹲低、一撲！把小偷撲倒在畫面中間，坐在他肚子上 →
    // 大三頭犬被吵醒、跳起來嚇一跳（愛吃的頭把棒棒糖咬碎）→ 看清楚了，哈哈大笑、搖尾巴 →
    // 寶寶在小偷肚子上跳跳跳：每一下都跳得好高，小偷每被坐一下就扁一下、眼睛凸出來
    const O=endOf('open',6.2), ph=t+14.2
    const bt=k(.2,.75)
    const bpos=toss(smooth(bt),[GX,GB],BLK,120) as P
    // 鏡頭：推近 → 寶寶跳的時候退一點、往上一點（頭才不會出框）→ 6.2 回到三個結局的開頭
    const cam=track(t,{...CAM0},[[.15,{}],[1.0,{...CAMB}],[3.8,{}],[4.05,{z:1.04,x:410,y:230}],[5.85,{}],[6.2,{...CAMB}]])
    // 寶寶跳四下（起跳、落下）
    const J:[number,number,number][]=[[3.95,4.42,118],[4.47,4.94,122],[4.99,5.46,126],[5.51,5.95,104]]
    const bump=(tl:number,w=.09)=>Math.max(0,1-abs(t-tl-.03)/w)
    const land=bump(2.55,.12)+J.reduce((m,[,b])=>m+bump(b),0)
    const C0=track(t,{...O.C},[
      [0,{}],[.2,{crouch:.2}],[.45,{crouch:0,hr:10,r:6}],[.8,{hr:0,r:8,sweat:0}],
      [.85,{hop:30,fluff:1,ear:1,r:-10,x:515}],[1.05,{hop:0,fluff:.4,ear:0,r:0}],[1.5,{fluff:0}],
      [1.55,{hop:8}],[1.65,{hop:0}],[2.1,{fluff:.8}],
      [2.15,{}],[2.5,{x:LX,r:-90,hop:-27,fluff:.4}],
      [3.0,{up:0,sweat:0}],[3.5,{up:8,sweat:1}],[3.9,{up:4}],[5.95,{sweat:0,up:0,fluff:0}],[6.2,{}]])
    let C={...C0,sq:C0.sq+.34*Math.min(1,land),pop:Math.min(1,bump(2.55,.2)+J.reduce((m,[,b])=>m+bump(b,.16),0))}
    if(t<.5)C=reachTo(C,t<.2?[GX-58,GB-60]:[bpos[0]-60,bpos[1]-60],1,1)
    else if(t<2.15){const u=e(.5,.3);C={...C,aR:lerp(C.aR,t>1.1&&t<1.5?100:20,u),eR:lerp(C.eR,0,u),reach:lerp(C.reach,1,u)}}
    if(t>1.1&&t<1.5)C={...C,aR:100+30*sin(t*20),eR:-30}
    if(t>1.9&&t<2.5){const u=span(1.9,2.5,.1);C={...C,aL:lerp(C.aL,160,u),aR:lerp(C.aR,160,u),eL:lerp(C.eL,-30,u),eR:lerp(C.eR,-30,u)}}
    if(t>=2.5){const u=e(2.5,.3), w=(o:number)=>16*sin((t-6.2)*9+o), fl=40*Math.min(1,land)
      C={...C,aR:lerp(160,100,u)+w(0)+fl,eR:lerp(-30,-40,u),aL:lerp(160,-50,u)+w(2)-fl,eL:lerp(-30,-20,u),lL:22*sin((t-6.2)*8)-fl,lR:22*sin((t-6.2)*8+2)+fl}}
    // 寶寶：籃子裡 → 2.15 一撲 → 2.55 坐到小偷肚子上 → 跳跳跳
    const BY0=360, BX0=LX+22
    const B=track(t,{...BABY,...H3({y:6})},[
      [0,{}],[.6,{}],[.9,{...H3({y:-8,look:-8,ear:.6})}],
      [1.5,{}],[1.6,{...H3({y:-14,ear:1})}],[1.9,{rock:6}],[1.97,{rock:-6}],[2.04,{rock:4,sq:.84}],[2.12,{rock:0}],
      [2.15,{sq:1.1}],[2.55,{x:BX0,y:BY0,sq:1.1}],[2.6,{sq:.8}],[2.75,{sq:1,...H3({y:0,look:0})}],
      [3.0,{...H3({look:-6,up:-6})}],[3.25,{...H3({look:-10,up:-10,ear:1})}],[3.5,{...H3({look:4,up:6})}],[3.6,{sq:1}],[3.82,{sq:.78,rock:0}],[3.9,{sq:1}],[5.95,{...H3({look:0,up:0})}],[6.2,{}]])
    // 3.55～3.85 寶寶扭屁股、蹲低準備跳
    if(t>3.55&&t<3.88)B.rock=9*sin((t-3.55)*38)*span(3.55,3.88,.05)
    const pnc=k(2.15,.4)
    if(t>2.15&&t<2.55)B.hop=110*sin(PI*pnc)
    for(const [a0,b0,hh] of J)if(t>a0&&t<b0){const u=(t-a0)/(b0-a0);B.hop=hh*sin(PI*u);for(const [i,h] of HEADS.entries()){B[hk(h,'y')]-=10*sin(PI*u);B[hk(h,'r')]+=(i-1)*14*sin(PI*u);B[hk(h,'ear')]=1}}
    B.sq*=1-.2*J.reduce((m,[,b])=>m+bump(b,.08),0)+.1*J.reduce((m,[a])=>m+bump(a-.05,.06),0)
    if(t>=5.9)B.rock=5*sin((t-6.2)*7)
    const inB=t<2.15
    // 寶寶三顆頭表情各一個：左邊的瞇眼笑、中間的張大眼睛咧嘴、右邊的吐舌頭
    const BF=t<1.5?faces({L:hf(t<.6?'shut':'open','smile'),M:hf(t<.6?'shut':'open','smile'),R:hf(t<.6?'shut':'open','tongue')})
      :faces({L:hf('happy','open'),M:hf('wide','grin'),R:hf('squeeze','tongue')})
    // 大三頭犬：2.6 被吵醒，整隻跳起來、三顆頭往上一縮 → 2.8 愛吃的頭咬碎棒棒糖 → 3.9 看清楚了，哈哈大笑、搖尾巴（正常站著，不伸脖子）
    const D=track(t,{...O.D},[[0,{}],[2.6,{}],
      [2.68,{hop:28,sq:1.06,...H3({x:0,y:-18,r:0,j:.8,ear:1,look:6,up:-4,b:0,tg:0})}],[2.86,{hop:0,sq:.95}],[3.0,{sq:1,...H3({y:-8,j:.4,ear:.6})}],
      [3.35,{...H('L',{r:-14,y:-10}),...H('M',{r:8,y:-14}),...H('R',{r:14,y:-10})}],[3.7,{...H3({r:0,y:14,look:9,up:10})}],
      [3.9,{tail:0,wag:1}],[4.1,{wag:2.2}],[6.2,{}]])
    if(t<2.6)breathe(D,t,34.6,1-e(2.5,.1))
    if(t>3.9){const u=e(3.9,.3);for(const [i,h] of HEADS.entries()){D[hk(h,'y')]+=u*8*sin((t-6.2)*8+i*1.3);D[hk(h,'r')]+=u*8*sin((t-6.2)*5+i*2);D[hk(h,'j')]+=u*(.5+.4*sin((t-6.2)*12+i))};D.hop+=u*5*abs(sin((t-6.2)*8))}
    const awake=t>2.6
    const F=awake?faces({L:hf(t<3.9?'wide':'happy',t<3.9?'o':'grin'),M:hf(t<3.9?'wide':'happy',t<3.9?'o':'grin'),R:hf(t<3.9?'wide':'happy',t<3.5&&t>2.85?'chew':t<3.9?'o':'tongue')})
      :faces({L:hf('shut','o'),M:hf('shut','smile'),R:hf('shut','smile')})
    const CF=t<.45?cf('grin','sly'):t<.8?cf('smile','open'):t<1.1?cf('shock','wide'):t<1.5?cf('laugh','happy'):t<1.9?cf('o','wide'):t<2.55?cf('shock','wide'):t<2.8?cf('shock','wide'):t<3.9?cf('wavy','wide'):
      land>.15?cf('shock','wide'):t<5.95?cf('puff','squeeze'):cf('wavy','dizzy')
    const [mhx,mhy]=headOf(D,'M'), [lhx,lhy]=headOf(D,'L'), [rhx,rhy]=headOf(D,'R')
    const rm=mouthOf(D,'R')
    const belly=cpt(C,0,-62)
    // 被子掀開以前寶寶整個蓋在被子底下（跟上一頁一樣看不到）
    return {cam,D,F,C,CF,doors:1,glow:.35,umb:1,basket:true,blanket:t<.2?0:1,B:t<.2?undefined:B,BF,paci:t<1.5?1:0,inBasket:inB,
      onDog:t<2.8?lollyR(D,ph):null,front:<>
      {t>=.2&&blanketAt(bpos,lerp(0,-12,bt)+40*sin(PI*bt),lerp(1,.75,bt),lerp(1,.5,bt),t)}
      {!awake&&<><Snore x={mhx-26} y={mhy+24} t={t+36.6} s={.8}/><Snore x={lhx-34} y={lhy+18} t={t+29.6} s={.8}/><Snore x={rhx+40} y={rhy-10} t={ph} s={.7}/></>}
      {t>1.5&&t<2.3&&HEADS.map((h,i)=>{const m=mouthOf(BABY,h);const g=k(1.5,.8);const [x,y]=toss(g,m,[GX-50+i*50,412],70);return <At key={h} x={x} y={y} s={BABY.s*HS*1.2} r={g*400+i*60}>
        <g stroke={ink} strokeWidth="4.5"><ellipse rx="20" ry="11" fill="#7fd3ff"/><circle cy="13" r="9" fill="none" stroke="#ff8fb1" strokeWidth="6"/><circle r="5" fill="#fff"/></g></At>})}
      {HEADS.map(h=><Pop key={h} x={mouthOf(BABY,h)[0]} y={mouthOf(BABY,h)[1]} k={k(1.5,.3)}/>)}
      <Pop x={belly[0]} y={belly[1]-20} k={k(2.55,.3)}/>
      {J.map(([,b0])=><Puff key={b0} x={belly[0]} y={belly[1]+10} k={k(b0,.35)} s={.45}/>)}
      {t>2.8&&t<3.4&&seq(6).map(i=>{const g=k(2.8,.6);const an=-PI*.9+i*.36;return <circle key={i} cx={rm[0]+70*g*cos(an)} cy={rm[1]+50*g*sin(an)+60*g*g} r={7*(1-g*.4)} fill={['#ff5f96','#fff','#5fc7ff'][i%3]} stroke={ink} strokeWidth="2.5"/>})}
      {t>2.8&&t<3.5&&<At x={rm[0]+20} y={toss(k(2.8,.7),[rm[0],rm[1]],[rm[0]+30,412],40)[1]} r={k(2.8,.7)*300}><path d="M0 -30V30" stroke={ink} strokeWidth="11" strokeLinecap="round"/><path d="M0 -30V30" stroke="#fff6e0" strokeWidth="5" strokeLinecap="round"/></At>}
      <Pop x={rm[0]} y={rm[1]} k={k(2.8,.3)} color="#ff8fb1"/>
      {t>2.62&&t<3.2&&HEADS.map((h,i)=>{const [x,y]=headOf(D,h);return <At key={'!'+h} x={x+(i-1)*10} y={y-80} s={.7*Math.min(1,(t-2.62)*8)}><path d="M-4 -40L4 -40L2 -8L-2 -8Z" fill={ink} stroke={ink} strokeWidth="4" strokeLinejoin="round"/><circle cy={4} r={5} fill={ink}/></At>})}
      {t>4.0&&seq(3).map(i=>{const g=((t-4)*.9+i*.33)%1;return <Heart key={i} x={B.x-60+i*60+10*sin(t*4+i)} y={B.y-B.hop-170-60*g} s={1.1*(1-g*.3)} o={1-g}/>})}
      {t>3.0&&t<3.9&&<Drop x={faceOf(C)[0]-30} y={faceOf(C)[1]-20+20*((t*2)%1)} s={1}/>}
    </>}
  }
  case 'play:馬':{
    // 小偷翻身——啵！變成一匹馬（馬耳朵、馬鞍），寶寶已經坐在馬鞍上 → 甩一甩身體 → 學馬叫、前腳抬起來 →
    // 寶寶咬住兩隻馬耳朵當韁繩，一拉、再一拉，馬頭被扯得往後仰 → 寶寶三顆頭各喊一個方向（往左！往右！轉圈！），馬左看右看、原地轉一圈，轉到頭昏 →
    // 載著寶寶跑跑跑：往右、轉身橫越整個畫面往左、再往右（兩次從大狗面前跑過去，大狗跳起來讓路），大三頭犬一邊叫 → 越跑越快，咚！一頭撞上門柱 →
    // 小偷四腳攤開趴在地上、頭上轉星星；寶寶被彈起來，又一屁股坐回他背上，跳跳跳 → 大三頭犬走過來，愛吃的頭舔他一口，三顆頭笑到跳起來
    const Bb=endOf('baby',6.2)
    const HX=LX
    const C0=track(t,{...Bb.C},[
      [0,{}],[.38,{r:-130,hop:-16,lL:0,lR:0}],
      [.4,{horse:0}],[.42,{horse:.55,r:0,hop:0,x:HX,sq:.7,hr:0,w:1,flat:0,sit:0,crouch:0,up:0,fluff:0,sweat:0,pop:0}],[.6,{sq:1.06}],[.75,{sq:1,horse:1}],
      [.85,{r:5}],[.93,{r:-5}],[1.01,{r:4}],[1.1,{r:0,hr:-18}],
      [1.25,{hr:-26}],[1.4,{r:-16}],[1.75,{r:-20,hr:-30}],[1.95,{r:0,hr:0,sq:.92}],[2.05,{sq:1}],
      [2.14,{hr:-30,r:-7}],[2.26,{hr:-2,r:0}],[2.4,{hr:-32,r:-9}],[2.52,{hr:0,r:0}],
      [2.68,{w:-1,hop:16,hr:-10}],[2.78,{hop:0}],[2.95,{w:1,hop:16,hr:-10}],[3.05,{hop:0}],
      [3.2,{w:-1,hop:12}],[3.28,{w:1}],[3.36,{w:-1}],[3.44,{w:1,hop:0,hr:0}],
      [3.6,{gal:1}],[3.95,{x:640}],[4.0,{w:1}],[4.08,{w:-1}],[4.85,{x:250}],[4.9,{w:-1}],[4.98,{w:1}],[5.9,{x:632}],
      [5.95,{x:634,gal:1,sq:1,r:0,hr:0}],[6.05,{x:616,r:-14,sq:.84,gal:0}],[6.3,{x:608,r:0,sq:1,flat:1,hr:26}],[8,{}]])
    const land=(tl:number)=>Math.max(0,1-abs(t-tl)/.08)
    const C={...C0,sq:C0.sq*(1-.12*(land(6.42)+land(6.82)+land(7.22)+land(7.55)))}
    // 寶寶：啵的時候就坐上馬鞍 → 跑的時候一顛一顛 → 5.95 撞到門柱被彈起來 → 6.42 坐回背上，再跳三下
    const sd=saddleOf(C,t)
    const B=track(t,{...Bb.B!},[[0,{}],[.42,{sq:.88}],[.6,{sq:1}],[1.3,{fl:-50,fr:50}],[1.95,{fl:0,fr:0}],[5.9,{}],[6.0,{fl:-70,fr:70}],[6.42,{fl:0,fr:0}],[8,{}]])
    const ride=e(.3,.14)
    B.x=lerp(Bb.B!.x,sd[0],ride);B.y=lerp(Bb.B!.y,sd[1],ride)
    if(t<.75)B.hop+=40*sin(PI*k(.3,.45))
    if(t>3.6&&t<5.95)B.hop+=9*abs(sin(t*15))
    const j=(a:number,b:number,h:number)=>t>a&&t<b?h*sin(PI*(t-a)/(b-a)):0
    if(t>=5.95){B.hop+=j(5.95,6.42,64)+j(6.42,6.82,34)+j(6.82,7.22,26)+j(7.22,7.55,14);B.sq*=1-.14*(land(6.42)+land(6.82)+land(7.22)+land(7.55));if(t>7.55)B.rock=5*sin((t-8)*8)}
    // 2.05～2.55 寶寶咬住兩隻馬耳朵當韁繩，拉兩下
    const rein=span(2.04,2.56,.08)
    if(rein>0){aim(B,'L',horsePt(C,t,-22,-64),rein,'mouth');aim(B,'R',horsePt(C,t,14,-64),rein,'mouth')}
    // 2.6～3.45 三顆頭各喊一個方向
    const yell=(h:HK,tc:number)=>{const w=span(tc,tc+.36,.06);B[hk(h,'j')]+=1.1*w;B[hk(h,'y')]-=14*w;B[hk(h,'r')]+=(h==='L'?-16:h==='R'?16:0)*w;return w}
    const yl=[yell('L',2.6),yell('R',2.87),yell('M',3.14)]
    const BF=faces({L:hf(rein>.5?'squeeze':'happy',yl[0]>.3||rein>.5?'open':'open'),M:hf(yl[2]>.3?'wide':'happy',yl[2]>.3?'open':'grin'),R:hf(rein>.5?'squeeze':'happy',yl[1]>.3?'open':t>3.6&&t<5.95?'tongue':'open')})
    // 大三頭犬：看著笑 → 跟著馬左看右看 → 跟著跑、一邊叫；馬從面前跑過去時跳起來讓路 → 撞柱子嚇一跳 → 跑過來低頭看，笑到跳起來
    const D=track(t,{...Bb.D},[[0,{}],[1.0,{...H3({x:0,y:0,r:0,j:0,look:8,up:0}),tail:0,wag:1.5,hop:0}],
      [1.3,{...H3({j:.8})}],[1.5,{...H3({j:.2})}],[1.7,{...H3({j:.8})}],[1.9,{...H3({j:0})}],
      [2.6,{}],[2.75,{...H3({look:-10,r:-10})}],[3.0,{...H3({look:10,r:10})}],[3.2,{...H3({look:-10,r:-12})}],[3.32,{...H3({look:10,r:12})}],[3.5,{...H3({look:8,r:0})}],
      // 跟著跑到右邊 → 馬從面前跑過去，跳起來讓路（兩次）
      [3.6,{}],[3.95,{x:450,run:1}],[4.05,{run:0}],
      [4.32,{hop:0}],[4.47,{hop:56,sq:1.05,...H3({j:.9,ear:1,y:-14})}],[4.62,{hop:0,sq:.95}],[4.72,{sq:1,...H3({ear:0,y:0})}],
      [5.25,{hop:0}],[5.4,{hop:50,sq:1.05,...H3({j:.9,ear:1,y:-14})}],[5.55,{hop:0,sq:.95}],[5.65,{sq:1,...H3({ear:0,y:0})}],[5.9,{x:450}],
      [6.05,{hop:24,...H3({look:10,j:.8,ear:1,y:-16})}],[6.2,{hop:0}],[6.3,{...H3({y:0,j:.3,ear:0})}],
      [6.5,{x:450}],[6.95,{x:436,run:1,...H3({look:10,up:-8,y:12})}],[7.05,{run:0}],[7.5,{hop:0}],[7.62,{hop:16}],[7.75,{hop:0}],[8,{}]])
    idle(D,t,span(1.9,2.6,.2))
    if(t>3.55&&t<5.95){const run=span(3.55,5.95,.2);D.hop+=run*6*abs(sin(t*13));for(const [i,h] of HEADS.entries()){D[hk(h,'j')]+=run*(.3+.3*sin(t*10+i));D[hk(h,'tg')]+=run*1.2;D[hk(h,'look')]=lerp(D[hk(h,'look')],C.x>D.x?10:-10,run)}}
    if(t>6.3){const u=e(6.3,.3);for(const [i,h] of HEADS.entries()){D[hk(h,'j')]+=u*(.6+.4*sin((t-8)*13+i));D[hk(h,'y')]+=u*6*sin((t-8)*9+i)}}
    // 7.0～7.45 愛吃的頭低頭舔一下趴著的小偷
    const lk=span(7.0,7.45,.12)
    if(lk>0){aim(D,'R',horsePt(C,t,-10,-6),lk,'mouth');D.Rtg+=1.4*lk;D.Rj=lerp(D.Rj,.5,lk)}
    const F=faces({L:hf(t>5.95&&t<6.3?'wide':'happy',t>6.3?'grin':'open'),M:hf(t>5.95&&t<6.3?'wide':'happy',t>6.3?'grin':'open'),R:hf(t>5.95&&t<6.3?'wide':lk>.3?'squeeze':'happy',t>6.3?(lk>.3?'tongue':'grin'):'tongue')})
    const CF=t<.42?cf('wavy','dizzy'):t<1.25?cf('smile','open'):t<1.95?cf('laugh','happy'):t<2.05?cf('grin','happy'):t<2.56?cf('shock','squeeze'):t<3.2?cf('o','wide'):t<3.6?cf('wavy','dizzy'):t<4.9?cf('laugh','happy'):t<5.95?cf('strain','squeeze'):cf('bleh','dizzy')
    const bh=HEADS.map(h=>headOf(B,h))
    // 撞完柱子鏡頭往右帶一點，趴著的馬在畫面中間
    // 跑起來鏡頭退一點，看得到馬從右跑到左再跑回來；撞完柱子鏡頭推回來、往右帶一點，趴著的馬在畫面中間
    const cam=track(t,{...CAMB},[[0,{}],[3.5,{}],[3.9,{z:1.08,x:450,y:248}],[5.9,{}],[6.6,{z:1.13,x:442,y:244}],[8,{}]])
    return {cam,D,F,C,CF,doors:1,glow:.35,umb:1,basket:true,blanket:1,B,BF,inBasket:false,front:<>
      {blanketAt(BLK,-12,.75,.5,t)}
      <Puff x={HX} y={370} k={k(.34,.5)} s={.8}/>
      {((t>3.6&&t<5.95)||(t>.45&&t<1.1))&&<Puff x={C.x-C.w*60} y={404} k={(t*3)%1} s={.4} color="#fff4d6" edge="#e0c98a"/>}
      {t>3.6&&t<5.95&&<Puff x={D.x+(C.x>D.x?-80:80)} y={404} k={(t*2.6+.5)%1} s={.5} color="#fff4d6" edge="#e0c98a"/>}
      {seq(3).map(i=><Bark key={i} x={mouthOf(D,HEADS[i])[0]} y={mouthOf(D,HEADS[i])[1]} k={k(3.8+i*.75,.35)} dir={C.x>D.x?1:-1} s={.7}/>)}
      <Bark x={mouthOf(D,'M')[0]} y={mouthOf(D,'M')[1]} k={k(7.6,.35)} dir={1} s={.8}/>
      {t>4.4&&t<4.75&&seq(2).map(i=><path key={'j'+i} d={`M${D.x-60+i*120} ${D.y-D.hop+10}l${i?14:-14} 14`} stroke={ink} strokeWidth="5" strokeLinecap="round"/>)}
      <Pop x={736} y={322} k={k(5.95,.3)}/>
      {t>6.1&&<Dizzy x={horsePt(C,t,0,-40)[0]} y={horsePt(C,t,0,-40)[1]} t={t} s={.9}/>}
      {t>1.25&&t<1.95&&seq(3).map(i=><path key={i} d={`M${C.x+92+i*6} ${C.y-150-i*14}l${18} ${-8}`} stroke={ink} strokeWidth="5" strokeLinecap="round" opacity={1-k(1.25+i*.1,.5)}/>)}
      {rein>.3&&seq(2).map(i=><path key={'r'+i} d={`M${horsePt(C,t,i?30:-30,-80)[0]} ${horsePt(C,t,i?30:-30,-80)[1]}l${i?10:-10} -10`} stroke={ink} strokeWidth="4" strokeLinecap="round"/>)}
      <ArrowBubble x={bh[0][0]-30} y={bh[0][1]-80} k={k(2.6,.5)} dir={-1}/>
      <ArrowBubble x={bh[2][0]+30} y={bh[2][1]-80} k={k(2.87,.5)} dir={1}/>
      <ArrowBubble x={bh[1][0]} y={bh[1][1]-92} k={k(3.14,.5)} dir={0}/>
      {t>2.7&&t<3.55&&<Ask x={horsePt(C,t,0,-60)[0]+20} y={horsePt(C,t,0,-60)[1]-50} s={.6}/>}
    </>}
  }
  case 'play:球':{
    // 愛吃的頭用鼻子推一推躺著的小偷——啵！縮成一顆條紋球（臉和眼罩一直露在前面，外面一圈白邊）→
    // 寶寶三顆頭輪流聞一聞球 → 小偷想偷偷滾走，被愛吃的頭用鼻子推回來 → 寶寶用頭碰一下，球滾出去，換老大推回來（小偷一下嚇到、一下哭）→
    // 寶寶往後退、蹬蹬腳 → 寶寶衝過來用頭一頂！鏡頭拉開一點，球飛起來：
    // 愛吃的頭頂、老大頂、愛睡的頭頂，飛到寶寶那裡被跳起來頂回去，愛吃的頭再頂一下——每頂一下球就壓扁、小偷換一個表情（暈、哭、吐舌頭）→
    // 最後掉在老大的鼻子上，像海獅頂球一樣一直轉（鏡頭推回來）；寶寶拍手跳，另外兩顆頭一邊叫一邊搖頭晃腦，老大把球頂高再接住
    const Bb=endOf('baby',6.2)
    const BR=58*CAT.s  // 球的半徑
    const BX=LX, BY=410-BR, BBX=660
    const bh=headOf({...BABY,x:BBX,y:410},'M')
    const cam=track(t,{...CAMB},[[0,{}],[3.3,{}],[3.8,{z:1.12,x:440,y:238}],[6.1,{}],[6.65,{z:1.1,x:430,y:240}],[8,{}]])
    const ballAt=(x:number,cy:number):Partial<CP>=>({x,y:cy+BR,hop:0})
    type K=[number,P,number]  // 時間、球心、這一段飛多高
    const BHR=52*HS*1.2*BABY.s  // 寶寶頭的半徑
    const bTop:P=[bh[0]-6,bh[1]-84-BHR-BR+8]
    const path:K[]=[[3.55,[BX,BY],0],[4.0,[476,150],70],[4.45,[338,104],22],[4.9,[214,142],22],[5.5,bTop,44],[5.95,[476,150],44],[6.4,[352,150],30]]
    const posAt=(tt:number):P=>{if(tt<path[0][0]||tt>=path[path.length-1][0])return tt<path[0][0]?[BX,BY]:path[path.length-1][1];let i=0;while(tt>=path[i+1][0])i++;const [t0,p0]=path[i],[t1,p1,h]=path[i+1];return toss((tt-t0)/(t1-t0),p0,p1,h) as P}
    let ball:P=posAt(t)
    const fly=t>=3.55&&t<6.4
    const tcs=path.map(p=>p[0])
    const bump=(tc:number,w=.08)=>Math.max(0,1-abs(t-tc)/w)
    const C0=track(t,{...Bb.C},[
      [0,{}],[.45,{r:-200,hop:-10,lL:0,lR:0}],[.47,{ball:1,r:0,hop:0,x:LX,y:410,sq:.8,w:1,hr:0,up:0,fluff:0,sweat:0,pop:0}],[.65,{sq:1.08}],[.8,{sq:1}],
      [.95,{x:LX+26}],[1.2,{x:BX}],[1.9,{x:BX}],[2.24,{x:BX-62}],[2.3,{x:BX-64}],[2.56,{x:BX}],
      [2.62,{sq:1}],[2.68,{sq:.84,x:BX-12}],[2.8,{sq:1.06}],[2.9,{sq:1}],[2.98,{x:BX-50}],[3.04,{x:BX-52}],[3.3,{x:BX}],[3.55,{}]])
    // 在地上滾：球轉的角度跟著位置走
    let C={...C0,spin:t<.47?0:t<1.2?420*e(.47,.73):t<3.55?420+(C0.x-BX)/BR*57.3:420-760*(t-3.55)}
    if(fly)C={...C,...ballAt(ball[0],ball[1]),sq:1-.32*tcs.slice(1).reduce((m,tc)=>m+bump(tc),0)+.12*tcs.slice(1).reduce((m,tc)=>m+bump(tc+.12,.06),0)}
    if(t>=3.55&&t<3.63)C={...C,sq:.72+.28*(t-3.55)/.08}
    if(t>=6.4){
      // 老大頂著球：晃一晃；7.0 頂高再接住
      const bb=t<6.6?24*sin(PI*(t-6.4)/.2):t<6.72?7*sin(PI*(t-6.6)/.12):0
      const up=t>7.0&&t<7.42?60*sin(PI*(t-7.0)/.42):0
      ball=[352+8*sin((t-8)*4),150-bb-up]
      C={...C,...ballAt(ball[0],ball[1]),spin:420-760*2.85-600*(t-6.4),sq:1-.25*bump(6.4)-.25*bump(7.42)}
    }
    // 頂到的那一下：頭從下面往上一頂（衝過去再彈回來）
    const tri=(tc:number,a=.26,b=.3)=>t<tc-a||t>tc+b?0:t<tc?smooth((t-(tc-a))/a):1-smooth((t-tc)/b)
    const D=track(t,{...Bb.D},[[0,{}],[1.0,{...H3({x:0,y:0,r:0,j:0,look:6,up:0}),tail:0,wag:1.5}],[8,{}]])
    // .1～.6 愛吃的頭用鼻子推小偷
    aim(D,'R',[Bb.C.x-26,316],span(.08,.62,.15),'head')
    const hit=(h:HK,tc:number,[bx,by]:P)=>{const w=tri(tc);if(w>0){aim(D,h,[bx+(h==='L'?-4:h==='R'?6:0),by+BR+48-14*bump(tc,.1)],w,'head');D[hk(h,'j')]+=.5*w;D[hk(h,'r')]+=(h==='L'?-10:h==='R'?10:0)*w}}
    hit('R',4.0,path[1][1]);hit('M',4.45,path[2][1]);hit('L',4.9,path[3][1]);hit('R',5.95,path[5][1])
    // 滾走的球被大狗用鼻子推回來（1.75 愛吃的頭、2.55 愛吃的頭、3.25 老大）
    const nudge=(h:HK,tc:number)=>{const w=tri(tc,.2,.32);if(w>0){aim(D,h,[C0.x-BR-34,BY+6],w,'head');D[hk(h,'r')]+=-14*w}}
    nudge('R',2.32);nudge('M',3.06)
    const bal=e(6.2,.22)
    if(bal>0){aim(D,'M',[ball[0],ball[1]+BR+48],bal,'head');D.Mr=lerp(D.Mr,5*sin((t-8)*4),bal);D.Mup=lerp(D.Mup,9,bal)}
    idle(D,t,span(1.0,3.5,.3))
    if(t>1.0)for(const h of HEADS)if(!(h==='M'&&bal>0))D[hk(h,'look')]=Math.max(-10,Math.min(10,(ball[0]-headOf(D,h)[0])/8))
    if(t>6.6){const u=e(6.6,.3);for(const [i,h] of (['L','R'] as HK[]).entries()){D[hk(h,'j')]+=u*(.55+.4*sin((t-8)*12+i*2));D[hk(h,'y')]+=u*7*sin((t-8)*9+i*2);D[hk(h,'r')]+=u*10*sin((t-8)*6+i*3)};D.hop+=u*4*abs(sin((t-8)*8))}
    // 寶寶：跳下來站到右邊 → 輪流聞一聞 → 2.62 用頭碰球 → 3.55 衝過來一頂 → 5.5 跳起來頂回去 → 6.6 拍手跳
    const B=track(t,{...Bb.B!},[[0,{}],[.05,{sq:.9}],[.4,{x:BBX,y:410,sq:1}],[.5,{sq:.9}],[.6,{sq:1,...H3({look:-8,up:0})}],
      [2.42,{}],[2.5,{sq:.86}],[2.58,{sq:1}],[3.0,{x:BBX}],[3.26,{x:BBX+42,sq:.82}],[3.32,{sq:1}],[3.5,{x:BBX-44}],[3.8,{x:BBX}],[6.4,{}],[6.7,{...H3({look:-6,up:8})}],[8,{}]])
    if(t<.45)B.hop+=70*sin(PI*k(.05,.35))
    // 球被推回來，寶寶高興得跳一下；3.0～3.3 往後退、蹬蹬腳
    if(t>2.36&&t<2.6)B.hop+=30*sin(PI*k(2.36,.24))
    if(t>3.04&&t<3.3)B.rock=8*sin((t-3.04)*40)
    const bhit=(h:HK,tc:number,[bx,by]:P,a=.26)=>{const w=tri(tc,a);if(w>0){aim(B,h,[bx,by],w,'head');B.hop+=12*w}}
    bhit('L',2.62,[BX+BR+34,BY+4]);bhit('M',3.55,[BX+BR+36,BY-4],.3)
    // 1.3～1.8 寶寶三顆頭輪流低頭聞一聞球
    for(const [h,tc] of [['L',1.4],['M',1.58],['R',1.76]] as [HK,number][])aim(B,h,[BX+BR+30,BY-14],tri(tc,.14,.18),'head')
    if(t>5.0&&t<5.95)B.hop+=72*sin(PI*clamp((t-5.1)/.8))
    bhit('M',5.5,[bTop[0]+6,bTop[1]+BR+BHR-8],.3)
    if(t>6.7){B.hop+=16*abs(sin((t-8)*9));B.fl=-60+40*sin((t-8)*18);B.fr=60-40*sin((t-8)*18)}
    const BF=faces({L:hf(tri(2.62)>.5?'squeeze':'happy','open'),M:hf(tri(3.55)+tri(5.5)>.5?'squeeze':'wide',t>6.6?'grin':'open'),R:hf('happy','tongue')})
    const F=faces({L:hf(tri(4.9)>.6?'squeeze':'happy',tri(4.9)>.3?'open':t>6.6?'grin':'grin'),M:hf(tri(4.45)>.6?'squeeze':t>6.4?'cross':'happy',t>6.4?'grin':'open'),R:hf(tri(4.0)+tri(5.95)>.6?'squeeze':'happy',t>6.6?'grin':t>.8?'tongue':'open')})
    // 小偷的臉：每頂一下換一個表情（嚇到、吐舌頭暈、哭、鼓起來、吐舌頭、暈…）
    const near=[2.62,...tcs].some(tc=>abs(t-tc)<.08)
    const cry=(t>2.62&&t<3.0)||(t>4.45&&t<4.9)||(t>5.95&&t<6.4)
    const CF=t<.47?cf('wavy','dizzy'):t<1.2?cf('o','dizzy'):near?cf('strain','squeeze'):t<1.3?cf('wavy','open'):t<1.9?cf(t<1.6?'o':'grin',t<1.6?'squeeze':'sly'):t<2.3?cf('grin','sly'):t<2.56?cf('shock','wide'):
      t<2.62?cf('frown','squeeze'):t<3.0?cf('wavy','squeeze'):t<3.3?cf('frown','dizzy'):t<3.55?cf('shock','wide'):
      t<4.0?cf('shock','wide'):t<4.45?cf('bleh','dizzy'):t<4.9?cf('wavy','squeeze'):t<5.5?cf('puff','wide'):t<5.95?cf('bleh','squeeze'):t<6.4?cf('wavy','squeeze'):t<7.0?cf('frown','dizzy'):t<7.45?cf('shock','wide'):cf('wavy','dizzy')
    const pops=[[2.62,[BX+BR,BY]],[3.55,[BX+BR,BY]],...path.slice(1).map(([tc,p])=>[tc,[p[0],p[1]+BR]]),[7.42,[352,150+BR]]] as [number,P][]
    return {cam,D,F,C,CF,doors:1,glow:.35,umb:1,basket:true,blanket:1,B,BF,inBasket:false,front:<>
      {blanketAt(BLK,-12,.75,.5,t)}
      <Puff x={Bb.C.x} y={380} k={k(.42,.5)} s={.8}/>
      {pops.map(([tc,p])=><Pop key={tc} x={p[0]} y={p[1]} k={k(tc,.3)}/>)}
      {[2.32,3.06].map(tc=><Pop key={'n'+tc} x={BX-62-BR} y={BY} k={k(tc,.28)}/>)}
      {t>1.9&&t<3.3&&abs(C0.x-BX)>8&&<Puff x={C0.x+(t<2.3||(t>2.62&&t<3.04)?BR:-BR)} y={404} k={(t*3)%1} s={.35} color="#fff4d6" edge="#e0c98a"/>}
      {t>3.04&&t<3.32&&<Puff x={B.x+40} y={404} k={(t*4)%1} s={.4} color="#fff4d6" edge="#e0c98a"/>}
      {fly&&seq(4).map(i=>{const q=posAt(t-.045*(i+1));return <circle key={i} cx={q[0]} cy={q[1]} r={BR*(1-.15*i)} fill="#fff" opacity={.42-.09*i}/>})}
      {fly&&seq(3).map(i=><path key={'l'+i} d={`M${ball[0]-BR-12-i*10} ${ball[1]-20+i*20}a${BR+16} ${BR+16} 0 0 1 ${10} ${-30}`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8"/>)}
      {cry&&seq(2).map(i=>{const g=((t*2.4)+i*.5)%1;return <Drop key={'c'+i} x={ball[0]+(i?1:-1)*(30+30*g)} y={ball[1]-10+40*g*g-20*g} s={.8*(1-g*.4)}/>})}
      {t>6.7&&seq(3).map(i=>{const g=((t-6.7)*1.1+i*.33)%1;return <Spark key={i} x={B.x-50+i*50} y={B.y-B.hop-170-50*g} s={.5*(1-g)} r={t*90}/>})}
      {t>6.7&&(['L','R'] as HK[]).map((h,i)=><Bark key={h} x={mouthOf(D,h)[0]} y={mouthOf(D,h)[1]} k={((t-6.7)*1.4+i*.5)%1} dir={h==='L'?-1:1} s={.6}/>)}
    </>}
  }
  case 'play:糖':{
    // 小偷暈暈地爬起來 → 寶寶跑去咬起地上的被子，繞著他跑一圈——啵！包成一顆粉紅色的大糖果（頭露在上面），寶寶從他頭上跳回去 →
    // 糖果想偷偷跳走（蹦蹦蹦往左）——愛吃的頭張大嘴巴流著口水擋在前面！嚇得他蹦回寶寶身邊 → 寶寶從旁邊、從上面親他（臉一直露在中間）：左邊的頭親臉頰、中間的頭從上面親額頭、右邊的頭跳起來親頭頂，
    // 再連親兩下，最後三顆頭一起親；小偷臉越來越紅、眼睛變愛心、頭上冒出棒棒糖的捲捲 →
    // 愛吃的頭忍不住，舔一大口！糖紙轉開，小偷轉著飛出來，咚一聲掉進一大灘口水裡 → 寶寶跑過去抱住他；大狗笑著，愛吃的頭又舔他一口，他整隻濕答答還在笑
    const Bb=endOf('baby',6.2)
    const CX=LX, BBX=676
    const BHR=52*HS*1.2*BABY.s
    const C0=track(t,{...Bb.C},[
      [0,{}],[.2,{}],[.6,{r:0,hop:0,x:CX,lL:0,lR:0,fluff:0,sweat:0,up:0,sq:1,pop:0}],
      [.95,{wrap:0}],[.97,{wrap:1,sq:.8,w:1,hr:0}],[1.15,{sq:1.06}],[1.4,{sq:1}],
      [1.5,{r:5}],[1.7,{r:-5}],[1.9,{x:CX,r:0}],[2.3,{x:CX-66,r:-6}],[2.36,{r:4}],[2.5,{x:CX-66,r:0}],[2.86,{x:CX,r:8}],[2.98,{r:0}],
      [3.0,{cheek:.3}],[4.6,{swirl:1,cheek:1}],
      [5.9,{}],[6.05,{sq:.9}],[6.2,{wrap:1}],[6.22,{wrap:0,sq:1,r:0}],[6.4,{hop:70,r:400,x:CX-6}],[6.6,{hop:0,r:720,x:CX-10,sit:1,sq:.8,drip:1}],[6.75,{sq:1}],
      [7.05,{}],[7.2,{hr:14,sq:.94}],[7.45,{hr:0,sq:1}],[8,{drip:.8}]])
    // 每親一下：糖果晃一下、縮一下
    const KS:[HK|'all',number][]=[['L',3.1],['M',3.6],['R',4.1],['L',4.55],['M',4.8],['all',5.35]]
    const kissW=(tc:number)=>t<tc-.22||t>tc+.3?0:t<tc?smooth((t-tc+.22)/.22):1-smooth((t-tc)/.3)
    const wob=KS.reduce((m,[,tc])=>m+Math.max(0,1-abs(t-tc-.04)/.1),0)
    // 1.9～2.3 蹦三下往左逃；2.5～2.86 嚇得大步蹦兩下回來
    const hopA=t>1.9&&t<2.3?22*abs(sin(PI*(t-1.9)/.1333)):t>2.5&&t<2.86?46*abs(sin(PI*(t-2.5)/.18)):0
    let C={...C0,hop:C0.hop+hopA,sq:C0.sq-.06*wob,r:C0.r+5*wob*sin((t-3)*30),spin:t>=.97&&t<1.4?360*(1-e(.97,.43)):t>5.95&&t<6.2?720*k(5.95,.25):0}
    if(t<.95){const u=span(.2,.95,.15);C={...C,aL:lerp(C.aL,120,u)+20*sin(t*14)*u,aR:lerp(C.aR,120,u)-20*sin(t*14)*u,eL:lerp(C.eL,-30,u),eR:lerp(C.eR,-30,u)}}
    if(t>=6.6){const u=e(6.6,.3);C={...C,aL:lerp(C.aL,60,u)+10*sin((t-8)*9),eL:lerp(C.eL,-40,u),aR:lerp(C.aR,60,u)-10*sin((t-8)*9),eR:lerp(C.eR,-40,u)}}
    const face=faceOf(C)
    // 寶寶：跳下來跑去咬被子 → 從小偷前面繞過去 → 啵！→ 從糖果上面跳回來 → 從右邊親他 → 6.6 跑過去抱他
    const B=track(t,{...Bb.B!},[[0,{}],[.06,{sq:.9}],[.38,{x:712,y:414,sq:1}],[.44,{sq:.9}],[.52,{sq:1,...H3({look:-8,up:0})}],[.95,{x:428,y:420,run:1}],[.97,{run:0}],[1.45,{x:BBX,y:410}],[1.5,{sq:.86}],[1.6,{sq:1,...H3({look:-8,up:6})}],
      [6.62,{x:BBX}],[7.0,{x:634}],[8,{}]])
    if(t<.42)B.hop+=56*sin(PI*k(.06,.32))
    if(t>.52&&t<.95)B.y+=10*sin(PI*k(.52,.43))
    if(t>.97&&t<1.45)B.hop+=118*sin(PI*k(.97,.48))
    if(t>2.84&&t<3.08)B.hop+=36*sin(PI*k(2.84,.24))
    if(t>.3&&t<.6)aim(B,'M',[BLK[0]-8,BLK[1]-24],span(.3,.6,.1),'mouth')
    // 親的地方：左邊的頭親右臉頰（從旁邊）、中間的頭親額頭（從上面）、右邊的頭跳起來親頭頂右邊（從上面）
    const spot:Record<HK,P>={L:[face[0]+42+BHR-6,face[1]+10],M:[face[0]+6,face[1]-40-BHR+8],R:[face[0]+58,face[1]-36-BHR+4]}
    const kw=KS.map(([h,tc])=>{const w=kissW(tc);if(w>0){for(const hh of h==='all'?HEADS:[h])aim(B,hh,spot[hh],w,'head');B.hop+=(h==='R'||h==='all'?40:16)*w}return w})
    // 抱住他：三顆頭靠在他的右邊和頭上，不擋住他的臉
    if(t>6.9){const u=e(6.9,.3);aim(B,'L',[face[0]+86,face[1]+40],u,'head');aim(B,'M',[face[0]+64,face[1]-76],u,'head');aim(B,'R',[face[0]+130,face[1]+2],u,'head');B.rock=-4*u+3*sin((t-8)*8)*u}
    const kissing=(h:HK)=>KS.some(([hh,tc],i)=>(hh===h||hh==='all')&&kw[i]>.3)
    const BF=faces({L:hf('happy',kissing('L')||(t>.5&&t<.95&&false)?'whistle':'smile'),M:hf(kissing('M')?'happy':'wide',kissing('M')||(t>.5&&t<.95)?'whistle':'grin'),R:hf('happy',kissing('R')?'whistle':'tongue')})
    // 大三頭犬：頭放回來 → 愛吃的頭盯著糖果流口水 → 5.75～6.35 舔一大口 → 笑；7.05 愛吃的頭再舔他一口
    const D=track(t,{...Bb.D},[[0,{}],[1.0,{...H3({x:0,y:0,r:0,j:0,look:8,up:0}),tail:0,wag:1.5}],[8,{}]])
    idle(D,t,span(1.0,5.7,.3),['L','M'])
    const drool=span(1.3,5.8,.3)
    aim(D,'R',[438,222],drool,'head');D.Rtg+=1.2*drool;D.Rlook=lerp(D.Rlook,10,drool)
    // 1.95～2.5 愛吃的頭張大嘴巴擋在他前面
    const loom=span(2.18,2.72,.12)
    aim(D,'R',[CX-66-104,300+6*sin(t*20)],loom,'head');D.Rj+=.9*loom
    const lick=span(5.7,6.4,.15)
    aim(D,'R',[CX-60,352-90*k(5.98,.25)],lick,'mouth');D.Rj+=.4*lick
    const lick2=span(7.0,7.45,.1)
    aim(D,'R',[face[0]-54,face[1]+4-40*k(7.12,.22)],lick2,'mouth');D.Rj+=.4*lick2
    if(t>6.5){const u=e(6.5,.3);for(const [i,h] of HEADS.entries()){D[hk(h,'j')]+=u*(.55+.35*sin((t-8)*12+i));D[hk(h,'y')]+=u*5*sin((t-8)*9+i)};D.hop+=u*4*abs(sin((t-8)*8))}
    const F=faces({L:hf(t<1.0?'wide':'happy',t>6.5?'grin':t<1.0?'o':'smile'),M:hf(t<1.0?'wide':'happy',t>6.5?'grin':t<1.0?'o':'smile'),R:hf(t<1.0?'wide':t<5.7?'happy':t<6.4?'squeeze':'happy',t>6.5?'grin':'tongue')})
    const anyK=kw.some(w=>w>.5)
    const CF=t<.97?cf('wavy','dizzy'):t<1.4?cf('o','wide'):t<1.9?cf('wavy','open'):t<2.3?cf('grin','sly'):t<2.5?cf('shock','wide'):t<2.86?cf('strain','squeeze'):t<3.0?cf('wavy','open'):t<4.4?(anyK?cf('o','squeeze'):cf('wavy','happy')):t<5.7?(anyK?cf('kiss','heart'):cf('wavy','heart')):t<6.6?cf('shock','wide'):t<6.9?cf('bleh','squeeze'):t<7.1?cf('smile','happy'):t<7.4?cf('o','squeeze'):cf('smile','heart')
    const rm=mouthOf(D,'R'), bm=mouthOf(B,'M')
    const puddle=e(6.0,.6)
    const blk=t<.42?blanketAt(BLK,-12,.75,.5,t):t<.97?blanketAt([bm[0]+40,bm[1]+60],-30+20*sin(t*20),.8,.7+.1*sin(t*16),t):null
    // 大舌頭（看得到在舔）
    const tg=(to:P,w:number)=>w>0?<g strokeLinecap="round" fill="none">
      <path d={`M${rm[0]} ${rm[1]}L${lerp(rm[0],to[0],w)} ${lerp(rm[1],to[1],w)}`} stroke={ink} strokeWidth="26"/>
      <path d={`M${rm[0]} ${rm[1]}L${lerp(rm[0],to[0],w)} ${lerp(rm[1],to[1],w)}`} stroke={PINK} strokeWidth="17"/></g>:null
    return {cam:{...CAMB},D,F,C,CF,doors:1,glow:.35,umb:1,basket:true,blanket:1,B,BF,inBasket:false,behind:<>
      {puddle>0&&<ellipse cx={CX-6} cy={414} rx={130*puddle} ry={22*puddle} fill="#bfe8ff" stroke="#7fb8d8" strokeWidth="4" opacity=".9"/>}
    </>,front:<>
      {blk}
      {tg([CX-46,330-100*k(5.98,.25)],span(5.84,6.22,.06))}
      {tg([face[0]-30,face[1]-10-50*k(7.12,.22)],span(7.06,7.38,.06))}
      <Puff x={CX} y={360} k={k(.9,.5)} s={1} color="#ffd6e8" edge="#e0679a"/>
      {drool>0&&t<6.4&&<Drop x={rm[0]+4} y={rm[1]+20+40*((t*1.4)%1)} s={1}/>}
      {loom>.3&&seq(2).map(i=><Drop key={'l'+i} x={rm[0]-10+i*22} y={rm[1]+14+50*(((t*2)+i*.5)%1)} s={1.1}/>)}
      {t>2.3&&t<2.56&&<At x={face[0]+20} y={face[1]-84} s={.9*Math.min(1,(t-2.3)*8)}><path d="M-5 -44L5 -44L2.5 -8L-2.5 -8Z" fill={ink} stroke={ink} strokeWidth="4" strokeLinejoin="round"/><circle cy={5} r={5.5} fill={ink}/></At>}
      {t>2.5&&t<2.86&&<Puff x={C.x-40} y={404} k={(t*4)%1} s={.4} color="#fff4d6" edge="#e0c98a"/>}
      {KS.map(([h,tc])=>(h==='all'?HEADS:[h]).map(hh=>{const p=spot[hh];return <Pop key={tc+hh} x={(p[0]+face[0])/2+(hh==='L'?10:0)} y={(p[1]+face[1])/2} k={k(tc,.3)} color="#ff8fb1"/>}))}
      {t>3.0&&t<6.0&&seq(4).map(i=>{const g=((t-3)*.9+i*.25)%1;return <Heart key={i} x={face[0]-70+i*30+10*sin(t*4+i)} y={face[1]-90-60*g} s={.9*(1-g*.3)} o={1-g}/>})}
      <Pop x={CX-40} y={300} k={k(6.15,.3)} color="#ff8fb1"/>
      {t>6.2&&t<7.4&&sides.map(sd=>{const g=k(6.2,1.2);return <At key={sd} x={CX+sd*(60+150*g)} y={320-120*g+130*g*g} r={sd*g*700} s={.7}>
        <path d={`M0 0L${sd*40} -28Q${sd*50} 0 ${sd*40} 28Z`} fill="#ffb3d1" stroke={ink} strokeWidth="5" strokeLinejoin="round"/></At>})}
      {t>6.6&&seq(5).map(i=>{const g=((t-6.6)*1.2+i*.2)%1;return <circle key={i} cx={CX-100+i*48} cy={410-30*sin(PI*g)} r={6*(1-g)} fill="#bfe8ff" stroke="#7fb8d8" strokeWidth="2.5"/>})}
      {t>7.0&&seq(3).map(i=>{const g=((t-7)*1+i*.33)%1;return <Heart key={'h'+i} x={B.x-70+i*36} y={B.y-B.hop-150-50*g} s={1.1*(1-g*.3)} o={1-g}/>})}
    </>}
  }
  default:return {D:{...DG},F:faces(),C:{...CB},CF:CF0,crack:CR}
  }
}
// 睡著的呼吸：從上一段接過來（ph＝上一段結束時已經過了多久），開頭不會跳
function breathe(D:DP,t:number,ph:number,amp=1){
  const w=3.2, d=(o:number)=>amp*(sin((t+ph)*w+o)-sin(ph*w+o))
  D.sq+=.025*d(0);D.Ly+=3*d(0);D.My+=3*d(1);D.Ry+=3*d(2)
}
// 醒著沒事做的時候：三顆頭各自歪頭、點頭（w＝多少）
function idle(D:DP,t:number,w:number,hs:HK[]=HEADS){
  if(w<=0)return
  for(const h of hs){const i=HEADS.indexOf(h);D[hk(h,'y')]+=w*5*sin(t*5.2+i*2.1);D[hk(h,'r')]+=w*7*sin(t*3.1+i*1.7)}
}
function pick<T extends Record<string,number>>(o:T,keys:(keyof T)[]):Partial<T>{return Object.fromEntries(keys.map(k=>[k,o[k]])) as Partial<T>}

export function ThreeGate({page,c,t,pulse,hits}:Shot){
  const s=scene(page,c,t)
  s.C={...s.C,w:s.C.w<0?-1:1}
  const D={...s.D}, F={...s.F}
  // 點畫面：三頭犬跳一下、耳朵甩起來；第三下三顆頭一起打噴嚏，小偷的毛被噴得豎起來
  const big=hits>0&&hits%3===0&&pulse>.01
  const jump=40*pulse
  for(const h of HEADS)D[hk(h,'ear')]+=1.2*pulse
  const C={...s.C}
  if(big){for(const h of HEADS){D[hk(h,'j')]=Math.max(D[hk(h,'j')],1.1);F[h]=hf('squeeze','open')};C.fluff=Math.max(C.fluff,pulse);C.hop+=20*pulse}
  else if(pulse>.3&&hits>0)for(const h of HEADS)F[h]={...F[h],e:'happy'}
  const inside=s.basket?<At x={GX} y={GB}>
    <BasketBack/>
    {s.B&&s.inBasket&&<g transform={`translate(${-GX} ${-GB})`}><Baby B={s.B} f={s.BF??faces()} t={t} paci={s.paci}/></g>}
    <BasketFront t={t}/>
    {(s.blanket??0)<1&&<Blanket t={t} lift={s.blanket??0} wig={s.wig??0}/>}
  </At>:null
  const cam=s.cam
  const xf=cam&&(cam.z!==1||cam.x!==400||cam.y!==225)?`translate(${400-cam.x*cam.z} ${225-cam.y*cam.z}) scale(${cam.z})`:undefined
  return <>
    <rect width="800" height="450" fill="#7fd3fb"/>
    <g transform={xf}>
    <Stage t={t} doors={s.doors??0} glow={s.glow??0} crack={s.crack??0} inside={inside}/>
    {s.umb!=null&&<Umbrella o={s.umb} t={t} swing={s.swing??0}/>}
    <GroundShadow x={D.x} y={410} hop={D.hop+jump+410-D.y} r={D.s*110}/>
    <GroundShadow x={C.x} y={413} hop={C.hop+410-C.y} r={C.s*65}/>
    {s.behind}
    {s.catBack&&<Cat C={C} f={s.CF} t={t}/>}
    <g transform={`translate(0 ${-jump})`}>
      <Dog D={D} f={F} t={t}/>
      {s.onDog}
      {big&&HEADS.map(h=>{const [nx,ny]=noseOf(D,h);return <Puff key={h} x={nx+(h==='L'?-30:h==='R'?30:0)} y={ny+10} k={1-pulse} s={.45}/>})}
    </g>
    {s.B&&!s.inBasket&&<BabyGlow B={s.B}/>}
    {!s.catBack&&<Cat C={C} f={s.CF} t={t}/>}
    {s.B&&!s.inBasket&&<Baby B={s.B} f={s.BF??faces()} t={t} paci={s.paci}/>}
    {s.held}
    {s.front}
    {pulse>.01&&!big&&<Spark x={D.x+150} y={D.y-280-40*pulse} s={1.3*pulse}/>}
    </g>
  </>
}

export const reels: Reel[] = [{
  id: 'threegate', Scene: ThreeGate, hero: '三頭犬', thirdTap: achoo,
  // 部件落在那樣東西上：飛來的燕子、擺姿勢的豹子、撐開的黑傘、雪雲、舔棒棒糖的舌頭、苦瓜，
  // 結局落在變成馬、縮成球、包成糖的小偷。座標照逐格截圖量過
  spots: { 燕: [230, 80], 豹: [505, 330], 黑: [330, 80], 冷: [360, 80], 甜: [497, 203], 苦: [500, 330], 馬: [476, 350], 球: [492, 369], 糖: [496, 352] },
  // 豹的部首是小孩不認得的豸，整個字一起飛；甜說的是「左邊舌」
  pieces: { 豹: 'whole', 甜: [[0, 1, 2, 3, 4, 5]] },
}]
