import {createContext,useContext,useId,type ReactNode} from 'react'
import {At,PI,Pop,abs,cos,ink,seq,sides,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Bitten} from './PullDoor'
import {Crescent,Crew,Fist,Flame,GROUND as G,Glow,Impact,Ink,Puddle,Slash,Speed,Street,Tile,Water,clamp,mix,poses,shake,stop,track} from './CrewKit'
import {swipe} from '../../anim/shape'
import {cheer} from '../../lib/sfx'

// 《偷字怪來了》：跑、抱、泡都有「包」，偷走旁邊那一半，大家就變成包子。
// 場景只有三個：包子店門口（世界座標 0）、往左走一段的街上（那堆包子，捲動 PILE_AT）、浴室。
// 選字的頁都同一套：完整的字從它的位子飛到隊員手上（腳上、鼻子裡），1 秒出手，1.5 秒打中，字在打中的地方亮一下。

/** 12 棟房子繞一圈，跑過一圈剛好回到包子店 */
const LOOP=1584
/** 那堆包子在世界的哪裡、鏡頭要捲多少它才在畫面中間 */
const PILE=-240, PILE_AT=620
const HIT=1.5
const LAMPS=[-530,-370,-110,125]
const NIGHT='#241a52'

// ── 小工具 ──
const Tap=createContext({pulse:0,hits:0})
/** 點一下畫面，在場的角色都會跳一下（奇數、偶數次往不同邊歪） */
function C({aura=true,flip,...q}:Parameters<typeof Crew>[0]&{aura?:boolean;flip?:number}){
  // flip＝正在翻跟斗、轉到幾度：腳底的位置要重算
  const {pulse,hits}=useContext(Tap),S=q.size??290,p=flip===undefined?q:{...q,...roll(q.x,q.hop??0,S,flip)}
  return <>{aura&&p.who==='inkthief'&&<g fill="#a98bff" transform={`translate(${p.x} ${(p.y??G)-(p.hop??0)-(p.act.pose==='flat'||p.act.pose==='dizzy'?.2:.4)*S})`}><circle r={S*(.45+.012*sin(p.t*3))} opacity=".1"/><circle r={S*(.34+.012*sin(p.t*3+1))} opacity=".14"/></g>}
    <Crew {...p} hop={(p.hop??0)+34*pulse} r={(p.r??0)+(hits%2?8:-8)*pulse}/></>
}
const still=(pose:string)=>({pose,since:9})
/** 輪流換姿勢：每 each 秒換下一個 */
const cycle=(t:number,each:number,list:string[])=>({pose:list[Math.floor(Math.max(0,t)/each)%list.length],since:Math.max(0,t)%each})
/** 角色圖上的一點（0～1）在舞台的哪裡；r 是他歪了幾度（繞著腳底轉） */
const on=(x:number,y:number,size:number,nx:number,ny:number,right=false,r=0):Point=>{const a=r*PI/180,dx=(right?-1:1)*(nx-.5)*size,dy=(ny-.953)*size;return [x+dx*cos(a)-dy*sin(a),y+dx*sin(a)+dy*cos(a)]}
/** 繞著肚子翻跟斗（Crew 是繞腳底轉，直接轉會栽進地裡）：給 deg，算出腳底要放哪裡 */
const roll=(x:number,hop:number,size:number,deg:number)=>{const a=deg*PI/180,R=.43*size;return {x:x-R*sin(a),hop:hop+R*(1-cos(a)),r:deg}}
/** 偷字怪每個姿勢面具的中心：包子要蓋在他頭上就照這個放 */
const MASK:Record<string,Point>={surprised:[.469,.293],scared:[.426,.367],flee:[.328,.469],giggle:[.402,.387],wave:[.457,.32],bow:[.363,.426],dizzy:[.434,.504],throw:[.508,.359]}
const hat=(x:number,y:number,size:number,pose:string,right=false):Point=>{const m=MASK[pose]??[.45,.33];return on(x,y,size,m[0]+.03,m[1]-.03,right)}
const step=(t:number,by=14,speed=13)=>by*abs(sin(t*speed))
/** 落地後一下比一下低的彈跳 */
const bounce=(u:number,high:number,speed=6.5,die=2.1)=>u<=0?0:high*abs(sin(u*speed))*Math.exp(-u*die)
const lerp=(a:Point,b:Point,u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
const allOf=(c:string):'rad'|number[]=>c==='火'?seq(4):c==='包'?seq(5):'rad'

/** 鏡頭：z 倍、看著 (x,y)。會自己夾住，不會照到場景外面 */
function View({z=1,x=400,y=225,q,children}:{z?:number;x?:number;y?:number;q?:string;children:ReactNode}){
  const cx=Math.max(400/z,Math.min(800-400/z,x)),cy=Math.max(225/z,Math.min(450-225/z,y))
  return <g transform={q}><g transform={`translate(400 225) scale(${z}) translate(${-cx} ${-cy})`}>{children}</g></g>
}

// ── 包子 ──
/** 一顆包子：(x,y) 是底。r 是繞著肚子滾，sq 壓扁；eyes 是躲在裡面的金色眼睛睜多開 */
function Bun({x,y=G,size=200,r=0,hop=0,sq=0,name='bun',shadow=true,eyes=0,look=0}:{
  x:number;y?:number;size?:number;r?:number;hop?:number;sq?:number;name?:string;shadow?:boolean;eyes?:number;look?:number}){
  const {pulse}=useContext(Tap),up=hop+20*pulse
  return <>
    {shadow&&<ellipse cx={x} cy={y+2} rx={size*.42*(1-Math.min(.6,up/420))} ry={size*.06} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y-up}) scale(${1+sq} ${1-sq}) translate(0 ${-.42*size}) rotate(${r})`}>
      <image href={`/props/${name}.png`} x={-size/2} y={-.54*size} width={size} height={size}/>
      {eyes>0&&sides.map(d=><g key={d} transform={`translate(${d*.17*size} ${.02*size}) rotate(${d*-10})`}>
        <ellipse rx={.145*size} ry={.115*size*Math.min(1,.25+eyes)} fill="#231640" stroke="#6b4a86" strokeWidth={size*.012}/>
        <path d={`M${-.11*size} 0Q0 ${-.12*size*eyes} ${.11*size} 0Q0 ${.12*size*eyes} ${-.11*size} 0Z`} fill="#ffd21f"/>
        {eyes>.35&&<ellipse cx={look*.045*size} rx={.022*size} ry={.05*size*eyes} fill="#231640"/>}
      </g>)}
    </g>
  </>
}
/** 麵粉炸開：一團一團往外滾的白粉 */
function Flour({x,y,k,s=1,color='#fff8e6'}:{x:number;y:number;k:number;s?:number;color?:string}){
  if(k<=0||k>=1)return null
  const go=Math.sqrt(k)
  return <g fill={color} stroke="#e6cfa8" strokeWidth="3" opacity={Math.min(1,(1-k)*2)}>{seq(13).map(i=>{const a=i*PI*2/13,d=(80+i%3*34)*go*s
    return <circle key={i} cx={x+cos(a)*d*1.25} cy={y+sin(a)*d*.85} r={(20+i%4*9)*s*(1.1-k*.6)}/>})}</g>
}
/** 熱氣：一條一條彎彎往上 */
function Steam({x,y,t,n=3,s=1,o=1}:{x:number;y:number;t:number;n?:number;s?:number;o?:number}){
  return <g fill="#fff" opacity={o}>{seq(n).map(i=>{const u=(t*.55+i/n)%1,cx=x+(i-(n-1)/2)*34*s
    return <path key={i} opacity={.85*sin(PI*u)} d={swipe(seq(9).map(j=>({x:cx+10*s*sin(j*.9+t*3+i),y:y-(70*u+j*9)*s})),13*s,true)}/>})}</g>
}
const Heart=({x,y,s,r=0}:{x:number;y:number;s:number;r?:number})=><At x={x} y={y} s={s} r={r}><path d="M0 26C-52 -8 -34 -46 -12 -36C-4 -33 0 -26 0 -20C0 -26 4 -33 12 -36C34 -46 52 -8 0 26Z" fill="#ff6b86" stroke={ink} strokeWidth="5" strokeLinejoin="round"/></At>
/** 一顆火球（往左飛，尾巴在右邊） */
const Ember=({x,y,s=1,t,r=0}:{x:number;y:number;s?:number;t:number;r?:number})=><At x={x} y={y} s={s*(1+.05*sin(t*19))} r={r}>
  <path d={`M-46 0Q-44 -44 4 -42Q56 -38 ${118+14*sin(t*23)} ${-16+6*sin(t*17)}Q72 -4 ${96+12*sin(t*29)} 18Q46 46 0 42Q-44 40 -46 0Z`} fill="#ff5a1f" stroke="#8d1d12" strokeWidth="6" strokeLinejoin="round"/>
  <path d="M-32 0Q-30 -28 2 -27Q40 -22 66 -4Q36 26 0 27Q-30 26 -32 0Z" fill="#ffb02e"/><circle cx="-8" r="15" fill="#fff2a8"/></At>

// ── 字 ──
/** 部件自己的中心離整個字的中心多遠（字的邊長 1） */
const RAD:Record<string,Point>={跑:[-.221,-.02],跳:[-.223,-.007],抱:[-.233,-.033],泡:[-.245,.015]}
/** 被偷走的那一塊：(x,y) 是部件自己的中心，大小跟它在 size 那麼大的字裡一樣 */
const Part=({c,x,y,size,r=0,sx=1}:{c:string;x:number;y:number;size:number;r?:number;sx?:number})=>size<4?null:
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${sx} ${1/Math.sqrt(sx)})`}><Tile char={c} x={-RAD[c][0]*size} y={-RAD[c][1]*size} size={size} hide="body" bare/></g>
/**
 * 選字的頁開頭：他剛推好的字，從位子上飛進隊員手裡，1 秒跟著招式射出去，1.5 秒打中後在那裡亮一下。
 * path 沒給就直直飛；給了就照它走（鐵拳要繞一圈）。
 */
function WordShot({c,t,slot,hand,target,size=130,path,rise=60}:{c:string;t:number;slot:Point;hand:Point;target:Point;size?:number;path?:(u:number)=>Point;rise?:number}){
  const {ease:e,k,arc:a}=timing(t),hot=allOf(c)
  if(t<.78){const u=e(.32,.46),p=lerp(slot,hand,u);return <><Glow x={p[0]} y={p[1]} r={size*1.05} t={t} k={1-u*.6}/><Tile char={c} x={p[0]} y={p[1]-50*sin(PI*u)} size={mix(size*(1+.16*a(0,.32)),size*.62,u)} r={-360*u} hot={hot}/></>}
  if(t<1)return <Tile char={c} x={hand[0]+4*sin(t*70)} y={hand[1]} size={size*.62} hot={hot}/>
  if(t<HIT){const u=((t-1)/(HIT-1))**1.5,at=path??((v:number)=>lerp(hand,target,v))
    return <>{[.16,.08].map(d=>{const p=at(Math.max(0,u-d));return <g key={d} opacity={.3}><Tile char={c} x={p[0]} y={p[1]} size={size*.8} r={-540*(u-d)} hot={hot} bare/></g>})}
      <Tile char={c} x={at(u)[0]} y={at(u)[1]} size={mix(size*.62,size*1.1,u)} r={-540*u} hot={hot} bare/></>}
  const v=t-HIT;if(v>1.05)return null
  const s=v<.16?mix(.8,1.35,v/.16):v<.3?mix(1.35,1.12,(v-.16)/.14):v<.72?1.12:1.12*(1-k(HIT+.72,.3))
  return s<.05?null:<Tile char={c} x={target[0]} y={mix(target[1]-rise,target[1],k(HIT+.72,.3))} size={size*1.2*s} r={6*sin(t*14)} hot={hot} bare/>
}

// ── 街 ──
const glass=(lit:number)=>`rgb(${mix(38,255,lit)},${mix(32,214,lit)},${mix(74,106,lit)})`
const wrap=(x:number,from=-400)=>(((x-from)%LOOP)+LOOP)%LOOP+from
/** 一整排房子，捲多遠都有；lit 可以照畫面上的 x 給，燈才能一戶一戶亮 */
function Houses({scroll,lit}:{scroll:number;lit:number|((x:number)=>number)}){
  const first=Math.floor((-140-scroll)/132)
  return <>{seq(10).map(n=>{const i=first+n,j=((i%12)+12)%12,x=i*132+scroll,h=128+j*47%74,c=j%4,on=glass(typeof lit==='number'?lit:lit(x+59))
    return <g key={i} stroke="#1d1640" strokeWidth="5" strokeLinejoin="round">
      <rect x={x} y={350-h} width="118" height={h} fill={['#54407f','#3f4a8c','#6a3f78','#38477c'][c]}/><path d={`M${x-12} ${352-h}L${x+59} ${302-h}L${x+130} ${352-h}Z`} fill={['#2d2355','#252b5c','#412350','#20294f'][c]}/>
      {seq(4).map(m=><rect key={m} x={x+17+m%2*50} y={370-h+(m>>1)*50} width="34" height="34" rx="5" fill={on}/>)}</g>})}</>
}
/** 包子店：楊捷睿和媽媽家。folks 是窗戶裡的人（座標是店自己的，會被窗框裁掉） */
function Shop({t,lit=1,folks}:{t:number;lit?:number;folks?:ReactNode}){
  const id=useId()
  return <g>
    <g stroke="#1d1640" strokeWidth="6" strokeLinejoin="round"><rect x="572" y="172" width="270" height="180" fill="#8a4a5e"/><path d="M548 176L604 112H810L866 176Z" fill="#3a2350"/>
      <path d="M572 200h270M572 330h270" stroke="#6d3850" strokeWidth="4"/><rect x="600" y="206" width="166" height="112" rx="8" fill="#4a2a3a"/></g>
    <clipPath id={id}><rect x="608" y="214" width="150" height="96" rx="4"/></clipPath>
    <g clipPath={`url(#${id})`}><rect x="600" y="206" width="166" height="112" fill={glass(lit)}/><rect x="600" y="206" width="166" height="26" fill="#fff" opacity={.18*lit}/>{folks}</g>
    <rect x="592" y="308" width="182" height="15" rx="5" fill="#c98a4b" stroke="#1d1640" strokeWidth="5"/>
    <g stroke="#1d1640" strokeWidth="5" strokeLinejoin="round">{seq(6).map(i=><path key={i} d={`M${594+i*30} 186h30l-2 24q-13 13 -26 0z`} fill={i%2?'#fff0dc':'#e5484d'}/>)}</g>
    <image href="/props/bun-steamer.png" x="770" y="262" width="96" height="96"/><Steam x={818} y={268} t={t} n={2} s={.6} o={.7}/>
    <Tile char="包" x={707} y={144} size={56} r={2*sin(t*1.7)}/>
  </g>
}
/** 街燈：紅燈籠。on 亮幾成 */
function Lamp({x,t,on}:{x:number;t:number;on:number}){
  return <g><path d={`M${x} 354V112q0 -26 28 -26`} fill="none" stroke="#1d1640" strokeWidth="15" strokeLinecap="round"/><path d={`M${x} 354V112q0 -26 28 -26`} fill="none" stroke="#55468e" strokeWidth="7" strokeLinecap="round"/>
    <rect x={x-18} y="342" width="36" height="14" rx="5" fill="#55468e" stroke="#1d1640" strokeWidth="5"/>
    {on>0&&<Glow x={x+30} y={120} r={96} t={t} k={on}/>}
    <At x={x+30} y={88} r={3*sin(t*1.9+x)}><path d="M0 0V10" stroke="#1d1640" strokeWidth="5"/><ellipse cy="34" rx="27" ry="24" fill={on>.05?`rgb(255,${mix(80,196,on)},${mix(60,74,on)})`:'#6a3346'} stroke="#1d1640" strokeWidth="5"/>
      <path d="M-10 12Q-20 34 -10 56M10 12Q20 34 10 56" fill="none" stroke="#b1342f" strokeWidth="4"/><rect x="-12" y="6" width="24" height="8" rx="3" fill="#ffd84a" stroke="#1d1640" strokeWidth="4"/><path d="M0 58v14" stroke="#ffd84a" strokeWidth="5" strokeLinecap="round"/></At></g>
}
/** 整條街。scroll 往右捲多少（往左走），drop 鏡頭往上看時整條街往下掉多少 */
function Town({t,scroll=0,lit=1,shopLit=1,folks,lamps=1,drop=0,dark=0,pile}:{t:number;scroll?:number;lit?:number|((x:number)=>number);shopLit?:number;folks?:ReactNode;lamps?:number|((x:number)=>number);drop?:number;dark?:number;pile?:ReactNode}){
  const shop=wrap(scroll,-900)
  return <>
    <rect x="-80" y="-80" width="960" height="610" fill={NIGHT}/>
    {drop>0&&<g>{seq(40).map(i=><circle key={i} cx={i*191%800} cy={(i*97+drop*.35)%460-10} r={1.8+i%3} fill="#fff6cf" opacity={.6+.3*sin(t*1.6+i)}/>)}</g>}
    <g transform={`translate(0 ${drop})`}>
      <path d="M-80 170H880V340H-80Z" fill="#6b3f86" opacity=".55"/><path d="M-80 348H880V530H-80Z" fill="#3d3266"/>
      <Street t={t} pan={3600+((scroll%900)+900)%900}/>
      <Houses scroll={scroll} lit={lit}/>
      {shop<340&&shop>-900+20&&<g transform={`translate(${shop} 0)`}><Shop t={t} lit={shopLit} folks={folks}/></g>}
      {LAMPS.map(w=>{const x=wrap(w+scroll);return x>-90&&x<860&&<Lamp key={w} x={x} t={t} on={typeof lamps==='number'?lamps:lamps(x)}/>})}
      {dark>0&&<rect x="-80" y="-80" width="960" height="610" fill="#120b33" opacity={dark}/>}
      {pile}
    </g>
  </>
}

