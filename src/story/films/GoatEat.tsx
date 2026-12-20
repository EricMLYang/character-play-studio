import {useId,type ReactNode} from 'react'
import {At,Pop,timing,ink,sin,cos,abs,PI,sides,seq,type Shot,type Reel} from './ReelKit'
import {burp} from '../../lib/sfx'

// 《山羊什麼都吃》整本用程式畫的關節動畫。
// 山羊：頭（下巴可以張到很大、兩隻角、毛帽、會甩的長耳朵、鬍子）、身體（肚子可以變形）、手（上臂＋前臂）、腳（大腿＋小腿）、短尾巴。
// 吃了什麼身體就變成什麼：臉變綠、從腳紅到頭、變飛機、長蒼蠅眼、耳朵變蝴蝶、整隻變球、肚子發光、凍成冰塊、毛炸成一大團。
// 老鼠的帽子吞下去以後，一直畫在山羊身體裡（肚子 → 喉嚨 → 嘴裡），孩子看得到它走到哪了。
// 動作寫成「關鍵格」，中間用不會衝過頭的平滑曲線補（跟《獅子的頭髮飛了》同一套）。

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

// ── 共用小零件 ──────────────────────────────────────
function limbEnd(x:number,y:number,a:number,e:number,l1:number,l2:number,s:number){
  const ex=x+s*l1*sin(a*R), ey=y+l1*cos(a*R)
  return {ex,ey,px:ex+s*l2*sin((a+e)*R),py:ey+l2*cos((a+e)*R)}
}
function Limb({x,y,a,e,l1,l2,s,w,color,bone=0,children}:{x:number;y:number;a:number;e:number;l1:number;l2:number;s:number;w:number;color:string;bone?:number;children?:ReactNode}){
  const {ex,ey,px,py}=limbEnd(x,y,a,e,l1,l2,s)
  const d=`M${x} ${y}L${ex} ${ey}L${px} ${py}`
  return <g>
    <path d={d} stroke={ink} strokeWidth={w+10} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    {bone>0&&<path d={d} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" opacity={bone}/>}
    <At x={px} y={py} r={-s*(a+e)}>{children}</At>
  </g>
}
function Puff({x,y,k,s=1,color='#fff',edge='#c9d3ef'}:{x:number;y:number;k:number;s?:number;color?:string;edge?:string}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} s={s*(.5+.8*k)}>{seq(7).map(i=><circle key={i} cx={55*cos(i*.9)*(.6+k)} cy={40*sin(i*.9)*(.6+k)} r={30*(1-k*.6)}
    fill={color} stroke={edge} strokeWidth="4" opacity={1-k*.6}/>)}</At>
}
function Spark({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}><path d="M0 -22L6 -6L22 0L6 6L0 22L-6 6L-22 0L-6 -6Z" fill="#fff36b" stroke="#e0a400" strokeWidth="3" strokeLinejoin="round"/></At>
}
function Star({r=36,face=true,t=0}:{r?:number;face?:boolean;t?:number}){
  const pts=seq(10).map(i=>{const a=(i*36-90)*R, rr=i%2?r*.48:r;return `${rr*cos(a)} ${rr*sin(a)}`}).join('L')
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <path d={'M'+pts+'Z'} fill="#ffd93a"/>
    {face&&<g>{sides.map(s=><circle key={s} cx={s*r*.2} cy={-r*.06} r={r*.07} fill={ink} stroke="none"/>)}
      <path d={`M${-r*.16} ${r*.12}Q0 ${r*.3} ${r*.16} ${r*.12}`} fill="none" strokeWidth="3"/>
      {sides.map(s=><circle key={'c'+s} cx={s*r*.34} cy={r*.12} r={r*.08} fill="#ff9aa4" stroke="none" opacity={.6+.4*sin(t*5)}/>)}</g>}
  </g>
}
// 老鼠的帽子：紫色高帽、黃帶子、一朵紅花（山羊就是看到花才吃的）。kind：0 原本、1 都是星星、2 結冰、3 電到
function Hat({kind=0,t=0,ghost=false}:{kind?:number;t?:number;ghost?:boolean}){
  const op=ghost?.9:1
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" opacity={op}>
    <ellipse cy="0" rx="46" ry="11" fill={kind===2?'#9fd8ff':'#5a37b3'}/>
    <path d="M-29 0L-31 -60Q0 -68 31 -60L29 0Q0 6 -29 0Z" fill={kind===2?'#b8e6ff':'#7a52d8'}/>
    <ellipse cy="-60" rx="31" ry="8" fill={kind===2?'#dff4ff':'#9a78ec'}/>
    <path d="M-30 -16Q0 -10 30 -16V-4Q0 2 -30 -4Z" fill="#ffd23a" strokeWidth="4"/>
    {<At x={17} y={-12} r={10*sin(t*3)}>
      {seq(5).map(i=><ellipse key={i} cy="-9" rx="7" ry="10" fill="#ff4d6d" strokeWidth="3" transform={`rotate(${i*72})`}/>)}
      <circle r="5" fill="#ffe14d" strokeWidth="3"/>
    </At>}
    {kind===1&&[[-14,-36,1],[12,-46,.8],[-2,-22,.6],[22,-30,.7],[-22,-52,.6]].map(([x,y,s],i)=><Spark key={i} x={x} y={y} s={s*(.7+.3*sin(t*8+i))} r={t*60+i*20}/>)}
    {kind===2&&<g>{[-38,-24,-8,10,26,40].map((x,i)=><path key={i} d={`M${x} 6l5 ${14+6*(i%2)}l5 ${-14-6*(i%2)}Z`} fill="#dff4ff" strokeWidth="3"/>)}
      <path d="M-28 -60Q-10 -76 6 -64Q20 -78 30 -60" fill="#fff" strokeWidth="3"/></g>}
    {kind===3&&<path d={`M-6 -66l10 -16l-6 0l10 -16`} fill="none" stroke="#ffd93a" strokeWidth="6"/>}
  </g>
}

// ── 山羊 ────────────────────────────────────────────
const FUR='#fff6ea', FUR2='#f2e2cf', HOOF='#6a3d2a', HORN='#ecc98f', PINK='#ffb3bd', RED='#ff5340', GREEN='#9bd25c', ICE='#bfe6ff'
const GOAT={x:470,y:405,s:.84,r:0,sq:1,w:1,lean:0,drop:0,
  hx:0,hy:0,hr:0,hs:1,look:0,lookY:0,open:1,jaw:0,brow:0,
  aL:14,eL:-12,aR:14,eR:-12,lL:4,kL:-4,lR:4,kR:-4,reach:1,tail:0,earL:0,earR:0,
  belly:1,hatIn:0,hatAt:0,gulp:-1,green:0,hot:0,steam:0,lid:0,glow:0,frost:0,ice:0,crack:0,fluff:0,xray:0,ball:0,
  wing:0,prop:0,fly:0,feye:0,bfly:0,scrunch:0,tongue:0,blush:0,drool:0,stretch:0,wobble:0,neck:0,iceTop:0}
type GP=typeof GOAT
type Face='smile'|'grin'|'open'|'chew'|'o'|'frown'|'flat'|'laugh'|'tight'|'yuck'|'chatter'|'bleat'
type EyeK='open'|'shut'|'happy'|'wide'|'dizzy'|'squeeze'|'cross'|'half'
type GF={face:Face;eyes:EyeK}
const gf=(face:Face,eyes:EyeK):GF=>({face,eyes})

// 山羊身上各部位的位置（舞台座標）。part：'mouth'／'belly'／'head'／'neck'／'foot'
// 帽子卡在喉嚨（hatAt≈1）時脖子拉長，看得到一大包
const throatOf=(g:GP)=>g.hatIn*clamp(1-abs(g.hatAt-1)*1.4)
function goatGeo(g:GP){
  const B=g.ball, th=throatOf(g)
  const bodyY=-118+g.drop-52*B, brx=54*g.belly+64*B+5*g.hatIn*clamp(1-g.hatAt), bry=58+6*(g.belly-1)+52*B
  const hip=-64+g.drop, headY=-224+g.drop-66*B+g.hy-84*th-g.neck
  return {B,th,bodyY,brx,bry,hip,headY,neckY:(bodyY-bry+headY+40)/2}
}
function gpt(g:GP,lx:number,ly:number,head=false){
  const {hip,headY}=goatGeo(g)
  let x=lx,y=ly
  if(head){
    const hr=g.hr*R
    const ux=lx*g.hs,uy=ly*g.hs
    x=g.hx+ux*cos(hr)-uy*sin(hr); y=headY+ux*sin(hr)+uy*cos(hr)
  }
  const a=g.lean*R, vy=y-hip
  const lx2=x*cos(a)-vy*sin(a), ly2=x*sin(a)+vy*cos(a)+hip
  const sx=g.w*g.s*(1+(1-g.sq)*.9), sy=g.s*g.sq
  const px=lx2*sx, py=ly2*sy, pv=-125*g.s, rr=g.r*R
  const qx=px*cos(rr)-(py-pv)*sin(rr), qy=px*sin(rr)+(py-pv)*cos(rr)+pv
  return [g.x+qx,g.y+qy] as const
}
const mouthOf=(g:GP)=>gpt(g,0,34+12*g.jaw,true)
const headOf=(g:GP)=>gpt(g,0,0,true)
const bellyOf=(g:GP)=>{const {bodyY}=goatGeo(g);return gpt(g,0,bodyY)}
// 卡在嘴裡的帽子，帽頂（朝左）那一端：老鼠抓這裡拉
const hatTipOf=(g:GP)=>gpt(g,-8-56*g.stretch-60,44,true)

function GEye({k,open,look,lookY,t}:{k:EyeK;open:number;look:number;lookY:number;t:number}){
  if(k==='shut')return <path d="M-11 0Q0 8 11 0" fill="none" strokeWidth="6"/>
  if(k==='squeeze')return <path d="M-11 -7L6 0L-11 7" fill="none" strokeWidth="6"/>
  if(k==='happy')return <path d="M-11 5Q0 -11 11 5" fill="none" strokeWidth="6"/>
  if(k==='dizzy')return <g transform={`rotate(${t*500})`}><path d="M0 0m-10 0a10 10 0 1 0 10 -10a6 6 0 1 0 -4 8" fill="none" strokeWidth="4"/></g>
  if(k==='wide')return <g><circle r="16" fill="#fff" strokeWidth="5"/><circle cx={look*.8} cy={lookY*.8} r="7" fill={ink} stroke="none"/></g>
  if(k==='cross')return <g><circle r="14" fill="#fff" strokeWidth="5"/><circle cx={-look} cy={2} r="6.5" fill={ink} stroke="none"/></g>
  if(k==='half')return <g><ellipse rx="10" ry="12" fill={ink} stroke="none"/><path d="M-14 -2H14V-16H-14Z" fill={FUR} stroke="none"/><path d="M-13 -2H13" strokeWidth="5"/></g>
  return <g transform={`translate(${look} ${lookY}) scale(1 ${Math.max(.08,open)})`}>
    <ellipse rx="9.5" ry="13" fill={ink} stroke="none"/><circle cx="-3" cy="-5" r="3.8" fill="#fff" stroke="none"/>
  </g>
}
function GMouth({f,g,t}:{f:Face;g:GP;t:number}){
  const j=g.jaw
  if(f==='open'||f==='bleat'||f==='laugh'||f==='yuck'){
    const rx=12+24*j+(f==='laugh'?6:0), ry=5+28*j
    return <g>
      <ellipse cy={30+12*j} rx={rx} ry={ry} fill="#8e2646" strokeWidth="5"/>
      <ellipse cy={30+12*j+ry*.55} rx={rx*.55} ry={ry*.35} fill="#ff7b8f" stroke="none"/>
      {f==='laugh'&&<path d={`M${-rx*.7} ${30+12*j-ry*.55}H${rx*.7}`} stroke="#fff" strokeWidth="6"/>}
      {(f==='yuck'||g.tongue>0)&&<g transform={`translate(0 ${30+12*j+ry*.6}) rotate(${22*sin(t*14)})`}>
        <path d={`M-12 0Q-14 ${30+30*g.tongue} 0 ${34+34*g.tongue}Q14 ${30+30*g.tongue} 12 0Z`} fill="#ff6f86" strokeWidth="4"/>
        <path d={`M0 6V${22+26*g.tongue}`} stroke="#d94a64" strokeWidth="3"/></g>}
    </g>
  }
  if(f==='grin')return <g><path d="M-22 26Q0 56 22 26Z" fill="#8e2646" strokeWidth="5"/><path d="M-10 40Q0 34 10 40Q0 50 -10 40Z" fill="#ff7b8f" stroke="none"/></g>
  if(f==='chew'){const c=abs(sin(t*13));return <g>
    <path d={`M-12 ${30+3*c}Q0 ${36-4*c} 12 ${30+3*c}`} fill="none" strokeWidth="5"/>
    {sides.map(s=><circle key={s} cx={s*36} cy={24} r={6+9*(s<0?c:1-c)} fill={FUR} strokeWidth="4"/>)}</g>}
  if(f==='o')return <ellipse cy="33" rx="8" ry="10" fill="#8e2646" strokeWidth="5"/>
  if(f==='frown')return <path d="M-13 38Q0 28 13 38" fill="none" strokeWidth="5"/>
  if(f==='flat')return <path d="M-14 32H14" fill="none" strokeWidth="5"/>
  if(f==='tight')return <g><path d={`M-16 32Q-8 ${28+3*sin(t*30)} 0 32T16 32`} fill="none" strokeWidth="5"/>{sides.map(s=><circle key={s} cx={s*34} cy={24} r={13} fill="#ffd0d6" strokeWidth="4"/>)}</g>
  if(f==='chatter'){const q=abs(sin(t*40))*5;return <g><rect x="-16" y={26-q/2} width="32" height={12+q} rx="5" fill="#fff" strokeWidth="4"/><path d={`M-16 ${32}H16M-6 ${26-q/2}V${38+q/2}M6 ${26-q/2}V${38+q/2}`} strokeWidth="2"/></g>}
  return <path d="M-14 28Q0 40 14 28" fill="none" strokeWidth="5"/>
}
// 吞到一半的東西：圓圓一包，在脖子裡往下滑
function lumpAt(g:GP,k:number){
  const {bodyY,headY}=goatGeo(g)
  const pts:[number,number][]=[[g.hx,headY+40],[0,(headY+bodyY)/2-10],[0,bodyY-20],[10,bodyY+8]]
  const f=clamp(k)*3, i=Math.min(2,Math.floor(f)), u=f-i
  return [lerp(pts[i][0],pts[i+1][0],u),lerp(pts[i][1],pts[i+1][1],u)] as const
}

