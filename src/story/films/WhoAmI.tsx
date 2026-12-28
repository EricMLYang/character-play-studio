import {createContext,useContext,useId,type ReactNode} from 'react'
import {Art,At,Gust,PI,Pop,abs,cos,ink,seq,sides,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Fist,GROUND as G,Impact,Speed,Tile,clamp,mix,poses,shake,stop,track} from './CrewKit'
import {useGlyph} from './WriteFriend'
import {swipe} from '../../anim/shape'
import {cheer} from '../../lib/sfx'

// 《我是誰》：完結篇。偷字怪是一個沒寫完的「我」，少了右上那一點，才一直偷別人的字。
// 一路從最黑演到最亮：黑掉的街 → 墨水瓶做的家 → 一把火照出他身體裡的字 → 補上那一點，拿下面具 → 整條街亮起來。
// 左右固定：門在左邊，大家從右邊來、臉朝左；進了他家，他在左邊角落、臉朝右。
/** 火牙狼、大浪象、鐵手猴、飛腿鹿、楊捷睿、偷字怪平常的大小 */
const W=340,E=345,M=315,D=335,Y=245,T=335
/** 選字那幾頁打中的時刻 */
const HIT=1.5
/** 在他家裡：他站的位子、大字「我」掛的位子和大小 */
const NEST=205,WORD:Point=[400,150],WORD_SIZE=230
type Act={pose:string;since:number}
type P={t:number;power:number;pulse:number;hits:number}
const still=(pose:string):Act=>({pose,since:9})
const Tap=createContext({pulse:0,hits:0})

// ── 小工具 ───────────────────────────────────────────
const hex=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))
/** 三個顏色：平常 → 有火（warm）→ 全亮（light） */
const blend=(a:string,b:string,c:string,warm:number,light:number)=>{const [p,q,r]=[a,b,c].map(hex);return `rgb(${p.map((v,i)=>Math.round(mix(mix(v,q[i],clamp(warm)),r[i],clamp(light)))).join(',')})`}
const lerp=(a:Point,b:Point,u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
/** 拋出去的弧線：u 0→1，h 是中間多高 */
const toss=(a:Point,b:Point,u:number,h:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)-h*4*u*(1-u)]
/** 落地後一下比一下低的彈跳 */
const bounce=(u:number,high:number,speed=8,die=2.6)=>u<=0?0:high*abs(sin(u*speed))*Math.exp(-u*die)
/** 冒出來時衝過頭一點再回來：u 0→1 */
const over=(u:number)=>u<=0?0:u>=1?1:1+2.2*(u-1)**3+1.2*(u-1)**2
function Cam({z=1,x=400,y=225,r=0,children}:{z?:number;x?:number;y?:number;r?:number;children:ReactNode}){
  return <g transform={`translate(400 225) rotate(${r}) scale(${z}) translate(${-x} ${-y})`}>{children}</g>
}
/** 四個尖角的亮光 */
const Star=({x,y,s,r=0,fill='#fff'}:{x:number;y:number;s:number;r?:number;fill?:string})=>s<=0?null:<At x={x} y={y} s={s/20} r={r}><path d="M0 -22Q3 -4 22 0Q4 4 0 22Q-4 4 -22 0Q-4 -4 0 -22Z" fill={fill}/></At>
/** 一團柔柔的光：中間亮、邊邊化開，不會留下一圈一圈的硬邊 */
function Glow({x,y,r,t,k=1,color='#ffdf7a'}:{x:number;y:number;r:number;t:number;k?:number;color?:string}){
  const id=useId()
  return k<=0||r<=0?null:<><radialGradient id={id}><stop stopColor={color} stopOpacity=".62"/><stop offset=".42" stopColor={color} stopOpacity=".34"/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient><circle cx={x} cy={y} r={r*1.15*(.6+.4*Math.min(1,k))*(1+.02*sin(t*3))} fill={`url(#${id})`} opacity={Math.min(1,k)}/></>
}
/** 一圈慢慢亮起又暗掉的星光 */
const Stars=({x,y,t,n=7,rx=150,ry=120,s=20}:{x:number;y:number;t:number;n?:number;rx?:number;ry?:number;s?:number})=><>{seq(n).map(i=>{const u=(t*.75+i*.37)%1,a=i*2.4+.3;return <Star key={i} x={x+cos(a)*rx*(.75+.35*u)} y={y+sin(a)*ry*(.75+.35*u)} s={s*sin(PI*u)*(.7+i%3*.25)} fill={i%2?'#ffe14d':'#fff'} r={t*40}/>})}</>
/** 一團往外滾的灰塵、煙 */
function Dust({x,y,k,s=1,color='#fff'}:{x:number;y:number;k:number;s?:number;color?:string}){
  if(k<=0||k>=1)return null
  const go=Math.sqrt(k)
  return <g fill={color} opacity={Math.min(.95,(1-k)*1.7)}>{seq(9).map(i=>{const a=-PI*i/8;return <circle key={i} cx={x+cos(a)*(60+i%3*26)*go*s*1.4} cy={y+sin(a)*(26+i%4*12)*go*s} r={(13+i%3*7)*s*(1.15-k*.6)}/>})}</g>
}
/** 火滅掉的一縷煙：往上扭 */
const Wisp=({x,y,k,s=1}:{x:number;y:number;k:number;s?:number})=>k<=0||k>=1?null:<g fill="#cfc8ee" opacity={Math.min(1,(1-k)*2)}>{[0,1].map(i=><path key={i} d={swipe(seq(11).map(j=>({x:x+(i-.5)*26*s+(8+8*k)*s*sin(j*.8+k*9+i*2),y:y-(j*8+70*k)*s})),17*s,true)}/>)}</g>
/** 聲音一圈一圈的弧，dir 是往哪邊（度，180 是左邊） */
function Waves({x,y,k,dir=180,reach=260,color='#ffe14d',n=4}:{x:number;y:number;k:number;dir?:number;reach?:number;color?:string;n?:number}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} r={dir}>{seq(n).map(i=>{const u=clamp(k*1.5-i*.17);return u>0&&u<1&&<path key={i} d={`M${reach*u*.8} ${-reach*u*.42}Q${reach*u*1.16} 0 ${reach*u*.8} ${reach*u*.42}`} fill="none" stroke={i%2?'#fff':color} strokeWidth={13-6*u} strokeLinecap="round" opacity={Math.min(1,(1-u)*2.4)}/>})}</At>
}
/** 愛心一顆一顆往上飄 */
function Hearts({x,y,t,n=5,w=150,h=150}:{x:number;y:number;t:number;n?:number;w?:number;h?:number}){
  return <>{seq(n).map(i=>{const u=(t*.55+i*.29)%1;return <At key={i} x={x+(i/(n-1||1)-.5)*w+14*sin(u*7+i)} y={y-h*u} s={(.5+i%3*.22)*Math.min(1,u*5)} r={14*sin(u*6+i)}><path d="M0 14C-34 -8 -20 -32 0 -16C20 -32 34 -8 0 14Z" fill="#ff6f91" stroke={ink} strokeWidth="4" opacity={Math.min(1,(1-u)*2.4)}/></At>})}</>
}
/** 頭上的驚嘆號、問號（畫出來的，不用字型） */
function Mark({x,y,s,ask=false,r=0}:{x:number;y:number;s:number;ask?:boolean;r?:number}){
  const d=ask?'M-19 -42Q-16 -66 4 -64Q26 -60 20 -38Q14 -24 1 -16V-6':'M0 -66V-20'
  return s<=0?null:<At x={x} y={y} s={s} r={r}>{([[ink,24],[ask?'#ffe14d':'#ff6a4d',13]] as [string,number][]).map(([c,w])=><g key={c} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"><path d={d}/><path d="M1 16v.1"/></g>)}</At>
}
/** 從一點往四面八方散開的光，慢慢轉 */
const Rays=({x,y,t,k,color='#fff3b8',n=12}:{x:number;y:number;t:number;k:number;color?:string;n?:number})=>k<=0?null:<At x={x} y={y} r={t*7}><g fill={color} opacity={.34*Math.min(1,k)}>{seq(n).map(i=><path key={i} d={`M0 0L${-46*k} ${-900*k}H${46*k}Z`} transform={`rotate(${i*360/n})`}/>)}</g></At>
/** 一圈柔柔往外擴的光環（點落下、字亮起來用；不是爆點） */
const Ring=({x,y,k,reach=300,color='#fff6cf'}:{x:number;y:number;k:number;reach?:number;color?:string})=>k<=0||k>=1?null:<g fill="none" stroke={color} opacity={(1-k)*.8}><circle cx={x} cy={y} r={40+reach*Math.sqrt(k)} strokeWidth={15*(1-k)+4}/><circle cx={x} cy={y} r={24+reach*.7*Math.sqrt(k)} strokeWidth={8*(1-k)+2}/></g>
/** 一團火：會扭、會舔，(x,y) 是底部中間 */
function Fire({x,y,s,t}:{x:number;y:number;s:number;t:number}){
  if(s<=.02)return null
  const a=7*sin(t*9),b=6*sin(t*12+1),c=8*sin(t*7+2)
  return <At x={x} y={y} s={s} h={1+.05*sin(t*11)}><g strokeLinejoin="round"><path d={`M-52 0Q-88 -46 ${-52+a} -104Q-38 -78 -26 -74Q-40 -136 ${12+b} -186Q10 -132 38 -104Q48 -116 ${52+c} -138Q92 -62 52 0Q0 18 -52 0Z`} fill="#ff5a1f" stroke="#8d1d12" strokeWidth="6"/>
    <path d={`M-36 0Q-56 -38 ${-30+a*.6} -72Q-16 -52 -10 -58Q-14 -98 ${10+b} -126Q10 -84 30 -68Q60 -36 36 0Q0 12 -36 0Z`} fill="#ffb02e"/><path d={`M-20 0Q-30 -26 -10 -46Q0 -66 ${8+c*.4} -74Q12 -46 22 -32Q28 -12 18 0Q0 6 -20 0Z`} fill="#fff2a8"/></g></At>
}

// ── 角色 ─────────────────────────────────────────────
/** 偷字怪新手的手腕在圖上的哪裡（0～1）、手指朝哪（0 是朝上）、多大。跟《鐵手跑了》同一雙手；沒寫的姿勢（hide、dizzy）看不到手，不疊 */
const HAND:Record<string,[number,number,number,number?][]>={
  happy:[[.335,.265,-30],[.68,.285,48]],reach:[[.205,.43,-84],[.54,.6,-38,.5]],surprised:[[.27,.65,216],[.655,.65,146]],
  grab:[[.17,.625,-76],[.19,.715,-98]],laugh:[[.22,.56,-4,.64],[.57,.56,16,.64]],think:[[.385,.52,22,.55],[.44,.57,-88,.55]],idle:[[.375,.65,196],[.6,.68,164]],
  scared:[[.42,.5,38],[.52,.52,-40]],cold:[[.42,.5,38,.8],[.52,.52,-40,.8]],dash:[[.235,.42,-8],[.6,.52,120]],
  sad:[[.32,.69,-70,.55],[.4,.725,-78,.5]],cry:[[.395,.52,14,.55],[.52,.52,-14,.55]],write:[[.45,.625,-58,.55],[.6,.43,-20,.5]],sneak:[[.27,.49,206,.6],[.4,.52,214,.55]],
  show:[[.245,.36,-58,.9],[.73,.355,58,.9]],unmask:[[.545,.545,-66,.5]],
}
/** 他的新手：墨紫色、紅袖口。(x,y) 是手腕，手指朝上；open 1 張開、0 握拳 */
function InkHand({x,y,s,r=0,flip=false,open=1}:{x:number;y:number;s:number;r?:number;flip?:boolean;open?:number}){
  const o=clamp(open),dark='#1a1238',main='#7355dd'
  const fingers=[[-.18,-.4,-19,.34],[-.06,-.45,-6,.44],[.065,-.45,6,.42],[.185,-.4,20,.31]].map(([a,b,deg,len])=>{const q=deg*(.25+.75*o)*PI/180,L=len*(.2+.8*o);return [a,b,a+sin(q)*L,b-cos(q)*L]})
  const q=mix(66,-56,o)*PI/180,thumb=[-.17,-.2,-.17+sin(q)*.31,-.2-cos(q)*.31]
  const bar=(p:number[],w:number,c:string,key:string)=><path key={key} d={`M${p[0]} ${p[1]}L${p[2]} ${p[3]}`} stroke={c} strokeWidth={w} strokeLinecap="round"/>
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${(flip?-1:1)*s} ${s})`}>
    {fingers.map((p,i)=>bar(p,.205,dark,'o'+i))}{fingers.map((p,i)=>bar(p,.14,main,'f'+i))}{fingers.map((p,i)=>bar([p[0]-.03,p[1],p[2]-.03,p[3]],.03,'#c3b2ff','h'+i))}
    <path d="M-.25 -.12Q-.29 -.44 -.2 -.5Q0 -.58 .21 -.5Q.3 -.42 .25 -.12Q0 0 -.25 -.12Z" fill={main} stroke={dark} strokeWidth=".035" strokeLinejoin="round"/><path d="M-.17 -.36Q-.04 -.45 .1 -.42" fill="none" stroke="#c3b2ff" strokeWidth=".04" strokeLinecap="round"/>
    {o<.6&&fingers.map((p,i)=><circle key={i} cx={p[0]} cy="-.46" r=".072" fill={main} stroke={dark} strokeWidth=".03"/>)}
    {bar(thumb,.2,dark,'to')}{bar(thumb,.135,main,'tf')}
    <path d="M-.25 -.13Q0 -.05 .25 -.13L.29 .06Q0 .15 -.29 .06Z" fill="#e0364f" stroke={dark} strokeWidth=".035" strokeLinejoin="round"/><circle cy="-.01" r=".055" fill="#ffd23f" stroke={dark} strokeWidth=".025"/>
  </g>
}
type Fit=(nx:number,ny:number)=>Point
/** 角色：會呼吸、換姿勢彈一下、點一下會跳。aura 是他身後的光（暗的地方才看得清楚）；偷字怪給 open 就接上新的手，負的那隻不畫 */
function C({who,act,x,y=G,size=320,right=false,t,r=0,hop=0,squash=0,shadow=true,aura=0,glow='#b49bff',open,over:front}:{
  who:string;act:Act;x:number;y?:number;size?:number;right?:boolean;t:number;r?:number;hop?:number;squash?:number;shadow?:boolean;aura?:number;glow?:string;open?:number|[number,number];over?:(fit:Fit)=>ReactNode}){
  const {pulse,hits}=useContext(Tap),seed=who.length*1.7,u=clamp(act.since/.34),pop=act.since<.34?.15*sin(u*PI*2)*(1-u):0
  const v=.014*sin(t*4.6+seed)-pop-squash,up=hop+32*pulse,lean=r+1.1*sin(t*2.3+seed)+(hits%2?7:-7)*pulse
  const fit:Fit=(nx,ny)=>[(nx-.5)*size,(ny-.953)*size],grips=open===undefined?undefined:HAND[act.pose],o=Array.isArray(open)?open:[open??1,open??1]
  return <>
    {aura>0&&<Glow x={x} y={y-up-.42*size} r={size*.56} t={t} k={.62*aura} color={glow}/>}
    {shadow&&<ellipse cx={x} cy={y+3} rx={size*.29*(1-Math.min(.6,up/420))} ry={size*.04} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y-up}) rotate(${lean}) scale(${(right?-1:1)*(1-v)} ${1+v})`}>
      <image href={`/hero/${who}/${act.pose}.png`} x={-size/2} y={-.953*size} width={size} height={size}/>
      {grips?.map(([nx,ny,deg,big=1],i)=>{if(o[i]<0)return null;const [hx,hy]=fit(nx,ny);return <InkHand key={i} x={hx} y={hy} s={size*.34*big} r={deg} flip={i===1} open={o[i]}/>})}
      {front?.(fit)}
    </g>
  </>
}
/** 墨水做的手臂：可以拉很長。a 是肩膀、b 是手腕 */
function InkArm({a,b,w,bend=30,edge='#150d2b'}:{a:Point;b:Point;w:number;bend?:number;edge?:string}){
  const d=`M${a[0]} ${a[1]}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+bend} ${b[0]} ${b[1]}`
  return <g fill="none" strokeLinecap="round"><path d={d} stroke={edge} strokeWidth={w*1.45}/><path d={d} stroke="#3d2766" strokeWidth={w}/><path d={d} stroke="#8a63d6" strokeWidth={w*.2} transform={`translate(0 ${-w*.24})`}/></g>
}
/** 面具在 unmask 那張圖上的範圍（單獨剪下來，才能慢慢從臉上拿開） */
const MASK='M.168 .388Q.205 .372 .25 .378Q.262 .338 .312 .33Q.34 .358 .333 .402Q.318 .436 .286 .438Q.272 .468 .238 .463Q.19 .445 .168 .388Z'
/**
 * 拿下面具以後的他（unmask 那張圖，去掉拿面具的手）：左手可以伸到任何地方。
 * hand 是手腕在舞台的位置（給了就畫墨水手臂）；mask 0 面具還在臉上 → 1 拿開；shut 眼睛笑瞇瞇
 */
function Free({x,y=G,size=T,right=false,t,r=0,hop=0,squash=0,hand,handR=0,open=1,mask,shut=0,shadow=true,held,front}:{
  x:number;y?:number;size?:number;right?:boolean;t:number;r?:number;hop?:number;squash?:number;hand?:Point;handR?:number;open?:number;mask?:number;shut?:number;shadow?:boolean;held?:ReactNode;front?:(fit:Fit)=>ReactNode}){
  const id=useId(),{pulse,hits}=useContext(Tap),v=.014*sin(t*4.6)-squash,up=hop+32*pulse,f=right?-1:1,fit:Fit=(nx,ny)=>[(nx-.5)*size,(ny-.953)*size]
  const local=(p:Point):Point=>[(p[0]-x)*f,p[1]-y+hop],elbow=fit(.405,.532),m=mask===undefined?undefined:clamp(mask)
  // 面具：在臉上的時候大一點、正一點；拿開後就在手上
  const at:Point=m===undefined?[0,0]:[mix(.478,.262,m),mix(.352,.402,m)-.05*sin(PI*m)],wrist=m!==undefined?fit(at[0]+.035,at[1]+.1):hand&&local(hand)
  const eye=(nx:number,ny:number,w:number)=>{const [a,b]=fit(nx,ny);return <g key={nx}><ellipse cx={a} cy={b} rx={w*size*1.15} ry={w*size*1.35} fill="#3b2461"/><path d={`M${a-w*size} ${b+3}Q${a} ${b-w*size*1.3} ${a+w*size} ${b+3}`} fill="none" stroke="#ffd21f" strokeWidth={size*.014} strokeLinecap="round"/></g>}
  return <>
    {shadow&&<ellipse cx={x} cy={y+3} rx={size*.29*(1-Math.min(.6,up/420))} ry={size*.04} fill="#1d183844"/>}
    <clipPath id={id} clipPathUnits="userSpaceOnUse"><path transform={`translate(${-size/2} ${-.953*size}) scale(${size})`} clipRule="evenodd" d="M0 0H1V1H0ZM0 .2H.345V.48L.39 .515V.55L.36 .557L.33 .578L.29 .61L0 .63Z"/></clipPath>
    <clipPath id={id+'m'} clipPathUnits="userSpaceOnUse"><path transform={`translate(${-size/2} ${-.953*size}) scale(${size})`} d={MASK}/></clipPath>
    <g transform={`translate(${x} ${y-up}) rotate(${r+1.1*sin(t*2.3)+(hits%2?7:-7)*pulse}) scale(${f*(1-v)} ${1+v})`}>
      <g clipPath={`url(#${id})`}><image href="/hero/inkthief/unmask.png" x={-size/2} y={-.953*size} width={size} height={size}/></g>
      {shut>.5&&<>{eye(.4375,.374,.019)}{eye(.502,.351,.026)}</>}
      <InkHand x={fit(.545,.545)[0]} y={fit(.545,.545)[1]} s={size*.17} r={-66} flip open={.25}/>
      {m!==undefined&&(()=>{const [a,b]=fit(at[0],at[1]),[cx,cy]=fit(.252,.4);return <g transform={`translate(${a} ${b}) rotate(${mix(20,0,m)}) scale(${mix(1.34,1,m)}) translate(${-cx} ${-cy})`}><g clipPath={`url(#${id}m)`}><image href="/hero/inkthief/unmask.png" x={-size/2} y={-.953*size} width={size} height={size}/></g></g>})()}
      {held}
      {wrist&&<><InkArm a={elbow} b={wrist} w={size*.046} bend={size*.07}/><InkHand x={wrist[0]} y={wrist[1]} s={size*(m!==undefined?.22:.32)} r={m!==undefined?-26:handR*f} open={m!==undefined?.62:open}/></>}
      {front?.(fit)}
    </g>
  </>
}
/** 新的毛筆：(x,y) 是筆尖；r=0 時筆桿往正上方。ribbon 是紅緞帶 */
function Brush({x,y,r=0,s=1,ribbon=1,wet='#2b2340'}:{x:number;y:number;r?:number;s?:number;ribbon?:number;wet?:string}){
  const L=236
  return <At x={x} y={y} r={r} s={s}><g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d={`M0 ${-L+2}q-15 -14 0 -27q15 13 0 27`} fill="none" stroke="#d8383f"/><path d={`M-10 -72L-8 ${-L+6}Q0 ${-L-5} 8 ${-L+6}L10 -72Z`} fill="#ffcf5e"/><path d={`M-3 -84V${-L+16}`} stroke="#fff0c4" strokeWidth="4" strokeLinecap="round"/>
    <path d="M-14 -62Q-27 -32 0 0Q27 -32 14 -62Z" fill="#fff8ea"/><path d="M-20 -35Q-16 -14 0 0Q16 -14 20 -35Q9 -27 0 -33Q-9 -27 -20 -35Z" fill={wet}/><rect x="-15" y="-80" width="30" height="20" rx="7" fill="#7355dd"/>
    {ribbon>0&&<At x={0} y={-128} s={ribbon}><path d="M-4 6L-26 46L-12 42L-6 56L4 8ZM4 6L26 44L13 42L8 56L-4 8Z" fill="#c62840"/><path d="M0 0Q-44 -34 -48 -2Q-44 28 0 0Q44 -34 48 -2Q44 28 0 0Z" fill="#f0364f"/><circle r="10" fill="#ff7a8c"/></At>}
  </g></At>
}
/** 他身體裡的那個字：金色的「我」。k 亮幾成；full 右上那一點補好了沒；ring 空位那一圈慢慢呼吸的光 */
const HOLE:Point=[.176,-.2385],ME=[0,1,2,3,4,5]
function Me({x,y,size,t,r=0,full=false,ring=1,glow=1}:{x:number;y:number;size:number;t:number;r?:number;full?:boolean;ring?:number;glow?:number}){
  const a=r*PI/180,hx=x+(HOLE[0]*cos(a)-HOLE[1]*sin(a))*size,hy=y+(HOLE[0]*sin(a)+HOLE[1]*cos(a))*size,b=.5+.5*sin(t*3)
  return <><Glow x={x} y={y} r={size*.72} t={t} k={glow}/>{!full&&ring>0&&<g><circle cx={hx} cy={hy} r={size*(.13+.025*b)} fill="#1a1238" opacity={.5*ring}/><circle cx={hx} cy={hy} r={size*(.14+.03*b)} fill="none" stroke="#fff6b0" strokeWidth={size*.022} opacity={ring*(.45+.55*b)}/></g>}
    <Tile char="我" x={x} y={y} size={size} r={r} hide={full?[]:[6]} hot={[...ME,6]} color="#ff9a1f" bare/></>
}
/** 只有那一點：(x,y) 是點自己的中心，size 是整個字的大小 */
function Dot({x,y,size,r=0,color='#ff9a1f'}:{x:number;y:number;size:number;r?:number;color?:string}){
  const d=useGlyph('我')?.strokes[6],k=size*.86/1024
  return d?<At x={x} y={y} r={r}><g transform={`scale(${k} ${-k}) translate(-722 -672)`}><path d={d} fill={color} stroke="#fff" strokeWidth="46" paintOrder="stroke" strokeLinejoin="round"/></g></At>:null
}

