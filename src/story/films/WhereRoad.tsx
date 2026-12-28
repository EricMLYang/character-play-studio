import {useId,type ReactNode} from 'react'
import {Art,At,Pop,ink,seq,sin,cos,PI,abs,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Crew,Crescent,Fist,Glow,Impact,Ink,Speed,Tile,GROUND,clamp,mix,poses,shake,stop,track} from './CrewKit'
import {whoosh} from '../../lib/sfx'

// 《路不見了》：賽跑。往左跑是往前，終點是山頂的旗子；那條一路通到山頂的大路就是這本的主角——
// 會被當成布抽走，也會像地毯一樣鋪回來。角色圖本來就朝左，所以往前跑不用翻面。
/** 飛腿鹿、偷字怪平常的大小 */
const D=335,T=315
/** 坑底的地面，和掉下去以後鏡頭看的地方 */
const PIT=692,PITCAM={z:.92,x:400,y:500}
/** 每一段開頭、結尾共用的站位：她在前（左）、他在後（右） */
const FRONT=250,BEHIND=640
/** 路牌：寫著「路」 */
const SIGN:Point=[90,196]
type Act={pose:string;since:number}
type P={t:number;power:number;pulse:number;hits:number}
const still=(pose:string):Act=>({pose,since:9})

function Cam({z=1,x=400,y=225,r=0,children}:{z?:number;x?:number;y?:number;r?:number;children:ReactNode}){
  return <g transform={`translate(400 225) rotate(${r}) scale(${z}) translate(${-x} ${-y})`}>{children}</g>
}
/** 她跑：前後腳大開大合，一秒三步 */
const gallop=(t:number)=>{const u=(t*2.9)%1;return {act:still(u<.5?'dash':'leap'),hop:34*abs(sin(PI*2*u)),r:u<.5?-5:3}}
/** 他跑：斗篷很帥、步子很小 */
const scurry=(t:number)=>({act:still((t*2.3)%1<.5?'dash':'flee'),hop:13*abs(sin(t*14.4)),r:4*sin(t*7.2)})