function Goat({g,f,t}:{g:GP;f:GF;t:number}){
  const {B,bodyY,brx,bry,hip,headY}=goatGeo(g)
  const sx=g.w*g.s*(1+(1-g.sq)*.9), sy=g.s*g.sq, pv=-125*g.s
  const base=mix(FUR,ICE,g.frost)
  const heat=(h:number)=>mix(base,RED,clamp((g.hot-h)/.34))
  const legC=heat(0), bodyC=heat(.33), headC=mix(heat(.66),GREEN,g.green)
  const legK=1-.55*B
  const hipY=B>0?lerp(hip,bodyY+bry-16,B):hip
  const legs=sides.map(s=><Limb key={s} x={s*(24+20*B)} y={hipY} a={s<0?g.lL:g.lR} e={s<0?g.kL:g.kR} l1={30*legK} l2={30*legK} s={s} w={22} color={legC} bone={g.xray}>
    <g stroke={ink} strokeWidth="5"><path d="M-15 0H15V9Q15 14 10 14H-10Q-15 14 -15 9Z" fill={HOOF}/><path d="M0 2V14" strokeWidth="3"/></g>
  </Limb>)
  const shY=bodyY-bry*.5
  const arms=sides.map(s=><Limb key={s} x={s*(brx-12)} y={shY} a={s<0?g.aL:g.aR} e={s<0?g.eL:g.eR} l1={30*g.reach*legK} l2={30*g.reach*legK} s={s} w={19} color={bodyC} bone={g.xray}>
    <g stroke={ink} strokeWidth="5"><ellipse cy="6" rx="13" ry="11" fill={HOOF}/><path d="M0 0V16" strokeWidth="3"/></g>
  </Limb>)
  // 喉嚨裡有東西就撐大
  const throatK=throatOf(g)
  const neckW=21+40*throatK
  const neckTop=headY+30, neckBot=bodyY-bry+16
  // 帽子在身體裡的位置（帽緣的中心）
  const neckMid=(neckTop+neckBot)/2
  let hatX=0,hatY=bodyY+44,hatS=.9
  if(g.hatAt<=1){hatY=lerp(bodyY+44,neckMid+4,g.hatAt);hatS=lerp(.9,.62,g.hatAt)}
  else{const u=clamp(g.hatAt-1);hatX=lerp(0,g.hx,u);hatY=lerp(neckMid+4,headY+44,u);hatS=.62}
  const inMouth=g.hatIn>0&&g.hatAt>1.75
  const cheek=inMouth?clamp((g.hatAt-1.75)*4):0
  const flap=sin(t*70)
  return <At x={g.x} y={g.y}><g transform={`rotate(${g.r} 0 ${pv}) scale(${sx} ${sy})`} strokeLinecap="round" strokeLinejoin="round">
    {/* 飛蟲的翅膀（背後） */}
    {g.fly>0&&sides.map(s=><At key={s} x={s*24} y={bodyY-30} r={s*(38+14*flap)}>
      <ellipse cy={-62*g.fly} rx={26*g.fly} ry={64*g.fly} fill="#e8f7ff" stroke="#7aa6c9" strokeWidth="4" opacity=".85"/>
      <path d={`M0 ${-20*g.fly}V${-110*g.fly}`} stroke="#9cc3df" strokeWidth="3"/>
    </At>)}
    {/* 尾巴 */}
    <At x={-34*(1+B)} y={bodyY+bry*.4} r={-30+g.tail+14*sin(t*6)}>
      <path d="M0 0C-16 -8 -26 -22 -22 -34C-10 -28 -2 -18 6 -6Z" fill={bodyC} stroke={ink} strokeWidth="5"/>
    </At>
    {legs}
    <g transform={`rotate(${g.lean} 0 ${hip})`}>
      {g.glow>0&&<g opacity={g.glow}>
        <circle cy={bodyY} r={brx+70+10*sin(t*9)} fill="#fff7a8" opacity=".55"/>
        {seq(12).map(i=><path key={i} d={`M0 ${bodyY}l${150*cos(i*30*R+t)} ${150*sin(i*30*R+t)}`} stroke="#ffe55c" strokeWidth="10" opacity=".7"/>)}
      </g>}
      {/* 飛機的翅膀 */}
      {g.wing>0&&sides.map(s=><g key={s} stroke={ink} strokeWidth="5">
        <path d={`M${s*30} ${shY-12}L${s*(40+150*g.wing)} ${shY-2}L${s*(36+150*g.wing)} ${shY+24}L${s*30} ${shY+34}Z`} fill="#fff"/>
        <path d={`M${s*(30+110*g.wing)} ${shY-5}L${s*(30+110*g.wing)} ${shY+28}`} stroke="#e8423a" strokeWidth="10"/>
      </g>)}
      {/* 脖子 */}
      {B<.8&&<path d={`M${-neckW} ${neckBot}Q${-neckW-4} ${(neckTop+neckBot)/2} ${-21} ${neckTop}H21Q${neckW+4} ${(neckTop+neckBot)/2} ${neckW} ${neckBot}Z`} fill={bodyC} stroke={ink} strokeWidth="6"/>}
      {/* 肚子 */}
      <ellipse cy={bodyY} rx={brx} ry={bry} fill={bodyC} stroke={ink} strokeWidth="6"/>
      <ellipse cy={bodyY+bry*.22} rx={brx*.62} ry={bry*.62} fill={mix(bodyC,'#ffffff',.5)} stroke="none"/>
      {B>.4&&<g opacity={clamp((B-.4)*2)}>{[[0,0],[-60,-40],[60,-40],[-70,40],[70,40],[0,70]].map(([x,y],i)=><path key={i} d={seq(5).map(j=>{const a=(j*72-90)*R;return `${j?'L':'M'}${x+22*cos(a)} ${bodyY+y+22*sin(a)}`}).join('')+'Z'} fill={ink} stroke="none"/>)}</g>}
      {g.fluff>0&&<g>{seq(18).map(i=>{const a=i*20*R;const rr=(brx+18)*(1+.9*g.fluff);return <circle key={i} cx={rr*cos(a)} cy={bodyY-10*g.fluff+rr*.95*sin(a)} r={22+34*g.fluff} fill="#fff" stroke={ink} strokeWidth="5"/>})}
        <ellipse cy={bodyY-10*g.fluff} rx={(brx+18)*(1+.9*g.fluff)} ry={(brx+18)*(1+.9*g.fluff)*.95} fill="#fff"/></g>}
      {g.glow>0&&<At x={0} y={bodyY+4} s={.9+.15*sin(t*8)}><g opacity={g.glow}><Star r={46} t={t}/></g></At>}
      {/* 帽子在肚子或喉嚨裡：半透明，看得出是那頂帽子 */}
      {g.hatIn>0&&!inMouth&&<At x={hatX} y={hatY} s={hatS} r={8*sin(t*3)}><g opacity={g.hatIn}>
        <ellipse cy="-30" rx="52" ry="46" fill={mix(bodyC,'#c8b6ff',.35)} stroke="none" opacity=".8"/><Hat ghost t={t}/></g></At>}
      {g.gulp>0&&g.gulp<1&&(()=>{const [lx,ly]=lumpAt(g,g.gulp);return <circle cx={lx} cy={ly} r={18} fill={bodyC} stroke={ink} strokeWidth="5"/>})()}
      {/* 領巾和鈴 */}
      <path d={`M-36 ${bodyY-bry+10}Q0 ${bodyY-bry+22} 36 ${bodyY-bry+10}L6 ${bodyY-bry+40}Q0 ${bodyY-bry+44} -6 ${bodyY-bry+40}Z`} fill="#ffd23a" stroke={ink} strokeWidth="5"/>
      <At x={0} y={bodyY-bry+32} r={20*sin(t*7)}>
        <circle cy="8" r="11" fill="#f4b400" stroke={ink} strokeWidth="4"/><path d="M-6 12H6" stroke={ink} strokeWidth="3"/>
      </At>
      {/* 頭 */}
      <g transform={`translate(${g.hx} ${headY}) rotate(${g.hr}) scale(${g.hs})`} stroke={ink}>
        {g.fluff>0&&seq(12).map(i=>{const a=i*30*R;return <circle key={i} cx={(70+26*g.fluff)*cos(a)} cy={-8+(62+24*g.fluff)*sin(a)} r={14+22*g.fluff} fill="#fff" strokeWidth="5"/>})}
        {sides.map(s=>{const ea=(s<0?g.earL:g.earR)
          if(g.bfly>.05){const fl=.35+.65*abs(sin(t*16+s));return <At key={s} x={s*48} y={-10} w={s}><g transform={`scale(${g.bfly*fl} ${g.bfly})`} strokeWidth="4">
            <path d="M0 0C30 -70 96 -62 84 -12C78 14 30 10 0 0Z" fill="#ff8a2a"/><path d="M0 0C40 10 70 30 50 56C34 70 8 40 0 0Z" fill="#4fb5ff"/>
            <circle cx="56" cy="-24" r="10" fill="#fff" strokeWidth="3"/><circle cx="36" cy="30" r="7" fill="#ffe14d" strokeWidth="3"/>
          </g></At>}
          return <At key={s} x={s*50} y={-8} r={s*(28+ea)+6*sin(t*3+s)}>
            <path d={`M0 -12C${s*40} -16 ${s*66} 4 ${s*70} 22C${s*50} 26 ${s*20} 16 0 12Z`} fill={headC} strokeWidth="5"/>
            <path d={`M${s*8} -4C${s*36} -6 ${s*52} 6 ${s*58} 16C${s*40} 16 ${s*20} 10 ${s*8} 6Z`} fill={PINK} stroke="none"/>
          </At>})}
        <g transform={`scale(${1-.18*g.scrunch+.12*cheek} ${1-.22*g.scrunch})`}>
          <path d={`M-60 -6C-62 -46 -30 -56 0 -56C30 -56 62 -46 60 -6C${60+10*cheek} ${30+12*g.jaw} ${34+8*cheek} ${56+20*g.jaw} 0 ${58+22*g.jaw}C${-34-8*cheek} ${56+20*g.jaw} ${-60-10*cheek} ${30+12*g.jaw} -60 -6Z`} fill={headC} strokeWidth="6"/>
          {sides.map(s=><ellipse key={s} cx={s*(38+6*cheek)} cy={22} rx={12+8*cheek} ry={8+6*cheek} fill="#ff8f9e" stroke="none" opacity={.45+.5*g.blush+.3*cheek}/>)}
          {sides.map(s=><path key={s} d={`M${s*12} ${-15-6*g.brow}L${s*32} ${-17-6*Math.max(g.brow,0)+5*Math.min(g.brow,0)}`} strokeWidth="5" fill="none"/>)}
          {g.feye>0?sides.map(s=><At key={s} x={s*(24+8*g.feye)} y={2} s={.4+.6*g.feye}><g strokeWidth="5">
              <circle r="24" fill="#e2353c"/>{seq(5).map(i=><circle key={i} cx={-8+(i%3)*8} cy={-8+Math.floor(i/3)*10} r="4" fill="#ff8a8f" stroke="none"/>)}
              <circle cx="-8" cy="-10" r="5" fill="#fff" stroke="none"/></g></At>)
            :sides.map(s=><g key={s} transform={`translate(${s*(23-6*g.scrunch)} 4) scale(${s} 1)`} strokeWidth="5"><GEye k={f.eyes} open={g.open} look={g.look*s} lookY={g.lookY} t={t}/></g>)}
          <path d="M-7 13Q0 9 7 13Q4 20 0 21Q-4 20 -7 13Z" fill={mix('#ff8fa0','#4f8fe8',g.iceTop)} strokeWidth="3"/>
          {g.iceTop>.5&&<path d={`M2 20L10 20L5 ${36+6*sin(t*3)}Z`} fill="#dff6ff" stroke="#5fb3e6" strokeWidth="3"/>}
          {!inMouth&&<g strokeWidth="5"><GMouth f={f.face} g={g} t={t}/></g>}
          {inMouth&&<g>
            <path d={`M${-26-50*g.stretch} 30Q${-34-60*g.stretch} 44 ${-26-50*g.stretch} 58Q0 66 24 58Q34 44 24 30Q0 22 ${-26-50*g.stretch} 30Z`} fill="#8e2646" strokeWidth="5"/>
            <At x={-8-56*g.stretch} y={44} r={-90+5*sin(t*5)} s={.82*cheek}><Hat t={t}/></At>
            <path d={`M${-30-50*g.stretch} 28Q0 20 26 30`} fill="none" strokeWidth="6"/>
          </g>}
          {/* 鬍子 */}
          <At x={0} y={58+22*g.jaw+(inMouth?8:0)} r={8*sin(t*4)}>
            <path d="M-12 -4Q-8 18 0 28Q8 18 12 -4Z" fill={g.fluff>0?'#fff':mix(FUR,'#ffffff',.5)} strokeWidth="4"/>
          </At>
          {g.drool>0&&<path d={`M14 ${36+12*g.jaw}q4 ${20*g.drool} 0 ${30*g.drool}`} stroke="#9fe0ff" strokeWidth="7" fill="none"/>}
        </g>
        {/* 毛帽（辣到的時候像水壺蓋一樣跳） */}
        <g transform={`translate(0 ${-24*g.lid}) rotate(${g.lid*12*sin(t*40)})`}>
          <path d="M-56 -26C-56 -90 56 -90 56 -26Z" fill="#e0443e" strokeWidth="6"/>
          {[-36,-18,0,18,36].map(x=><path key={x} d={`M${x} -32Q${x*1.05} -60 ${x*.7} -80`} stroke="#c2312c" strokeWidth="4" fill="none"/>)}
          <rect x="-62" y="-42" width="124" height="28" rx="14" fill="#fbf2e6" strokeWidth="6"/>
          {seq(9).map(i=><path key={i} d={`M${-50+i*12.5} -38V-18`} stroke="#d9cbb8" strokeWidth="3"/>)}
          <circle cx="10" cy="-92" r="18" fill="#fff" strokeWidth="5"/>
        </g>
        {/* 角：從帽子下面兩邊彎出來 */}
        {sides.map(s=><g key={s} transform={`translate(${s*50} -34) scale(${s} 1)`}>
          <path d="M-4 4C4 -26 30 -40 46 -26C34 -26 22 -18 14 6Z" fill={HORN} strokeWidth="5"/>
          <path d="M12 -14l6 8M22 -22l4 9" stroke="#c49a5a" strokeWidth="3"/>
        </g>)}
        {g.steam>0&&sides.map(s=>seq(4).map(i=>{const f=((t*2.6+i*.25)%1);return <circle key={s+'s'+i} cx={s*(80+120*f)} cy={10-40*f} r={(10+24*f)*g.steam} fill="#fff" stroke="#c9d3ef" strokeWidth="4" opacity={1-f*.7}/>}))}
        {g.prop>0&&<At x={0} y={44+12*g.jaw} s={g.prop}>
          <ellipse rx={64*abs(cos(t*45))+6} ry="9" fill="#d9e4ef" stroke={ink} strokeWidth="4"/>
          <circle r="11" fill="#e8423a" stroke={ink} strokeWidth="4"/>
        </At>}
      </g>
      {arms}
    </g>
    {/* 電到：看得到骨頭 */}
    {g.xray>0&&<g opacity={g.xray}>
      <ellipse cy={bodyY} rx={brx+6} ry={bry+6} fill="#26304f"/>
      <ellipse cx={g.hx} cy={headY} rx="66" ry="64" fill="#26304f"/>
      <path d={`M0 ${headY+50}V${bodyY+bry-10}`} stroke="#fff" strokeWidth="10"/>
      {[-1,0,1,2].map(i=><path key={i} d={`M-34 ${bodyY-30+i*20}Q0 ${bodyY-40+i*20} 34 ${bodyY-30+i*20}`} stroke="#fff" strokeWidth="7" fill="none"/>)}
      <circle cx={g.hx} cy={headY-4} r="40" fill="#fff"/>
      {sides.map(s=><circle key={s} cx={g.hx+s*15} cy={headY-6} r="10" fill="#26304f"/>)}
      <path d={`M${g.hx-14} ${headY+24}h28`} stroke="#26304f" strokeWidth="5"/>
      {sides.map(s=><path key={'h'+s} d={`M${g.hx+s*36} ${headY-30}q${s*20} -30 ${s*40} -10`} stroke="#fff" strokeWidth="9" fill="none"/>)}
    </g>}
    {/* 冰塊 */}
    {g.ice>0&&(()=>{
      // iceTop：0 整隻包在冰塊裡；1 上半裂掉，只剩身體是方方的冰塊（頭在外面）
      const top=lerp(8-350*g.ice,bodyY-bry-6,g.iceTop), h=8-top
      const zig=seq(9).map(i=>`L${-124+i*31} ${top+(i%2?-16:10)*g.iceTop}`).join('')
      return <g>
        {g.iceTop<.05?<rect x="-124" y={top} width="248" height={h} rx="22" fill="#bfeaff" opacity=".55" stroke="#5fb3e6" strokeWidth="7"/>
          :<path d={`M-124 ${top}${zig}L124 ${top}V-14Q124 8 102 8H-102Q-124 8 -124 -14Z`} fill="#bfeaff" opacity=".7" stroke="#5fb3e6" strokeWidth="7" strokeLinejoin="round"/>}
        <path d={`M-100 ${top+18}l40 0M-104 ${top+48}l20 0`} stroke="#fff" strokeWidth="9" opacity={g.ice}/>
        <path d={`M80 ${-40}l20 -60`} stroke="#fff" strokeWidth="8" opacity={g.ice*.8}/>
        {g.crack>0&&g.iceTop<.05&&<path d={`M-30 ${top}l18 ${40*g.crack}l-14 ${30*g.crack}l26 ${36*g.crack}M40 ${top}l-12 ${50*g.crack}l20 ${26*g.crack}`} stroke="#fff" strokeWidth="6" fill="none"/>}
      </g>})()}
  </g></At>
}

// ── 老鼠（戴紫色高帽） ─────────────────────────────────
const MOUSE={x:205,y:410,s:.82,w:1,r:0,hop:0,sq:1,run:0,aL:20,eL:0,aR:20,eR:0,lL:0,lR:0,hr:0,hx:0,look:0,
  cry:0,black:0,hat:1,hk:0,fur:0,tail:0,ear:0,flat:0,reach:1,sit:0}
type MP=typeof MOUSE
type MFace='smile'|'o'|'cry'|'laugh'|'grin'|'frown'|'strain'|'shock'|'cough'
type MEye='open'|'shut'|'happy'|'wide'|'dizzy'|'squeeze'
type MF={face:MFace;eyes:MEye}
const mf=(face:MFace,eyes:MEye):MF=>({face,eyes})
function mpt(m:MP,lx:number,ly:number,head=false){
  let x=lx,y=ly
  if(head){const a=m.hr*R;x=m.hx+lx*cos(a)-ly*sin(a);y=-112+lx*sin(a)+ly*cos(a)}
  const sx=m.w*m.s*(1+(1-m.sq)*.9), sy=m.s*m.sq*(1-.7*m.flat), pv=-60*m.s, rr=m.r*R
  const px=x*sx, py=y*sy
  return [m.x+px*cos(rr)-(py-pv)*sin(rr), m.y-m.hop+px*sin(rr)+(py-pv)*cos(rr)+pv] as const
}
const pawOf=(m:MP,side:number)=>{const e=limbEnd(side*22,-66,side<0?m.aL:m.aR,side<0?m.eL:m.eR,20*m.reach,18*m.reach,side);return mpt(m,e.px,e.py)}
// 兩隻手伸直去碰舞台上的一點（舉東西用）：算出手的角度和長度
function reachTo(m:MP,[tx,ty]:readonly [number,number],k=1){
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
  out.reach=lerp(m.reach,len/38,k)
  return out
}
const mHeadOf=(m:MP)=>mpt(m,0,0,true)
// 老鼠的腳放在 anchor 往 θ（弧度）方向 d 遠的地方，身體朝向 anchor，兩手伸過去抓住
function hangFrom(m:MP,anchor:readonly [number,number],th:number,d:number){
  const fx=anchor[0]+d*cos(th), fy=anchor[1]+d*sin(th)
  const r=th/R-90, rr=r*R, pv=-60*m.s
  return reachTo({...m,r,hop:0,run:0,x:fx-pv*Math.sin(rr),y:fy+pv*Math.cos(rr)-pv},anchor)
}
function Mouse({m,f,t}:{m:MP;f:MF;t:number}){
  const dark=(c:string)=>mix(c,'#2b2433',m.black)
  const gray=dark('#aaa3b9'), pink=dark('#ffb0b5'), cream=dark('#fff0dc')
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
    {m.fur>0&&<g>{seq(14).map(i=>{const a=i*(360/14)*R, rr=64*m.fur;return <circle key={i} cx={rr*cos(a)} cy={-80+rr*sin(a)} r={10+18*m.fur} fill={gray} strokeWidth="4"/>})}
      <circle cy="-80" r={66*m.fur} fill={gray}/>{seq(6).map(i=>{const a=(i*60+20)*R;return <path key={'z'+i} d={`M${40*m.fur*cos(a)} ${-80+40*m.fur*sin(a)}l8 -10l-4 0l8 -10`} stroke="#ffe14d" strokeWidth="4" fill="none"/>})}</g>}
    <g transform={`translate(${m.hx} ${-112-26*m.fur}) rotate(${m.hr})`}>
      {m.fur>0&&<path d={seq(20).map(i=>{const a=i*18*R, rr=i%2?50:50+26*m.fur;return `${i?'L':'M'}${rr*cos(a)} ${-6+rr*.9*sin(a)}`}).join('')+'Z'} fill={gray} strokeWidth="4"/>}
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
      {f.face==='grin'&&<g><path d="M-14 18Q0 36 14 18Z" fill="#8e2646" strokeWidth="4"/><path d="M-4 18h8v6h-8Z" fill="#fff" strokeWidth="2"/></g>}
      {(f.face==='o'||f.face==='shock')&&<ellipse cy="24" rx={f.face==='shock'?9:6} ry={f.face==='shock'?12:7} fill="#8e2646" strokeWidth="4"/>}
      {f.face==='frown'&&<path d="M-10 26Q0 18 10 26" fill="none" strokeWidth="4"/>}
      {f.face==='strain'&&<path d="M-12 22H12M-12 22l4 4M12 22l-4 4" fill="none" strokeWidth="4"/>}
      {f.face==='cough'&&<ellipse cy="24" rx="7" ry="5" fill="#8e2646" strokeWidth="4"/>}
      {(f.face==='cry'||f.face==='laugh')&&<g><ellipse cy="26" rx="15" ry={10+4*abs(sin(t*12))} fill="#8e2646" strokeWidth="4"/><ellipse cy="31" rx="8" ry="4" fill="#ff7b8f" stroke="none"/></g>}
      {m.hat>0&&<At x={4} y={-30} r={-6} s={m.hat}><Hat kind={m.hk} t={t}/></At>}
    </g>
    {sides.map(s=><Limb key={s} x={s*22} y={-66} a={s<0?m.aL:m.aR} e={s<0?m.eL:m.eR} l1={20*m.reach} l2={18*m.reach} s={s} w={10} color={gray}>
      <circle r="8" fill={pink} strokeWidth="4"/>
    </Limb>)}
  </g>
    {m.cry>0&&sides.map(s=>seq(8).map(i=>{const f=((t*2.4+i/8)%1);return <ellipse key={s+'c'+i} cx={s*(18+120*f)} cy={-92*m.s-90*f+170*f*f+20*m.sit} rx={8} ry={11} fill="#7fd6ff" stroke={ink} strokeWidth="3" opacity={m.cry}/>}))}
  </At>
}