// ── 夜裡的街 ─────────────────────────────────────────
const wrap=(x:number,span:number,from:number)=>(((x-from)%span)+span)%span+from
type Lit=number|((x:number,y:number)=>number)
/** 第 i 棟房子（世界座標）的四扇窗 */
const tall=(i:number)=>128+(((i%12)+12)%12)*47%74
const windowAt=(i:number,m:number):Point=>[i*132+34+m%2*50,389-tall(i)+(m>>1)*50]
/** 街燈：紅燈籠，(x) 是燈柱。on 亮幾成 */
function Lamp({x,t,on}:{x:number;t:number;on:number}){
  return <g><path d={`M${x} 354V112q0 -26 28 -26`} fill="none" stroke="#1d1640" strokeWidth="15" strokeLinecap="round"/><path d={`M${x} 354V112q0 -26 28 -26`} fill="none" stroke="#6a58a8" strokeWidth="7" strokeLinecap="round"/><rect x={x-18} y="342" width="36" height="14" rx="5" fill="#6a58a8" stroke="#1d1640" strokeWidth="5"/>
    {on>0&&<Glow x={x+30} y={120} r={104} t={t} k={on}/>}
    <At x={x+30} y={88} r={3*sin(t*1.9+x)}><path d="M0 0V10" stroke="#1d1640" strokeWidth="5"/><ellipse cy="34" rx="27" ry="24" fill={on>.05?`rgb(255,${mix(80,196,on)},${mix(60,74,on)})`:'#5b3550'} stroke="#1d1640" strokeWidth="5"/><path d="M-10 12Q-20 34 -10 56M10 12Q20 34 10 56" fill="none" stroke={on>.05?'#b1342f':'#3d2440'} strokeWidth="4"/><rect x="-12" y="6" width="24" height="8" rx="3" fill={on>.05?'#ffd84a':'#8f7a6a'} stroke="#1d1640" strokeWidth="4"/><path d="M0 58v14" stroke={on>.05?'#ffd84a':'#8f7a6a'} strokeWidth="5" strokeLinecap="round"/></At></g>
}
/**
 * 整條街，鏡頭拉遠也蓋得住。scroll 往右捲多少（往左走）；drop 鏡頭往上看時街掉下去多少；
 * lit 窗戶（可以照位置給）；lamps 每盞燈 [柱子 x, 亮幾成]；day 0 夜晚→1 整條街亮起來
 */
function Town({t,scroll=0,drop=0,lit=0,lamps=[],day=0,sky=true}:{t:number;scroll?:number;drop?:number;lit?:Lit;lamps?:[number,number][];day?:number;sky?:boolean}){
  const id=useId(),c=(n:string,d:string)=>blend(n,d,d,day,0),first=Math.floor((-560-scroll)/132)
  return <>
    {sky&&<><defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-420" x2="0" y2="350"><stop stopColor={c('#141036','#5fb0ff')}/><stop offset=".6" stopColor={c('#2c2160','#ffd9a0')}/><stop offset="1" stopColor={c('#6b3f86','#fff3c4')}/></linearGradient></defs>
      <rect x="-700" y="-900" width="2300" height="1700" fill={`url(#${id})`}/>
      {day<.9&&<g opacity={1-day}>{seq(64).map(i=><circle key={i} cx={-560+i*191%1960} cy={(((i*83+drop*.3)%640)+640)%640-420} r={1.7+i%3} fill="#fff6cf" opacity={.65+.3*sin(t*1.6+i)}/>)}<circle cx="676" cy={66+drop*.12} r="44" fill="#fff3b8"/><circle cx="694" cy={56+drop*.12} r="37" fill="#241a52" opacity=".25"/></g>}</>}
    <g transform={`translate(0 ${drop})`}>
      {seq(16).map(n=>{const i=first+n,x=i*132+scroll,h=tall(i),k=((i%4)+4)%4
        return <g key={i} stroke={c('#17123a','#8a5a52')} strokeWidth="5" strokeLinejoin="round"><rect x={x} y={352-h} width="118" height={h} fill={c(['#453572','#343f7c','#5a3569','#2f3f6b'][k],['#ffb48f','#ffe08a','#9fdcc4','#c6b4f2'][k])}/><path d={`M${x-12} ${354-h}L${x+59} ${304-h}L${x+130} ${354-h}Z`} fill={c(['#251d49','#1f264f','#371d46','#1b2644'][k],['#d9644a','#d98a35','#3f9a80','#7b62bd'][k])}/>
          {seq(4).map(m=>{const [a,b]=windowAt(i,m),v=clamp(typeof lit==='number'?lit:lit(a+scroll,b));return <rect key={m} x={a+scroll-17} y={b-17} width="34" height="34" rx="5" fill={`rgb(${mix(30,255,v)},${mix(26,218,v)},${mix(64,110,v)})`}/>})}</g>})}
      <path d="M-700 348H1600V900H-700Z" fill={c('#372d5f','#f2d3a0')}/><path d="M-700 348H1600V360H-700Z" fill={c('#574789','#fff0d2')}/>
      {seq(24).map(i=><path key={i} d={`M${wrap(i*96+scroll,2304,-700)} 410h46`} stroke={c('#5f5096','#d9ae76')} strokeWidth="7" strokeLinecap="round"/>)}
      {lamps.map(([x,on],i)=>x>-180&&x<980&&<Lamp key={i} x={x} t={t} on={on}/>)}
    </g>
  </>
}
/** 他家外面：一個大墨水瓶。門的中心在 (x,y=284)，寬 128 高 208；leak 門縫透出來的光；swing 門開多大 */
const DOOR=190
const ARCH='M-64 392V244Q-64 184 0 180Q64 184 64 244V392Z'
function Lair({x,t,leak=0,swing=0,sock=true}:{x:number;t:number;leak?:number;swing?:number;sock?:boolean}){
  return <g transform={`translate(${x} 0)`}><g stroke="#120d2c" strokeWidth="8" strokeLinejoin="round">
    <path d="M-92 60V-14H92V60Z" fill="#33285f"/><path d="M-112 -14V-52Q0 -78 112 -52V-14Q0 6 -112 -14Z" fill="#8a5a3c"/><path d="M-100 60H100Q196 96 200 190V356Q198 396 156 396H-156Q-198 396 -200 356V190Q-196 96 -100 60Z" fill="#2a2052"/></g>
    <path d="M-176 320V200Q-172 118 -104 86" fill="none" stroke="#6f5cb8" strokeWidth="13" strokeLinecap="round"/><path d="M96 60q6 58 14 62q12 0 8 -52M124 72q4 30 12 34q10 -2 8 -22" fill="#120d2c"/>
    <rect x="-66" y="96" width="132" height="58" rx="12" fill="#efe3c4" stroke="#120d2c" strokeWidth="6"/><Tile char="字" x={0} y={125} size={54} bare r={2*sin(t*1.5)}/>
    <path d="M-78 392V244Q-78 170 0 166Q78 170 78 244V392Z" fill="#5a4486" stroke="#120d2c" strokeWidth="7"/><path d={ARCH} fill="#ffd772" opacity={swing>0?0:1}/>
    {leak>0&&<><path d="M-64 392H64L190 452H-190Z" fill="#ffe08a" opacity={.42*leak}/><Glow x={0} y={290} r={190} t={t} k={leak}/></>}
    <g transform={`translate(-60 0) scale(${1-.82*swing} 1) translate(60 0)`}><path d="M-58 392V246Q-58 190 0 186Q58 190 58 246V392Z" fill="#7a4a34" stroke="#120d2c" strokeWidth="5"/><path d="M-20 194V392M20 194V392" stroke="#5c3524" strokeWidth="5"/><circle cy="244" r="17" fill={leak>0?'#ffe48f':'#3a2a5c'} stroke="#120d2c" strokeWidth="5"/><circle cx="40" cy="306" r="11" fill="#ffd23f" stroke="#120d2c" strokeWidth="5"/>{sock&&<Sock x={42} y={312} t={t}/>}</g>
  </g>
}
/** 臭襪子：(x,y) 是掛著的地方 */
const Sock=({x,y,t,s=1,r=0}:{x:number;y:number;t:number;s?:number;r?:number})=><At x={x} y={y} r={r+5*sin(t*2.4)} s={s}><image href="/props/sock.png" x="-52" y="-30" width="92" height="92"/></At>

// ── 他的家 ───────────────────────────────────────────
const STOLEN='火山雨月花魚星鳥包海車木燈跳門手牛心河豆口人泡路石馬貓樹飯冰風大水毛蛋書蟲日紅雲抱草走小跑糖筆衣天'
/** 掛著的字：一排六列往上疊，越上面越多。[字, x, y, 大小, 歪幾度, 藏起來的部件] */
/** 只剩部件的字：要有部首資料的才畫得出來 */
const RADICAL='燈河抱跑飯草雲海'
const HUNG=seq(54).map(i=>{const row=Math.floor(i/9),col=i%9,part=i%7===5,c=part?RADICAL[(i/7|0)%RADICAL.length]:STOLEN[i%STOLEN.length];return {c,x:-196+col*150+(row%2)*72+(i*37%46)-23,y:118-row*112+(i*53%44)-22,s:62+i*29%30,r:(i*17%22)-11,part}})
/** 他家裡。warm 有火、light 全亮；rows 掛幾排；dim 字有多亮；gone 哪些字飛走了 */
function Room({t,warm=0,light=0,rows=2,dim=.5,gone,wake}:{t:number;warm?:number;light?:number;rows?:number;dim?:number;gone?:(i:number)=>boolean;wake?:(i:number)=>number}){
  const c=(a:string,b:string,l:string)=>blend(a,b,l,warm,light)
  return <>
    <rect x="-900" y="-760" width="2600" height="1500" fill={c('#1d1645','#5a3050','#ffc766')}/>
    {seq(6).map(i=><path key={i} d={`M${-420+i*330} 360Q${-460+i*330} -200 ${-250+i*300} -760`} fill="none" stroke={c('#2c2260','#7a4560','#ffdb8e')} strokeWidth="34" strokeLinecap="round"/>)}
    <path d="M-900 346H1700V900H-900Z" fill={c('#35295f','#8a5552','#f2a552')}/><path d="M-900 346H1700V358H-900Z" fill={c('#4f3f86','#b8765c','#ffe0a0')}/>{seq(13).map(i=><path key={i} d={`M${i*150-700} 358L${i*190-960} 740`} stroke={c('#2b2150','#74464a','#dc8f45')} strokeWidth="5"/>)}
    {HUNG.slice(0,rows*9).map((q,i)=>{if(gone?.(i))return null;const w=wake?wake(i):1,sw=2.4*sin(t*1.3+i*1.7),x=q.x+sw*3;return <g key={i}><path d={`M${q.x} -760L${x} ${q.y-q.s*.5}`} stroke={c('#5a4a98','#a8706c','#e8b45c')} strokeWidth="3"/><g opacity={mix(.22,1,w)*mix(dim,1,light*.55)}>{q.part?<Tile char={q.c} x={x} y={q.y} size={q.s*1.2} r={q.r+sw} hide="body" color={['#ff8a5c','#5fc8f2','#b38bff'][i%3]} bare/>:<Tile char={q.c} x={x} y={q.y} size={q.s} r={q.r+sw} hot={q.c==='火'?[0,1,2,3]:[]}/>}</g></g>})}
    {/* 角落的窩：枕頭堆 */}
    <g stroke={c('#17123a','#3d2038','#8a4a30')} strokeWidth="6" strokeLinejoin="round"><path d="M-60 398Q-84 330 -10 330Q60 318 84 352Q100 396 60 402Z" fill={c('#4a3a80','#8a4f78','#e58a8a')}/><path d="M270 402Q262 352 322 350Q386 348 384 402Z" fill={c('#3d4a8a','#6a5a8c','#7fb0e8')}/><path d="M10 412Q-8 366 60 366H330Q392 366 376 414Q190 436 10 412Z" fill={c('#57448f','#a0607c','#ffb0a0')}/></g>
  </>
}
/** 營火：木頭疊好，火在上面 */
const Camp=({x,y=G+10,s,t}:{x:number;y?:number;s:number;t:number})=><At x={x} y={y}><g stroke="#3a1d12" strokeWidth="5" strokeLinejoin="round"><path d="M-66 -10L52 -34L58 -14L-60 10Z" fill="#a5673a"/><path d="M66 -10L-52 -34L-58 -14L60 10Z" fill="#c07f48"/></g><Fire x={0} y={-16} s={s} t={t}/></At>
/** 三個朋友加楊捷睿圍在右邊：前後兩排，看得清楚誰是誰。acts 沒給的就不在 */
type Who='waveelephant'|'ironmonkey'|'swiftdeer'|'firewolf'|'yang'
const SPOTS:Record<Who,[number,number,number]>={ironmonkey:[562,366,275],waveelephant:[704,372,320],swiftdeer:[782,398,300],firewolf:[636,408,305],yang:[522,420,215]}
type Move={act:Act;hop?:number;r?:number;dx?:number;dy?:number;right?:boolean;s?:number;squash?:number}
function Pals({t,on}:{t:number;on:Partial<Record<Who,Move>>}){
  return <>{(Object.keys(SPOTS) as Who[]).map(who=>{const m=on[who];if(!m)return null;const [x,y,s]=SPOTS[who];return <C key={who} who={who} act={m.act} x={x+(m.dx??0)} y={y+(m.dy??0)} size={s*(m.s??1)} t={t} hop={m.hop} r={m.r} right={m.right} squash={m.squash}/>})}</>
}