// ── 山路 ─────────────────────────────────────────────
/** 上山的路：每一點是 x、y、寬度，從山腳到山頂 */
const WAY=[[742,404,104],[628,352,78],[486,326,57],[300,298,45],[312,264,38],[500,246,32],[512,216,27],[345,197,22],[352,172,19],[470,158,16],[468,139,13],[385,126,11],[392,107,9],[410,90,7]]
const STEPS=120
const ROUTE=seq(STEPS+1).map(i=>{
  const q=i/STEPS*(WAY.length-1),n=Math.min(WAY.length-2,Math.floor(q)),u=q-n,g=(j:number)=>WAY[Math.max(0,Math.min(WAY.length-1,j))]
  return [0,1,2].map(a=>{const [p0,p1,p2,p3]=[g(n-1)[a],g(n)[a],g(n+1)[a],g(n+2)[a]]
    return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u)})
})
const at=(f:number)=>ROUTE[Math.round(clamp(f)*STEPS)]
const middle=(from:number,to:number)=>{const a=Math.round(clamp(from)*STEPS),b=Math.round(clamp(to)*STEPS);return b-a<2?'':'M'+ROUTE.slice(a,b+1).map(p=>`${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}
const ROAD='#ffc95e',EDGE='#a85f2a'
/** 上山的路鋪到 to 為止：一段一段粗細不同的線疊起來（先畫邊、再畫面），轉彎處才不會打摺 */
function Way({to}:{to:number}){
  const n=Math.round(clamp(to)*STEPS/2)
  if(n<1)return null
  return <g strokeLinecap="round">{[10,0].map(add=><g key={add} stroke={add?EDGE:ROAD}>{seq(n).map(i=>{const a=ROUTE[i*2],b=ROUTE[i*2+2];return <path key={i} d={`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`} strokeWidth={((a[2]+b[2])/2+add).toFixed(1)}/>})}</g>)}</g>
}

/** 腳下的大路。edge 是布的左邊（被抽走時一路往右跑），rip 是抖動，dy 整條往下 */
function Band({cx=0,edge=-900,rip=0,t=0,dy=0}:{cx?:number;edge?:number;rip?:number;t?:number;dy?:number}){
  const R=1700
  if(edge>R)return null
  const n=rip>0?40:1,xs=seq(n+1).map(i=>edge+(R-edge)*i/n)
  const wave=(x:number)=>rip*(18*sin(x*.021-t*17)+9*sin(x*.047-t*23))
  const line=(y:number)=>xs.map(x=>`${x.toFixed(1)} ${(y+wave(x)).toFixed(1)}`)
  const slab=(y0:number,y1:number)=>`M${line(y0).join('L')}L${line(y1).reverse().join('L')}Z`
  const slip=edge>-900?edge:0
  return <g transform={`translate(0 ${dy})`}>
    <path d={slab(434,476)} fill="#79bd4b"/><path d={slab(432,444)} fill="#b4e673"/>
    <path d={slab(356,434)} fill={ROAD} stroke={EDGE} strokeWidth="6" strokeLinejoin="round"/>
    <path d={slab(362,374)} fill="#ffe3a0"/>
    {seq(28).map(i=>{const x=((i*100-cx+slip)%2600+2600)%2600-900;return x<edge+20?null:<path key={i} d={`M${x} ${404+wave(x)}L${x+52} ${404+wave(x+52)}`} stroke="#fff" strokeWidth="9" strokeLinecap="round"/>})}
    {seq(26).map(i=>{const x=((i*100+40-cx+slip)%2600+2600)%2600-900;return x<edge+20?null:<ellipse key={i} cx={x} cy={432+wave(x)} rx="17" ry="9" fill="#fff6e2" stroke={EDGE} strokeWidth="4"/>})}
  </g>
}
/** 坑：土牆、石頭、骨頭，坑底是平的 */
function Pit(){
  return <g>
    <path d="M-900 352H1700V1200H-900Z" fill="#b87544"/>
    <path d="M-900 430Q-400 408 0 432T800 424T1700 432V470Q1200 452 800 466T0 472T-900 468ZM-900 560Q-300 540 200 562T1000 552T1700 560V584Q1000 578 600 588T-200 584T-900 588Z" fill="#a3633a"/>
    <path d={`M-900 344H1700V372${seq(52).map(i=>`Q${1675-i*50} ${i%2?404:388} ${1650-i*50} 372`).join('')}Z`} fill="#86cb54" stroke="#4d8a35" strokeWidth="5"/>
    {[[-60,520,30],[96,610,22],[210,448,18],[560,470,26],[708,600,30],[860,480,24]].map(([x,y,s],i)=><ellipse key={i} cx={x} cy={y} rx={s*1.3} ry={s} fill="#d9a877" stroke="#7c4a2a" strokeWidth="4"/>)}
    <Art name="prop:bone" x={706} y={500} size={64} r={24}/>
    <path d="M-900 672Q-300 658 200 670T1100 664T1700 670V1200H-900Z" fill="#85502f" stroke="#5f3620" strokeWidth="6"/>
    <path d="M-900 690Q-300 676 200 688T1100 682T1700 688" stroke="#a56a42" strokeWidth="7" fill="none"/>
  </g>
}
/** 路邊的東西，一千五百個單位繞一圈，所以捲完整圈畫面會接回原樣 */
const LOOP=1500
const SIDE:[string,number,number,number][]=[['prop:tree',-28,352,210],['prop:bush',150,358,70],['prop:tree',796,352,230],['prop:bush',668,358,84],['prop:tree',1080,352,180],['prop:rock',1210,362,66],['prop:tree',1296,352,220]]
/**
 * 整個山路：天、海、山、上山的路、山頂的旗子、路邊的樹。
 * cx 是往右捲了多少（往左跑就是負的）；up 是上山的路鋪到哪裡（0～1）；bend 是樹被吹彎幾度（正的往右彎）
 */
function Land({t,cx=0,up=1,ghost=true,band=true,edge,rip,dy,pit=false,bend=0,face=0,flag=true,sea=0,wobble=0,rolled=false}:{
  t:number;cx?:number;up?:number;ghost?:boolean;band?:boolean;edge?:number;rip?:number;dy?:number;pit?:boolean;bend?:number;face?:number;flag?:boolean;sea?:number;wobble?:number;rolled?:boolean}){
  const id=useId(),tip=at(up),near=(w:number,span:number,speed:number)=>((w-cx*speed)%span+span)%span
  return <>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-1000" x2="0" y2="340">
      <stop stopColor="#28276e"/><stop offset=".42" stopColor="#3a7fd6"/><stop offset=".75" stopColor="#6fcff8"/><stop offset="1" stopColor="#eefbdc"/></linearGradient></defs>
    <rect x="-900" y="-1400" width="2600" height="1900" fill={`url(#${id})`}/>
    {seq(7).map(i=><At key={i} x={near(i*300,2100,.1)-600+14*sin(t*.5+i)} y={46+i*37%74} s={.62+.1*(i%3)}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" opacity=".92"/></At>)}
    {seq(9).map(i=><path key={i} d="M-190 0Q-60 -96 30 -58Q110 -92 210 0Z" transform={`translate(${near(i*300,2700,.2)-800} 352)`} fill={i%2?'#a7dfc4':'#93d3b6'}/>)}
    <g transform={`translate(${6*wobble*sin(t*17)} ${3*wobble*sin(t*23)})`}>
      <path d="M10 356C150 324 210 252 285 178C332 126 372 78 410 78C450 78 494 130 540 182C614 264 700 322 830 356Z" fill="#6cc48b" stroke="#3f8f66" strokeWidth="6" strokeLinejoin="round"/>
      <path d="M410 80C452 82 494 132 540 184C614 266 698 322 828 354H560C520 260 470 160 410 80Z" fill="#59b37c"/>
      {ghost&&up<1&&<path d={middle(up,1)} fill="none" stroke="#2f7a55" strokeWidth="6" strokeDasharray="3 15" strokeLinecap="round" opacity=".75"/>}
      <Way to={up}/>
      <path d={middle(.04,Math.min(up,.66))} fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="15 13" strokeLinecap="round"/>
      {rolled&&up<1&&<At x={tip[0]} y={tip[1]-tip[2]*.4} s={tip[2]/40} r={-t*620}><circle r="34" fill={ROAD} stroke={EDGE} strokeWidth="7"/><path d="M0 0a7 7 0 0 1 14 0a14 14 0 0 1 -28 0a21 21 0 0 1 42 0" fill="none" stroke={EDGE} strokeWidth="6" strokeLinecap="round"/></At>}
      {face>0&&<At x={410} y={196} s={face*.92}>{[-1,1].map(d=><path key={d} d={`M${d*66-34} -10Q${d*66} -58 ${d*66+34} -10`} fill="none" stroke={ink} strokeWidth="15" strokeLinecap="round"/>)}
        <path d={`M-62 24Q0 ${8+6*sin(t*15)} 62 24Q54 ${98+14*sin(t*15)} 0 ${102+14*sin(t*15)}Q-54 ${98+14*sin(t*15)} -62 24Z`} fill="#9c2f4a" stroke={ink} strokeWidth="8" strokeLinejoin="round"/><ellipse cy={84+10*sin(t*15)} rx="28" ry="13" fill="#ff8fa3"/>
        {[-1,1].map(d=><ellipse key={d} cx={d*112} cy="26" rx="22" ry="13" fill="#ff9aa8" opacity=".8"/>)}</At>}
      {flag&&<Flag x={410} y={86} t={t}/>}
    </g>
    <g><path d="M-900 298H96Q216 300 206 326Q202 344 236 358H-900Z" fill="#2f9fe0"/><path d="M96 298Q216 300 206 326Q202 344 236 358" fill="none" stroke="#fff3cf" strokeWidth="9"/>
      {seq(14).map(i=><path key={i} d={`M${-560+i*53+10*sin(t*1.6+i)} ${310+i*17%36}q9 -6 18 0t18 0`} stroke="#d6f4ff" strokeWidth="4" fill="none" strokeLinecap="round"/>)}
      {sea>0&&seq(7).map(i=><At key={i} x={-34+i*36} y={306+i*23%34} s={sea*(.55+.45*sin(t*4+i*1.9))} r={t*30}><path d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z" fill="#fff"/></At>)}</g>
    <path d="M-900 346Q-400 336 0 348T800 344T1700 348V480H-900Z" fill="#9ddb62"/>
    {seq(3).flatMap(n=>SIDE.map(([name,w,y,s],i)=>{const x=near(w+600,LOOP,1)-600+(n-1)*LOOP
      if(x<-560||x>1320)return null
      return <g key={n+'-'+i} transform={`translate(${x} ${y}) skewX(${-bend*(name==='prop:tree'?1:.5)}) rotate(${1.2*sin(t*1.7+i*2)})`}><image href={`/props/${name.slice(5)}.png`} x={-s/2} y={-s*.94} width={s} height={s}/></g>}))}
    {pit&&<Pit/>}
    {band&&<Band cx={cx} edge={edge} rip={rip} t={t} dy={dy}/>}
    {band&&edge===undefined&&!dy&&up>.02&&<path d="M592 351.5H716L728 360H584Z" fill={ROAD}/>}
  </>
}
/** 終點的格子旗。left 往左飄 */
function Flag({x,y,t,r=0,s=1,left=false}:{x:number;y:number;t:number;r?:number;s?:number;left?:boolean}){
  const px=(u:number)=>2+58*u,py=(u:number,v:number)=>-60+36*v+(5+4*u)*u*sin(t*7-u*5)
  const cell=(a:number,b:number,c:number,d:number)=>`M${px(a)} ${py(a,c)}L${px(b)} ${py(b,c)}L${px(b)} ${py(b,d)}L${px(a)} ${py(a,d)}Z`
  const edge=[...seq(9).map(i=>`${px(i/8)} ${py(i/8,0)}`),...seq(9).map(i=>`${px(1-i/8)} ${py(1-i/8,1)}`)].join('L')
  return <At x={x} y={y} r={r} s={s}><path d="M0 4V-64" stroke="#7a4a2a" strokeWidth="6" strokeLinecap="round"/><circle cy="-66" r="5.5" fill="#ffe16b" stroke={ink} strokeWidth="2.5"/>
    <g transform={left?'scale(-1 1)':undefined}><path d={`M${edge}Z`} fill="#fff" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
      {seq(12).map(i=>{const a=i%4,b=Math.floor(i/4);return (a+b)%2?null:<path key={i} d={cell(a/4,(a+1)/4,b/3,(b+1)/3)} fill="#33283f"/>})}</g></At>
}

// ── 會用到的小東西 ────────────────────────────────────
/** 衝過去留下的殘影：dir 1 殘影在右邊（往左跑） */
function Trail({who='swiftdeer',act,x,y=GROUND,hop=0,size=D,right=false,n=3,gap=62,dir=1}:{who?:string;act:Act;x:number;y?:number;hop?:number;size?:number;right?:boolean;n?:number;gap?:number;dir?:number}){
  return <>{seq(n).map(i=>{const j=n-i;return <image key={i} href={`/hero/${who}/${act.pose}.png`} x={-size/2} y={-.953*size} width={size} height={size} opacity={.5*(1-j/(n+1))} transform={`translate(${x+dir*gap*j} ${y-hop}) scale(${right?-1:1} 1)`}/>})}</>
}
/** 腳下捲起來的塵土：往 dir 那邊飛 */
function Dust({x,y=GROUND,t,k=1,dir=1,s=1}:{x:number;y?:number;t:number;k?:number;dir?:number;s?:number}){
  if(k<=.02)return null
  return <g fill="#fff4da" stroke="#d9ab6b" strokeWidth="3">{seq(7).map(i=>{const u=(t*1.7+i/7)%1;return <circle key={i} cx={x+dir*(20+170*u)*s} cy={y-8-(16+i%3*20)*u*s} r={(10+26*u)*s*k} opacity={(1-u)*.9}/>})}</g>
}
/** 頭上轉的星星 */
const Stars=({x,y,t,n=4,k=1}:{x:number;y:number;t:number;n?:number;k?:number})=>k<=0?null:<>{seq(n).map(i=>{const a=t*4.4+i*2*PI/n;return <Art key={i} name="⭐" x={x+74*cos(a)} y={y+17*sin(a)} size={(34+7*sin(a))*k}/>})}</>
/** 地上那一圈往外散的震波 */
const Ring=({x,y=GROUND,k,w=300,color='#fff'}:{x:number;y?:number;k:number;w?:number;color?:string})=>k<=0||k>=1?null:<ellipse cx={x} cy={y} rx={w*Math.sqrt(k)} ry={w*.2*Math.sqrt(k)} fill="none" stroke={color} strokeWidth={26*(1-k)} opacity={1-k*.6}/>
/** 以身體中心旋轉的角色（在空中翻、滾）：(x,y) 是中心 */
const Body=({who='swiftdeer',pose,x,y,size=D,r=0,right=false,w=1,h=1,cy=.6}:{who?:string;pose:string;x:number;y:number;size?:number;r?:number;right?:boolean;w?:number;h?:number;cy?:number})=>
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${right?-w:w} ${h})`}><image href={`/hero/${who}/${pose}.png`} x={-size*.52} y={-size*cy} width={size} height={size}/></g>
/** 被偷走的那兩隻腳（從她自己的圖上剪下來的）：會發光，斷口是一小團煙 */
function Feet({x,y,s=1,r=0,t}:{x:number;y:number;s?:number;r?:number;t:number}){
  return <At x={x} y={y} s={s} r={r}><Glow x={4} y={0} r={84} t={t} color="#f3b6ff"/>
    {[-1,1].map(d=><At key={d} x={d*31} y={6*sin(t*9+d*1.6)} r={d*8}>
      <svg x="-46" y="-56" width="112" height="118" viewBox="228 430 60 64"><image href="/hero/swiftdeer/kick.png" width="512" height="512"/></svg>
      <g fill="#dcc6ff" stroke="#8f6bd0" strokeWidth="3">{[[-13,-50,9],[13,-51,9],[0,-56,11]].map(([a,b,q],i)=><circle key={i} cx={a} cy={b+2*sin(t*6+i)} r={q}/>)}</g>
    </At>)}</At>
}
/** 腳不見了的地方：一團打轉的紫煙 */
const Puffs=({x,y,s=1,t}:{x:number;y:number;s?:number;t:number})=><At x={x} y={y} s={s}><g fill="#dcc6ff" stroke="#8f6bd0" strokeWidth="4">
  {[[-46,6,24],[46,8,23],[-22,-9,28],[24,-10,27],[0,10,30]].map(([a,b,r],i)=><circle key={i} cx={a+4*sin(t*5+i*2)} cy={b+4*cos(t*4+i)} r={r+3*sin(t*6+i)}/>)}</g>
  <path d="M-20 6q10 -16 22 -4t22 -4M-8 18q12 8 24 -4" fill="none" stroke="#8f6bd0" strokeWidth="5" strokeLinecap="round"/></At>
/** 沒有腳的飛腿鹿：站著的圖切掉小腿，坐在煙上 */
function Footless({pose,x,y=GROUND,size=D,right=false,t,r=0,squash=0}:{pose:string;x:number;y?:number;size?:number;right?:boolean;t:number;r?:number;squash?:number}){
  const id=useId()
  return <><ellipse cx={x} cy={y+3} rx={size*.26} ry="12" fill="#1d183844"/><g transform={`translate(${x} ${y+size*.1}) rotate(${r+2*sin(t*5)}) scale(${(right?-1:1)*(1+squash)} ${1-squash+.014*sin(t*5)})`}>
    <clipPath id={id}><rect x={-size/2} y={-size} width={size} height={size*.845}/></clipPath>
    <image href={`/hero/swiftdeer/${pose}.png`} x={-size/2} y={-.953*size} width={size} height={size} clipPath={`url(#${id})`}/>
    <Puffs x={0} y={-size*.17} s={1.05} t={t}/></g></>
}
/** 縮成一顆球：(x,y) 是球心，沒有腳的時候煙黏在腳的位置 */
const BALLR=78
const Ball=({x,y,r=0,t,size=D,w=1,h=1,smoke=true,shadow=true}:{x:number;y:number;r?:number;t:number;size?:number;w?:number;h?:number;smoke?:boolean;shadow?:boolean})=><>
  {shadow&&<ellipse cx={x} cy={GROUND+4} rx={72*clamp(1-(GROUND-y)/700)} ry="11" fill="#1d183844"/>}
  <g transform={`translate(${x} ${y}) scale(${w} ${h}) rotate(${r})`}><image href="/hero/swiftdeer/ball.png" x={-size*.525} y={-size*.72} width={size} height={size}/>{smoke&&<Puffs x={-size*.18} y={size*.11} s={.66} t={t}/>}</g></>
/** 路牌。hide 是空著的部件 */
function Sign({x=SIGN[0],y=SIGN[1],r=0,size=128,hide,glow=0,foot=366,t}:{x?:number;y?:number;r?:number;size?:number;hide?:'rad';glow?:number;foot?:number;t:number}){
  return <g transform={`translate(${x} ${foot}) rotate(${r})`}><path d={`M0 0V${y-foot}`} stroke="#8a5530" strokeWidth="17" strokeLinecap="round"/><path d={`M-3 -2V${y-foot}`} stroke="#c58a55" strokeWidth="5" strokeLinecap="round"/>
    <Glow x={0} y={y-foot} r={size} k={glow} t={t}/><Tile char="路" x={0} y={y-foot} size={size} hide={hide??[]} hot={glow>0?'rad':[]}/></g>
}
/** 只有 ⻊ 這一塊，(x,y) 是這一塊自己的中心 */
const Foot=({x,y,size=150,r=0,t}:{x:number;y:number;size?:number;r?:number;t:number})=><At x={x} y={y} r={r}><Glow x={0} y={0} r={size*.44} t={t} color="#ffb27a"/><Tile char="路" x={size*.23} y={0} size={size} hide="body" bare/></At>
/** 剛推好的字：先亮在 from，再縮小鑽進 to（腳、樹、車…） */
function Charge({c,from,to,t,a=.36,b=.84,size=124}:{c:string;from:Point;to:Point;t:number;a?:number;b?:number;size?:number}){
  const u=clamp((t-a)/(b-a)),k=u*u
  if(u>=1)return null
  return <><Glow x={mix(from[0],to[0],k)} y={mix(from[1],to[1],k)-30*sin(PI*k)} r={size*(1-.6*k)} t={t} color="#e7c6ff"/>
    <Tile char={c} x={mix(from[0],to[0],k)} y={mix(from[1],to[1],k)-30*sin(PI*k)} size={size*(1-.75*k)*(1+.12*sin(clamp(t/.3)*PI))} r={k*200} hot={c==='鹿'||c==='車'||c==='飛'?seq(12):'rad'} color="#8a35d6"/></>
}
/** 小布袋裡再塞一個東西，然後望著遠方的海：三個結局共用的尾巴（接下一本） */
function Pocket({t,a,x,y=GROUND,size=T,item}:{t:number;a:number;x:number;y?:number;size?:number;item:(x:number,y:number,s:number)=>ReactNode}){
  const u=clamp((t-a-.45)/.55),act=poses(t,[[0,'sneak'],[a,'sneak'],[a+1.12,'listen']])
  const hand:Point=[x-.31*size,y-.36*size],bag:Point=[x+.13*size,y-.29*size]
  return <><Crew who="inkthief" act={act} x={x} y={y} size={size} t={t} squash={.05*timing(t).arc(a+.95,.3)} r={act.pose==='listen'?-5:3*sin(t*5)}/>
    {u<1&&item(mix(hand[0],bag[0],u),mix(hand[1],bag[1],u)+34*sin(PI*u)+3*sin(t*9),1-.45*u*u)}<Pop x={bag[0]} y={bag[1]} k={timing(t).k(a+1,.4)}/></>
}
/** 往上衝的光尾：從 (x,y) 往下越來越細 */
const Beam=({x,y,len=420,w=46,o=1}:{x:number;y:number;len?:number;w?:number;o?:number})=>o<=0?null:<g opacity={o}>{[[1,'#d7a0ff',.45],[.55,'#f6e6ff',.8]].map(([k,c,a],i)=><path key={i} d={`M${x-w*(k as number)} ${y}Q${x-w*.5*(k as number)} ${y+len*.5} ${x} ${y+len*(1-i*.25)}Q${x+w*.5*(k as number)} ${y+len*.5} ${x+w*(k as number)} ${y}Q${x} ${y-24} ${x-w*(k as number)} ${y}Z`} fill={c as string} opacity={a as number}/>)}</g>
/** 腳離地翻一圈的偷字怪：(x,y) 是腳底，照身體中心轉 */
const Flip=({who='inkthief',pose,x,y=GROUND,size=T,hop=0,r=0,right=false,w=1}:{who?:string;pose:string;x:number;y?:number;size?:number;hop?:number;r?:number;right?:boolean;w?:number})=><><ellipse cx={x} cy={y+3} rx={size*.29*(1-Math.min(.6,hop/420))} ry={size*.04} fill="#1d183844"/><Body who={who} pose={pose} cy={.57} x={x} y={y-hop-size*.383} size={size} r={r} right={right} w={w}/></>
const Note=({x,y,t,a}:{x:number;y:number;t:number;a:number})=>{const u=(t-a)%1.1/1.1;return t<a?null:<text x={x-40*u} y={y-70*u} fontSize="46" fontWeight="900" fill="#fff" stroke={ink} strokeWidth="8" paintOrder="stroke" opacity={1-u*u}>♪</text>}
const Mark=({x,y,k,children,size=78,fill='#ff4a3d'}:{x:number;y:number;k:number;children:string;size?:number;fill?:string})=>k<=0?null:<At x={x} y={y} s={k} r={5*sin(k*9)}><text textAnchor="middle" fontSize={size} fontWeight="900" fill={fill} stroke="#fff" strokeWidth="12" strokeLinejoin="round" paintOrder="stroke">{children}</text></At>

// ── 起跑線 ───────────────────────────────────────────
const FANS:[string,number,string,number,number][]=[['yang',96,'🧢',-2,-152],['bunny',434,'👒',4,-146],['rex',716,'🎩',-10,-152]]
const FANSIZE=176
/** 三個觀眾，戴著帽子。act(i) 給每個人的姿勢，hat(i) 帽子還在不在 */
function Fans({t,cx=0,come=1,act,hat=()=>true,lean=0,hop}:{t:number;cx?:number;come?:number;act:(i:number)=>Act;hat?:(i:number)=>boolean;lean?:number;hop?:(i:number)=>number}){
  return <>{FANS.map(([who,w,cap,hx,hy],i)=>{const x=w-cx+(1-come)*[-260,520,250][i],h=hop?.(i)??0;return x<-200||x>1000?null:<g key={who}>
    <Crew who={who} act={act(i)} x={x} y={354} size={FANSIZE} right={i===0} t={t+i*.7} hop={h} r={lean}/>
    {hat(i)&&<Art name={cap} x={x+hx+lean*2.4} y={354+hy-h} size={i===2?84:78} r={lean+4*sin(t*3+i)}/>}</g>})}</>
}
const Line=({cx=0}:{cx?:number})=>{const x=186-cx;return x<-200||x>1000?null:<g>{seq(8).map(i=><path key={i} d={`M${x-i*3} ${360+i*9}h20v9h-20Z`} fill={i%2?'#fff':'#33283f'}/>)}{seq(8).map(i=><path key={'b'+i} d={`M${x+20-i*3} ${360+i*9}h20v9h-20Z`} fill={i%2?'#33283f':'#fff'}/>)}</g>}
const START={d:300,t:566}

// ── 每一頁 ───────────────────────────────────────────
function Fast({t,pulse}:P){
  const {ease:e,span}=timing(t),out=e(.3,2.4)-e(3.05,1.55),cx=3000*out
  const goes=t<3,x=track(t,[[0,-120],[.62,330],[2.2,450],[2.8,610],[3.1,610],[3.55,330],[4.3,300],[4.95,400]])
  const running=t<2.3||t>=3.02&&t<4.28,g=gallop(t),act=running?g.act:poses(t,[[0,'dash'],[2.3,'brake'],[3.02,'dash'],[4.28,'brake'],[5,'show']])
  const bend=36*span(.35,2.5,.5)-38*span(3.1,4.5,.4)+(t>4.6?20*Math.exp(-(t-4.6)*2.4)*cos((t-4.6)*11):0)
  // 跑的時候鏡頭貼近她，人才夠大；轉身那一下拉開，看得到她煞車
  const near=span(.45,2.3,.4)+span(3.2,4.4,.35),z=1+.32*near+.26*e(4.85,.5),snail=t<.4?0:t<2.7?(t-.4)*560:t<3.3?1288:(3.3-t)*560,sx=664-cx
  return <><Cam z={z} x={mix(400,410,e(4.85,.5))} y={mix(225,254,e(4.85,.5))+42*near}>
    <Land t={t} cx={cx} bend={bend}/>
    {sx>-200&&sx<1000&&<At x={sx} y={392} r={t>.35&&t<1.1?(t-.35)*900:t>3.9&&t<4.9?(t-3.9)*-1080:0}><Art name="prop:snail" x={0} y={-30} size={84} r={snail*0}/></At>}
    {running&&t>.02&&<><Trail act={act} x={x} hop={g.hop} right={goes} dir={goes?-1:1}/><Dust x={x} t={t} dir={goes?-1:1} s={1.2}/></>}
    {!running&&t<4.98&&<Dust x={x+(goes?90:-90)} t={t} dir={goes?1:-1} s={1.3}/>}
    <Crew who="swiftdeer" act={act} x={x} size={D} right={goes} t={t} hop={(running?g.hop:0)+26*pulse+(t>5?18*abs(sin((t-5)*5)):0)} r={running?(goes?-g.r:g.r)+(goes?6:-6):0}/>
    {t>4.95&&seq(6).map(i=><Pop key={i} x={400+[-150,148,-120,128,0,60][i]} y={[180,170,300,280,96,350][i]} k={timing((t-5-i*.16)%1.2).k(0,.5)}/>)}
  </Cam><Speed t={t} k={span(.35,2.35,.25)+span(3.1,4.4,.25)} dir={goes?1:-1}/></>
}
function MeToo({t,pulse}:P){
  const {ease:e,k,arc}=timing(t),trip=3.35,hit=3.86
  const x=track(t,[[0,930],[.62,600],[2.75,600],[2.95,640],[trip,540],[hit,452],[4.3,436],[4.9,440],[5.4,560]])
  const act=t<.62?scurry(t).act:poses(t,[[0,'dash'],[.62,'smug'],[1.3,'angry'],[2.2,'point'],[2.72,'sneak'],[2.95,'dash'],[trip,'grab'],[hit,'flat'],[4.95,'smug'],[5.72,'slip'],[5.98,'smug']])
  const chest=.07*arc(1.4,.26)+.07*arc(1.75,.26),up=t>=trip&&t<hit?96*sin(PI*k(trip,hit-trip)):t>2.95&&t<trip?12*abs(sin(t*14)):0
  const dx=track(t,[[0,400],[.7,190]]),z=mix(1.3,1,e(0,.6))+.12*(e(1.1,.4)-e(2.7,.3)),view=e(1.1,.4)-e(2.7,.3)
  const deer=poses(t,[[0,'show'],[.12,'walk'],[.7,'ponder'],[2.3,'smug'],[trip+.05,'surprised'],[4.35,'giggle']])
  return <g transform={shake(t,hit,.6)}><Cam z={z} x={mix(410,400,e(0,.6))+34*view} y={mix(254,225,e(0,.6))+14*view}>
    <Land t={t}/>
    <Crew who="swiftdeer" act={deer} x={dx} right={t>=.12} t={t} size={D} hop={(t>.12&&t<.7?14*abs(sin(t*13)):0)+(t>4.35?7*abs(sin(t*9)):0)+24*pulse}/>
    {t>1.25&&t<2.75&&<>{seq(3).map(i=><Pop key={i} x={x-10} y={262} k={k(1.42+i*.35,.4)} color="#ffd35c"/>)}</>}
    {t<.8&&<Dust x={x} t={t} s={1.1}/>}{t>2.95&&t<4.3&&<Dust x={x+60} t={t} s={1}/>}
    {/* 斗篷甩到前面、尾巴被自己踩住：人飛出去了，尾巴還黏在原地，繃得直直的 */}
    {t>=trip&&t<hit&&<><path d={`M${x+48} ${GROUND-46-up}Q${mix(x,580,.6)} ${GROUND-70-up*.4} 584 ${GROUND-8}`} stroke="#15102b" strokeWidth="21" strokeLinecap="round" fill="none"/><path d={`M${x+48} ${GROUND-46-up}Q${mix(x,580,.6)} ${GROUND-70-up*.4} 584 ${GROUND-8}`} stroke="#4a3a86" strokeWidth="11" strokeLinecap="round" fill="none"/></>}<Pop x={584} y={GROUND-8} k={k(trip,.45)} color="#fff"/>
    <Crew who="inkthief" act={act} x={x} size={T} t={t} hop={up} squash={-chest} r={t>=trip&&t<hit?-26*k(trip,hit-trip):t>=4.95&&t<5.4?6*sin(t*20):t>=5.72&&t<5.98?16*sin((t-5.72)*24):5*sin(t*4)}/>
    <Impact x={x-96} y={356} k={k(hit,.55)} power={.2}/><Ink x={x-80} y={360} k={k(hit,.8)} n={9} reach={120}/>
    {t>hit+.15&&t<4.95&&<Stars x={x-50} y={296} t={t}/>}
    <Note x={500} y={188} t={t} a={5.25}/>
  </Cam></g>
}
function LineUp({t,pulse}:P){
  const {ease:e,k,span}=timing(t),up=span(1.7,3.55,.95),glide=e(1.75,1.55),near=e(4.6,.6)
  const dx=track(t,[[0,190],[.9,START.d]]),tx=track(t,[[0,560],[.8,START.t],[4.75,START.t],[5.05,508],[5.4,508],[5.75,START.t]])
  const deer=poses(t,[[0,'giggle'],[.1,'walk'],[.9,'show'],[1.5,'know'],[3.9,'ready'],[5.1,'ready']])
  const thief=poses(t,[[0,'smug'],[.9,'point'],[1.6,'know'],[3.9,'sneak'],[5.4,'surprised'],[5.75,'sneak']])
  const fans=(i:number)=>poses(t+i*.23,[[0,'happy'],[.9,['wave','jump','point'][i]],[3.9,['jump','happy','wave'][i]],[5.3,['point','wave','jump'][i]]])
  return <Cam z={1+1.35*up+.1*near} x={mix(mix(400,424,up),420,near)} y={mix(225,72,up)+16*near}>
    <Land t={t}/><Line/>
    <Fans t={t} come={e(-.1,.85)} act={fans} hop={i=>(t<.8?26:16)*abs(sin(t*(5+i*.8)+i))}/>
    {/* 一顆星沿著路跑上山頂：路就是從這裡一直通到旗子 */}
    {glide>0&&glide<1&&seq(5).map(i=>{const p=at(.1+.9*Math.max(0,glide-i*.035));return <Art key={i} name="⭐" x={p[0]} y={p[1]-14} size={(46-i*8)*(1.15-.6*glide)} r={t*300}/>})}<Pop x={410} y={56} k={k(3.25,.6)}/>
    {up>.3&&seq(5).map(i=><At key={i} x={410+[-58,64,-34,84,-76][i]} y={[24,16,66,58,74][i]} s={up*(.4+.4*sin(t*5+i*2))} r={t*40}><path d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z" fill="#fff6a8" stroke="#e8a92b" strokeWidth="2"/></At>)}
    <Crew who="inkthief" act={thief} x={tx} size={T} t={t} hop={t>4.7&&t<5.1?8*abs(sin(t*22)):0} squash={.04*sin(t*7)*near}/>
    <Crew who="swiftdeer" act={deer} x={dx} size={D} right={t<.9||t>5.15&&t<5.8} t={t} hop={(t<.9?12*abs(sin(t*12)):0)+24*pulse} squash={near*.03*sin(t*8)}/>
    {near>0&&<Dust x={dx+70} t={t} k={near*.7} s={.8}/>}<Mark x={tx-6} y={128} k={span(5.4,5.75,.12)}>!</Mark>
  </Cam>
}
/** 起跑的樣子（兩個選項共用）：0～.8 蓄力 */
function Set({t,c,x,since=.8,power}:{t:number;c:string;x:number;since?:number;power:number}){
  return <><Glow x={x-10} y={372} r={90+70*power} t={t} k={clamp((t-.5)*3)*(t<since+.8?1:0)} color="#d7a0ff"/><Charge c={c} from={[x-6,112]} to={[x-20,374]} t={t}/></>
}
const HATS=['🧢','👒','🎩','prop:red-cap','prop:hardhat','prop:magic-hat','prop:crown','🧢','👒','🎩','prop:red-cap','prop:crown']
function GoRun({t:real,power,pulse}:P){
  const t=stop(real,1.42,.13),{ease:e,k,span}=timing(t),boom=1.42,n=5+Math.round(6*power)
  const cx=-3000*(e(2.35,.5)*.18+.82*clamp((t-2.45)/2.7)),g=gallop(t)
  const x=t<2.3?track(t,[[0,START.d],[.8,START.d+26],[1.15,START.d+44],[boom,220],[1.62,-330]]):track(t,[[2.4,-260],[2.95,300],[4.7,290],[5.25,FRONT]])
  const run=t>1.15&&t<4.85,act=run?g.act:poses(t,[[0,'ready'],[4.85,'brake'],[5.35,'surprised'],[6.35,'laugh'],[7.12,'jump'],[7.5,'show']])
  const fly=(i:number)=>boom+.12+i*.13,tx=t<4?START.t:track(t,[[5.7,960],[6.9,BEHIND]])
  const vortex:Point=[mix(560,FRONT+40,e(4.7,.6)),mix(210,96,e(4.7,.6))],vk=span(2.5,5.25,.3)
  const wind=24*span(boom,2.5,.2)+16*span(2.6,4.9,.4)
  return <g transform={shake(t,boom,power)}><Cam z={1-.1*e(5,.5)} x={400} y={225-22*e(5,.5)}>
    <Land t={t} cx={cx} bend={wind}/><Line cx={cx}/>
    <Fans t={t} cx={cx} lean={-15*span(boom+.05,2.5,.2)} act={i=>poses(t,[[0,['wave','happy','jump'][i]],[fly(i),'surprised']])} hat={i=>t<fly(i)} hop={i=>t<boom?14*abs(sin(t*(6+i)+i)):0}/>
    {t>5&&<Sign x={SIGN[0]-(cx+3000)} t={t}/>}
    <Set t={t} c="跑" x={START.d} power={power}/>
    {t<3.6&&(t>boom&&t<2.15?<Flip pose="surprised" x={tx-cx} r={360*e(boom,.7)} hop={70*timing(t).arc(boom,.7)}/>:<Crew who="inkthief" act={poses(t,[[0,'sneak'],[1.1,'dash'],[boom+.05,'surprised'],[2.2,'angry']])} x={tx-cx} size={T} t={t}/>)}
    {/* 帽子：先一頂一頂被吸上去，再跟在她後面打轉，最後全掉在她的角上 */}
    {vk>0&&seq(5).map(i=>{const w=(34+i*(20+10*power)),y=vortex[1]+128-i*50;return <path key={i} d={`M${vortex[0]-w+12*sin(t*9+i)} ${y}Q${vortex[0]} ${y+26} ${vortex[0]+w+12*sin(t*9+i)} ${y-4}Q${vortex[0]} ${y-24} ${vortex[0]-w*.7} ${y-9}`} fill="none" stroke="#fff" strokeWidth={11-i} strokeLinecap="round" opacity={vk*.85}/>})}
    {seq(n).map(i=>{const off=fly(i%3)+Math.floor(i/3)*.1,land=5.3+i*.13,a=t*(6+power*2)+i*2.4,ring=[vortex[0]+(60+i%4*34)*cos(a),vortex[1]+(i%5-2)*44+22*sin(a)]
      const from:Point=i<3?[FANS[i][1]+FANS[i][3]-cx,354+FANS[i][4]]:[900,150+i*47%230],join=e(off,.9),gap=Math.min(25,150/n),end:Point=[act.pose==='laugh'?FRONT-18+(i%2?16:-12):FRONT+26+(i%2?18:-16),160-i*gap+(act.pose==='laugh'?6:0)],drop=k(land-.22,.22)
      if(t<off)return null
      const off2=k(7.25+i*.03,.5);if(off2>=1)return null
      const px=mix(mix(from[0],ring[0],join),end[0],drop)+260*off2*(i%2?.5:-.3),py=-560*off2+mix(mix(from[1],ring[1],join),end[1],drop*drop)
      return <Art key={i} name={HATS[i]} x={px} y={py-(drop>=1?18*pulse+3*sin(t*8+i):0)} size={drop>=1?72:84} r={drop>=1?(i%2?9:-10):sin(a)*40}/>}).reverse()}
    {run&&<Trail act={act} x={x} hop={g.hop} n={3+Math.round(2*power)} gap={56+30*power}/>}
    {(t<boom&&t>.5||run)&&<Dust x={x+60} t={t} s={.9+.6*power} k={t<boom?clamp((t-.5)*3):1}/>}{t>4.85&&t<5.3&&<Dust x={x-90} t={t} dir={-1} s={1.2}/>}
    <Crew who="swiftdeer" act={act} x={x} size={D} t={t} hop={(run?g.hop:t>5.3?0:0)+22*pulse} r={run?g.r-8:0} squash={t<1.15?.1*e(.2,.8)+.02*sin(t*40)*e(.4,.3):t>5.3&&t<6.6?.035*abs(sin((t-5.3)*24)):0}/>
    <Impact x={START.d-30} y={340} k={k(boom,.6)} power={power}/><Ring x={START.d} k={k(boom,.7)} w={260+280*power}/>
    {t>=5.7&&<><Crew who="inkthief" act={poses(t,[[0,'flee'],[6.75,'slip'],[7.3,'surprised']])} x={tx} size={T} t={t} hop={t<6.9?14*abs(sin(t*11)):0} r={t<6.9?7*sin(t*8):0}/>
      <Art name="🎩" x={tx+2-120*k(7.3,.5)} y={196-(t<6.9?14*abs(sin(t*11)):16*timing(t).arc(6.95,.3))-460*k(7.3,.5)} size={190} r={8*sin(t*8)-160*k(7.3,.5)}/></>}
  </Cam><Speed t={t} k={span(1.2,2.2,.2)*.9+span(2.5,4.8,.25)}/></g>
}
function GoJump({t:real,power,pulse}:P){
  const boom=1.3,bang=2.08,t=stop(real,bang,.17),{ease:e,k,arc,span}=timing(t),H=430+420*power,down=e(4.05,.12)
  const fall=clamp((t-4.1)/1.05),hop=t<boom?0:t<bang?H*(1-(1-k(boom,bang-boom))**2):t<4.1?H-34*e(bang,.5)+10*sin(t*4):H*(1-fall*fall)
  const x=track(t,[[0,START.d],[boom,START.d+20],[bang,400],[4.1,236],[5.15,FRONT]]),cx=t<3?0:-LOOP,air=t>=bang+.3&&t<5.15
  const moonY=GROUND-H-318,hangY=moonY+156,push=(60+50*power)*arc(bang,.8),mx=mix(410,540,e(bang+.2,.5)),visit=e(5.95,.55)-e(7.45,.5)
  const camY=t<bang?Math.min(225,225-hop*1.02-20):t<4.1?mix(225-H-20,moonY+42,e(bang+.02,.4)):Math.min(225,mix(moonY+42,225-hop,clamp((t-4.1)*4)))
  const z=1-.14*span(boom,5,.5),bumps=1+Math.round(2*power)
  const face=(name:string,mX:number,mY:number,s:number,grow:number)=><g transform={`translate(${mX} ${mY}) rotate(${6*sin(t*3)}) scale(${1+.1*arc(bang,.5)} ${1-.16*arc(bang,.4)})`}>
    {seq(bumps).map(i=><g key={i} transform={`rotate(${[-34,-66,-4][i]}) translate(0 ${-s*.27}) scale(${1.15*clamp(grow*4-i*1.45)*(1+.25*sin(PI*clamp((grow*4-i*1.45)/2)))})`}><image href="/props/bump.png" x={-48} y={-86} width="96" height="96"/></g>)}
    <image href={`/props/${name}.png`} x={-s/2} y={-s*.56} width={s} height={s}/></g>
  return <g transform={shake(t,boom,power*.8)}><g transform={shake(t,bang,power)}><g transform={shake(t,5.15,.4)}><Cam z={z} x={400} y={camY}>
    <Land t={t} cx={cx}/>{t<3&&<><Line/><Fans t={t} act={i=>poses(t,[[0,['happy','wave','point'][i]],[boom+.1,['surprised','jump','surprised'][i]]])} hop={i=>t<boom?14*abs(sin(t*(6+i)+i)):0}/></>}
    {cx<0&&<Sign t={t}/>}
    {seq(16).map(i=><circle key={i} cx={i*137%900-60} cy={-420-i*83%560} r={2+i%3} fill="#fff" opacity={.6+.3*sin(t*2+i)}/>)}
    {seq(5).map(i=><At key={i} x={[90,700,200,640,60][i]} y={-60-i*Math.max(90,(H-120)/5)} s={.9}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" opacity=".9"/></At>)}
    <Set t={t} c="跳" x={START.d} power={power}/>
    {t<3&&<Crew who="inkthief" act={poses(t,[[0,'sneak'],[boom+.05,'surprised']])} x={START.t} size={T} t={t} r={t>boom?10*sin(t*9):0}/>}
    {t<5.6&&face(t<bang?'moon-happy':t<2.7?'moon-shock':'moon-cry',mx,moonY-push,300,k(bang+.3,1.5))}
    {t>boom&&t<bang&&<Beam x={x+6} y={392-hop-10}/>}
    {!air?<Crew who="swiftdeer" act={t<bang+.3?poses(t,[[0,'ready'],[1,'bow'],[boom,'jump']]):poses(t,[[0,'fall'],[5.95,'surprised'],[6.6,'giggle'],[7.3,'show']])} x={x} size={D} t={t} hop={hop+22*pulse} squash={t<boom?.2*e(.2,.9):t>bang-.02&&t<bang+.3?.22*(1-k(bang,.3)):.3*arc(5.15,.3)}/>
      :t<4.1?<Body pose={t<3.25?'dizzy':t<3.7?'surprised':'scared'} x={mix(400,236,e(bang+.3,.45))} y={mix(392-hop-110,hangY,e(bang+.3,.45))+9*sin(t*4)} r={t<3.25?16*sin(t*5)-360*e(bang+.3,.7):4*sin(t*(t<3.7?5:30))}/>
      :<Body pose={fall>.8?'surprised':'ball'} cy={fall>.8?.6:.72} x={x} y={mix(hangY,282,fall*fall)} r={fall>.8?-20:fall*1400}/>}
    {t>=bang+.6&&t<3.25&&<Stars x={256} y={hangY-100+9*sin(t*4)} t={t}/>}
    {/* 月亮的眼淚滴下來；她往下一看，才發現自己在半空中 */}
    {t>2.8&&t<4.3&&seq(6).map(i=>{const u=(t*1.3+i/6)%1;return <path key={i} d="M0 -16Q15 5 0 12Q-15 5 0 -16Z" transform={`translate(${mx+(i%2?92:-92)+(i%2?26:-26)*u} ${moonY+50+190*u*u}) scale(1.3)`} fill="#8fdcff" stroke="#3a9fd4" strokeWidth="2.5" opacity={1-u*u}/>})}
    <Mark x={236} y={hangY-148} k={span(3.28,4.05,.12)} size={96}>!</Mark>
    <Impact x={START.d} y={372} k={k(boom,.5)} power={power}/><Ring x={START.d} k={k(boom,.7)} w={260+280*power}/>
    <Impact x={404} y={moonY+104} k={k(bang,.6)} power={.3+.7*power}/><Ring x={FRONT} k={k(5.15,.6)} w={300}/>
    {t>5.15&&t<5.95&&<Stars x={FRONT+20} y={236} t={t}/>}
    {t>=5&&<>{t>=5.15&&<Crew who="inkthief" act={poses(t,[[0,'surprised'],[5.75,'jump'],[7,'tired'],[7.7,'surprised']])} x={BEHIND} size={T} t={t} hop={t<5.6?56*arc(5.18,.4):t<7?30*abs(sin((t-5.75)*7.5)):0} squash={t>5.75&&t<7?.08*cos((t-5.75)*15):0}/>}
      {visit>0&&<g>{face('moon-cry',446,mix(-170,108,visit)+7*sin(t*3),210,1)}</g>}</>}
  </Cam></g></g></g>
}
function Slow({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),g=gallop(t),see=2.35
  const dx=mix(FRONT,-320,k(.12,.55)**1.4),x=track(t,[[0,BEHIND],[.7,600],[1.9,430],[3,430],[4.25,276],[4.5,276],[4.75,206]])
  const act=poses(t,[[0,'surprised'],[.45,'flee'],[1.75,'tired'],[see,'surprised'],[2.95,'giggle'],[3.35,'sneak'],[4.5,'grab']])
  const drag=t>.45&&t<1.75,creep=t>3.35&&t<4.25,hang=e(4.5,.25),z=1+.2*e(1.4,.8)
  return <Cam z={z} x={mix(400,316,e(1.4,.8))} y={mix(225,252,e(1.4,.8))}>
    <Land t={t} bend={22*span(.2,.9,.2)}/><Sign t={t} r={t>4.72?(3+3*e(5,.8))*sin(t*16):0} glow={span(see-.1,9,.3)*(.8+.2*sin(t*5))}/>
    {t<.75&&<>{t>.18&&<Trail act={g.act} x={dx} hop={g.hop}/>}<Dust x={dx+40} t={t} s={1.3}/><Crew who="swiftdeer" act={t<.12?still('ready'):g.act} x={dx} size={D} t={t} hop={g.hop}/></>}
    <Crew who="inkthief" act={act} x={x} size={T} t={t} hop={drag?9*abs(sin(t*8)):creep?16*abs(sin(t*6.5)):hang>0?46*hang+26*arc(4.5,.25)+7*sin(t*16)*e(4.75,.2):14*pulse} r={drag?9*sin(t*8):creep?5*sin(t*6.5):0} squash={drag?.05*abs(sin(t*8)):t>1.75&&t<see?.07*sin(t*12):t>=4.75?.035*sin(t*16+1):0}/>
    {t>.5&&t<see&&seq(4).map(i=>{const u=(t*1.5+i*.25)%1;return <path key={i} d="M0 -13Q12 4 0 9Q-12 4 0 -13Z" transform={`translate(${x+(i%2?70:-62)*(.4+u)} ${190-50*u+70*u*u}) scale(1.4)`} fill="#8fdcff" stroke="#3a9fd4" strokeWidth="2" opacity={1-u}/>})}
    {t>1.75&&t<see&&[0,1].map(i=>{const u=(t*1.8+i*.5)%1;return <circle key={i} cx={x-70-60*u} cy={276-20*u} r={8+16*u} fill="#fff" opacity={1-u}/>})}
    <Mark x={x+6} y={124} k={arc(see,.6)}>!</Mark>
    {hang>.9&&<Foot x={62+(5+13*e(4.9,1))*(.6+.4*sin(t*16))} y={196} size={128} t={t}/>}{hang>.9&&seq(4).map(i=>{const u=(t*2.2+i*.25)%1;return <circle key={i} cx={70+(i-1.5)*50*(.5+u)} cy={128-40*u} r={8*(1-u)} fill="#ffb27a"/>})}
  </Cam>
}
/** 坑裡面四個人的位置 */
const HOLE={d:150,yang:318,bunny:468,t:636,sign:[394,470] as Point}
/** 掉下去：從路面到坑底，落地彈一下 */
const plunge=(t:number,a:number)=>{const u=clamp((t-a)/.5);return u<1?300*u*u:300-26*timing(t).arc(a+.5,.24)}
function Gone({t:real,pulse}:P){
  const t=stop(real,.62,.12),{ease:e,k,arc,span}=timing(t),pop=.62,slide=1.32,land=(a:number)=>a+.5,F={d:2.6,yang:2.76,bunny:2.92,t:3.35}
  const edge=mix(-900,1750,clamp((t-slide)/.72)**1.6),on=t<1.85,view=e(2.8,.65),wide=e(.5,.5)
  const zt=pop,tx=t<zt?206+7*sin(t*16):track(t,[[zt,206],[1.3,HOLE.t]]),ty=GROUND+plunge(t,F.t),dy=GROUND+plunge(t,F.d)
  const thief=poses(t,[[0,'grab'],[pop,'slip'],[1.05,'loot'],[2.75,'loot'],[3.05,'surprised'],[F.t+.5,'flat'],[4.35,'loot'],[5.5,'giggle']])
  const deer=poses(t,[[0,'dash'],[1.3,'wait'],[1.5,'brake'],[1.95,'surprised'],[F.d+.5,'fall'],[4.25,'angry'],[5.4,'point']])
  const float=(i:number)=>!on&&t<3.3?7*sin(t*7+i*2):0,walk=t<1.28
  const fan=(who:'yang'|'bunny',i:number,a:number,list:[number,string][])=>{const go=.55+(1-i)*.12,x=mix(-190,HOLE[who],e(go,.62)),y=GROUND+plunge(t,a),run=t<go+.6
    return <Crew who={who} act={run?still((t*5+i*.5)%1<.5?'dash':'walk'):poses(t,list)} x={x} y={y} size={210-i*8} right={t<4.2} t={t+i} hop={run?14*abs(sin(t*13+i)):float(i)} r={!on&&t<a+.5?(t<a?9*sin(t*11+i):(i?-24:20)*k(a,.5)):0} squash={.22*arc(land(a),.24)} shadow={on||t>a+.45}/>}
  const signFall=GROUND+plunge(t,2.2)-GROUND,sx=mix(SIGN[0],HOLE.sign[0],e(slide,.6))
  return <g transform={shake(t,pop,.35)}><g transform={shake(t,F.d+.5,.7)}><g transform={shake(t,F.t+.5,.6)}>
    <Cam z={mix(mix(1.2,.93,wide),PITCAM.z,view)} x={mix(316,400,wide)} y={mix(mix(252,212,wide),PITCAM.y,view)}>
      <Land t={t} pit={t>=1.25} band={edge<1700} edge={t<slide?undefined:edge} rip={span(1.22,2.05,.12)} up={1-e(slide,.75)}/>
      <Sign x={sx} y={t<slide?SIGN[1]:mix(SIGN[1],HOLE.sign[1]-300,e(slide,.6))+signFall} foot={t<slide?366:mix(366,380,e(slide,.6))+signFall} r={t<pop?6*sin(t*16):t<2.7?14*sin(t*12)*(t>slide?1:.3):-4} hide={t>=pop?'rad':undefined} glow={t<pop?1:0} t={t}/>
      {fan('yang',0,F.yang,[[0,'surprised'],[1.45,'scared'],[2,'surprised'],[F.yang+.5,'fall'],[4.5,'point'],[5.6,'surprised']])}
      {fan('bunny',1,F.bunny,[[0,'point'],[1.4,'surprised'],[2.1,'scared'],[F.bunny+.5,'flat'],[4.7,'cry']])}
      {walk&&<Trail act={gallop(t).act} x={mix(-260,HOLE.d,e(.72,.6))} right dir={-1} hop={gallop(t).hop}/>}
      <Crew who="swiftdeer" act={walk?gallop(t).act:deer} x={mix(-260,HOLE.d,e(.72,.6))} y={dy} right size={D} t={t} hop={(walk?gallop(t).hop:float(3))+(t>1.3&&t<1.85?10*abs(sin(t*16)):0)+(t>5.4?12*abs(sin(t*9)):0)+22*pulse} r={!on&&t<F.d?5*sin(t*10):t>=F.d&&t<F.d+.5?30*k(F.d,.5):0} squash={.24*arc(F.d+.5,.26)} shadow={on||t>F.d+.45}/>
      <Crew who="inkthief" act={thief} x={tx} y={ty} size={T} t={t} hop={(t<pop?46+7*sin(t*16):60*arc(pop,.4))+float(5)+(t>1.7&&t<2.7?10*abs(sin(t*9)):0)+(t>4.35?16*abs(sin((t-4.35)*6)):0)} r={t>=pop&&t<1.05?14*sin(t*18):t>=F.t&&t<F.t+.5?-34*k(F.t,.5):0} squash={.24*arc(F.t+.5,.26)} shadow={on||t>F.t+.45}/>
      {t>=pop&&(()=>{const loot=thief.pose==='loot',hop=(t>1.7&&t<2.7?10*abs(sin(t*9)):0)+(t>4.35?16*abs(sin((t-4.35)*6)):0);return <Foot x={loot?tx-46:thief.pose==='flat'?tx-118:thief.pose==='giggle'?tx-92:tx-66} y={loot?ty-242-hop:thief.pose==='flat'?ty-62:thief.pose==='giggle'?ty-176:ty-204-hop} size={150} r={8*sin(t*5)} t={t}/>})()}
      {t<pop&&<Foot x={80+(8+30*e(.1,.5))*(.6+.4*sin(t*16))} y={196} size={128} t={t}/>}
      <Pop x={96} y={196} k={k(pop,.5)}/>
      {[HOLE.d,HOLE.yang,HOLE.bunny,HOLE.t].map((x,i)=>{const a=[F.d,F.yang,F.bunny,F.t][i]+.5;return <g key={i}><Ring x={x} y={PIT} k={k(a,.55)} w={150}/>{t>a&&t<a+.7&&<Dust x={x-30} y={PIT} t={t} s={.7} k={1-(t-a)/.7} dir={i%2?1:-1}/>}</g>})}
      {t>F.d+.55&&t<4.25&&<Stars x={HOLE.d+16} y={PIT-190} t={t}/>}{t>3.85&&t<4.35&&<Stars x={HOLE.t-40} y={PIT-110} t={t}/>}
      {t>2.05&&t<2.66&&[[HOLE.d+20,126],[HOLE.yang,170],[HOLE.bunny,184]].map(([x,y],i)=><Mark key={i} x={x} y={y} size={62} k={e(2.05+i*.13,.15)}>{i===1?'?':'!'}</Mark>)}
    </Cam></g></g></g>
}
/** 鹿群：圖、大小。前面的一路跑過去，最後七隻停下來（REST 是停的位置） */
const HERD:[string,number][]=[['prop:deer-shock',240],['🦌',200],['prop:deer-dad',290],['prop:deer-happy',190],['🦌',250],['prop:deer-shock',210],['prop:deer',270],['🦌',170],['prop:deer-dad',250],['prop:deer-shock',180],['🦌',230],['prop:deer-happy',260],['prop:deer-shock',220],['🦌',190]]
const STAY:[string,number,number][]=[['prop:deer-dad',280,40],['🦌',190,176],['prop:deer-happy',230,300],['prop:deer',200,424],['🦌',240,540],['prop:deer-shock',210,664],['prop:deer-dad',270,790]]
function RoadDeer({t:real,power,pulse}:P){
  const bang=1.5,t=stop(real,bang,.13),{ease:e,k,arc,span}=timing(t),n=5+Math.round(9*power),ride=span(2.2,6.5,.5),wait=span(4.7,6.1,.3)
  const kick=t>=.95&&t<1.6,dx=track(t,[[0,HOLE.d],[.8,HOLE.d-24],[1.08,HOLE.d+52],[1.7,HOLE.d+52],[2.1,HOLE.d]])
  const tile:Point=t<1.08?[HOLE.d+94,PIT-290]:[mix(HOLE.d+94,745,k(1.08,bang-1.08)),mix(PIT-290,PIT-350,k(1.08,bang-1.08))]
  // 鹿群往左流過去，大家在背上顛；4.7 秒一起停下來看：真的沒有路
  const up=(i:number)=>ride*(196+16*sin(i*3))+(1-wait)*ride*34*abs(sin(t*(8.4+i*.7)+i*1.3))
  const act=(list:[number,string][])=>poses(t,list),look=wait>.5
  const beast=(key:string,name:string,s:number,x:number,row:number,i:number,run:number)=>x<-260||x>1120?null:
    <Art key={key} name={run<.5&&name.startsWith('prop:')?['prop:deer','prop:deer-ear','prop:deer-happy'][i%3]:name} x={x} y={PIT-s*.44-run*30*abs(sin(t*(9+i%4)+i*1.7))+(row?10:-22)} size={s} r={run*8*sin(t*(9+i%4)+i)+(1-run)*7*sin(t*3+i)}/>
  const herd=(row:number)=><>{seq(n).filter(i=>i%2===row).map(i=>{const [name,size]=HERD[i];return beast('h'+i,name,size*(.92+.24*power),1000-(760+i%3*90)*(t-1.75-i*1.9/n),row,i,1)})}
    {STAY.filter((_,i)=>i%2===row).map(([name,size,rest],j)=>{const i=j*2+row,off=k(6.1+i*.04,.8);return beast('s'+i,name,size,rest+1150*(1-e(3.3+i*.09,1.15))-1300*off*off,row,i,t<4.4+i*.05||off>0?1:0)})}</>
  return <g transform={shake(t,bang,power)}><g transform={t>1.7&&t<4.6?`translate(0 ${(3+4*power)*sin(t*34)*span(1.7,4.5,.3)})`:undefined}><Cam z={mix(PITCAM.z,.86,ride)} x={400} y={mix(PITCAM.y,430,ride)}>
    <Land t={t} pit band={false} up={0}/>
    <Sign x={HOLE.sign[0]} y={HOLE.sign[1]} foot={PIT-12} hide="rad" r={-4+ride*6*sin(t*13)} t={t}/>
    {herd(0)}
    {([['yang',HOLE.yang,1,[[0,'point'],[1.6,'surprised'],[2.3,'jump'],[4.8,'think'],[6.5,'fall'],[7.2,'surprised']]],['bunny',HOLE.bunny,2,[[0,'cry'],[1.6,'surprised'],[2.6,'happy'],[4.9,'point'],[6.5,'flat'],[7.2,'cry']]]] as [string,number,number,[number,string][]][]).map(([who,x,i,list])=><Crew key={who} who={who} act={act(list)} x={x+ride*(1-wait)*14*sin(t*5+i)} y={PIT} size={210-(i-1)*8} t={t+i} right={t<2.4} hop={up(i)} r={ride*(1-wait)*12*sin(t*7+i)} shadow={ride<.1} squash={.2*arc(6.95+i*.05,.25)}/>)}
    <Crew who="swiftdeer" act={act([[0,'ready'],[.95,'kick'],[1.7,'smug'],[2,'surprised'],[2.4,'happy'],[4.75,'ponder'],[5.35,'point'],[6.35,'surprised'],[6.95,'angry']])} x={dx} y={PIT} right={t<2.2||t>4.9} size={D} t={t} hop={up(0)+22*pulse+(t>7.2?20*abs(sin((t-7.2)*8)):0)} r={ride*(1-wait)*7*sin(t*6)} squash={t<.95?.09*e(.2,.6):.2*arc(6.92,.25)} shadow={ride<.1}/>
    <Crew who="inkthief" act={act([[0,'loot'],[1.65,'surprised'],[2.4,'fall'],[4.9,'surprised'],[5.6,'laugh'],[6.45,'surprised'],[6.95,'loot']])} x={HOLE.t+ride*(1-wait)*26*sin(t*4)} y={PIT} size={T} t={t} hop={up(4)+(t<1.4?14*abs(sin(t*6)):0)} r={ride*(1-wait)*24*sin(t*7.7)} shadow={ride<.1} squash={.2*arc(6.98,.25)}/>
    {(t<1.65||t>=6.95)&&<Foot x={HOLE.t-46} y={PIT-242-(t<1.4?14*abs(sin(t*6)):0)} size={150} t={t} r={8*sin(t*5)}/>}
    {t>=1.65&&t<6.95&&<Foot x={HOLE.t-66+ride*(1-wait)*26*sin(t*4)} y={PIT-150-up(4)} size={130} t={t} r={12*sin(t*6)}/>}
    {herd(1)}
    {t<bang&&<><Glow x={tile[0]} y={tile[1]} r={110} t={t} color="#ffdca0"/><Tile char="鹿" x={tile[0]} y={tile[1]} size={124*(1+.1*arc(0,.3))} r={t>1.08?(t-1.08)*520:-5+4*sin(t*6)} hot={seq(11)} color="#c4631c"/></>}
    {kick&&<g transform={`translate(${2*(dx+60)} 0) scale(-1 1)`}><Crescent x={dx-20} y={PIT-190} k={k(1.05,.55)} power={power} reach={300}/></g>}
    <Impact x={745} y={PIT-350} k={k(bang,.6)} power={power} color="#ffe9c4"/>
    {t>bang&&seq(9).map(i=>{const u=k(bang+i*.03,.9);return u<=0||u>=1?null:<circle key={i} cx={745-(40+i*37%210)*u} cy={PIT-350-90*sin(PI*u)*(.4+i%3*.4)+330*u*u} r={9+i%4*5} fill="#d9a877" stroke="#7c4a2a" strokeWidth="4"/>})}
    {t>1.7&&t<4.8&&<Dust x={820} y={PIT} t={t} dir={-1} s={1.5} k={span(1.7,4.4,.4)}/>}
    {wait>0&&<><Mark x={300} y={292} k={wait} size={92}>?</Mark><Mark x={500} y={268} k={clamp(wait*1.4-.3)} size={70}>?</Mark><Mark x={402} y={244} k={clamp(wait*1.6-.5)} size={58}>?</Mark></>}
  </Cam></g></g>
}
function RoadBack({t:real,power,pulse}:P){
  const hit=1.4,snap=2,t=stop(stop(real,hit,.13),snap,.1),{ease:e,k,arc,span}=timing(t),rise=clamp((t-2.35)/.6),lift=rise*rise*(3-2*rise)
  const ground=mix(PIT,GROUND,lift),toss=(70+130*power)*arc(2.92,.62),lay=clamp((t-3.05)/1.75),roll=1-(1-lay)**1.5
  const run=t>5.1,g=gallop(t),dx=t<5.1?track(t,[[0,HOLE.d],[.8,HOLE.d-30],[hit,470],[hit+.12,470],[2.02,268]]):track(t,[[5.1,268],[5.5,200],[6.1,FRONT]])
  const deer=t>=.85&&t<1.15?still('leap'):run&&t<9?g.act:poses(t,[[0,'ready'],[1.15,'kick'],[hit+.16,'jump'],[2.02,'show'],[2.92,'jump'],[3.55,'know'],[4.75,'happy']])
  const flick=5.75,tx=t<hit?HOLE.t:track(t,[[hit,HOLE.t],[1.9,690],[2.6,650],[flick,650],[6.7,BEHIND]])
  const thief=t>6.75?scurry(t):undefined,u=k(hit,snap-hit),fp:Point=[mix(HOLE.t-60,HOLE.sign[0]-28,u),mix(PIT-242,HOLE.sign[1],u)-96*sin(PI*u)]
  const cx=run?-LOOP*e(5.1,2.9)*2:0,cam=e(2.4,.6),peak=span(3.25,4.95,.6),whole=t>=snap
  return <g transform={shake(t,hit,power)}><g transform={shake(t,snap,power*.6)}><Cam z={mix(PITCAM.z,1,cam)+.3*peak} x={400+8*peak} y={mix(PITCAM.y,225,cam)-50*peak}>
    <Land t={t} cx={cx} pit={t<3} up={roll} rolled={lay>0&&lay<1} band={t>2.35} dy={GROUND-392+(1-lift)*300}/>
    {t>2.35&&lift<1&&<rect x="-900" y={476+(1-lift)*300} width="2600" height="500" fill="#8f5836"/>}
    {t<5.1+1.2&&<g>{!whole||t<2.36?<Sign x={HOLE.sign[0]} y={HOLE.sign[1]} foot={PIT-12} hide={whole?undefined:'rad'} glow={whole?1:0} r={whole?8*sin(t*30)*(1-k(snap,.5)):-4} t={t}/>
      :<Tile char="路" x={mix(HOLE.sign[0],532,e(2.36,.4))-cx} y={mix(HOLE.sign[1],138,cam)} size={mix(128,176,e(2.4,.4))*(1-e(3.15,.45))} hot="rad" r={8*sin(t*3)}/>}</g>}
    {(['yang','bunny'] as const).map((who,i)=><Crew key={who} who={who} act={poses(t,who==='yang'?[[0,'surprised'],[hit,'jump'],[snap,'happy'],[2.92,'jump'],[3.6,'point'],[5,'wave']]:[[0,'cry'],[hit,'surprised'],[2.95,'jump'],[3.7,'happy'],[5,'jump']])} x={mix(HOLE[who],[136,372][i],i?e(2.1,.6):e(1.42,.5))-cx} y={ground-(lift>0?34*lift:0)} right={t<3.4&&i===0||t<hit} size={210-i*8} t={t+i} hop={toss*(.8+.35*i)+(t>3.6?16*abs(sin(t*(6+i)+i)):0)} r={toss*.12*(i?-1:1)}/>)}
    {t>=1.05&&t<1.4&&<Trail act={still('leap')} x={dx} y={PIT} hop={90} right dir={-1}/>}
    {t>hit&&t<2||t>flick&&t<flick+.7?<Flip pose="surprised" x={tx} y={ground} hop={130*arc(hit,.6)+(150+60*power)*arc(flick,.7)} r={t<2?360*k(hit,.6):-360*k(flick,.7)}/>
      :<Crew who="inkthief" act={thief?.act??poses(t,[[0,'loot'],[2,'fall'],[2.92,'surprised'],[3.7,'ponder'],[4.5,'angry'],[6.4,'fall']])} x={tx} y={ground} size={T} t={t} hop={(t<hit?14*abs(sin(t*6)):0)+toss*1.1+(thief?.hop??0)} r={thief?.r??0} squash={.2*arc(2,.25)+.2*arc(6.45,.25)+(t>4.5&&t<flick?.04*sin(t*20):0)}/>}
    {run&&<Trail act={g.act} x={dx} hop={g.hop} gap={50+26*power}/>}
    {run&&<Dust x={dx+60} t={t} s={1.1}/>}
    <Crew who="swiftdeer" act={deer} x={dx} y={ground} right={t<3.4} size={D} t={t} hop={(t>.8&&t<hit?110*sin(PI*k(.8,.8)):t>=hit&&t<2.02?60*(1-k(hit,.62))+90*arc(hit+.12,.5):0)+toss+(run?g.hop:0)+22*pulse} r={t>=.85&&t<1.7?-10:run?g.r-5:0} squash={t<.8?.12*e(.2,.6)+.015*sin(t*40):0}/>
    {t<.85&&<Glow x={dx} y={PIT-20} r={100} t={t} k={e(.2,.5)} color="#d7a0ff"/>}
    {t<snap&&<Foot x={t<hit?HOLE.t-46:fp[0]} y={t<hit?PIT-242-14*abs(sin(t*6)):fp[1]} size={150} r={t<hit?8*sin(t*5):-720*u} t={t}/>}
    <g transform="translate(980 0) scale(-1 1)"><Crescent x={450} y={PIT-190} k={k(1.18,.55)} power={power} reach={260}/></g>
    <Impact x={HOLE.t-84} y={PIT-226} k={k(hit,.5)} power={power*.8}/><Pop x={HOLE.sign[0]} y={HOLE.sign[1]} k={k(snap,.5)}/>
    <Ring x={400} k={k(2.95,.7)} w={520}/>
    {t>4.75&&t<6&&seq(6).map(i=><Pop key={i} x={410+[-70,70,-40,96,0,-96][i]} y={[40,30,90,80,-4,84][i]} k={k(4.75+i*.13,.5)}/>)}
    {t>flick-.05&&t<flick+.8&&<Ring x={BEHIND} k={k(flick,.6)} w={180} color="#ffe9a8"/>}
  </Cam><Speed t={t} k={span(5.2,8,.3)*.8}/></g></g>
}
/** 他站在前面捧著那兩隻腳，這是「腳不見了」到「快給她」每一段共用的位置 */
const TEASE=166,SEAT=452
function NoFoot({t:real,pulse}:P){
  const snatch=1.18,t=stop(real,snatch,.12),{ease:e,k,arc,span}=timing(t),g=gallop(t),run=t<snatch,s=scurry(t)
  const cx=-LOOP*2*(1-(1-clamp(t/1.75))**1.6),x=track(t,[[0,FRONT],[.7,FRONT+30],[snatch,350],[2.1,SEAT]])
  const tx=t<snatch?track(t,[[0,BEHIND],[.75,560],[snatch,486]]):track(t,[[snatch,486],[2,TEASE]])
  const thief=t<.8?s.act:poses(t,[[0,'dash'],[.8,'grab'],[2,'loot'],[3.6,'laugh'],[4.4,'loot'],[5.4,'happy']])
  const zoom=span(1.9,3.35,.45),fall=t>=3.3&&t<4,sit=t>=4.75,tease=t>2?14*abs(sin((t-2)*6)):0
  const hands:Point=t<2?[tx-126,GROUND-160-70*arc(snatch,.82)]:thief.pose==='laugh'?[TEASE+104,GROUND-52]:thief.pose==='happy'?[TEASE,GROUND-276-tease]:[TEASE+56,GROUND-256-tease]
  return <g transform={shake(t,snatch,.4)}><Cam z={1+.18*zoom} x={mix(400,346,zoom)} y={mix(225,220,zoom)}>
    <Land t={t} cx={cx}/>
    {run?<><Trail act={g.act} x={x} hop={g.hop}/><Dust x={x+60} t={t}/><Crew who="swiftdeer" act={g.act} x={x} size={D} t={t} hop={g.hop+22*pulse} r={g.r-5}/></>
      :!sit?<Footless pose={t<1.9?'brake':t<2.75?'listen':t<3.3?'surprised':t<4.1?'scared':'cry'} x={x} y={GROUND-(t<3.3?0:46*abs(sin((t-3.3)*6.5))*(t<4.3?1:0))-22*pulse} t={t} r={t<1.9?-6:fall?22*sin((t-3.3)*7):0} squash={.12*arc(3.3+.48,.2)+.12*arc(4.26,.2)}/>
      :<Ball x={SEAT} y={GROUND-BALLR-8-(60*arc(4.75,.4)+22*pulse)} r={-360*e(4.75,.45)+9*sin(t*7)} t={t}/>}
    <Ink x={x} y={360} k={k(snatch,.8)} n={12}/>{!run&&t<2&&<Dust x={x-60} dir={-1} t={t} s={1.1} k={1-k(1.5,.5)}/>}
    {t>=2.05&&t<3.3&&<Mark x={SEAT+104} y={296} k={e(2.15,.2)} size={84}>?</Mark>}<Pop x={SEAT} y={320} k={k(4.72,.4)}/>
    {t>snatch&&t<2?<Flip pose="happy" x={tx} hop={26+96*arc(snatch,.82)} r={-360*k(snatch,.8)}/>:<Crew who="inkthief" act={thief} x={tx} right={t>=2} size={T} t={t} hop={t<.8?s.hop:t<2?26:thief.pose==='loot'||thief.pose==='happy'?tease:0} r={t<.8?s.r:0} squash={thief.pose==='laugh'?.05*sin(t*18):0}/>}
    {!run&&<Feet x={hands[0]} y={hands[1]} t={t} s={thief.pose==='happy'?.7:.86} r={t<2?-360*k(snatch,.8):thief.pose==='laugh'?0:10*sin(t*6)}/>}
    <Pop x={x-20} y={350} k={k(snatch,.45)}/>
  </Cam><Speed t={t} k={.9*(1-k(1,.5))}/></g>
}
function Roll({t:real,pulse}:P){
  const tail=2.2,tree=3.05,head=3.85,t=stop(stop(stop(real,tail,.08),tree,.1),head,.08),{ease:e,k,arc,span}=timing(t)
  const cx=-LOOP*2*e(.75,1.75),low=GROUND-BALLR-6
  // 先前後搖三下，滾起來，壓過尾巴彈起來，撞樹，再從他頭上彈回來
  let x=SEAT+30*sin(t*7)*(1-e(.7,.3)),y=low,r=(x-SEAT)*1.2
  if(t>.75){x=track(t,[[.75,SEAT],[1.15,500],[1.7,430],[tail,300]]);r=-560*(t-.75)**1.5;y=low-20*abs(sin(t*9))*(t<tail?1:0)}
  if(t>=tail&&t<tree){const u=k(tail,tree-tail);x=mix(300,706,u);y=mix(low,214,u)-84*sin(PI*u);r=-975+u*620}
  if(t>=tree&&t<head){const u=k(tree,head-tree);x=mix(706,196,u);y=mix(214,150,u)-58*sin(PI*u);r=-355-u*760}
  if(t>=head){const u=k(head,.75);x=mix(196,SEAT,u);y=mix(150,low,u*u)-70*sin(PI*u)*(1-u);r=-1115+u*395;if(u>=1){const v=t-head-.75;y=low-70*Math.exp(-v*2.6)*abs(sin(v*8));r=-720+9*sin(t*7)}}
  const tx=track(t,[[0,TEASE],[.9,TEASE],[1.6,214],[tail,214],[3,TEASE]]),flee=t>.95&&t<tail,s=scurry(t)
  const thief=flee?s.act:poses(t,[[0,'happy'],[.55,'lift'],[tail,'melt'],[tail+.12,'jump'],[2.95,'lift'],[head,'flat'],[4.5,'dizzy'],[5.2,'loot']])
  const hop=flee?s.hop:t>=tail&&t<2.95?84*arc(tail+.05,.7):t>=2.95&&t<head?10*abs(sin(t*13)):t>5.2||t<.55?14*abs(sin(t*6)):0,squish=t>tail-.1&&t<tail+.2||t>head-.02&&t<head+.1
  const feet:Point=t<.55?[tx,GROUND-276-hop]:t<.95?[tx,GROUND-276]:t>=5.2?[tx+56,GROUND-256-hop]:flee?[tx-96,GROUND-190-hop]:t<head?[tx,GROUND-276-hop-20*arc(tail,.7)]:[tx+112,GROUND-52-170*arc(head,.7)]
  const bend=t>tree?-22*Math.exp(-(t-tree)*2.2)*cos((t-tree)*13):0
  return <g transform={shake(t,tail,.25)}><g transform={shake(t,tree,.55)}><g transform={shake(t,head,.4)}><Cam z={1.03}>
    <Land t={t} cx={cx} bend={16*span(1,2.2,.3)}/>
    {t>1.5&&(()=>{const X=770-(cx+3000);return X<1100&&<g transform={`translate(${X} 372) skewX(${-bend})`}><image href="/props/tree.png" x="-190" y="-357" width="380" height="380"/></g>})()}
    {t>tree&&seq(8).map(i=>{const u=k(tree+i*.07,1.5);return u>0&&u<1&&<Art key={i} name="prop:leaf" x={640+i*47%210+30*sin(t*4+i)} y={120+i*31%90+250*u} size={34} r={t*200+i*50}/>})}
    {thief.pose!=='flat'&&!squish&&<path d={`M${tx+36} ${372-hop}Q${tx+110} ${392-hop*.4} ${tx+124} ${368-hop*.3}`} stroke="#2a1b4d" strokeWidth="15" strokeLinecap="round" fill="none" opacity={flee?1:0}/>}
    <Crew who="inkthief" act={thief} x={tx} size={T} right={!flee&&t<.95||t>=2.95} t={t} hop={hop} squash={t<tail+.12&&t>=tail?.15:thief.pose==='lift'?.04*sin(t*24):0} r={flee?s.r:t>=tail&&t<2.95?10*sin(t*20):0}/>
    {t>tail+.2&&t<head&&<g transform={`translate(${tx+52} ${GROUND-hop+4}) scale(${e(tail+.2,.3)*(1+.12*sin(t*14))})`}><image href="/props/bump.png" x="-34" y="-58" width="68" height="68"/></g>}
    <Feet x={feet[0]} y={feet[1]} t={t} s={t<.95||t>=tail&&t<head?.7:.86} r={t>head&&t<4.6?360*k(head,.7):8*sin(t*6)}/>
    {t>.9&&t<tail&&<Dust x={x+50} t={t} s={1.1}/>}
    {(t>1&&t<tail||t>tail&&t<4.4)&&seq(2).map(i=><g key={i} opacity={.3-.12*i}><circle cx={x+(t<tail?1:t<tree?-1:1)*(44+44*i)*(t>head?-1:1)} cy={y+(t>tail?14*(i+1):0)} r={72-i*12} fill="#c98bf0"/></g>)}
    <Ball x={x} y={y-22*pulse} r={r} t={t} w={t<tail?1:1+.18*arc(tree,.2)*-1} h={t>=head+.75?1-.14*arc(head+.75,.2):1}/>
    <Impact x={250} y={378} k={k(tail,.5)} power={.45}/><Impact x={716} y={214} k={k(tree,.5)} power={.55}/><Impact x={190} y={196} k={k(head,.5)} power={.45}/>
    {t>4.1&&t<5.2&&<Stars x={TEASE+26} y={t<4.5?300:212} t={t}/>}
    {t>5&&<Stars x={SEAT+30} y={214} t={t} n={3} k={span(5,6.6,.3)}/>}
  </Cam></g></g></g>
}
/** 小車：窗戶是空的，她整個人塞在裡面，角和手從車頂穿出來。(x,y) 是車輪碰地的中間 */
const CARW=300
function Car({x,y,t,r=0,wheels=2,inside,roof=true,body=true}:{x:number;y:number;t:number;r?:number;wheels?:number;inside?:ReactNode;roof?:boolean;body?:boolean}){
  const line={stroke:ink,strokeWidth:7,strokeLinejoin:'round' as const}
  return <At x={x} y={y} r={r}>
    {body&&roof&&<path d="M-78 -96L-56 -176H74L98 -96Z" fill="#5b2030" {...line}/>}
    {inside}
    {body&&<><path d="M-150 -34Q-158 -92 -96 -98H112Q150 -96 150 -34Z" fill="#ff5a4d" {...line}/><path d="M-140 -62Q-138 -86 -96 -88H104" stroke="#ffb0a4" strokeWidth="8" fill="none" strokeLinecap="round"/>
      <path d="M16 -96V-38" stroke={ink} strokeWidth="5"/><circle cx="-128" cy="-64" r="13" fill="#fff1a2" {...line} strokeWidth="5"/><path d="M-158 -30H154" stroke="#c9ccd8" strokeWidth="13" strokeLinecap="round"/><path d="M34 -78h26" stroke="#fff" strokeWidth="8" strokeLinecap="round"/></>}
    {roof&&<Roof/>}
    {[-88,88].slice(0,wheels).map((w,i)=><At key={i} x={w} y={-26} r={-t*300}><Wheel/></At>)}
  </At>
}
const Wheel=()=><g><circle r="29" fill="#39324a" stroke={ink} strokeWidth="6"/><circle r="13" fill="#f0eef6"/><path d="M-13 0H13M0 -13V13" stroke="#8d86a3" strokeWidth="4"/></g>
const Roof=()=><g stroke={ink} strokeWidth="7" strokeLinejoin="round"><path d="M-82 -98L-58 -178M98 -98L76 -178" stroke="#ff5a4d" strokeWidth="13"/><path d="M-72 -166Q-70 -194 -44 -194H62Q90 -194 92 -166Z" fill="#ff5a4d"/><path d="M-34 -192l12 13l14 -12l15 12l14 -12l13 11l12 -12" fill="none" stroke="#ffd9d3" strokeWidth="5"/></g>
function FootCar({t:real,power,pulse}:P){
  const hit=1.42,pop=5.75,t=stop(stop(real,hit,.14),pop,.1),{ease:e,k,arc,span}=timing(t),inCar=t>=hit&&t<pop
  const cxr=t<hit?track(t,[[0,1010],[.8,1010],[hit,SEAT+50]]):track(t,[[hit,SEAT+50],[2.1,400],[3,410],[pop,430]])
  const hop=t>2.75&&t<4.7?(22+46*power)*abs(sin((t-2.75)*6.44)):0,tilt=t>2.1&&t<4.7?(5+7*power)*sin((t-2.1)*6.44):t>=4.7&&t<pop?-9+4*sin(t*20)*e(5,.2):t<hit?0:-16*arc(hit,.5)
  const bang=GROUND+4,zoom=span(1.9,4.6,.5),off=4.62,mx=t<.8?track(t,[[0,930],[.4,690]]):t<hit?cxr+176:track(t,[[hit,cxr+176],[2,646],[4.7,646],[5,592],[pop,592],[6.1,690],[6.7,690],[7.5,1020]])
  const monkey=poses(t,[[0,'dash'],[.4,'charge'],[.8,'push'],[hit+.25,'happy'],[3,'surprised'],[3.9,'ponder'],[4.85,'pull'],[pop,'fall'],[6.35,'bare-shock'],[6.7,'flee']])
  const thief=poses(t,[[0,'loot'],[1.2,'surprised'],[2.2,'laugh'],[5.05,'dizzy'],[6.4,'loot']]),th=thief.pose==='loot'?14*abs(sin(t*6)):0
  const w1=k(off,.55),fly=k(pop,1.05),deerBack=t>=pop
  return <g transform={shake(t,hit,power)}><g transform={shake(t,pop,.5)}><Cam z={1+.1*zoom} x={mix(400,392,zoom)} y={mix(225,226,zoom)}>
    <Land t={t}/>
    <Crew who="inkthief" act={thief} x={TEASE-20*zoom} size={T} right t={t} hop={th} squash={thief.pose==='laugh'?.05*sin(t*17):.2*arc(5.05,.25)}/>
    <Feet x={thief.pose==='loot'?TEASE+56:TEASE+66-20*zoom} y={GROUND-(thief.pose==='loot'?256+th:40)} t={t} r={thief.pose==='loot'?8*sin(t*6):0} s={thief.pose==='loot'?.86:.72}/>
    {monkey.pose==='charge'&&<Glow x={mx-60} y={GROUND-130} r={110} t={t} k={e(.4,.3)}/>}
    <Crew who="ironmonkey" act={monkey} x={mx} size={300} t={t} hop={(t<.4||t>6.7?14*abs(sin(t*14)):monkey.pose==='happy'?20*abs(sin(t*7)):0)} right={t>6.7} r={monkey.pose==='pull'?5*sin(t*20)+4:0} squash={.2*arc(pop+.1,.25)}/>
    {t<hit&&<Ball x={SEAT} y={GROUND-BALLR-8-22*pulse-(t>1.1?14*abs(sin(t*20)):0)} r={9*sin(t*7)} t={t}/>}
    {t<.85&&<Charge c="車" from={[SEAT+6,128]} to={[730,300]} t={t}/>}
    {/* 撞完偷字怪彈回來的輪子，從車子後面飛過去 */}
    {t>off&&w1>=1&&t<7.6&&(()=>{const u=w1,v=k(5.05,.9),away=k(5.95,1.5);return <At x={u<1?mix(cxr+88,TEASE+20,u):mix(TEASE+20,560,v)+420*away} y={u<1?GROUND-22-44*sin(PI*u)-60*u:GROUND-82-150*sin(PI*v)+60*v} r={-t*500}><Wheel/></At>})()}
    {inCar||t<hit&&t>.78?<Car x={cxr} y={bang-hop-20*pulse*(t>hit?1:0)} r={tilt} t={t<2.1?t:2.1} wheels={t>off?1:2} roof inside={inCar&&<g>
      <g transform={`translate(10 ${-6-10*abs(sin(t*13))*span(3,pop,.2)}) rotate(${5*sin(t*13)*span(2.4,pop,.2)})`}><clipPath id="wr-car"><rect x="-240" y="-400" width="480" height="330"/></clipPath><image href="/hero/swiftdeer/stuck.png" x={-.49*430} y={-309} width="430" height="430" clipPath="url(#wr-car)"/></g></g>}/>:null}
    {inCar&&<g transform={`translate(${cxr} ${bang-hop-20*pulse}) rotate(${tilt})`}><Impact x={10} y={-196} k={k(hit+.02,.5)} power={power*.8}/></g>}
    {t<hit&&t>.8&&<Dust x={cxr+150} t={t} s={1.3}/>}{t>=hit&&t<2.1&&<Dust x={cxr-140} t={t} dir={-1} s={1.2}/>}
    {t>2.75&&t<4.7&&<Dust x={cxr} t={t} s={.7} k={.5}/>}
    {/* 輪子自己跑掉，一路滾去撞偷字怪 */}
    {t>off&&w1<1&&(()=>{const u=w1,v=k(5.05,.9),away=k(5.95,1.5);return <At x={u<1?mix(cxr+88,TEASE+20,u):mix(TEASE+20,560,v)+420*away} y={u<1?GROUND-22-44*sin(PI*u)-60*u:GROUND-82-150*sin(PI*v)+60*v} r={-t*500}><Wheel/></At>})()}
    <Impact x={TEASE+10} y={240} k={k(5.05,.5)} power={.4}/>
    {deerBack&&<>{fly<1&&<At x={430+420*fly} y={bang-80-230*sin(PI*fly)+60*fly} r={300*fly}><g transform="translate(0 80)"><Car x={0} y={0} t={0} roof={false} wheels={1}/></g></At>}
      <Body pose="dizzy" cy={.74} x={mix(430,SEAT+10,e(pop,.6))} y={GROUND-70-130*arc(pop,.6)-22*pulse} r={-14*arc(pop,.6)+3*sin(t*5)}/><Puffs x={mix(430,SEAT+10,e(pop,.6))-94} y={GROUND-14-130*arc(pop,.6)} s={.8} t={t}/>
      {t<7.35&&<g transform={`translate(${SEAT+16+150*k(6.9,.5)} ${GROUND+34-130*arc(pop,.6)+60*k(6.9,.5)**2}) rotate(${6*sin(t*9)+90*k(6.9,.5)})`} opacity={1-k(7.15,.2)}><Roof/></g>}
      <Pop x={430} y={250} k={k(pop,.5)}/>{t>pop+.5&&<Stars x={SEAT+40} y={186} t={t} n={3} k={span(pop+.5,7.7,.2)}/>}</>}
    {t>2.95&&t<4.6&&[0,1].map(i=><Mark key={i} x={cxr+(i?122:-112)} y={150-hop*.6} size={66} k={arc(2.95+i*.42,.8)+arc(3.8+i*.3,.7)}>!</Mark>)}
  </Cam></g></g>
}
function FootBack({t:real,power,pulse}:P){
  const hit=1.4,put=2.12,t=stop(stop(real,hit,.14),put,.12),{ease:e,k,arc,span}=timing(t),low=GROUND-BALLR-8
  const zip=3.08,zip2=6.3,g=gallop(t),x=t<hit?track(t,[[0,SEAT],[.75,SEAT+60],[1,SEAT+70],[hit,250]]):track(t,[[hit,250],[put,430],[zip-.05,446]])
  const cx=t<zip?0:-LOOP*2*e(zip,.75)-LOOP*2*e(zip2,1.4)
  const by=t<hit?low-(t>1?18*abs(sin(t*20)):0):low-46*sin(PI*k(hit,put-hit)),spin=t<.95?-(t*t)*1500:-1354-(t-.95)*1700
  const fu=k(hit,put-hit),fp:Point=[mix(TEASE+56,x+4,fu)+96*sin(PI*fu),mix(GROUND-256,GROUND-30,fu*fu)-70*sin(PI*fu)]
  const front=t<zip?0:track(t,[[zip,446],[zip+.18,-300],[zip+.3,-300],[4,FRONT],[zip2,FRONT],[zip2+.16,FRONT-60],[7.2,FRONT]])
  const zooming=t>=zip&&t<3.85||t>zip2,act=zooming?g.act:poses(t,[[0,'jump'],[put,'stomp'],[2.55,'happy'],[2.95,'ready'],[3.85,'brake'],[4.25,'show'],[4.75,'doze'],[5.4,'wave']])
  const dx=t<zip?x:front,tx=t<zip+.5?(t<hit?TEASE:mix(TEASE,112,e(hit,.4))):track(t,[[4.2,960],[5.5,600],[zip2,600],[7.2,BEHIND]])
  const s=scurry(t),thief=t<zip+.5?poses(t,[[0,'loot'],[1.05,'surprised'],[hit,'surprised'],[2,'fall'],[2.75,'surprised']]):t<5.5?s.act:poses(t,[[0,'flee'],[5.5,'grab'],[zip2+.05,'surprised'],[6.95,'angry'],[7.5,'dash']])
  const word=t<put+.95
  return <g transform={shake(t,hit,power)}><g transform={shake(t,put,power*.6)}><Cam z={1+.16*span(1.7,3,.4)} x={mix(400,430,span(1.7,3,.4))} y={mix(225,232,span(1.7,3,.4))}>
    <Land t={t} cx={cx} bend={34*span(zip,3.9,.2)+20*span(zip2,8.5,.3)}/>
    {word&&<g opacity={1}><Tile char="腳" x={610} y={118} size={138*(1+.25*arc(put,.35))*(1-e(put+.7,.24))} hide={t<put?'rad':[]} hot="rad" color="#b03be0" r={5*sin(t*4)}/></g>}
    {t>hit&&t<2?<Flip pose="surprised" x={tx} hop={(80+60*power)*arc(hit,.6)} r={-420*k(hit,.6)}/>
      /* 她一步衝過去的風：他像陀螺一樣原地轉，一路被吹走 */
      :t>=zip+.06&&t<zip+1?<Flip pose="surprised" x={130+980*k(zip+.1,.85)**1.7} hop={40*arc(zip+.06,.5)} w={Math.sign(cos((t-zip)*23)||1)*Math.max(.16,abs(cos((t-zip)*23)))} r={9*sin(t*12)}/>
      :t<zip+.06&&<Crew who="inkthief" act={thief} x={tx} size={T} right={t<hit} t={t} hop={t<1.05?14*abs(sin(t*6)):0} squash={.2*arc(2,.25)}/>}
    {t<.98&&<Glow x={x} y={low} r={120+60*power} t={t} k={e(.1,.6)} color="#d49bff"/>}
    {t<hit&&<>{t>.3&&seq(3).map(i=><path key={i} d={`M${x-92-10*i} ${low+10}A${92+i*10} ${92+i*10} 0 0 1 ${x+20} ${low-90-i*10}`} transform={`rotate(${-t*900-i*120} ${x} ${low})`} stroke="#fff" strokeWidth={9-i*2} fill="none" strokeLinecap="round" opacity=".85"/>)}<Dust x={x+50} t={t} s={1+.6*power} k={e(.2,.3)}/>
      {t>1&&seq(3).map(i=><circle key={i} cx={x+(3-i)*48} cy={by} r={56+i*8} fill="#c98bf0" opacity={.14+.1*i}/>)}</>}
    {t<put&&<Ball x={x} y={by-22*pulse} r={spin} t={t} w={t<.95?1+.08*sin(t*50):1.08}/>}
    {t>=put&&<>{zooming&&<Trail act={act} x={dx} hop={g.hop} n={3+Math.round(2*power)} gap={54+40*power}/>}
      {zooming&&<Dust x={dx+60} t={t} s={1.2}/>}{t>3.85&&t<4.3&&<Dust x={dx-90} dir={-1} t={t} s={1.2}/>}
      <Glow x={dx} y={GROUND-20} r={110+70*power} t={t} k={span(put,3.9,.15)} color="#f0a8ff"/>
      <Crew who="swiftdeer" act={act} x={dx} size={D} t={t} hop={(zooming?g.hop:t>5.4?30*abs(sin((t-5.4)*7)):t>2.55&&t<2.95?40*arc(2.55,.4):0)+22*pulse} r={zooming?g.r-8:0} squash={.22*arc(put,.22)+(t>2.95&&t<zip?.1:0)}/>
      {t>4.75&&t<5.45&&<Mark x={dx+92} y={132} k={arc(4.75,.75)} size={64} fill="#6a55c9">Z</Mark>}</>}
    {t<put&&<Feet x={t<hit?TEASE+56:fp[0]} y={t<hit?GROUND-256-(t<1.05?14*abs(sin(t*6)):0):fp[1]} t={t} r={t<hit?8*sin(t*6):360*fu} s={.86+.3*sin(PI*fu)}/>}
    <Impact x={208} y={278} k={k(hit,.6)} power={power}/><Ink x={190} y={270} k={k(hit,.9)} n={10}/>
    <Impact x={x} y={GROUND-24} k={k(put,.5)} power={power*.8} color="#f7d3ff"/><Ring x={x} k={k(put,.7)} w={240+260*power} color="#f3c2ff"/><Ring x={446-(cx)} k={k(zip,.5)} w={300}/>
    {t>=4.2&&<>{t>zip2+.05&&t<zip2+.6?<Flip pose="surprised" x={tx} hop={70*arc(zip2+.05,.5)} r={-360*k(zip2+.05,.5)}/>:<Crew who="inkthief" act={thief} x={tx} size={T} t={t} hop={t<5.5||t>7.5?s.hop:t<zip2?44*abs(sin((t-5.5)*7.8)):0} r={t<5.5?s.r:0} squash={t>6.95&&t<7.5?.04*sin(t*24):0}/>}
      {t<5.5&&seq(3).map(i=>{const u=(t*1.6+i*.33)%1;return <path key={i} d="M0 -13Q12 4 0 9Q-12 4 0 -13Z" transform={`translate(${tx+70+70*u} ${190-40*u+60*u*u}) scale(1.4)`} fill="#8fdcff" stroke="#3a9fd4" strokeWidth="2" opacity={1-u}/>})}</>}
  </Cam><Speed t={t} k={span(zip,3.85,.12)+span(zip2,8.5,.2)*.9}/></g></g>
}
/** 大果樹：三段戲共用。(x) 是樹幹，sway 是搖幾度，left 是還剩幾顆畫在樹上的果（圖上本來就有果） */
const TREE=128
function BigTree({x=TREE,sway=0,bare=false}:{x?:number;sway?:number;bare?:boolean}){
  return <g transform={`translate(${x} 376) skewX(${-sway})`}><ellipse rx="86" ry="13" fill="#1d183833"/><image href={`/props/${bare?'tree':'apple-tree'}.png`} x="-215" y="-404" width="430" height="430"/></g>
}
const Apple=({x,y,s=52,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} r={r} s={s/52}><path d="M0 -14C-9 -23 -27 -17 -25 3C-23 20 -10 27 0 21C10 27 23 20 25 3C27 -17 9 -23 0 -14Z" fill="#ee2f33" stroke={ink} strokeWidth="4" strokeLinejoin="round"/>
  <path d="M-16 -5Q-17 -11 -10 -13" stroke="#ffb3a6" strokeWidth="5" fill="none" strokeLinecap="round"/><path d="M0 -14Q0 -22 4 -27" stroke="#7a4a2a" strokeWidth="4.5" fill="none" strokeLinecap="round"/><path d="M4 -20Q12 -31 22 -25Q15 -15 4 -20Z" fill="#63c04a" stroke={ink} strokeWidth="2.5"/></At>
/** 坐在樹下頭昏的位置（〈撞到大樹〉結尾、〈回來找他〉開頭） */
const DAZED=300
function Crash({t:real,pulse}:P){
  const hit=2.2,t=stop(real,hit,.17),{ease:e,k,arc,span}=timing(t),s=scurry(t),g=gallop(t),cx=-LOOP*2*clamp(t/hit)
  const x=t<hit?track(t,[[0,BEHIND],[1.05,330],[1.5,318],[hit,TREE+92]]):track(t,[[hit,TREE+92],[2.75,TREE+92],[3.1,DAZED]])
  const look=t>=1.15&&t<hit,act=t<1.15?still((t*3)%1<.5?'dash':'flee'):poses(t,[[0,'dash'],[1.15,'laugh'],[1.72,'point'],[hit,'surprised'],[2.62,'flat'],[3.1,'dizzy'],[5.2,'slip'],[5.62,'dizzy']])
  const sway=t>=hit?-15*Math.exp(-(t-hit)*1.5)*cos((t-hit)*12):0,treeX=TREE-(cx+LOOP*2)
  const by=t<3.9,dx=by?track(t,[[0,FRONT],[1.05,560],[1.75,590],[hit,630]]):track(t,[[4.35,630],[5.2,-330]]),dash=t<1.6||t>4.5
  const deer=dash?g.act:poses(t,[[0,'surprised'],[1.6,'wait'],[2.05,'brake'],[2.75,'surprised'],[3.35,'scared'],[3.85,'ponder'],[4.25,'ready']])
  const drops=[[2.72,300,-50],[3.35,316,60],[3.95,296,-80],[4.55,310,120],[4.98,300,90]]
  return <g transform={shake(t,hit,1)}><Cam z={1+.12*span(2.5,4.3,.5)} x={mix(400,366,span(2.5,4.3,.5))} y={mix(225,232,span(2.5,4.3,.5))}>
    <Land t={t} cx={cx}/>{treeX>-400&&<BigTree x={treeX} sway={sway}/>}
    {dash&&t<1.6&&<><Trail act={g.act} x={dx} hop={g.hop} n={2}/><Dust x={dx+60} t={t}/></>}
    {t<1.15&&<><Trail who="inkthief" act={act} x={x} size={T} hop={s.hop} n={2} gap={50}/></>}{t<hit&&<Dust x={x+50} t={t} s={1.1}/>}
    <g transform={t>=hit&&t<2.62?`translate(${x-60} 0) scale(${mix(.6,.95,k(hit+.1,.32))} 1) translate(${60-x} 0)`:undefined}>
      <Crew who="inkthief" act={act} x={x} size={T} right={look} t={t} hop={t<1.15?s.hop+8:look?16*abs(sin(t*14)):t<2.62?64*(1-k(hit+.1,.42)):t>5.2&&t<5.62?20*arc(5.2,.42):0} r={look?9:t<1.15?s.r-6:t>5.2&&t<5.62?16*sin((t-5.2)*15):t>5.62?3*sin(t*5):0} squash={drops.reduce((a,[d])=>a+.12*arc(d+.02,.18),0)+.2*arc(2.62,.2)}/></g>
    {t>=4.35&&<Trail act={g.act} x={dx} hop={g.hop+70*arc(4.5,.55)}/>}
    <Crew who="swiftdeer" act={deer} x={dx} size={D} t={t} hop={(dash?g.hop:0)+(t>4.5?80*arc(4.45,.6):0)+22*pulse} r={dash?g.r-5:0}/>
    {t>4.35&&t<5.3&&<Dust x={dx+60} t={t} s={1.2}/>}
    <Mark x={dx-6} y={116} k={span(1.6,2.7,.14)}>!</Mark>
    <Impact x={TREE+66} y={236} k={k(hit,.7)} power={1}/><Ink x={TREE+90} y={240} k={k(hit,1)} n={14} reach={190}/>
    {t>hit&&seq(9).map(i=>{const u=k(hit+.05+i*.06,1.4);return u>0&&u<1&&<Art key={i} name="prop:leaf" x={-10+i*61%330+34*sin(t*4+i)} y={110+i*37%90+240*u} size={36} r={t*200+i*50}/>})}
    {drops.map(([d,hx,vx],i)=>{const u=k(d-.42,.42),v=t-d;if(u<=0)return null
      if(u<1)return <Apple key={i} x={mix(hx-60+i*20,hx+14,u)} y={mix(120,act.pose==='flat'?300:216,u*u)}/>
      const fly=Math.min(v,.62)/.62,gx=hx+14+vx*Math.min(1.2,fly+Math.max(0,v-.62)*.12);return <Apple key={i} x={gx} y={mix(216,GROUND-14,fly*fly)-66*sin(PI*fly)} r={vx*v*2}/>})}
    {t>3.2&&act.pose==='dizzy'&&<Stars x={x+20} y={196} t={t} n={5}/>}
  </Cam></g>
}
const HELPX=500,GRABX=292
function Back({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),g=gallop(t),away=e(.28,.45)-e(2.1,.75),cx=-LOOP*away*.8
  const goal=70-(cx+LOOP*.8),finish=t<2.1
  const x=finish?track(t,[[.3,640],[1.05,300],[1.4,276]]):track(t,[[2.1,276],[2.6,390],[3.1,570],[3.55,604],[3.95,HELPX]])
  const runs=t<.85||t>=2.1&&t<3,act=runs?g.act:poses(t,[[0,'brake'],[1.3,'surprised'],[1.55,'listen'],[2.1,'dash'],[3,'brake'],[3.55,'walk'],[3.95,'help']])
  const right=t>=1.3&&t<3.55,thief=poses(t,[[0,'dizzy'],[3.1,'surprised'],[4.3,'scared'],[5,'reach']])
  const near=e(3.9,.8),touch=5.25,think=span(1.4,2.15,.18)
  return <Cam z={1+.34*near} x={mix(400,392,near)} y={mix(225,254,near)}>
    <Land t={t} cx={cx} bend={14*span(2.1,3,.2)}/><BigTree x={TREE-cx}/>
    {/* 終點：前後兩根柱子，中間拉一條紅帶子，她只差一步 */}
    {goal<1000&&<g><path d={`M${goal+46} 362V112M${goal-14} 446V96`} stroke="#8a5530" strokeWidth="19" strokeLinecap="round"/><path d={`M${goal+46} 362V112M${goal-14} 446V96`} stroke="#ffd35c" strokeWidth="11" strokeDasharray="24 24"/>
      <path d={`M${goal+46} 250Q${goal+34+9*sin(t*5)} 300 ${goal-14} 318V346Q${goal+34+9*sin(t*5)} 326 ${goal+46} 276Z`} fill="#ff4a5e" stroke={ink} strokeWidth="4"/>
      <Flag x={goal+46} y={118} t={t} s={1.1}/><Flag x={goal-14} y={102} t={t+.4} s={1.25}/></g>}
    {[266,372,420].map((a,i)=><Apple key={i} x={a-cx} y={GROUND+14+i%2*14} r={i*40}/>)}
    <Glow x={398} y={286} r={120} t={t} k={e(touch,.4)} color="#ffe58a"/>
    {DAZED-cx<1000&&<><Crew who="inkthief" act={thief} x={mix(DAZED,GRABX,e(4.2,.5))-cx} size={T} right={t>=3.1} t={t} r={thief.pose==='reach'?20*e(5,.25):thief.pose==='dizzy'?3*sin(t*5):0} squash={thief.pose==='scared'?.02*sin(t*24):0}/>{t<3.1&&<Stars x={DAZED+20-cx} y={196} t={t} n={5}/>}</>}
    {(t>.3||false)&&<>{runs&&<><Trail act={act} x={x} hop={g.hop} right={right} dir={right?-1:1}/><Dust x={x} t={t} dir={right?-1:1} s={1.1}/></>}{(t>.85&&t<1.4)&&<Dust x={x-90} t={t} dir={-1} s={1.2}/>}{t>3&&t<3.5&&<Dust x={x+90} t={t} dir={1} s={1.1}/>}
      <Crew who="swiftdeer" act={act} x={x} size={D} right={right} t={t} hop={(runs?g.hop:t>3.55&&t<3.95?10*abs(sin(t*14)):0)+22*pulse} r={runs?(right?-g.r+5:g.r-5):act.pose==='help'?6*e(4.1,.5):0}/></>}
    {think>0&&<g><g fill="#fff" stroke={ink} strokeWidth="5"><circle cx={x+116} cy="186" r={7*think}/><circle cx={x+142} cy="166" r={11*think}/></g><At x={x+254} y={118} s={think}><path d="M-104 34Q-146 10 -112 -26Q-106 -74 -48 -62Q-8 -96 42 -66Q104 -78 112 -28Q148 4 104 36Q64 72 10 54Q-54 74 -104 34Z" fill="#fff" stroke={ink} strokeWidth="6" strokeLinejoin="round"/><Art name="inkthief/dizzy" x={0} y={-22+5*abs(sin(t*9))} size={150} r={9*sin(t*7)}/></At></g>}
    <Mark x={DAZED-cx+10} y={120} k={arc(3.12,.8)}>?</Mark>
    {t>touch&&<><Pop x={394} y={286} k={k(touch,.6)}/>{seq(4).map(i=>{const u=(t-touch+i*.28)%1.1/1.1;return t-touch>i*.2&&<path key={i} d="M0 14C-28 -4 -18 -24 -6 -19C-2 -17 0 -14 0 -11C0 -14 2 -17 6 -19C18 -24 28 -4 0 14Z" transform={`translate(${424+(i-1.5)*9} ${250-150*u}) scale(${1-.25*u})`} fill="#ff6b86" stroke={ink} strokeWidth="3" opacity={1-u*u}/>})}</>}
  </Cam>
}
/** 他的笑、她的跑，全部都忘了，只剩他一個人偷偷把東西放進布袋、看著遠方的海 */
const CODA=6
function codaCam(t:number){const u=timing(t).ease(CODA-.15,.6);return {u,z:mix(1,1.22,u),x:mix(400,330,u),y:mix(225,250,u)}}
const Puff=({x,y,s=1,w=1,h=1}:{x:number;y:number;s?:number;w?:number;h?:number})=><At x={x} y={y} s={s} w={w} h={h}><path d="M-120 24Q-150 -20 -100 -34Q-84 -82 -30 -64Q8 -98 56 -62Q112 -72 116 -28Q152 0 112 26Q60 44 0 36Q-70 46 -120 24Z" fill="#fff" stroke="#c9def0" strokeWidth="6" strokeLinejoin="round"/><path d="M-92 14Q-40 28 20 20" stroke="#dcebf7" strokeWidth="9" fill="none" strokeLinecap="round"/></At>
/** 雲上的路面在多高（舞台座標，腳踩在這裡） */
const CLOUD=-250
function LastFly({t:real,power,pulse}:P){
  const boom=1.4,t=stop(real,boom,.14),{ease:e,k,arc,span}=timing(t),peak=170+230*power
  const air=k(boom,1.15),y=t<boom?GROUND:t<boom+1.15?mix(GROUND,CLOUD,1-(1-air)**2)-peak*sin(PI*air)*.7:CLOUD
  const top=5.05,down=k(4.55,.5),py=t<4.55?y:mix(CLOUD,64,down*down)-60*sin(PI*down),runs=t>=2.55&&t<4.55,g=gallop(t)
  const cloudX=runs||t>=4.55?1500*clamp((t-2.55)/2):0,dx=track(t,[[0,HELPX],[.24,HELPX],[.52,372],[boom,372],[2.5,312],[4.5,312],[top,240]]),tx=track(t,[[0,GRABX],[.22,GRABX],[.52,572],[boom,566],[2.4,506],[4.5,506],[top,590]])
  const deer=runs?g.act:poses(t,[[0,'help'],[.24,'walk'],[.52,'ready'],[1.12,'kick'],[boom,'jump'],[4.55,'leap'],[top,'happy'],[5.8,'show'],[6.7,'happy'],[7.35,'show']])
  const thief=poses(t,[[0,'reach'],[.22,'walk'],[.52,'surprised'],[boom,'scared'],[2.2,'grab'],[3.75,'happy'],[4.55,'jump'],[top,'laugh']])
  const c=codaCam(t),high=clamp((GROUND-py)/600),coda=t>=CODA,squish=(i:number)=>1-.16*abs(sin(t*9+i))
  // 山頂是終點：落在旗子兩邊（鏡頭整個搬到山頂，旗子放大）
  const summit=t>=4.55,camY=summit?mix(CLOUD-150,-86,e(4.6,.45)):Math.min(225,y-150),z=summit?1:mix(1,.94,high)
  return <g transform={shake(t,boom,power)}><g transform={shake(t,top,.35)}><Cam z={z+.1*(coda?c.u:0)} x={mix(400,392,c.u)} y={camY+(coda?22*c.u:0)}>
    <Land t={t} flag={!summit}/>{!summit&&<BigTree/>}
    {summit&&<g><rect x="-900" y="-1300" width="2600" height="1380" fill={`url(#wr-top)`}/><linearGradient id="wr-top" gradientUnits="userSpaceOnUse" x1="0" y1="-620" x2="0" y2="-20"><stop stopColor="#3f7fd4"/><stop offset=".6" stopColor="#86d6fb"/><stop offset="1" stopColor="#dcf7ff"/></linearGradient>
      <path d="M-900 -26H1700V160H-900Z" fill="#2f9fe0"/>{seq(18).map(i=><path key={i} d={`M${-500+i*83+12*sin(t*1.6+i)} ${-10+i*23%60}q11 -7 22 0t22 0`} stroke="#d6f4ff" strokeWidth="5" fill="none" strokeLinecap="round"/>)}
      {seq(9).map(i=><At key={i} x={-70+i*52} y={-14+i*29%52} s={(.4+c.u*.7)*(.55+.45*sin(t*4+i*1.9))} r={t*30}><path d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z" fill="#fff"/></At>)}
      {seq(5).map(i=><Puff key={i} x={-60+i*250+16*sin(t+i)} y={-210+i%2*66} s={.6}/>)}
      {seq(9).map(i=><Puff key={'c'+i} x={i*200-420} y={CLOUD-110-260*e(4.55,.5)} s={1.15}/>)}
      <path d="M-40 420C40 200 70 76 210 52Q420 26 620 54C760 84 800 230 860 420Z" fill="#6cc48b" stroke="#3f8f66" strokeWidth="8"/><path d="M330 420Q300 250 420 180T440 60H494Q530 150 480 220T520 420Z" fill={ROAD} stroke={EDGE} strokeWidth="6"/>
      <Flag x={446} y={60} left t={t} s={2.3} r={t<top?0:-16*Math.exp(-(t-top)*2)*sin((t-top)*14)}/></g>}
    {!summit&&high>.2&&<>{seq(9).map(i=>{const x=((i*250+cloudX*1.0)%2250)-500;return <Puff key={i} x={x} y={CLOUD+40+i%2*8} s={1.15} h={runs?squish(i):1}/>})}
      {seq(6).map(i=><Puff key={'u'+i} x={((i*370+cloudX*.5)%2220)-600} y={CLOUD-250+i%3*70} s={.5}/>)}{seq(5).map(i=><Puff key={'d'+i} x={[60,720,180,640,400][i]} y={CLOUD+190+i*76} s={.62}/>)}</>}
    {t<.9&&<Charge c="飛" from={[394,82]} to={[372,372]} t={t}/>}
    <Glow x={dx+8} y={t<boom?374:py-10} r={100+90*power} t={t} k={span(.55,2.2,.3)} color="#d7a0ff"/>
    {t>boom&&t<2.4&&<><Beam x={dx+8} y={y-8} o={1-k(1.95,.45)}/><Beam x={tx+6} y={y-8} w={34} o={1-k(1.95,.45)}/></>}
    {runs&&seq(3+Math.round(5*power)).map(i=><Art key={i} name="⭐" x={((i*173+cloudX*.8)%1100)-120} y={CLOUD-230-i*47%90} size={34+i%3*9} r={t*120+i*40}/>)}
    {coda?<Pocket t={t} a={CODA} x={588} y={66} item={(x,y,s)=><Art name="🪨" x={x} y={y} size={56*s}/>}/>
      :<Crew who="inkthief" act={thief} x={tx} y={py} right={t<boom&&t>.52||t<.52} size={T} t={t} hop={runs?(t<3.75?40+16*sin(t*9):34*abs(sin(t*8+1))):t>.22&&t<.52?12*abs(sin(t*20)):0} r={t<.22?20:runs&&t<3.75?-6+9*sin(t*11):t>boom&&t<2.2?14*sin(t*9):runs?6*sin(t*8):0} squash={(t>=.3&&t<boom?.1*e(.3,.6):0)+.16*arc(top,.25)+(thief.pose==='laugh'?.03*sin(t*18):0)} shadow={t<boom}/>}
    {runs&&<Trail act={g.act} x={dx} y={py} hop={g.hop} gap={44+20*power}/>}
    <Crew who="swiftdeer" act={deer} x={dx} y={py} size={D} t={t} hop={(runs?g.hop:deer.pose==='happy'&&t>5.1?30*abs(sin((t-5.1)*9)):0)+22*pulse} r={runs?g.r-4:t>boom&&t<2.5?-10:0} squash={(t>=.52&&t<1.12?.13*e(.52,.5):0)+.16*arc(top,.25)} shadow={t<boom}/>
    <Impact x={400} y={GROUND-20} k={k(boom,.6)} power={power}/><Ring x={440} k={k(boom,.7)} w={260+300*power}/>
    <Pop x={240} y={40} k={k(top,.5)}/><Pop x={590} y={40} k={k(top+.12,.5)}/>
  </Cam><Speed t={t} k={span(2.6,4.4,.3)*.7}/></g></g>
}
function LastEat({t:real,power,pulse}:P){
  const hit=1.45,t=stop(real,hit,.15),{ease:e,k,arc,span}=timing(t),n=22+Math.round(26*power),c=codaCam(t),coda=t>=CODA
  const heap=e(3.3,1.5)*(1-0),H=(58+66*power)*heap,dx=track(t,[[0,HELPX],[.5,664],[.9,650],[hit,TREE+190],[2.1,TREE+200],[2.6,316]]),tx=track(t,[[0,GRABX],[.3,GRABX],[.85,470],[1.55,470],[2.5,560]])
  const deer=t>=.95&&t<1.25?still('leap'):poses(t,[[0,'help'],[.12,'walk'],[.5,'ready'],[1.25,'kick'],[2.1,'surprised'],[2.6,'eat'],[3.4,'happy'],[3.9,'eat'],[4.8,'full'],[6.35,'happy'],[7.1,'full']])
  const thief=poses(t,[[0,'reach'],[.3,'surprised'],[.92,'flat'],[hit+.15,'surprised'],[2.55,'eat'],[3.6,'happy'],[4.1,'eat'],[5.1,'full']])
  const sway=t<hit?0:-(12+13*power)*Math.exp(-(t-hit)*.9)*cos((t-hit)*10),munch=(a:number)=>abs(sin(t*9+a))
  const mound:[number,number,number][]=seq(46).map(i=>{const row=[0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4,5,5,5,6,6,6][i]??0,c0=[12,10,8,6,4,3,3][row],j=i-[0,12,22,30,36,40,43][row]
    return [440+(j-(c0-1)/2)*56+(row%2?10:0),GROUND+26-row*30,row]})
  return <g transform={shake(t,hit,power)}><Cam z={mix(1,1.08,c.u)} x={mix(400,362,c.u)} y={225-H*.55-4*c.u}>
    <Land t={t} sea={c.u}/><BigTree sway={sway} bare/>{t<5&&<g opacity={1-k(4.1,.85)}><BigTree sway={sway}/></g>}
    {t<.9&&<Charge c="吃" from={[394,82]} to={[TREE+60,250]} t={t}/>}
    {/* 果子雨：先砸在頭上、地上，越積越高 */}
    {seq(n).map(i=>{const a=hit+.12+i*(3/n),u=k(a,.55),X=70+(i*197)%680;if(u<=0||t>a+.95)return null;const v=k(a+.55,.4);return <Apple key={i} x={X+(v>0?(i%2?34:-34)*v:0)} y={u<1?mix(-40,GROUND-10+i%3*14,u*u):GROUND-10+i%3*14-46*sin(PI*v)} r={t*260+i*30} s={46+i%3*9}/>})}
    <Trail act={still('leap')} x={dx} hop={150*sin(PI*k(.9,.62))} n={t>=.95&&t<hit?3:0}/>
    {mound.map(([mx,my,row],i)=>{const u=e(3+row*.22*(1.35-power*.5)+i%5*.04,.35),keep=row<3+Math.round(3*power);return u>0&&keep&&row>0?<Apple key={i} x={mx} y={mix(my-90,my,u)} s={64*u} r={i*47}/>:null})}
    {coda?null:<><Crew who="inkthief" act={thief} x={tx} y={GROUND-H} right={t<.3||t>=3.6&&t<4.1} size={T} t={t} hop={(thief.pose==='happy'?26*abs(sin(t*8)):0)+40*arc(hit+.05,.35)} squash={thief.pose==='eat'?.05*munch(1):thief.pose==='full'?-.05-.03*sin(t*7):0} r={t<.3?20:thief.pose==='eat'?4*sin(t*9):0} shadow={H<4}/></>}
    <Crew who="swiftdeer" act={deer} x={coda?mix(316,250,e(CODA-.1,.4)):dx} y={GROUND-H} size={D} t={t} right={t<.5&&t>.12||t>=2.1&&t<3.4||t>=3.9&&t<4.8} hop={(t>.9&&t<hit?150*sin(PI*k(.9,.62)):deer.pose==='happy'?(t>6?16:26)*abs(sin(t*8)):0)+22*pulse} squash={t<.9?.12*e(.25,.5):deer.pose==='eat'?.05*munch(0):deer.pose==='full'?-.04-.03*sin(t*6):0} r={t>=.95&&t<1.9?-6:deer.pose==='eat'?-4*sin(t*9):0} shadow={H<4}/>
    {/* 嘴邊的果子：咬一口小一點 */}
    {[[316+62,-232,2.6,3.4,1],[316+62,-232,3.9,4.8,1],[560-70,-206,2.55,3.6,-1],[560-70,-206,4.1,5.1,-1]].map(([ax,ay,a,b],i)=>t>=a&&t<b&&<g key={i}><Apple x={ax} y={GROUND-H+ay+4*sin(t*18)} s={70*(1-.75*(t-a)/(b-a))}/>{seq(3).map(j=>{const u=(t*2.4+j/3)%1;return <circle key={j} cx={ax+(j-1)*50*u} cy={GROUND-H+ay+90*u*u} r="6" fill="#ffe9c9" stroke="#d4574e" strokeWidth="3" opacity={1-u}/>})}</g>)}
    {H>0&&mound.filter(m=>m[2]===0).map(([mx,my],i)=>{const u=e(3+i%5*.05,.35);return u>0&&<Apple key={'f'+i} x={mx} y={my+4} s={68*u} r={i*61}/>})}
    <Crescent x={TREE+130} y={250} k={k(1.28,.5)} power={power*.7} reach={120}/>
    <Impact x={TREE+50} y={236} k={k(hit,.65)} power={power}/>
    {coda&&<Pocket t={t} a={CODA} x={560} y={GROUND-H} item={(x,y,s)=><Apple x={x} y={y} s={56*s}/>}/>}
    {/* 飽嗝：一顆大泡泡從他嘴裡冒出來，啵 */}
    {t>5.1&&t<5.9&&<circle cx={tx-84-50*k(5.1,.7)} cy={GROUND-H-212-34*k(5.1,.7)} r={8+30*k(5.1,.7)} fill="#dff6c9" stroke="#7fb84a" strokeWidth="6" opacity=".9"/>}<Pop x={tx-134} y={GROUND-H-246} k={k(5.8,.3)}/>
  </Cam></g>
}
function LastLaugh({t:real,power,pulse}:P){
  const hit=1.42,burst=2.72,t=stop(real,hit,.14),{ease:e,k,arc,span}=timing(t),c=codaCam(t),coda=t>=CODA
  const tile=k(1.02,hit-1.02),hold=t>=hit+.3&&t<burst,both=t>=burst&&t<5.7,roll=span(3.35,5.6,.3),peak=span(4,5.1,.45)
  const face=clamp((t-3.9)/.35)*(1-k(5.75,.3)),drop=5.02,fu=k(drop,.55),amp=.6+.9*power
  const tx=track(t,[[0,GRABX],[hit,GRABX],[2,284],[3.35,262],[4.2,150],[5,214],[5.6,250]]),dx=track(t,[[0,HELPX],[.5,HELPX+30],[3.35,560],[4.1,664],[4.9,606],[5.6,570]])
  const deer=poses(t,[[0,'help'],[.25,'ready'],[.95,'kick'],[1.7,'show'],[burst,'laugh'],[5.6,'giggle']]),thief=poses(t,[[0,'reach'],[.4,'happy'],[hit,'surprised'],[hit+.3,'full'],[burst,'laugh'],[5.6,'giggle']])
  const red=clamp((t-hit-.4)/.8)
  return <g transform={shake(t,hit,.15*power)}><g transform={shake(t,burst,.4+.4*power)}><Cam z={mix(1+.2*span(1.75,burst,.35)+.1*peak,c.z,c.u)} x={mix(mix(400,362,span(1.75,burst,.35)),350,c.u)} y={mix(mix(225,240,span(1.75,burst,.35)),c.y,c.u)-14*peak}>
    <Land t={t} face={face*(.86+.24*power)*(1+.04*sin(t*15))} wobble={face*amp} flag={t<drop} sea={c.u}/>{t<3.7&&<g transform={`rotate(${-34*k(burst+.1,.8)} 128 376)`}><BigTree x={TREE-620*k(burst+.12,.8)**2} sway={-10*k(burst,.2)}/></g>}
    {t<hit&&<><Glow x={mix(400,300,tile)} y={mix(84,290,tile)} r={100} t={t} color="#ffe58a"/><Tile char="笑" x={mix(400,300,tile)} y={mix(84,290,tile)} size={128*(1+.1*arc(0,.3))} hot="rad" color="#ff8a1f" r={tile?tile*-300:7*sin(t*9)}/></>}
    {!coda&&(roll>.02?<g><ellipse cx={tx} cy={GROUND+4} rx="96" ry="12" fill="#1d183844"/><Body who="inkthief" pose="laugh" cy={.58} x={tx} y={GROUND-mix(118,86,roll)-20*abs(sin(t*9))*amp} size={T} r={roll*(-86+34*sin(t*7.5)*amp)-(t>4.2&&t<5?360*e(4.2,.8):0)}/></g>
      :<Crew who="inkthief" act={thief} x={tx} size={T} right={t<burst&&t<hit+.3} t={t} hop={60*arc(hit,.35)+(both?18*abs(sin(t*11))*amp:0)} squash={hold?-.1*red+.03*sin(t*46):both?.08*sin(t*20):.18*arc(hit,.25)} r={t<.4?20*(1-k(.1,.3)):hold?3*sin(t*38)*red:both?7*sin(t*10):0}/>)}
    {hold&&<>{[-42,-5].map(d=><circle key={d} cx={tx+d} cy={GROUND-204-14*red} r={(6+6*red)*(1+.08*sin(t*40))} fill="#ff7d7d" stroke={ink} strokeWidth="4" opacity={red}/>)}{[-1,1].map(d=><At key={d} x={tx+d*92} y={150} s={red*(1+.2*sin(t*20))}><path d={`M0 0q${d*20} -22 ${d*38} -16M${d*2} 24q${d*24} -4 ${d*40} 8`} stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round"/></At>)}</>}
    {roll>.02&&!coda?<g><ellipse cx={dx} cy={GROUND+4} rx="100" ry="12" fill="#1d183844"/><Body pose="laugh" cy={.56} x={dx} y={GROUND-mix(150,84,roll)-22*abs(sin(t*8+1))*amp} r={roll*(84+30*sin(t*8+1)*amp)+(t>4&&t<4.9?360*e(4,.9):0)}/></g>
      :<Crew who="swiftdeer" act={deer} x={coda?mix(560,604,e(CODA-.1,.4)):dx} size={D} right={coda} t={t} hop={(both?20*abs(sin(t*10+1))*amp:0)+22*pulse} squash={t<.95?.12*e(.25,.5):both?.07*sin(t*19+1):0} r={both?-6*sin(t*9):0}/>}
    {/* 踢的是「笑」這塊字，不是他：字飛進他嘴裡，只冒金光、不用爆點，剛和好的兩個人不能像在打架 */}
    <Pop x={GRABX+4} y={262} k={k(hit,.5+.3*power)}/><Pop x={GRABX+4} y={262} k={k(hit+.16,.5+.3*power)} color="#ff9ad0"/>
    <Gulp x={tx-60} y={196} k={k(burst,.7)} power={power}/>
    {t>2.8&&t<5.7&&seq(4+Math.round(6*power)).map(i=>{const u=(t*.9+i*.29)%1,left=i%2;return <text key={i} x={(left?tx:dx)+(i%3-1)*66+22*sin(u*7+i)} y={GROUND-200-150*u} fontSize={36+i%3*12} fontWeight="900" fill={['#ff7a2f','#fff','#ffe14d'][i%3]} stroke={ink} strokeWidth="8" paintOrder="stroke" opacity={Math.min(1,(1-u)*2)} textAnchor="middle">哈</text>})}
    {/* 旗子笑到掉下來，剛好插在他頭上 */}
    {t>=drop&&!coda&&<Flag x={fu<1?mix(410,tx-30,fu):tx-30} y={fu<1?mix(86,300,fu*fu)-70*sin(PI*fu):300} r={fu<1?-720*fu:-14+10*sin(t*9)} t={t} s={1+.3*fu}/>}
    {coda&&<Flag x={196} y={GROUND} t={t} s={1.3} r={-12}/>}<Pop x={tx-20} y={296} k={k(drop+.55,.45)}/>
    {t>4.1&&t<5.9&&seq(5).map(i=>{const u=k(4.15+i*.25,.8);return u>0&&u<1&&<Art key={i} name="🪨" x={330+i*47+(i-2)*60*u} y={170+230*u*u-60*sin(PI*u)} size={34} r={t*300}/>})}
    {coda&&<Pocket t={t} a={CODA} x={416} item={(x,y,s)=><Art name="🪨" x={x} y={y} size={56*s}/>}/>}
  </Cam></g></g>
}
/** 「噗」：憋不住噴出來的那一口氣 */
function Gulp({x,y,k,power}:{x:number;y:number;k:number;power:number}){
  if(k<=0||k>=1)return null
  return <g opacity={Math.min(1,(1-k)*2)}>{seq(9).map(i=>{const a=PI+(i-4)*.2,d=(60+i%3*34)+(150+90*power)*Math.sqrt(k);return <circle key={i} cx={x+cos(a)*d*(.6+i%2*.4)} cy={y+sin(a)*d*.8} r={(9+i%4*6)*(1-k*.4)} fill="#fff" stroke="#8fc9e8" strokeWidth="4"/>})}</g>
}

const PAGES:Record<string,(p:P)=>ReactNode>={fast:Fast,metoo:MeToo,line:LineUp,'go跑':GoRun,'go跳':GoJump,slow:Slow,gone:Gone,'road鹿':RoadDeer,'road路':RoadBack,nofoot:NoFoot,roll:Roll,'foot車':FootCar,'foot腳':FootBack,crash:Crash,back:Back,'last飛':LastFly,'last吃':LastEat,'last笑':LastLaugh}
function WhereRoad({page,c,t,hits,pulse,power=.5}:Shot){
  const Page=PAGES[page+c]
  return <Page t={t} hits={hits} pulse={pulse} power={power}/>
}
export const reels:Reel[]=[{id:'whereroad',hero:'飛腿鹿',push:true,thirdTap:whoosh,Scene:WhereRoad}]