// ── 道具 ────────────────────────────────────────────
function Flower({t,c='#ff6fa5'}:{t:number;c?:string}){
  return <g stroke={ink} strokeWidth="4">
    <path d={`M0 0Q${6*sin(t*2)} -36 0 -70`} stroke="#3c9a46" strokeWidth="7" fill="none"/>
    <ellipse cx="12" cy="-30" rx="12" ry="6" fill="#5fbf5a" transform="rotate(-30 12 -30)"/>
    <At x={0} y={-74} r={8*sin(t*2)}>{seq(6).map(i=><ellipse key={i} cy="-15" rx="10" ry="15" fill={c} transform={`rotate(${i*60})`}/>)}<circle r="10" fill="#ffe14d"/></At>
  </g>
}
function Grass(){
  return <g stroke="#2d7a3a" strokeWidth="4" strokeLinejoin="round">
    <path d="M-34 0L-30 -42L-18 -6L-10 -58L0 -8L10 -54L16 -6L28 -40L32 0Z" fill="#5fbf5a"/>
  </g>
}
function Sign(){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d="M0 0V-58" stroke="#9b6544" strokeWidth="10"/>
    <rect x="-46" y="-104" width="92" height="52" rx="8" fill="#ffe8b8"/>
    <text x="0" y="-70" textAnchor="middle" fontSize="24" fill={ink} stroke="none" fontWeight="bold">不要吃花</text>
  </g>
}
function Melon(){
  return <g stroke="#2d6a2a" strokeWidth="4" strokeLinejoin="round">
    <path d="M-48 -4C-44 -22 40 -26 50 -8C56 4 44 16 0 16C-40 16 -52 8 -48 -4Z" fill="#7ccd4a"/>
    {seq(9).map(i=><circle key={i} cx={-34+i*9} cy={-6+5*(i%2)} r="3.5" fill="#a8e66e" stroke="none"/>)}
    <path d="M50 -8l10 -8" strokeWidth="6"/>
  </g>
}
function Chili(){
  return <g stroke="#8e1b14" strokeWidth="4" strokeLinejoin="round">
    <path d="M-44 -6C-30 -26 20 -20 40 2C46 10 30 14 14 6C-6 -4 -26 6 -44 -6Z" fill="#ff3b2f"/>
    <path d="M-40 -8C-50 -14 -54 -24 -48 -30" stroke="#3c9a46" strokeWidth="7" fill="none"/>
    <path d="M-28 -14Q-6 -18 14 -8" stroke="#ff9a8f" strokeWidth="4" fill="none"/>
  </g>
}
function Plane({t}:{t:number}){
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
    <path d="M-10 -6L-26 -44L-8 -44L18 -6Z" fill="#fff"/>
    <path d="M-50 -4L-60 -26L-48 -26L-34 -6Z" fill="#fff"/>
    <path d="M-56 0Q-50 -12 30 -10Q50 -8 52 2Q50 12 30 12Q-50 12 -56 0Z" fill="#e8423a"/>
    <path d="M-6 4L-22 36L-4 36L18 6Z" fill="#fff"/>
    <circle cx="26" cy="-2" r="5" fill="#9fd8ff" strokeWidth="3"/>
    <ellipse cx="56" cy="1" rx="5" ry={26*abs(cos(t*40))+3} fill="#d9e4ef" strokeWidth="3"/>
  </g>
}
function Fly({t,ph=0}:{t:number;ph?:number}){
  const f=sin(t*80+ph)
  return <g stroke={ink} strokeWidth="3.5">
    <ellipse cx="-6" cy="-16" rx="12" ry={18+5*f} fill="#e8f7ff" opacity=".9" transform="rotate(-30)"/>
    <ellipse cx="6" cy="-16" rx="12" ry={18+5*f} fill="#e8f7ff" opacity=".9" transform="rotate(30)"/>
    <ellipse cy="4" rx="16" ry="20" fill="#3a4a5c"/>
    <path d="M-12 0h24M-12 10h24" stroke="#6b7f96" strokeWidth="3"/>
    <circle cy="-16" r="13" fill="#3a4a5c"/>
    {sides.map(s=><circle key={s} cx={s*9} cy={-20} r="8" fill="#e2353c"/>)}
    {sides.map(s=><circle key={'w'+s} cx={s*7} cy={-23} r="2.5" fill="#fff" stroke="none"/>)}
  </g>
}
function Butterfly({t,flap=1}:{t:number;flap?:number}){
  const f=.3+.7*abs(sin(t*12*flap))
  return <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
    {sides.map(s=><g key={s} transform={`scale(${s*f} 1)`}>
      <path d="M2 -4C20 -50 66 -40 56 -8C50 10 20 6 2 -4Z" fill="#ff8a2a"/>
      <path d="M2 2C30 6 44 26 30 40C18 48 4 26 2 2Z" fill="#4fb5ff"/>
      <circle cx="38" cy="-18" r="7" fill="#fff" strokeWidth="2.5"/>
    </g>)}
    <ellipse rx="5" ry="22" fill="#3a2a3e"/>
    <path d="M-2 -20q-8 -14 -14 -16M2 -20q8 -14 14 -16" fill="none" strokeWidth="3"/>
  </g>
}
function Ball({t=0}:{t?:number}){
  return <g stroke={ink} strokeWidth="5">
    <circle r="32" fill="#fff"/>
    <path d="M0 -10L10 -3L6 9H-6L-10 -3Z" fill={ink} stroke="none" transform={`rotate(${t*0})`}/>
    {seq(5).map(i=><path key={i} d="M0 -10L0 -31" strokeWidth="3" transform={`rotate(${i*72})`}/>)}
    {seq(5).map(i=><path key={'p'+i} d="M-8 -31L8 -31L0 -24Z" fill={ink} transform={`rotate(${i*72+36})`} strokeWidth="2"/>)}
  </g>
}
function IceCube({t=0}:{t?:number}){
  return <g stroke="#4ea9dd" strokeWidth="5" strokeLinejoin="round">
    <rect x="-32" y="-32" width="64" height="64" rx="12" fill="#d8f3ff"/>
    <path d="M-20 -18l14 0M-20 -6l6 0" stroke="#fff" strokeWidth="7"/>
    {sides.map(s=><circle key={s} cx={s*10} cy={4} r="3.5" fill={ink} stroke="none"/>)}
    <path d="M-7 15q7 -6 14 0" fill="none" stroke={ink} strokeWidth="3"/>
    {seq(3).map(i=><path key={i} d={`M${-20+i*20} ${-44-((t*30+i*12)%20)}q-6 -8 0 -16`} stroke="#e8f8ff" strokeWidth="4" fill="none"/>)}
  </g>
}
function Bolt({t=0}:{t?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d="M8 -46L-26 6H-2L-12 46L26 -8H2Z" fill="#ffd93a"/>
    {sides.map(s=><circle key={s} cx={s*6-2} cy={-2} r="3" fill={ink} stroke="none"/>)}
    {abs(sin(t*20))>.5&&<path d="M30 -30l12 -6M-34 20l-12 4M28 30l10 8" stroke="#ffe14d" strokeWidth="5"/>}
  </g>
}
function Feather({t}:{t:number}){
  return <g stroke={ink} strokeWidth="4" strokeLinejoin="round" transform={`rotate(${14*sin(t*22)})`}>
    <path d="M0 0C-14 -30 -8 -70 10 -96C26 -66 22 -30 0 0Z" fill="#7fd6ff"/>
    <path d="M0 0Q4 -50 10 -96" fill="none" strokeWidth="3"/>
  </g>
}
function Box({open=0}:{open?:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <rect x="-50" y="-70" width="100" height="70" fill="#d9a066"/>
    <path d="M-50 -70L-30 -50H30L50 -70" fill="none" strokeWidth="3"/>
    <g transform={`rotate(${-110*open} -50 -70)`}><rect x="-54" y="-82" width="108" height="14" rx="4" fill="#c98a4e"/></g>
    <text x="0" y="-18" textAnchor="middle" fontSize="38" fill={ink} stroke="none" fontWeight="bold">?</text>
  </g>
}
// 盤子上的星、冰、電；show 是三樣各自看不看得到（還沒蹦出來的先藏著）
function Tray({t,c,show=[1,1,1]}:{t:number;c:string;show?:number[]}){
  return <g>
    <path d="M-84 0Q0 18 84 0L76 10Q0 28 -76 10Z" fill="#cfd8e6" stroke={ink} strokeWidth="5"/>
    {!c.includes('星')&&show[0]>0&&<At x={-50} y={-30} s={.8} r={8*sin(t*3)}><Star r={34} t={t}/></At>}
    {!c.includes('冰')&&show[1]>0&&<At x={0} y={-28} s={.78}><IceCube t={t}/></At>}
    {!c.includes('電')&&show[2]>0&&<At x={50} y={-36} s={.72} r={6*sin(t*4)}><Bolt t={t}/></At>}
  </g>
}
// 盤子裡三樣東西在舞台上的位置（盤子在 x,y、縮放 s）
const traySlots=(x:number,y:number,s:number)=>[[x-50*s,y-30*s],[x,y-28*s],[x+50*s,y-36*s]] as const

// ── 舞台：草地、山、右邊一棵大樹 ───────────────────────
const TREE_X=712
function Meadow({t}:{t:number}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#62c8f7"/><stop offset="1" stopColor="#fff8c8"/></linearGradient></defs>
    <rect x="-300" y="-300" width="1400" height="1050" fill={`url(#${id})`}/>
    <circle cx="520" cy="70" r="38" fill="#fff1a2" stroke="#fffbe455" strokeWidth="16"/>
    {[0,1,2].map(i=><At key={i} x={(i*330+t*14)%1000-110} y={52+i*40} s={.8}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#ffffffaa"/></At>)}
    <path d="M-300 300L-120 150L40 280L210 120L390 290L560 170L760 300L1100 250V700H-300Z" fill="#a9c9e8" stroke="#8fb2d6" strokeWidth="5"/>
    <path d="M190 140L210 120L232 138L220 146L208 136L196 148Z" fill="#fff"/>
    <path d="M540 188L560 170L582 188L568 194L558 184L548 196Z" fill="#fff"/>
    <path d="M-300 330Q-100 280 120 320T540 308T1100 318V700H-300Z" fill="#7cc98a"/>
    <path d="M-300 392Q200 378 420 392T1100 388V800H-300Z" fill="#9bd865"/>
    {seq(14).map(i=><circle key={i} cx={(i*137)%760+20} cy={420+(i*41)%28} r="5" fill={i%2?'#fff36b':'#ff8fb1'}/>)}
    <path d={`M${TREE_X-24} 398Q${TREE_X-18} 260 ${TREE_X-20} 150L${TREE_X+20} 150Q${TREE_X+18} 260 ${TREE_X+28} 398Z`} fill="#8b5a3c" stroke={ink} strokeWidth="6"/>
    {[[-40,120,74],[40,110,70],[0,70,80],[-70,60,56],[70,60,56]].map(([x,y,r],i)=>
      <circle key={i} cx={TREE_X+x+3*sin(t*1.5+i)} cy={y} r={r} fill={i%2?'#3f9a5c':'#4fae63'} stroke="#2d7a4a" strokeWidth="5"/>)}
  </>
}

// ── 每一段戲 ───────────────────────────────────────
const HOME={x:470,y:405}
const M0={...MOUSE}
type Out={zoom?:number;zx?:number;zy?:number;G:GP;F:GF;M:MP;MF:MF;mouseFront?:boolean;back?:ReactNode;mid?:ReactNode;front?:ReactNode;ground?:ReactNode}
const W0:GP={...GOAT,hatIn:1}
const chewJaw=(t:number,a:number,b:number)=>{const {span}=timing(t);return .35*span(a,b,.1)*abs(sin(t*13))}
// 老鼠兩手舉在頭上的東西：在兩隻手中間、再上去一點
const heldUp=(m:MP)=>{const [ax,ay]=pawOf(m,-1),[bx,by]=pawOf(m,1);return [(ax+bx)/2,(ay+by)/2-30] as const}
// 跑步：兩腳交替
const runLegs=(g:GP,t:number,k:number,sp=16)=>{g.lL+=30*k*sin(t*sp);g.lR-=30*k*sin(t*sp);g.kL-=24*k*abs(sin(t*sp));g.kR-=24*k*abs(cos(t*sp))}
// 一口咬下去：碎屑噴出來
const Crumbs=({x,y,k,color='#7ccd4a'}:{x:number;y:number;k:number;color?:string})=>k>0&&k<1?<>{seq(8).map(i=>{const a=(i*45+20)*R, d=30+70*k
  return <circle key={i} cx={x+d*cos(a)} cy={y+d*sin(a)*.7+60*k*k} r={7*(1-k*.6)} fill={color} stroke={ink} strokeWidth="3"/>})}</>:null

function sceneA(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'eat':{
    // 吃花 → 吃草 → 看到牌子「不要吃花」，連牌子也吃 → 拍肚子打嗝 → 老鼠戴著有花的帽子走進來 → 盯著帽子流口水、偷偷靠過去
    const G=track(t,{...GOAT,x:520,look:6},[
      [0,{}],[.3,{lean:24,hx:10,hy:8,jaw:.9,hr:16,sq:.94,aL:40,aR:40,eL:-60,eR:-60}],[.55,{lean:30,hy:14,jaw:0,hr:10}],[.85,{lean:4,hy:0,hr:0,sq:1.04,aL:14,aR:14,eL:-12,eR:-12}],
      [1.2,{x:470,look:-6,lean:-4}],[1.45,{lean:-28,hx:-10,hy:10,jaw:.9,hr:-16,sq:.94}],[1.7,{lean:-32,jaw:0,hy:16}],[2.0,{lean:0,hy:0,hr:0,sq:1.04,hx:0}],
      [2.35,{x:430,look:-8,lookY:-4,hr:-10,lean:-6}],[2.6,{hr:8,brow:1}],[2.85,{sq:.9,lean:-20,jaw:1,hy:-6,hs:1.1}],[3.05,{lean:-34,hy:10,jaw:0,hs:1.05,sq:1}],[3.3,{lean:0,hy:0,hs:1,brow:0,hr:0}],
      [3.6,{aL:120,eL:60,aR:120,eR:60,belly:1.12}],[3.85,{aL:40,aR:40,eL:-60,eR:-60,belly:1.18,jaw:.6,hr:-8,sq:1.06}],[4.05,{jaw:0,hr:0,sq:.98}],
      [4.35,{look:-9,lookY:0,hr:-12,earL:-30,earR:-30}],[4.6,{hs:1.08,sq:1.08,hy:-10,earL:-40,earR:-40,drool:1}],
      [5.0,{x:420,lean:-14,drop:16,sq:.9,lL:40,kL:-70,hy:0}],[5.35,{x:395,lL:4,kL:-4,lR:40,kR:-70}],[5.7,{x:372,lR:4,kR:-4,lL:40,kL:-70}],[6.2,{x:350,lL:4,kL:-4,lean:-16,drop:16,sq:.9}]])
    G.jaw+=chewJaw(t,.6,1.2)+chewJaw(t,1.75,2.3)+chewJaw(t,3.1,3.55)
    G.gulp=t<2.4?k(.95,.5)*(t<1.5?1:0)+k(2.0,.45)*(t>1.95?1:0):k(3.3,.4)
    if(G.gulp<=0||G.gulp>=1)G.gulp=-1
    G.belly=Math.max(G.belly,1+.06*e(1.4,.3)+.06*e(2.4,.3))
    const F=gf(t<.3?'smile':t<.55?'open':t<1.2?'chew':t<1.45?'smile':t<1.7?'open':t<2.35?'chew':t<2.6?'o':t<3.05?'open':t<3.6?'chew':t<4.05?'bleat':t<4.35?'grin':t<4.6?'o':'grin',
      t>3.1&&t<3.55?'happy':t>4.35&&t<4.8?'wide':'open')
    const flower1=t<.55, flower2=t<1.7, sign=t<3.05
    const M=track(t,{...M0,x:-90,w:1},[[0,{}],[4.0,{x:-90}],[5.3,{x:175,run:1}],[5.5,{run:0}],[5.8,{hr:-14,aR:150,eR:60}],[6.2,{hr:-8,aR:60,eR:20}]])
    if(t>4&&t<5.3)M.hop=10*abs(sin(t*12))
    const [mx,my]=mouthOf(G)
    return {G,F,M,MF:mf(t<5.5?'smile':'grin',t>5.6?'happy':'open'),back:<>
      {flower1&&<At x={600} y={400}><Flower t={t}/></At>}
      {t<.85&&!flower1&&<path d={`M600 400Q${600+4*sin(t*20)} ${360+30*k(.55,.3)} ${mx} ${my}`} stroke="#3c9a46" strokeWidth="7" fill="none"/>}
      {flower2&&<At x={385} y={402} s={1.1}><Grass/></At>}
      <At x={650} y={404}><Flower t={t+1} c="#ffa23a"/></At>
      {sign&&<At x={330} y={404}><Sign/></At>}
    </>,front:<>
      <Crumbs x={mx} y={my} k={k(.55,.5)} color="#ff6fa5"/>
      <Crumbs x={mx} y={my} k={k(1.7,.5)}/>
      <Crumbs x={mx} y={my} k={k(3.05,.5)} color="#ffe8b8"/>
      {t>3.05&&t<3.6&&<path d={`M${mx} ${my}l${-30} ${-16}`} stroke="#9b6544" strokeWidth="10" strokeLinecap="round"/>}
      {t>3.85&&t<4.4&&<At x={mx-10} y={my-30-60*k(3.85,.5)} r={t*200}>{seq(5).map(i=><ellipse key={i} cy="-10" rx="7" ry="11" fill="#ff6fa5" stroke={ink} strokeWidth="3" transform={`rotate(${i*72})`}/>)}</At>}
    </>}
  }
  case 'hat':{
    const G=track(t,{...GOAT,x:350,look:-6,lean:-16,drop:16,sq:.9},[
      [0,{}],[.25,{x:328,lL:40,kL:-70}],[.5,{x:305,lL:4,kL:-4,lR:40,kR:-70}],[.7,{lR:4,kR:-4,drop:0,sq:1.06,lean:-10}],
      [.95,{lean:-22,jaw:1,hs:1.18,hy:-26,hr:-10,sq:1.1,aL:120,aR:120,eL:40,eR:40}],[1.1,{lean:-40,hy:6,jaw:0,hr:-20,hs:1.1,sq:.92}],
      [1.4,{lean:0,hy:-6,hr:6,hs:1.04,sq:1.04,aL:14,aR:14,eL:-12,eR:-12}],[1.75,{hr:-6,hy:0,hs:1}],
      [2.0,{hy:-16,sq:1.08,hs:1.04,hr:0}],[2.35,{hy:0,sq:.94}],[2.6,{sq:1.02,belly:1.14}],[2.85,{jaw:.7,hr:-10,hy:-6}],[3.05,{jaw:0,hr:0,hy:0,aL:110,eL:70,aR:110,eR:70}],
      [3.35,{aL:60,eL:-80,aR:60,eR:-80}],[3.6,{aL:110,eL:70,aR:110,eR:70}],[3.85,{aL:40,eL:-90,aR:40,eR:-90}],
      [4.2,{hr:20,look:8,lookY:-8,lean:10,aL:60,eL:-150,aR:60,eR:-150}],[4.55,{lean:-10,hr:-16}],[4.9,{lean:10,hr:18}],[5.2,{lean:-6,hr:-10,look:-6,lookY:0}],
      [5.5,{x:400,lean:4,hr:0,lL:24,kL:-40,blush:1}],[5.8,{x:440,lL:4,kL:-4,lR:24,kR:-40}],[6.2,{x:HOME.x,lR:4,kR:-4,aL:14,aR:14,eL:-12,eR:-12,lean:0,blush:.6}]])
    G.hatIn=t>1.04?1:0
    G.hatAt=t<1.85?2:t<2.2?lerp(2,1,e(1.85,.35)):lerp(1,0,e(2.2,.35))
    if(t>1.1&&t<1.85)G.hr+=10*sin(t*13)
    const F=gf(t<.7?'grin':t<1.05?'open':t<1.95?'chew':t<2.85?'smile':t<3.05?'bleat':t<4.2?'grin':t<5.4?'o':'smile',
      t>.75&&t<1.05?'wide':t>3.05&&t<3.9?'happy':t>4.2&&t<5.3?'open':'open')
    const M=track(t,{...M0,x:175,hr:-8,aR:60,eR:20},[
      [0,{}],[.4,{hr:-14,aR:140,eR:70}],[.7,{aR:60,eR:20,hr:-10}],[1.05,{sq:.74,hr:0}],[1.25,{sq:1.08,r:-20}],[1.5,{sq:1,r:12}],[1.75,{r:0}],
      [2.9,{aL:150,eL:80,aR:150,eR:80}],[3.15,{aL:120,eL:60,aR:120,eR:60}],[3.4,{aL:150,eL:80,aR:150,eR:80}],[3.65,{aL:20,eL:0,aR:20,eR:0,hr:14}],[3.9,{hr:-14}],[4.15,{hr:10}],
      [4.5,{hr:0,look:6,aR:110,eR:0,aL:20}],[4.8,{hop:40,sq:1.1}],[5.0,{hop:0,sq:.86}],[5.2,{hop:40,sq:1.1,x:200}],[5.4,{hop:0,sq:.86}],[5.6,{sq:1,hop:0}],[6.2,{x:205,aR:100,eR:0}]])
    M.hat=t<1.02?1:0
    const MF=mf(t<1.05?'smile':t<1.75?'shock':t<3.65?'o':t<4.4?'o':'frown',t<1.05?'shut':t<1.75?'wide':t<3.65?'wide':'open')
    const [mx,my]=mouthOf(G)
    return {G,F,M,MF,front:<>
      <Pop x={mx} y={my} k={k(1.02,.4)} color="#c9b3ff"/>
      {t>2.8&&t<3.4&&<At x={mx-14} y={my-20-70*k(2.85,.55)} r={t*240}>{seq(5).map(i=><ellipse key={i} cy="-10" rx="7" ry="11" fill="#ff4d6d" stroke={ink} strokeWidth="3" transform={`rotate(${i*72})`}/>)}</At>}
    </>}
  }
  case 'cry':{
    const G=track(t,{...W0,blush:.6,belly:1.14},[
      [0,{}],[.3,{look:0,lookY:12,hr:8,hy:6,lean:6}],[.7,{aL:60,eL:-110,aR:60,eR:-110,belly:1.24,sq:.96}],[1.0,{belly:1.14,sq:1.02}],[1.2,{belly:1.24,sq:.96}],[1.45,{belly:1.14,aL:14,eL:-12,aR:14,eR:-12,lookY:0,hy:0,hr:0,lean:0,sq:1}],
      [1.7,{look:-8,brow:-1,blush:1}],[1.95,{lean:22,jaw:.9,hy:12,sq:.9}],[2.15,{lean:0,jaw:0,hy:0,sq:1.04}],[2.5,{lean:24,jaw:.9,hy:14,sq:.88}],[2.7,{lean:0,jaw:0,hy:0,sq:1.04}],[3.05,{lean:28,jaw:1,hy:16,sq:.86}],[3.25,{lean:0,jaw:0,hy:0,sq:1.02}],
      [3.6,{aR:160,eR:110,hr:-8}],[3.9,{aR:170,eR:120,jaw:.7,hy:-6}],[4.2,{aR:150,eR:100}],[4.5,{aR:170,eR:120}],[4.8,{aR:100,eR:-20,jaw:0,hy:0,hr:6}],[5.0,{aR:30,eR:-20}],
      [5.4,{look:-8,lookY:4,hr:-8,lean:-10,drop:10,sq:.94}],[5.8,{lean:-4,drop:0,sq:1.02}],[6.2,{lean:0,hr:0,aR:14,eR:-12,sq:1}]])
    const F=gf(t<1.5?'o':t<1.95?'frown':t<3.4?(G.jaw>.4?'open':'frown'):t<4.8?'open':t<5.4?'grin':'smile',t<1.5?'wide':t>3.6&&t<4.8?'squeeze':'open')
    // 老鼠一屁股坐下去大哭：兩腳亂踢、兩手亂揮、整隻一抽一抽
    const M=track(t,{...M0,aR:100,eR:0,hat:0},[
      [0,{}],[.4,{aR:120,eR:-10,hop:10}],[.8,{aR:100,eR:0,hop:0}],[1.2,{sq:.86,aR:20,aL:20,hr:-10}],[1.45,{sit:1,sq:1.04,hr:8,x:195}],
      [4.7,{sit:1}],[5.0,{sit:.5,aL:150,eL:90,aR:20,eR:0}],[5.3,{sit:0,aL:20,eL:0}],[5.6,{hop:44,sq:1.1,aR:170,eR:0}],[5.85,{hop:0,sq:.88}],[6.2,{sq:1,aR:110,eR:0}]])
    if(t>1.45&&t<4.75){const b=span(1.45,4.75,.15);M.lL+=50*b*sin(t*15);M.lR-=50*b*sin(t*15+1);M.aL=lerp(M.aL,100+60*sin(t*11),b);M.aR=lerp(M.aR,100-60*sin(t*11),b);M.hop+=10*b*abs(sin(t*7));M.hr+=12*b*sin(t*5)}
    const MF=mf(t<1.2?'o':t<5.2?'cry':'grin',t<1.2?'wide':t<5.2?'squeeze':'open')
    const [mx,my]=mouthOf(G)
    const tear=span(1.5,4.9,.3)
    return {G,F,M:{...M,cry:tear},MF,front:<>
      {[1.95,2.5,3.05].map((at,i)=><Puff key={i} x={mx+20} y={my+6} k={k(at+.05,.5)} s={.45}/>)}
      {[1.95,2.5,3.05].map((at,i)=>{const g=k(at,.7);return g>0&&g<1&&<At key={'l'+i} x={mx-120*g} y={my+20-60*sin(g*PI)+80*g*g} r={g*400}>
        {i===1?<ellipse rx="12" ry="7" fill="#5fbf5a" stroke={ink} strokeWidth="3"/>:<g>{seq(5).map(j=><ellipse key={j} cy="-8" rx="6" ry="9" fill="#ff6fa5" stroke={ink} strokeWidth="3" transform={`rotate(${j*72})`}/>)}</g>}</At>})}
      {t>4.75&&(()=>{const g=k(4.75,.8);return g<1&&<At x={mx+30+200*g} y={my-120*sin(g*PI)+150*g*g} r={g*500} s={.7}><Sign/></At>})()}
      {t>1.5&&t<4.8&&[0,1].map(i=><ellipse key={'p'+i} cx={[150,250][i]} cy={412} rx={30*span(1.6+.3*i,4.8,.5)} ry={6*span(1.6+.3*i,4.8,.5)} fill="#7fd6ff" stroke="#3a9fd0" strokeWidth="3"/>)}
    </>}
  }
  default:return sceneB(page,c,t)
  }
}

// 兩個味道（all：誰先都可以）：開頭結尾都是山羊在家、老鼠在左邊
function sceneB(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  switch(page+(c?':'+c:'')){
  case 'taste:苦':{
    const G=track(t,{...W0,belly:1.14},[
      [0,{}],[.4,{look:-8,lean:-8,hr:-8,drool:1,jaw:.3}],[.8,{lean:-14,hy:-8,jaw:.5}],[1.2,{lean:-6,hy:0}],[1.6,{lean:-10,hy:-4,lookY:-8}],[2.05,{lean:-14,hy:-6,sq:.92,jaw:.5}],[2.3,{jaw:1,hs:1.1,lean:-20,hy:-10,sq:1.04,drool:0}],
      [2.45,{jaw:0,hs:1,lean:-4,hy:0,lookY:0}],[2.85,{lean:0,hr:0,look:0}],
      [3.05,{green:1,scrunch:1,sq:.86,hs:.9,aL:40,eL:-30,aR:40,eR:-30}],[3.3,{tongue:1,jaw:.5,sq:.92}],[3.5,{lean:-10,hy:6}],
      [3.62,{lean:-34,jaw:1,hy:16,sq:1.1,scrunch:.3,hs:1.1,aL:120,eL:30,aR:120,eR:30}],[4.4,{lean:-26,jaw:.9}],[4.7,{lean:0,jaw:.3,hy:0,sq:1,scrunch:.8,hs:1}],
      [4.95,{aL:150,eL:120,aR:60,eR:-40}],[5.2,{aL:60,eL:-40,aR:150,eR:120}],[5.45,{aL:150,eL:120,aR:60,eR:-40}],[5.7,{aL:60,eL:-40,aR:150,eR:120}],
      [5.95,{y:340,sq:1.12,aL:150,aR:150,eL:30,eR:30,lL:20,lR:20,kL:-40,kR:-40}],[6.2,{y:405,sq:.86,lL:4,lR:4,kL:-4,kR:-4}],[6.45,{y:350,sq:1.1}],[6.7,{y:405,sq:.88,tongue:0}],
      [6.95,{hr:-24,green:.3,scrunch:0,jaw:0}],[7.15,{hr:24}],[7.35,{hr:-16,green:0}],[7.55,{hr:0,sq:1,aL:14,eL:-12,aR:14,eR:-12}],[7.6,{lookY:12,aL:60,eL:-110,aR:60,eR:-110}],[7.75,{y:385,sq:1.06,belly:1.26,lookY:12,aL:60,eL:-110,aR:60,eR:-110}],[7.9,{y:405,sq:.94,belly:1.14}],[8,{aL:14,eL:-12,aR:14,eR:-12,sq:1,lookY:0}]])
    G.jaw+=chewJaw(t,2.45,2.85)
    G.gulp=k(2.6,.3); if(G.gulp<=0||G.gulp>=1)G.gulp=-1
    if(t>3.0&&t<3.6){G.x+=6*sin(t*70)}
    const F=gf(t<2.05?'grin':t<2.45?'open':t<2.85?'chew':t<3.6?'yuck':t<4.7?'open':t<6.95?'yuck':'frown',t<2.05?'open':t<2.85?'happy':t<6.95?'squeeze':'open')
    const M=track(t,{...M0,hat:0},[
      [0,{}],[.2,{aR:-30,eR:-20,r:-8}],[.5,{aR:170,eR:10,aL:150,eL:10,r:0,hop:20}],[.75,{hop:0}],[1.05,{hop:24}],[1.3,{hop:0,aL:172,eL:0,aR:172,eR:0,sq:1,reach:2.5}],
      [1.95,{aL:172,aR:172,r:0,reach:2.5}],[2.05,{aR:160,eR:10,aL:40,r:10,sq:1.08,reach:1.4}],[2.4,{aR:30,eR:0,aL:30,eL:0,r:0,sq:1,reach:1}],
      [3.6,{look:6}],[3.9,{sq:.7,flat:.2}],[4.3,{sq:1,flat:0,hop:10}],
      [4.6,{aL:150,eL:60,aR:20,eR:0,r:-14}],[4.85,{aL:20,eL:0,aR:150,eR:60,r:14}],[5.1,{aL:150,eL:60,aR:20,eR:0,r:-14}],[5.35,{aL:20,eL:0,aR:150,eR:60,r:14}],
      [5.7,{r:0,aL:110,eL:-60,aR:110,eR:-60}],[6.0,{hr:-20}],[6.3,{hr:20}],[6.6,{hr:-20}],[6.9,{hr:0,aL:20,eL:0,aR:20,eR:0}],[7.4,{hop:30,aR:150,eR:30,sq:1.06}],[7.6,{hop:0,sq:.9}],[7.8,{hop:22,sq:1.04,aR:160,eR:10}],[8,{hop:0,sq:1,aR:20,eR:0}]])
    const thrown=k(2.05,.25)
    const [mx,my]=mouthOf(G)
    const mel=t<2.05?heldUp(M):toss(thrown,heldUp(M),[mx,my],70)
    const spray=k(3.62,1.05)
    const MF=mf(t<1.95?'grin':t<3.6?'smile':t<3.9?'shock':t<5.7?'strain':'frown',t<3.6?'open':t<4.3?'squeeze':'open')
    const pile=e(3.75,.6)
    return {G,F,M,MF,mouseFront:true,front:<>
      {thrown<1&&<At x={mel[0]} y={mel[1]} r={t<2.05?-6+4*sin(t*6):-6+400*thrown} s={1.2}><Melon/></At>}
      <Crumbs x={mx} y={my} k={k(2.3,.5)}/>
      {spray>0&&spray<1&&seq(16).map(i=>{const g=clamp(spray*1.4-i*.03);if(g<=0||g>=1)return null
        const [x,y]=toss(g,[mx,my],[110+(i*37)%200,330+(i*23)%60],120+(i%4)*30)
        return <At key={i} x={x} y={y} r={g*500+i*40} s={1.1}>{i%3===0?<ellipse rx="13" ry="7" fill="#5fbf5a" stroke={ink} strokeWidth="3"/>
          :<g>{seq(5).map(j=><ellipse key={j} cy="-8" rx="6" ry="9" fill={i%2?'#ff6fa5':'#ffa23a'} stroke={ink} strokeWidth="3" transform={`rotate(${j*72})`}/>)}<circle r="5" fill="#ffe14d" stroke={ink} strokeWidth="2"/></g>}</At>})}
      {pile>0&&t<5.8&&<g opacity={1-k(5.5,.3)}>{seq(9).map(i=><At key={i} x={150+(i*29)%110} y={396-(i%3)*10} r={i*40}><g>{seq(5).map(j=><ellipse key={j} cy="-8" rx="6" ry="9" fill={i%2?'#ff6fa5':'#ffa23a'} stroke={ink} strokeWidth="3" transform={`rotate(${j*72})`}/>)}</g></At>)}</g>}
      {t>4.5&&t<5.8&&seq(3).map(i=>{const g=((t-4.5)*1.6+i*.33)%1;return <At key={i} x={200+(i-1)*30+80*g*(i-1)} y={350-100*sin(g*PI)} r={g*360}>
        {seq(5).map(j=><ellipse key={j} cy="-8" rx="6" ry="9" fill="#ff6fa5" stroke={ink} strokeWidth="3" transform={`rotate(${j*72})`}/>)}</At>})}
    </>}
  }
  case 'taste:辣':{
    const G=track(t,{...W0,belly:1.14},[
      [0,{}],[.4,{look:-8,lean:-8,hr:-8,drool:1,jaw:.3}],[.8,{lean:-14,hy:-8,jaw:.5}],[1.2,{lean:-6,hy:0}],[1.6,{lean:-10,hy:-4,lookY:-8}],[2.05,{lean:-14,hy:-6,sq:.92,jaw:.5}],[2.3,{jaw:1,hs:1.1,lean:-20,hy:-10,sq:1.04,drool:0}],
      [2.45,{jaw:0,hs:1,lean:-4,hy:0,lookY:0}],[2.75,{lean:0,hr:0,look:0}],
      [2.9,{sq:1.06,hs:1.04}],[3.4,{hot:1,lid:1,steam:1,earL:-60,earR:-60,jaw:1,hs:1.1,aL:140,eL:60,aR:140,eR:60}],
      [3.7,{x:540,lean:16}],[4.1,{x:570,lean:22,w:1}],[4.2,{w:-1,lean:-16}],[4.7,{x:400,lean:-22}],[5.0,{x:340,w:-1}],[5.1,{w:1,lean:0,x:350}],
      [5.25,{lean:-20,hy:-10,jaw:.4}],[5.45,{lean:-34,jaw:1,hy:10,hs:1.15}],[5.85,{lean:-8,jaw:.6,hy:0,hs:1}],
      [6.1,{x:420,aL:150,eL:120,aR:60,eR:-30}],[6.3,{aL:60,eL:-30,aR:150,eR:120}],[6.5,{aL:150,eL:120,aR:60,eR:-30,steam:.4,lid:.4}],[6.7,{aL:60,eL:-30,aR:150,eR:120,hot:.4}],
      [7.0,{x:HOME.x,hot:0,lid:0,steam:0,earL:0,earR:0,jaw:0,aL:14,eL:-12,aR:14,eR:-12,lean:0}],[7.3,{y:380,sq:1.08,aL:150,eL:60,aR:150,eR:60}],[7.5,{y:405,sq:.9,aL:14,eL:-12,aR:14,eR:-12}],[7.6,{lookY:12,aL:60,eL:-110,aR:60,eR:-110,sq:1}],[7.75,{y:385,sq:1.06,belly:1.26,lookY:12,aL:60,eL:-110,aR:60,eR:-110}],[7.9,{y:405,sq:.94,belly:1.14}],[8,{aL:14,eL:-12,aR:14,eR:-12,sq:1,lookY:0}]])
    G.jaw+=chewJaw(t,2.45,2.8)
    G.gulp=k(2.55,.3); if(G.gulp<=0||G.gulp>=1)G.gulp=-1
    const runK=span(3.5,5.1,.15)
    runLegs(G,t,runK,18); G.y-=12*runK*abs(sin(t*18))
    if(G.tongue<1)G.tongue=span(3.4,6.9,.3)
    const F=gf(t<2.05?'grin':t<2.45?'open':t<2.8?'chew':t<2.9?'smile':t<6.9?'yuck':'smile',t<2.05?'open':t<2.8?'happy':t<2.9?'wide':t<6.9?'wide':'open')
    const M=track(t,{...M0,hat:0},[
      [0,{}],[.2,{aR:-30,eR:-20,r:-8}],[.5,{aR:170,eR:10,aL:150,eL:10,r:0,hop:20}],[.75,{hop:0}],[1.05,{hop:24}],[1.3,{hop:0,aL:172,eL:0,aR:172,eR:0,sq:1,reach:2.5}],
      [1.95,{aL:172,aR:172,r:0,reach:2.5}],[2.05,{aR:160,eR:10,aL:40,r:10,sq:1.08,reach:1.4}],[2.4,{aR:30,eR:0,aL:30,eL:0,r:0,sq:1,reach:1}],
      [3.6,{aL:150,eL:40,aR:150,eR:40,hop:30}],[3.9,{hop:0}],[4.6,{x:160,hop:0,sq:.8,aL:160,aR:160}],[4.9,{sq:1}],
      [5.5,{r:-12,x:150}],[5.7,{r:0}],[6.3,{black:1}],[6.6,{r:-20}],[6.8,{r:20,black:.4}],[7.0,{r:-14,black:0}],[7.2,{r:0,x:205}],[7.4,{hop:30,aR:150,eR:30,sq:1.06,r:-360}],[7.6,{hop:0,sq:.9,r:-360}],[7.8,{hop:22,sq:1.04,aR:160,eR:10,r:-360}],[8,{hop:0,sq:1,aR:20,eR:0,r:-360}]])
    M.black=t<5.55?0:t<6.6?1:M.black
    const thrown=k(2.05,.25)
    const [mx,my]=mouthOf(G)
    const ch=t<2.05?heldUp(M):toss(thrown,heldUp(M),[mx,my],70)
    const blast=k(5.45,.45)
    const MF=mf(t<1.95?'grin':t<3.6?'smile':t<5.5?'shock':t<6.6?'o':'grin',t<5.5?'open':t<6.6?'wide':'happy')
    return {G,F,M,MF,mouseFront:true,front:<>
      {thrown<1&&<At x={ch[0]} y={ch[1]} r={t<2.05?-6+4*sin(t*6):400*thrown} s={1.2}><Chili/></At>}
      <Crumbs x={mx} y={my} k={k(2.3,.5)} color="#ff3b2f"/>
      {t>3.4&&t<6.6&&(()=>{const [hx,hy]=headOf(G);return <g>{[0,1,2].map(i=><path key={i} d={`M${hx-40+i*40} ${hy-110-((t*90+i*16)%40)}q8 -10 0 -20`} stroke={ink} strokeWidth="5" fill="none" opacity=".8"/>)}</g>})()}
      {blast>0&&blast<1&&<g>{seq(6).map(i=><circle key={i} cx={lerp(mx,200,blast)+20*sin(i*2)} cy={lerp(my,320,blast)+24*cos(i*2.3)} r={20+30*blast} fill="#3a3340" opacity={.85*(1-blast*.3)}/>)}</g>}
      <Puff x={205} y={320} k={k(5.85,.6)} s={.8} color="#4a4350" edge="#2b2433"/>
      <Puff x={205} y={330} k={k(6.6,.6)} s={.9} color="#6b6370" edge="#3b3443"/>
    </>}
  }
  case 'idea':{
    // 老鼠倒立示範 → 山羊用角頂地倒立 → 搖搖晃晃 → 整隻倒下去 → 爬起來
    const G=track(t,{...W0,belly:1.14},[
      [0,{}],[.8,{look:-8,hr:-10,lookY:6}],[1.4,{hr:10,look:-6}],[1.9,{hr:0,look:0}],
      [2.2,{lean:40,hy:10,aL:90,aR:90,eL:0,eR:0,sq:.92}],[2.55,{lean:70,drop:20}],
      [3.0,{r:180,y:350,lean:0,drop:0,lL:30,lR:30,kL:-10,kR:-10,aL:150,eL:20,aR:150,eR:20,hatAt:.35}],
      [3.35,{r:162,lL:60,lR:-10}],[3.7,{r:196,lL:-10,lR:60}],[4.05,{r:166,lL:50,lR:0}],[4.35,{r:205,hatAt:.4}],
      [4.75,{r:268,y:440,x:520,lL:40,lR:40,kL:-30,kR:-30,hatAt:0}],[5.1,{r:274,y:446}],[5.5,{r:268,y:440}],
      [5.85,{r:330,y:380,x:490}],[6.2,{r:360,y:405,x:HOME.x,lL:4,lR:4,kL:-4,kR:-4,aL:14,eL:-12,aR:14,eR:-12}]])
    if(t>4.75&&t<5.6){G.lL+=40*sin(t*18);G.lR-=40*sin(t*18)}
    const F=gf(t<2.2?'smile':t<3.0?'o':t<4.35?'grin':t<4.75?'open':t<5.6?'o':'smile',t<2.2?'open':t<3.0?'squeeze':t<4.35?'wide':t<5.6?'dizzy':'open')
    const M=track(t,{...M0,hat:0},[
      [0,{}],[.3,{x:250,run:1}],[.55,{run:0,sq:.86}],[.75,{r:-180,hop:30,sq:1}],[.95,{r:-180,hop:30,lL:-40,lR:40}],
      [1.2,{lL:40,lR:-40}],[1.45,{lL:-40,lR:40}],[1.7,{lL:0,lR:0}],[1.95,{r:-360,hop:0,sq:.86}],[2.15,{sq:1,aR:110,eR:0,r:-360}],
      [3.1,{hop:30,aL:160,aR:160}],[3.35,{hop:0}],[3.6,{hop:30}],[3.85,{hop:0}],[4.75,{hop:0,sq:.8}],[4.95,{hop:40,sq:1}],[5.2,{hop:0}],
      [5.6,{hr:16,aR:150,eR:120}],[6.2,{hr:-6,aR:120,eR:110,x:240}]])
    const MF=mf(t<.75?'smile':t<2.15?'grin':t<4.75?'laugh':t<5.2?'shock':'smile',t<4.75?'happy':t<5.2?'wide':'open')
    const [hx,hy]=headOf(G)
    return {G,F,M,MF,front:<>
      <Puff x={hx} y={402} k={k(2.95,.5)} s={.7} color="#fff4d6"/>
      <Puff x={560} y={400} k={k(4.75,.6)} s={1.2} color="#fff4d6"/>
      {t>4.8&&t<5.7&&seq(3).map(i=><At key={i} x={hx+60*cos(t*6+i*2.1)} y={hy-40+20*sin(t*6+i*2.1)} r={t*200}><Spark x={0} y={0} s={.8}/></At>)}
    </>}
  }
  case 'toss':{
    // 老鼠搬來一個箱子：拿出飛機，在山羊頭上飛一圈；箱子裡還飛出一隻大飛蟲
    const G=track(t,{...W0,belly:1.14},[
      [0,{}],[.6,{look:-8,hr:-10}],[1.6,{lean:-10,look:-9,lookY:-4,drool:1,jaw:.4}],[2.1,{hr:-20,lookY:-10,look:-4,hy:-10}],[2.5,{hr:20,look:9,lean:10}],[2.9,{hr:-10,look:-4,lookY:-12}],[3.2,{hr:0,lean:0,hy:0}],
      [3.5,{look:-6,lookY:-6,hr:-6}],[3.8,{aR:140,eR:40,lean:-8}],[4.0,{aR:40,eR:-40}],
      [4.2,{aL:90,eL:0,aR:90,eR:0,lean:0,jaw:0,drool:0}],[4.4,{aL:130,aR:130,y:340,sq:1.1,lL:20,lR:20,kL:-40,kR:-40}],[4.6,{aL:60,aR:60,y:405,sq:.88,lL:4,lR:4,kL:-4,kR:-4}],
      [4.8,{aL:130,aR:130,y:330,sq:1.1,lL:20,lR:20,kL:-40,kR:-40}],[5.0,{aL:60,aR:60,y:405,sq:.88,lL:4,lR:4,kL:-4,kR:-4}],[5.2,{aL:90,aR:90,sq:1}],
      [5.6,{look:-8,lean:-8,jaw:.7,hs:1.06,aL:40,eL:-20,aR:40,eR:-20}],[6.2,{jaw:.8,lean:-10}]])
    const F=gf(t<1.4?'smile':t<3.2?'open':t<3.8?'o':t<4.2?'frown':t<5.4?'grin':'open',t>=3.5&&t<4.0?'cross':t>4.2&&t<5.2?'happy':'open')
    const M=track(t,{...M0,hat:0},[
      [0,{}],[.55,{x:-60,run:1,w:-1}],[.7,{w:1}],[1.3,{x:250,run:1}],[1.4,{run:0}],
      [1.75,{aL:110,eL:40,aR:110,eR:40,sq:.9}],[2.0,{aR:170,eR:0,aL:20,eL:0,sq:1.06,hop:10}],[2.2,{hop:0}],
      [2.6,{x:330,hop:30,run:.6}],[3.0,{x:380,hop:60}],[3.4,{x:300,hop:20}],[3.7,{x:250,hop:0,run:0}],
      [4.2,{aL:160,aR:160,eL:0,eR:0}],[4.5,{aL:120,aR:120,eL:60,eR:60}],[4.8,{aL:160,aR:160,eL:0,eR:0}],[5.1,{aL:20,aR:20,eL:0,eR:0}],
      [5.5,{aR:-40,eR:-30,r:-10,aL:90}],[6.2,{aR:-50,eR:-40,r:-14}]])
    const MF=mf(t<1.4?'smile':t<3.7?'grin':t<5.1?'laugh':'grin',t>4.2&&t<5.1?'happy':'open')
    const [px,py]=pawOf(M,1)
    const box=t<.55?0:1
    const boxX=t<1.4?Math.min(M.x+70,250+70):320
    const flyIn=k(3.1,.5)
    const [hx,hy]=headOf(G)
    const fx=t<3.1?boxX:lerp(boxX,hx+90*cos(t*5),flyIn), fy=t<3.1?380:lerp(380,hy-40+50*sin(t*7),flyIn)
    return {G,F,M,MF,mouseFront:true,back:<>
      {box>0&&<At x={t<1.4?M.x+70:320} y={410}><Box open={e(1.5,.3)}/></At>}
    </>,mid:<>
      {t>1.5&&<At x={px+20} y={py-10} r={t>2.2&&t<3.7?-30+30*sin(t*8):-20} s={1.15}><Plane t={t}/></At>}
      {t>3.0&&<At x={fx+10*sin(t*30)} y={fy+8*cos(t*26)} s={1.3} w={cos(t*5)>0?-1:1}><Fly t={t}/></At>}
    </>}
  }
  default:return sceneC(page,c,t)
  }
}

function sceneC(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const T0={...W0,belly:1.14,look:-8,lean:-10,jaw:.8,hs:1.06,aL:40,eL:-20,aR:40,eR:-20}
  const Mt={...M0,hat:0,aR:-50,eR:-40,r:-14,aL:90}
  switch(page+(c?':'+c:'')){
  case 'fly:機':{
    // 吃了飛機 → 嘴裡長出螺旋槳、手變翅膀 → 起飛翻一圈，頭朝下的時候帽子滑到喉嚨 → 降落 → 吐出螺旋槳
    const C={x:470,y:150}, RR=104
    const loopK=e(3.35,2.5)
    const phi=lerp(60,-250,loopK)
    const G=track(t,{...T0},[
      [0,{}],[.4,{x:450,lean:-16}],[.8,{x:490,lean:-4}],[1.2,{x:460,lean:-14}],[1.6,{x:470,lean:-10,sq:.9,drop:10}],
      [1.86,{sq:.88,drop:12}],[2.1,{y:330,sq:1.12,jaw:1,hs:1.1,drop:0,lL:20,lR:20,kL:-40,kR:-40,aL:150,aR:150}],[2.3,{y:405,sq:.86,jaw:0,hs:1,lL:4,lR:4,kL:-4,kR:-4,aL:40,aR:40,lean:0}],[2.45,{sq:1}],
      [2.6,{belly:1.22,sq:.94}],[2.75,{prop:1,belly:1.14,sq:1.04}],[3.05,{aL:90,eL:0,aR:90,eR:0,wing:1}],
      [3.35,{x:C.x+RR*cos(60*R),y:C.y+RR*sin(60*R)+102,r:60,lL:-8,lR:-8,kL:0,kR:0,s:.78}],
      [5.85,{r:-250}],[6.15,{r:-270,x:420,y:388,sq:.9}],[6.45,{r:-300,x:440,y:395,sq:1}],[6.8,{r:-360,x:HOME.x,y:405,s:.84,wing:0,aL:60,eL:-30,aR:60,eR:-30,lL:4,lR:4,kL:-4,kR:-4}],
      [7.0,{prop:0,jaw:.8,lean:-20}],[7.2,{jaw:0,lean:0}],[7.45,{aL:120,eL:100,aR:120,eR:100,lookY:10,hr:6}],[7.6,{hy:-26,jaw:.9,sq:1.1,lean:8,hr:0}],[7.75,{hy:0,jaw:0,sq:.92,lean:0}],[7.9,{hy:-26,jaw:.9,sq:1.1,lean:8}],[8,{hy:0,jaw:0,sq:1,lean:0,hr:6}]])
    if(t>3.35&&t<5.85){
      const p=phi*R, pv=-125*G.s
      G.x=C.x+RR*cos(p); G.y=C.y+RR*sin(p)-pv; G.r=phi
    }
    G.hatAt=e(4.3,.7)
    G.jaw+=chewJaw(t,2.3,2.6)
    G.gulp=k(2.4,.3); if(G.gulp<=0||G.gulp>=1)G.gulp=-1
    runLegs(G,t,span(3.05,3.4,.1),20)
    const F=gf(t<2.3?'open':t<2.6?'chew':t<3.35?'grin':t<5.85?'grin':t<6.45?'o':t<7.0?'open':'o',t<2.3?'open':t<2.6?'happy':t>4.2&&t<5.0?'wide':t>=5.85&&t<6.5?'dizzy':t>=7.2?'wide':'open')
    const M=track(t,{...Mt},[
      [0,{}],[.4,{aR:-70,eR:-50,r:-20,sq:.92}],[.8,{aR:-80,r:-24}],[1.0,{aR:170,eR:10,r:10,sq:1.08}],[1.3,{aR:60,eR:0,r:0,sq:1}],
      [2.75,{x:150,hop:40,sq:1.1,aL:150,aR:150}],[3.0,{hop:0,sq:.88}],[3.4,{sq:1,hr:-10}],[4.2,{hr:10,aL:160,aR:160,hop:30}],[4.45,{hop:0}],[4.8,{hop:30}],[5.05,{hop:0}],
      [5.9,{x:150,hr:0}],[6.15,{hop:50,sq:1.1}],[6.4,{hop:0,sq:.9}],[7.05,{x:205,aR:150,eR:30,aL:20}],[7.3,{aR:100,eR:-10}],[8,{aR:110}]])
    const MF=mf(t<1.3?'grin':t<3.0?'shock':t<5.9?'laugh':t<6.4?'shock':'grin',t<1.3?'open':t<3.0?'wide':t<5.9?'happy':'open')
    const [px,py]=pawOf(M,1)
    const [mx,my]=mouthOf(G)
    const fl=k(1.0,.86)
    const plane=t<1.0?[px+10,py-10] as const:t<1.86?toss(fl,[px+10,py-10],[380,228],90):[380+6*sin(t*20),228] as const
    const pr=k(7.0,.5)
    const [hx,hy]=headOf(G)
    return {G,F,M,MF,zoom:1-.25*span(3.2,6.2,.35),mid:<>
      {t<2.12&&(()=>{const g=k(1.95,.17), x=t<1.95?plane[0]:lerp(380,mx,g), y=t<1.95?plane[1]:lerp(228,my,g)
        return <At x={x} y={y} r={t<1.0?-20:-10+20*sin(t*6)} s={1.25*(1-.3*g)}><Plane t={t}/></At>})()}
    </>,front:<>
      <Crumbs x={mx} y={my} k={k(2.3,.5)} color="#e8423a"/>
      <Puff x={G.x} y={400} k={k(3.2,.5)} s={.8} color="#fff4d6"/>
      <Puff x={430} y={400} k={k(6.15,.6)} s={1.1} color="#fff4d6"/>
      {t>3.4&&t<5.85&&seq(5).map(i=>{const p=(phi+14+i*9)*R;return <circle key={i} cx={C.x+(RR+20)*cos(p)} cy={C.y+(RR+20)*sin(p)} r={14-2*i} fill="#fff" stroke="#c9d3ef" strokeWidth="3" opacity={.8-.12*i}/>})}
      {pr>0&&pr<1&&(()=>{const [x,y]=toss(pr,[hx,hy+40],[pawOf(M,1)[0],pawOf(M,1)[1]-10],100);return <At x={x} y={y}><g transform={`rotate(${t*900})`}><ellipse rx="40" ry="7" fill="#d9e4ef" stroke={ink} strokeWidth="4"/><circle r="9" fill="#e8423a" stroke={ink} strokeWidth="4"/></g></At>})()}
      {t>=7.5&&<At x={pawOf(M,1)[0]} y={pawOf(M,1)[1]-10} r={t*300} s={.8}><ellipse rx="40" ry="7" fill="#d9e4ef" stroke={ink} strokeWidth="4"/><circle r="9" fill="#e8423a" stroke={ink} strokeWidth="4"/></At>}
    </>}
  }
  case 'fly:蟲':{
    // 一口氣吃三隻飛蟲 → 眼睛變成蒼蠅眼、背上長翅膀、兩手搓搓 → 嗡嗡亂飛 → 撞到樹，扁扁滑下來 → 打嗝，三隻飛走
    const path:[number,number,number][]=[[3.4,470,405],[3.65,540,320],[3.9,400,300],[4.15,560,290],[4.4,380,300],[4.65,520,295],[4.95,TREE_X-104,300]]
    const G=track(t,{...T0},[
      [0,{}],[.4,{hr:-16,look:-6,lookY:-10}],[.8,{hr:14,look:6,lookY:-8}],[1.2,{hr:-10,lookY:-12}],[1.6,{hr:0,lookY:-6,sq:.92}],
      [1.95,{jaw:1,hs:1.1,hr:-14,hy:-14,sq:1.06}],[2.05,{jaw:0}],[2.15,{jaw:1,hr:14}],[2.25,{jaw:0}],[2.35,{jaw:1,hr:0,hy:-20}],[2.45,{jaw:0,hy:0,hs:1,sq:1,lean:0}],
      [2.8,{feye:1,sq:.94}],[3.0,{fly:1,aL:150,eL:110,aR:150,eR:110,sq:1}],
      [3.35,{y:405}],
      [4.95,{x:TREE_X-104,y:300,r:20,s:.84}],[5.02,{sq:.5,hr:0,r:0,hs:1.2,lL:50,lR:50,kL:0,kR:0,aL:150,aR:150,eL:0,eR:0}],
      [5.3,{y:318,sq:.56,hr:8}],[5.55,{y:345,sq:.64,hr:-8,aL:120,aR:120}],[5.8,{y:372,sq:.74,hr:6,hs:1.1}],[6.1,{x:TREE_X-150,y:405,r:-80,sq:.8,hs:1}],[6.3,{r:-90}],
      [6.9,{r:-90,feye:0,fly:0}],[7.3,{r:0,x:560,sq:1,aL:14,eL:-12,aR:14,eR:-12}],[7.5,{x:510,y:380,sq:1.08,aL:60,eL:-40,aR:60,eR:-40}],[7.65,{y:405,sq:.88}],[7.82,{x:HOME.x,y:385,sq:1.06}],[8,{y:405,sq:1,aL:14,eL:-12,aR:14,eR:-12}]])
    if(t>3.4&&t<4.95){
      let i=0;while(i<path.length-2&&t>path[i+1][0])i++
      const [t0,x0,y0]=path[i],[t1,x1,y1]=path[i+1], u=e(t0,t1-t0)
      G.x=lerp(x0,x1,u)+6*sin(t*60); G.y=lerp(y0,y1,u)+6*cos(t*50); G.r=12*sin(t*9)
    }
    const rub=span(3.0,3.4,.05)
    G.aL+=30*rub*sin(t*40); G.aR-=30*rub*sin(t*40)
    G.belly+=.05*span(2.5,3.0,.1)*sin(t*60)
    const F=gf(t<1.9?'open':t<2.5?'open':t<4.95?'grin':t<5.8?'o':t<6.9?'open':'frown',t<2.5?'cross':t>=5.0&&t<5.8?'squeeze':t>=6.1&&t<7.3?'dizzy':'open')
    const M=track(t,{...Mt},[
      [0,{}],[.3,{aR:60,eR:10,r:0,aL:30}],[.6,{aL:150,eL:20}],[1.0,{hop:20,aR:160}],[1.25,{hop:0}],
      [2.0,{aL:20,aR:20}],[3.5,{sq:.7,hop:0}],[3.9,{sq:1}],[4.2,{sq:.7}],[4.6,{sq:1,aL:150,aR:150,hop:20}],[4.85,{hop:0}],
      [5.05,{aL:110,eL:100,aR:110,eR:100}],[5.8,{}],[6.1,{hop:30}],[6.3,{hop:0}],[6.6,{aL:150,eL:40,aR:150,eR:40}],[7.2,{aL:20,aR:20,eL:0,eR:0}],[8,{}]])
    const MF=mf(t<1.3?'grin':t<3.4?'o':t<5.0?'shock':t<6.1?'laugh':'laugh',t<3.4?'open':t<5.0?'wide':'happy')
    const [mx,my]=mouthOf(G)
    const [hx,hy]=headOf(G)
    const spots:[number,number][]=[[360,170],[468,150],[560,190]]
    const flies=[0,1,2].map(i=>{
      const eat=1.95+i*.2
      if(t<.5)return [320+i*10,390-30*k(0,.5)] as const
      if(t<1.86){const g=e(.5,1.3);return [lerp(320+i*10,spots[i][0],g)+20*sin(t*9+i),lerp(380,spots[i][1],g)+16*cos(t*11+i)] as const}
      if(t<eat)return [lerp(spots[i][0],mx,k(1.86,eat-1.86)),lerp(spots[i][1],my,k(1.86,eat-1.86))] as const
      return null
    })
    const out=k(6.35,.8)
    return {G,F,M,MF,back:<>
      <At x={320} y={410}><Box open={1}/></At>
    </>,mid:<>
      {flies.map((p,i)=>p&&<At key={i} x={p[0]} y={p[1]} s={1.3} w={i%2?1:-1}><Fly t={t} ph={i}/></At>)}
    </>,front:<>
      {[1.95,2.15,2.35].map((at,i)=><Pop key={i} x={mx} y={my} k={k(at,.3)} color="#9fd2ff"/>)}
      {t>3.0&&t<3.4&&<g>{[0,1].map(i=><path key={i} d={`M${hx-60+i*120} ${hy+70}l${i?16:-16} -8`} stroke={ink} strokeWidth="4"/>)}</g>}
      {t>3.4&&t<4.95&&seq(3).map(i=><path key={i} d={`M${G.x-60-i*24} ${G.y-150+i*8}q-10 -8 -20 0`} stroke={ink} strokeWidth="4" fill="none"/>)}
      <Pop x={TREE_X-80} y={220} k={k(4.95,.5)} color="#fff36b"/>
      {t>5.0&&t<6.1&&seq(3).map(i=><Spark key={i} x={G.x+50*cos(t*7+i*2.1)} y={G.y-200+20*sin(t*7+i*2.1)} s={.7} r={t*200}/>)}
      {/* 撞了樹，樹葉整把掉下來蓋在頭上 */}
      {t>5.2&&t<6.4&&seq(9).map(i=>{const g=clamp((t-5.2-i*.05)/.55), [hx2,hy2]=headOf(G)
        return <ellipse key={'lf'+i} cx={lerp(TREE_X-60+((i*37)%90)-45,hx2+((i*23)%70)-35,g)+10*sin(t*8+i)} cy={lerp(140,hy2-50+(i%3)*8,g)} rx="13" ry="7" fill={i%2?'#4fae63':'#3f9a5c'} stroke="#2d7a4a" strokeWidth="3" transform={`rotate(${i*40+t*90*(1-g)} ${lerp(TREE_X-60,hx2,g)} ${lerp(140,hy2-50,g)})`}/>})}
      <Puff x={TREE_X-120} y={400} k={k(6.1,.6)} s={1} color="#fff4d6"/>
      {out>0&&out<1&&[0,1,2].map(i=><At key={i} x={mx+(60+240*out)*cos(i*1.3-2)} y={my-40-200*out+30*sin(t*20+i)} s={1.2}><Fly t={t} ph={i}/></At>)}
    </>}
  }
  default:return sceneD(page,c,t)
  }
}

function sceneD(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const N1={...W0,belly:1.14,hatAt:1}
  switch(page+(c?':'+c:'')){
  case 'throat':{
    // 卡在脖子：指給大家看 → 用力往上頂三下 → 老鼠爬上去推 → 跳兩下 → 垂頭喪氣
    const G=track(t,{...N1,aL:120,eL:100,aR:120,eR:100},[
      [0,{}],[.3,{aL:110,aR:110,lookY:10,hr:8}],[.6,{aL:125,aR:125}],
      [.9,{lean:12,hy:-30,hs:1.06,jaw:.9,sq:1.1,hatAt:1.25,aL:30,eL:-20,aR:30,eR:-20,lookY:-10,hr:0}],[1.15,{lean:0,hy:0,jaw:0,sq:.94,hatAt:1}],
      [1.45,{lean:12,hy:-34,jaw:1,sq:1.12,hatAt:1.3}],[1.7,{lean:0,hy:0,jaw:0,sq:.94,hatAt:1}],[2.0,{lean:14,hy:-40,jaw:1,sq:1.14,hatAt:1.35,hs:1.1}],[2.25,{lean:0,hy:0,jaw:0,sq:.92,hatAt:1,hs:1}],
      [2.6,{sq:1,look:-8,lookY:8,aL:60,eL:-40}],[3.0,{hatAt:1.45,hy:-24,jaw:.6,lookY:-6,hs:1.08}],[3.3,{hatAt:1.5,hy:-30}],[3.55,{hatAt:1,hy:0,jaw:0,hs:1,sq:.9}],
      [3.85,{sq:.86,aL:40,aR:40}],[4.1,{y:320,sq:1.14,aL:160,aR:160,eL:20,eR:20,lL:20,lR:20,kL:-40,kR:-40,hatAt:.85}],[4.35,{y:405,sq:.84,lL:4,lR:4,kL:-4,kR:-4,hatAt:1.1}],
      [4.6,{y:310,sq:1.14,hatAt:.85,lL:20,lR:20,kL:-40,kR:-40}],[4.85,{y:405,sq:.84,hatAt:1.1,lL:4,lR:4,kL:-4,kR:-4}],[5.05,{sq:1,hatAt:1}],
      [5.4,{lean:-6,hy:14,earL:40,earR:40,aL:14,eL:-12,aR:14,eR:-12,lookY:10,hr:-10}],[5.8,{hr:10}],[6.2,{hr:0,hy:6,lookY:0,look:-6}]])
    const F=gf(t<.6?'o':t<2.3?(G.jaw>.4?'open':'frown'):t<3.55?'tight':t<5.1?'grin':'frown',t<.6?'wide':t<2.3?'squeeze':t<3.55?'wide':t<5.1?'squeeze':'open')
    const [nx,ny]=gpt(G,0,goatGeo(G).neckY+10)
    const climb=t<2.4?0:t<3.0?e(2.4,.6):t<3.55?1:1-e(3.55,.5)
    const M=track(t,{...M0,hat:0,aR:110,eR:0},[[0,{}],[.5,{x:300,run:1}],[.8,{run:0,aR:150,eR:40}],[1.5,{hop:20}],[1.7,{hop:0}],[2.0,{hop:20}],[2.2,{hop:0}],[2.4,{x:330}],
      [4.05,{x:330,r:0}],[4.3,{x:300,hop:40,r:-30,sq:1}],[4.6,{hop:0,r:-80,x:260}],[5.0,{r:-90}],[5.6,{r:0,x:230}],[5.9,{hop:30,aR:170,eR:0,aL:20}],[6.2,{hop:0,x:225}]])
    if(climb>0){const [bx,by]=bellyOf(G);M.x=lerp(330,nx-30,climb);M.y=lerp(410,ny+70,climb)-30*sin(climb*PI);M.aL=150;M.aR=150;M.eL=10;M.eR=10;M.r=8*sin(t*20)*(t>3.0&&t<3.55?1:0);void bx;void by}
    const MF=mf(t<2.4?'o':t<3.55?'strain':t<4.6?'shock':t<5.6?'frown':'grin',t<2.4?'wide':t<3.55?'squeeze':t<5.6?'dizzy':'happy')
    return {G,F,M,MF,mouseFront:true,front:<>
      {[.9,1.45,2.0].map((at,i)=><Puff key={i} x={mouthOf(G)[0]+20} y={mouthOf(G)[1]-10} k={k(at,.4)} s={.35}/>)}
      <Puff x={HOME.x} y={400} k={k(4.35,.5)} s={.8} color="#fff4d6"/>
      <Puff x={HOME.x} y={400} k={k(4.85,.5)} s={.8} color="#fff4d6"/>
    </>}
  }
  case 'tickle':{
    const G=track(t,{...N1,hr:0,hy:6,look:-6,earL:20,earR:20},[
      [0,{}],[.4,{hy:0,earL:0,earR:0}],[1.0,{lookY:12,look:-4,hr:10,aL:110,eL:-150,aR:110,eR:-150}],[1.6,{aL:150,eL:60,aR:14,eR:-12,lookY:4,look:-8,hr:-8}],
      [2.2,{aL:110,eL:-150,aR:110,eR:-150,lookY:14,hr:12,lean:8,lR:50,kR:-30}],[2.6,{lean:0,lR:4,kR:-4}],
      [3.0,{jaw:1,hs:1.12,hy:-10,sq:1.08,aL:150,eL:40,aR:150,eR:40,hr:-6}],[3.5,{jaw:.2,hs:1,hy:0,sq:1,aL:110,eL:-150,aR:110,eR:-150,hr:0}],
      [4.0,{look:8,hr:14,lookY:-8}],[4.4,{look:-8,hr:-10,lookY:4}],[4.9,{lookY:-6,look:-6,hr:-10,lean:-10,drool:1,jaw:.4}],[5.4,{lean:-16,hy:-10}],[6.2,{lean:-14,hy:-6,jaw:.5}]])
    const F=gf(t<2.9?'flat':t<3.5?'open':t<3.9?'flat':t<4.9?'o':'open',t<2.9?'half':t<3.5?'shut':t<4.9?'open':'wide')
    const M=track(t,{...M0,hat:0,x:225,aR:170,eR:0,aL:20},[
      [0,{}],[.3,{aR:-30,eR:-20}],[.6,{aR:150,eR:30,x:330}],[1.4,{x:350,hop:60,aR:120}],[1.6,{hop:70}],[2.0,{hop:0,x:330,sq:.8}],[2.6,{x:320,sq:1}],
      [2.8,{x:260,aL:170,aR:170,eL:120,eR:120,hop:20}],[3.0,{hop:0,r:-14}],[3.2,{hop:20,r:14}],[3.4,{hop:0,r:-14}],[3.6,{r:0,aL:20,aR:20,eL:0,eR:0,sq:.8,flat:.15}],
      [4.0,{sq:1,flat:0}],[4.2,{r:-30}],[4.4,{r:0,hop:20}],[4.6,{hop:0,aR:150,eR:40,aL:20}],[5.2,{x:240,aR:140,eR:60}],[6.2,{x:235,aR:130,eR:60}]])
    if(t>.6&&t<2.6){M.aR+=40*sin(t*30)}
    const MF=mf(t<2.7?'grin':t<3.6?'laugh':t<4.2?'frown':t<4.6?'shock':'grin',t<2.7?'happy':t<3.6?'squeeze':t<4.6?'open':'happy')
    const [px,py]=pawOf(M,1)
    const bIn=e(3.6,.8)
    const [bx0,by0]=[700,140]
    const bfx=t<4.4?lerp(bx0,px+10,bIn)+30*sin(t*5)*(1-bIn):px+6, bfy=t<4.4?lerp(by0,py-36,bIn)+20*sin(t*7)*(1-bIn):py-36+4*sin(t*9)
    const ballK=e(3.9,.5)
    const ballX=lerp(-50,160,ballK), ballY=378-60*a(3.9,.35)-30*a(4.25,.3)
    return {G,F,M,MF,mouseFront:true,mid:<>
      {t<3.5&&<At x={px+4} y={py-10} r={-30} s={.9}><Feather t={t}/></At>}
      <At x={bfx} y={bfy} s={1.1}><Butterfly t={t} flap={t>4.4?.5:1}/></At>
      {t>3.9&&<At x={ballX} y={ballY} r={ballX*3} s={1}><Ball/></At>}
    </>,front:<>
      {t>3.0&&t<3.5&&<path d={`M${headOf(G)[0]+70} ${headOf(G)[1]-30}q20 -20 40 0`} stroke={ink} strokeWidth="5" fill="none"/>}
    </>}
  }
  default:return sceneE(page,c,t)
  }
}

function sceneE(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const N1={...W0,belly:1.14,hatAt:1,lean:-14,hy:-6,jaw:.5,look:-6,lookY:-6,hr:-10,drool:1}
  const Mb={...M0,hat:0,x:235,aR:130,eR:60}
  switch(page+(c?':'+c:'')){
  case 'laugh:蝶':{
    const G=track(t,{...N1},[
      [0,{}],[.5,{hr:-16,look:-8}],[1.0,{hr:6,look:4,lookY:-10,lean:-6}],[1.4,{hr:-6,look:-2}],[1.7,{lean:-10,sq:.9,jaw:.3}],
      [1.95,{jaw:.6,lean:-12}],[2.15,{jaw:1,hs:1.1,hy:-14,sq:1.08,lean:-14}],[2.3,{jaw:0,hs:1,hy:0,sq:1,lean:0,drool:0,hr:0}],
      [2.45,{belly:1.2,sq:.96}],[2.6,{belly:1.12}],[2.8,{belly:1.22,hs:1.04}],[3.0,{belly:1.14,blush:1}],
      [3.3,{jaw:1,hr:-16,hy:-14,lean:-10}],[3.6,{r:-80,x:450,y:396,lL:60,lR:60,kL:-30,kR:-30,aL:150,aR:150,eL:30,eR:30,hatAt:1.2}],
      [4.0,{r:-100,hatAt:1.35}],[4.4,{r:-70,hatAt:1.5}],[4.8,{r:-100,hatAt:1.7}],[5.1,{r:-85,hatAt:2,jaw:0}],
      [5.5,{r:-85}],[5.9,{r:-30,x:460,y:400,lL:20,lR:20,kL:-20,kR:-20}],[6.3,{r:0,y:405,x:HOME.x,lL:4,lR:4,kL:-4,kR:-4,aL:40,aR:40,eL:-20,eR:-20}],
      [6.55,{hy:-10,sq:1.06}],[6.75,{hy:0,sq:.96}],[7.2,{aL:120,eL:110,aR:120,eR:110,lookY:6,hr:6}],[7.4,{hr:-24,hs:1.08,sq:1.06,y:390}],[7.6,{hr:22,y:405,sq:.94}],[7.8,{hr:-18,y:392,sq:1.04}],[8,{hr:0,hs:1,y:405,sq:1,aL:110,aR:110}]])
    if(t>3.6&&t<5.1){G.lL+=40*sin(t*16);G.lR-=40*sin(t*16);G.hy+=8*sin(t*24)}
    const F=gf(t<2.3?'open':t<3.3?'tight':t<5.1?'laugh':'smile',t<2.3?'cross':t<3.3?'squeeze':t<5.1?'happy':t<6.6?'wide':'open')
    const M=track(t,{...Mb},[
      [0,{}],[.3,{aR:170,eR:0,hop:10}],[.6,{hop:0}],[1.7,{aR:30,eR:0}],[3.6,{aL:20,eL:0}],[3.9,{hop:30,aL:150,aR:150,eL:20,eR:20}],[4.15,{hop:0}],[4.4,{hop:30}],[4.65,{hop:0}],
      [5.2,{x:260,aL:20,aR:20}],[6.4,{aL:120,eL:-150,aR:120,eR:-150}],[6.6,{aL:100,eL:-100,aR:100,eR:-100}],[6.8,{aL:120,eL:-150,aR:120,eR:-150}],[7.0,{aL:100,eL:-100,aR:100,eR:-100}],
      [7.3,{x:225,aR:110,eR:0,aL:20}],[8,{}]])
    const MF=mf(t<3.6?'grin':t<5.1?'laugh':t<6.3?'o':'grin',t<3.6?'open':t<5.1?'happy':t<6.3?'wide':'happy')
    const [px,py]=pawOf(Mb,1)
    const [mx,my]=mouthOf(G)
    const tgt:[number,number]=[400,200]
    let bx:number,by:number
    if(t<1.86){const g=e(.2,1.6);bx=lerp(px+6,tgt[0],g)+40*sin(g*PI*2);by=lerp(py-36,tgt[1],g)-50*sin(g*PI)}
    else if(t<2.15){const g=k(1.97,.18);bx=lerp(tgt[0],mx,g);by=lerp(tgt[1],my,g)}
    else{bx=-999;by=0}
    const [bellyX,bellyY]=bellyOf(G)
    const out=k(5.95,1.2)
    const [hx,hy]=headOf(G)
    return {G,F,M,MF,mid:<>
      {bx>-900&&<At x={bx} y={by} s={1.1}><Butterfly t={t}/></At>}
    </>,front:<>
      <Pop x={mx} y={my} k={k(2.15,.35)} color="#ffb35c"/>
      {t>2.2&&t<5.2&&<At x={bellyX+30*sin(t*5)} y={bellyY+20*cos(t*6)} s={.7} r={G.r}><g opacity={.7}><Butterfly t={t}/></g></At>}
      {t>3.6&&t<5.1&&seq(2).map(i=><Puff key={i} x={hx+(i?60:-60)} y={hy-30} k={((t-3.6)*1.6+i*.5)%1} s={.3}/>)}
      {t>3.6&&t<5.1&&[0,1].map(i=><ellipse key={'t'+i} cx={hx+(i?44:-44)+((t*120)%30)*(i?1:-1)} cy={hy-10+((t*90)%30)} rx="6" ry="9" fill="#7fd6ff" stroke={ink} strokeWidth="3"/>)}
      <Pop x={mx} y={my} k={k(5.1,.4)} color="#c9b3ff"/>
      {out>0&&out<1&&<At x={hx+20+260*out} y={hy-10-180*out+30*sin(out*12)} s={1.1}><Butterfly t={t}/></At>}
    </>}
  }
  case 'laugh:球':{
    const G=track(t,{...N1},[
      [0,{}],[.5,{hr:-12,look:-8,lookY:4}],[1.0,{hr:6,lookY:-4}],[1.5,{hr:-6,lookY:-10,sq:.9}],
      [1.95,{jaw:.7,lean:-6,lookY:-12}],[2.15,{jaw:1,hs:1.1,hy:-20,sq:1.1,lean:-10,y:380}],[2.3,{jaw:0,hs:1,hy:0,sq:1,lean:0,drool:0,hr:0,y:405}],
      [2.5,{belly:1.4,sq:.96}],[2.9,{belly:1.6}],[3.3,{ball:1,belly:1,hatAt:1}],
      [3.6,{y:405,sq:.7}],[4.0,{y:330,sq:1.15,x:520}],[4.35,{y:405,sq:.7,x:550}],[4.75,{y:330,sq:1.15,x:430}],[5.1,{y:405,sq:.7,x:340}],[5.5,{y:335,sq:1.15,x:440}],[5.85,{y:405,sq:.8,x:HOME.x}],
      [6.1,{sq:1.1,ball:.5,jaw:1}],[6.4,{ball:0,belly:1.14,jaw:0,sq:1,y:405}],[6.6,{sq:.9}],[6.8,{sq:1.04}],
      [7.2,{aL:120,eL:110,aR:120,eR:110,lookY:8,hr:8}],[7.4,{y:380,sq:1.08,hr:-10}],[7.58,{y:405,sq:.9}],[7.78,{y:384,sq:1.06,hr:10}],[8,{y:405,sq:1,hr:0}]])
    if(t>3.3&&t<6.0){G.r=(G.x-HOME.x)*.6}
    const F=gf(t<2.3?'open':t<2.9?'o':t<5.9?'grin':t<6.3?'open':'o',t<2.3?'open':t<3.3?'wide':t<5.9?'happy':t<6.5?'squeeze':'wide')
    const M=track(t,{...Mb,aR:20,eR:0},[
      [0,{}],[.3,{lR:-40,x:240}],[.55,{lR:60,r:-10}],[.8,{lR:0,r:0}],[1.5,{aL:150,aR:150,hop:20}],[1.75,{hop:0}],
      [4.8,{aL:20,aR:20}],[5.0,{sq:.4,flat:.4,x:300}],[5.4,{sq:1,flat:0}],[6.1,{x:240}],[6.6,{sq:.7}],[6.8,{sq:1}],[7.3,{x:225}],[8,{}]])
    const MF=mf(t<1.5?'grin':t<3.3?'o':t<4.9?'laugh':t<5.4?'shock':t<6.6?'o':t<6.9?'shock':'grin',t<3.3?'open':t<4.9?'happy':t<5.4?'squeeze':t<6.6?'dizzy':'open')
    const [mx,my]=mouthOf(G)
    const kick=k(.55,1.3)
    const ballP=t<.55?[300,378] as const:t<1.86?toss(kick,[300,378],[400,215],120):t<2.15?[lerp(400,mx,k(1.86,.29)),lerp(215,my,k(1.86,.29)**2)] as const:null
    const spit=k(6.1,.9)
    const sp=spit>0&&spit<1?toss(spit,[mx,my],[260,330],140):null
    return {G,F,M,MF,zoom:1-.25*span(3.3,6.0,.35),mid:<>
      {ballP&&<At x={ballP[0]} y={ballP[1]} r={t*400}><Ball/></At>}
      {sp&&<At x={sp[0]} y={sp[1]} r={t*500}><Ball/></At>}
      {t>=7.0&&<At x={240+60*k(7.0,1)} y={385-40*a(7.0,.5)} r={t*300}><Ball/></At>}
    </>,front:<>
      {[3.6,4.35,5.1,5.85].map((at,i)=><Puff key={i} x={[HOME.x,600,320,HOME.x][i]} y={400} k={k(at,.5)} s={.9} color="#fff4d6"/>)}
      <Pop x={mx} y={my} k={k(2.15,.35)} color="#fff"/>
    </>}
  }
  default:return sceneF(page,c,t)
  }
}

function sceneF(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const S={...W0,belly:1.14,hatAt:2,aL:110,eL:110,aR:110,eR:110}
  switch(page+(c?':'+c:'')){
  case 'mouth':{
    // 前半：帽子卡在嘴裡、鼓臉想吞；老鼠跑過來跳起抓住帽頂
    // 後半拔河，每 0.75 秒換一招：往後拉（脖子像橡皮筋拉長）→ 彈回去把老鼠甩起來繞半圈 → 老鼠腳蹬在山羊肚子上再拉
    const G=track(t,{...S},[
      [0,{}],[.4,{aL:40,eL:-20,aR:40,eR:-20,hr:-10,hy:-16,hs:1.08,sq:1.06}],[.8,{hs:1.16,hy:-22}],[1.1,{hs:1.12,hy:-10}],
      [1.3,{lean:-12,hy:-6}],[1.5,{lean:20,hy:12,stretch:.5,sq:.9}],[1.7,{lean:0,hy:0,stretch:0,sq:1,hs:1.06}],
      [2.0,{aL:130,eL:120,aR:130,eR:120}],[2.3,{aL:120,eL:100,aR:120,eR:100,hs:1.02,stretch:.3}],[2.5,{aL:130,eL:120,aR:130,eR:120,stretch:0}],[2.8,{aL:120,eL:100,aR:120,eR:100,stretch:.3}],[3.0,{aL:40,eL:-20,aR:40,eR:-20,stretch:0}],
      [3.6,{look:-8,lookY:6,hr:-8}],[3.95,{lean:-6,hr:-10}],
      [4.55,{lean:-30,neck:70,stretch:.9,hr:-24,sq:.92,lL:-20,kL:-10,aL:60,eL:-40,aR:150,eR:40}],
      [4.7,{lean:14,neck:-10,stretch:.2,hr:18,sq:1.1,lL:4,kL:-4,aL:40,eL:-20,aR:40,eR:-20}],[4.9,{lean:-6,neck:16,hr:-8,sq:.96}],[5.1,{lean:4,neck:0,hr:4,sq:1.02,stretch:.3}],[5.3,{lean:-4,hr:-6,sq:1}],
      [5.75,{lean:-22,neck:50,stretch:1.1,hr:-14,sq:.92,lR:24,kR:-20,aL:60,eL:-40,aR:150,eR:40}],[6.0,{lean:8,neck:6,stretch:.5,hr:10,sq:1.06}],
      [6.2,{lean:-20,neck:40,stretch:1.3,hr:-14,sq:.92}]])
    if(t>5.3)G.x+=3*sin(t*50)*span(5.5,6.2,.2)
    const F=gf('smile',t<1.3?'wide':t<1.7?'squeeze':t<3.0?'squeeze':t<3.95?'wide':t<4.6?'squeeze':t<5.2?'dizzy':'squeeze')
    const M=track(t,{...M0,hat:0,aR:110,eR:0},[
      [0,{}],[.4,{aL:150,eL:60,aR:150,eR:60}],[.8,{aL:20,eL:0,aR:20,eR:0}],[1.6,{hop:20,r:-10}],[1.85,{hop:0,r:0}],
      [3.0,{x:300,run:1}],[3.5,{x:340,run:0,sq:.86}],[3.8,{hop:50,sq:1.1,aL:170,aR:170,eL:0,eR:0}]])
    const [mx,my]=mouthOf(G)
    const tip=hatTipOf(G)
    let Mr=M
    if(t>3.95){
      M.hop=0;M.run=0;M.sq=1
      if(t<4.6){
        // 一：站在地上往後拉
        const g=k(3.95,.25);M.x=lerp(340,tip[0]-74,g)-6*sin(t*20);M.y=410;M.r=-24*g;M.lL=-40+20*sin(t*16);M.lR=-70-20*sin(t*16)
        Mr=reachTo(M,tip,g)
      }else if(t<5.35){
        // 二：彈回去，老鼠抓著帽頂被甩起來繞半圈（左邊 → 頭頂上 → 回到左下）
        const u=e(4.6,.75), th=(195+150*sin(u*PI)-60*u)*R
        Mr=hangFrom(M,tip,th,98);Mr.lL=-60*sin(u*PI);Mr.lR=60*sin(u*PI)
      }else{
        // 三：腳蹬在山羊肚子上，整隻往後倒著拉，越拉越用力
        const [bx,by]=bellyOf(G), foot:[number,number]=[bx-48,by-6]
        const th=Math.atan2(foot[1]-tip[1],foot[0]-tip[0])
        Mr=hangFrom(M,tip,th,Math.hypot(foot[0]-tip[0],foot[1]-tip[1]));Mr.lL=-70;Mr.lR=-50;Mr.r+=3*sin(t*45)*span(5.6,6.2,.2)
        Mr=reachTo(Mr,tip)
      }
    }
    const MF=mf(t<1.5?'o':t<1.9?'laugh':t<3.8?'grin':t<4.6?'strain':t<5.35?'shock':'strain',t<3.8?'open':t<4.6?'squeeze':t<5.35?'wide':'squeeze')
    return {G,F,M:Mr,MF,mouseFront:true,front:<>
      <Puff x={mx+50} y={my} k={k(1.5,.5)} s={.4}/>
      <Pop x={tip[0]} y={tip[1]} k={k(4.6,.35)} color="#fff36b"/>
      {t>4.65&&t<5.3&&seq(4).map(i=>{const g=clamp((t-4.65)*1.6-i*.08);const p=hangFrom(M,tip,(195+150*sin(g*PI)-60*g)*R,98);return <circle key={i} cx={p.x} cy={p.y-50} r={9-i*2} fill="#fff" stroke="#c9d3ef" strokeWidth="3" opacity={.8-.15*i}/>})}
      {t>5.35&&<Puff x={bellyOf(G)[0]-40} y={bellyOf(G)[1]} k={k(5.35,.4)} s={.35} color="#fff4d6"/>}
    </>}
  }
  case 'pull':{
    // 0～0.75 拉到最長、整隻發抖 → 0.75 啪！帽子彈回嘴裡，老鼠彈飛翻兩圈落地（站好）
    // → 頭昏 → 用力甩頭跳起來 → 跑出去拖盤子進來 → 星、冰、電一個一個蹦出來，山羊各有反應
    const G=track(t,{...S,lean:-20,neck:40,stretch:1.3,hr:-14,sq:.92,lR:24,kR:-20,aL:60,eL:-40,aR:150,eR:40},[
      [0,{}],[.45,{lean:-28,neck:80,stretch:1.7,hr:-22,sq:.86}],
      [.58,{lean:16,neck:-14,stretch:0,hr:20,hy:-16,sq:1.14,lR:4,kR:-4,aL:40,eL:-20,aR:40,eR:-20}],[.78,{lean:-8,neck:10,hr:-12,hy:6,sq:.94}],[.98,{lean:4,neck:0,hr:6,hy:-4,sq:1.02}],[1.2,{lean:0,hy:0,hr:0,sq:1}],
      [1.6,{look:-9,lookY:4,hr:-8}],[2.1,{hr:8,look:-6}],[2.4,{hr:0,look:-9}],
      [2.6,{y:384,sq:1.08,hy:-18,hs:1.14}],[2.8,{y:405,sq:.9,hy:0}],[3.0,{y:386,sq:1.08,hy:-16,hs:1.14}],[3.2,{y:405,sq:.92,hy:0,hs:1.06}],[3.35,{lean:-8,hr:-6,sq:1}],
      [3.6,{y:380,sq:1.1,hs:1.14,earL:-40,earR:-40}],[3.8,{y:405,sq:.94}],[4.1,{sq:1,hs:1.06,earL:0,earR:0}],
      [4.35,{frost:.55,sq:.86,aL:60,eL:-130,aR:60,eR:-130}],[4.8,{frost:0,sq:1,aL:40,eL:-20,aR:40,eR:-20}],
      [5.1,{fluff:.35,earL:-70,earR:-70,sq:1.08,hs:1.12}],[5.6,{fluff:0,earL:0,earR:0,sq:1}],
      [5.85,{lean:-14,hr:0,look:-9,lookY:-4,hs:1.1}],[6.2,{}]])
    if(t<.5)G.x+=6*sin(t*55)
    if(t>4.35&&t<4.8)G.x+=5*sin(t*70)
    const F=gf('smile',t<.5?'squeeze':t<1.3?'dizzy':t>2.5&&t<3.25?'squeeze':t<3.6?'open':t<4.1?'wide':t<4.35?'open':t<4.8?'squeeze':t<5.6?'wide':'open')
    const tip=hatTipOf(G)
    // 老鼠：拉 → 飛 → 落地站好 → 頭昏 → 甩頭跳起 → 跑出去 → 拖著盤子跑回來
    const M=track(t,{...M0,hat:0},[
      [0,{}],[1.1,{x:150,sq:.72,aL:150,aR:150,eL:20,eR:20}],[1.3,{sq:1}],
      [1.75,{hr:-16}],[1.85,{hr:20,hop:16}],[1.95,{hr:-24,hop:30,sq:1.08}],[2.05,{hr:16,hop:36}],[2.2,{hr:0,hop:0,sq:.9,aR:160,eR:0,aL:160,eL:0}],[2.3,{sq:1,aL:20,aR:20}],
      [2.35,{w:-1,run:1}],[2.7,{x:-50,w:-1,run:1}],[2.75,{w:1}],[3.5,{x:225,run:1,aL:-40,eL:-20,aR:40,eR:0}],[3.6,{run:0,sq:.88}],[3.75,{sq:1,aR:150,eR:20,aL:20,eL:0}],
      [4.1,{aR:20,eR:0,aL:150,eL:20,hop:14}],[4.25,{hop:0}],[4.35,{aR:150,eR:20,aL:20}],[4.85,{aR:20,aL:150,hop:14}],[5.0,{hop:0}],[5.1,{aR:150,eR:20,aL:20,eL:0}],
      [5.6,{hop:18,aL:150,eL:20}],[5.8,{hop:0}],[6.2,{aR:150,eR:20,aL:150,eL:20,x:225}]])
    let Mr=M
    if(t<.5){
      const [bx,by]=bellyOf(G), foot:[number,number]=[bx-48,by-6]
      const th=Math.atan2(foot[1]-tip[1],foot[0]-tip[0])
      Mr=hangFrom(M,tip,th,Math.hypot(foot[0]-tip[0],foot[1]-tip[1]));Mr.lL=-70;Mr.lR=-50;Mr.r+=5*sin(t*45)
      Mr=reachTo(Mr,tip)
    }else if(t<1.1){
      // 彈飛：從肚子前面翻兩圈，落在左邊，落地時剛好站正
      const G0=track(.49,{...S,lean:-20,neck:40,stretch:1.3,hr:-14,sq:.92},[[0,{}],[.45,{lean:-28,neck:80,stretch:1.7,hr:-22,sq:.86}]])
      const [bx,by]=bellyOf(G0), tp=hatTipOf(G0), foot:[number,number]=[bx-48,by-6]
      const r0=Math.atan2(foot[1]-tp[1],foot[0]-tp[0])/R-90
      const g=k(.5,.6), [x,y]=toss(g,foot,[150,410],190)
      Mr={...M,x,y,hop:0,r:lerp(r0,-720,g),aL:150,aR:150,eL:20,eR:20,lL:40*sin(t*20),lR:-40*sin(t*20)}
    }
    const MF=mf(t<.5?'strain':t<1.1?'shock':t<1.75?'o':t<2.3?'strain':t<3.6?'grin':'laugh',t<.5?'squeeze':t<1.1?'wide':t<1.75?'dizzy':t<2.3?'squeeze':'happy')
    if(t>=6.0){MF.face='grin';MF.eyes='open'}
    // 盤子：先被拖進來（在老鼠後面），停在左邊地上
    const trayX=t<2.75?-200:t<3.5?Mr.x-80:145
    const pops=[3.6,4.35,5.1].map(at=>k(at,.75))
    const slots=traySlots(145,402,.9)
    const peaks=[[90,232],[150,206],[205,182]]
    const pop=(i:number,el:ReactNode)=>{const g=pops[i];if(g<=0||g>=1)return null
      const up=clamp(g/.3), down=clamp((g-.62)/.38)
      const x=lerp(lerp(slots[i][0],peaks[i][0],up),slots[i][0],down), y=lerp(lerp(slots[i][1],peaks[i][1],1-(1-up)**2),slots[i][1],down*down)
      return <At key={i} x={x} y={y} s={lerp(lerp(.72,1.7,up),.72,down)} r={14*sin(t*9)*(1-down)}>{el}</At>}
    const eyes=[-1,1].map(sd=>gpt(G,sd*23,4,true))
    return {G,F,M:Mr,MF,mouseFront:true,mid:<>
      {t>2.75&&<At x={trayX} y={402} s={.9}><Tray t={t} c="" show={pops.map(g=>g>=1?1:0)}/></At>}
      {t>2.75&&t<3.5&&<path d={`M${trayX+70} 392L${pawOf(Mr,-1)[0]} ${pawOf(Mr,-1)[1]}`} stroke="#c98a4e" strokeWidth="5"/>}
    </>,front:<>
      <Pop x={tip[0]} y={tip[1]} k={k(.5,.4)} color="#fff36b"/>
      <Puff x={150} y={400} k={k(1.1,.5)} s={.6} color="#fff4d6"/>
      {t>1.15&&t<1.8&&seq(3).map(i=><Spark key={i} x={150+40*cos(t*7+i*2.1)} y={286+14*sin(t*7+i*2.1)} s={.6} r={t*200}/>)}
      {t>2.35&&t<3.55&&<Puff x={Mr.x-(Mr.w>0?40:-40)} y={400} k={((t-2.35)*3)%1} s={.4} color="#fff4d6"/>}
      {pop(0,<Star r={34} t={t}/>)}{pop(1,<IceCube t={t}/>)}{pop(2,<Bolt t={t}/>)}
      {[3.6,4.35,5.1].map((at,i)=><Pop key={'p'+i} x={peaks[i][0]} y={peaks[i][1]} k={k(at+.1,.4)} color={['#fff36b','#bfeaff','#ffe14d'][i]}/>)}
      {t>3.7&&t<4.3&&eyes.map(([x,y],i)=><At key={'e'+i} x={x} y={y} s={.62+.1*sin(t*20)} r={t*120}><Star r={24} t={t} face={false}/></At>)}
      {t>4.35&&t<4.85&&seq(3).map(i=><path key={'b'+i} d={`M${G.x+(i-1)*70} ${G.y-250}q8 -10 0 -20`} stroke="#7fc6f0" strokeWidth="5" fill="none"/>)}
    </>}
  }
  default:return sceneG(page,c,t)
  }
}

// 三個結局：共用前半（拿起那個東西 → 部件落在它上面 → 丟過去，從嘴角吞下去）
function sceneG(page:string,c:string,t:number):Out{
  const {ease:e,arc:a,k,span}=timing(t)
  const S={...W0,belly:1.14,hatAt:2,aL:40,eL:-20,aR:40,eR:-20,lean:-14,hr:0,look:-9,lookY:-4,hs:1.1,drool:1}
  const pre:Keys<GP>=[[0,{}],[.5,{lean:-18,hr:-8}],[1.0,{lean:-10,hr:6,lookY:-10}],[1.5,{lean:-16,hr:-6,sq:.92}],
    [2.05,{lean:-14,hy:-4,hr:-6}],[2.3,{lean:-22,hy:-10,hr:-14,sq:1.06,drool:0}],[2.5,{lean:0,hy:0,hr:0,sq:1,hs:1}]]
  const Ms={...M0,hat:0,aR:150,eR:20,aL:150,eL:20,x:225}
  const mpre:Keys<MP>=[[0,{}],[.3,{aR:170,eR:0,aL:20,eL:0,hop:20}],[.55,{hop:0}],[.95,{hop:16}],[1.15,{hop:0}],[1.3,{aL:172,eL:0,aR:172,eR:0,r:0,sq:1,reach:2.5}],[1.95,{aL:172,aR:172,reach:2.5}],[2.05,{aR:150,eR:10,aL:40,r:10,sq:1.08,reach:1.4}],[2.4,{r:0,sq:1,aR:60,eR:0,aL:20,reach:1}]]
  const item=(t2:number)=>{
    if(c==='星')return <Star r={40} t={t2}/>
    if(c==='冰')return <IceCube t={t2}/>
    return <Bolt t={t2}/>
  }
  const mouseHat=(land:number)=>(m:MP)=>{m.hat=t>land?1:0;return m}
  let G:GP,F:GF,M:MP,MF:MF
  let front:ReactNode=null, mid:ReactNode=null
  if(c==='星'){
    G=track(t,{...S},[...pre,[2.9,{glow:1,belly:1.2}],[3.2,{hatAt:2,hy:-6,sq:1.06}],[3.45,{hy:-30,hr:-20,sq:1.14,hs:1.08,hatAt:2}],[3.6,{hatIn:0,hy:0,hr:0,sq:.94,hs:1,jaw:1}],
      [3.9,{jaw:.2,aL:150,eL:20,aR:150,eR:20}],[4.4,{y:350,sq:1.04}],[4.8,{y:320,hr:-10,lean:-6,jaw:.6}],[5.0,{jaw:0}],[5.3,{y:300,hr:10,lean:6,jaw:.6}],[5.5,{jaw:0}],
      [5.8,{y:330,hr:-10,lean:-8,jaw:.6}],[6.0,{jaw:0}],[6.4,{y:290,hr:12,lean:10,aL:100,eL:-60,aR:160,eR:40}],[6.9,{y:330,hr:-12,lean:-10,aL:160,eL:40,aR:100,eR:-60}],[7.4,{y:290,hr:10,lean:8,aL:100,eL:-60,aR:160,eR:40}],[8,{y:320,hr:-6,lean:-4}]])
    G.lL=4+30*span(4.2,8,.4)*sin(t*5);G.lR=4-30*span(4.2,8,.4)*sin(t*5)
    F=gf(t<2.3?'open':t<3.45?'tight':t<3.9?'open':G.jaw>.3?'bleat':'grin',t<2.3?'open':t<3.6?'wide':'happy')
    M=mouseHat(4.6)(track(t,{...Ms},[...mpre,[3.6,{aL:20,aR:20,eL:0,eR:0}],[4.4,{x:215,sq:1}],[4.6,{sq:.7,hr:0}],[4.85,{sq:1.05,hop:30,aL:160,aR:160}],[5.1,{hop:0,sq:.9}],
      [5.4,{hop:40,r:-360,sq:1}],[5.8,{hop:0,r:-360}],[6.2,{hop:30,aL:150,aR:60,eL:0,eR:-60}],[6.5,{hop:0}],[6.8,{hop:30,aL:60,aR:150,eL:-60,eR:0}],[7.1,{hop:0}],[7.4,{hop:30,aL:150,aR:60,eL:0,eR:-60}],[7.7,{hop:0}],[8,{hop:16,aL:160,aR:160}]]))
    M.hk=1
    MF=mf(t<2.3?'grin':t<3.6?'o':t<4.6?'shock':'laugh',t<4.6?'open':'happy')
    const [mx,my]=mouthOf(G)
    const hk=k(3.55,1.05)
    const [hx,hy]=mHeadOf(M)
    const hp=toss(hk,[mx,my],[hx+3,hy-30],230)
    mid=<>{hk>0&&hk<1&&<At x={hp[0]} y={hp[1]} r={hk*720} s={.85+.4*sin(hk*PI)}><Hat kind={1} t={t}/></At>}</>
    front=<>
      {hk>0&&hk<1&&seq(6).map(i=>{const g=clamp(hk-.05*(i+1));const p=toss(g,[mx,my],[hx,hy-30],230);return <Spark key={i} x={p[0]} y={p[1]} s={.8-.1*i} r={t*300+i*40}/>})}
      <Pop x={mx} y={my} k={k(3.55,.45)} color="#fff36b"/>
      {[4.8,5.3,5.8,6.4,6.9,7.4].map((at,i)=>{const g=k(at,.8);return g>0&&g<1&&<At key={i} x={mx+(i%2?50:-50)*g+20} y={my-130*g} s={.9-.3*g} r={g*300}><Star r={26} t={t} face={false}/></At>})}
    </>
  }else if(c==='冰'){
    G=track(t,{...S},[...pre,[2.7,{frost:.3}],[2.9,{frost:.6,aL:60,eL:-130,aR:60,eR:-130}],[3.5,{frost:1,ice:.5}],[3.9,{ice:1}],
      [4.0,{x:480}],[4.1,{x:460}],[4.2,{x:482,hy:-4}],[4.3,{x:458}],[4.38,{x:HOME.x,crack:1,hy:-20,sq:1.08,hatAt:2}],[4.5,{hatIn:0,hy:0,sq:1}],[4.9,{crack:1,sq:.94}],
      [5.0,{iceTop:0,hy:0,hs:1}],[5.12,{iceTop:1,hy:-34,hs:1.18,sq:1.1}],[5.35,{hy:0,sq:.94}],
      [5.55,{y:372,lean:10,x:452,sq:1.06}],[5.75,{y:405,sq:.9}],[5.95,{y:372,lean:-10,x:432,sq:1.06}],[6.15,{y:405,sq:.9}],[6.35,{y:372,lean:10,x:452,sq:1.06}],[6.55,{y:405,sq:.9}],
      [6.75,{y:372,lean:-10,x:470,sq:1.06}],[6.95,{y:405,sq:.9}],[7.15,{y:372,lean:10,x:455,sq:1.06}],[7.35,{y:405,sq:.9}],[7.55,{y:374,lean:-8,x:465,sq:1.05}],[7.75,{y:405,sq:.92}],[8,{sq:1,lean:0}]])
    if(t>2.9)G.x+=3*sin(t*60)*(t<4.38?1:.5)
    F=gf(t<2.3?'open':t<2.7?'tight':t<4.38?'chatter':t<4.6?'open':'chatter',t<2.7?'open':t<4.38?'squeeze':t<5.0?'wide':t<5.35?'wide':(t*2)%1<.5?'squeeze':'wide')
    M=mouseHat(5.1)(track(t,{...Ms},[...mpre,[3.6,{aL:20,aR:20,eL:0,eR:0}],[4.6,{x:210}],[5.1,{sq:.72}],[5.3,{sq:1}],[5.6,{x:180,aL:110,eL:110,aR:110,eR:110}],[8,{x:170}]]))
    M.hk=2
    if(t>5.3){M.r=7*sin(t*40);M.hop=t>6.2?10*abs(sin(t*9)):0}
    MF=mf(t<2.3?'grin':t<4.4?'o':t<5.1?'shock':'strain',t<4.4?'open':t<5.3?'wide':'squeeze')
    const [mx,my]=mouthOf(G)
    const hk=k(4.38,.75)
    const [hx,hy]=mHeadOf(M)
    const hp=toss(hk,[mx,my-30],[hx+3,hy-30],170)
    mid=<>{hk>0&&hk<1&&<At x={hp[0]} y={hp[1]} r={hk*540} s={.85}><Hat kind={2} t={t}/></At>}</>
    front=<>
      {seq(8).map(i=>{const g=k(4.38,.7);if(g<=0||g>=1)return null;const ang=(-150+i*15)*R;return <path key={i} d="M0 -12L8 0L0 12L-8 0Z" transform={`translate(${mx+(40+180*g)*cos(ang)} ${my-40+(40+150*g)*sin(ang)+120*g*g}) rotate(${g*400})`} fill="#e8f8ff" stroke="#4ea9dd" strokeWidth="3"/>})}
      <Pop x={mx} y={my-40} k={k(4.38,.45)} color="#bfeaff"/>
      {t>5.2&&<g>{[0,1,2].map(i=><path key={i} d={`M${hx-30+i*30} ${hy+70}l4 ${14+4*sin(t*9+i)}l4 ${-14-4*sin(t*9+i)}Z`} fill="#e8f8ff" stroke="#4ea9dd" strokeWidth="3"/>)}</g>}
      {[5.75,6.15,6.55,6.95,7.35,7.75].map((at,i)=><Puff key={i} x={G.x} y={402} k={k(at,.4)} s={.6} color="#e8f8ff" edge="#9ccbe8"/>)}
      {(()=>{const g=k(5.05,.8);return g>0&&g<1&&sides.map(sd=><At key={'c'+sd} x={HOME.x+sd*(60+150*g)} y={150-120*sin(g*PI)+200*g*g} r={sd*g*400}>
        <path d="M-40 -30L30 -36L44 10L-10 34L-46 8Z" fill="#bfeaff" stroke="#5fb3e6" strokeWidth="6" opacity=".9"/></At>)})()}
      <Pop x={HOME.x} y={150} k={k(5.05,.4)} color="#e8f8ff"/>
    </>
  }else{
    G=track(t,{...S},[...pre,[2.6,{sq:1.06}],[2.9,{xray:1,aL:150,eL:20,aR:150,eR:20,lL:30,lR:30,kL:-20,kR:-20}],[3.6,{xray:1}],[3.7,{xray:0,fluff:1,sq:1.1,hatAt:2}],[3.85,{sq:.94,jaw:1,hatIn:0,hy:-14}],[4.1,{jaw:0,hy:0,sq:1}],
      [4.5,{y:380,sq:1.06,aL:110,eL:40,aR:110,eR:40}],[4.8,{y:405,sq:.9}],[5.1,{y:360,sq:1.08,hr:-10}],[5.4,{y:405,sq:.88}],[5.7,{y:355,sq:1.08,hr:10}],[6.0,{y:405,sq:.88}],[6.3,{y:360,sq:1.08,hr:-10}],[6.6,{y:405,sq:.88}],[6.9,{y:355,sq:1.08,hr:10}],[7.2,{y:405,sq:.9}],[7.5,{y:365,sq:1.06,hr:-6}],[7.8,{y:405,sq:.92}],[8,{sq:1,hr:0}]])
    if(t>2.9&&t<3.7)G.xray=abs(sin(t*20))>.35?1:0
    if(t>2.9&&t<3.7){G.x+=6*sin(t*70)}
    F=gf(t<2.3?'open':t<2.9?'tight':t<3.7?'open':t<4.1?'open':'grin',t<2.9?'open':t<3.7?'wide':'happy')
    if(t>=2.9&&t<3.7)G.jaw=.8
    M=mouseHat(4.65)(track(t,{...Ms},[...mpre,[3.6,{aL:20,aR:20,eL:0,eR:0}],[4.4,{x:215}],[4.65,{sq:.7}],[4.8,{sq:1.12,hop:30,aL:170,aR:170}],[5.0,{hop:0,sq:.9}],[5.2,{hop:24,sq:1.04}],[5.4,{hop:0,sq:1}],
      [5.5,{sq:.8,aL:160,aR:160,eL:40,eR:40}],[5.75,{fur:1,sq:1.1,hop:10,x:165}],[6.0,{hop:56,sq:1.06}],[6.3,{hop:0,sq:.86}],[6.6,{hop:56,sq:1.06}],[6.9,{hop:0,sq:.86}],[7.2,{hop:56,sq:1.06}],[7.5,{hop:0,sq:.86}],[7.8,{hop:56,sq:1.06}],[8,{hop:30,sq:1}]]))
    M.hk=3
    MF=mf(t<2.3?'grin':t<3.7?'shock':t<4.65?'o':t<5.5?'laugh':t<5.8?'shock':'laugh',t<4.65?'wide':t<5.5?'happy':t<5.8?'wide':'happy')
    const [mx,my]=mouthOf(G)
    const hk=k(3.75,.9)
    const [hx,hy]=mHeadOf(M)
    const hp=toss(hk,[mx,my],[hx+3,hy-30],200)
    mid=<>{hk>0&&hk<1&&<At x={hp[0]} y={hp[1]} r={hk*600} s={.85}><Hat kind={3} t={t}/></At>}</>
    front=<>
      {t>2.9&&t<3.75&&seq(5).map(i=>{const ang=(i*72+t*400)*R;return <path key={i} d={`M${G.x+90*cos(ang)} ${G.y-140+110*sin(ang)}l14 -18l-8 0l14 -18`} stroke="#ffe14d" strokeWidth="7" fill="none" strokeLinecap="round"/>})}
      {t>3.7&&seq(4).map(i=>{const ang=(i*90+t*120)*R;return abs(sin(t*14+i))>.4&&<path key={i} d={`M${G.x+150*cos(ang)} ${G.y-150+130*sin(ang)}l12 -14l-6 0l12 -14`} stroke="#ffe14d" strokeWidth="6" fill="none" strokeLinecap="round"/>})}
      <Pop x={G.x} y={G.y-150} k={k(3.65,.5)} color="#ffe14d"/>
      {t>5.45&&t<5.65&&<path d={`M${G.x-110} ${G.y-250}L${(G.x+hx)/2} ${hy-10}L${(G.x+hx)/2+20} ${hy+30}L${hx+10} ${hy+40}`} stroke="#ffe14d" strokeWidth="12" fill="none" strokeLinejoin="round"/>}
      <Pop x={hx} y={hy+30} k={k(5.55,.4)} color="#ffe14d"/>
    </>
  }
  // 共用前半：老鼠舉起來 → 部件落在它上面 → 丟過去
  const [mx,my]=mouthOf(G)
  const thr=k(2.05,.25)
  const held=heldUp(t<.3?M:track(Math.min(2,Math.max(1.3,t)),{...Ms},mpre))
  const ip=t<2.05?(t<1.3?heldUp(track(1.3,{...Ms},mpre)):held):toss(thr,heldUp(track(2,{...Ms},mpre)),[mx+30,my+6],60)
  const tray=t<2.4
  return {G,F,M,MF,mouseFront:true,mid:<>
    {tray&&<At x={145} y={402} s={.9}><Tray t={t} c={t<1.1?'':c}/></At>}
    {mid}
  </>,front:<>
    {thr<1&&t>=1.1&&<At x={ip[0]} y={ip[1]} r={t<2.05?4*sin(t*5):thr*360} s={1.2*clamp((t-1.1)*5)}>{item(t)}</At>}
    <Pop x={mx+30} y={my} k={k(2.3,.35)} color="#fff"/>
    {t>=1.1&&t<1.35&&<Pop x={ip[0]} y={ip[1]} k={k(1.1,.25)} color="#fff36b"/>}
    {front}
  </>}
}

export function GoatEat({page,c,t,pulse,hits}:Shot){
  const s=sceneA(page,c,t)
  const G={...s.G}, F={...s.F}
  // 轉身（w 從 1 到 -1）一格翻過去，不會有紙片那一格；撞扁（w 在 .5～.7）照留
  if(abs(G.w)<.5||abs(G.w)>.7)G.w=G.w<0?-1:1
  s.M={...s.M,w:s.M.w<0?-1:1}
  // 點畫面：跳一下、耳朵甩起來；第三下大叫一聲、嘴裡噴出一朵花
  const big=hits>0&&hits%3===0&&pulse>.01
  G.y-=46*pulse
  G.earL-=50*pulse; G.earR-=50*pulse
  if(big){F.face='bleat';G.jaw=Math.max(G.jaw,1);G.hs*=1+.15*pulse;F.eyes='squeeze'}
  else if(pulse>.3&&hits>0)F.eyes='happy'
  const [mx,my]=mouthOf(G)
  const [hx,hy]=headOf(G)
  const z=s.zoom??1
  return <>
    <rect width="800" height="450" fill="#62c8f7"/>
    <g transform={`translate(${s.zx??400} ${s.zy??430}) scale(${z}) translate(${-(s.zx??400)} ${-(s.zy??430)})`}>
      <Meadow t={t}/>
      {s.back}
      {!s.mouseFront&&<Mouse m={s.M} f={s.MF} t={t}/>}
      {s.mid}
      <Goat g={G} f={F} t={t}/>
      {s.mouseFront&&<Mouse m={s.M} f={s.MF} t={t}/>}
      {s.front}
      {pulse>.01&&!big&&<Spark x={hx+100} y={hy-40-50*pulse} s={1.4*pulse}/>}
      {big&&<At x={mx} y={my-90*(1-pulse)} r={300*(1-pulse)} s={1.2}>{seq(6).map(i=><ellipse key={i} cy="-12" rx="9" ry="14" fill="#ff6fa5" stroke={ink} strokeWidth="3" transform={`rotate(${i*60})`}/>)}<circle r="8" fill="#ffe14d" stroke={ink} strokeWidth="3"/></At>}
      <Pop x={mx} y={my} k={big?1-pulse:0} color="#ffb347"/>
    </g>
  </>
}

export const reels: Reel[] = [{
  id: 'goateat', Scene: GoatEat, hero: '山羊', thirdTap: burp, quickReturn: true,
  // 部件落在要吃的東西上：老鼠舉著的苦瓜、辣椒、星星、冰塊、閃電，飛過來的飛機、三隻飛蟲、蝴蝶、球
  spots: {
    苦: [215, 275], 辣: [203, 235], 星: [230, 282], 冰: [253, 260], 電: [230, 270],
    機: [402, 228], 蟲: [[360, 194], [492, 126], [536, 166]], 蝶: [424, 200], 球: [424, 215],
  },
  // 蟲拆成三個虫，各落在一隻飛蟲上
  pieces: { 蟲: [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11], [12, 13, 14, 15, 16, 17]] },
}]