// ── 一、火都不見了 ───────────────────────────────────
/** 一隻墨水手從天上伸下來，把燈一盞一盞捏熄；最後連火牙狼耳朵上的火也捏掉 */
function NoFire({t}:P){
  const {k,ease:e,arc,span}=timing(t),SN=[1,1.7,2.4],LX=[96,330,664],X=500,POKE=3.45,PINCH=4.02
  const lamp=(i:number)=>1-e(SN[i],.16),lit=(x:number)=>lamp(x<235?0:x<520?1:2)*(.9+.1*sin(t*3+x)),dark=e(2.4,.3)
  const hand:Point=[track(t,[[.45,60],[.85,LX[0]+30],[1.12,LX[0]+30],[1.55,LX[1]+30],[1.82,LX[1]+30],[2.25,LX[2]+30],[2.52,LX[2]+30],[3.1,660],[3.38,614],[3.62,614],[3.88,X-4],[4.1,X-4],[4.5,300]]),track(t,[[.45,-120],[.85,72],[1.12,82],[1.4,34],[1.55,64],[1.82,80],[2.08,34],[2.25,64],[2.52,80],[2.95,-60],[3.1,40],[3.38,176],[3.62,176],[3.88,66],[4.1,84],[4.5,-150]])]
  const pinch=1-SN.concat(PINCH).reduce((a,s)=>a+arc(s-.12,.34),0),poke=t>3.2&&t<3.75
  const wx=track(t,[[0,700],[.72,X],[4.1,X],[5,X+44]]),act=poses(t,[[0,'walk'],[.72,'idle'],[1.05,'surprised'],[1.78,'point'],[2.45,'scared'],[3.0,'listen'],[POKE+.08,'surprised'],[PINCH,'out']]),out=t>=PINCH
  // 偷字怪在屋頂上捧著偷來的火：想烤烤手，火卻熄了
  const up=e(4.55,.4),die=k(5.42,.22),TX=212,ty=mix(400,276,up),thief=poses(t,[[4.5,'sneak'],[4.95,'happy'],[5.5,'surprised'],[5.85,'sad']])
  return <Cam z={track(t,[[0,1],[2.5,1],[3.1,1.34],[4.3,1.34],[4.8,1.06],[6.2,1.08]])} x={track(t,[[0,400],[2.5,400],[3.1,520],[4.3,520],[4.8,392]])} y={track(t,[[0,225],[2.5,225],[3.1,236],[4.3,236],[4.8,214]])}>
    <Town t={t} lit={lit} lamps={LX.map((x,i)=>[x,lamp(i)] as [number,number])}/>
    {up>0&&<><C who="inkthief" act={thief} x={TX} y={ty} size={235} t={t} right aura={1.5} shadow={false} open={1} hop={thief.pose==='happy'?10*abs(sin(t*9)):0} r={thief.pose==='sad'?3*sin(t*3):0}/>
      {die<1?<><Glow x={TX+72} y={ty-120} r={92*(1-die)*up} t={t} color="#ffb04a"/><Fire x={TX+72} y={ty-102} s={.42*(1-die)*up} t={t}/></>:<Wisp x={TX+72} y={ty-110} k={k(5.6,.6)} s={.9}/>}
      <g stroke="#17123a" strokeWidth="6" strokeLinejoin="round"><path d={`M${TX-104} 352V318H${TX+116}V352Z`} fill="#4a3a78"/><path d={`M${TX-124} 324L${TX-34} 272H${TX+46}L${TX+136} 324Z`} fill="#251d49"/></g><path d={`M${TX-122} 323L${TX-34} 273H${TX+46}L${TX+134} 323`} fill="none" stroke="#6a58a8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>}
    {!out&&<Glow x={wx+20} y={250} r={mix(130,215,dark)} t={t} color="#ff9a4a" k={.7+.3*dark}/>}
    <C who="firewolf" act={act} x={wx} t={t} size={W} aura={out?1.5:0} glow="#9fb4ff" right={t>=2.45&&t<3||t>=POKE+.08&&t<PINCH} hop={t<.72?14*abs(sin(t*13)):34*arc(1.05,.3)+30*arc(POKE+.08,.28)} squash={out?.07*sin((t-PINCH)*6)+.16*arc(PINCH,.3):0} r={t>2.45&&t<3?3*sin(t*38):out?(t>5?5*sin(t*26)*span(5,5.7,.15):3*sin(t*2.6)):0}/>
    {t>.45&&t<4.5&&<><InkArm a={[hand[0]+(hand[0]<X?70:-60),-170]} b={hand} w={19} bend={-20} edge="#8d7ad0"/><InkHand x={hand[0]} y={hand[1]} s={104} r={poke?180-26*sin(t*30):180+6*sin(t*6)} open={clamp(pinch)}/></>}
    {SN.map((s,i)=><g key={i}><Wisp x={LX[i]+30} y={112} k={k(s+.08,1)}/><Pop x={LX[i]+30} y={122} k={k(s,.26)} color="#ff9a4a"/></g>)}
    {out&&[[-46,116],[4,112],[96,232]].map(([dx,y],i)=><Wisp key={i} x={X+dx} y={y} k={k(PINCH+.04+i*.07,1.1)} s={1.1}/>)}<Pop x={X-6} y={122} k={k(PINCH,.3)} color="#ff9a4a"/>
    <Mark x={X+4} y={84} s={1.05*over(k(POKE+.1,.16))*(1-k(PINCH-.06,.08))}/>
    {t>5.7&&<Mark x={X+130} y={196} s={1.1*over(k(5.72,.2))} ask r={10*sin(t*5)}/>}
  </Cam>
}

// ── 二、飯也不熱了 ───────────────────────────────────
/** 桌子中間那一大碗飯，(x,y) 是碗底。ice 0→1 冰從邊邊長上來 */
function Rice({x,y,ice,t,r=0}:{x:number;y:number;ice:number;t:number;r?:number}){
  const id=useId()
  return <At x={x} y={y} r={r} s={1.22}><g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M-88 -62Q-84 -112 -40 -118Q-4 -142 38 -118Q84 -112 88 -62Z" fill="#fff"/></g>{seq(16).map(i=><path key={i} d="M-6 0Q0 -5 6 0" transform={`translate(${-62+i*37%128} ${-70-i*23%42}) rotate(${i*47})`} stroke="#d9d3e6" strokeWidth="4" strokeLinecap="round" fill="none"/>)}
    <clipPath id={id}><rect x="-130" y={mix(-54,-156,ice)} width="260" height="140"/></clipPath>
    {ice>0&&<g clipPath={`url(#${id})`}><path d="M-94 -58L-90 -104L-62 -110L-46 -132L-18 -126L4 -148L26 -130L54 -128L66 -108L92 -100L94 -58Z" fill="#9be4ff" stroke="#3f9fd8" strokeWidth="5" strokeLinejoin="round" opacity=".88"/><path d="M-62 -84L-44 -112M-20 -78L6 -124M34 -80L52 -110" stroke="#fff" strokeWidth="8" strokeLinecap="round"/></g>}
    <path d="M-96 -64H96Q92 -6 44 0H-44Q-92 -6 -96 -64Z" fill="#f4f6ff" stroke={ink} strokeWidth="6" strokeLinejoin="round"/><path d="M-78 -40Q-39 -22 0 -40T78 -40" fill="none" stroke="#3d74cf" strokeWidth="9" strokeLinecap="round"/>
    {ice>.5&&[-70,-44,-8,30,62].map((d,i)=><path key={i} d={`M${d-9} -62H${d+9}L${d} ${-62+(22+i*7%20)*(ice-.5)*2}Z`} fill="#c9f3ff" stroke="#3f9fd8" strokeWidth="4" strokeLinejoin="round"/>)}
    {ice>=1&&<Star x={-40+90*((t*.4)%1)} y={-112} s={18*sin(PI*((t*.4)%1))}/>}</At>
}
function Cold({t}:P){
  const {k,ease:e,arc,span}=timing(t),KNOCK=[2.32,2.86],PUNCH=4.02
  const ring=KNOCK.reduce((a,s)=>a+(t>s?Math.exp(-(t-s)*5):0),0),punch=k(3.7,PUNCH-3.7),numb=t>PUNCH?Math.exp(-(t-PUNCH)*2.2):0
  const swing=track(t,[[1.6,0],[2.1,1],[KNOCK[0],0],[2.66,1.15],[KNOCK[1],0],[3.3,.5],[3.8,.2]]),jump=bounce(t-PUNCH,26,9,3)+KNOCK.reduce((a,s)=>a+bounce(t-s,9,14,6),0)
  const shiver=(q:number)=>2.2*sin(t*36+q*2)
  const breath=(x:number,y:number,q:number)=>{const u=(t*.62+q)%1;return <g key={q} fill="#e8f2ff" opacity={.75*sin(PI*u)}><circle cx={x-34*u} cy={y-12*u} r={8+13*u}/><circle cx={x-14-40*u} cy={y+4-8*u} r={5+9*u}/></g>}
  return <g transform={shake(t,KNOCK[1],.1)}><g transform={shake(t,PUNCH,.5)}><Cam z={track(t,[[0,1],[.9,1],[1.6,1.34],[3.2,1.34],[3.7,1.06],[4.9,1.06],[5.4,1.14]])} x={track(t,[[0,400],[.9,400],[1.6,402],[3.2,402],[3.7,420],[4.9,410],[5.4,300]])} y={track(t,[[0,225],[.9,225],[1.6,240],[3.2,240],[3.7,228],[5.4,236]])}>
    <Town t={t} scroll={-300} lit={.02}/><rect x="-200" y="-200" width="1200" height="900" fill="#0f0b2e" opacity=".22"/>
    {seq(26).map(i=>{const u=(t*.16+i*.137)%1;return <circle key={i} cx={(i*97+60*u)%860-30} cy={-20+400*u} r={2.4+i%3} fill="#fff" opacity=".7"/>})}
    <C who="waveelephant" act={poses(t,[[0,'cold'],[1.2,'surprised'],[1.9,'cold'],[4.55,'inhale'],[5.0,'frozen']])} x={92+shiver(0)} y={402} size={330} t={t} right aura={1.1} glow="#9fb4ff" squash={-.08*span(4.55,5,.15)} hop={30*arc(5,.3)}/>
    <C who="swiftdeer" act={poses(t,[[0,'cold'],[2.36,'surprised'],[3.1,'scared'],[4.05,'surprised'],[4.8,'cold']])} x={574+shiver(3)} y={384} size={320} t={t} aura={1} glow="#9fb4ff" hop={18*arc(2.36,.25)}/>
    <C who="firewolf" act={still('out')} x={234+shiver(1)} y={384} size={300} t={t} right aura={1.2} glow="#9fb4ff" squash={.05*sin(t*3.6)} hop={t>5.3?20*abs(sin((t-5.3)*7)):0} r={t>5.3?-5:0}/>
    <C who="ironmonkey" act={poses(t,[[0,'cold'],[2.9,'surprised'],[3.3,'charge'],[3.7,'punch'],[PUNCH+.16,'cry'],[5.1,'cold']])} x={track(t,[[0,706],[3.3,706],[3.7,690],[PUNCH,640],[4.4,706]])+shiver(4)+12*numb*sin(t*60)} y={398} size={308} t={t} aura={1.1} glow="#9fb4ff" hop={60*arc(3.7,.4)}/>
    <C who="yang" act={poses(t,[[0,'cold'],[.9,'hungry'],[1.55,'lift'],[KNOCK[0],'surprised'],[2.6,'lift'],[KNOCK[1],'dizzy'],[3.7,'flee'],[4.2,'cry'],[5.1,'cold']])} x={402+shiver(2)+14*ring*sin(t*70)} y={322} size={280} t={t} aura={1.2} glow="#9fb4ff"/>
    {breath(176,214,.1)}{breath(300,206,.45)}{breath(648,196,.7)}{breath(486,170,.9)}
    <g stroke="#120d2c" strokeWidth="7" strokeLinejoin="round"><path d="M64 384V470M736 384V470" strokeWidth="34"/><rect x="-30" y="352" width="860" height="38" rx="12" fill="#7a5a8c"/></g><path d="M-10 362H800" stroke="#a583b4" strokeWidth="6" strokeLinecap="round"/>
    {/* 旁邊的小碗：熱氣越來越少，也結冰 */}
    {[[170,.44],[612,.44]].map(([x,s],i)=><At key={i} x={x} y={360} s={s}><Rice x={0} y={0} ice={e(1.2+i*.2,.8)} t={t+i} r={0}/></At>)}
    <g transform={`translate(0 ${-jump})`}><Rice x={400} y={364} ice={e(.85,1)} t={t} r={6*numb*sin(t*40)}/></g>
    {t<1.5&&<g fill="#fff" opacity={1-k(.35,.9)}>{seq(4).map(i=><path key={i} d={swipe(seq(9).map(j=>({x:[316,342,468,496][i]+9*sin(j*.9+t*4+i),y:196-j*9*(1-k(.3,1))})),15,true)}/>)}</g>}
    {/* 筷子敲下去：叩！筷子抖個不停 */}
    {t>1.5&&t<4.1&&<g transform={`translate(498 252) rotate(${-8+44*swing+14*ring*sin(t*80)})`}>{[0,13].map(d=><path key={d} d={`M0 ${d}L-116 ${d*.5-14}`} stroke={ink} strokeWidth="13" strokeLinecap="round"/>)}{[0,13].map(d=><path key={'c'+d} d={`M0 ${d}L-116 ${d*.5-14}`} stroke="#f0a94f" strokeWidth="6" strokeLinecap="round"/>)}<circle cx="2" cy="7" r="15" fill="#ffd2a0" stroke={ink} strokeWidth="5"/></g>}
    {KNOCK.map((s,i)=><g key={i}><Pop x={392} y={214} k={k(s,.32)} color="#9be4ff"/><Waves x={392} y={204} k={k(s,.6)} dir={-90} reach={120+50*i} color="#9be4ff" n={3}/></g>)}
    {t>3.7&&punch<1&&<Fist x={mix(612,486,punch**2)} y={mix(262,300,punch)} size={150} speed={punch}/>}
    <Impact x={474} y={300} k={k(PUNCH,.4)} power={.35} color="#d9f6ff"/>{t>5.02&&seq(8).map(i=><Star key={i} x={222+cos(i*2.4)*60} y={204+sin(i*2.4)*46} s={24*arc(5.02+i*.04,.45)} fill={i%2?'#9be4ff':'#fff'}/>)}
    <Mark x={296} y={150} s={1.05*over(k(5.32,.2))} r={12}/>
  </Cam></g></g>
}

// ── 三、跟著墨水腳印走 ───────────────────────────────
/** 一個墨水腳印：濕濕亮亮的一灘 */
const Step=({x,y=G+14,s=1}:{x:number;y?:number;s?:number})=>s<=0?null:<At x={x} y={y} s={s}><path d="M-25 2Q-22 -11 -2 -11Q21 -12 25 0Q22 11 0 10Q-20 11 -25 2Z" fill="#150f30" stroke="#b49bff" strokeWidth="4"/><circle cx="-33" cy="-7" r="6" fill="#150f30" stroke="#b49bff" strokeWidth="3"/><path d="M-12 -4q8 -4 16 -1" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none"/></At>
/** 火牙狼走的路：先直走，繞柱子兩圈，再直走 */
const PATH=[[1.15,0],[3.05,760],[4.75,760],[5.75,1180]] as Point[]
function Seek({t}:P){
  const {k,ease:e,arc,span}=timing(t),LIGHT=.95,scroll=track(t,PATH),POLE=250,ring=t>=3.05&&t<4.45,a=PI*4*k(3.05,1.4)
  const X=ring?POLE+158*cos(a):t<3.05?track(t,[[0,540],[1.2,540],[3.05,POLE+158]]):track(t,[[4.75,POLE+158],[5.75,480]]),yy=ring?G+18*sin(a):G,back=ring&&sin(a)<0
  const act=poses(t,[[0,'out'],[LIGHT,'surprised'],[1.12,'sneak'],[1.65,'walk'],[2.2,'sniff'],[2.65,'walk'],[3.05,'sneak'],[4.45,'dizzy'],[4.86,'walk'],[5.6,'think']]),lit=t>=LIGHT
  const walking=lit&&t>1.2&&t<5.6&&act.pose!=='dizzy',strain=k(.1,.8)*(t<LIGHT?1:0)
  const pole=wrap(POLE-16-760+scroll,2400,-900),wolf=<C who="firewolf" act={act} x={X+(strain?4*sin(t*70)*strain:0)} y={yy} size={W*(ring?1+.07*sin(a):1)} t={t} right={ring&&sin(a)>0} aura={lit?0:1.3} glow="#9fb4ff" hop={walking?12*abs(sin(t*11)):36*arc(LIGHT,.3)} squash={.18*strain-.15*arc(LIGHT,.25)} r={act.pose==='dizzy'?7*sin(t*12):0}/>
  return <Cam z={track(t,[[0,1.28],[.9,1.36],[1.4,1.08],[2.9,1.02],[4.8,1.02],[5.8,1.1]])} x={track(t,[[0,520],[.9,520],[1.5,420],[5.8,430]])} y={track(t,[[0,244],[.9,240],[1.5,232],[5.8,236]])}>
    <Town t={t} scroll={scroll-300} lit={.02}/><rect x="-200" y="-200" width="1200" height="900" fill="#0f0b2e" opacity=".3"/>
    <Glow x={X+18} y={270} r={270*over(k(LIGHT,.35))} t={t} color="#ff9a4a" k={1}/>
    {/* 腳印：路上一滴一滴，繞著柱子一圈，再往前；到最後忽然沒有了 */}
    {seq(24).map(i=>{const w=430-i*66,x=w+scroll;return x>-60&&x<860&&(w>POLE-760+150||w<POLE-760-120)&&w>-930&&<Step key={i} x={x} y={G+14+(i%2)*13} s={over(k(LIGHT+.1+Math.max(0,430-w)*.0006,.2))}/>})}
    {seq(9).map(i=>{const q=i*PI*2/9;return sin(q)<0&&<Step key={i} x={pole+16+150*cos(q)} y={G+12+24*sin(q)} s={.85}/>})}
    {back&&wolf}<Lamp x={pole} t={t} on={0}/>{seq(9).map(i=>{const q=i*PI*2/9;return sin(q)>=0&&<Step key={i} x={pole+16+150*cos(q)} y={G+12+24*sin(q)} s={.85}/>})}{!back&&wolf}
    {lit&&<><Pop x={X-24} y={118} k={k(LIGHT,.4)} color="#ff9a4a"/><Pop x={X+88} y={222} k={k(LIGHT+.06,.4)} color="#ffd23f"/></>}{t>.25&&t<LIGHT&&[0,1].map(i=><Wisp key={i} x={X-56+i*46} y={140} k={k(.25+i*.2,.65)} s={.7}/>)}
    {t>4.45&&t<4.95&&seq(4).map(i=><Star key={i} x={X-4+cos(t*7+i*1.6)*74} y={204+sin(t*7+i*1.6)*17} s={15} fill="#ffe14d"/>)}
    <Mark x={X-112} y={170} s={1.3*over(k(5.62,.2))} ask r={9*sin(t*5)}/>{span(1.3,2.9,.2)>0&&<g opacity={span(1.3,2.9,.2)}><Star x={X-190} y={G-12+6*sin(t*6)} s={20+6*sin(t*7)} fill="#fff"/></g>}
  </Cam>
}

// ── 四、用鼻子找、用耳朵找 ───────────────────────────
/** 兩段結尾、下一頁開頭的站位：門在左邊，他在右邊探頭 */
const FRONT=470
function Smell({t:real,power}:P){
  const t=stop(real,HIT+.07,.12),{k,ease:e,arc,span}=timing(t),RUN=900,scroll=RUN*e(2.2,1.05),lair=DOOR-RUN+scroll
  const X=track(t,[[0,540],[2.2,540],[2.6,500],[3.25,372],[4.5,372],[4.95,440],[6.5,440],[7.1,FRONT]]),S=360
  const act=poses(t,[[0,'sniff'],[2.2,'dash'],[3.2,'sniff'],[4.42,'stinky'],[4.95,'dizzy'],[5.5,'flat'],[6.42,'surprised'],[6.75,'kick'],[7.12,'peek']])
  const nose:Point=act.pose==='dash'?[X-.335*S,G-.27*S]:[X-.305*S,G-.483*S],big=over(k(HIT,.3))*(1-e(5.5,.5)),NR=(25+30*power)*big*(1+.12*sin(t*13)*(t<4.4?1:0))
  const part=e(.45,.95),suck=span(.2,HIT,.2),FIND=3.95,home:Point=[lair+42,312],stuck=t>=FIND&&t<4.95
  const inNose=k(3.5,FIND-3.5)**2,fling=k(4.95,.5),back=k(6.85,.32)
  const sock:Point=t<3.5?home:t<FIND?lerp(home,[nose[0]-NR*.7,nose[1]-10],inNose):t<4.95?[nose[0]-NR*.7,nose[1]-10+5*sin(t*30)]:t<6.85?toss([X-150,200],[X+46,300],fling,120):toss([X-120,330],[DOOR+42,312],back,90)
  const ribbon=span(1.7,3.45,.25),leak=e(6.3,.6)
  return <g transform={shake(t,HIT,.2+.5*power)}><g transform={shake(t,5.52,.35)}><Cam z={track(t,[[0,1.02],[1.2,1.1],[1.7,1.14],[2.3,1],[3.2,1],[3.6,1.5],[4.3,1.5],[4.7,1.1],[8,1.04]])} x={track(t,[[0,440],[1.7,450],[2.3,400],[3.2,360],[3.6,262],[4.3,262],[4.7,370],[8,396]])} y={track(t,[[0,225],[3.2,225],[3.6,258],[4.3,258],[4.7,226]])}>
    <Town t={t} scroll={scroll-300+280} lit={.02}/><rect x="-200" y="-200" width="1200" height="900" fill="#0f0b2e" opacity=".3"/>
    <Speed t={t} k={span(2.25,3.15,.2)} dir={1}/>
    {lair>-260&&<Lair x={lair} t={t} leak={leak*.95} sock={false}/>}
    <Glow x={X+18} y={270} r={250} t={t} color="#ff9a4a"/>
    {/* 臭味：一條綠綠的，從很遠的地方飄進鼻子 */}
    {ribbon>0&&<g opacity={ribbon} fill="none" strokeLinecap="round">{[0,1,2].map(i=>{const A:Point=[Math.max(-60,lair+10),300-i*22],h=clamp((t-1.7-i*.1)/.5)
      const rev=seq(22).map(j=>{const u=h*j/21;return `${j?'L':'M'}${mix(A[0],nose[0]-8,u).toFixed(1)} ${(mix(A[1],nose[1],u)+20*sin(u*13-t*9+i*2)*sin(PI*u)).toFixed(1)}`}).join('');return <g key={i}><path d={rev} stroke="#3c6a1f" strokeWidth={22-i*3}/><path d={rev} stroke={['#b6e34a','#e3f77a','#92cf3a'][i]} strokeWidth={13-i*3}/></g>})}</g>}
    {t<6.85||back<1?<Sock x={sock[0]} y={sock[1]} t={t} s={t<3.5?1:t<6.85?1.35:mix(1.35,1,back)} r={stuck?-20:t>=4.95&&t<6.85?fling*400+ -20:-300*back}/>:<Sock x={home[0]+(DOOR-lair)} y={home[1]} t={t}/>}
    <C who="firewolf" act={act} x={X} size={S} t={t} hop={(t>2.2&&t<3.2?24*abs(sin(t*13)):0)+(t>6.42&&t<6.7?46*arc(6.42,.28):0)} squash={act.pose==='flat'?.05*sin(t*16):t<HIT?.08*k(.2,1)+.03*sin(t*30)*suck:.13*arc(HIT,.3)+.2*arc(5.52,.26)+(t>3.4&&t<FIND?-.08*k(3.4,.5):0)} r={(t<HIT?-5*k(.3,1):0)+(stuck&&t>4.42?8*sin(t*34):0)+(act.pose==='dizzy'?11*sin(t*10):0)}/>
    {(stuck||t<3.95&&t>3.5)&&<Sock x={sock[0]} y={sock[1]} t={t} s={1.35} r={-20}/>}
    {/* 鼻子變大：越用力越大 */}
    {big>.02&&act.pose!=='flat'&&act.pose!=='dizzy'&&act.pose!=='stinky'&&<g><ellipse cx={nose[0]-NR*.3} cy={nose[1]} rx={NR*1.12} ry={NR*.92} fill="#2a1f28" stroke={ink} strokeWidth="5"/><ellipse cx={nose[0]-NR*.5} cy={nose[1]-NR*.4} rx={NR*.34} ry={NR*.18} fill="#fff"/><g fill="#0f0a12"><ellipse cx={nose[0]-NR*.75} cy={nose[1]+NR*.35} rx={NR*.2} ry={NR*.13}/><ellipse cx={nose[0]-NR*.05} cy={nose[1]+NR*.4} rx={NR*.2} ry={NR*.13}/></g></g>}
    {/* 吸進去的風；字上面的「自」飛到鼻子上 */}
    {suck>0&&<g opacity={suck} fill="#fff">{seq(9).map(i=>{const u=(t*2.1+i*.23)%1,b:Point=[nose[0]-250+i%3*36,nose[1]-120+i*30],p=(v:number)=>lerp(b,nose,clamp(v)**1.5);return <path key={i} d={swipe(seq(6).map(j=>{const [px,py]=p(u*.8+j*.06);return {x:px,y:py}}),9,true)} opacity=".85"/>})}</g>}
    {t<HIT&&<><Tile char="鼻" x={mix(400,nose[0]+6,part**2)} y={mix(98,nose[1],part**2)+5*sin(t*30)*suck} size={mix(150,34,part**2)*(1+.12*arc(0,.3))} hot={seq(6)} color="#ff6a2b" r={-20*part+6*sin(t*22)*part}/></>}
    <Pop x={nose[0]-10} y={nose[1]} k={k(HIT,.4)}/><Ring x={nose[0]} y={nose[1]} k={k(HIT,.6)} reach={110+120*power}/>{t>=HIT&&t<2.7&&<Tile char="鼻" x={X+128} y={122-20*e(2.4,.3)} size={104*over(k(HIT,.28))*(1-e(2.4,.3))+.01} hot={seq(6)}/>}
    <Pop x={nose[0]-30} y={nose[1]} k={k(FIND,.35)} color="#b6e34a"/><Pop x={X-100} y={222} k={k(4.42,.35)} color="#b6e34a"/>{t>4.4&&t<6.4&&seq(5).map(i=>{const u=(t*.8+i*.2)%1;return <circle key={i} cx={X-120+i*56+12*sin(t*3+i)} cy={250-110*u} r={(9+i%3*6)*sin(PI*u)} fill={i%2?'#b6e34a':'#8fc93a'} opacity=".8"/>})}
    <Dust x={X} y={G} k={k(5.52,.5)} s={1.1}/>{t>5.5&&t<6.4&&seq(4).map(i=><Star key={i} x={X-84+cos(t*6+i*1.6)*60} y={302+sin(t*6+i*1.6)*15} s={14} fill="#ffe14d"/>)}
    <Mark x={X-96} y={150} s={1.1*over(k(6.46,.16))*(1-k(7.05,.1))}/>
  </Cam></g></g>
}
/** 一隻變大的狼耳朵：根在 (x,y)，尖端有火 */
function WolfEar({x,y,s,r,t}:{x:number;y:number;s:number;r:number;t:number}){
  return s<=.05?null:<At x={x} y={y} s={s} r={r}><Fire x={4} y={-150} s={.32} t={t+x}/><path d="M-44 6Q-56 -76 2 -168Q56 -88 44 6Q0 24 -44 6Z" fill="#4a3540" stroke="#22161f" strokeWidth="7" strokeLinejoin="round"/><path d="M-22 -4Q-30 -64 2 -128Q32 -70 22 -4Q0 6 -22 -4Z" fill="#e8a79c"/></At>
}
function Hear({t:real,power}:P){
  const t=stop(real,HIT+.07,.12),{k,ease:e,arc,span}=timing(t),RUN=900,scroll=track(t,[[2.5,0],[3.55,520],[4.15,520],[5,RUN]]),lair=DOOR-RUN+scroll
  const X=track(t,[[0,540],[2.5,540],[3.4,470],[4.1,470],[5,410],[5.35,352],[6.05,352],[6.4,480],[7.1,FRONT]]),S=350,moving=t>2.5&&t<3.55||t>4.15&&t<5
  const act=poses(t,[[0,'listen'],[2.15,'point'],[2.5,'sneak'],[3.6,'surprised'],[4.15,'sneak'],[5.05,'listen'],[6.05,'slip'],[6.5,'think'],[7.12,'peek']])
  const big=over(k(HIT,.35))*(1-e(6.5,.45)),es=(.52+.62*power)*big,flop=moving?12*sin(t*13):4*sin(t*4),blow=span(6.02,6.5,.12)
  const root:Record<string,Point>={listen:[.385,.345],point:[.5,.235],sneak:[.36,.36],surprised:[.49,.25],slip:[.49,.25],think:[.5,.24],peek:[.38,.35]},[rx,ry]=root[act.pose]??[.45,.3],hop=(moving?16*abs(sin(t*11)):0)+34*arc(3.6,.3)+40*arc(6.05,.35)
  const ex=X+(rx-.5)*S,ey=G+(ry-.953)*S-hop,tile=e(.4,1.05),crySrc:Point=[Math.max(-40,lair+30),290],cry=(at:number,d=1.05)=>{const u=k(at,d);return u>0&&u<1&&<Cry key={at} a={crySrc} b={[ex-30,ey+30]} u={u} t={t}/>}
  const pole=390-16+scroll-520,bonk=arc(3.58,.3)
  return <g transform={shake(t,HIT,.2+.5*power)}><Cam z={track(t,[[0,1.02],[1.2,1.08],[1.7,1.04],[2.3,.94],[5,.96],[5.5,1.16],[6,1.16],[6.5,1],[8,1.04]])} x={track(t,[[0,440],[2.3,410],[5,380],[5.5,300],[6,300],[6.5,390],[8,396]])} y={track(t,[[0,225],[1.7,205],[2.3,196],[5,200],[5.5,214],[6.5,216],[8,226]])}>
    <Town t={t} scroll={scroll-20} lit={.02}/><rect x="-300" y="-300" width="1500" height="1100" fill="#0f0b2e" opacity=".3"/>
    {lair>-260&&<Lair x={lair} t={t} leak={mix(.45,.95,e(5.8,.6))}/>}<Lamp x={pole+4*bonk*sin(t*60)} t={t} on={0}/>
    <Glow x={X+18} y={270} r={250} t={t} color="#ff9a4a"/>
    {/* 遠遠的哭聲，一圈一圈飄過來 */}
    {[1.75,2.35,2.95,3.55,4.15,4.7,5.2].map(at=>cry(at))}
    {big>.02&&<><WolfEar x={ex+34} y={ey+6} s={es*.94} r={30+flop+34*blow+8*bonk} t={t}/><WolfEar x={ex-30} y={ey+8} s={es} r={-26-flop*.8+58*blow-22*bonk+(t>5.05&&t<6?-16:0)} t={t}/></>}
    <C who="firewolf" act={act} x={X} size={S} t={t} hop={hop} squash={t<HIT?.12*k(.3,1):-.14*arc(HIT,.35)} r={(t<HIT?3*sin(t*40)*k(.5,.9):0)+(blow>0?12*blow:0)+(t>5.05&&t<6?-5:0)}/>
    {t<HIT?<Tile char="耳" x={mix(400,ex-4,tile**2)} y={mix(98,ey-10,tile**2)} size={mix(150,48,tile**2)*(1+.12*arc(0,.3))} hot={seq(6)} r={360*tile}/>:t<2.7&&<Tile char="耳" x={X-240} y={88} size={100*over(k(HIT+.05,.28))*(1-e(2.4,.3))+.01} hot={seq(6)}/>}
    <Pop x={ex} y={ey-20} k={k(HIT,.45)}/><Ring x={ex} y={ey} k={k(HIT,.6)} reach={130+130*power}/>
    {/* 耳朵太大，撞到燈柱 */}
    <Pop x={pole+10} y={ey-60} k={k(3.58,.35)}/>{t>3.6&&t<4.2&&seq(3).map(i=><Star key={i} x={ex+cos(t*7+i*2.1)*80} y={ey-20+sin(t*7+i*2.1)*18} s={15} fill="#ffe14d"/>)}
    {/* 貼在門上聽：哇——耳朵被吹得往後倒 */}
    <Waves x={lair+60} y={280} k={k(5.98,.6)} dir={0} reach={330} color="#8fdcff"/><Waves x={lair+60} y={280} k={k(6.1,.6)} dir={0} reach={250} color="#8fdcff"/>{t>5.95&&t<6.9&&seq(7).map(i=>{const u=k(5.98+i*.04,.7),p=toss([lair+60,280],[lair+190+i*46,G],u,40+i*18);return u>0&&u<1&&<Tear key={i} x={p[0]} y={p[1]} s={1.3}/>})}
    <Mark x={X-104} y={150} s={1.1*over(k(6.55,.18))*(1-k(7.08,.1))} ask r={-8}/>
  </Cam></g>
}
const Tear=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 -16Q15 4 0 12Q-15 4 0 -16Z" fill="#8fdcff" stroke="#2f7fc0" strokeWidth="3.5"/>
/** 一聲哭：一道圓弧帶著一滴眼淚，從 a 飄到 b */
function Cry({a,b,u,t}:{a:Point;b:Point;u:number;t:number}){
  const p=toss(a,b,u,46),s=.6+.5*sin(PI*u),o=Math.min(1,u*6,(1-u)*5)
  return <g opacity={o}><At x={p[0]} y={p[1]} s={s}>{[0,1,2].map(i=><path key={i} d={`M${-i*30} ${-62+i*13}Q${38-i*30} 0 ${-i*30} ${62-i*13}`} fill="none" stroke={i%2?'#fff':'#8fdcff'} strokeWidth={13-i*2.5} strokeLinecap="round"/>)}</At><Tear x={p[0]+42*s} y={p[1]+8*sin(t*9)} s={1.25} r={-90}/></g>
}

// ── 五、門打開，滿屋子的字 ───────────────────────────
function Home({t}:P){
  const {k,ease:e,arc}=timing(t),swing=e(.55,.5),inn=k(1,1.05),zoom=1+7*inn**2.6,IN=2.05,inside=t>=IN,BONK=4.5
  const X=track(t,[[0,FRONT],[.45,352],[1,352],[2,602],[6.2,602]]),S=mix(W,335,inn)
  const act=poses(t,[[0,'peek'],[.42,'push'],[1.02,'walk'],[1.95,'surprised'],[3.2,'know'],[4,'reach'],[BONK,'dizzy'],[5.15,'hug'],[5.75,'surprised']]),fall=k(4.05,BONK-4.05),drop:Point=fall<1?[X-6,mix(-120,150,fall**2)]:[X-6-60*sin(PI*k(BONK,.5)),150]
  const wake=(i:number)=>inside||t>1.1?e(1.1+(i*7%19)*.05+Math.floor(i/9)*.32,.35):.3
  const z=track(t,[[2.05,1.12],[2.6,1.1],[4.1,.6],[4.35,.66],[5.2,.74],[6.2,.7]]),cy=track(t,[[2.05,222],[2.6,190],[4.1,34],[4.4,60],[5.2,104],[6.2,92]])
  const room=<><Room t={t} rows={6} dim={1} wake={wake}/>{t>1.2&&seq(22).map(i=>{const u=(t*.5+i*.31)%1;return <Star key={i} x={-190+i*163%1190} y={-420+i*97%600} s={24*sin(PI*u)} fill={i%2?'#ffe9a0':'#fff'} r={t*30}/>})}
    {/* 角落那一球，兩顆眼睛跟著看 */}
    <C who="inkthief" act={still('hide')} x={NEST} y={G+4} size={300} right t={t} aura={.8} hop={t>5.2?10*abs(sin(t*9)):0} r={t>4.5?3*sin(t*24):2*sin(t*3)}/></>
  return <Cam z={inside?z:1} x={inside?track(t,[[2.05,410],[2.6,420],[4.1,410],[6.2,400]]):400} y={inside?cy:225}>
    {inside?room:<>
      <g transform={`translate(${mix(DOOR,400,inn)} ${mix(290,225,inn)}) scale(${mix(.34,1.12,inn**1.6)}) translate(-410 -222)`}>{swing>0&&room}</g>
      <Peephole z={zoom} u={inn} swing={swing} t={t}/></>}
    {!inside&&<Glow x={X-60} y={270} r={210*(1-inn)} t={t} color="#ff9a4a"/>}
    <C who="firewolf" act={act} x={X} size={S} t={t} hop={(t>1&&t<1.95?14*abs(sin(t*11)):0)+30*arc(1.95,.32)+22*arc(3.2,.3)} squash={.12*arc(.4,.25)+.2*arc(BONK,.24)} r={act.pose==='dizzy'?7*sin(t*12):t>.42&&t<1?-5:0}/>
    {t>4.05&&<At x={act.pose==='hug'||t>5.15?X-4:drop[0]} y={t>5.15?mix(330,306,e(5.15,.25)):drop[1]+(fall>=1?160*k(BONK,.4)**2:0)} r={fall<1?200*fall:12*sin(t*5)}><Tile char="火" x={0} y={0} size={104} hot={seq(4)}/></At>}
    <Pop x={X-4} y={146} k={k(BONK,.35)}/>{t>BONK&&t<5.15&&seq(4).map(i=><Star key={i} x={X-4+cos(t*7+i*1.6)*76} y={214+sin(t*7+i*1.6)*17} s={17} fill="#ffe14d"/>)}
  </Cam>
}
/** 門口的洞越拉越大：外面的街和墨水瓶往兩旁退開，看得到裡面 */
function Peephole({z,u,swing,t}:{z:number;u:number;swing:number;t:number}){
  const id=useId()
  return <g transform={`translate(${mix(DOOR,400,u)} ${mix(290,225,u)}) scale(${z}) translate(${-DOOR} -290)`}>
    <clipPath id={id}><path clipRule="evenodd" d={`M-800 -900H1700V1000H-800ZM${DOOR-64} 392V244Q${DOOR-64} 184 ${DOOR} 180Q${DOOR+64} 184 ${DOOR+64} 244V392Z`}/></clipPath>
    <g clipPath={swing>.02?`url(#${id})`:undefined}><Town t={t} scroll={880} lit={.02}/><rect x="-200" y="-200" width="1200" height="900" fill="#0f0b2e" opacity=".3"/><Lair x={DOOR} t={t} leak={.95} swing={swing}/></g>
    {swing>.02&&swing<1.01&&<g transform={`translate(${DOOR-60} 0) scale(${1-.82*swing} 1) translate(60 0)`}><path d="M-58 392V246Q-58 190 0 186Q58 190 58 246V392Z" fill="#7a4a34" stroke="#120d2c" strokeWidth="5"/><path d="M-20 194V392M20 194V392" stroke="#5c3524" strokeWidth="5"/><circle cy="244" r="17" fill="#ffe48f" stroke="#120d2c" strokeWidth="5"/><Sock x={42} y={312} t={t}/></g>}
  </g>
}

// ── 六、我不知道我是誰 ───────────────────────────────
/** 他試戴的字：什麼時候戴上、哪個字、戴著的姿勢 */
const TRY:[number,string,string][]=[[1.62,'山','happy'],[2.5,'牛','dash'],[3.38,'鳥','happy']]
function WhoPage({t}:P){
  const {k,ease:e,arc}=timing(t),BURY=4.42,OPEN=.34,X=NEST+track(t,[[.3,0],[1,24],[6.2,24]])
  const act=poses(t,[[0,'hide'],[OPEN,'surprised'],[.72,'sad'],[1.1,'think'],[1.62,'happy'],[2.14,'surprised'],[2.5,'dash'],[3.02,'surprised'],[3.38,'happy'],[3.92,'surprised'],[BURY,'scared'],[5.1,'sad']])
  const hop=act.pose==='happy'?18*abs(sin(t*9)):act.pose==='dash'?14*abs(sin(t*12)):0
  const trying=e(1.35,.3)*(1-e(4.3,.3)),SZ=mix(T,300,trying),top:Point=[X+(act.pose==='dash'?26:10),G-hop-(act.pose==='dash'?244:298)]
  const heap=seq(13).map(i=>({c:'月花魚星包海車木燈跳門手心'[i],x:X-150+i*61%320,y:G+30-(i%3)*36-(i%4)*9,at:BURY-.1+i*.045,r:i*47%60-30}))
  return <Cam z={track(t,[[0,1.32],[.4,1.3],[1.1,1.24],[1.5,1.04],[4.3,1.04],[4.7,1.06],[6.2,1.1]])} x={track(t,[[0,330],[1.1,330],[1.5,376],[4.3,376],[4.7,400],[6.2,404]])} y={track(t,[[0,256],[1.1,232],[1.5,220],[4.3,220],[4.7,225]])}>
    <Room t={t}/><Glow x={X} y={260} r={230} t={t} color="#8f7ae0" k={.8}/>
    <Glow x={610} y={280} r={210} t={t} color="#ff9a4a" k={.8}/>
    <C who="firewolf" act={poses(t,[[0,'surprised'],[.5,'think'],[1.7,'surprised'],[2.6,'laugh'],[3.4,'ponder'],[4.5,'scared'],[5.2,'reach']])} x={track(t,[[0,602],[4.9,602],[5.6,540]])} t={t} size={335} hop={24*arc(1.7,.3)+30*arc(4.5,.3)+(t>4.9&&t<5.6?10*abs(sin(t*11)):0)}/>
    <C who="inkthief" act={act} x={X} y={G+4-58*e(5.05,.3)} size={act.pose==='hide'?300:SZ} right t={t} open={1} hop={hop+34*arc(OPEN,.3)} squash={.13*arc(OPEN,.25)+(act.pose==='sad'?.035*abs(sin(t*4)):0)+.16*arc(BURY+.1,.3)} r={act.pose==='hide'?3*sin(t*26):act.pose==='think'?-7*sin(t*5):act.pose==='surprised'?4*sin(t*20):0}/>
    {/* 頭上的大問號 */}
    <Mark x={X+134} y={150} s={1.75*over(k(.98,.25))*(1-k(1.5,.12))} ask r={12*sin(t*6)}/>
    {/* 試戴別人的字：戴上 → 變個樣子 → 滑下來 */}
    {TRY.map(([at,c],i)=>{const on=k(at-.34,.34),off=k(at+.5,.5);if(on<=0)return null;const land:Point=[X+150+i*46,G+16-i*4],from:Point=[X+190+i*30,-60],p=off>0?toss(top,land,off,46):on<1?toss(from,top,on,60):top,s=98
      return <g key={c}>{on>=1&&off<=0&&c==='山'&&<path d={`M${p[0]-84} ${p[1]+44}L${p[0]-30} ${p[1]-58}L${p[0]+4} ${p[1]-28}L${p[0]+36} ${p[1]-70}L${p[0]+92} ${p[1]+44}Z`} fill="#6fbf6a" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>}{on>=1&&off<=0&&c==='牛'&&sides.map(d=><path key={d} d={`M${p[0]+d*46} ${p[1]+20}Q${p[0]+d*120} ${p[1]+16} ${p[0]+d*112} ${p[1]-64}Q${p[0]+d*84} ${p[1]-24} ${p[0]+d*44} ${p[1]-14}Z`} fill="#ffe9c4" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>)}{on>=1&&off<=0&&c==='鳥'&&sides.map(d=><At key={d} x={X+d*44} y={G-hop-128} w={d*1.75} h={1.75} r={d*(24*sin(t*20)-6)}><path d="M0 14Q14 -34 62 -46Q58 -30 76 -30Q68 -14 80 -8Q46 22 0 14Z" fill="#8fd6ff" stroke={ink} strokeWidth="4" strokeLinejoin="round"/><path d="M22 4Q34 -12 54 -20M32 8Q46 -2 64 -8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"/></At>)}
        <Tile char={c} x={p[0]} y={p[1]} size={mix(s,s,1)} r={off>0?260*off:on<1?-200*(1-on):8*sin(t*13)}/><Pop x={top[0]} y={top[1]} k={k(at,.3)}/></g>})}
    {/* 掛著的字全部掉下來，把他埋住 */}
    {heap.map((q,i)=>{const u=k(q.at,.36);return u>0&&<Tile key={i} char={q.c} x={q.x} y={mix(-90,q.y,u*u)-bounce(t-q.at-.36,22,10,5)} size={74} r={q.r+(1-u)*120}/>})}<Dust x={X} y={G} k={k(BURY+.24,.6)} s={1.4} color="#cfc6ef"/>
    {t>5.1&&seq(2).map(i=>{const u=(t*1.05+i*.5)%1;return <Tear key={i} x={X+34+i*22} y={mix(214,G-60,u*u)} s={1.1}/>})}
    {/* 其他人也跟來了，在右邊探頭 */}
    {t>5.2&&<Pals t={t} on={{waveelephant:{act:still('peek'),dx:mix(260,24,e(5.25,.5))},yang:{act:still('peek'),dx:mix(420,128,e(5.45,.45)),dy:8}}}/>}
  </Cam>
}

// ── 七、給他雪、給他火 ───────────────────────────────
/** 黑雪人：兩顆墨水球沾著雪，戴著他的面具。k 0→1 長出來；nose 紅蘿蔔還在不在 */
function InkSnowman({x,y,k,t,nose=1,shiver=0,puff=0}:{x:number;y:number;k:number;t:number;nose?:number;shiver?:number;puff?:number}){
  const j=shiver*3*sin(t*46),bob=.02*sin(t*5)
  return k<=.02?null:<g transform={`translate(${x+j} ${y}) rotate(${4.5*sin(t*6.5)*Math.max(shiver,.25)}) scale(${k*(1+puff*.22-bob)} ${k*(1+puff*.12+bob)})`} strokeLinejoin="round"><ellipse cy="4" rx="124" ry="14" fill="#1d183855"/>
    <g stroke="#120d2c" strokeWidth="7"><circle cy="-88" r="98" fill="#33285f"/><path d="M-92 -50Q-60 -20 -20 -34Q20 -10 60 -34Q84 -38 93 -56Q76 10 0 10Q-74 8 -92 -50Z" fill="#fff"/>
      {sides.map(d=><path key={d} d={`M${d*86} -128Q${d*124} -150 ${d*140} -${178+8*sin(t*30*shiver+d)}`} fill="none" stroke="#150d2b" strokeWidth="17" strokeLinecap="round"/>)}
      <circle cy="-226" r="72" fill="#33285f"/><path d="M-70 -246Q-58 -316 0 -314Q62 -312 70 -244Q46 -262 24 -246Q2 -268 -22 -246Q-46 -264 -70 -246Z" fill="#fff"/><path d="M-20 -306Q-36 -346 -4 -352Q-10 -330 12 -312M10 -312Q14 -352 48 -344Q30 -332 36 -304" fill="#33285f"/></g>
    <path d="M-70 -168Q0 -140 70 -168L66 -142Q0 -116 -66 -142ZM30 -146L52 -84L26 -88L12 -142Z" fill="#e0364f" stroke="#120d2c" strokeWidth="6"/>
    <path d="M-54 -238Q-30 -262 0 -244Q30 -262 54 -238Q48 -204 22 -206Q6 -208 0 -222Q-6 -208 -22 -206Q-48 -204 -54 -238Z" fill="#fff" stroke="#120d2c" strokeWidth="5"/>{sides.map(d=><g key={d}><ellipse cx={d*26} cy="-230" rx="14" ry={puff>.4?3:12} fill="#ffd21f" stroke="#120d2c" strokeWidth="4"/>{puff<=.4&&<circle cx={d*26+4+4*sin(t*3)} cy={-230+(nose>0?0:5)} r="5" fill="#120d2c"/>}</g>)}
    {nose>0&&<path d={`M-8 -214L74 ${-200+26*(1-nose)}L-6 -196Z`} fill="#ff8a2b" stroke="#120d2c" strokeWidth="5"/>}<path d={puff>.4?'M-14 -186Q0 -200 16 -186Q0 -174 -14 -186Z':'M-24 -186l9 7l9 -8l9 8l9 -8l9 8'} fill={puff>.4?'#7a1f2e':'none'} stroke="#120d2c" strokeWidth="6" strokeLinecap="round"/>
    {[-112,-84].map(q=><circle key={q} cy={q} r="8" fill="#ffd23f" stroke="#120d2c" strokeWidth="4"/>)}
    {sides.map(d=><InkHand key={d} x={d*138} y={-172} s={96} r={d*34+22*sin(t*9+d)*shiver+6*sin(t*40)*shiver} flip={d>0}/>)}
  </g>
}
function WarmSnow({t:real,power}:P){
  const t=stop(real,HIT+.07,.1),{k,ease:e,arc,span}=timing(t),X=NEST+24,EX=600,S=380,nose:Point=[EX-.4*S,G-.45*S],CLOUD:Point=[X+10,86],BURST=5.86
  const n=Math.round(18+26*power),man=over(k(2.05,.5))*(t<BURST?1:0),fall=k(4.05,.5),puff=e(5.0,.8)*(t<BURST?1:0),fly=e(1,HIT-1),cloud=over(k(HIT,.3))*(1-e(2.7,.4)),carrot:Point=fall<1?toss([X+66,196],[X+150,G+6],fall,24):t<BURST?[X+150,G+6]:toss([X+150,G+6],[EX-122,206],k(BURST,.5),130)
  const act=poses(real,[[0,'idle'],[.3,'inhale'],[1,'blast'],[2.2,'happy'],[3.5,'laugh'],[4.5,'surprised'],[5.1,'scared'],[BURST+.2,'frozen'],[7.05,'cold']]),snowy=e(BURST+.12,.2)
  return <g transform={shake(t,HIT,.15+.35*power)}><g transform={shake(t,BURST,.5+.3*power)}><Cam z={track(t,[[0,1],[.9,1.06],[2,1.02],[3.1,1.1],[4.6,1.1],[5.4,1.06],[5.9,1]])} x={track(t,[[0,400],[2,400],[3.1,372],[4.6,372],[5.4,390]])} y={track(t,[[0,225],[2,225],[3.1,226],[5.9,225]])}>
    <Room t={t}/><Glow x={X} y={250} r={230} t={t} color="#9fb4ff" k={.9}/>
    <C who="firewolf" act={poses(t,[[0,'think'],[1.6,'surprised'],[3,'giggle'],[5.1,'duck'],[6.4,'laugh']])} x={752} y={372} size={285} t={t} hop={t>6.4?14*abs(sin(t*10)):0}/>
    {(t<2.2||t>=BURST)&&<C who="inkthief" act={poses(t,[[0,'sad'],[1.05,'surprised'],[1.75,'scared'],[BURST,'surprised'],[6.4,'cold'],[7.5,'sad']])} x={X+(t>6.4?2.6*sin(t*44):0)} y={G+4} size={T} right t={t} open={1} hop={t>=BURST?60*arc(BURST,.45):0} squash={(t<1?.03*sin(t*4):0)+.3*e(1.8,.4)*(t<2.2?1:0)}/>}
    <InkSnowman x={X} y={G+8} k={(.86+.22*power)*man} t={t} nose={fall>0?0:1-.8*e(3.6,.4)} shiver={span(2.7,5.1,.3)} puff={puff}/>
    <C who="waveelephant" act={act} x={EX} size={S*(real>.3&&real<1?1+.07*k(.3,.6):1)} t={t} r={real>=1&&t<1.9?4:0} hop={t>2.2&&t<3.4?20*abs(sin(t*8)):30*arc(BURST+.2,.3)}/>
    {/* 「雨」先吹到他頭上變成一朵雲，雪再一團一團倒下來 */}
    {real<1?<Tile char="雪" x={mix(400,nose[0]+16,e(.35,.6))} y={mix(98,nose[1],e(.35,.6))-40*sin(PI*e(.35,.6))} size={mix(150,48,e(.35,.6))*(1+.12*arc(0,.3))} hot="rad" color="#3aa5ee" r={360*e(.35,.6)}/>
      :t<HIT?<><path d={swipe(seq(9).map(i=>{const p=toss(nose,CLOUD,fly*i/8,60);return {x:p[0],y:p[1]}}),60+40*power,false)} fill="#dff4ff" opacity=".85"/><Tile char="雪" {...(p=>({x:p[0],y:p[1]}))(toss(nose,CLOUD,fly,60))} size={mix(60,140,fly)} r={-360*fly} hide="body" color="#3aa5ee" bare/></>:null}
    {cloud>.02&&<At x={CLOUD[0]} y={CLOUD[1]} s={cloud*(1.05+.5*power)} r={3*sin(t*20)*(1-k(2,.5))}><g fill="#eef6ff" stroke="#8fb4dd" strokeWidth="6"><path d="M-104 30Q-132 -14 -88 -28Q-76 -70 -28 -56Q8 -86 46 -54Q96 -58 96 -18Q128 6 98 30Q0 48 -104 30Z"/></g></At>}
    {t>HIT&&t<2.9&&seq(n).map(i=>{const u=k(HIT+.04+i*.9/n,.46);return u>0&&u<1&&<circle key={i} cx={CLOUD[0]+((i*61)%190-95)*(1-.25*u)} cy={mix(CLOUD[1]+20,300,u*u)} r={12+i%4*7+8*power} fill="#fff" stroke="#c4dcf2" strokeWidth="3"/>})}
    {cloud>.02&&<Tile char="雪" x={CLOUD[0]+4} y={CLOUD[1]+30*cloud} size={150*cloud} hide="body" color="#3aa5ee" bare/>}
    <Dust x={X} y={G} k={k(2.0,.8)} s={1.4+.5*power} color="#eef6ff"/>
    {/* 地上的雪堆：越用力越高 */}
    {t>1.7&&<path d={`M${X-190} ${G+26}Q${X-150} ${G+18-(26+46*power)*e(1.7,.6)*(1-.6*e(BURST,.3))} ${X-60} ${G+8-(12+26*power)*e(1.7,.6)*(1-.6*e(BURST,.3))}Q${X} ${G+16} ${X+70} ${G+8-(12+26*power)*e(1.7,.6)*(1-.6*e(BURST,.3))}Q${X+150} ${G+18-(22+40*power)*e(1.7,.6)*(1-.6*e(BURST,.3))} ${X+200} ${G+26}Z`} fill="#fff" stroke="#c4dcf2" strokeWidth="4" opacity={1-e(7,.6)}/>}
    {/* 紅蘿蔔鼻子凍掉了；最後黏到大浪象臉上 */}
    {fall>0&&<At x={carrot[0]} y={carrot[1]-bounce(t-4.55,30)*(t<BURST?1:0)} r={t<BURST?300*fall:300+420*k(BURST,.5)}><path d="M-34 -13L40 0L-34 13Q-42 0 -34 -13Z" fill="#ff8a2b" stroke="#120d2c" strokeWidth="5" strokeLinejoin="round"/></At>}<Mark x={X+112} y={150} s={1.1*over(k(4.62,.18))*(1-k(5.05,.12))}/>
    {/* 哈啾！雪全部噴到大浪象身上 */}
    {t>=BURST&&<g transform={`translate(${2*(X+60)} 0) scale(-1 1)`}><Gust x={X+60} y={212} k={k(BURST,.75)} reach={430} spread={130} drops={14}/></g>}
    {t>=BURST&&seq(30).map(i=>{const u=k(BURST,.7+i%4*.1),a=-PI*.5+(i%2?1:-.6)*(.2+((i*.618)%1)*1.25),d=(170+i*37%240)*(.8+.5*power);return u<1&&<circle key={i} cx={X+cos(a)*d*u+60*u} cy={210+sin(a)*d*u*.7+230*u*u} r={(16+i%4*7)*(1-u*.4)} fill="#fff" stroke="#c4dcf2" strokeWidth="3"/>})}
    {snowy>0&&<g transform={`translate(${EX} ${G-(real<9?30*arc(BURST+.2,.3):0)})`} fill="#fff" stroke="#c4dcf2" strokeWidth="4" opacity={snowy}><path d={`M-62 ${-.68*S}Q-40 ${-.8*S} 6 ${-.76*S}Q66 ${-.84*S} 122 ${-.68*S}Q90 ${-.64*S} 66 ${-.68*S}Q30 ${-.62*S} 2 ${-.68*S}Q-30 ${-.63*S} -62 ${-.68*S}Z`}/><ellipse cx="-74" cy={-.4*S} rx="30" ry="12"/><ellipse cx="92" cy={-.4*S} rx="32" ry="12"/></g>}
    <Star x={EX-120} y={150} s={30*arc(6.3,.5)}/>{t>6.5&&seq(3).map(i=>{const u=(t*.7+i/3)%1;return <g key={i} fill="#e8f2ff" opacity={.8*sin(PI*u)}><circle cx={X+84+40*u} cy={214-16*u} r={9+14*u}/></g>})}
  </Cam></g></g>
}
/** 火亮起來以後大家在他家的樣子：營火在中間 */
const CAMP=404
function WarmFire({t:real,power}:P){
  const t=stop(real,HIT+.07,.12),{k,ease:e,arc,span}=timing(t),X=NEST+24,WX=606,S=360,palm:Point=[WX-.19*S,G-.72*S],lobbed=k(1,HIT-1),warm=e(HIT,1.1),fire=(.56+.5*power)*over(k(HIT,.4))*(1-.25*e(4.3,.8))
  const show=e(2.55,.7),big=mix(T,372,e(2.4,.8)),chest:Point=[X+4,G+4-.36*big],wx=track(t,[[0,WX],[2.65,WX],[3.1,566],[6.1,566],[6.6,648]]),pokeU=span(4.75,6.2,.35),ball=e(.35,.6)
  const act=poses(t,[[0,'sad'],[1.2,'surprised'],[1.95,'reach'],[2.55,'surprised'],[3.6,'idle'],[4.6,'surprised'],[6.3,'think']])
  return <g transform={shake(t,HIT,.1+.3*power)}><Cam z={track(t,[[0,1.04],[.9,1.1],[1.6,1.04],[2.4,1.02],[3.2,1.2],[4.3,1.2],[4.8,1.26],[6,1.26],[6.6,1.04],[8,1]])} x={track(t,[[0,440],[1.6,420],[2.4,400],[3.2,334],[4.8,322],[6,322],[6.6,396]])} y={track(t,[[0,225],[2.4,225],[3.2,222],[6,216],[6.6,225]])}>
    <Room t={t} warm={warm} dim={mix(.5,.62,warm)}/>
    <Glow x={CAMP} y={300} r={(330+190*power)*over(k(HIT,.5))} t={t} color="#ffb04a"/><Ring x={CAMP} y={320} k={k(HIT,.9)} reach={420+220*power} color="#ffd98a"/>
    <Pals t={t} on={{...(t>5.9?{waveelephant:{act:poses(t,[[5.9,'peek'],[6.8,'surprised']]),dx:mix(240,34,e(5.95,.5))},ironmonkey:{act:poses(t,[[6.1,'dash'],[6.75,'point']]),dx:mix(320,-10,e(6.1,.6)),hop:t<6.7?16*abs(sin(t*13)):0},yang:{act:poses(t,[[6.2,'dash'],[6.9,'point']]),dx:mix(380,2,e(6.2,.65)),hop:t<6.85?18*abs(sin(t*13)):0},swiftdeer:{act:poses(t,[[6.2,'dash'],[6.7,'surprised']]),dx:mix(200,0,e(6.2,.45))}}:{})}}/>
    <Glow x={X} y={250} r={230} t={t} color="#8f7ae0" k={.8*(1-warm)}/>
    <C who="inkthief" act={act} x={X} y={G+4} size={big} right t={t} open={act.pose==='reach'?[.6+.4*sin(t*9),.4]:pokeU>.02?[-1,.1]:1} aura={1.1} glow={t>HIT?'#ffd98a':'#b49bff'} hop={26*arc(1.2,.3)+20*arc(4.6,.3)} squash={act.pose==='sad'?.03*sin(t*4):0} r={act.pose==='reach'?3*sin(t*5):0}/>
    {/* 身體裡浮出一個發亮的大字，右上角空空的 */}
    {show>0&&<g opacity={Math.min(1,show*1.4)}><Me x={chest[0]} y={chest[1]-14*sin(PI*show)} size={mix(60,168,over(show))} t={t} r={2.5*sin(t*2)} ring={e(3.3,.4)}/></g>}
    {/* 手指伸進那個洞裡：真的是空的 */}
    {pokeU>.02&&(()=>{const hole:Point=[chest[0]+HOLE[0]*168,chest[1]+HOLE[1]*168],q=.5+.5*sin((t-4.9)*7),tip:Point=[hole[0]+34-12*q,hole[1]+36-12*q],p=lerp([X+90,300],tip,pokeU);return <><InkArm a={[X+58,G-.4*big]} b={p} w={15} bend={36}/><InkHand x={p[0]} y={p[1]} s={78} r={-42} open={.35} flip/></>})()}
    <Mark x={X+142} y={168} s={1.15*over(k(5.35,.2))*(1-k(6.2,.15))} ask r={9*sin(t*5)}/>
    <Camp x={CAMP} s={fire} t={t}/>
    <C who="firewolf" act={poses(real,[[0,'torch'],[1.0,'throw'],[1.9,'happy'],[2.7,'surprised'],[3.4,'point'],[4.6,'think'],[6.05,'happy'],[6.6,'know']])} x={wx} size={mix(S,SPOTS.firewolf[2],e(6.1,.5))} t={t} hop={(t>1.9&&t<2.6?22*abs(sin(t*8)):0)+34*arc(1,.4)+26*arc(2.7,.3)} squash={real<1?.07*k(.5,.4):0} r={real<1?3*sin(real*34)*k(.3,.6):0}/>
    {real<1?<><Glow x={palm[0]} y={palm[1]} r={90+60*power*ball} t={t} color="#ffb04a"/><Tile char="火" x={mix(400,palm[0],ball)} y={mix(98,palm[1]-8,ball)+14*sin(PI*ball)} size={mix(150,84,ball)*(1+.12*arc(0,.3))} hot={seq(4)} r={360*ball}/></>
      :t<HIT&&(()=>{const p=toss(palm,[CAMP,G-20],lobbed,70+60*power);return <><Glow x={p[0]} y={p[1]} r={110+70*power} t={t} color="#ffb04a"/><Fire x={p[0]} y={p[1]+40} s={.55+.35*power} t={t}/><Tile char="火" x={p[0]} y={p[1]} size={92} hot={seq(4)} r={-300*lobbed} bare/></>})()}
    {t>=HIT&&t<2.6&&<g opacity={1-e(2.25,.3)}><Tile char="火" x={CAMP} y={124-18*e(2.25,.3)} size={118*over(k(HIT+.03,.28))} hot={seq(4)} color="#ff6a2b"/></g>}
    {t>HIT&&seq(Math.round(8+10*power)).map(i=>{const u=(t*.6+i*.173)%1;return <circle key={i} cx={CAMP+(i*37%90-45)+18*sin(u*8+i)} cy={G-60-(210+100*power)*u} r={5*(1-u)+1.5} fill={i%2?'#ffd23f':'#ff8a3c'}/>})}
  </Cam></g>
}

// ── 八、少了一點 ─────────────────────────────────────
/** 空位在舞台的哪裡 */
const holeAt=(x:number,y:number,size:number,r=0):Point=>{const a=r*PI/180;return [x+(HOLE[0]*cos(a)-HOLE[1]*sin(a))*size,y+(HOLE[0]*sin(a)+HOLE[1]*cos(a))*size]}
function Missing({t}:P){
  const {k,ease:e,arc,span}=timing(t),X=NEST+24,go=e(.35,1.15),SAG=2.55,HOLD=3.25
  // 少一點就站不穩：慢慢往左倒，大家衝過去扶
  const tilt=-24*e(SAG,.62)+24*over(k(HOLD+.35,.5))+(t>4.2?2.5*sin(t*2.4):0)+3*sin(t*30)*span(3.1,3.7,.15),size=mix(168,WORD_SIZE,go),word:Point=[mix(X+4,WORD[0],go)-46*e(SAG,.62)+46*e(HOLD+.35,.4),mix(262,WORD[1],go)-24*sin(PI*go)+58*e(SAG,.62)-58*e(HOLD+.35,.4)],hole=holeAt(word[0],word[1],size,tilt)
  const rush=e(2.85,.4)*(1-e(4.1,.4)),near=span(4.55,6.6,.45)
  return <Cam z={track(t,[[0,1],[1.5,1.05],[2.5,1.08],[3.3,1],[4.4,1.02],[5.1,1.5],[6.2,1.56]])} x={track(t,[[0,400],[4.4,400],[5.1,432],[6.2,434]])} y={track(t,[[0,225],[1.5,214],[3.3,225],[4.4,220],[5.1,152],[6.2,148]])}>
    <Room t={t} warm={1} dim={.55}/><Glow x={CAMP} y={300} r={330} t={t} color="#ffb04a" k={.8}/>
    <C who="inkthief" act={poses(t,[[0,'think'],[.4,'surprised'],[1.6,'reach'],[SAG,'scared'],[HOLD+.4,'surprised'],[4.5,'sad'],[5.2,'reach']])} x={X-(t>SAG&&t<3.8?20*e(SAG,.4):0)} y={G+4} size={T} right t={t} open={[.6+.4*sin(t*4),.3]} aura={.9} glow="#ffd98a" hop={18*arc(.4,.4)}/>
    <Camp x={CAMP} y={G+16} s={.5} t={t}/>
    <Me x={word[0]} y={word[1]} size={size} t={t} r={tilt} ring={1}/>
    {go<1&&go>0&&seq(7).map(i=><Star key={i} x={mix(X,word[0],i/7)} y={mix(240,word[1],i/7)+16*sin(i*2)} s={20*sin(PI*clamp(k(.4+i*.1,.7)))} fill={i%2?'#ffe14d':'#fff'}/>)}
    <Pals t={t} on={{
      waveelephant:{act:poses(t,[[0,'peek'],[.9,'surprised'],[1.75,'point'],[SAG+.1,'surprised'],[2.85,'lift'],[4.2,'think']]),dx:34-206*rush,dy:20*rush,hop:rush>0&&rush<1?14*abs(sin(t*12)):0},
      ironmonkey:{act:poses(t,[[0,'point'],[1.1,'reach'],[1.8,'surprised'],[SAG+.05,'dash'],[2.95,'push'],[4.15,'ponder'],[5,'point']]),dx:-10-46*rush,hop:t>2.6&&t<2.95?20:0},
      yang:{act:poses(t,[[0,'point'],[1.2,'jump'],[1.75,'point'],[SAG,'surprised'],[2.9,'lift'],[4.1,'happy'],[4.5,'point']]),dx:-46*rush,hop:t>1.2&&t<1.75?60*arc(1.2,.55):t>4.4?10*abs(sin(t*6)):0},
      firewolf:{act:poses(t,[[0,'know'],[1.5,'point'],[SAG+.1,'surprised'],[3.6,'happy'],[4.4,'point']]),hop:20*arc(SAG+.1,.3)+(t>3.6&&t<4.3?16*abs(sin(t*9)):0),dx:12},
      swiftdeer:{act:poses(t,[[0,'surprised'],[1.3,'point'],[SAG+.2,'scared'],[3.7,'ponder']]),dx:4}}}/>
    {/* 空空的那個位子：慢慢亮、慢慢暗 */}
    {near>0&&<><Rays x={hole[0]} y={hole[1]} t={t} k={.16*near} n={10}/>{seq(3).map(i=>{const u=(t*.45+i/3)%1;return <circle key={i} cx={hole[0]} cy={hole[1]} r={34+56*u} fill="none" stroke="#fff6b0" strokeWidth={6*(1-u)+1} opacity={near*sin(PI*u)}/>})}<Mark x={hole[0]+66} y={hole[1]+20} s={.9*over(k(5.1,.25))} ask r={8+8*sin(t*4)}/></>}
    {t>HOLD+.3&&t<4.2&&seq(4).map(i=>{const u=(t*1.4+i/4)%1;return <Tear key={i} x={[470,520,610,650][i]+18*(i%2?1:-1)*u} y={200-46*sin(PI*u)+50*u} s={.9}/>})}
  </Cam>
}

// ── 九、一起找那一點 ─────────────────────────────────
/** 翻出來的木箱 */
const Crate=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r}><g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M-78 -98H78L70 0H-70Z" fill="#b97a48"/><path d="M-76 -66H76M-73 -34H73" strokeWidth="5"/><rect x="-86" y="-108" width="172" height="20" rx="7" fill="#d99a5c"/></g></At>
const Button=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r}><circle r="26" fill="#ff8ab0" stroke={ink} strokeWidth="6"/><circle r="17" fill="none" stroke="#d9527f" strokeWidth="4"/>{[[-6,-6],[6,-6],[-6,6],[6,6]].map(([a,b],i)=><circle key={i} cx={a} cy={b} r="3.6" fill={ink}/>)}</At>
const Bean=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r}><path d="M-26 -6Q-24 -26 0 -22Q28 -20 28 2Q26 24 6 20Q2 8 -8 12Q-28 16 -26 -6Z" fill="#c23b3b" stroke={ink} strokeWidth="6" strokeLinejoin="round"/><path d="M-12 -10Q0 -16 12 -9" fill="none" stroke="#ff9a8a" strokeWidth="5" strokeLinecap="round"/></At>
function Look({t}:P){
  const {k,ease:e,arc,span}=timing(t),X=NEST+10,hole=holeAt(WORD[0],WORD[1],WORD_SIZE),FIND=[1.35,2.75,4.15]
  // 三次：找到 → 丟進空位 → 不對，掉出來
  const put=(i:number,from:Point,fall:Point):Point=>{const a=k(FIND[i]+.12,.42),b=k(FIND[i]+.92,.5);return b>0?toss(hole,fall,b,40):a>0?toss(from,hole,a,60):from}
  const wrong=FIND.reduce((a,f)=>a+span(f+.54,f+.95,.08),0),no=FIND.reduce((a,f)=>a+arc(f+.6,.4),0)
  const mk=e(.05,.4),hx=146,swing=9*sin(t*3.2),my=mix(-120,330,over(mk))*(1-e(1.9,.35))+(-160)*e(1.9,.35),bean=put(0,[hx+26,300],[250,G+20])
  const da=t*4.4,dfront=sin(da)>0,dstop=t>=2.55&&t<4,dx=dstop?610:470+300*cos(da),dy=dstop?G+10:356+50*sin(da),bug=put(1,[540,250],[620,G+26]),crawl=e(3.95,1.2)
  const suck=span(.5,3.9,.3),EX=690,btn=put(2,[EX-150,214],[330,G+24]),deer=<C who="swiftdeer" act={dstop?poses(t,[[2.55,'reach'],[2.9,'happy'],[3.6,'surprised']]):still((t*3.2)%1<.5?'dash':'leap')} x={dx} y={dy} size={mix(230,300,clamp((dy-300)/110))} t={t} right={!dstop&&sin(da)>0} hop={dstop?20*arc(2.9,.35):20*abs(sin(t*9))}/>
  return <Cam z={track(t,[[0,1],[1.2,1.03],[4.9,1.03],[5.5,1.12],[6.2,1.14]])} x={track(t,[[0,400],[4.9,400],[5.5,392]])} y={track(t,[[0,225],[4.9,225],[5.5,212]])}>
    <Room t={t} warm={1} dim={.42}/><Glow x={CAMP} y={300} r={300} t={t} color="#ffb04a" k={.7}/>
    {!dfront&&!dstop&&t<5&&deer}
    {/* 大浪象：什麼都吸進鼻子 */}
    <C who="waveelephant" act={poses(t,[[0,'blast'],[3.45,'inhale'],[4,'surprised'],[4.75,'happy'],[5.1,'think'],[5.6,'tired']])} x={EX} y={378} size={335} t={t} hop={26*arc(4.0,.3)} squash={-.06*span(3.45,4,.15)} r={suck>0?2*sin(t*20)*suck:0}/>
    {suck>0&&t<3.5&&seq(8).map(i=>{const u=(t*.95+i*.137)%1,a:Point=[300+i*53%230,250+i*97%190],p=lerp(a,[EX-.41*335,378-.45*335],u*u),c=STOLEN[(i*5)%40];return <g key={i} opacity={suck}>{i%5===4?<Art name="prop:pillow" x={p[0]} y={p[1]} size={90*(1-.7*u)} r={u*300}/>:<Tile char={c} x={p[0]} y={p[1]} size={62*(1-.75*u*u)} r={u*360}/>}</g>})}
    <C who="inkthief" act={poses(t,[[0,'reach'],[FIND[0]+.2,'happy'],[FIND[0]+1,'surprised'],[2.6,'reach'],[FIND[1]+.2,'happy'],[FIND[1]+1,'surprised'],[4.0,'reach'],[FIND[2]+.2,'happy'],[FIND[2]+.95,'sad']])} x={X} y={G+4} size={T-14} right t={t} open={1} aura={.8} glow="#ffd98a" hop={FIND.reduce((a,f)=>a+(t>f+.2&&t<f+.9?22*abs(sin(t*10)):0),0)} r={3*sin(t*3)}/>
    <Camp x={CAMP} y={G+14} s={.42} t={t}/>
    <Me x={WORD[0]} y={WORD[1]} size={WORD_SIZE} t={t} r={2*sin(t*2)+7*sin(t*34)*no} ring={1-.7*wrong}/>
    {/* 楊捷睿翻箱子，火牙狼舉著火照 */}
    <Crate x={560} y={G+34} s={.95} r={3*sin(t*16)*(t<5?1:0)}/>
    {t<5&&seq(5).map(i=>{const u=(t*1.15+i*.2)%1,p=toss([560,320],[440+i*62,G+30],u,170+i%3*40);return <g key={i}>{i%2?<Art name={i===1?'prop:sock':'prop:fish-bone'} x={p[0]} y={p[1]} size={54} r={u*400}/>:<Tile char={'水飯紅'[i>>1]} x={p[0]} y={p[1]} size={50} r={u*400}/>}</g>})}
    <C who="firewolf" act={poses(t,[[0,'torch'],[1.5,'surprised'],[2.0,'sniff'],[2.7,'torch'],[3.5,'surprised'],[4.05,'torch'],[4.6,'happy'],[5.1,'ponder']])} x={738} y={G+42} size={235} t={t} hop={14*abs(sin(t*5))*(t<5?1:0)}/>
    {/* 楊捷睿整個人栽進箱子，只露出頭 */}
    <C who="yang" act={poses(t,[[0,'duck'],[.7,'surprised'],[1.2,'duck'],[2.2,'happy'],[2.75,'duck'],[4.3,'happy'],[5.05,'tired']])} x={500} y={G+44} size={200} t={t} hop={26*abs(sin(t*4))*(t<5?1:0)} right={t%2<1}/>
    {/* 鐵手猴倒掛下來 */}
    {t<2.35&&<g transform={`rotate(${swing} ${hx} -160)`}><path d={`M${hx} -200V${my-250}`} stroke="#a8706c" strokeWidth="8"/><C who="ironmonkey" act={still('hang')} x={hx} y={my+24} size={325} t={t} shadow={false}/></g>}{t>=2.35&&<C who="ironmonkey" act={poses(t,[[2.35,'jump'],[2.7,'listen'],[3.5,'reach'],[4.4,'happy'],[5.1,'think']])} x={92} y={G+36} size={270} right t={t} hop={260*(1-k(2.35,.32)**2)}/>}
    {dfront&&!dstop&&t<5&&deer}{dstop&&deer}{t>=5&&<C who="swiftdeer" act={poses(t,[[5,'brake'],[5.4,'tired']])} x={744} y={G+30} size={280} t={t}/>}
    {t>1.05&&t<2.75&&<Bean x={bean[0]} y={bean[1]-bounce(t-FIND[0]-1.42,26)} s={1.15*over(k(1.05,.2))} r={k(FIND[0]+.12,.42)*360+k(FIND[0]+.92,.5)*300}/>}
    {t>2.6&&<g><Art name="prop:caterpillar" x={bug[0]+170*crawl} y={bug[1]-bounce(t-FIND[1]-1.42,18)-5*abs(sin(t*8))} size={86*over(k(2.6,.2))} r={k(FIND[1]+.92,.5)*360+7*sin(t*12)}/></g>}
    {t>4&&<Button x={btn[0]} y={btn[1]-bounce(t-FIND[2]-1.42,30)} s={1.15*over(k(4,.2))} r={k(FIND[2]+.12,.42)*360-500*k(FIND[2]+.92,.5)}/>}
    <Pop x={EX-150} y={214} k={k(4.02,.4)}/>{FIND.map((f,i)=><g key={i}><Pop x={hole[0]} y={hole[1]} k={k(f+.54,.3)} color="#fff"/><Mark x={hole[0]+62} y={hole[1]+16} s={.95*span(f+.62,f+1.1,.1)} ask r={12*sin(t*16)}/></g>)}
  </Cam>
}