// ── 第一段：他來了、偷走腳、變包子 ──
const START:Point=[200,165]
/** 選字之前大家的位子：包子在中間、偷字怪在左邊笑、字在包子頭上 */
const MID=400, THIEF_AT=150, ROLL=240
const SLOT:Point=[MID,92]

function Come({t}:Shot){
  const {k,ease:e,arc:a}=timing(t)
  const wipe=t<1.62?560*k(1.47,.15)**2:560*(1-k(1.62,.26)),cover=wipe>0&&<circle cx="400" cy={t<1.62?300:200} r={wipe} fill="#1c1236"/>
  if(t<1.62){
    // 屋頂後面先冒出兩顆金色的眼睛，看左、看右，斗篷啪一聲張開，朝我們撲過來
    const rise=track(t,[[0,.1],[.35,1]]),open=t>=.92,leap=k(1.34,.28),look=track(t,[[.3,0],[.42,-1],[.58,-1],[.7,1],[.88,1]]),blink=1-.95*a(.12,.16)
    return <View z={1.02+.16*e(0,1.3)} x={400} y={210}>
      <rect x="-80" y="-80" width="960" height="610" fill={NIGHT}/><path d="M-80 250H880V530H-80Z" fill="#6b3f86" opacity=".5"/>
      {seq(38).map(i=><circle key={i} cx={i*191%800} cy={i*67%330} r={2+i%3} fill="#fff6cf" opacity={.65+.3*sin(t*2+i)}/>)}
      <circle cx="400" cy="186" r="196" fill="#fff3b8" opacity=".16"/><circle cx="400" cy="186" r="164" fill="#fff3b8"/>{[[330,120,24],[470,250,32],[452,96,14],[318,226,16]].map(([x,y,r])=><circle key={x} cx={x} cy={y} r={r} fill="#f0dc92"/>)}
      {!open&&<At x={400} y={346-96*rise}><path d="M-112 90Q-122 -22 -66 -50Q-84 -92 -40 -78Q-36 -124 2 -92Q28 -132 48 -82Q92 -92 74 -48Q122 -18 112 90Z" fill="#1c1236"/>
        {sides.map(d=><g key={d} transform={`translate(${d*36} -14) rotate(${d*14})`}><path d={`M-28 0Q0 ${-30*blink} 28 0Q0 ${30*blink} -28 0Z`} fill="#ffd21f"/><ellipse cx={look*9} rx="5" ry={12*blink} fill="#1c1236"/></g>)}</At>}
      <path d="M-90 520L300 306H500L890 520Z" fill="#2d2355" stroke="#1d1640" strokeWidth="8"/><path d="M296 306h208" stroke="#7a62b8" strokeWidth="13" strokeLinecap="round"/>
      {seq(3).map(r=>seq(7+r*2).map(i=><path key={r+'-'+i} d={`M${400+(i-3-r)*46-23} ${336+r*38}q23 26 46 0`} fill="none" stroke="#4c3d85" strokeWidth="6"/>))}
      {open&&<><C who="inkthief" act={{pose:t<1.2?'wave':'bow',since:t<1.2?t-.92:t-1.2}} x={400} y={mix(312,860,leap**1.6)} size={mix(400,1700,leap**1.6)} t={t} shadow={false} squash={-.12*a(.92,.3)}/><Pop x={400} y={190} k={k(.92,.45)} color="#e0364f"/></>}
      {cover}</View>
  }
  // 從天上砸下來、貼到窗戶上嚇人，轉頭就看到一個字
  const x=track(t,[[1.62,400],[2.75,400],[3.2,520],[3.9,528],[4.35,470],[5.4,470],[6.2,430]])
  const act=poses(t,[[1.6,'jump'],[2,'bow'],[2.4,'smug'],[2.8,'sneak'],[3.25,'wave'],[3.8,'laugh'],[4.5,'surprised'],[4.95,'happy'],[5.45,'sneak']])
  const hop=t<2?400*(1-k(1.62,.38))**1:36*a(3.25,.45)+(t>3.8&&t<4.4?12*abs(sin(t*11)):0)+40*abs(sin((t-4.95)*6.5))*(t>4.95&&t<5.45?1:0)
  const boo=t>=3.3,gone=e(3.62,.22)*(1-e(4.75,.35)*.86)
  const tx=START[0]+18*sin(t*2.1)*(1-e(5.6,.5)),ty=mix(-130,START[1],e(4.3,.75))
  const z=track(t,[[1.7,1.22],[2.7,1.22],[3.2,1.5],[3.9,1.5],[4.5,1]]),zx=track(t,[[2.7,400],[3.2,640],[3.9,640],[4.5,400]])
  return <View z={z} x={zx} y={track(t,[[2.7,300],[3.2,262],[4.5,225]])} q={shake(t,2,.8)}>
    <Town t={t} shopLit={1-.85*e(3.72,.16)} folks={<>
      <C who="three" act={t<2?still('idle'):t<3.3?poses(t,[[1.9,'idle'],[2.02,'surprised']]):poses(t,[[3.2,'surprised'],[3.3,'flee'],[4.7,'peek']])} x={720} y={360+130*gone+(boo&&t<3.7?5*sin(t*44):0)} size={150} t={t} shadow={false}/>
      <C who="yang" act={t<2?still('happy'):t<3.3?poses(t,[[1.9,'happy'],[2.08,'point']]):poses(t,[[3.2,'point'],[3.34,'duck'],[4.7,'peek']])} x={654} y={354+130*gone+(boo&&t<3.7?5*sin(t*41):0)} size={134} t={t} shadow={false}/></>}/>
    <Puddle x={400} k={e(2,.25)} w={150}/>
    <Glow x={tx} y={ty} r={150} t={t} k={e(4.4,.5)}/>{t>4.25&&<Tile char="跑" x={tx} y={ty} size={190} r={7*sin(t*2.6)*(1-e(5.6,.5))}/>}
    <Impact x={400} y={G-30} k={k(2,.45)} power={1} color="#b9a7e8"/>
    <C who="inkthief" act={act} x={x} size={340} right={t>=2.75&&t<4.4} t={t} hop={hop} r={t>2.8&&t<3.2?6:0} squash={.2*a(1.98,.26)}/><Ink x={400} y={G-20} k={k(2,.85)} n={16} reach={230}/>
    {cover}
  </View>
}

function Steal({t}:Shot){
  const {k,ease:e,arc:a,span}=timing(t),RIP=1.6
  const S=340,x=track(t,[[0,430],[.62,392],[.92,400],[1.14,306],[1.55,322],[1.6,322],[2.02,452],[4.3,452],[4.6,440],[6.2,430]])
  const pull=t>=1.14&&t<RIP,tug=pull?7*sin(t*46)*(t-1.05)*2:0
  const hop=t<.95?0:t<1.14?132*k(.95,.19):t<RIP?132+8*sin(t*30):t<2.02?132*(1-k(RIP,.42)**2)+70*sin(PI*k(RIP,.42)):t<3.3?26*abs(sin((t-2.1)*5.6)):t>3.95&&t<4.35?44*sin(PI*k(3.95,.4)):t>4.95?14*abs(sin(t*9)):0
  const act=poses(t,[[0,'sneak'],[.66,'bow'],[.95,'grab'],[RIP,'slip'],[2.08,'loot'],[3.42,'giggle'],[3.95,'surprised'],[4.3,'smug'],[4.62,'surprised'],[4.98,'point'],[5.45,'laugh']])
  // 部件：黏在字上 → 被扯長 → 舉在頭上 → 塞進布袋
  const home:Point=[START[0]+RAD.跑[0]*190,START[1]+RAD.跑[1]*190],fly=k(RIP,.42),hand=on(x,G-hop,S,.36,.2,false,t<3.4&&t>2.1?7*sin(t*7):0),bag=on(x,G-hop,S,.53,.72),stuff=e(3.42,.42)
  const pt=t<RIP?home:t<2.08?lerp(home,hand,fly*fly):lerp(hand,bag,stuff)
  const z=track(t,[[0,1],[.9,1.12],[1.5,1.28],[1.75,1.05],[2.2,1.24],[3.9,1.24],[4.4,1]])
  const drop=k(4.5,.32),bunY=mix(START[1]+60,G,drop*drop)-bounce(t-4.82,70),tilt=(pull?9*sin(t*41):0)+16*sin((t-RIP)*9)*Math.exp(-(t-RIP)*1.6)*(t>RIP?1:0)+(t>4.2&&t<4.7?5*sin(t*45):0)
  return <View z={z} x={track(t,[[.9,250],[1.75,300],[2.2,400],[3.9,400],[4.4,400]])} y={track(t,[[0,225],[1.5,200],[2.2,205],[4.4,225]])} q={shake(t,RIP,.55)}>
    <Town t={t} shopLit={.8} folks={<>
      <C who="three" act={poses(t,[[0,'peek'],[1.65,'surprised'],[5,'scared']])} x={720} y={mix(438,360,e(1.6,.2))} size={150} t={t} shadow={false}/>
      <C who="yang" act={poses(t,[[0,'peek'],[1.65,'surprised'],[4.9,'angry'],[5.3,'point']])} x={654+130*e(5.75,.4)} y={mix(435,354,e(1.62,.2))-(t>4.9?8*abs(sin(t*10)):0)} size={134} t={t} shadow={false}/></>}/>
    <Glow x={START[0]} y={START[1]} r={150} t={t} k={1-e(RIP,.3)}/>
    <Tile char="跑" x={START[0]+tug*.6} y={START[1]+4*sin(t*2.4)*(t>RIP?1:0)} size={190} r={tilt} hide={t<1.14?[]:'rad'} hot={t>.5&&t<1.14?'rad':[]}/>
    {t>=4.5&&<Bun x={START[0]} y={bunY} size={128} sq={.3*a(4.8,.22)} shadow={t>4.8} r={0}/>}
    <Flour x={START[0]} y={START[1]+70} k={k(4.48,.5)} s={.6}/>
    <C who="inkthief" act={act} x={x+tug} size={S} t={t} hop={hop} r={pull?-10-8*(t-1.14):t<3.4&&t>2.1?7*sin(t*7):0} right={false}
      squash={(t>.66&&t<.95?.16*k(.66,.2):0)+.2*a(2,.24)-(t>3.95?.12*a(3.95,.4):0)} flip={t>=RIP&&t<2.02?-360*fly:undefined}/>
    {t>=1.14&&t<3.86&&<Part c="跑" x={pull?mix(home[0],x-.4*S,.35*k(1.14,.46)):pt[0]} y={pull?home[1]+6:pt[1]} size={t<2.08?mix(190,190,fly):t<3.42?200+14*sin(t*8):mix(200,16,stuff)} r={t<2.08?-360*fly:10*sin(t*6)*(1-stuff)} sx={pull?1+.9*k(1.14,.46):1}/>}
    <Impact x={home[0]+16} y={home[1]} k={k(RIP,.36)} power={.5}/><Pop x={hand[0]} y={hand[1]} k={k(2.12,.5)}/><Pop x={bag[0]} y={bag[1]} k={k(3.86,.45)} color="#ff9ac2"/>
    {span(2.2,3.3)>0&&seq(5).map(i=><At key={i} x={hand[0]+104*cos(i*1.26+t*1.5)} y={hand[1]+82*sin(i*1.26+t*1.5)} s={span(2.2,3.3)*(.7+.3*sin(t*7+i))} r={t*60}><path d="M0 -17L5 -5L17 0L5 5L0 17L-5 5L-17 0L-5 -5Z" fill="#fff3b8"/></At>)}
  </View>
}

function BunPage({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),POP=1.98,ROLLED=2.96
  // 楊捷睿衝出來追他，頭上那個字少了腳，跑到一半腿就軟了
  const yx=track(t,[[0,930],[.2,860],[1.15,500],[1.5,MID+40],[POP,MID+30]]),soft=k(1.36,.62)
  const bx=t<2.3?MID+30:t<ROLLED?mix(MID+30,190,k(2.3,ROLLED-2.3)**1.5):t<3.72?mix(190,MID,k(ROLLED,.76)):MID+26*sin((t-3.9)*5)*(t>3.9&&t<5.1?1:0)
  const br=t<2.3?0:t<ROLLED?-360*k(2.3,ROLLED-2.3)**1.5:t<3.72?-360+360*k(ROLLED,.76):t<5.1&&t>3.9?16*sin((t-3.9)*5):7*sin(t*4)*e(5.1,.3)
  const bh=t<2.3?bounce(t-POP,80):t<ROLLED?0:t<3.72?96*sin(PI*k(ROLLED,.76)):t<3.95?0:t>5.1?0:46*abs(sin((t-3.95)*5.4))
  const flat=t>=ROLLED&&t<3.7
  const tx=track(t,[[0,430],[.42,430],[1.15,230],[1.5,THIEF_AT]]),leap=t>.5&&t<1.05
  const act=poses(t,[[0,'laugh'],[.3,'surprised'],[.5,'flee'],[1.3,'smug'],[1.7,'surprised'],[2.05,'laugh'],[2.7,'surprised'],[ROLLED,'flat'],[3.7,'dizzy'],[4.4,'angry'],[4.95,'point'],[5.4,'laugh']])
  const word:Point=[track(t,[[0,START[0]],[.75,yx],[1.6,MID+40],[2.2,MID]]),track(t,[[0,START[1]],[.75,66],[1.95,60],[2.3,SLOT[1]]])]
  const pin=k(ROLLED-.08,.6)
  return <View z={track(t,[[1.2,1],[1.75,1.13],[2.3,1.13],[2.8,1],[4.2,1],[5,1.05],[6.2,1]])} x={track(t,[[1.2,430],[2.3,430],[2.8,380]])} y={track(t,[[1.2,225],[1.75,205],[2.8,225]])} q={shake(t,ROLLED,.7)}>
    <Town t={t} shopLit={.9} folks={<C who="three" act={poses(t,[[0,'scared'],[2.05,'surprised'],[3.4,'cry']])} x={690} y={360} size={150} t={t} shadow={false}/>}/>
    {/* 剛剛掉下來的那顆小包子，被他像保齡球一樣撞飛 */}
    {pin<1&&<Bun x={START[0]-330*pin} y={G-210*sin(PI*pin*.8)} size={128} r={-500*pin} shadow={pin<=0} sq={.05*sin(t*6)}/>}
    <Speed t={t} k={e(.05,.2)*(1-e(1,.3))}/>
    <C who="inkthief" act={act} x={tx} size={330} t={t} right={t>1.3} hop={leap?84*sin(PI*k(.5,.55)):t>2.05&&t<2.7||t>5.4?14*abs(sin(t*9)):t>4.4&&t<4.95?22*abs(sin(t*10)):0} r={t>3.7&&t<4.4?8*sin(t*8):0} squash={flat?.12*a(ROLLED,.3):0}/>
    {t<POP?<C who="yang" act={poses(t,[[0,'dash'],[1.36,'slip'],[1.72,'surprised']])} x={yx} size={300} t={t} hop={t<1.36?step(t,18,12):36*a(1.36,.36)} r={t<1.36?-5:5*sin(t*40)*soft} squash={t>1.72?.42*k(1.72,.26):0}/>
      :<Bun name="bun-boy" x={bx} size={ROLL} hop={bh} r={br} sq={.34*a(POP,.3)+.26*a(3.7,.22)+(t<POP+.02?.3:0)}/>}
    {t>1.36&&t<1.9&&seq(4).map(i=><At key={i} x={yx+(i-1.5)*50} y={G-8-90*k(1.36+i*.05,.4)} s={1-k(1.5,.4)}><path d="M-13 0L13 0" stroke="#ff6a2b" strokeWidth="9" strokeLinecap="round" transform={`rotate(${i*40+t*300})`}/></At>)}
    <Flour x={MID+30} y={G-110} k={k(POP,.7)} s={1.35}/><Pop x={MID+30} y={G-110} k={k(POP,.45)}/>
    <Tile char="跑" x={word[0]} y={word[1]} size={track(t,[[0,190],[.75,112],[1.95,112],[2.3,130]])} hide="rad" r={(t>1.3&&t<2.1?12*sin(t*26):5*sin(t*3))}/>
    <Impact x={175} y={G-90} k={k(ROLLED,.4)} power={.6}/>
    {t>2.05&&seq(2).map(i=>{const u=k(ROLLED+.02+i*.12,.5);return u>0&&u<1&&<Flour key={i} x={170+i*50} y={G-20} k={u} s={.5}/>})}
  </View>
}