// ── 十、他是＿ ───────────────────────────────────────
function NameFind({t:real,power}:P){
  const t=stop(real,HIT+.07,.14),{k,ease:e,arc,span}=timing(t),MX=590,punch=k(1,HIT-1),hub:Point=[WORD[0]-46,WORD[1]+6],into=e(2.05,.42),OFF=6.5
  const FR=2+Math.round(2*power),x=track(t,[[0,NEST+24],[2.7,NEST+24],[3.05,120],[3.55,120],[3.95,586],[4.95,586],[5.15,586]]),lap=k(5.05,1.35),a=PI+lap*PI*2*FR,circ=t>=5.05&&t<6.4
  const X=circ?430+(300-70*(1-lap))*cos(a):t>=6.4?mix(200,NEST+24,k(6.4,.3)):x,yy=circ?378-34*sin(a):G+4,rush=circ||t>2.7&&t<3.05||t>3.55&&t<3.95
  const act=poses(t,[[0,'think'],[1.6,'surprised'],[2.5,'happy'],[2.75,'dash'],[3.05,'grab'],[3.55,'dash'],[3.95,'reach'],[4.55,'surprised'],[5.05,'dash'],[6.4,'surprised'],[OFF,'dizzy'],[7.3,'sad']])
  const right=circ?sin(a)>0:t<2.75||t>=3.55&&t<6.5||t>=6.5,stuck=t>=2.45&&t<OFF,drop=k(OFF,.45),chest:Point=[X+(right?6:-6),yy-.36*T-(act.pose==='happy'?20*abs(sin(t*9)):0)]
  const word:Point=t<2.05?WORD:into<1?toss(WORD,chest,into,30):stuck?chest:toss([NEST+30,230],WORD,drop,60),ws=t<2.05?WORD_SIZE:into<1?mix(WORD_SIZE,98,into):stuck?98:mix(98,WORD_SIZE,drop)
  const ear=span(4.05,4.95,.12),scarf=k(4.2,.55),EX=712,thief=<C who="inkthief" act={act} x={X} y={yy} size={T*(circ?mix(.86,1,clamp((yy-344)/68)):1)} right={right} t={t} open={act.pose==='grab'||act.pose==='reach'?[.5+.5*sin(t*20),.2]:1} hop={(act.pose==='happy'?20*abs(sin(t*9)):0)+(rush?16*abs(sin(t*16)):0)+26*arc(6.4,.25)} aura={.8} glow="#ffd98a" r={act.pose==='dizzy'?8*sin(t*9):act.pose==='grab'?6*sin(t*22):0} squash={rush?-.06:0}/>
  return <g transform={shake(t,HIT,.2+.6*power)}><Cam z={track(t,[[0,1],[.9,1.05],[1.6,1.08],[2.6,1],[3.1,1.14],[3.5,1.14],[4,1.16],[4.9,1.16],[5.2,1],[8,1]])} x={track(t,[[0,420],[2.6,400],[3.1,300],[3.5,300],[4,520],[4.9,520],[5.2,400]])} y={225}>
    <Room t={t} warm={1} dim={.42}/><Glow x={CAMP} y={300} r={300} t={t} color="#ffb04a" k={.7}/><Speed t={t} k={.5*span(5.1,6.35,.15)}/>
    {circ&&sin(a)>0&&thief}
    <C who="waveelephant" act={poses(t,[[0,'surprised'],[1.7,'happy'],[2.8,'think'],[4.05,'giggle'],[5.1,'surprised'],[6.7,'laugh']])} x={EX} y={378} size={325} t={t} r={ear>0?5*sin(t*16)*ear:0}/>
    <C who="firewolf" act={poses(t,[[0,'point'],[1.6,'surprised'],[2.2,'happy'],[3.1,'surprised'],[5.1,'point'],[5.7,'dizzy'],[6.8,'think']])} x={780} y={G-8} size={300} t={t} hop={t>2.2&&t<2.9?18*abs(sin(t*9)):0}/>
    <C who="yang" act={poses(t,[[0,'point'],[1.55,'surprised'],[2.2,'jump'],[2.8,'surprised'],[4.1,'happy'],[5.1,'surprised'],[5.8,'dizzy'],[6.9,'tired']])} x={766} y={G+38} size={195} t={t} hop={t>2.2&&t<2.8?40*abs(sin(t*8)):0}/>
    {/* 翻枕頭：枕頭和字到處飛 */}
    {t>3&&t<4.7&&seq(5+Math.round(7*power)).map(i=>{const u=k(3.08+i*.07,.85),p=toss([130,350],[70+i*83%560,G+30],u,150+i%4*50);return u>0&&u<1&&<g key={i}>{i%3?<path d="M-22 6Q-8 -20 24 -9Q8 18 -22 6ZM-22 6L10 -4" transform={`translate(${p[0]} ${p[1]}) rotate(${u*400+i*50})`} fill="#fff" stroke="#c9b8e0" strokeWidth="4"/>:<Art name="prop:pillow" x={p[0]} y={p[1]} size={96} r={u*360*(i%2?1:-1)}/>}</g>})}
    {!circ&&thief}
    {/* 從大浪象耳朵裡拉出一條長長的圍巾 */}
    {ear>0&&(()=>{const from:Point=[EX+54,214],to:Point=[X+130-30*sin(t*18)*(1-scarf),mix(250,300,scarf)],len=mix(.1,1,scarf);return <g opacity={ear}><path d={`M${from[0]} ${from[1]}Q${mix(from[0],to[0],.5)} ${mix(170,360,len*.5)} ${to[0]} ${to[1]}q-14 40 ${-10-30*len} ${90*len}`} fill="none" stroke={ink} strokeWidth="34" strokeLinecap="round"/><path d={`M${from[0]} ${from[1]}Q${mix(from[0],to[0],.5)} ${mix(170,360,len*.5)} ${to[0]} ${to[1]}q-14 40 ${-10-30*len} ${90*len}`} fill="none" stroke="#ff6f91" strokeWidth="24" strokeLinecap="round"/><path d={`M${from[0]} ${from[1]}Q${mix(from[0],to[0],.5)} ${mix(170,360,len*.5)} ${to[0]} ${to[1]}q-14 40 ${-10-30*len} ${90*len}`} fill="none" stroke="#ffe14d" strokeWidth="24" strokeDasharray="16 22"/></g>})()}
    <C who="ironmonkey" act={poses(real,[[0,'charge'],[1,'punch'],[1.9,'happy'],[2.9,'surprised'],[5.1,'surprised'],[5.6,'dizzy'],[6.9,'ponder']])} x={track(t,[[0,MX],[1,MX],[1.45,MX-40],[1.95,MX-10],[3.35,MX-10],[3.75,392],[6.5,410],[7.1,560],[8,560]])} y={G+14} size={M} t={t} hop={(real>1&&t<1.9?80*arc(1,.9):0)+(t>1.9&&t<2.8?24*abs(sin(t*9)):0)} squash={real<1?.08*k(.4,.5):0} r={real<1?4*sin(real*36)*k(.3,.6):0}/>
    {circ&&sin(a)<=0&&thief}
    {/* 鐵拳帶著提手旁，打到字的左邊：變成「找」 */}
    {real<1&&<Tile char="找" x={mix(430,MX-120,e(.3,.55))} y={mix(330,286,e(.3,.55))} size={mix(190,150,e(.3,.55))} hide="body" color="#ff6a2b" bare r={4*sin(t*20)}/>}
    {real>=1&&t<1.9&&(()=>{const p=t<HIT?lerp([MX-100,270],[hub[0]+34,hub[1]],punch**1.4):lerp([hub[0]+34,hub[1]],[MX-90,260],e(HIT+.05,.3));return <Fist x={p[0]} y={p[1]} size={(150+80*power)*(t<HIT?.7+.3*punch:1-.3*e(HIT+.05,.3))} speed={t<HIT?punch:0}/>})()}{real>=1&&t<HIT&&<Tile char="找" x={mix(MX-130,WORD[0],punch**1.4)} y={mix(280,WORD[1],punch**1.4)} size={mix(150,WORD_SIZE,punch)} hide="body" color="#ff6a2b" bare/>}
    <Impact x={hub[0]} y={hub[1]} k={k(HIT,.36)} power={.15+power*.75}/>
    {t<HIT?<Me x={WORD[0]} y={WORD[1]} size={WORD_SIZE} t={t} r={2*sin(t*2)}/>:t<OFF+.12?<><Glow x={word[0]} y={word[1]} r={ws*.6} t={t}/><Tile char="找" x={word[0]} y={word[1]} size={ws*(1+.25*arc(HIT,.3))} hot="rad" color="#ff6a2b" bare r={stuck?6*sin(t*20):5*sin(t*4)}/></>:<Me x={word[0]} y={word[1]} size={ws} t={t} r={-360*(1-drop)}/>}
    <Pop x={chest[0]} y={chest[1]} k={k(2.47,.35)}/><Pop x={NEST+30} y={230} k={k(OFF,.4)}/>
    {rush&&seq(3).map(i=><Dust key={i} x={X+(right?-60:60)-i*18} y={yy} k={(t*2.8+i/3)%1} s={.7} color="#ffe9c9"/>)}{t>OFF&&t<7.3&&seq(4).map(i=><Star key={i} x={X+cos(t*6+i*1.6)*76} y={204+sin(t*6+i*1.6)*17} s={16} fill="#ffe14d"/>)}
  </Cam></g>
}
/** 整套故事的最高點：他自己寫下最後一點，光慢慢亮起來，字回到身上，他拿下面具 */
const MASK_OFF=4.35
function NameMe({t:real,power}:P){
  const t=stop(real,HIT+.07,.2),{k,ease:e,arc,span}=timing(t),X=NEST+24,S=T,hole=holeAt(WORD[0],WORD[1],WORD_SIZE),light=e(HIT+.05,1.5),SHOW=6.02
  // 他跳起來往上一筆：筆尖從地上揮到右上角
  const leap=(t<1.95?92*sin(PI*k(.78,1.17)):0),swing=t<.8?10*e(.15,.5):mix(10,-66,k(.82,HIT-.82)**1.3)+66*e(1.65,.35),bx=mix(X-26,X+66,e(.7,.7)),an=swing*PI/180,tip:Point=[bx+(.372*S*cos(an)-.02*S*sin(an)),G+4-leap+(.372*S*sin(an)+.02*S*cos(an))-14]
  // 那一點繞過字的右邊往上飛，不要跟字疊在一起
  const go=k(1.0,HIT-1.0),fly=(u:number):Point=>lerp(lerp(tip,[545,232],u),lerp([545,232],hole,u),u),dot=t<1?tip:fly(go**1.25),home=e(2.75,.72),float=26*e(3.2,.6)*(1-e(5.95,.25))+5*sin(t*2.6)*e(3.2,.6)*(1-e(5.9,.3))
  const FX=mix(X+34,272,e(2.2,1.4)),chest:Point=[FX+4,G+4-float-.45*S],word=home>0?toss(WORD,chest,home,46):WORD,ws=mix(WORD_SIZE*(1+(.08+.22*power)*arc(HIT,.5)),92,home),off=e(MASK_OFF,1.0),joy=t>=SHOW,lift=joy?44*abs(sin((t-SHOW)*5.6)):0
  const act=poses(t,[[0,'write'],[1.75,'surprised'],[2.4,'reach'],[2.95,'surprised'],[3.55,'idle']]),free=t>=3.95&&!joy,shut=span(5.38,5.52,.05)+span(5.68,5.82,.05)
  const maskFly=k(SHOW,1.15),maskP=toss([FX+.24*S,G-.52*S],[704,236],maskFly,190)
  return <g transform={shake(t,HIT,.1+.25*power)}><Cam z={track(t,[[0,1.04],[.9,1.02],[1.5,1.12],[2.6,1.02],[3.4,1.12],[4.3,1.86],[5.85,1.96],[6.3,1.04],[8,1]])} x={track(t,[[0,360],[1.5,390],[2.6,400],[3.4,340],[4.3,FX-6],[5.85,FX-6],[6.3,400]])} y={track(t,[[0,228],[1.5,206],[2.6,220],[3.4,226],[4.3,196],[5.85,194],[6.3,222]])}>
    <Room t={t} warm={1} light={light} dim={mix(.42,.8,light)}/>
    <Rays x={mix(hole[0],FX,home)} y={mix(hole[1],G-.5*S,home)} t={t} k={light*(.8+.35*power)*(free?.8:1)} color="#fffbe0" n={14}/>
    <Glow x={mix(hole[0],FX,home)} y={mix(hole[1],G-.5*S,home)} r={(170+130*power)*e(HIT,.9)+90} t={t} color="#fff3b0"/>
    {[0,.28,.6].map(d=><Ring key={d} x={hole[0]} y={hole[1]} k={k(HIT+d,1.25)} reach={330+430*power} color="#fff8d8"/>)}
    <Camp x={mix(CAMP,430,light)} y={G+14} s={.42*(1-.3*light)} t={t}/>
    <Pals t={t} on={{
      waveelephant:{act:poses(t,[[0,'surprised'],[1.6,'point'],[2.3,'surprised'],[SHOW+.1,'happy'],[6.9,'laugh']]),hop:t>SHOW+.1?26*abs(sin((t-6.1)*6)):0},
      ironmonkey:{act:poses(t,[[0,'think'],[1.1,'surprised'],[SHOW+.02,'jump'],[7,'hug']]),hop:t>SHOW?46*abs(sin((t-6)*5.2+.6)):16*arc(HIT,.4)},
      firewolf:{act:poses(t,[[0,'point'],[1.1,'surprised'],[SHOW+.16,'happy'],[7.1,'know']]),hop:t>6.18?34*abs(sin((t-6.1)*5.7+1.2)):0},
      swiftdeer:{act:poses(t,[[0,'ponder'],[1.2,'surprised'],[SHOW+.08,'jump'],[6.95,'show']]),hop:t>6.1&&t<6.95?50*abs(sin((t-6.1)*5)):0},
      yang:{act:poses(t,[[0,'drool'],[HIT,'surprised'],[SHOW+.05,'jump'],[7,'hug']]),hop:t>6.05?40*abs(sin((t-6)*6.4)):0}}}/>
    <Ring x={FX} y={220} k={k(SHOW,.8)} reach={300+160*power}/>
    {t<3.95&&<C who="inkthief" act={act} x={act.pose==='write'?bx:FX} y={G+4} size={S} right t={t} open={act.pose==='write'?0:1} hop={act.pose==='write'?leap:float+24*arc(1.75,.3)} r={act.pose==='write'?swing:0} aura={1} glow="#ffe9a0" squash={.1*e(.45,.3)*(t<.8?1:0)}/>}
    {free&&<Free x={FX} y={G+4} size={S} t={t} hop={float} mask={off} shut={shut} r={off>=1?5*sin((t-5.35)*3.2):-2*e(3.95,.4)}/>}
    {joy&&<C who="inkthief" act={{pose:'show',since:t-SHOW}} x={FX} y={G+4} size={S*1.06} t={t} open={1} hop={lift} squash={-.12*arc(SHOW,.3)} r={4*sin(t*6)}/>}
    {/* 飛過去的那一點，後面拖著一道金色的墨 */}
    {go>0&&t<2&&<path d={swipe(seq(12).map(i=>{const p=fly(go**1.25*(i/11));return {x:p[0],y:p[1]}}),20+22*power,true)} fill="#ffe27a" stroke="#ff9a1f" strokeWidth="3" opacity={1-k(HIT,.45)}/>}
    {home<1&&<Me x={word[0]} y={word[1]} size={ws} t={t} full={t>=HIT} r={(t<HIT?2*sin(t*2):4*sin(t*2.4)*(1-home))} ring={1} glow={1-home}/>}
    {t<HIT&&<><Glow x={dot[0]} y={dot[1]} r={46+30*power*k(.2,.8)} t={t} color="#ffe27a"/><Dot x={dot[0]} y={dot[1]} size={mix(260,WORD_SIZE,go**3)*over(k(.05,.3))} r={-200*(1-go)*go} color="#f0364f"/></>}{t>=HIT&&t<2.7&&<g opacity={1-e(2.1,.5)}><Dot x={hole[0]} y={hole[1]} size={WORD_SIZE*(1+(.08+.22*power)*arc(HIT,.5))*1.06} color="#f0364f"/></g>}
    {home>=.8&&t<6.05&&<><Glow x={chest[0]} y={chest[1]} r={110*e(3.3,.3)} t={t} color="#fff3b0" k={.8*(1-e(3.8,.5))}/><g opacity={(1-e(3.62,.33))*e(3.3,.15)}><Tile char="我" x={chest[0]} y={chest[1]} size={92} hot={seq(7)} color="#ff9a1f" bare/></g></>}
    {t>=HIT&&t<4.2&&<Stars x={mix(WORD[0],FX,home)} y={mix(WORD[1],250,home)} t={t} n={Math.round(8+7*power)} rx={128} ry={140} s={26*e(HIT+.1,.3)*(1-e(3.8,.4))}/>}
    {free&&off>=1&&seq(3).map(i=><Star key={i} x={FX+[-96,84,64][i]} y={[128,150,238][i]} s={13*abs(sin(t*2.2+i))} fill={i%2?'#fff':'#ffe14d'} r={t*40}/>)}
    {joy&&<><At x={maskP[0]} y={maskP[1]-(maskFly>=1?26*abs(sin((t-6.1)*6)):0)} s={1.35} r={maskFly<1?-720*maskFly:8*sin(t*6)}><path d="M-38 -6Q-18 -18 0 -8Q18 -18 38 -6Q34 22 14 20Q4 18 0 6Q-4 18 -14 20Q-34 22 -38 -6Z" fill="#fff4f8" stroke="#1a1238" strokeWidth="5" strokeLinejoin="round"/>{sides.map(d=><path key={d} d={`M${d*8} 4Q${d*18} -5 ${d*28} -1Q${d*20} 9 ${d*8} 4Z`} fill="#3a2440"/>)}</At>
      <Stars x={FX} y={200} t={t} n={12} rx={200} ry={150} s={28}/><Hearts x={420} y={230} t={t} n={6+Math.round(4*power)} w={620} h={190}/></>}
  </Cam></g>
}

// ── 十一、把字都送回去 ───────────────────────────────
/** 長翅膀的字 */
const Bird=({c,x,y,s,t,r=0}:{c:string;x:number;y:number;s:number;t:number;r?:number})=>s<=.03?null:<At x={x} y={y} s={s} r={r}>{sides.map(d=><At key={d} x={d*30} y={-6} w={d} r={d*(26*sin(t*15)-12)}><path d="M0 14Q14 -34 62 -46Q58 -30 76 -30Q68 -14 80 -8Q46 22 0 14Z" fill="#fff" stroke="#8a6ad0" strokeWidth="5" strokeLinejoin="round"/></At>)}<Tile char={c} x={0} y={0} size={74} hot={c==='火'?seq(4):[]}/></At>
const LAMPX=[96,330,664],FLOCK='火燈飯跑抱泡路海河手毛山月花水門日星'.split('')
/** 每隻鳥飛進哪一扇窗 */
const HOLES=FLOCK.map((_,i)=>windowAt((i*5+1)%6,(i*3)%4))
function GiveBack({t}:P){
  const {k,ease:e,arc}=timing(t),up=1320*k(1.42,.95)**1.7,drop=640*(1-e(2.5,.75)),down=e(3.7,1.4),LAND=5.1,fly=t>=1.42&&t<LAND
  const dive=(i:number)=>3.12+i*.115,hit=(i:number)=>dive(i)+.42,X=track(t,[[0,272],[.35,272],[1.4,330],[2.4,400],[3.7,400],[LAND,225]]),Yy=t<1.42?G+4:track(t,[[1.42,G+4],[2.1,330],[3.7,322],[LAND,G+4]])+(fly?12*sin(t*4)*(1-down):0)
  const lit=(x:number,y:number)=>{const i=HOLES.findIndex(h=>abs(h[0]-x)<3&&abs(h[1]-y)<3);return i>=0?e(hit(i),.18):e(4.7+x/2200,.35)}
  const ang=(i:number)=>i*PI*2/9+(i<9?0:.35)+t*1.5,swirl=(i:number):Point=>{const a=ang(i),far=i<9?1:1.36;return [400+292*far*cos(a),222+168*far*sin(a)]},bag:Point=[430,340]
  const pal=(at:number)=>e(at,.5),ride=(t<2.45?up:0)
  const flock=(back:boolean)=>FLOCK.map((c,i)=>{const from=.74+i*.045,u=k(from,.62),d=k(dive(i),.42);if(u<=0||d>=1||back!==(u>=1&&sin(ang(i))<.25))return null;const s=swirl(i),b=u<1?toss(bag,s,u*u*(3-2*u),60):s,p=d>0?toss(b,HOLES[i],d*d,30):b;return <Bird key={i} c={c} x={p[0]} y={p[1]} s={(.4+.6*u)*(1-.62*d)*(i<9?1:.84)} t={t+i*.13} r={8*sin(t*5+i)}/>})
  return <Cam z={track(t,[[0,1],[1.3,1.08],[2,.94],[3.2,1],[6.2,1]])} x={400} y={track(t,[[0,222],[1.3,232],[2,225]])}>
    <Town t={t} drop={drop} lit={lit} lamps={LAMPX.map((x,i)=>[x,e(4.55+i*.22,.25)] as [number,number])}/>
    {up<1300&&<g transform={`translate(0 ${up})`}><Room t={t} warm={1} light={1} rows={4} dim={.85} gone={i=>t>.85+(i*7%18)*.03}/><path d="M-900 -760H1700" stroke="#8a4a30" strokeWidth="40"/>
      <Rays x={400} y={230} t={t} k={.7*(1-k(1.4,.6))} color="#fffbe0"/><Camp x={430} y={G+14} s={.3} t={t}/>
      <Pals t={t} on={{waveelephant:{act:poses(t,[[0,'laugh'],[.9,'surprised'],[1.5,'wave']]),hop:14*abs(sin(t*6))},ironmonkey:{act:poses(t,[[0,'hug'],[1,'point']]),hop:20*abs(sin(t*7+1))},firewolf:{act:poses(t,[[0,'know'],[1.1,'happy']]),hop:24*abs(sin(t*6.5+2))},swiftdeer:{act:poses(t,[[0,'show'],[.95,'surprised'],[1.4,'jump']]),hop:20*abs(sin(t*6+.5))}}}/></g>}
    {/* 布袋打開：字像鳥一樣飛出來 */}
    {t<2.4&&<g transform={`translate(0 ${ride})`}><At x={bag[0]} y={G+16} s={over(k(.18,.32))} h={1+.14*arc(.62,.3)} w={1-.08*arc(.62,.3)}><image href={`/props/${t<.72?'sack':'sack-empty'}.png`} x="-105" y="-200" width="210" height="210"/></At><Glow x={bag[0]} y={bag[1]} r={150*e(.7,.2)} t={t}/><Rays x={bag[0]} y={bag[1]} t={t} k={.35*e(.7,.2)}/></g>}
    {HOLES.map(([x,y],i)=><g key={i}><Pop x={x} y={y} k={k(hit(i),.34)}/></g>)}{LAMPX.map((x,i)=><Pop key={i} x={x+30} y={122} k={k(4.6+i*.22,.36)}/>)}
    {flock(true)}
    {t<1.42?<Free x={X} y={G+4} size={T} right t={t} hop={26*arc(1.02,.4)} hand={[mix(X+90,bag[0]-34,e(.3,.3)),mix(300,274-70*e(.68,.18),e(.3,.3))]} handR={50} open={t<.7?.1:1} shut={t>.75&&t<1.3?1:0} r={-4*e(.3,.3)}/>
      :<C who="inkthief" act={{pose:'show',since:t-1.42}} x={X} y={Yy} size={T*(fly?1.05:1)} t={t} open={1} shadow={!fly} r={t<LAND?9*sin(t*2.6):3*sin(t*6)} squash={.2*arc(LAND,.26)} hop={t>LAND?26*abs(sin((t-LAND)*7)):0}/>}
    {flock(false)}
    {/* 楊捷睿抓著一個字一起飛 */}
    {t>1.5&&t<4.9&&(()=>{const y=t<2.4?mix(560,250,e(1.6,.7)):track(t,[[2.4,250],[3.9,262],[4.9,420]]),x=track(t,[[1.5,600],[2.6,646],[4.9,540]])+16*sin(t*3);return <><Bird c="跳" x={x-6} y={y-150} s={1.15} t={t}/><C who="yang" act={still(t<3.4?'lift':'jump')} x={x} y={y+72} size={210} t={t} shadow={false} r={12*sin(t*3.4)}/></>})()}
    {t>4.5&&<Pals t={t} on={{waveelephant:{act:poses(t,[[4.5,'dash'],[5.4,'happy']]),dx:340*(1-pal(4.8)),hop:14*abs(sin(t*11))},ironmonkey:{act:poses(t,[[4.5,'dash'],[5.25,'happy']]),dx:380*(1-pal(4.7)),hop:18*abs(sin(t*9+1))},swiftdeer:{act:poses(t,[[4.5,'dash'],[5.5,'point']]),dx:260*(1-pal(4.95)),hop:t<5.5?20*abs(sin(t*12)):0},firewolf:{act:poses(t,[[4.5,'dash'],[5.35,'surprised'],[5.8,'happy']]),dx:320*(1-pal(4.85)),hop:14*abs(sin(t*12+2))},yang:{act:poses(t,[[4.5,'jump'],[5.3,'happy']]),dx:18*(1-pal(4.9)),hop:t>4.9?22*abs(sin(t*8)):0,s:t>4.9?1:0}}}/>}
    {t>LAND-.05&&<Dust x={X} y={G+4} k={k(LAND,.55)} s={1.1} color="#cfc6ef"/>}{t>5.2&&<Stars x={225} y={230} t={t} n={6} rx={150} ry={120} s={20}/>}
  </Cam>
}