/** 飛腿鹿踢回去：兩個選字的開頭一樣，後半段各演各的。結尾都是楊捷睿站中間、偷字怪在左邊頭昏、她在右邊 */
function Legs({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.09+.09*p),{k,ease:e,arc:a}=timing(t),jump=c==='跳',D=360,HOME=700
  const POP=jump?2.12:2.3
  // 跑：鏡頭跟著他繞完整條街一圈，回到店門口後他還停不下來，一趟又一趟衝過去
  const scroll=jump?0:LOOP*e(2.42,1.5),laps=1+Math.round(2*p),span=1.5/laps
  const lap=!jump&&t>=4.05&&t<5.55?Math.floor((t-4.05)/span):-1,lapU=lap<0?0:clamp((t-4.05-lap*span)/(span*.94))
  // 跳：跳多高看力氣，鏡頭跟著上去
  const high=430+640*p,rise=jump?t<3.15?high*(1-(1-k(POP+.12,.92))**2):t<3.95?high+16*sin((t-3.15)*4):high*(1-k(3.95,.5)**2):0
  const LAND=4.45,drop=Math.max(0,rise-64)
  const yx=jump?MID:t<2.42?MID-60:t<4.1?track(t,[[2.42,340],[3,500],[3.62,90],[3.95,-220]]):lap>=0?mix(980,-220,lapU):track(t,[[5.55,980],[5.65,960],[6.2,430]])
  const yact=jump?poses(t,[[POP,'jump'],[3.1,'happy'],[3.62,'surprised'],[3.95,'slip'],[LAND,'bow'],[4.75,'happy'],[5.6,'laugh'],[6.5,'know'],[7.2,'happy']])
    :t<5.6?{pose:t<POP+.12?'happy':'dash',since:t-POP}:poses(t,[[5.6,'dash'],[5.82,'pull'],[6.35,'tired'],[7.05,'happy']])
  const yhop=jump?(t<LAND?rise:t>4.75?46*abs(sin((t-4.75)*5)):0):t<5.8?step(t,16,15):t>7.05?34*abs(sin((t-7.05)*6)):0
  const dx=jump?track(raw,[[0,960],[.36,HOME+20],[.9,HOME]]):track(raw,[[0,960],[.36,HOME+20],[.9,HOME]])+(scroll<800?scroll:scroll-LOOP)
  const jolt=(i:number)=>jump?bounce(t-LAND-.06-i*.05,70+130*p,5.4,1.5):0
  const dact=jump?poses(raw,[[0,'dash'],[.36,'ready'],[.98,'kick'],[2,'show'],[2.7,'point'],[LAND,'surprised'],[5.2,'laugh'],[6.3,'happy'],[7.1,'show']]):poses(raw,[[0,'dash'],[.36,'ready'],[.98,'kick'],[2,'show'],[4,'point'],[4.7,'surprised'],[5.4,'laugh'],[6.7,'happy'],[7.3,'show']])
  const foot=on(HOME,G,D,.19,.25)
  // 偷字怪：跑＝被追過去、捲成陀螺；跳＝被震飛
  const tx=jump?THIEF_AT:track(t,[[2.42,150],[3.1,300],[3.9,200],[6.5,THIEF_AT]]),spin=!jump&&t>3.5&&t<6.25?cos((t-3.5)*(t<4.2?11:8+4*p)):1
  const tact=jump?poses(t,[[0,'laugh'],[1.55,'surprised'],[2.3,'back'],[3,'surprised'],[LAND,'slip'],[5.6,'flat'],[6.5,'dizzy']]):poses(t,[[0,'laugh'],[1.55,'surprised'],[2.42,'flee'],[3.5,'surprised'],[6.22,'dizzy']])
  const rolls=jump?3+Math.round(5*p):0
  const bun=t<HIT?0:a(HIT,.3)
  return <View q={shake(raw,HIT,p)} z={track(t,[[0,1],[.9,1.08],[1.5,1.12],[2.2,1]])} x={470} y={240}>
    <g transform={jump?shake(t,LAND,.5+.5*p):undefined}>
    <Town t={t} scroll={scroll} drop={drop} shopLit={.9} folks={<C who="three" act={cycle(t,1.1,['surprised','happy','jump'])} x={690} y={360} size={150} t={t} shadow={false}/>} pile={<>
      {!jump&&<Speed t={t} k={e(2.42,.3)*(1-e(3.7,.3))}/>}
      <g transform={`translate(${tx} 0) scale(${spin} 1) translate(${-tx} 0)`}><C who="inkthief" act={tact} x={tx} size={330} right={jump||t<2.42||t>6.2} t={t} hop={(t<1.4?12*abs(sin(t*9)):0)+jolt(1)*1.15+(!jump&&t>2.42&&t<3.5?step(t,12):0)+(spin!==1&&t<6.2?14*abs(sin(t*9)):0)} r={t>6.3?7*sin(t*7):0} flip={jump&&t>LAND&&t<5.45?-360*k(LAND,1):undefined}/></g>
      <C who="swiftdeer" act={dact} x={dx} size={D} t={t} hop={raw<.36?step(raw,10):raw<.98?0:t>5.2&&t<7.6?12*abs(sin(t*7)):jolt(0)*.6} r={raw>.8&&raw<1.2?-7*sin(PI*k(.8,.4)):0} squash={raw>.36&&raw<.98?.07*k(.36,.4):0}/>
      {jump&&<Impact x={MID} y={G} k={k(LAND,.5)} power={.4+.6*p} color="#ffe9a8"/>}
      {t<POP&&<Bun name={t>1.72?'bun-run':'bun-boy'} x={MID-60*e(HIT,.2)} size={ROLL} hop={jump?0:t>1.72?34*abs(sin((t-1.72)*9)):0} sq={.4*bun+(jump?.42*k(1.78,.3):0)+(t<1.4?.03*sin(t*8):0)} r={t<1.4?5*sin(t*4):-12*bun}/>}
      {jump&&t>LAND&&seq(7).map(i=><g key={i}><path d={`M${MID+(i-3)*24} ${G+4}l${(i-3)*(24+10*p)} ${14+i%3*9}`} stroke="#241b47" strokeWidth={7*(1-k(6.4,.8))} strokeLinecap="round"/></g>)}
    </>}/>
    {/* 跳到天上：雲往下掉，會跑的包子跟在他旁邊一起飛 */}
    {drop>0&&seq(5).map(i=><At key={i} x={i*197%760+20} y={((i*131+drop*.9)%620)-80} s={.8+i%3*.2}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#8f7fd0" opacity=".75"/></At>)}
    {seq(rolls).map(i=>{
      const d=(i%2?1:-1)*(150+(i>>1)*74+20*sin(i*3)),x0=690+i*6,go=k(2.35+i*.07,.62),x=t<LAND?mix(x0,MID+d,go):MID+d,out=e(6.55+i*.05,.75)
      const y=t<3.95+i*.02?mix(330,150+i*53%120+14*sin(t*5+i),go)-110*sin(PI*go):mix(150+i*53%120,G+(i%3)*14,k(3.95+i*.02,.5)**2)
      return go>0&&out<1&&<Bun key={i} name="bun-run" x={mix(x,x<MID?-120:920,out)} y={y} size={112} hop={t>LAND?bounce(t-LAND-.1-i*.07,150+90*p,5.6,1.05)+(out>0?14*abs(sin(t*14)):0):0} r={t<LAND?360*go+14*sin(t*6+i):10*sin(t*8+i)} shadow={t>LAND}/>})}
    {!jump&&t>=POP+.12&&t<5.85&&<Flame x={yx+50} y={G-18} to={[yx+50+(230+260*p),G-46]} width={56+80*p} reach={clamp((t-2.42)*4)} t={t}/>}
    {t>=POP&&(jump||t<4.1||lap>=0||t>=5.55)&&<C who="yang" act={yact} x={yx} y={jump?G+drop:G} size={300} t={t} hop={yhop} shadow={rise<300} right={jump&&t>4.7} r={!jump&&t<5.8?-8:!jump&&t<6.35?14:jump&&t>2.5&&t<3.95?9*sin((t-2.5)*5):0} squash={.25*a(POP-.02,.24)*(jump?-1:1)+(jump?.3*a(LAND,.3):0)} flip={jump&&t>3.95&&t<LAND?-360*k(3.95,.5):undefined}/>}
    {!jump&&t>5.8&&<Flour x={yx-70} y={G-6} k={k(5.85,.7)} s={.8} color="#cfc4ee"/>}{!jump&&t>6.25&&<Steam x={430} y={G-6} t={t} n={4} s={.8} o={1-k(7.4,.5)}/>}
    <Flour x={jump?MID-40:MID-60} y={G-110} k={k(POP,.65)} s={1.3}/>
    <Crescent x={foot[0]+20} y={foot[1]+70} k={k(1,.62)} power={p} reach={360}/>
    <Impact x={MID+20} y={G-120} k={k(HIT,.45)} power={p}/>
    <WordShot c={c} t={t} slot={SLOT} hand={foot} target={[MID-20,G-120]} rise={150}/>
    </g>
  </View>
}

// ── 第二段：又偷了一個字、媽媽抱到大包子 ──
const OVER:Point=[430,70]
/** 大包子站的位子、媽媽站的位子、缺一塊的字掛在哪裡 */
const BIG=360, BIG_SIZE=400, MOM=665, CORNER:Point=[88,92]

function Again({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),W:Point=[292,98],RIP=1.86,S=320
  const [hx,hy]=[W[0]+RAD.抱[0]*160,W[1]+RAD.抱[1]*160]
  // 氣得跺腳，看到「抱」，整個人射出去，經過的時候順手一抓，繞一大圈回來炫耀
  const swoop=t>=1.5&&t<2.55,back=t>=2.85&&t<3.75
  const x=swoop?track(t,[[1.5,150],[RIP,hx-122],[2.15,520],[2.55,980]]):t<1.5?THIEF_AT-14*k(1.28,.2):back?mix(960,THIEF_AT,k(2.85,.9)):THIEF_AT
  const hop=swoop?track(t,[[1.5,0],[RIP,G-hy-100],[2.15,200],[2.55,250]]):back?300*(1-k(2.85,.9)**5):t<1.2?46*abs(sin((t-.3)*PI/.3))*(t>.3?1:0):t>4.9?14*abs(sin(t*9)):t>3.8&&t<4.5?20*abs(sin(t*6)):0
  const act=poses(t,[[0,'dizzy'],[.3,'stomp'],[.98,'surprised'],[1.28,'bow'],[1.5,'grab'],[2.6,'laugh'],[3.75,'loot'],[4.55,'giggle'],[4.95,'laugh']])
  const right=t<2.6||t>4.5,hand=swoop?on(x,G-hop,S,.1,.63,true):on(x,G-hop,S,.36,.2,false,t>=3.75&&t<4.5?6*sin(t*7):0),stuff=e(4.5,.36),bag=on(x,G-hop,S,.53,.72,true)
  const pt=t<RIP?[hx,hy] as Point:stuff>0?lerp(hand,bag,stuff):hand
  const stomp=[.6,.9,1.2].reduce((q,at)=>q??shake(t,at,.12),undefined as string|undefined)
  const yhop=t>1.95&&t<2.4?104*sin(PI*k(1.95,.45)):t<1?0:0
  return <View z={track(t,[[0,1],[.6,1.14],[1.1,1.14],[1.45,1],[3.5,1],[3.95,1.2],[4.6,1.2],[5,1]])} x={track(t,[[0,400],[.6,300],[1.45,400],[3.5,400],[3.95,280],[4.6,280],[5,400]])} y={track(t,[[0,225],[.6,250],[1.45,225],[3.5,225],[3.95,205],[5,225]])} q={stomp}>
    <Town t={t} shopLit={.9} folks={<C who="three" act={poses(t,[[0,'wave'],[1.9,'surprised'],[3.4,'angry']])} x={690} y={360} size={150} t={t} shadow={false}/>}/>
    {t<.75&&<C who="swiftdeer" act={poses(t,[[0,'show'],[.16,'leap']])} x={mix(700,1000,k(.16,.55))} size={360} right={t>.16} t={t} hop={110*sin(PI*k(.16,.7))}/>}
    {seq(3).map(i=><Flour key={i} x={THIEF_AT} y={G-2} k={k(.6+i*.3,.42)} s={.55} color="#b9a7e8"/>)}
    <Glow x={W[0]} y={W[1]} r={120} t={t} k={e(.7,.3)*(1-e(RIP,.3))}/>
    {/* 剩下的「包」飄到楊捷睿頭上 */}
    <Tile char="抱" x={track(t,[[4.1,W[0]],[4.75,OVER[0]]])} y={mix(mix(-120,W[1],e(.45,.6)),OVER[1],e(4.1,.65))} size={track(t,[[4.1,160],[4.75,100]])} hide={t<RIP?[]:'rad'} hot={t<RIP&&t>1?'rad':[]} r={t<RIP?5*sin(t*3):380*k(RIP,.7)*(t<RIP+.7?1:0)+20*sin((t-RIP-.7)*7)*Math.exp(-(t-RIP-.7)*1.5)*(t>RIP+.7?1:0)+5*sin(t*3)}/>
    <C who="yang" act={poses(t,[[0,'happy'],[.35,'laugh'],[1.35,'point'],[1.95,'jump'],[2.42,'fall'],[3.15,'angry'],[3.85,'stomp'],[4.55,'surprised'],[5.1,'blow'],[5.7,'scared']])} x={430} size={300} right={false} t={t} hop={yhop} r={t>5.1?4*sin(t*36)*e(5.1,.4):0} squash={(t>5.1?.12+.06*sin(t*9):0)*e(5.1,.3)*(1-e(5.75,.3))+.16*a(2.42,.25)}/>
    {swoop&&seq(9).map(i=>{const u=t-.03*i-.04,q=u<1.5?null:track(u,[[1.5,150],[RIP,hx-122],[2.15,520],[2.55,980]]),h=q===null?0:track(u,[[1.5,0],[RIP,G-hy-100],[2.15,200],[2.55,250]])
      return q!==null&&<circle key={i} cx={q-60} cy={G-h-70+12*sin(i*2)} r={30-i*2.6} fill={i%2?'#e0364f':'#3a2470'} opacity={.6-i*.05}/>})}
    <C who="inkthief" act={act} x={x} size={S} right={right} t={t} hop={hop} r={swoop?-8:t>=3.75&&t<4.5?6*sin(t*7):0} squash={(t>1.28&&t<1.5?.2*k(1.28,.16):0)+(t<1.2&&t>.3?.12*clamp(1-abs(sin((t-.3)*PI/.3))*3):0)+.16*a(3.72,.24)} shadow={!swoop&&!back}/>
    {t<4.86&&t>=RIP-.01&&<Part c="抱" x={pt[0]} y={pt[1]} size={mix(t<2.6?160:190,14,stuff)} r={t<2.6?-30:8*sin(t*6)}/>}
    <Impact x={hx} y={hy} k={k(RIP,.36)} power={.45}/><Pop x={hand[0]} y={hand[1]} k={k(3.78,.5)}/><Pop x={bag[0]} y={bag[1]} k={k(4.86,.4)} color="#ff9ac2"/>
  </View>
}

function MomPage({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),POP=1.72,FREE=3.62
  const grow=k(POP,.24),size=t<POP?0:mix(230,BIG_SIZE,grow)+30*a(POP+.2,.3),lean=t>4.7&&t<5.7?13*sin(PI*k(4.7,1)):0
  const stuck=t>=POP&&t<FREE,tug=t>2.75&&stuck?14*abs(sin((t-2.75)*7.2)):0
  const mx=t<POP?track(t,[[0,960],[.12,930],[1.1,660],[1.4,640],[POP,560]]):t<2.75?552:t<FREE?566+tug+10*k(2.75,.87):track(t,[[FREE,580],[FREE+.36,720],[4.5,716],[4.95,MOM-20],[5.7,MOM]])
  const act=poses(t,[[0,'happy'],[1.3,'hug'],[2.75,'pull'],[FREE,'slip'],[FREE+.36,'dizzy'],[4.35,'surprised'],[4.72,'push'],[5.7,'hungry']])
  const by=2.75<t&&t<FREE?-10*abs(sin((t-2.75)*7.2)):0
  return <View z={track(t,[[0,1],[1.6,1.06],[2.2,1.2],[3.4,1.2],[3.9,1]])} x={track(t,[[0,430],[2.2,500],[3.4,500],[3.9,400]])} y={track(t,[[0,225],[2.2,240],[3.9,225]])} q={shake(t,POP+.06,.35)}>
    <Town t={t} shopLit={.9}/>
    <C who="inkthief" act={poses(t,[[0,'laugh'],[.42,'surprised'],[.7,'flee']])} x={track(t,[[0,THIEF_AT],[.7,THIEF_AT],[1.4,-190]])} size={320} right={t<.7} t={t} hop={t<.42?14*abs(sin(t*9)):t>.7?step(t,14):0}/>
    {/* 媽媽飛撲過來，臉整個陷進大包子裡 */}
    <C who="three" act={act} x={mx} size={300} t={t} hop={t<1.3?step(t,16,11):t<POP?64*sin(PI*k(1.3,.5)):stuck&&t<2.75?56+6*sin(t*22):t<FREE?0:t<FREE+.36?60*sin(PI*k(FREE,.36)):0} r={t<POP?0:stuck&&t<2.75?-26+7*sin(t*22):stuck?4:t<FREE+.36?200*0+24*k(FREE,.36):t>4.72&&t<5.7?-6*sin(t*20):0} shadow={!(stuck&&t<2.75)}/>
    {t<POP?<C who="yang" act={poses(t,[[0,'scared'],[.55,'happy'],[1,'hug'],[1.5,'surprised']])} x={mix(430,400,e(1.4,.3))} size={300} right={t>.45} t={t} hop={t>.55&&t<1.3?30*abs(sin((t-.55)*7)):0} r={t>1.35?5*sin(t*44):0} squash={t>1.35?.4*k(1.35,.37):0}/>
      :<><g transform={`rotate(${lean} ${BIG+90} ${G})`}><Bun name="bun-boy" x={BIG+by} size={size} sq={.2*a(POP+.18,.3)+.035*sin(t*5)+(t>5.7?.05*abs(sin((t-5.7)*7)):0)+(t>=FREE?.13*sin((t-FREE)*22)*Math.exp(-(t-FREE)*4):0)}/></g>
        {/* 陷進去的那一圈皺褶 */}
        {stuck&&t>POP+.14&&<g fill="none" stroke="#c79a68" strokeWidth="7" strokeLinecap="round">{[0,1,2].map(i=><path key={i} d={`M${BIG+158-i*17+by*.6} ${G-228+i*12}q${-34-i*5} 48 0 ${106-i*22}`} opacity={1-i*.25}/>)}</g>}</>}
    {/* 拔出來：黏黏的麵糰越拉越長，啪 */}
    {t>2.75&&t<FREE+.12&&<path d={`M${BIG+150} ${G-206}Q${mix(BIG+150,mx-60,.5)} ${G-170+tug} ${mx-36} ${G-196}L${mx-36} ${G-168}Q${mix(BIG+150,mx-60,.5)} ${G-160+tug} ${BIG+150} ${G-140}Z`} fill="#f7e6c6" stroke={ink} strokeWidth="5" strokeLinejoin="round" opacity={1-k(FREE,.12)}/>}
    <Flour x={BIG+20} y={G-130} k={k(POP,.55)} s={1.5}/><Impact x={BIG+186} y={G-190} k={k(POP+.08,.34)} power={.45}/><Pop x={600} y={G-190} k={k(FREE,.45)}/>
    {t>=.15&&t<1.5&&seq(4).map(i=>{const u=(t*1.2+i/4)%1;return <Heart key={i} x={mx-40+i*30} y={150-90*u} s={.55*sin(PI*u)} r={12*sin(t*5+i)}/>})}
    <Tile char="抱" x={track(t,[[1.4,OVER[0]],[2,CORNER[0]]])} y={track(t,[[1.4,OVER[1]],[2,CORNER[1]]])} size={track(t,[[1.4,100],[2,130]])} hide="rad" r={(t>POP&&t<2.6?14*sin(t*24)*(1-k(2,.6)):0)+4*sin(t*3)}/>
  </View>
}

function Hug({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.1+.1*p),{k,ease:e,arc:a}=timing(t),S=345,punch=c==='打'
  const back=BIG-54*e(.1,.5),hand:Point=[545,G-88],target:Point=[back+30,G-300]
  // 鐵拳：先往外繞一個大圈，再從上面砸下來
  const loop=(u:number):Point=>{const q=PI*.5-u*PI*1.72,R=128+40*p,cx=560,cy=G-88-R;return u<.8?[cx+R*cos(q+.0)*1.05,cy+R*sin(q)]:lerp([cx+R*cos(PI*.5-.8*PI*1.72)*1.05,cy+R*sin(PI*.5-.8*PI*1.72)],target,(u-.8)/.2)}
  const u=raw<1?0:Math.min(1,((raw-1)/(HIT-1))**1.3)
  if(punch){
    // 打：壓成餅、彈上天、變成一點、撞到月亮，再掉回來壓扁想接住他的鐵手猴。包子還是包子
    const UP=1.86,LAND=5.12,far=k(UP,1.5),ret=k(4.28,LAND-4.28),tiny=mix(46,15,p)
    const by=t<UP?G:t<4.28?mix(G,60,1-(1-far)**2.2):mix(60,G,ret**1.9),bx=t<UP?back:t<4.28?track(t,[[UP,back],[3.3,330],[4.05,620],[4.28,590]]):mix(590,BIG,ret)
    const size=t<UP?BIG_SIZE:t<4.28?mix(BIG_SIZE,tiny,1-(1-far)**1.7):mix(tiny,BIG_SIZE,ret**1.6)
    const sq=t<HIT?.04*sin(t*22):t<UP?mix(.5,.4,k(HIT,.1)):t<UP+.2?-.3*(1-k(UP,.2)):t<LAND?0:.32*a(LAND,.26)+.16*a(5.75,.2)+.035*sin(t*5)
    const monkeyX=track(t,[[0,960],[.02,940],[.42,665],[2.1,665],[2.65,540],[4.25,540],[4.9,BIG+40],[6.3,BIG+40],[6.7,560],[7.05,600],[7.7,1000]]),under=t>=LAND&&t<6.3
    const act=poses(t,[[0,'jump'],[.42,'charge'],[1,'punch'],[1.95,'show'],[2.65,'point'],[3.5,'happy'],[4.1,'surprised'],[4.3,'catch'],[LAND,'flat'],[6.7,'dizzy'],[7.1,'dash']])
    const monkey=<C who="ironmonkey" act={act} x={monkeyX} size={S} t={t} right={t>7.05} hop={t<.42?150*(1-k(0,.42)**2):t>3.5&&t<4.1?26*abs(sin(t*7)):t>4.3&&t<LAND?step(t,10):t>7.1?step(t,14):0} r={t>.5&&t<1?4*sin(t*50):0} squash={.16*a(.4,.25)}/>
    const mact=poses(t,[[0,'hungry'],[.3,'duck'],[1.75,'surprised'],[3,'know'],[3.7,'lift'],[4.4,'flee'],[LAND,'duck'],[5.9,'surprised'],[6.6,'cry'],[7.55,'hungry']])
    const mx=track(t,[[0,MOM],[.36,752],[1.8,752],[2.4,740],[4.4,740],[7.05,740],[7.6,MOM]])
    return <View q={shake(raw,HIT,p)??shake(t,LAND,.6)} z={track(t,[[0,1],[.9,1.06],[1.6,1.1],[2.2,1]])} x={440} y={240}>
      <Town t={t} shopLit={.9}/>
      {t>7.05&&monkey}
      <C who="three" act={mact} x={mx} size={290} t={t} hop={t>3&&t<4.3?18*abs(sin(t*7)):0} right={t>4.4&&t<LAND}/>
      {t>3.6&&t<LAND&&<ellipse cx={BIG} cy={G+4} rx={150*ret} ry={18*ret} fill="#1d183866"/>}
      {!under&&t>=4.92&&t<6&&monkey}
      {under&&<C who="ironmonkey" act={{pose:'flat',since:t-LAND}} x={monkeyX+20} y={G+12} size={S+30} t={t} r={0} hop={0}/>}
      <Bun name="bun-boy" x={t<HIT?mix(BIG,back,e(.1,.5)):bx} y={by-(under?46:0)} size={size} sq={sq} r={t>UP&&t<LAND?t<4.28?-900*far:-720*ret:0} hop={t>=LAND?bounce(t-LAND-.12,110,5.2,1.6):0} shadow={t<UP||t>=LAND}/>
      {!under&&t<4.92&&monkey}{t>=6.3&&t<=7.05&&monkey}
      {t>.45&&raw<1&&<Glow x={575} y={G-120} r={100+90*p} t={t} k={k(.45,.5)} color="#ffc65c"/>}
      {raw>=1&&t<UP+.02&&<Fist x={t<HIT?loop(u)[0]:target[0]} y={t<HIT?loop(u)[1]:target[1]+130} size={mix(150,190+110*p,u)} r={t<HIT?-u*310+20:-70} speed={t<HIT?1:0}/>}
      {t>=UP&&t<2.3&&<Fist x={mix(target[0],620,k(UP,.42))} y={mix(target[1]+130,G-110,k(UP,.42))-120*sin(PI*k(UP,.42))} size={mix(190+110*p,100,k(UP,.42))} r={-70+430*k(UP,.42)}/>}
      <Impact x={target[0]} y={target[1]+110} k={k(HIT,.5)} power={p}/><Flour x={back} y={G-20} k={k(UP,.6)} s={1.2+.5*p}/>
      {/* 變成一點的時候閃一下，再撞到月亮 */}
      <Pop x={330} y={52} k={k(3.3,.5)}/><Impact x={628} y={66} k={k(4.05,.36)} power={0}/>
      {t>3.36&&t<4.28&&<circle cx={bx} cy={by-10} r={34+4*sin(t*9)} fill="none" stroke="#fff6cf" strokeWidth="4" strokeDasharray="10 9"/>}
      <Flour x={BIG} y={G-6} k={k(LAND,.7)} s={1.5}/>
      {t>=5.3&&t<6.4&&seq(3).map(i=><At key={i} x={BIG+150+54*cos(t*5+i*2.1)} y={G-70+15*sin(t*5+i*2.1)} r={t*90}><path d="M0 -17L5 -5L17 0L5 5L0 17L-5 5L-17 0L-5 -5Z" fill="#ffd84a" stroke={ink} strokeWidth="3"/></At>)}
      <WordShot c={c} t={raw<HIT?raw:t} slot={CORNER} hand={hand} target={[target[0],target[1]+100]} path={loop} rise={70}/>
      {t>6.7&&<g opacity={e(6.7,.4)}><Tile char="抱" x={CORNER[0]} y={mix(-90,CORNER[1],e(6.7,.5))} size={130} hide="rad" r={4*sin(t*3)}/></g>}
    </View>
  }
  // 抱：兩隻鐵手左右夾住包子，啵，楊捷睿彈出來，掉進媽媽懷裡轉圈
  const POP=2.12,HUG=2.86,turns=1+Math.round(2*p),spinning=t>=3.25&&t<5,q=clamp((t-3.25)/1.75),face=cos(q*q*(3-2*q)*PI*2*turns),turn=spinning?(face<0?-1:1)*Math.max(.3,abs(face)):1,lift=spinning?(26+70*p)*sin(PI*clamp((t-3.25)/1.75)):0
  const squeeze=t>=5.55&&t<6.25?sin(PI*k(5.55,.7)):0,apart=e(6.5,.35)
  const gx=(d:number)=>raw<1?600:t<HIT?0:d*(158+(t>1.8?70*k(POP-.05,.3):0))+back
  const lead=(d:number):Point=>d>0?lerp([540,G-110],[back+190,G-150],u):[mix(540,back-190,u),mix(G-110,G-150,u)-330*sin(PI*u)]
  const mx=track(t,[[0,MOM],[.36,752],[1.9,752],[HUG,466],[6.5,466],[6.9,520]])
  const yx=t<HUG?mix(back,378,k(POP,HUG-POP)):mix(378,300,apart)
  const monkey=<C who="ironmonkey" act={poses(t,[[0,'jump'],[.42,'charge'],[1,'push'],[2.2,'show'],[2.9,'happy'],[3.9,'cry'],[5.1,'hug'],[6.3,'laugh'],[6.95,'sneeze'],[7.35,'laugh']])} x={track(t,[[0,960],[.02,940],[.42,640],[1.95,640],[2.35,705],[5.1,705],[5.55,602],[6.25,602],[6.7,690]])} size={S} t={t} hop={t<.42?150*(1-k(0,.42)**2):t>2.9&&t<3.9?28*abs(sin(t*7)):t>5.1&&t<5.55?step(t,14):0} r={t>.5&&t<1?4*sin(t*50):0} squash={.16*a(.4,.25)}/>
  return <View q={shake(raw,HIT,p)} z={track(t,[[0,1],[1.6,1.06],[2.6,1.02],[3.1,1.16],[5,1.16],[5.6,1.08],[6.4,1.02]])} x={track(t,[[0,440],[2.6,420],[6.4,420]])} y={240}>
    <Town t={t} shopLit={1}/>
    {t>=2.35&&monkey}
    {t<POP?<Bun name="bun-boy" x={mix(BIG,back,e(.1,.5))} size={t<HIT?BIG_SIZE:350} sq={t<HIT?.04*sin(t*22):-(.2+.1*p)+.04*sin(t*52)} r={0}/>:null}
    <g transform={`translate(422 ${-lift}) scale(${turn*(1-.1*squeeze)} ${1+.13*squeeze}) translate(-422 0)`} style={undefined}>
      <C who="three" act={poses(t,[[0,'hungry'],[.3,'duck'],[1.7,'surprised'],[2.2,'happy'],[2.6,'hug'],[5.55,'surprised'],[6.2,'happy'],[6.72,'stinky'],[7.3,'point']])} x={mx} size={310} t={t} hop={t>2.2&&t<HUG?step(t,14):0} y={G}/>
      {t>=POP&&<C who="yang" act={poses(t,[[POP,'jump'],[2.55,'happy'],[HUG,'hug'],[5.55,'surprised'],[6.2,'happy'],[6.85,'listen'],[7.3,'laugh']])} x={yx} size={t<HUG?mix(290,240,k(POP,.5)):mix(240,290,apart)} right t={t} hop={(t<HUG?mix(84,34,k(POP,HUG-POP))+84*sin(PI*k(POP,HUG-POP)):34*(1-apart))} shadow={t<HUG||apart>.5} r={t<HUG?16*sin((t-POP)*13)*(1-k(POP,.7)):0}/>}
    </g>
    {t<2.35&&monkey}
    {raw>=1&&t<2.7&&sides.map(d=>{const g:Point=t<HIT?lead(d):t<2.25?[gx(d),G-150]:lerp([gx(d),G-150],[705,G-150],k(2.25,.4)),s=mix(140,200+110*p,t<HIT?u:1)*(1-.6*k(2.25,.4))
      return <At key={d} x={g[0]} y={g[1]} w={-d} r={d*-14+(t>=HIT&&t<POP?3*sin(t*52):0)}><image href="/props/glove-open.png" x={-s/2} y={-s/2} width={s} height={s}/></At>})}
    <Impact x={back} y={G-170} k={k(HIT,.45)} power={p}/><Flour x={back} y={G-140} k={k(POP,.6)} s={1.5}/><Pop x={back} y={G-150} k={k(POP,.5)}/>
    {t>HUG&&t<6.4&&seq(5+Math.round(7*p)).map(i=>{const v=(t*.62+i*.29)%1;return <Heart key={i} x={422+(i%2?1:-1)*(158+i%3*44+14*sin(t*3+i))} y={300-240*v} s={(.6+i%3*.22)*sin(PI*v)*e(HUG,.3)} r={16*sin(t*4+i)}/>})}
    <Pop x={420} y={G-200} k={k(HUG,.5)} color="#ff9ac2"/>
    {t>6.2&&seq(4).map(i=><Flour key={i} x={yx+(i-1.5)*58} y={G-36-i%2*44} k={k(6.35+i*.24,.62)} s={.42}/>)}
    <WordShot c={c} t={raw<HIT?raw:t} slot={CORNER} hand={hand} target={[back,G-190]} rise={90}/>
  </View>
}

// ── 第三段：浴室 ──
/** 浴室的地、浴桶中心與大小、桶口中心的高度 */
const FLOOR=414, TUB=290, TUB_SIZE=350, RIM=FLOOR+8-.606*TUB_SIZE, WAVE_AT=650, FOAM:Point=[76,88]
function Room({t}:{t:number}){
  return <><rect x="-80" y="-80" width="960" height="610" fill="#7fc4cf"/>
    {seq(8).map(r=>seq(11).map(i=><rect key={r+'-'+i} x={-64+i*88+(r%2?44:0)-22} y={-24+r*48} width="82" height="42" rx="7" fill={(i*7+r*3)%5?'#9ad8df':'#b9e8ea'}/>))}
    <g stroke="#3f6f86" strokeWidth="7"><rect x="368" y="34" width="118" height="104" rx="12" fill={NIGHT}/><path d="M427 34V138M368 86H486" strokeWidth="5"/></g><circle cx="458" cy="62" r="15" fill="#fff3b8"/>
    <path d="M-80 344H880V530H-80Z" fill="#e8b98a"/><path d="M-80 344H880V358H-80Z" fill="#c9905f"/>{seq(9).map(i=><path key={i} d={`M${i*106-60} 358L${i*132-160} 530`} stroke="#d3a071" strokeWidth="5"/>)}
    <Steam x={420} y={150} t={t} n={3} s={1.1} o={.28}/></>
}
/** 浴桶裡的東西畫在 children：背後是桶的內側，前面那一片桶身再蓋上來 */
function Tub({x=TUB,y=FLOOR+8,size=TUB_SIZE,fill,children,r=0,over}:{x?:number;y?:number;size?:number;fill?:ReactNode;children?:ReactNode;r?:number;over?:ReactNode}){
  const id=useId(),s=size,im=<image href="/props/bathtub.png" x={-s/2} y={-.959*s} width={s} height={s}/>
  return <At x={x} y={y} r={r}><ellipse cy="2" rx={s*.46} ry={s*.06} fill="#1d183844"/>{im}
    <clipPath id={id}><path d={`M${-.394*s} ${-.606*s}Q${-.38*s} ${-.434*s} 0 ${-.434*s}Q${.39*s} ${-.434*s} ${.394*s} ${-.606*s}H${.6*s}V${.1*s}H${-.6*s}V${-.606*s}Z`}/></clipPath>
    {fill}<g transform={`translate(${-x} ${-y})`}>{children}</g><g clipPath={`url(#${id})`}>{im}</g>{over&&<g transform={`translate(${-x} ${-y})`}>{over}</g>}</At>
}
const InTub=({color='#4fc3ee',size=TUB_SIZE}:{color?:string;size?:number})=><><ellipse cy={-.575*size} rx={.378*size} ry={.15*size} fill={color}/><ellipse cx={-.08*size} cy={-.6*size} rx={.2*size} ry={.04*size} fill="#c9f5ff" opacity=".8"/></>
function Bubble({x,y,r,t,i=0,o=1,clear=false}:{x:number;y:number;r:number;t:number;i?:number;o?:number;clear?:boolean}){
  return r<1?null:<At x={x} y={y} w={1+.05*sin(t*5+i)} h={1-.05*sin(t*5+i)}><g opacity={o}><circle r={r} fill="#e9fbff" opacity={clear?.04:.16}/><circle r={r} fill="none" stroke={['#fff','#ffd3f0','#c9f0ff','#fff3b8'][i%4]} strokeWidth={Math.max(3,r*.07)}/>
    <path d={`M${-r*.66} ${-r*.12}Q${-r*.6} ${-r*.6} ${-r*.12} ${-r*.68}`} fill="none" stroke="#fff" strokeWidth={Math.max(3,r*.13)} strokeLinecap="round"/><circle cx={r*.42} cy={r*.42} r={r*.1} fill="#fff"/></g></At>
}
/** 泡沫：桶口一整圈蓬蓬的 */
const Foam=({k,t,y=RIM+52,x=TUB}:{k:number;t:number;y?:number;x?:number})=>k<=0?null:<g fill="#fff" stroke="#bfe6f2" strokeWidth="3">{seq(11).map(i=>{const d=(i-5)/5
  return <circle key={i} cx={x+d*122} cy={y-26*d*d+3*sin(t*4+i)} r={(20+i*7%12)*k}/>})}</g>
/** 桶裡的包子：前五顆在他後面、後六顆在他前面 */
const LOAF:Point[]=[[-96,-6],[-44,-34],[8,-46],[62,-34],[104,-6],[-108,34],[-66,52],[-20,62],[28,62],[72,50],[110,32]]
/** 地上那兩顆 */
const SPILL:Point[]=[[74,FLOOR+20],[478,FLOOR+24]]
const LIFT=52
/** 等著他選字的樣子：包子滿出來、楊捷睿被頂在上面。hop 給每顆自己的彈跳 */
function Loaves({t,k,hop=()=>0,front}:{t:number;k:(i:number)=>number;hop?:(i:number)=>number;front:boolean}){
  return <>{LOAF.map(([x,y],i)=>(i>4)===front&&k(i)>0&&<Bun key={i} x={TUB+x} y={RIM+y+40+2*sin(t*3+i)} size={104*Math.min(1,k(i))} hop={hop(i)} shadow={false} r={8*sin(i*4)}/>)}</>
}

function Bath({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),W:Point=[566,104],RIP=1.62,TURN=1.8,S=325
  const home:Point=[W[0]+RAD.泡[0]*150,W[1]+RAD.泡[1]*150]
  const x=track(t,[[0,940],[.3,900],[.98,735],[1.16,home[0]+134],[RIP,home[0]+142],[2.02,676],[4.35,676],[5.35,980]]),pull=t>=1.16&&t<RIP
  const hop=t<.98?0:t<1.16?170*k(.98,.18):t<RIP?170+7*sin(t*36):t<2.02?170*(1-k(RIP,.4)**2):t<2.9?20*abs(sin(t*6)):t>4.35?step(t,14):t>3.15&&t<3.6?13*abs(sin(t*9)):0
  const act=poses(t,[[0,'sneak'],[.98,'grab'],[RIP,'slip'],[2.04,'loot'],[2.85,'giggle'],[3.62,'dizzy'],[4.05,'surprised'],[4.35,'flee']])
  const hand=on(x,FLOOR-hop,S,.36,.2),bag=on(x,FLOOR-hop,S,.53,.72),stuff=e(2.72,.34),fly=k(RIP,.42),pt=t<RIP?home:t<2.04?lerp(home,hand,fly):lerp(hand,bag,stuff)
  const grow=(i:number)=>{const u=k(TURN+(i*5%11)*.075,.3);return u<=0?0:u+.3*sin(PI*u)},lift=LIFT*e(TURN+.15,.7)
  const lob=k(3.05,.56),cap=hat(x,FLOOR-hop,S,act.pose,t>=4.35),spill=(i:number)=>k(2.35+i*.3,.55)
  return <View z={track(t,[[0,1.16],[.7,1.16],[1.1,1],[1.75,1],[2.2,1.05],[3.1,1.05],[3.6,1],[4.9,1],[5.4,1.12],[6.2,1]])} x={track(t,[[0,300],[1.1,400],[2.2,430],[3.6,400],[4.9,400],[5.4,300]])} y={track(t,[[0,190],[1.1,225],[2.2,200],[3.6,225]])} q={shake(t,3.6,.2)}>
    <Room t={t}/>
    <Glow x={W[0]} y={W[1]} r={118} t={t} k={1-e(RIP,.3)}/>
    <Tile char="泡" x={track(t,[[2.1,W[0]],[2.85,FOAM[0]]])+(pull?5*sin(t*44):0)} y={track(t,[[2.1,W[1]],[2.85,FOAM[1]]])-50*a(2.1,.75)} size={track(t,[[2.1,150],[2.85,118]])} hide={t<RIP?[]:'rad'} hot={t>.6&&t<RIP?'rad':[]} r={(pull?7*sin(t*41):4*sin(t*3))+(t>RIP?18*sin((t-RIP)*10)*Math.exp(-(t-RIP)*2):0)}/>
    <Tub fill={<InTub color={`rgb(${mix(79,240,e(TURN,.5))},${mix(195,226,e(TURN,.5))},${mix(238,196,e(TURN,.5))})`}/>} over={<><Loaves t={t} k={grow} front/><Foam k={1-e(TURN-.05,.35)} t={t}/>
      {spill(0)>0&&<Bun x={mix(TUB-90,SPILL[0][0],spill(0))} y={mix(RIM,SPILL[0][1],spill(0)**2)-90*sin(PI*spill(0))} size={104} r={-360*spill(0)} sq={.25*a(2.86,.2)}/>}
      {spill(1)>0&&<Bun x={mix(TUB+90,SPILL[1][0],spill(1))} y={mix(RIM,SPILL[1][1],spill(1)**2)-90*sin(PI*spill(1))} size={104} r={360*spill(1)} sq={.25*a(3.16,.2)}/>}</>}>
      <Loaves t={t} k={grow} front={false}/>
      <C who="yang" act={poses(t,[[0,'happy'],[.55,'laugh'],[1.1,'yawn'],[1.68,'surprised'],[2.5,'slip'],[3.1,'angry'],[4,'cry'],[5.2,'lift']])} x={TUB+(t<1.6?14*sin(t*4):0)} y={RIM+106-lift*.5-16*a(TURN+.2,.5)} size={262} right={t<5.2} t={t} r={t<1.6?6*sin(t*4):5*sin(t*6)*e(2,.3)} shadow={false}/>
    </Tub>
    {t<TURN+.4&&seq(8).map(i=>{const u=(t*.42+i*.171)%1;return <Bubble key={i} x={TUB-150+i*43+12*sin(t*2+i)} y={RIM-190*u} r={(12+i%3*8)*sin(PI*u)} t={t} i={i} o={1-k(TURN,.4)}/>})}
    <C who="inkthief" aura={false} act={act} x={x+(pull?5*sin(t*46):0)} y={FLOOR} size={S} right={t>=4.35} t={t} hop={hop} r={pull?8:t>2.1&&t<2.8?6*sin(t*7):t>3.6&&t<4.05?6*sin(t*20):0} squash={.2*a(2,.24)+.24*a(3.6,.24)} flip={t>=RIP&&t<2.02?360*k(RIP,.4):undefined}/>
    {t>=1.16&&t<3.07&&<Part c="泡" x={pull?home[0]+22*k(1.16,.46):pt[0]} y={pt[1]} size={mix(t<2.04?150:200,14,stuff)} sx={pull?1+.8*k(1.16,.46):1} r={t<2.04?360*fly:8*sin(t*6)}/>}
    {/* 一顆包子彈出去，正好蓋在他頭上 */}
    {lob>0&&<Bun x={lob<1?mix(TUB+60,676,lob):cap[0]} y={lob<1?mix(RIM,FLOOR-.55*S,lob)-150*sin(PI*lob):cap[1]} size={116} r={lob<1?400*lob:-8+6*sin(t*9)} shadow={false} sq={.25*a(3.6,.2)}/>}
    <Impact x={home[0]} y={home[1]} k={k(RIP,.36)} power={.4}/><Flour x={TUB} y={RIM+10} k={k(TURN+.05,.6)} s={1.2}/><Pop x={hand[0]} y={hand[1]} k={k(2.08,.45)}/><Pop x={bag[0]} y={bag[1]} k={k(3.06,.35)} color="#ff9ac2"/>
  </View>
}

/** 大浪象身後捲起來的浪頭 */
function Curl({x,y,s,w=1,t}:{x:number;y:number;s:number;w?:number;t:number}){
  return s<=.02?null:<At x={x} y={y} s={s} w={w} r={2*sin(t*2.6)}><path d="M-190 30Q-150 -40 -118 -140Q-78 -276 44 -268Q140 -254 132 -170Q104 -216 58 -200Q8 -176 34 -96Q58 -22 150 30Z" fill="#1673c8" stroke="#0d4b8c" strokeWidth="8" strokeLinejoin="round"/>
    <path d="M-128 24Q-92 -60 -76 -138Q-44 -232 40 -234Q-18 -186 -14 -108Q-10 -30 40 24Z" fill="#3dbcf2"/><path d="M-60 16Q-52 -70 -42 -130" fill="none" stroke="#c9f5ff" strokeWidth="13" strokeLinecap="round"/>
    {[[132,-172,22],[110,-206,20],[74,-232,24],[30,-252,20],[-14,-252,17]].map(([a,b,r],i)=><circle key={i} cx={a} cy={b+4*sin(t*7+i)} r={r} fill="#fff" stroke="#9be8ff" strokeWidth="4"/>)}</At>
}
const Drops=({x,y,k,n=14,s=1}:{x:number;y:number;k:number;n?:number;s?:number})=>k<=0||k>=1?null:<g fill="#9be8ff" stroke="#3aa5e2" strokeWidth="3">{seq(n).map(i=>{const a=-PI*(.06+.88*(i+.5)/n),d=(150+i*37%90)*s
  return <circle key={i} cx={x+cos(a)*d*k*1.2} cy={y+sin(a)*d*k+190*s*k*k} r={(8+i%3*5)*(1-k*.5)*s}/>})}</g>

function Help({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),LAND=1.12,S=400
  // 咚、咚、砰。整間浴室跳起來，他在浪頭前面亮相；一顆包子塞住鼻子，噴出去剛好餵到楊捷睿
  const beat=(i:number)=>[.28,.66].reduce((h,at)=>h+bounce(t-at-i*.012,20,9,7),0)+bounce(t-LAND-i*.03,150-i*4,5,1.7)
  const plug=k(3.15,.4),STUCK=3.55,OUT=4.42,shot=k(OUT,.72)
  const hop=t<LAND?640*(1-k(LAND-.34,.34)):t>5&&t<5.6?12*abs(sin(t*9)):0
  const act=poses(t,[[0,'jump'],[LAND,'stomp'],[1.5,'show'],[2.4,'point'],[3,'spout'],[5.05,'laugh'],[5.75,'idle']]),nose=on(WAVE_AT,FLOOR,S,.385,.13)
  const mouth:Point=[TUB+14,RIM-22]
  return <View z={track(t,[[0,1],[1.3,1],[1.7,1.1],[2.6,1.14],[3.2,1.04],[5,1.02]])} x={track(t,[[1.3,480],[1.7,620],[2.6,620],[3.2,480]])} y={track(t,[[1.3,225],[1.7,205],[3.2,215]])} q={shake(t,.28,.05)??shake(t,.66,.15)??shake(t,LAND,1)}>
    <Room t={t}/>
    <Curl x={WAVE_AT+128} y={FLOOR} s={1.12*e(1.45,.35)*(1-e(2.75,.4))} w={-1} t={t}/><Curl x={WAVE_AT-136} y={FLOOR} s={1.12*e(1.55,.35)*(1-e(2.75,.4))} t={t+1}/>
    <ellipse cx={WAVE_AT} cy={FLOOR+4} rx={150*k(.2,LAND-.2)} ry={16*k(.2,LAND-.2)} fill="#1d183855"/>
    {t>LAND&&seq(8).map(i=><path key={i} d={`M${WAVE_AT+(i-3.5)*38} ${FLOOR+4}l${(i-3.5)*22} ${12+i%3*10}`} stroke="#8a5a38" strokeWidth={8*(1-k(5.2,.6))} strokeLinecap="round"/>)}
    <Tub fill={<InTub color="#f0e2c4"/>} y={FLOOR+8-beat(0)*.14} over={<><Loaves t={t} k={()=>1} hop={i=>beat(i)} front/>{SPILL.map(([x,y],i)=><Bun key={i} x={x} y={y} size={104} hop={beat(12+i)*1.1} sq={.05*sin(t*6+i)}/>)}</>}>
      <Loaves t={t} k={()=>1} hop={i=>beat(i)} front={false}/>
      <C who="yang" act={poses(t,[[0,'lift'],[.3,'surprised'],[LAND,'jump'],[1.7,'happy'],[3.6,'laugh'],[4.7,'drool'],[5.1,'eat'],[5.8,'happy']])} x={TUB} y={RIM+106-LIFT*.5} size={262} right t={t} hop={beat(6)*.7} r={5*sin(t*5)} shadow={false}/>
    </Tub>
    <Tile char="泡" x={FOAM[0]} y={FOAM[1]-beat(3)*.2} size={118} hide="rad" r={4*sin(t*3)+beat(3)*.1}/>
    <Impact x={WAVE_AT} y={FLOOR-20} k={k(LAND,.5)} power={1.2} color="#c9f5ff"/><C who="waveelephant" act={act} x={WAVE_AT} y={FLOOR} size={S} t={t} hop={hop} r={t>STUCK&&t<OUT?3*k(STUCK,.5)*sin(t*46):0} squash={.24*a(LAND,.3)+(t>STUCK&&t<OUT?.17*k(STUCK+.1,.7):0)-.16*a(OUT,.3)} shadow={t>LAND}/>
    {sides.map(d=><Drops key={d} x={WAVE_AT+d*90} y={FLOOR-10} k={k(LAND+.02,.85)} s={1.1}/>)}
    {t>=3&&t<STUCK&&seq(7).map(i=>{const u=(t*1.6+i/7)%1;return <circle key={i} cx={nose[0]+(i-3)*20*u} cy={nose[1]-86*sin(PI*u*.8)} r={8+i%3*3} fill="#9be8ff" stroke="#3aa5e2" strokeWidth="3"/>})}
    {plug>0&&shot<1&&<Bun x={t<OUT?nose[0]:mix(nose[0],mouth[0],shot)} y={(t<OUT?mix(-60,nose[1]+16,plug**2)+(t>STUCK?.17*k(STUCK+.1,.7)*.8*S:0):mix(nose[1]+20,mouth[1]+24,shot)-130*sin(PI*shot))} size={t<OUT?92:mix(92,70,shot)} shadow={false} r={t<OUT?0:-700*shot} sq={.3*a(STUCK,.2)}/>}
    <Drops x={nose[0]} y={nose[1]} k={k(OUT,.8)} s={.9}/><Drops x={nose[0]} y={nose[1]} k={k(OUT+.14,.8)} s={.6}/>
    <Pop x={nose[0]} y={nose[1]} k={k(OUT,.4)}/><Pop x={mouth[0]} y={mouth[1]} k={k(OUT+.72,.4)}/>
  </View>
}

/** 一層水面：y 是水面高度，一直到畫面底 */
const Sea=({y,t,color,amp=9,lane=0,foam=true}:{y:number;t:number;color:string;amp?:number;lane?:number;foam?:boolean})=>{
  const line=seq(23).map(i=>`${i?'L':'M'}${-60+i*42} ${(y+amp*sin(i*.85+t*3.1+lane*2)+amp*.5*sin(i*1.7-t*2.2)).toFixed(1)}`).join('')
  return <><path d={`${line}L880 540H-60Z`} fill={color}/>{foam&&<path d={line} fill="none" stroke="#e6fbff" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round"/>}</>
}
/** 一道大浪從右邊掃到左邊，蓋住整個畫面的時候換場。x 是浪頭 */
function Sweep({x,t}:{x:number;t:number}){
  if(x>860||x<-1160)return null
  const edge=(at:number,d:number)=>seq(12).map(i=>[at+d*(26*sin(i*1.1+t*9)+40*sin(i*.31)),-70+i*56] as Point),l=edge(x,1),r=edge(x+1060,1)
  const join=(p:Point[])=>p.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')
  return <><path d={`M${join(l)}L${join([...r].reverse())}Z`} fill="#2f9fe0" stroke="#0d4b8c" strokeWidth="8"/>
    {seq(4).map(i=><path key={i} d={`M${x+130+i*200} ${60+i*97%340}q60 -26 130 0t130 0`} fill="none" stroke="#9be8ff" strokeWidth="14" strokeLinecap="round"/>)}
    {/* 水蓋滿畫面的那半秒：他抱著包子在水裡翻跟斗、魚也被捲進來，不要只剩一片藍 */}
    <At x={x+520} y={222} r={-t*250}><image href="/hero/yang/slip.png" x="-125" y="-135" width="250" height="250"/></At>
    {[[250,110,96,'fish'],[300,350,120,'bun-run'],[760,96,120,'bun-run'],[800,338,104,'fish']].map(([dx,dy,s,name],i)=><At key={'w'+i} x={x+Number(dx)} y={Number(dy)+16*sin(t*8+i)} r={(i%2?-1:1)*t*150}><image href={`/props/${name}.png`} x={-Number(s)/2} y={-Number(s)/2} width={s} height={s}/></At>)}
    {l.map(([a,b],i)=><circle key={i} cx={a+6} cy={b} r={27+i%3*7} fill="#fff" stroke="#9be8ff" strokeWidth="5"/>)}</>
}

function WaterPage({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.09+.08*p),{k,ease:e,arc:a}=timing(t),S=400,river=c==='河'
  const nose=on(WAVE_AT,FLOOR,S,.095,.44),target:Point=[TUB+36,RIM+6]
  const inside=(eact:{pose:string;since:number},more:{yang:ReactNode;loaf:(i:number)=>number;front?:ReactNode;late?:ReactNode;water?:string;foam?:number;slot?:number;ex?:number;ehop?:number;er?:number},zoom?:{z:number;x:number;y:number})=><View q={shake(raw,HIT,p)} z={zoom?.z??track(t,[[0,1],[.9,1.06],[1.6,1.1],[2.3,1]])} x={zoom?.x??430} y={zoom?.y??220}>
    <Room t={t}/>
    <Tub fill={<InTub color={more.water??'#f0e2c4'}/>} over={<><Loaves t={t} k={more.loaf} front hop={i=>bounce(t-HIT-i*.02,60+70*p,6,2)}/>{more.front}<Foam k={more.foam??0} t={t}/>{SPILL.map(([x,y],i)=>more.loaf(12+i)>0&&<Bun key={i} x={x} y={y} size={104*Math.min(1,more.loaf(12+i))} hop={bounce(t-HIT-.1,60,6,2)} sq={.05*sin(t*6+i)}/>)}</>}>
      <Loaves t={t} k={more.loaf} front={false} hop={i=>bounce(t-HIT-i*.02,60+70*p,6,2)}/>{more.yang}
    </Tub>
    <C who="waveelephant" act={eact} x={WAVE_AT+(more.ex??0)} y={FLOOR} size={S*(raw>.35&&raw<1?1+.07*k(.35,.5):1)} t={t} hop={more.ehop??0} r={more.er??(raw>=1&&t<1.7?3:0)}/>
    {raw>.35&&raw<1&&seq(6).map(i=>{const u=(raw*2.4+i/6)%1,q=lerp([nose[0]-120+i*9,nose[1]-90+i*34],nose,u);return <circle key={i} cx={q[0]} cy={q[1]} r={9*(1-u)+3} fill="#9be8ff"/>})}
    {raw>=1&&t<2.75&&<Water from={nose} to={target} k={Math.min(1,((raw-1)/.46)**1.2)} t={raw} power={p} fade={k(2.45,.28)}/>}
    <Impact x={target[0]+10} y={target[1]+44} k={k(HIT,.4)} power={p*.7} color="#c9f5ff"/><Drops x={target[0]} y={target[1]} k={k(HIT,.9)} n={16} s={1+.6*p}/>
    {more.late}
    <WordShot c={c} t={raw<HIT?raw:t} slot={FOAM} hand={[nose[0]+4,nose[1]]} target={[478,92]} path={u=>lerp([nose[0]+4,nose[1]],target,u)} size={118} rise={0}/>
    {(more.slot??0)>0&&<g opacity={more.slot}><Tile char="泡" x={FOAM[0]} y={FOAM[1]} size={118} hide="rad" r={4*sin(t*3)}/></g>}
  </View>
  const yangAt=(pose:{pose:string;since:number},dy=0,r=5*sin(t*5),dx=0,hop=0)=><C who="yang" act={pose} x={TUB+dx} y={RIM+106-LIFT*.5+dy} size={262} right t={t} hop={hop} r={r} shadow={false}/>
  if(river){
    // 河：水多到衝出浴室，整條街變成河。大家漂著玩，可是沒有泡泡，包子也還是包子
    const IN=2.64,OUTT=6.76,slide=(at:number)=>t<at?900:mix(880,-1180,k(at,.95)),x1=slide(2.16),x2=slide(6.28)
    if(t<IN||t>=OUTT){
      const after=t>=OUTT
      return <>{inside(after?poses(t,[[6,'laugh'],[7.2,'idle']]):poses(raw,[[0,'idle'],[.32,'inhale'],[.98,'blast']]),{
        yang:yangAt(after?poses(t,[[6,'dizzy'],[7.35,'cold']]):poses(t,[[0,'happy'],[HIT,'surprised'],[1.9,'slip']]),0,after?6*sin(t*8):5*sin(t*5)),
        loaf:()=>1,water:'#4fc3ee',slot:after?1:0,
        front:<>{!after&&t>HIT&&sides.map(d=><path key={d} d={`M${TUB+d*120} ${RIM+4}Q${TUB+d*190} ${RIM+20} ${TUB+d*182} ${FLOOR+30}L${TUB+d*126} ${FLOOR+30}Q${TUB+d*140} ${RIM+80} ${TUB+d*96} ${RIM+40}Z`} fill="#3dbcf2" stroke="#1673c8" strokeWidth="5" opacity={e(1.6,.2)}/>)}{after&&<At x={TUB-6} y={RIM-128} r={8*sin(t*12)}><image href="/props/fish.png" x="-42" y="-42" width="84" height="84"/></At>}</>,
        late:!after&&t>1.6?<Sea y={mix(470,250-90*p,e(1.6,.95))} t={t} color="#2f9fe0"/>:after?<Sea y={mix(400,480,e(OUTT,.7))} t={t} color="#2f9fe0"/>:null,
      })}<Sweep x={after?x2:x1} t={t}/></>
    }
    const amp=7+12*p,wave=(x:number,s=1)=>s*amp*sin(x*.013+t*3.1),level=G-64-26*p
    const shark=e(4.75,.35)*(1-e(6.1,.35)),scare=t>4.95
    const flow=(from:number,v:number)=>((from-v*(t-IN))%1100+1100)%1100-150
    return <><View z={track(t,[[IN,1.12],[3.6,1.26],[4.8,1.26],[5.3,1.16]])} x={430} y={285}>
      <Town t={t} shopLit={1} folks={<C who="three" act={cycle(t,.8,['happy','surprised'])} x={690} y={360} size={150} t={t} shadow={false}/>}/>
      <Sea y={level-46} t={t} color="#1f7fcf" amp={amp} lane={1}/>
      {seq(3+Math.round(4*p)).map(i=><Bun key={i} x={flow(130+i*173,46+i*7)} y={level+14+wave(i*170)} size={96} r={14*sin(t*3+i)} shadow={false}/>)}
      <C who="shark" act={still(t<5.3?'idle':'happy')} x={track(t,[[4.7,672],[6.3,610]])} y={level+330-250*shark} size={330} t={t} r={6*sin(t*4)} shadow={false}/>
      <Sea y={level-10} t={t} color="#2f9fe0" amp={amp} lane={2}/>
      <C who="waveelephant" act={scare?poses(t,[[4.9,'swim'],[4.95,'surprised'],[5.5,'swim']]):still('swim')} x={track(t,[[IN,300],[4.3,190],[4.95,196],[5.4,196],[6.7,60]])} y={level+(scare&&t<5.5?120:62)+wave(560)} size={350} t={t} r={4*sin(t*6)} shadow={false}/>
      {/* 偷字怪也被沖出來，墨水遇到水，越洗越淡 */}
      <C who="inkthief" act={still('melt')} x={track(t,[[3,860],[5.2,560],[6.7,330]])} y={level+22+wave(300)} size={270} t={t} r={9*sin(t*7)} shadow={false}/>
      <C who="yang" act={poses(t,[[IN,'jump'],[3.4,'happy'],[4.3,'jump'],[4.95,'surprised'],[5.4,'flee'],[6.2,'laugh']])} x={track(t,[[IN,480],[4.9,420],[5.4,420],[6.7,300]])+16*sin(t*2.2)} y={level+116+wave(400)} size={300} right={t>4.95&&t<5.35} t={t} r={8*sin(t*4)} hop={t<4.9?26*abs(sin(t*3.4)):0} shadow={false}/>
      <Sea y={level+34} t={t} color="#46b8f0" amp={amp} lane={3}/><Sea y={level+88} t={t} color="#7ad4fa" amp={amp*.7} lane={4} foam={false}/>
      {seq(5).map(i=><path key={i} d={`M${flow(i*230,150)} ${level+66+i*17%50}q24 -12 48 0t48 0`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".75"/>)}
      <Drops x={672} y={level} k={k(4.8,.8)} s={1.3}/></View><Sweep x={t<5?x1:x2} t={t}/></>
  }
  // 泡：包子一顆一顆變成泡泡，楊捷睿坐進最大的那一顆飄起來
  const turnAt=(i:number)=>1.62+(i*5%14)*.07,loaf=(i:number)=>1-k(turnAt(i),.16),sink=LIFT*.5*e(1.7,.5)
  const RIDE=3.2,BURST=6.02,ride=t>=RIDE&&t<BURST,R=128*e(RIDE-.35,.5),n=9+Math.round(20*p)
  const bx=track(t,[[RIDE,TUB],[4.75,404],[5.35,250],[BURST,TUB+60]]),by=track(t,[[RIDE,RIM-30],[4.1,180],[4.78,214],[5.3,140],[BURST,160]])+8*sin(t*3)
  const fall=k(BURST,.36),yact=poses(t,[[0,'happy'],[HIT,'surprised'],[2.2,'happy'],[RIDE,'laugh'],[4.2,'happy'],[5.05,'jump'],[5.5,'laugh'],[BURST,'slip'],[6.4,'surprised'],[6.85,'laugh'],[7.4,'happy']])
  const eact=poses(raw,[[0,'idle'],[.32,'inhale'],[.98,'blast'],[2.75,'laugh'],[3.9,'happy'],[4.72,'reach'],[5.3,'laugh'],[5.75,'point'],[6.12,'surprised'],[6.9,'laugh'],[7.4,'happy']])
  return inside(eact,{
    yang:ride||t>=BURST&&fall<1?null:yangAt(yact,sink+(t>=6.38?-10*abs(sin((t-6.38)*6)):0),6*sin(t*4)),loaf,water:'#4fc3ee',foam:e(1.95,.7),slot:0,ex:-60*e(4.3,.4)+30*e(6.05,.3),
    ehop:t>6.9?22*abs(sin(t*7)):0,er:t>5.5&&t<6.05?-3:0,
    late:<>
      {[...LOAF,...SPILL.map(([x,y])=>[x-TUB,y-RIM-40] as Point)].map(([x,y],i)=>{const u=k(turnAt(i),2.6);return u>0&&u<1&&<Bubble key={'b'+i} x={TUB+x*(1+1.9*u**.6)+(x<0?-70:70)*Math.min(1,u*5)+18*sin(t*2+i)} y={RIM+y-(RIM+y+70)*u**1.3} r={(34+i%3*12)*Math.min(1,u*9)} t={t} i={i}/>})}
      {t>1.9&&seq(n).map(i=>{const w=((t-1.9)*(.2+i%4*.035)+i*.137)%1;return t-1.9>(i%7)*.12&&<Bubble key={i} x={(i*157+30)%800+18*sin(t*1.6+i)} y={470-540*w} r={(13+i*11%30)*(1+.35*p)} t={t} i={i} o={.92}/>})}
      {(t>RIDE-.35&&t<BURST)&&<>{ride&&<C who="yang" act={yact} x={bx} y={by+92} size={218} right t={t} r={10*sin(t*2.4)} shadow={false}/>}<Bubble x={ride?bx:TUB} y={ride?by:RIM-30} r={R*(1+.16*a(4.78,.4))} t={t} i={1} clear/></>}
      {t>=BURST&&fall<1&&<C who="yang" act={yact} x={mix(bx,TUB,fall)} flip={-360*fall} y={mix(by+92,RIM+106,fall**2)} size={mix(218,262,fall)} right t={t} shadow={false}/>}
      <Pop x={bx} y={by} k={k(BURST,.42)} color="#c9f5ff"/><Drops x={TUB} y={RIM} k={k(BURST+.34,.95)} n={18} s={1.5}/>
      {/* 濺出來的泡沫變成兩個人的白鬍子 */}
      {t>6.7&&<g fill="#fff" stroke="#bfe6f2" strokeWidth="3">{seq(6).map(i=><circle key={i} cx={TUB+30+(i-2.5)*17} cy={RIM+10-sink*0+16*sin(PI*i/5)-10*abs(sin((t-6.38)*6))} r={15*e(6.7,.25)}/>)}{seq(6).map(i=><circle key={'e'+i} cx={WAVE_AT-30+(i-2.5)*24} cy={FLOOR-(t<7.4?.67:.73)*S-14*sin(PI*i/5)-(t>6.9?22*abs(sin(t*7)):0)} r={(18+i%2*7)*e(6.75,.25)}/>)}</g>}
    </>,
  },{z:track(t,[[0,1],[.9,1.06],[1.6,1.1],[2.3,1],[3.4,1.08],[4.6,1.04],[6,1]]),x:track(t,[[0,430],[3.4,360],[6,400]]),y:track(t,[[0,220],[3.4,190],[6,225]])})
}

// ── 第四段：火牙狼來了、他躲在哪裡 ──
const WOLF=560, WOLF_END=470, WOLF_SIZE=370
function WolfPage({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),CUT=1.46
  const wx=track(t,[[0,1010],[.62,1000],[1.02,WOLF+20],[1.3,WOLF],[5.1,WOLF],[5.65,WOLF_END]])
  const wact=poses(t,[[0,'dash'],[1.02,'ready'],[CUT,'slash'],[2.05,'show'],[3.05,'smug'],[3.5,'point'],[4.35,'laugh'],[4.85,'surprised'],[5.12,'dash'],[5.6,'angry']])
  // 偷字怪：嚇飛、躲到太細的燈柱後面、把自己捲成一顆球滾走
  const tx=track(t,[[0,340],[.6,340],[1.05,250],[1.9,232],[2.35,232],[2.8,140],[4.2,140],[4.9,140],[5.7,-190]])
  const tact=poses(t,[[0,'loot'],[.55,'surprised'],[1.02,'slip'],[1.5,'duck'],[2.3,'flee'],[2.82,'cold'],[3.55,'surprised'],[3.95,'scared'],[4.3,'hide']])
  const roll=t>4.75?-620*k(4.75,.95)**1.4:0,ball=t>=4.3
  return <View z={track(t,[[0,1.04],[.6,1.02],[1.9,1.02],[2.2,1.32],[2.75,1.32],[3.05,1]])} x={track(t,[[0,340],[.6,400],[1.9,420],[2.2,580],[2.75,560],[3.05,400]])} y={track(t,[[0,240],[2.2,230],[3.05,225]])} q={shake(t,CUT+.1,.6)}>
    <Town t={t} lit={1-.8*e(5.2,.7)} lamps={1-e(5.1,.4)} shopLit={1-.8*e(5.4,.5)}/>
    <Glow x={wx+30} y={240} r={300} t={t} k={e(.35,.5)*(1-.35*e(3,.5))} color="#ff8a3c"/>
    {/* 亮相：背後兩道火柱 */}
    {t>1.95&&t<3.3&&sides.map(d=><Flame key={d} x={WOLF+d*128} y={G+6} to={[WOLF+d*(150+10*sin(t*5)),70]} width={86} reach={e(2,.3)*(1-e(2.9,.35))} t={t+d}/>)}
    {t>.62&&t<1.35&&<Flame x={wx+110} y={G-70} to={[wx+430,G-50]} width={120} reach={1-k(1.02,.3)} t={t}/>}
    <Speed t={t} k={e(.62,.1)*(1-e(1.05,.2))}/>
    {!ball&&<C who="inkthief" act={tact} x={tx} size={330} right={t>=.55&&t<2.3||t>=2.82} t={t} hop={t<.55?22*abs(sin(t*7)):t<1.02&&t>.7?70*sin(PI*k(.7,.32)):t>2.3&&t<2.82?step(t,14):0} r={(t>2.82&&t<4.3?3*sin(t*40):t>1.05&&t<1.5?12:0)}/>}
    {t<.55&&['跑','抱','泡'].map((w,i)=><Part key={w} c={w} x={340+(i-1)*92} y={112-40*abs(sin(t*6+i*1.1))} size={128} r={14*sin(t*5+i)}/>)}
    {t>=.55&&t<1.15&&['跑','抱','泡'].map((w,i)=>{const u=k(.55,.6);return <Part key={w} c={w} x={mix(340+(i-1)*92,250,u)} y={mix(100,G-90,u)-60*sin(PI*u)} size={128*(1-.88*u)} r={360*u}/>})}
    {/* 燈柱畫在他前面：太細了，斗篷整片露在外面 */}
    {t>2.55&&<Lamp x={LAMPS[3]} t={t} on={1-e(5.1,.4)}/>}
    {ball&&<g transform={`rotate(${roll} ${tx} ${G-.24*420})`}><C who="inkthief" act={{pose:'hide',since:t-4.3}} x={tx} size={430} right t={t} r={t<4.75?4*sin(t*44):0} shadow={t<4.75}/></g>}
    <Impact x={WOLF} y={G-120} k={k(2.05,.5)} power={1.2} color="#ffb02e"/>
    <C who="firewolf" act={wact} x={wx} size={WOLF_SIZE} t={t} hop={t<1.02||t>5.12&&t<5.6?step(t,10):t>3.5&&t<5?16*abs(sin(t*8)):0} r={t>1.02&&t<1.3?8:t>3.05&&t<3.5?-4+6*k(3.05,.4):0} squash={.12*a(1.02,.3)-.1*a(2.05,.3)}/>
    <Slash x={WOLF-110} y={G-150} k={k(CUT,.62)} power={.75}/>
    {t>CUT+.12&&t<2.1&&seq(6).map(i=>{const u=k(CUT+.14+i*.03,.42);return u>0&&u<1&&<circle key={i} cx={240-90*u+i*8} cy={120-60*u+i*9} r={9*(1-u)} fill={i%2?'#ffb02e':'#ff5a1f'}/>})}
    {t>4.8&&seq(5).map(i=>{const at=120-i*52;return t>4.95+i*.12&&<ellipse key={i} cx={at} cy={G+8+i%2*6} rx={16-i} ry="6" fill="#241d49"/>})}
  </View>
}

/** 那堆包子：後排、中排、前排。中間最大那顆就是他。座標是離堆中心多遠 */
const HEAP:[number,number,number][]=[[-70,-132,150],[62,-136,150],[-142,-62,158],[146,-60,158],[4,-84,160],[-178,10,166],[178,12,166]]
/** 垮下來以後各自滾到哪裡 */
const FALL:Point[]=[[-94,-6],[92,-8],[-206,2],[246,0],[2,-16],[-304,16],[344,16]]
const SPY=214, SEEK=640
type Spy={eyes:number;look:number;dx?:number;hop?:number;sq?:number;r?:number;gone?:boolean}
function Heap({t,x=380,spy,hop=()=>0,tint=0,fall=0}:{t:number;x?:number;spy:Spy;hop?:(i:number)=>number;tint?:number;fall?:number}){
  return <>{HEAP.map(([dx,dy,s],i)=><Bun key={i} x={x+mix(dx,FALL[i][0],fall)} y={G+4+mix(dy,FALL[i][1],fall*fall)} size={s} hop={hop(i)+(fall<1?70*sin(PI*fall):0)} r={(i%2?5:-5)+Math.sign(dx)*360*fall} sq={.012*sin(t*3+i)} shadow={dy>0||fall>=1}/>)}
    {!spy.gone&&<Bun x={x+(spy.dx??0)} y={G+18} size={SPY} hop={spy.hop} sq={(spy.sq??0)+.014*sin(t*3)} r={spy.r} eyes={spy.eyes} look={spy.look}/>}
    {tint>0&&<Glow x={x} y={G-90} r={240} t={t} k={tint} color="#ff8a3c"/>}</>
}
const dim=.42
function Where({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),scroll=PILE_AT*e(.1,1.35)
  // 他東看西看、繞到後面、聞一聞；包子裡的金色眼睛一直跟著他，他一回頭就閉起來
  const wx=track(t,[[0,WOLF_END],[1.45,SEEK],[2.15,SEEK],[2.92,64],[3.2,138],[3.95,138],[4.2,64],[4.9,SEEK]]),right=t>=2.92&&t<3.95||t>=4.2&&t<4.9
  const wact=poses(t,[[0,'angry'],[.12,'walk'],[1.4,'peek'],[2.1,'sneak'],[3.1,'sniff'],[3.66,'think'],[3.95,'walk'],[4.9,'think'],[5.32,'listen'],[5.8,'ponder']])
  const shut=clamp(e(3.08,.12)-e(3.62,.16))+clamp(e(5.34,.1)-e(5.78,.14)),blink=a(2,.16)+a(4.62,.16),open=e(1.12,.22)*(1-shut)*(1-blink)
  const walking=t>.12&&t<1.4||t>2.15&&t<2.95||t>3.95&&t<4.9,near=t>=3&&t<3.95
  const spy:Spy={eyes:Math.max(open,t>1.12?.0:0),look:clamp((wx-128)/512)*2-1,hop:26*a(5.02,.28),dx:-16*e(5.02,.26)+16*e(5.9,.25),sq:near?.03*sin(t*40):0,r:near?1.5*sin(t*38):0}
  const wolf=<C who="firewolf" act={wact} x={wx} size={WOLF_SIZE} right={right} t={t} hop={walking?step(t,12,10):0} r={t>1.4&&t<2.1?-5+4*sin(t*4):0}/>
  return <View z={track(t,[[0,1],[1.1,1],[1.6,1.34],[2.05,1.34],[2.5,1],[4.75,1],[5.3,1.1]])} x={track(t,[[1.1,400],[1.6,430],[2.5,400]])} y={track(t,[[1.1,225],[1.6,280],[2.5,225]])}>
    <Town t={t} scroll={scroll} lit={.2} shopLit={.2} lamps={0} dark={dim}/>
    <Glow x={wx+50} y={270} r={210} t={t} color="#ff8a3c"/>
    {(t>=2.15&&t<2.92||t>=4.2&&t<4.9)&&wolf}
    <Heap t={t} x={380+scroll-PILE_AT} spy={spy} hop={i=>14*a(2.4+(6-i)*.05,.24)}/>
    {near&&t<3.62&&seq(3).map(i=>{const u=(t*1.9+i/3)%1;return <path key={i} d={`M${mix(330,268,u)} ${G-108+i*18}q-12 -10 -24 0`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={sin(PI*u)}/>})}
    {near&&seq(3).map(i=>{const u=(t*1.1+i/3)%1;return <path key={'s'+i} d="M0 -13Q11 4 0 10Q-11 4 0 -13Z" transform={`translate(${432+i*16} ${G-104-44*u}) rotate(28) scale(1.5)`} fill="#8fe0ff" stroke="#3a9fd4" strokeWidth="3" opacity={sin(PI*u)}/>})}
    {!(t>=2.15&&t<2.92||t>=4.2&&t<4.9)&&wolf}
    {t>4.85&&<At x={SEEK-84} y={110} s={e(4.85,.2)*(1-e(5.95,.2))} r={8*sin(t*5)}><path d="M-20 -20Q-18 -48 6 -46Q32 -42 26 -14Q20 0 4 8V22" fill="none" stroke={ink} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round"/><path d="M-20 -20Q-18 -48 6 -46Q32 -42 26 -14Q20 0 4 8V22" fill="none" stroke="#ffd84a" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/><circle cx="4" cy="46" r="11" fill="#ffd84a" stroke={ink} strokeWidth="6"/></At>}
  </View>
}

function Last({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),slot:Point=[380,96]
  const torch=on(SEEK,G,WOLF_SIZE,.31,.1),enter=<At x={slot[0]} y={slot[1]} s={1}><Pop x={0} y={0} k={k(0,.35)}/></At>
  const spyIdle:Spy={eyes:1,look:1}
  if(c==='燈'){
    const WX=560
    // 火飛到第一盞，一盞接一盞亮過來，最後照在那顆有眼睛的包子上
    const xs=LAMPS.map(w=>w+PILE_AT),gap=.3-.06*p,at=(i:number)=>HIT+.05+i*gap,lamp=(x:number)=>e(at(Math.max(0,xs.findIndex(v=>abs(v-x)<2))),.2)*(1+.35*p),lit=(x:number)=>.2+.8*e(HIT+.1+x/800*gap*3.4,.3),light=e(2.72,.25),POP=4.05
    const target:Point=[xs[0]+30,122]
    // 逃走：頂著包子跑到左邊，回頭把包子丟給火牙狼，揮揮手，捲成一顆球滾走
    const throws=k(6.02,.5),away=k(7.2,.75),ball=t>=7
    const hop=t<4.05?0:t<4.45?120*sin(PI*k(POP,.4)):t>4.95&&t<5.5?step(t,14):t>5.55&&t<5.95?20*abs(sin(t*9)):t>6.55&&t<7?44*abs(sin((t-6.55)*7)):0
    const tx=t<7.2?track(t,[[POP,380],[4.95,380],[5.5,170]]):mix(170,-240,away**1.4),right=t>=5.5
    const tact=poses(t,[[POP,'surprised'],[4.5,'scared'],[4.95,'flee'],[5.5,'giggle'],[5.95,'throw'],[6.55,'wave'],[7,'hide']]),cap=hat(tx,G-hop,330,tact.pose,right)
    const link=(i:number)=>{const u=k(at(i-1)+.04,gap);return u>0&&u<1&&<Ember key={i} x={mix(xs[i-1]+30,xs[i]+30,u)} y={122-60*sin(PI*u)} s={.42+.4*p} t={t} r={180}/>}
    return <View q={shake(raw,HIT,p*.6)} z={track(t,[[0,1],[2.6,1],[3,1.24],[3.9,1.24],[4.3,1.02],[6.2,1]])} x={track(t,[[2.6,400],[3,390],[4.3,400]])} y={track(t,[[2.6,225],[3,270],[4.3,225]])}>
      <Town t={t} scroll={PILE_AT} lit={lit} lamps={lamp} dark={dim*(1-e(1.7,1.1))}/>
      <Heap t={t} spy={{eyes:t<2.8?1:1.35-.1*abs(sin(t*9)),look:t<HIT?1:t<2.9?track(t,[[HIT,-1],[2.6,.6]]):sin(t*9),dx:track(t,[[3.05,0],[3.4,-46],[3.6,-46],[3.85,28]]),hop:t>3.05&&t<3.9?18*abs(sin(t*13)):0,sq:.1*sin(t*50)*e(3.85,.18),gone:t>=POP}} fall={k(POP,.6)} hop={i=>bounce(t-POP-.6-i*.02,46,8,3)}/>
      <C who="firewolf" act={poses(t,[[0,'ponder'],[.3,'torch'],[.98,'slash'],[1.9,'show'],[2.9,'point'],[4.1,'stomp'],[5,'walk'],[5.5,'angry'],[6.05,'surprised'],[6.52,'dizzy'],[6.95,'surprised'],[7.25,'laugh']])} x={mix(SEEK,WX,e(5,.5))} size={WOLF_SIZE} t={t} hop={t>5&&t<5.5?step(t,12):t>7.2?16*abs(sin(t*8)):0}/>
      {raw>=1&&raw<HIT&&<Ember x={mix(torch[0],target[0],((raw-1)/.5)**1.5)} y={mix(torch[1],target[1],((raw-1)/.5)**1.5)} s={.95+.7*p} t={t}/>}
      {light>0&&[xs[1]+30,xs[2]+30].map((x,i)=><path key={i} d={`M${x-14} 128L${380-128} ${G+12}Q380 ${G+34} ${380+128} ${G+12}L${x+14} 128Z`} fill="#fff0a8" opacity={(.12+.08*p)*light*(1-e(4.9,.4))}/>)}
      {[1,2,3].map(link)}{xs.map((x,i)=><Pop key={i} x={x+30} y={122} k={k(at(i),.4)}/>)}
      {t>=POP&&<>{ball?<g transform={`rotate(${-660*away**1.4} ${tx} ${G-101})`}><C who="inkthief" act={tact} x={tx} size={420} right t={t} r={t<7.2?4*sin(t*44):0} shadow={t<7.2}/></g>
        :<C who="inkthief" act={tact} x={tx} size={330} right={right} t={t} hop={hop} r={t>4.5&&t<4.95?3*sin(t*40):0}/>}
        {t<6.02&&<Bun x={cap[0]} y={cap[1]} size={104} shadow={false} r={-10+5*sin(t*8)}/>}</>}
      <Impact x={380} y={G-90} k={k(POP,.42)} power={.6}/><Flour x={380} y={G-90} k={k(POP,.7)} s={1.4}/><Impact x={target[0]} y={target[1]} k={k(HIT,.4)} power={p*.6} color="#ffe9a8"/>
      {throws>0&&<Bun x={mix(200,WX+2,throws)} y={mix(130,136,throws)-70*sin(PI*throws)+(t>6.52&&t<6.95?96:0)-(t>7.2?16*abs(sin(t*8)):0)} size={mix(100,112,throws)} r={throws<1?500*throws:6*sin(t*8)} shadow={false} sq={.25*a(6.52,.2)}/>}
      {enter}<WordShot c={c} t={raw<HIT?raw:t} slot={slot} hand={torch} target={[target[0]+66,target[1]+64]} path={u=>lerp(torch,target,u)} rise={0} size={140}/>
    </View>
  }
  if(c==='火'){
    // 一大口火把包子全蒸熱，熱氣散開，大家已經坐成一排在吃；他在包子裡熱到受不了，自己也吃了起來
    const hand=on(SEEK,G,WOLF_SIZE,.1,.36),cloud=clamp(k(2.05,.42)-k(2.52,.5)),SEAT=2.5,sit=t>=SEAT,POP=5.3
    const seats:[string,number,number,string[]][]=[['waveelephant',70,300,['sit','happy','sit','laugh']],['ironmonkey',188,286,['happy','eat','laugh','full']],['yang',300,250,['drool','eat','full','eat']],['three',522,250,['hug','eat','full','laugh']],['swiftdeer',628,290,['happy','eat','show','laugh']],['firewolf',722,300,['smug','eat','happy','laugh']]]
    const rows=1+Math.round(2*p),bite=(i:number)=>k(3.1+i*.32,.42)
    const tx=t<6.5?track(t,[[POP,400],[6.5,400]]):mix(400,-230,k(6.75,1.05)),hop=t<5.8?110*sin(PI*k(POP,.5)):0
    return <View q={shake(raw,HIT,p*.7)} z={track(t,[[0,1],[1.2,1.08],[2,1.12],[2.6,1.02],[4.9,1.02],[5.2,1.2],[6.3,1.12],[6.8,1]])} x={track(t,[[0,440],[2.6,400]])} y={track(t,[[0,250],[2.6,240],[5.2,280],[6.8,240]])}>
      <Town t={t} scroll={PILE_AT} lit={mix(.2,1,e(1.6,.8))} lamps={e(1.8,.5)} dark={dim*(1-e(1.4,.7))}/>
      {!sit&&<><Heap t={t} spy={{eyes:t<1.1?1:1.35,look:1,sq:t>HIT?.05*sin(t*46):0}} tint={e(HIT,.3)*(.8+.5*p)} hop={i=>t>HIT?10*abs(sin(t*14+i)):0}/>
        <C who="firewolf" act={poses(t,[[0,'ponder'],[.3,'torch'],[.98,'slash']])} x={SEEK} size={WOLF_SIZE} t={t}/>
        {raw>=1&&<Flame x={hand[0]+20} y={hand[1]-10} to={[140-90*p,G-96]} width={96+110*p} reach={Math.min(1,(raw-1)/.42)*(1-k(2.1,.25))} t={t}/>}</>}
      {t>HIT&&!sit&&<Steam x={380} y={G-190} t={t} n={5} s={1.3+.5*p}/>}
      {sit&&<>
        <Glow x={400} y={250} r={330} t={t} k={1}/>
        {seats.map(([who,x,size,list],i)=>{const u=k(2.42+i*.07,.36),shock=t>=POP&&t<6.3,act=shock?{pose:who==='yang'||who==='three'?'surprised':i%2?'laugh':'surprised',since:t-POP}:t>=6.75?cycle(t-6.75+i*.13,.62,i%2?['laugh','wave']:['happy','laugh']):cycle(t-2.42+i*.23,.86+i%3*.1,list)
          return <C key={who} who={who} act={act} x={x} y={G+12} size={size} t={t} right={x<400&&i!==2} hop={170*(1-u)**2+(t>6.75?18*abs(sin(t*6+i)):4*abs(sin(t*5+i*1.3)))} r={3*sin(t*3+i)}/>})}
        <g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M-60 398H860V416H-60Z" fill="#d9924e"/><path d="M-60 416H860V540H-60Z" fill="#a8623a"/></g>{seq(9).map(i=><path key={i} d={`M${i*104-30} 420v60`} stroke="#8a4b2b" strokeWidth="5"/>)}
        {seats.map(([who,x,size],i)=>{const u=bite(i),v=k(3.52+i*.32,.7),px=x+(x<400?6:-6);return v<1&&<g key={i}><Bun x={px} y={mix(424,G+30-(who==='yang'||who==='three'?.42:.52)*size,u)} size={mix(92,58,u)*(1-.95*v)} shadow={false} r={10*sin(t*9)*u}/>{u<=0&&<Steam x={px} y={350} t={t+i} n={2} s={.7}/>}</g>})}
        {seq(rows*6).map(i=>{const x=62+i%6*136,row=Math.floor(i/6),eaten=k(4.1+(i*5%(rows*6))*.13,.25);return eaten<1&&abs(x-400)>60&&<Bun key={'r'+i} x={x+(row%2?22:0)} y={446-row*7} size={(78-row*4)*(1-eaten)} shadow={false} r={8*sin(i*3)}/>})}
        {/* 桌上那一顆：越來越紅，越來越抖 */}
        {t<POP&&<><Bun x={410} y={434-(t>4.7?10*abs(sin(t*20)):0)} size={138} shadow={false} eyes={t<3?1:track(t,[[3,1],[4,.7],[4.7,1.5]])} look={sin(t*2.6)} sq={(.05+.06*k(4.4,.9))*sin(t*(t>4.4?46:9))}/><g opacity={.42*k(3.4,1.6)}><ellipse cx="410" cy="378" rx="62" ry="50" fill="#ff5a3c"/></g><Steam x={410} y={318} t={t*1.7} n={4} s={.9}/></>}
        {t>=POP&&<><C who="inkthief" act={poses(t,[[POP,'spicy'],[5.82,'drool'],[6.1,'eat'],[6.62,'loot'],[6.78,'wave']])} x={tx} y={432} size={330} t={t} hop={hop+(t>6.1&&t<6.6?8*abs(sin(t*20)):t>6.75?60*abs(sin((t-6.75)*5)):0)} r={t<5.8?6*sin(t*40):0} shadow={false}/>
          {t>5.82&&<Bun x={t<6.62?tx-46:tx-52} y={t<6.62?332+8*sin(t*18):t<6.78?232:210-60*abs(sin((t-6.75)*5))} size={t<6.62?mix(84,46,k(6.1,.5)):92} shadow={false} r={8*sin(t*9)}/>}</>}
        <Impact x={410} y={376} k={k(POP,.42)} power={.5}/><Flour x={410} y={376} k={k(POP,.7)} s={1.1}/></>}
      {cloud>0&&<g fill="#b3a3d6">{seq(30).map(i=>{const x=i*131%820-10,y=40+i*83%420,r=(64+i%4*22)*clamp(cloud*1.9-(450-y)/500);return r>1&&<g key={i}><circle cx={x} cy={y} r={r}/><circle cx={x-r*.2} cy={y-r*.24} r={r*.66} fill="#cbbfe6"/></g>})}</g>}
      <Impact x={400} y={G-110} k={k(HIT,.45)} power={p} color="#ffb02e"/>
      {enter}<WordShot c={c} t={raw<HIT?raw:t} slot={slot} hand={torch} target={[390,G-120]} rise={110} size={140}/>
    </View>
  }
  // 包：字拍在手心變成一顆香噴噴的大包子，他自己走出來咬一大口，被抓住，化成墨水溜了
  const BIGBUN=130+120*p,WX=688,palm=on(WX,G,WOLF_SIZE,.12,.47),POP=3.02,BITE=3.72,CATCH=4.05,MELT=5.1,FORM=5.95
  const smell=e(1.75,.3)*(1-e(3.35,.4)),run=t>=CATCH&&t<MELT
  /** 斗篷尾巴剛好在火牙狼手裡時，偷字怪站的位子 */
  const GRIP=palm[0]-100
  const spyX=track(t,[[2.2,0],[2.5,40],[2.75,40],[3,70]]),tx=t<POP?450:t<MELT?track(t,[[POP,440],[3.42,360],[BITE,palm[0]-30-.12*BIGBUN],[CATCH,430],[4.35,GRIP-24],[4.5,GRIP]])+(t>4.35?14*sin(t*9):0):track(t,[[MELT,GRIP],[5.3,GRIP-20],[5.85,150],[7.3,150],[8.05,-240]])
  const tact=poses(t,[[POP,'drool'],[3.42,'grab'],[BITE,'eat'],[CATCH,'surprised'],[4.35,'flee'],[MELT,'melt'],[FORM,'loot'],[6.7,'wave'],[7.3,'laugh']])
  const eaten=t<BITE?0:t<BITE+.12?1:t<BITE+.28?2:t<BITE+.4?3:4,puddle=t>=5.32&&t<FORM
  return <View q={shake(raw,HIT,p*.6)??shake(t,BITE,.35)} z={track(t,[[0,1],[1.6,1.1],[2.4,1.06],[3.4,1.1],[4,1.12],[5.2,1]])} x={track(t,[[0,440],[1.6,480],[2.4,440],[4,470],[5.2,400]])} y={track(t,[[0,235],[1.6,250],[5.2,225]])}>
    <Town t={t} scroll={PILE_AT} lit={mix(.2,.75,e(1.6,.8))} lamps={.8*e(1.8,.5)} dark={dim*(1-.8*e(1.5,.6))}/>
    <Glow x={palm[0]} y={palm[1]-50} r={190} t={t} k={e(HIT,.3)*(1-e(4.2,.3))}/>
    <Heap t={t} spy={{eyes:t<1.8?1:1.5,look:1,dx:spyX,hop:t>2.2&&t<POP?48*abs(sin((t-2.2)*PI/.27)):0,sq:t>1.8&&t<2.2?.08*sin(t*30):0,gone:t>=POP,r:t>1.8&&t<2.2?8:0}} fall={k(POP,.6)} hop={i=>bounce(t-POP-.6-i*.02,46,8,3)}/>
    <C who="firewolf" act={poses(t,[[0,'ponder'],[.3,'torch'],[.98,'kneel'],[2.6,'kneel'],[CATCH,'reach'],[MELT,'surprised'],[5.75,'angry'],[6.3,'point'],[7,'laugh']])} x={mix(SEEK,WX,e(.8,.4))+14*(run?sin(t*9):0)} size={WOLF_SIZE} t={t} hop={t>7?16*abs(sin(t*8)):40*a(.8,.36)} right={false} squash={.08*a(HIT,.3)}/>
    {/* 香味：一條一條飄過去，勾住他 */}
    {smell>0&&<g opacity={smell} fill="none" strokeLinecap="round">{[0,1,2].map(i=>{const h=clamp((t-1.75-i*.12)/.5),A:Point=[palm[0]-54,palm[1]-96+i*40],D:Point=[366+spyX-i*24,G-186+i*28]
      const d=seq(20).map(j=>{const u=h*j/19;return `${j?'L':'M'}${mix(A[0],D[0],u).toFixed(1)} ${(mix(A[1],D[1],u)-54*sin(PI*u)+17*sin(u*11-t*9+i*2)).toFixed(1)}`}).join('')
      return h>.05&&<g key={i}><path d={d} stroke="#a8521f" strokeWidth={26-i*3}/><path d={d} stroke={['#ffc06a','#fff2cf','#ffd98a'][i]} strokeWidth={17-i*3}/></g>})}</g>}
    {t>=HIT&&t<4.24&&<g transform={`translate(${t<BITE?palm[0]:mix(palm[0],palm[0]-8,k(BITE,.2))} ${palm[1]+10})`}><g transform={`scale(${BIGBUN/200*(1+.35*a(HIT,.35))} ${BIGBUN/200*(1-.2*a(HIT,.35))}) rotate(${4*sin(t*5)})`}><Bitten spots={[[-86,-84,40],[-74,-40,36],[-58,-104,34],[-40,-60,40]]} n={eaten*2}><image href="/props/bun.png" x="-100" y="-190" width="200" height="200"/></Bitten></g></g>}
    {t>=HIT&&t<3.4&&<Steam x={palm[0]} y={palm[1]-.75*BIGBUN} t={t} n={3} s={1+.4*p}/>}
    {t>=POP&&!puddle&&<C who="inkthief" act={tact} x={tx} size={t>=MELT&&t<5.32?mix(330,250,k(MELT,.22)):330} right={t<CATCH||t>=FORM&&t<7.3} t={t} hop={t<3.42?70*sin(PI*k(POP,.4)):run&&t>4.35?step(t,20,16):t>6.7&&t<7.15?24*abs(sin(t*8)):t>7.15?70*abs(sin((t-7.15)*4.4)):0} r={run&&t>4.35?-13+2*sin(t*30):t>=BITE&&t<CATCH?8*sin(t*26):0} squash={(t>=MELT&&t<5.32?.3*k(MELT,.22):0)-.2*a(FORM,.3)}/>}
    {puddle&&<><Puddle x={tx} k={1} w={120}/>{sides.map(d=><ellipse key={d} cx={tx+d*20} cy={G-6} rx="13" ry="8" fill="#ffd21f"/>)}</>}{t>=MELT&&t<5.32&&<Puddle x={tx} k={k(MELT,.2)} w={130}/>}
    <Ink x={tx} y={G-90} k={k(MELT,.7)} n={14} reach={190}/><Ink x={150} y={G-40} k={k(FORM,.7)} n={12} reach={170}/>
    {t>=FORM&&t<7.9&&(()=>{const h=t<6.7?on(tx,G,330,.35,.2,true):on(tx,G-(t<7.15?24*abs(sin(t*8)):70*abs(sin((t-7.15)*4.4))),330,.28,.3,true);return <Bun x={h[0]} y={h[1]+40} size={t<6.7?120:110} shadow={false} r={8*sin(t*7)}/>})()}
    <Impact x={450} y={G-90} k={k(POP,.4)} power={.5}/><Flour x={450} y={G-90} k={k(POP,.65)} s={1.2}/><Impact x={palm[0]} y={palm[1]-40} k={k(HIT,.42)} power={p*.8}/><Pop x={palm[0]-60} y={palm[1]-60} k={k(BITE,.4)}/><Impact x={palm[0]+30} y={palm[1]+30} k={k(4.35,.3)} power={0}/>
    {enter}<WordShot c={c} t={raw<HIT?raw:t} slot={slot} hand={torch} target={[300,112]} path={u=>lerp(torch,[palm[0],palm[1]-40],u)} rise={0} size={140}/>
  </View>
}

const PAGES:Record<string,(s:Shot)=>ReactNode>={come:Come,steal:Steal,bun:BunPage,legs:Legs,again:Again,mom:MomPage,hug:Hug,bath:Bath,help:Help,water:WaterPage,wolf:WolfPage,where:Where,last:Last}
export function WordThief(shot:Shot){
  const Page=PAGES[shot.page]
  return <Tap.Provider value={{pulse:shot.pulse,hits:shot.hits}}><Page {...shot}/>
    {shot.hits>0&&shot.pulse>0&&<Pop x={400} y={210} k={shot.pulse} color={shot.hits%3?'#ffe64a':'#ff9ac2'}/>}</Tap.Provider>
}
export const reels:Reel[]=[{id:'wordthief',Scene:WordThief,hero:'偷字怪',push:true,thirdTap:cheer}]