// ── 十二、一枝新的筆 ─────────────────────────────────
function Gift({t}:P){
  const {k,ease:e,arc,span}=timing(t),X=225,WX=track(t,[[0,560],[1.05,560],[1.6,462],[3.3,462],[4,560],[6.2,560]]),S=330,GIVE=2.05,TAKE=3.0,has=t>=TAKE,spin=span(3.85,4.75,.12),face=cos((t-3.85)*PI*2/.9),UP=5.0
  const act=poses(t,[[0,'happy'],[.35,'giggle'],[1.05,'walk'],[1.6,'kneel'],[3.35,'happy'],[4.3,'laugh'],[5.3,'point']]),palm:Point=[WX-.35*S,G+14-.375*S],reach=e(2.45,.45),RB=16
  const hop=(t>3.35&&t<3.85?24*abs(sin((t-3.35)*6.3)):0)+46*spin+(t>UP?30*abs(sin((t-UP)*6)):0)+30*arc(2.0,.35),hug:Point=[X+20,G+4-hop-.36*T],up=e(UP-.1,.3)
  // 筆：在火牙狼背後 → 手心 → 抱在懷裡 → 高高舉起來
  const from:Point=[palm[0],palm[1]],mid=has?lerp(from,hug,e(TAKE,.35)):from,high:Point=[X+122,G+4-hop-.58*T],c=lerp(mid,high,up),br=mix(has?mix(RB,34,e(TAKE,.35)):RB+5*sin(t*4),196,up),q=br*PI/180,tip:Point=[c[0]-118*sin(q),c[1]+118*cos(q)]
  const wave=(o:number)=>16*abs(sin(t*7+o))
  return <Cam z={track(t,[[0,1],[1.3,1.02],[2,1.17],[3.7,1.19],[4.2,1.06],[6.2,1.04]])} x={track(t,[[0,420],[1.3,400],[2,352],[3.7,346],[4.2,400]])} y={track(t,[[0,225],[2,246],[3.7,244],[4.2,222]])}>
    <Town t={t} lit={.95} lamps={LAMPX.map(x=>[x,1] as [number,number])}/>
    <Pals t={t} on={{
      waveelephant:{act:poses(t,[[0,'giggle'],[.8,'wait'],[1.7,'point'],[3.3,'happy'],[4.8,'laugh']]),hop:t<.8?wave(0)*.6:t>3.3?wave(0):0,dx:8},
      ironmonkey:{act:poses(t,[[0,'laugh'],[1.1,'smug'],[2.1,'point'],[3.2,'jump'],[4.5,'hug']]),hop:t<1.1?wave(1)*.7:t>3.2?wave(1)*1.8:0,dx:72},
      swiftdeer:{act:poses(t,[[0,'giggle'],[1.3,'help'],[2.4,'idle'],[3.4,'jump'],[4.9,'show']]),hop:t>3.4&&t<4.9?wave(2)*1.8:0},
      yang:{act:poses(t,[[0,'giggle'],[.7,'peek'],[1.75,'point'],[3.15,'jump'],[4.6,'happy']]),hop:t<.7?wave(3)*.7:t>3.15?wave(3)*1.8:0,dx:172}}}/>
    {t<1.62&&<><Brush x={WX+34-14*sin(t*10)} y={G-30} r={28+4*sin(t*14)} s={.95}/></>}
    <Rays x={mid[0]} y={mid[1]} t={t} k={.42*span(GIVE-.3,4,.35)} n={12}/><Glow x={c[0]} y={c[1]} r={130*over(k(1.62,.35))} t={t}/>
    <Ring x={palm[0]} y={palm[1]} k={k(1.68,.7)} reach={150}/>
    <C who="firewolf" act={act} x={WX} y={G+14} size={S} t={t} hop={t<1.05?wave(4)*.6:t<1.6?18*abs(sin(t*12)):t>3.35?wave(4)*1.4:0}/>
    {t<TAKE&&t>=1.62&&<Brush x={tip[0]} y={tip[1]} r={br} s={over(k(1.62,.3))} ribbon={1+.18*sin(t*7)}/>}
    <g transform={spin>0?`translate(${X} 0) scale(${(face<0?-1:1)*Math.max(.35,abs(face))} 1) translate(${-X} 0)`:undefined}>
      <Free x={X} y={G+4} size={T} right t={t} hop={hop} shut={has&&t<UP?1:arc(1.2,.2)>0?1:0} r={t<1.6?4*sin(t*4):has&&t<3.9?7*sin(t*5):0} squash={.1*arc(TAKE,.35)}
        hand={up>.5?[c[0],c[1]]:has?lerp([X+130,G-120],[hug[0]+4,hug[1]+6],e(TAKE,.3)):lerp([X+74,G-96],[palm[0]-4,palm[1]+8],reach)} handR={up>.5?20:has?-58:mix(120,64,reach)} open={has?.1:mix(.7,1,reach)}/>
      {has&&<Brush x={tip[0]} y={tip[1]} r={br} ribbon={1+.18*sin(t*7)}/>}{has&&up<=.5&&<InkHand x={hug[0]+34} y={hug[1]+18-14*sin(PI*clamp(k(TAKE,.3)))} s={T*.3} r={-72} open={.12}/>}{up>.5&&<InkHand x={c[0]-4} y={c[1]+26} s={T*.31} r={16} open={0}/>}
    </g>
    <Stars x={c[0]} y={c[1]} t={t} n={7} rx={84} ry={104} s={19*span(1.7,6.8,.3)}/>{has&&t<5.1&&<Hearts x={X} y={190} t={t} n={6} w={190} h={130}/>}
    {/* 舉起筆在半空一揮，留下一道亮亮的墨 */}
    {t>UP+.15&&(()=>{const u=k(UP+.15,.55);return <><path d={swipe(seq(14).map(i=>{const a=-PI*.95+PI*.9*u*i/13;return {x:430+150*cos(a),y:170+110*sin(a)}}),24,false)} fill="#7355dd" stroke="#fff" strokeWidth="4" opacity={1-.3*e(5.9,.3)}/><Star x={430+150*cos(-PI*.95+PI*.9*u)} y={170+110*sin(-PI*.95+PI*.9*u)} s={34} fill="#ffe14d" r={t*90}/></>})()}
  </Cam>
}

// ── 十三、他寫＿ ─────────────────────────────────────
/** 中線走到 u（0～1）的那一點，照長度算 */
function along(line:number[][],u:number):Point{
  const seg=line.slice(1).map((p,i)=>Math.hypot(p[0]-line[i][0],p[1]-line[i][1]));let left=seg.reduce((a,b)=>a+b,0)*u
  for(let i=0;i<seg.length;i++){if(left<=seg[i])return lerp(line[i] as Point,line[i+1] as Point,left/(seg[i]||1));left-=seg[i]}
  return line[line.length-1] as Point
}
/** 寫字的位置、大小；開始和寫完的時刻 */
const SPOT:Point=[408,164],BIG=250,PEN=.12,DONE=1.42
/**
 * 他用新筆在半空中照筆順寫 c。剛剛推進去的那個部件（寶蓋頭、草字頭、整個光）是紅的，其他是金的。
 * 寫完以後（t>DONE）只畫他自己：筆扛在旁邊；at、s 給那個字後來去哪裡、變多大（0 就不畫）
 */
function Writer({c,t,at,s=1,x=225,body=true}:{c:string;t:number;at?:Point;s?:number;x?:number;body?:boolean}){
  const id=useId(),data=useGlyph(c),n=data?.strokes.length??1,rad=data?.radStrokes?.length?data.radStrokes:seq(n),each=(DONE-PEN)/n,q=BIG*.86/1024,now=Math.min(n-1,Math.max(0,Math.floor((t-PEN)/each))),place=(p:Point):Point=>[SPOT[0]+(p[0]-512)*q,SPOT[1]-(p[1]-388)*q]
  const u=clamp((t-PEN-now*each)/(each*.78)),here=data?place(along(data.medians[now],u)):SPOT,next=data?.medians[now+1]?place(data.medians[now+1][0] as Point):here,gap=clamp((t-PEN-now*each-each*.78)/(each*.22))
  const rest:Point=[x+116,176],out=clamp((t-DONE)/.3),tip=lerp(lerp(here,next,gap),rest,out),a=mix(-122,-150,out)*PI/180,grip:Point=[tip[0]+112*sin(a),tip[1]-112*cos(a)],[px,py]=at??SPOT
  return <>
    {data&&s>.02&&<g transform={`translate(${px} ${py}) scale(${s}) translate(${-SPOT[0]} ${-SPOT[1]})`}><Glow x={SPOT[0]} y={SPOT[1]} r={BIG*.66} t={t} k={clamp(t*3)}/><g transform={`translate(${SPOT[0]} ${SPOT[1]}) scale(${q} ${-q}) translate(-512 -388)`} strokeLinejoin="round" strokeLinecap="round">
      {data.strokes.map((d,i)=>{const v=clamp((t-PEN-i*each)/(each*.78)),line=data.medians[i],len=line.slice(1).reduce((sum,p,j)=>sum+Math.hypot(p[0]-line[j][0],p[1]-line[j][1]),0)+90,col=rad.includes(i)?'#f0364f':'#ff9a1f'
        return v<=0?null:v>=1?<path key={i} d={d} fill={col} stroke="#fff" strokeWidth="46" paintOrder="stroke"/>:<g key={i}><clipPath id={id+i}><path d={d}/></clipPath><path d={'M'+line.map(p=>p.join(' ')).join('L')} clipPath={`url(#${id+i})`} fill="none" stroke={col} strokeWidth="190" strokeDasharray={`${len} ${len*2}`} strokeDashoffset={len*(1-v)}/></g>})}</g></g>}
    {body&&<><Free x={x} y={G+4} size={T} right t={t} hand={grip} handR={t<DONE?60:40} open={0} hop={t<DONE?8*abs(sin(t*9)):0} shut={t>DONE?1:0}/><Brush x={tip[0]} y={tip[1]} r={a*180/PI} ribbon={1+.15*sin(t*8)} wet={t<DONE?'#f0364f':'#2b2340'}/><InkHand x={grip[0]-14} y={grip[1]+18} s={T*.31} r={42} open={0}/>{t<DONE&&<Star x={tip[0]} y={tip[1]} s={26+8*sin(t*30)} r={t*200}/>}</>}
  </>
}
type Everyone=Who|'inkthief'
/** 最後一格的海報：六個人各站各的位子、各擺各的姿勢 */
const POSTER:Record<Everyone,[number,number,number]>={waveelephant:[118,384,315],swiftdeer:[708,386,312],ironmonkey:[598,404,282],firewolf:[242,406,300],inkthief:[404,404,345],yang:[508,426,220]}
const FINALE:Record<Everyone,[string,string]>={waveelephant:['show','show'],swiftdeer:['jump','show'],ironmonkey:['jump','show'],firewolf:['jump','show'],inkthief:['show','show'],yang:['jump','hug']}
/** 從 from 跳到海報的位子。at 開始的時刻；early 還沒輪到跳的人要不要先站在原地 */
function Poster({t,at,from,rays=1,early=false}:{t:number;at:number;from:(who:Everyone)=>Point;rays?:number;early?:boolean}){
  const {k,ease:e,arc}=timing(t)
  return <>{rays>0&&<Rays x={404} y={230} t={t} k={e(at+.1,.5)*rays}/>}
    {(Object.keys(POSTER) as Everyone[]).map((who,i)=>{const [x,y,s]=POSTER[who],go=at+i*.06,u=k(go,.46),p=toss(from(who),[x,y],u,120),land=go+.46,act=u<1?{pose:FINALE[who][0],since:t-go}:{pose:FINALE[who][1],since:t-land}
      return (u>0||early)&&<C key={who} who={who} act={u>0?act:{pose:FINALE[who][0],since:9}} x={p[0]} y={p[1]} size={s} t={t} right={who==='waveelephant'||who==='firewolf'} open={who==='inkthief'?1:undefined} shadow={u>=1} squash={.18*arc(land,.26)} hop={36*arc(at+1.02+(x/800)*.32,.34)} r={u<1?14*sin(PI*u)*(i%2?1:-1):0}/>})}
    <Stars x={400} y={170} t={t} n={12} rx={330} ry={140} s={28*e(at+.3,.4)}/></>
}
/** 選字之後大家本來站的位子 */
const lineUp=(who:Everyone):Point=>who==='inkthief'?[225,G+4]:[SPOTS[who][0]+(({yang:172,ironmonkey:72,firewolf:-76} as Record<string,number>)[who]??0),SPOTS[who][1]]

/** 窗戶裡的一張臉：頭在圖上的哪裡、窗戶裡畫多大 */
const HEAD:Record<Who,[number,number,number,string]>={yang:[.5,.39,158,'happy'],swiftdeer:[.52,.4,250,'happy'],ironmonkey:[.53,.3,240,'hug'],firewolf:[.5,.38,250,'happy'],waveelephant:[.53,.36,215,'laugh']}
/** 大房子：floors 層，(x,y) 是門口地面。faces 每扇窗裡的人 [樓, 左中右, 誰, 冒出來幾成] */
function BigHouse({x,y=G,floors,t,faces,w=1,h=1}:{x:number;y?:number;floors:number;t:number;faces:[number,number,Who,number][];w?:number;h?:number}){
  const id=useId(),F=96,H=floors*F
  return <At x={x} y={y} w={w} h={h}><g stroke={ink} strokeWidth="8" strokeLinejoin="round"><path d={`M94 ${-H-40}V${-H-128}H140V${-H-10}Z`} fill="#c96a50"/><rect x="-190" y={-H} width="380" height={H} rx="10" fill="#fff0c9"/><path d={`M-226 ${-H+8}L-96 ${-H-112}H96L226 ${-H+8}Z`} fill="#f0644a"/></g>
    <path d={`M-150 ${-H-26}H150M-116 ${-H-62}H116`} stroke="#ff9a7a" strokeWidth="9" strokeLinecap="round"/>{seq(floors-1).map(i=><path key={i} d={`M-186 ${-(i+1)*F}H186`} stroke="#e3c48a" strokeWidth="6"/>)}
    {seq(floors).map(f=>[0,1,2].map(c=>{if(f===0&&c===1)return null;const wx=(c-1)*118,wy=-f*F-52,p=faces.find(q=>q[0]===f&&q[1]===c&&q[3]>0),key=`${f}${c}`
      return <g key={key} transform={`translate(${wx} ${wy})`}><rect x="-43" y="-36" width="86" height="72" rx="10" fill={p?'#ffe27a':'#ffd268'} stroke={ink} strokeWidth="7"/><clipPath id={id+key}><rect x="-40" y="-60" width="80" height="93" rx="8"/></clipPath>
        {p?(()=>{const [nx,ny,s,pose]=HEAD[p[2]],pop=over(p[3]);return <g clipPath={`url(#${id}${key})`}><g transform={`translate(0 ${70*(1-pop)-5*abs(sin(t*7+wx))}) rotate(${5*sin(t*5+wx)})`}><image href={`/hero/${p[2]}/${pose}.png`} x={-nx*s} y={-ny*s} width={s} height={s}/></g></g>})():<path d="M0 -33V33M-40 0H40" stroke="#fff" strokeWidth="6"/>}<rect x="-50" y="32" width="100" height="13" rx="5" fill="#f0a05a" stroke={ink} strokeWidth="5"/></g>}))}
    <path d="M-40 0V-62Q-38 -84 0 -84Q38 -84 40 -62V0Z" fill="#7a4a34" stroke={ink} strokeWidth="7"/><path d="M-31 0V-58Q-29 -75 0 -75Q29 -75 31 -58V0Z" fill="#ffd772"/>
  </At>
}
/** 六個人輪流跑進門：誰、什麼時候開始跑、住哪一扇窗 */
const MOVE_IN:[Who,number,number,number][]=[['yang',2.55,1,0],['swiftdeer',2.85,1,2],['ironmonkey',3.15,0,0],['firewolf',3.5,0,2],['waveelephant',3.9,1,1]]
function LastHome({t:real,power}:P){
  const t=stop(real,HIT+.07,.1),{k,ease:e,arc,span}=timing(t),HX=430,floors=2+Math.round(2*power),H=floors*96+112,fall=k(HIT+.06,.42),grow=k(2.0,.5),STUCK=4.28,IN=4.98,ROOF=5.35,at=6.3,z=Math.min(1,396/(H+30)),top=450/(H+215)
  const squeeze=span(STUCK,IN,.08),gulp=arc(IN,.4),w=over(grow)*(1+.05*squeeze*sin(t*26)+.16*gulp),h=over(grow)*(1-.1*gulp+.05*arc(3.0,.2)+.05*arc(3.35,.2)+.05*arc(3.65,.2)),pop=k(ROOF,.42),roofY=G-H*h+18
  const faces=MOVE_IN.map(([who,go,f,c])=>[f,c,who,t>at+(Object.keys(POSTER) as Everyone[]).indexOf(who)*.06?0:k((who==='waveelephant'?IN+.05:go+.62),.28)] as [number,number,Who,number]),cz=mix(track(t,[[0,1],[1.6,1.02],[2.4,z],[4.95,z],[5.4,top]]),1,e(6.4,.45)),near=e(5.62,.35)*(1-e(6.32,.4))
  // 從屋頂冒出來：先看到整棟和窗戶裡的臉，再推近看他笑
  return <g transform={shake(t,2.02,.3+.4*power)}><Cam z={mix(cz,1.12,near)} x={mix(400,HX,e(2.2,.4)*(1-e(6.4,.5)))} y={mix(450-225/cz-86*span(5.0,6.3,.35),G-H-92,near)}>
    <Town t={t} lit={.95} lamps={LAMPX.map(x=>[x,1] as [number,number])}/>
    {grow>0&&<><Glow x={HX} y={G-H*.5} r={330*over(grow)} t={t}/>{at<t&&<Rays x={404} y={230} t={t} k={e(at+.1,.5)}/>}<BigHouse x={HX} y={G-8} floors={floors} t={t} faces={faces} w={w} h={h}/></>}
    {/* 朋友：先看，再一個一個跑進門 */}
    {(['waveelephant','ironmonkey','swiftdeer','firewolf','yang'] as Who[]).map(who=>{const [,go]=MOVE_IN.find(q=>q[0]===who)!,big=who==='waveelephant',run=k(go,big?STUCK-go:.55),[x0,y0]=lineUp(who),s0=SPOTS[who][2],stuck=big&&t>=STUCK&&t<IN+.08;if(run>=1&&!stuck)return null
      return <C key={who} who={who} act={t<HIT+.1?poses(t,[[0,big?'think':'surprised'],[.7,'point']]):t<go?poses(t,[[HIT+.1,'surprised'],[2.1,'happy']]):stuck?poses(t,[[STUCK,'surprised'],[4.6,'push']]):{pose:'dash',since:t-go}} x={stuck?HX+66-20*k(4.7,.28)+5*sin(t*40):mix(x0,HX+(big?66:10),run)} y={mix(y0,G-2,run)} size={s0*mix(1,big?.72:.52,run)*(stuck?1-.35*k(IN-.1,.18):1)} t={t} hop={t>2.1&&t<go?20*abs(sin(t*8+s0)):run>0&&!stuck?12*abs(sin(t*14)):0} squash={stuck?.04*sin(t*24):0}/>})}
    {/* 他自己：寫完、推大象一把、從屋頂冒出來 */}
    {t<2.35?<Writer c="家" t={t} at={fall>0?toss(SPOT,[HX,G-60],fall,60):SPOT} s={fall<1?1-.45*fall:0}/>:t<ROOF&&(()=>{const x=track(t,[[2.35,225],[2.8,130],[4.05,130],[4.5,650],[4.72,610],[5.02,604]]),j=k(5.02,ROOF-5.02),p=toss([x,G+8],[HX,roofY+8],j,110);return <C who="inkthief" act={{pose:'show',since:t-2.35}} x={p[0]} y={p[1]} size={T*.95} t={t} right={t<4.4} open={1} hop={j>0?0:24*abs(sin(t*7))} r={t>4.62&&t<IN?-14+5*sin(t*30):3*sin(t*4)}/>})()}
    {t>=ROOF&&t<at+.24&&<C who="inkthief" act={{pose:'show',since:t-ROOF}} x={HX} y={roofY+8} size={T*.95} t={t} open={1} shadow={false} squash={.18*arc(ROOF,.26)} hop={pop>=1?26*abs(sin((t-ROOF-.42)*7)):0}/>}
    <Dust x={HX} y={G} k={k(2.02,.7)} s={2+power} color="#fff3d8"/><Ring x={SPOT[0]} y={SPOT[1]} k={k(HIT,.6)} reach={180+160*power}/><Stars x={HX} y={G-H*.55} t={t} n={9} rx={250} ry={H*.5} s={26*span(2.1,3.4,.3)}/>
    {[3.12,3.42,3.72,4.07].map((q,i)=><Pop key={i} x={HX} y={G-50} k={k(q,.25)}/>)}<Dust x={HX+30} y={G} k={k(IN+.05,.5)} s={1.2} color="#fff3d8"/>{t>5.2&&t<at&&<Hearts x={HX+118} y={G-H-40} t={t} n={4} w={60} h={110}/>}
    {t>at&&<Poster t={t} at={at} rays={0} from={who=>who==='inkthief'?[HX,roofY]:[HX+(['waveelephant','firewolf'].includes(who)?-118:118),G-110]}/>}
  </Cam></g>
}
/** 一朵大花，從上面有點斜地看：(x,y) 是花心。open 0→1 打開 */
const PETAL=['#ff8ab5','#ffd23f','#ff7a5c','#c79bff','#ff6f91','#8fd6ff']
const Bloom=({x,y,s,open,color,t,flat=.42}:{x:number;y:number;s:number;open:number;color:string;t:number;flat?:number})=>open<=.02?null:<At x={x} y={y} s={s} h={flat}><g transform={`rotate(${8*sin(t*1.4+x)})`} stroke={ink} strokeWidth="6">{seq(8).map(i=><ellipse key={i} cx={64*open} cy="0" rx={48*open} ry={31*open} fill={color} transform={`rotate(${i*45})`}/>)}<circle r={36*Math.min(1,open*1.4)} fill="#fff0a0"/></g></At>
function LastFlower({t:real,power}:P){
  const t=stop(real,HIT+.07,.1),{k,ease:e,arc,span}=timing(t),fall=k(HIT+.06,.42),high=560+680*power,rise=high*e(2.5,2.5),at=1.98,who=Object.keys(POSTER) as Everyone[]
  // 大浪象太重：花被壓下去，再把他彈回來
  const sink=95*span(3.6,4.25,.32),boing=t>4.25?90*Math.exp(-(t-4.25)*2.2)*sin((t-4.25)*8.5):0,lift=(w:Everyone,i:number)=>[34,58,18,40,74,0][i]*e(2.9,1)+10*sin(t*2.1+i*1.3)*e(2.9,.5)+(w==='waveelephant'?boing-sink:0)
  const zz=mix(1,.9,e(2.4,.6)*(1-e(5.9,.5)))
  return <Cam z={zz} x={400} y={track(t,[[2.2,225],[2.9,214],[6.2,214]])}>
    <Town t={t} drop={rise} lit={.95} lamps={LAMPX.map(x=>[x,1] as [number,number])}/>
    {/* 越飛越高：雲往下掉，月亮也開花 */}
    {rise>60&&seq(8).map(i=><At key={i} x={(i*197)%940-60} y={((i*151+rise*.95)%760)-150} s={.8+i%3*.25}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#8f7fd0" opacity=".6"/></At>)}
    {t>4.2&&seq(6).map(i=><Bloom key={i} x={676+44*cos(i*1.05)} y={66+rise*.12+44*sin(i*1.05)} s={.24} open={over(k(4.4+i*.1,.35))} color={PETAL[i]} t={t} flat={1}/>)}
    {t>4.6&&seq(9+Math.round(8*power)).map(i=><Bloom key={'s'+i} x={(i*173+40)%860-30} y={(i*89)%250-20} s={.3+i%3*.12} open={over(k(4.7+i*.07,.4))} color={PETAL[i%6]} t={t+i} flat={1}/>)}
    {t>5.9&&<Rays x={404} y={230} t={t} k={e(6,.5)}/>}
    {/* 一人一朵：莖從街上一直長上來 */}
    {t>at&&who.map((w,i)=>{const [x,y]=POSTER[w],g=e(at+i*.05,.5),up=lift(w,i),foot=y-up,ground=G+20+rise;return <g key={w}><path d={`M${x} ${ground}C${x+34} ${mix(ground,foot,.35)} ${x-34} ${mix(ground,foot,.7)} ${x} ${mix(ground,foot+6,g)}`} fill="none" stroke={ink} strokeWidth="25" strokeLinecap="round"/><path d={`M${x} ${ground}C${x+34} ${mix(ground,foot,.35)} ${x-34} ${mix(ground,foot,.7)} ${x} ${mix(ground,foot+6,g)}`} fill="none" stroke="#5cc04a" strokeWidth="14" strokeLinecap="round"/>
      {rise>40&&seq(4).map(j=>{const v=j*190,ly=foot+70+v;return ly<ground-20&&<path key={j} d={`M${x} ${ly}q${(j%2?1:-1)*24} -34 ${(j%2?1:-1)*62} -22q${(j%2?-1:1)*14} 34 ${(j%2?-1:1)*62} 22Z`} fill="#7fd860" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>})}</g>})}
    {/* 後排先畫：花、人、花 */}
    {who.map((w,i)=>{const [x,y,s]=POSTER[w],[x0,y0]=lineUp(w),jump=k(2.12+i*.05,.42),up=lift(w,i),foot=y-up,p=jump<1?toss([x0,y0],[x,foot],jump,90):[x,foot] as Point,open=over(k(2.5+i*.06,.5)),out=t>=6.3
      const act=t<2.12+i*.05?poses(t,[[0,w==='yang'?'surprised':'think'],[.7,'point'],[1.62,'surprised']]):w==='waveelephant'?poses(t,[[2.12,'jump'],[2.6,'happy'],[3.65,'surprised'],[4.3,'jump'],[5.2,'laugh'],[6.4,'show']]):out?{pose:FINALE[w][1],since:t-6.3-i*.05}:poses(t,[[2.12,'jump'],[2.7+i*.07,'surprised'],[3.4+i*.12,w==='yang'?'happy':'laugh'],[4.4+i*.1,w==='firewolf'?'point':'hug'],[5.4,'happy']])
      if(w==='inkthief'&&t<2.12+i*.05)return null
      return <g key={w}><Bloom x={x} y={foot+4} s={(w==='waveelephant'?1.12:.92)*(.76+.44*power)} open={open} color={PETAL[i]} t={t}/><C who={w} act={w==='inkthief'?{pose:'show',since:t-2.4}:act} x={p[0]} y={p[1]+4} size={jump<1&&w!=='inkthief'?mix(SPOTS[w as Who][2],s,jump):s} t={t} right={w==='waveelephant'||w==='firewolf'} open={w==='inkthief'?1:undefined} shadow={jump<=0} hop={(jump>=1&&t<6.2?14*abs(sin(t*5.5+i)):0)+(w==='waveelephant'?70*arc(4.36,.6):0)+36*arc(7.2+x/800*.32,.34)} r={jump<1?0:3*sin(t*3+i)}/></g>})}
    {t<2.4&&<Writer c="花" t={t} at={fall>0?toss(SPOT,[404,G+6],fall,50):SPOT} s={fall<1?1-.55*fall:0}/>}
    <Ring x={SPOT[0]} y={SPOT[1]} k={k(HIT,.6)} reach={180+160*power}/><Dust x={404} y={G+8} k={k(at,.6)} s={1.8} color="#c9f0a8"/>{who.map((w,i)=><Pop key={w} x={POSTER[w][0]} y={POSTER[w][1]-14} k={k(2.56+i*.06,.4)} color={PETAL[i]}/>)}
    {/* 花瓣 */}
    {t>2.8&&seq(Math.round(12+12*power)).map(i=>{const u=(t*.32+i*.173)%1;return <path key={i} d="M0 -13Q15 0 0 13Q-13 0 0 -13Z" transform={`translate(${(i*131)%860-30+34*sin(t*1.6+i)} ${-30+520*u}) rotate(${t*130+i*50}) scale(1.25)`} fill={PETAL[i%6]} stroke="#fff" strokeWidth="2" opacity={e(2.8,.5)}/>})}
    <Stars x={400} y={170} t={t} n={10} rx={330} ry={140} s={26*e(6.2,.4)}/>
  </Cam>
}
/** 地上長長的影子：光在後面，影子往我們這邊倒 */
function Shadow({who,x,y,long,t}:{who:Everyone;x:number;y:number;long:number;t:number}){
  const s=who==='yang'?.72:who==='waveelephant'?1.25:1,sway=7*sin(t*3+x)
  return long<=.02?null:<g transform={`translate(${x} ${y}) skewX(${clamp((x-60)/690)*76-38+sway*.3}) scale(${s} ${s*long})`} fill="#5b2f63" opacity=".4"><path d={`M-34 0Q-52 70 -26 118Q0 136 26 118Q52 70 34 0Z`}/><circle cy="146" r="38"/>
    <path d={`M-26 96Q-84 ${120+10*sin(t*6+x)} -96 ${166+16*sin(t*6+x)}L-80 ${170+16*sin(t*6+x)}Q-66 134 -20 118ZM26 96Q84 ${120-10*sin(t*6+x)} 96 ${166-16*sin(t*6+x)}L80 ${170-16*sin(t*6+x)}Q66 134 20 118Z`}/>
    {who==='firewolf'&&<path d="M-34 164L-28 212L-4 180ZM34 164L28 212L4 180Z"/>}{who==='swiftdeer'&&<path d="M-14 178Q-34 200 -30 236M14 178Q34 200 30 236M-30 206L-52 220M30 206L52 220" fill="none" stroke="#5b2f63" strokeWidth="11" strokeLinecap="round"/>}{who==='waveelephant'&&<path d="M-34 130Q-86 120 -78 172Q-58 196 -28 172ZM34 130Q86 120 78 172Q58 196 28 172Z"/>}{who==='inkthief'&&<path d="M-34 160Q-40 206 -8 216Q-14 194 6 184Q22 214 48 200Q30 190 34 160Z"/>}{who==='ironmonkey'&&<path d="M-16 176Q-2 216 24 210Q8 196 20 174ZM-46 136a16 16 0 1 0 0 .1ZM46 136a16 16 0 1 0 0 .1Z"/>}</g>
}
function LastLight({t:real,power}:P){
  const id=useId(),t=stop(real,HIT+.07,.1),{k,ease:e,arc,span}=timing(t),up=e(HIT+.06,.55),sun:Point=lerp(SPOT,[404,74],up),beam=e(1.85,.7),open=e(2.0,1.5),R=1050*open**1.4,at=6.25,all=open>=1,who=Object.keys(POSTER) as Everyone[]
  const place=(w:Everyone):Point=>{const [a,b]=lineUp(w),[c]=POSTER[w],u=e(2.3,1.1);return [mix(a,c-(w==='firewolf'?34:0),u),mix(b,w==='yang'?396:372+(POSTER[w][1]-384)*.4,u)]},long=(w:Everyone)=>{const v=clamp((R-abs(place(w)[0]-404)-200)/260);return v*(.4+.85*power)*(1+.55*span(3.7,6.1,.6))}
  const cock=e(3.9,.35),crow=t>4.5&&t<5.35,lamps=LAMPX.map(x=>[x,1] as [number,number])
  return <Cam z={track(t,[[0,1],[1.6,1.02],[2.4,.97],[3.5,.97],[4.2,1],[8,1]])} x={400} y={225}>
    {!all&&<Town t={t} lit={.9} lamps={lamps}/>}
    {open>0&&<><clipPath id={id}><circle cx={sun[0]} cy={sun[1]} r={Math.max(1,R)}/></clipPath><g clipPath={all?undefined:`url(#${id})`}><Town t={t} lit={1} lamps={lamps} day={1}/></g>{!all&&<circle cx={sun[0]} cy={sun[1]} r={R} fill="none" stroke="#fff6c4" strokeWidth={34*(1-open)+8} opacity=".9"/>}</>}
    <Rays x={sun[0]} y={sun[1]} t={t} k={beam*(1+.5*power)} color="#fffbe0" n={16}/><Glow x={sun[0]} y={sun[1]} r={(150+120*power)*(.4+.6*beam)} t={t} color="#fff3b0"/>
    {/* 光柱往上、往兩邊散開 */}
    {beam>0&&<g fill="#fffbe0" opacity={.3*beam*(1-.5*e(3.4,.8))}>{seq(7).map(i=>{const a=(i-3)*.42+.05*sin(t*2+i),L=620*beam,wd=34+34*power;return <path key={i} d={`M${sun[0]-8} ${sun[1]}L${sun[0]+sin(a)*L-wd} ${sun[1]-cos(a)*L}H${sun[0]+sin(a)*L+wd}L${sun[0]+8} ${sun[1]}Z`}/>})}</g>}
    {t>2.1&&who.map(w=>{const [x,y]=t>at+.4?[POSTER[w][0],POSTER[w][1]] as Point:place(w);return <Shadow key={w} who={w} x={x} y={y} long={long(w)*(t>at+.4?.85:t>at?.5:1)} t={t}/>})}
    {t<at&&who.map((w,i)=>{const [x,y]=place(w),glad=2.35+abs(x-404)/520;if(w==='inkthief')return t>=2.3&&<C key={w} who={w} act={{pose:'show',since:t-2.3}} x={x} y={y} size={T} t={t} right={t<2.6} open={1} hop={22*abs(sin(t*5.5))} r={4*sin(t*4)}/>
      return <C key={w} who={w} act={t<glad?poses(t,[[0,w==='yang'?'drool':'think'],[.6+i*.08,'point'],[HIT+.1,'surprised']]):poses(t,[[glad,w==='yang'?'jump':'happy'],[3.55+i*.12,w==='firewolf'?'smug':w==='swiftdeer'?'show':'laugh'],[4.55+i*.05,'surprised'],[5.25+i*.08,'laugh']])} x={x} y={y} size={SPOTS[w][2]*.98} t={t} right={x<404&&t>glad} hop={(t>glad&&t<3.55?28*abs(sin((t-glad)*7+i)):t>5.3&&w!=='waveelephant'?14*abs(sin(t*8+i)):0)+(w==='waveelephant'?0:26*arc(4.55+i*.05,.3))}/>})}
    {/* 公雞以為天亮了，飛到大浪象頭上叫 */}
    {cock>0&&<><Art name="prop:rooster" x={128+220*k(at,.7)} y={mix(-20,100,over(cock))-(crow?8*abs(sin(t*18)):0)-260*k(at,.7)} size={112} r={crow?-10:4*sin(t*4)} flip/><Waves x={176} y={56} k={k(4.5,.75)} dir={-6} reach={190}/><Waves x={176} y={56} k={k(4.85,.7)} dir={-6} reach={240} color="#ff9a4a"/></>}
    {t<2.3&&<Writer c="光" t={t} s={0}/>}<Ring x={SPOT[0]} y={SPOT[1]} k={k(HIT,.7)} reach={240+220*power}/>
    <Writer c="光" t={t} at={sun} s={mix(1,.5+.14*power,up)*(1+.1*arc(HIT,.3))*(1-.12*e(at,.4))} body={false}/>
    {t>at&&<Poster t={t} at={at} rays={0} from={place} early/>}
    <Stars x={404} y={150} t={t} n={10} rx={340} ry={110} s={24*span(2.2,6.2,.4)}/>
  </Cam>
}

const PAGES:Record<string,(p:P)=>ReactNode>={nofire:NoFire,cold:Cold,seek:Seek,'sense鼻':Smell,'sense耳':Hear,home:Home,who:WhoPage,'warm雪':WarmSnow,'warm火':WarmFire,missing:Missing,look:Look,'name找':NameFind,'name我':NameMe,giveback:GiveBack,gift:Gift,'last家':LastHome,'last花':LastFlower,'last光':LastLight}
function WhoAmI({page,c,t,hits,pulse,power=.5}:Shot){
  const Page=PAGES[page+c]
  return <Tap.Provider value={{pulse,hits}}><Page t={t} hits={hits} pulse={pulse} power={power}/></Tap.Provider>
}
export const reels:Reel[]=[{id:'whoami',hero:'偷字怪',push:true,thirdTap:cheer,Scene:WhoAmI}]
