import {createContext,useContext,useId,type ReactNode} from 'react'
import {Art,At,PI,Pop,Zzz,abs,cos,ink,seq,sides,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Fist,GROUND as G,Glow,Impact,Speed,Tile,clamp,mix,poses,shake,stop,track} from './CrewKit'
import {useGlyph} from './WriteFriend'
import {swipe} from '../../anim/shape'
import {clink} from '../../lib/sfx'

// 《鐵手跑了》：手和毛只差最後那一勾。兩隻鐵手套會自己跑、自己抱、自己丟；最後偷字怪有了自己的一雙手。
// 場景三個：鐵手猴的工廠（白天、關燈）、夜裡的路（往左跑是往前）、工廠的大門口（右半邊是剖開的工廠）。
/** 鐵手猴、偷字怪、楊捷睿平常的大小 */
const M=335,T=325,Y=265
/** 夜路盡頭那棵大樹；鐵手套最後抱住它 */
const TREE=70
type Act={pose:string;since:number}
type P={t:number;power:number;pulse:number;hits:number}
const still=(pose:string):Act=>({pose,since:9})
const Tap=createContext({pulse:0,hits:0})

// ── 小工具 ───────────────────────────────────────────
const hex=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))
/** 兩個顏色調在一起：白天→夜晚 */
const tint=(a:string,b:string,u:number)=>{const p=hex(a),q=hex(b);return `rgb(${p.map((v,i)=>Math.round(mix(v,q[i],clamp(u)))).join(',')})`}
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
/** 金屬對撞噴出來的火花：往外飛、往下掉 */
function Sparks({x,y,k,n=14,reach=150}:{x:number;y:number;k:number;n?:number;reach?:number}){
  if(k<=0||k>=1)return null
  return <g strokeLinecap="round" fill="none">{seq(n).map(i=>{const a=i*2.4,d=reach*(.45+.55*((i*.37)%1)),g=(u:number):Point=>[x+cos(a)*d*u,y+sin(a)*d*.8*u+130*u*u],[x1,y1]=g(k),[x0,y0]=g(Math.max(0,k-.16))
    return <path key={i} d={`M${x0} ${y0}L${x1} ${y1}`} stroke={i%3?'#ffd23f':'#fff'} strokeWidth={(5+i%3*3)*(1-k*.6)} opacity={Math.min(1,(1-k)*2)}/>})}</g>
}
/** 一團往外滾的灰塵、白煙 */
function Dust({x,y,k,s=1,color='#fff'}:{x:number;y:number;k:number;s?:number;color?:string}){
  if(k<=0||k>=1)return null
  const go=Math.sqrt(k)
  return <g fill={color} opacity={Math.min(.95,(1-k)*1.7)}>{seq(9).map(i=>{const a=-PI*i/8;return <circle key={i} cx={x+cos(a)*(60+i%3*26)*go*s*1.4} cy={y+sin(a)*(26+i%4*12)*go*s} r={(13+i%3*7)*s*(1.15-k*.6)}/>})}</g>
}
/** 喊出去的聲音、喇叭聲：一圈一圈的弧，dir 是往哪邊（度，180 是左邊） */
function Waves({x,y,k,dir=180,reach=260,color='#ffe14d'}:{x:number;y:number;k:number;dir?:number;reach?:number;color?:string}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} r={dir}>{seq(4).map(i=>{const u=clamp(k*1.5-i*.17);return u>0&&u<1&&<path key={i} d={`M${reach*u*.8} ${-reach*u*.42}Q${reach*u*1.16} 0 ${reach*u*.8} ${reach*u*.42}`} fill="none" stroke={i%2?'#fff':color} strokeWidth={13-6*u} strokeLinecap="round" opacity={Math.min(1,(1-u)*2.4)}/>})}</At>
}
/** 愛心一顆一顆往上飄 */
function Hearts({x,y,t,n=5,w=150,h=150}:{x:number;y:number;t:number;n?:number;w?:number;h?:number}){
  return <>{seq(n).map(i=>{const u=(t*.55+i*.29)%1;return <At key={i} x={x+(i/(n-1||1)-.5)*w+14*sin(u*7+i)} y={y-h*u} s={(.5+i%3*.22)*Math.min(1,u*5)} r={14*sin(u*6+i)}><path d="M0 14C-34 -8 -20 -32 0 -16C20 -32 34 -8 0 14Z" fill="#ff6f91" stroke={ink} strokeWidth="4" opacity={Math.min(1,(1-u)*2.4)}/></At>})}</>
}
/** 頭上的驚嘆號、問號（畫出來的，不用字型） */
function Mark({x,y,s,ask=false,r=0}:{x:number;y:number;s:number;ask?:boolean;r?:number}){
  return s<=0?null:<At x={x} y={y} s={s} r={r}><g fill="none" stroke={ink} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round"><path d={ask?'M-19 -42Q-16 -66 4 -64Q26 -60 20 -38Q14 -24 1 -16V-6':'M0 -66V-20'}/><path d="M1 16v.1"/></g>
    <g fill="none" stroke={ask?'#ffe14d':'#ff6a4d'} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"><path d={ask?'M-19 -42Q-16 -66 4 -64Q26 -60 20 -38Q14 -24 1 -16V-6':'M0 -66V-20'}/><path d="M1 16v.1"/></g></At>
}
/** 選的那個字，在打中的地方亮一下再散掉 */
/** card：有底的字牌。後面有東西飛來飛去時用，部件才不會被吃掉 */
function Flash({c,x,y,t,a,b,size=150,color='#ffb52b',card=false}:{c:string;x:number;y:number;t:number;a:number;b:number;size?:number;color?:string;card?:boolean}){
  const {k,ease}=timing(t),u=over(k(a,.3)),out=ease(b-.3,.3)
  return u<=0||out>=1?null:<g opacity={1-out}><Tile char={c} x={x} y={y-30*out} size={size*u*(1+.25*out)} hot="rad" color={card?undefined:color} bare={!card}/></g>
}

// ── 角色 ─────────────────────────────────────────────
/** 偷字怪新手的手腕在圖上的哪裡（0～1）、手指朝哪（0 是朝上） */
const HAND:Record<string,[number,number,number,number?][]>={
  happy:[[.335,.265,-30],[.68,.285,48]],reach:[[.205,.43,-84],[.54,.6,-38,.5]],surprised:[[.27,.65,216],[.655,.65,146]],
  grab:[[.17,.625,-76],[.19,.715,-98]],laugh:[[.22,.56,-4,.64],[.57,.56,16,.64]],think:[[.385,.52,22,.55],[.44,.57,-88,.55]],idle:[[.375,.65,196],[.6,.68,164]],
  scared:[[.42,.5,38],[.52,.52,-40]],dash:[[.235,.42,-8],[.6,.52,120]],
}
/** 他的新手：墨紫色、紅袖口。(x,y) 是手腕，手指朝上；open 1 張開、0 握拳 */
function InkHand({x,y,s,r=0,flip=false,open=1,line=false}:{x:number;y:number;s:number;r?:number;flip?:boolean;open?:number;line?:boolean}){
  const o=clamp(open),dark=line?'#fff':'#1a1238',main=line?'none':'#7355dd'
  const fingers=[[-.18,-.4,-19,.34],[-.06,-.45,-6,.44],[.065,-.45,6,.42],[.185,-.4,20,.31]].map(([a,b,deg,len])=>{const q=deg*(.25+.75*o)*PI/180,L=len*(.2+.8*o);return [a,b,a+sin(q)*L,b-cos(q)*L]})
  const q=mix(66,-56,o)*PI/180;const thumb=[-.17,-.2,-.17+sin(q)*.31,-.2-cos(q)*.31]
  const bar=(p:number[],w:number,c:string,key:string|number)=><path key={key} d={`M${p[0]} ${p[1]}L${p[2]} ${p[3]}`} stroke={c} strokeWidth={w} strokeLinecap="round"/>
  const palm='M-.25 -.12Q-.29 -.44 -.2 -.5Q0 -.58 .21 -.5Q.3 -.42 .25 -.12Q0 0 -.25 -.12Z'
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${(flip?-1:1)*s} ${s})`}>
    {line?<><path d={palm} fill="none" stroke="#fff" strokeWidth=".035"/>{fingers.map((p,i)=><g key={i}>{bar(p,.17,'#fff',0)}{bar(p,.105,'#2b6fc4',1)}</g>)}{bar(thumb,.17,'#fff','t')}{bar(thumb,.105,'#2b6fc4','u')}<path d="M-.24 -.1H.24V.06H-.24Z" fill="none" stroke="#fff" strokeWidth=".035"/></>:<>
      {fingers.map((p,i)=>bar(p,.205,dark,'o'+i))}{fingers.map((p,i)=>bar(p,.14,main,'f'+i))}{fingers.map((p,i)=>bar([p[0]-.03,p[1],p[2]-.03,p[3]],.03,'#c3b2ff','h'+i))}
      <path d={palm} fill={main} stroke={dark} strokeWidth=".035" strokeLinejoin="round"/><path d="M-.17 -.36Q-.04 -.45 .1 -.42" fill="none" stroke="#c3b2ff" strokeWidth=".04" strokeLinecap="round"/>
      {o<.6&&fingers.map((p,i)=><circle key={i} cx={p[0]} cy="-.46" r=".072" fill={main} stroke={dark} strokeWidth=".03"/>)}
      {bar(thumb,.2,dark,'to')}{bar(thumb,.135,main,'tf')}
      <path d="M-.25 -.13Q0 -.05 .25 -.13L.29 .06Q0 .15 -.29 .06Z" fill="#e0364f" stroke={dark} strokeWidth=".035" strokeLinejoin="round"/><circle cy="-.01" r=".055" fill="#ffd23f" stroke={dark} strokeWidth=".025"/>
    </>}
  </g>
}
/**
 * 角色。跟 CrewKit 的 Crew 同一套（呼吸、換姿勢彈一下），多三件事：點一下會跳；under／over 可以在他身上畫東西
 * （同一個變形裡，用 fit 換成圖上的位置）；open 給了就把偷字怪的新手接在手腕上（1 張開、0 握拳，兩隻可以分開給）。
 */
function C({who,act,x,y=G,size=320,right=false,t,r=0,hop=0,squash=0,shadow=true,aura=0,open,under,over:front}:{
  who:string;act:Act;x:number;y?:number;size?:number;right?:boolean;t:number;r?:number;hop?:number;squash?:number;shadow?:boolean;aura?:number;open?:number|[number,number];
  under?:(fit:(nx:number,ny:number)=>Point)=>ReactNode;over?:(fit:(nx:number,ny:number)=>Point)=>ReactNode}){
  const {pulse,hits}=useContext(Tap),seed=who.length*1.7,u=clamp(act.since/.34),pop=act.since<.34?.15*sin(u*PI*2)*(1-u):0
  const v=.014*sin(t*4.6+seed)-pop-squash,up=hop+32*pulse,lean=r+1.1*sin(t*2.3+seed)+(hits%2?7:-7)*pulse
  const fit=(nx:number,ny:number):Point=>[(nx-.5)*size,(ny-.953)*size],grips=open===undefined?undefined:HAND[act.pose],o=Array.isArray(open)?open:[open??1,open??1]
  return <>
    {aura>0&&<g fill="#b49bff" transform={`translate(${x} ${y-up-.4*size})`}><circle r={size*.46} opacity={.11*aura}/><circle r={size*.34} opacity={.16*aura}/></g>}
    {shadow&&<ellipse cx={x} cy={y+3} rx={size*.29*(1-Math.min(.6,up/420))} ry={size*.04} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y-up}) rotate(${lean}) scale(${(right?-1:1)*(1-v)} ${1+v})`}>
      {under?.(fit)}
      <image href={`/hero/${who}/${act.pose}.png`} x={-size/2} y={-.953*size} width={size} height={size}/>
      {grips?.map(([nx,ny,deg,big=1],i)=>{const [hx,hy]=fit(nx,ny);return <InkHand key={i} x={hx} y={hy} s={size*.34*big} r={deg} flip={i===1} open={o[i]}/>})}
      {front?.(fit)}
    </g>
  </>
}
/** 鐵手套。by 是 (x,y) 指哪裡：手腕、正中央、腳尖（指尖） */
const GRIP={open:{wrist:[.53,.9],mid:[.5,.5],toe:[.5,.95]},fist:{wrist:[.9,.66],mid:[.45,.66],toe:[.5,.95]},walk:{wrist:[.69,.14],mid:[.5,.5],toe:[.4,.95]},claw:{wrist:[.51,.2],mid:[.5,.6],toe:[.5,.95]}}
function Glove({k,x,y,size=150,r=0,flip=false,by='wrist',s=1}:{k:keyof typeof GRIP;x:number;y:number;size?:number;r?:number;flip?:boolean;by?:'wrist'|'mid'|'toe';s?:number}){
  const [px,py]=GRIP[k][by]
  return <At x={x} y={y} r={r} s={s} w={flip?-1:1}><image href={`/props/glove-${k}.png`} x={-px*size} y={-py*size} width={size} height={size}/></At>
}
type Hand={x:number;y:number;k:keyof typeof GRIP|'bare';r?:number;flip?:boolean;size?:number}
/** 袖子：肩膀到手腕，會彎 */
function Sleeve({a,b,w,bend=24}:{a:Point;b:Point;w:number;bend?:number}){
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2+bend,d=`M${a[0]} ${a[1]}Q${mx} ${my} ${b[0]} ${b[1]}`
  return <g fill="none" strokeLinecap="round"><path d={d} stroke="#3a1d12" strokeWidth={w+9}/><path d={d} stroke="#fdbb1c" strokeWidth={w}/><path d={d} stroke="#ffe27a" strokeWidth={w*.24} transform={`translate(0 ${-w*.2})`}/></g>
}
/** 拿掉手套的小手：手腕在 (x,y)，手指朝上 */
const Palm=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r}><g strokeLinecap="round" fill="none">{([['#3a1d12',17],['#ffd2a0',9]] as [string,number][]).map(([c,w])=><path key={c} d="M0 -6V-16M-12 -20L-16 -38M-3 -22L-4 -43M7 -21L9 -40M14 -10L25 -22" stroke={c} strokeWidth={w}/>)}</g><ellipse cy="-14" rx="16" ry="15" fill="#ffd2a0" stroke="#3a1d12" strokeWidth="4"/><path d="M-3 -24V-34M7 -22L8 -32" stroke="#ffd2a0" strokeWidth="9"/></At>
const HandArt=({h,y,size}:{h:Hand;y:number;size:number})=>h.k==='bare'?<Palm x={h.x} y={y} s={(h.size??size)/300} r={h.r}/>:<Glove k={h.k} x={h.x} y={y} size={h.size??size*.42} r={h.r} flip={h.flip}/>
/** 兩隻手可以各忙各的鐵手猴：身體是拿掉手臂的 bare，袖子和手套另外接。l、r 是兩隻手腕在舞台的哪裡 */
function Rig({x,y=G,size=M,t,l,r,hop=0,squash=0,lean=0,shadow=true,over:front}:{x:number;y?:number;size?:number;t:number;l?:Hand;r?:Hand;hop?:number;squash?:number;lean?:number;shadow?:boolean;over?:ReactNode}){
  const id=useId(),{pulse}=useContext(Tap),up=hop+32*pulse,v=.014*sin(t*4.6)-squash,k=size/640
  const at=(nx:number,ny:number):Point=>{const a=lean*PI/180,dx=(nx-.5)*size*(1-v),dy=(ny-.953)*size*(1+v);return [x+dx*cos(a)-dy*sin(a),y-up+dx*sin(a)+dy*cos(a)]}
  const arm=(h:Hand,from:Point)=><><Sleeve a={from} b={[h.x,h.y-up*.5]} w={size*.062}/><HandArt h={h} y={h.y-up*.5} size={size}/></>
  return <>
    <clipPath id={id}><path clipRule="evenodd" d="M0 0H640V640H0ZM250 312L252 345L249 385L238 430L240 505L165 505L175 400L222 308ZM342 312L333 345L347 385L353 430L357 440L352 500L408 500L402 430L372 322Z"/></clipPath>
    {shadow&&<ellipse cx={x} cy={y+3} rx={size*.27*(1-Math.min(.6,up/420))} ry={size*.04} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y-up}) rotate(${lean}) scale(${1-v} ${1+v})`}><g transform={`translate(${-size/2} ${-.953*size}) scale(${k})`}>
      <path d="M345 446Q372 474 408 474" fill="none" stroke="#3a1d12" strokeWidth="42" strokeLinecap="round"/><path d="M345 446Q372 474 412 474" fill="none" stroke="#fdbb1c" strokeWidth="31" strokeLinecap="round"/>
      <g clipPath={`url(#${id})`}><image href="/hero/ironmonkey/bare.png" width="640" height="640"/></g></g></g>
    {l&&arm(l,at(.4,.515))}{r&&arm(r,at(.525,.515))}{front}
  </>
}

// ── 車 ───────────────────────────────────────────────
const RED='#f04e3e'
/** 每個零件自己的中心：散開、跳起來都繞著它轉 */
const PIVOT:Point[]=[[0,-95],[30,-180],[118,-46],[-118,-46],[-190,-102],[-206,-64],[226,-70],[-104,-168],[0,-98]]
const PARTS=PIVOT.length
type Off={x:number;y:number;r?:number;s?:number}|null
/** 自己做的大車，朝左，(x,y) 是地面中間。part(i) 給每個零件離家多遠，null 是還沒裝；rider 坐在天窗裡；eyes 是嚇出來的眼睛 */
function Car({x,y=G,s=1,r=0,t,part,spin=0,eyes=0,look=0,squash=0,rider,topping,shadow=true}:{
  x:number;y?:number;s?:number;r?:number;t:number;part?:(i:number)=>Off;spin?:number;eyes?:number;look?:number;squash?:number;rider?:ReactNode;topping?:ReactNode;shadow?:boolean}){
  const wheel=<><circle r="46" fill="#2b2440" stroke={ink} strokeWidth="6"/><g transform={`rotate(${spin})`}><circle r="25" fill="#ffd23f" stroke={ink} strokeWidth="5"/>{seq(5).map(i=><path key={i} d="M0 -7V-20" stroke={ink} strokeWidth="6" strokeLinecap="round" transform={`rotate(${i*72})`}/>)}</g></>
  const art:ReactNode[]=[
    <path key="b" d="M-206 -66Q-212 -122 -166 -130L-80 -142H164Q206 -140 210 -100L208 -62Q206 -46 190 -46H-190Q-205 -48 -206 -66Z" fill={RED} stroke={ink} strokeWidth="7" strokeLinejoin="round"/>,
    <g key="c" strokeLinejoin="round"><path d="M-96 -134L-60 -218Q-54 -232 -36 -232H112Q130 -232 136 -218L166 -134Z" fill={RED} stroke={ink} strokeWidth="7"/><path d="M-66 -144L-38 -212H20V-144ZM38 -212H108L134 -144H38Z" fill="#c4efff" stroke={ink} strokeWidth="6"/><path d="M-34 -152L-12 -206M62 -152L84 -206" stroke="#fff" strokeWidth="9" strokeLinecap="round"/></g>,
    <At key="w2" x={118} y={-46}>{wheel}</At>,<At key="w1" x={-118} y={-46}>{wheel}</At>,
    <circle key="l" cx="-190" cy="-102" r="21" fill="#fff6b0" stroke={ink} strokeWidth="6"/>,
    <rect key="f" x="-236" y="-77" width="58" height="26" rx="12" fill="#d5dbe8" stroke={ink} strokeWidth="6"/>,
    <g key="p"><path d="M198 -62H238V-92" fill="none" stroke={ink} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round"/><path d="M198 -62H238V-92" fill="none" stroke="#aeb6c9" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"/></g>,
    <g key="h" stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M-92 -146V-164" strokeWidth="12"/><path d="M-72 -176H-118L-150 -200V-140L-118 -160H-72Q-60 -168 -72 -176Z" fill="#ffc62e"/><circle cx="-64" cy="-168" r="13" fill="#4a3a6a"/></g>,
    <g key="s"><path d="M-196 -92H204" stroke="#ffd23f" strokeWidth="14"/><At x={28} y={-92} s={1.5}><path d="M0 -22L6 -7L22 -6L10 4L14 20L0 11L-14 20L-10 4L-22 -6L-6 -7Z" fill="#fff" stroke={ink} strokeWidth="4" strokeLinejoin="round"/></At></g>,
  ]
  const draw=(i:number)=>{const o=part?part(i):{x:0,y:0};if(!o)return null;const [px,py]=PIVOT[i];return <g key={i} transform={`translate(${px+o.x} ${py+o.y}) rotate(${o.r??0}) scale(${o.s??1}) translate(${-px} ${-py})`}>{art[i]}</g>}
  return <>
    {shadow&&<ellipse cx={x} cy={y+4} rx={225*s} ry={15*s} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s*(1+squash*.6)} ${s*(1-squash)})`}>
      {rider}{[6,1,0,8,2,3,5,4,7].map(draw)}
      {eyes>0&&[-58,14].map((d,i)=><g key={i} transform={`translate(${d} ${-232}) scale(${eyes})`}><path d="M0 6V-14" stroke={ink} strokeWidth="18"/><circle cy="-36" r="33" fill="#fff" stroke={ink} strokeWidth="7"/><circle cx={-9+look*20} cy={-34+3*sin(t*5)} r="13" fill="#241d49"/><circle cx={-14+look*20} cy="-40" r="4.5" fill="#fff"/></g>)}
      {eyes>0&&<path d={`M-176 -76Q-150 ${-76+34*eyes} -122 -84`} fill="none" stroke={ink} strokeWidth="8" strokeLinecap="round"/>}
      {topping}
    </g>
  </>
}

// ── 場景 ─────────────────────────────────────────────
const gearPath=(r:number,n:number)=>seq(n*4).map(i=>{const a=(i-.5)*PI/(n*2),d=i%4<2?r:r*.8;return `${i?'L':'M'}${(cos(a)*d).toFixed(1)} ${(sin(a)*d).toFixed(1)}`}).join('')+'Z'
const Gear=({x,y,r,n,a,fill,edge}:{x:number;y:number;r:number;n:number;a:number;fill:string;edge:string})=><At x={x} y={y} r={a}><path d={gearPath(r,n)} fill={fill} stroke={edge} strokeWidth="5" strokeLinejoin="round"/><circle r={r*.42} fill="none" stroke={edge} strokeWidth={r*.12}/><circle r={r*.12} fill={edge}/></At>
/** 工廠的大窗戶在哪 */
const WIN={x:286,y:46,w:228,h:190}
/**
 * 鐵手猴的工廠。night 0 白天→1 關燈；gear 齒輪轉多快；lamp 吊燈亮不亮；outside 畫在窗戶外面（會被窗框切齊）；
 * belt 左邊的輸送帶（數字是皮帶走了多遠）
 */
function Factory({t,night=0,lamp=0,gear=1,outside,belt}:{t:number;night?:number;lamp?:number;gear?:number;outside?:ReactNode;belt?:number}){
  const id=useId(),c=(d:string,n:string)=>tint(d,n,night*(1-.45*lamp)),edge=c('#7a5a6a','#1b1c48'),a=t*42*gear
  return <>
    <rect x="-500" y="-500" width="1800" height="860" fill={c('#9fd8cf','#2c3672')}/>
    {seq(26).map(i=><rect key={i} x={-460+i*37%9*200+(i%2)*60} y={-60+i*53%8*50} width="54" height="22" rx="4" fill={c('#8cc9c0','#36427f')}/>)}
    <path d="M-500 268H1300V350H-500Z" fill={c('#6fb4b0','#252d63')}/><path d="M-500 268H1300" stroke={c('#5a9b9a','#1f2656')} strokeWidth="7"/>
    <path d="M-500 20H250V-60M560 -60V24H1300" fill="none" stroke={edge} strokeWidth="26"/><path d="M-500 20H250V-60M560 -60V24H1300" fill="none" stroke={c('#e9a25b','#5a4a86')} strokeWidth="16"/>
    <g><Gear x={96} y={128} r={66} n={11} a={a} fill={c('#f2b544','#6a5a92')} edge={edge}/><Gear x={196} y={82} r={42} n={7} a={-a*11/7+12} fill={c('#ec7f63','#5d4a88')} edge={edge}/><Gear x={194} y={186} r={49} n={8} a={-a*11/8+4} fill={c('#6aa0e0','#46519a')} edge={edge}/></g>
    <clipPath id={id}><rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} rx="10"/></clipPath>
    <g clipPath={`url(#${id})`}>
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill={tint('#8fdcff','#1c1a55',night)}/>
      {night<.5?<><At x={350+14*sin(t*.5)} y={86} s={.5}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff"/></At><At x={466-10*sin(t*.4)} y={116} s={.38}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff"/></At></>
        :<><circle cx="466" cy="92" r="27" fill="#fff3b8"/>{seq(11).map(i=><circle key={i} cx={296+i*61%208} cy={58+i*37%110} r={1.6+i%3} fill="#fff6cf"/>)}</>}
      <path d="M280 214Q340 178 400 208T520 196V250H280Z" fill={tint('#7cc768','#39407e',night)}/>
      {outside}
    </g>
    <g fill="none" stroke={edge}><rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} rx="10" strokeWidth="18"/><rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} rx="10" stroke={c('#fff3dc','#7b78b8')} strokeWidth="9"/></g>
    <rect x={WIN.x-18} y={WIN.y+WIN.h-3} width={WIN.w+36} height="17" rx="6" fill={c('#fff3dc','#7b78b8')} stroke={edge} strokeWidth="5"/>
    <g strokeLinejoin="round" strokeLinecap="round"><rect x="596" y="58" width="208" height="150" rx="10" fill={c('#f3cf97','#4a4384')} stroke={edge} strokeWidth="6"/>{seq(24).map(i=><circle key={i} cx={614+i%8*24} cy={78+(i>>3)*52} r="2.6" fill={edge} opacity=".5"/>)}
      <g stroke={edge} strokeWidth="5" fill={c('#cdd6e6','#7480b6')}><path d="M640 92a17 17 0 1 0 10 0v14h-10zM636 120l3 72h12l3 -72z"/><path d="M682 86h54v24h-54z"/><path d="M702 110h13v84h-13z" fill={c('#d98a4a','#6b5590')}/><path d="M762 84h16v52h-16z"/><path d="M757 136h26v54q-13 12 -26 0z" fill={c('#ec7f63','#6b4a86')}/></g></g>
    <g><path d="M400 -500V-6" stroke={edge} strokeWidth="6"/><path d="M362 18Q366 -16 400 -16T438 18Z" fill={c('#e86a5a','#5d4a88')} stroke={edge} strokeWidth="5"/><circle cx="400" cy="20" r="11" fill={lamp>.5||night<.5?'#fff3a8':'#5a5a92'}/>{lamp>0&&<path d="M366 20H434L620 392H180Z" fill="#ffe9a0" opacity={.2*lamp}/>}</g>
    <path d="M-500 346H1300V700H-500Z" fill={c('#e3b98a','#39376f')}/><path d="M-500 346H1300V362H-500Z" fill={c('#ffd44d','#6b6296')}/>{seq(46).map(i=><path key={i} d={`M${-490+i*40} 346h18l-12 16h-18z`} fill={c('#5a4560','#25245a')}/>)}
    {seq(9).map(i=><path key={i} d={`M${-440+i*190} 398h${56+i%3*20}`} stroke={c('#cf9f6e','#4a4886')} strokeWidth="7" strokeLinecap="round"/>)}
    {belt!==undefined&&<Belt t={t} go={belt} c={c} edge={edge}/>}
  </>
}
/** 輸送帶：從左邊進來，到 x=236 為止，蛋從那裡飛出去 */
function Belt({go,c,edge}:{t:number;go:number;c:(d:string,n:string)=>string;edge:string}){
  return <g stroke={edge} strokeWidth="5" strokeLinejoin="round"><path d="M20 306V376M150 306V376" strokeWidth="15"/><path d="M-120 286H206a21 21 0 0 1 0 42H-120Z" fill={c('#565070','#262350')}/>
    {seq(9).map(i=><g key={i} transform={`translate(${-90+i*37} 307) rotate(${go*2.6})`}><circle r="14" fill={c('#cdd6e6','#7480b6')}/><path d="M0 -8V8" strokeWidth="4"/></g>)}{seq(10).map(i=>{const x=(i*36+go)%360-130;return x<206&&<path key={i} d={`M${x} 281v9`} strokeWidth="7" strokeLinecap="round"/>})}</g>
}
/** 夜裡的路。pan 往右捲多少（往左跑就一直變大）；moon 月亮的位置和大小，在上面坐東西用 moonTop */
function Field({t,pan=0,moon=[640,70,50],face}:{t:number;pan?:number;moon?:[number,number,number];face?:ReactNode}){
  const id=useId(),near=(w:number,span:number,speed:number)=>((w+pan*speed)%span+span)%span-600
  return <>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="350"><stop stopColor="#17154a"/><stop offset=".6" stopColor="#3b3385"/><stop offset="1" stopColor="#8f62b4"/></linearGradient></defs>
    <rect x="-700" y="-900" width="2300" height="1500" fill={`url(#${id})`}/>
    {seq(70).map(i=><circle key={i} cx={-560+i*191%1960} cy={-420+i*83%640} r={1.8+i%3*1.1} fill="#fff6cf" opacity={.65+.3*sin(t*1.6+i)}/>)}
    <g><circle cx={moon[0]} cy={moon[1]} r={moon[2]*1.5} fill="#fff3b8" opacity=".12"/><circle cx={moon[0]} cy={moon[1]} r={moon[2]} fill="#fff0ae" stroke="#e6c46a" strokeWidth="4"/>{[[-.4,-.1,.18],[.25,.35,.22],[.35,-.35,.13],[-.15,.5,.12]].map(([a,b,q],i)=><circle key={i} cx={moon[0]+a*moon[2]} cy={moon[1]+b*moon[2]} r={q*moon[2]} fill="#ecd07a"/>)}</g>{face}
    {seq(8).map(i=><path key={i} d="M-240 0Q-90 -130 40 -76Q150 -120 260 0Z" transform={`translate(${near(i*300,2400,.15)} 330)`} fill={i%2?'#4d4590':'#453d85'}/>)}
    {seq(9).map(i=>{const x=near(i*250,2250,.5),h=62+i*37%46;return i%3===2?<g key={i}><circle cx={x+30} cy={318-h*.5} r="40" fill="#35507c"/><circle cx={x+66} cy={326-h*.3} r="30" fill="#3c5a88"/></g>:<g key={i} stroke="#27235c" strokeWidth="5" strokeLinejoin="round"><rect x={x} y={344-h} width="92" height={h} fill="#5a4a95"/><path d={`M${x-10} ${346-h}L${x+46} ${306-h}L${x+102} ${346-h}Z`} fill="#33296b"/>{[0,1].map(j=><rect key={j} x={x+14+j*38} y={358-h} width="25" height="25" rx="4" fill="#ffd772"/>)}</g>})}
    <path d="M-700 336H1600V700H-700Z" fill="#41698a"/><path d="M-700 336H1600V350H-700Z" fill="#5d8fa8"/>
    <path d="M-700 366H1600V432H-700Z" fill="#544a88"/><path d="M-700 366H1600V374H-700Z" fill="#7568ad"/>
    {seq(22).map(i=>{const x=near(i*105,2310,1);return <g key={i}><path d={`M${x} 408h50`} stroke="#b4a8e0" strokeWidth="7" strokeLinecap="round"/><path d={`M${x+30} 354q4 -16 8 0q6 -13 10 0`} fill="none" stroke="#7fb8c4" strokeWidth="5" strokeLinecap="round"/></g>})}
  </>
}
/** 大樹：(x,y) 樹根。sway 搖幾度；children 畫在樹上（跟著搖） */
const BigTree=({x,y=G-18,size=470,sway=0,children}:{x:number;y?:number;size?:number;sway?:number;children?:ReactNode})=><g transform={`translate(${x} ${y})`}><g transform={`skewX(${-sway*.6}) rotate(${sway*.4})`}><image href="/props/tree.png" x={-.505*size} y={-.955*size} width={size} height={size}/>{children}</g></g>
/** 兩隻手套抱著樹幹：k 0→1 抱上去，rub 蹭 */
function Hugging({t,k=1,rub=0}:{t:number;k?:number;rub?:number}){
  const a=rub*sin(t*9),b=rub*sin(t*9+1.6)
  return <><Glove k="open" x={mix(-150,-92,k)} y={-104+13*a} r={78+7*a} size={172}/><Glove k="open" flip x={mix(160,94,k)} y={-62+13*b} r={-78+7*b} size={172}/></>
}
/** 工廠門口（白天）：左邊是院子，x=430 是牆，右邊是剖開的工廠。crack 牆裂開多少；broken 門被撞開了 */
const DOOR=430
function Yard({t,pan=0}:{t:number;pan?:number}){
  const id=useId(),near=(w:number,span:number,speed:number)=>((w+pan*speed)%span+span)%span-900
  return <><defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-700" x2="0" y2="340"><stop stopColor="#2f7fd8"/><stop offset=".6" stopColor="#6fcbf8"/><stop offset="1" stopColor="#e9fbe4"/></linearGradient></defs>
    <rect x="-1200" y="-1600" width="3200" height="2300" fill={`url(#${id})`}/>
    {seq(9).map(i=><At key={i} x={near(i*300,2700,.12)+12*sin(t*.5+i)} y={30+i*43%110} s={.6+.12*(i%3)}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" opacity=".95"/></At>)}
    {seq(9).map(i=><path key={i} d="M-190 0Q-60 -110 30 -64Q110 -104 210 0Z" transform={`translate(${near(i*300,2700,.25)} 350)`} fill={i%2?'#8fd6a8':'#7cc89a'}/>)}
    <path d="M-1200 342H2000V700H-1200Z" fill="#97d861"/><path d="M-1200 342H2000V354H-1200Z" fill="#bdec85"/><path d="M-1200 372H2000V430H-1200Z" fill="#f0cd98"/><path d="M-1200 372H2000V380H-1200Z" fill="#fff0cf"/>
    {seq(26).map(i=>{const x=near(i*108,2808,1);return <path key={i} d={i%3?`M${x} 360q5 -18 9 0q6 -14 11 0`:`M${x} 414h46`} fill="none" stroke={i%3?'#5fae3f':'#d9ae76'} strokeWidth={i%3?5:7} strokeLinecap="round"/>})}
  </>
}
/** 門口右邊剖開的工廠：先畫 Shop，再畫車和人，最後畫 Wall（門框壓在車上，才看得出卡住） */
const Shop=({t,x=0}:{t:number;x?:number})=><g transform={`translate(${x} 0)`}><path d={`M${DOOR} -40H1500V372H${DOOR}Z`} fill="#8fcfc6"/><path d={`M${DOOR} 268H1500V372H${DOOR}Z`} fill="#6fb4b0"/><path d={`M${DOOR} 268H1500`} stroke="#5a9b9a" strokeWidth="7"/>
  <Gear x={640} y={70} r={58} n={10} a={t*40} fill="#f2b544" edge="#7a5a6a"/><Gear x={733} y={112} r={42} n={7} a={-t*40*10/7+8} fill="#ec7f63" edge="#7a5a6a"/>
  <rect x="830" y="30" width="190" height="150" rx="10" fill="#f3cf97" stroke="#7a5a6a" strokeWidth="6"/><g stroke="#7a5a6a" strokeWidth="5" fill="#cdd6e6"><path d="M872 54h52v24h-52z"/><path d="M891 78h13v80h-13z" fill="#d98a4a"/><path d="M962 52h16v50h-16z"/><path d="M957 102h26v54q-13 12 -26 0z" fill="#ec7f63"/></g>
  <path d={`M${DOOR} 370H1500V700H${DOOR}Z`} fill="#e3b98a"/><path d={`M${DOOR} 370H1500V384H${DOOR}Z`} fill="#ffd44d"/>{seq(27).map(i=><path key={i} d={`M${DOOR+14+i*40} 370h18l-11 14h-18z`} fill="#5a4560"/>)}
  <path d={`M${DOOR-46} -34L${DOOR+30} -92H1500V-34Z`} fill="#d9644a" stroke={ink} strokeWidth="7" strokeLinejoin="round"/></g>
/** 門那一道牆：lintel 是門楣的下緣（車卡住時壓在車頂），crack 0～1 裂縫，hole 撞開了 */
function Wall({x=0,lintel=176,crack=0,hole=0}:{x?:number;lintel?:number;crack?:number;hole?:number}){
  const bottom=mix(lintel,40,hole)
  return <g transform={`translate(${x} 0)`} strokeLinejoin="round"><path d={hole>0?`M${DOOR-22} -34H${DOOR+22}V${bottom}l-9 -14l-10 22l-11 -18l-14 12Z`:`M${DOOR-22} -34H${DOOR+22}V${bottom}H${DOOR-22}Z`} fill="#e98f63" stroke={ink} strokeWidth="7"/>
    {hole<=0&&<><path d={`M${DOOR-22} 10h44M${DOOR-22} 56h44M${DOOR-22} 102h44M${DOOR} 10v46M${DOOR} 102v40`} stroke="#b9603f" strokeWidth="5"/><rect x={DOOR-32} y={bottom-14} width="64" height="20" rx="6" fill="#ffd44d" stroke={ink} strokeWidth="6"/></>}
    {crack>0&&<path d={`M${DOOR} ${bottom-16}l-9 ${-26*crack}l13 ${-20*crack}l-10 ${-26*crack}l8 ${-18*crack}`} fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round"/>}</g>
}

// ── 一、鐵手好大 ─────────────────────────────────────
function Big({t:real}:P){
  const t=stop(real,2.02,.12),{ease:e,k,arc}=timing(t),f=stop(real,2.02,.12)
  const act=poses(t,[[0,'jump'],[.36,'charge'],[.72,'hug'],[1.12,'show'],[1.5,'hug'],[2.02,'show']])
  const rig=t>=2.75&&t<5.35,grow=over(k(2.8,.55))*(1-e(5.02,.33)),mx=track(t,[[0,430],[2.6,430],[3.1,578],[5,578],[5.5,470],[6.2,470]]),fist=t>4.35&&t<4.72
  const hand:Point=lerp([mx-88,258],[286,470],grow),wave=t<4.3?17*sin((t-3.2)*7.4)*e(3.2,.2):0,tap=arc(4.35,.37)
  const end=poses(t,[[5.35,'smug'],[5.72,'happy']])
  return <g transform={shake(f,1.12,.05)}><g transform={shake(f,2.02,.65)}><Cam z={track(t,[[0,1.12],[1,1.12],[2,1.3],[2.6,1.3],[3.2,1],[6.2,1]])} x={track(t,[[0,420],[2.6,420],[3.2,400]])} y={track(t,[[0,235],[2,250],[2.6,250],[3.2,225]])}>
    <Factory t={t}/>
    {!rig&&<C who="ironmonkey" act={t<2.75?act:end} x={mx} t={t} size={M} hop={t<.36?170*(1-(t/.36)**2):t<1.12&&t>.72?14*arc(.72,.4):t>=5.72?30*abs(sin((t-5.72)*8)):26*arc(1.5,.5)} squash={.16*arc(.36,.26)+.1*arc(1.12,.2)+.16*arc(2.02,.3)} r={t<2.75&&act.pose==='hug'?6*sin(t*16):0}/>}
    {rig&&<Rig x={mx} t={t} size={M} lean={4+3*sin(t*3)+10*tap} hop={10*abs(sin(t*4))} squash={.05*sin(t*7)} r={{x:mx+94,y:286+6*sin(t*7),k:'fist',r:-118,flip:true}} l={{x:hand[0],y:hand[1]+16*tap,k:fist?'fist':'open',r:fist?74:wave-4,size:mix(150,480,grow)*(fist?.86:1)}}/>}
    <Dust x={430} y={G} k={k(.36,.6)}/><Sparks x={mx-26} y={266} k={k(1.12,.45)} n={9} reach={110}/><Sparks x={mx-26} y={266} k={k(2.02,.7)} n={22} reach={250}/><Pop x={mx-26} y={266} k={k(2.02,.5)}/>
    {t>3.3&&t<4.3&&[-1,1].map(d=><path key={d} d={`M${286+d*196} ${128}q${d*26} 52 ${d*6} 104`} fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity={.5+.5*sin(t*14.8+d)}/>)}
    <Pop x={276} y={236} k={k(4.42,.4)}/>
  </Cam></g></g>
}

// ── 二、一手做車、一手做蛋糕 ─────────────────────────
const Bench=()=><g strokeLinejoin="round"><path d="M96 330V404M704 330V404" stroke={ink} strokeWidth="34"/><path d="M96 330V404M704 330V404" stroke="#b9703f" strokeWidth="22"/><rect x="26" y="306" width="748" height="34" rx="12" fill="#d98a4a" stroke={ink} strokeWidth="7"/><path d="M44 316H750" stroke="#f3b274" strokeWidth="7" strokeLinecap="round"/></g>
/** 蛋糕，(x,y) 是盤子底。cream 擠了幾坨（0～13）、berry 草莓、wheels 裝上輪子（笑點） */
function Cake({x,y,s=1,cream=13,berry=1,wheels=0,spin=0,r=0}:{x:number;y:number;s?:number;cream?:number;berry?:number;wheels?:number;spin?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}><g stroke={ink} strokeWidth="6" strokeLinejoin="round">
    {wheels>0&&[-52,52].map(d=><g key={d} transform={`translate(${d} 0) scale(${wheels}) rotate(${spin})`}><circle r="29" fill="#2b2440"/><circle r="14" fill="#ffd23f"/><path d="M0 -14V14"/></g>)}
    <g transform={`translate(0 ${-24*wheels})`}><ellipse cy="-2" rx="106" ry="11" fill="#fff"/><rect x="-84" y="-66" width="168" height="62" rx="14" fill="#ffd982"/><rect x="-58" y="-116" width="116" height="54" rx="14" fill="#ffb3c4"/>
      {seq(Math.min(8,cream)).map(i=><circle key={i} cx={-77+i*22} cy="-64" r="14" fill="#fff"/>)}{seq(Math.max(0,cream-8)).map(i=><circle key={i} cx={-48+i*24} cy="-116" r="14" fill="#fff"/>)}
      {berry>0&&<At x={0} y={-140} s={berry}><path d="M0 18C-34 -4 -20 -28 0 -20C20 -28 34 -4 0 18Z" fill="#ff4d5e"/><path d="M-12 -21Q0 -32 12 -21" fill="none" stroke="#58a83c" strokeWidth="9" strokeLinecap="round"/></At>}</g>
  </g></At>
}
const HITS=[.45,.82,1.19,1.56,1.93,2.3,2.67]
function Make({t}:P){
  const {k,ease:e,arc}=timing(t),X=400,busy=t<3.05,mad=t>=3.05&&t<4.15,done=t>=4.15
  const S=392,n=HITS.filter(h=>t>=h+.02).length,since=t-(HITS[n-1]??-9),next=HITS[n]??HITS[HITS.length-1]
  const down=busy?1-clamp((next-t)/.17)*.999+0:0,strike=busy?Math.max(since<.1&&since>=0?1:0,next-t<.17&&next>t?down:0):0
  const order=[0,2,3,1,4,5,7,6,8],have=(i:number)=>done||order.indexOf(i)<=(busy?n+1:8)
  const cream=busy?Math.floor(1+(t-.35)*4.6):13,cx=620+62*sin(t*7),show=e(4.15,.25)
  const l:Hand=busy?{x:mix(214,204,strike),y:mix(130,214,strike),k:'fist',r:-90+14*(1-strike)}:mad?{x:210+110*sin(t*31),y:210+50*cos(t*27),k:'fist',r:-60+50*sin(t*24)}:{x:mix(240,274,show),y:mix(210,112,show)+6*sin(t*12),k:'open',r:-34+8*sin(t*10)}
  const r:Hand=busy?{x:cx,y:128+8*sin(t*14),k:'claw',size:128}:mad?{x:590+110*sin(t*29+2),y:200+50*cos(t*33),k:'claw',r:40*sin(t*22)}:{x:mix(560,526,show),y:mix(200,112,show)+6*sin(t*12+1),k:'open',flip:true,r:34+8*sin(t*10+1)}
  const roll=e(4.95,1.1),laugh=t>=5
  return <Cam z={track(t,[[0,1.04],[3.05,1.08],[4.1,1.16],[4.4,1.06],[6.2,1.04]])} y={track(t,[[0,218],[4.1,226],[4.6,216]])}><g transform={mad?`translate(${4*sin(t*40)} ${3*sin(t*33)})`:undefined}>
    <Factory t={t} gear={mad?3:1.4} outside={t>5.35?<C who="inkthief" act={still('peek')} right={false} x={mix(326,345,e(5.35,.4))} y={410-e(5.35,.35)*110} size={250} t={t} shadow={false} aura={1}/>:undefined}/>
    {laugh?<C who="ironmonkey" act={poses(t,[[5,'surprised'],[5.55,'laugh']])} x={X+78*e(5,.35)} y={396} t={t} size={S} hop={t<5.55?30*arc(5,.35):12*abs(sin(t*11))} shadow={false}/>
      :<Rig x={X} y={396} t={t} size={S} shadow={false} lean={busy?5*sin(t*8.5):mad?7*sin(t*30):0} squash={busy?.05*strike:.04*sin(t*22)}/>}
    <Bench/>
    <At x={0} y={0}><Car x={mix(182,182,roll)} y={306-(done?16*abs(sin(t*9))*(1-e(5.6,.3)):0)} s={.62+.06*arc(4.15,.3)} t={t} squash={.12*(since<.12&&since>=0&&busy?1:0)} shadow={false} part={i=>have(i)?{x:0,y:0,s:order.indexOf(i)===n+1&&busy?over(clamp(since/.2)):1}:null}
      topping={done&&<g stroke={ink} strokeWidth="7">{seq(9).map(i=><circle key={i} cx={-52+i*23} cy="-232" r="21" fill="#fff"/>)}<path d="M36 -248V-296" stroke="#5fb4ff" strokeWidth="17" strokeLinecap="round"/><path d={`M36 ${-306}q-15 -14 0 ${-34-5*sin(t*13)}q15 20 0 34z`} fill="#ffb52b" strokeWidth="5"/><path d="M110 -246C80 -266 92 -290 110 -282C128 -290 140 -266 110 -246Z" fill="#ff4d5e" strokeWidth="5"/></g>}/></At>
    <Cake x={mix(620,1010,roll)} y={306-(done?14*abs(sin(t*9+1)):0)} s={1.02+.08*arc(4.15,.3)} cream={Math.max(0,Math.min(13,cream))} berry={busy?0:1} wheels={done?over(k(4.15,.25)):0} spin={roll*900} r={-8*arc(4.95,.4)}/>
    {!laugh&&<Arms x={X} y={396} size={S} t={t} l={l} r={r}/>}
    {busy&&<g><path d={`M${cx-22} 218H${cx+22}L${cx+5} 262H${cx-5}Z`} fill="#fff" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>{cream<13&&<path d={`M${cx} 262V${cream<9?238+18*sin(t*20)+18:262}`} stroke="#fff" strokeWidth="9" strokeLinecap="round"/>}</g>}
    {busy&&n>0&&<Sparks x={186} y={236} k={clamp(since/.34)} n={9} reach={120}/>}
    {/* 太快了，手多到看不清楚：手和奶油、輪子到處飛 */}
    {mad&&<g>{seq(9).map(i=>{const a=t*(8+i%3*2)+i*.7;return <Dust key={i} x={400+270*cos(a)} y={250+56*sin(a*1.3)} k={((t*2.3+i*.23)%1)*.9+.05} s={1.1}/>})}{seq(6).map(i=>{const a=-t*13+i*PI/3;return <Glove key={i} k={(['fist','open','claw'] as const)[i%3]} by="mid" x={400+270*cos(a)} y={214+84*sin(a)} size={118} r={a*60} flip={i%2>0}/>})}</g>}
    <Pop x={182} y={196} k={k(4.15,.5)}/><Pop x={620} y={210} k={k(4.2,.5)} color="#ff9ad0"/>
    {t>5&&t<6.2&&<Dust x={mix(620,1010,roll)-90} y={300} k={(t*2.4)%1} s={.6}/>}
  </g></Cam>
}
/** 只有兩隻手（身體在工作台後面，手要畫在台子前面） */
function Arms({x,t,l,r,y=384,size=M}:{x:number;t:number;l:Hand;r:Hand;y?:number;size?:number}){
  const {pulse}=useContext(Tap),sh=(nx:number):Point=>[x+(nx-.5)*size,y-.44*size-32*pulse+2*sin(t*5)]
  return <>{([[l,.4],[r,.525]] as const).map(([h,nx],i)=><g key={i}><Sleeve a={sh(nx)} b={[h.x,h.y]} w={size*.062}/><HandArt h={h} y={h.y} size={size}/></g>)}</>
}

// ── 三、偷字怪在窗外比手 ─────────────────────────────
function Want({t}:P){
  const {k,ease:e,arc,span}=timing(t),act=poses(t,[[0,'peek'],[1.55,'surprised'],[2.35,'reach'],[3.95,'think'],[4.75,'happy'],[5.7,'peek']])
  const x=track(t,[[0,345],[.5,432],[.95,372],[1.45,452],[2.3,470],[3.9,470],[4.4,404],[6.2,404]]),y=358-track(t,[[0,58],[.4,62],[5.75,62],[6.15,-60]])-(t>4.75&&t<5.7?16*abs(sin(t*10)):0)
  const g=span(1.35,4,.35),flex=t>3&&t<3.42,S=250
  const eye=span(4.8,5.75,.2)
  return <Cam z={track(t,[[0,1],[.9,1.72],[2.4,1.72],[3,1.9],[3.9,1.9],[4.7,2.05],[6.2,2.05]])} x={track(t,[[0,400],[2.4,400],[3,404],[6.2,402]])} y={track(t,[[0,225],[.9,150],[6.2,146]])}>
    <Factory t={t} outside={<>
      <Glow x={x} y={150} r={150} t={t} color="#cdbdff" k={.8+.5*eye}/>
      <C who="inkthief" act={act} x={x} y={y} right={t<.5||t>.95&&t<1.5} size={S} t={t} shadow={false} r={t>2.35&&t<3.95?5*sin(t*6):act.pose==='think'?-8*e(4,.4):0}/>
      {eye>0&&[[-17,-.622],[-4,-.63]].map(([dx,ny],i)=><Star key={i} x={x+dx} y={y+ny*S} s={(5+2*sin(t*9+i*2))*eye} r={t*60}/>)}
    </>}/>
    {/* 鐵手猴在屋裡忙，大手一下子搭到窗台上：兩隻手剛好並排 */}
    {g>0&&<g><Sleeve a={[mix(150,232,g),340]} b={[mix(180,312,g),mix(336,256,g)]} w={24} bend={10}/><Glove k={flex?'fist':'open'} x={mix(180,312,g)} y={mix(330,flex?246:252,g)+3*sin(t*7)} r={flex?78:-10+4*sin(t*5)} size={flex?172:196}/></g>}
    {t>2.5&&t<3.9&&<g opacity={span(2.55,3.75,.2)} stroke="#ffe14d" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M214 66V244M203 66h22M203 244h22"/><path d="M386 192V220M377 192h18M377 220h18" stroke="#fff"/></g>}
    {t>4.75&&t<5.8&&seq(6).map(i=>{const u=(t*.9+i*.17)%1,a=i*PI/3+.4;return <Star key={i} x={x+cos(a)*(50+60*u)} y={150+sin(a)*(34+44*u)} s={12*sin(PI*u)} fill={i%2?'#ffe14d':'#fff'} r={t*50}/>})}
    <Pop x={312} y={160} k={k(1.7,.35)}/>
  </Cam>
}

// ── 四、打、接 ───────────────────────────────────────
const HIT=1.5
function DoHit({t:real,power}:P){
  const t=stop(real,HIT,.14),{ease:e,k,arc}=timing(t),W=276,MX=606
  const act=poses(t,[[0,'smug'],[.28,'charge'],[1.12,'punch'],[1.95,'reach'],[2.95,'happy'],[3.95,'surprised'],[4.35,'catch'],[5,'know'],[5.35,'surprised'],[6.4,'know'],[7.1,'laugh']])
  const tile=k(.5,.42),slam=k(1.12,HIT-1.12),up=e(1.72,.3),big=210+170*power,fly=170+130*power
  const fx=mix(MX-120,W,Math.min(1,slam*1.6)),fy=slam<.45?mix(180,40,slam/.45):mix(40,322,((slam-.45)/.55)**2)
  const spot:Point[]=[[-6,-50],[62,-128],[-206,-46],[196,-46],[-128,-112],[-60,-112],[150,-112],[-176,-112],[0,-98]],tilt=[-3,188,30,-50,90,34,-120,150,0]
  const part=(i:number)=>{
    const rest=t<HIT?1:0,go=2.08+i*.09,u=e(go,.3),a=i*2.3,air:Point=[cos(a)*(150+40*power),-fly*(.5+.5*((i*.618)%1))]
    if(i===8)return {x:0,y:0,s:over(k(2.86,.2))}
    const lie:Point=[spot[i][0]-PIVOT[i][0],spot[i][1]-PIVOT[i][1]]
    if(rest)return {x:lie[0],y:lie[1],r:tilt[i]}
    const f=clamp((t-HIT)/.42),q=1-(1-f)**2
    return {x:mix(mix(lie[0],air[0],q),0,u),y:mix(mix(lie[1],air[1]+10*sin(t*6+i),q),0,u),r:mix(tilt[i]+(t-HIT)*260*(i%2?1:-1),0,u),s:1+.2*arc(go+.24,.16)}
  }
  const dash=k(5.62,.5),rev=t>5.1&&t<5.62,cx=W-900*dash*dash,out=t>=6.2,bolt=k(3.6,.4),flick=k(5.02,.2),wx=mix(240,560,k(6.25,1.35))
  return <g transform={shake(t,HIT,power)}><Cam z={track(t,[[0,1],[.9,1.04],[1.3,1.1],[1.7,1.1],[2.6,1],[8,1]])} x={track(t,[[0,400],[1.3,372],[2.6,400]])}>
    <Factory t={t} gear={t>2&&t<3?2.6:1} outside={out&&<Car x={wx} y={226-10*abs(sin(t*13))} s={.32} t={t} spin={t*500} shadow={false}/>}/>
    {!out&&<g transform={rev?`translate(${5*sin(t*52)} ${3*sin(t*61)})`:undefined}><Car x={cx} t={t} part={t<3?part:undefined} s={1} spin={-dash*900} squash={.16*arc(2.96,.3)+.1*arc(3.3,.25)} r={rev?3*sin(t*30):-6*arc(5.62,.3)} shadow={t>=2.9}/></g>}
    <C who="ironmonkey" act={act} x={track(t,[[0,MX],[1.12,MX+14],[1.45,MX-34],[1.95,MX]])} t={t} size={M} hop={(t>1.12&&t<1.95?70*arc(1.12,.8):0)+(act.pose==='happy'?34*abs(sin(t*8)):0)+26*arc(5.35,.35)+(t>7.1?12*abs(sin(t*11)):0)} squash={.1*e(.3,.5)*(t<1.12?1:0)} r={t>.4&&t<1.12?4*sin(t*34)*(.4+power*.6):0}/>
    {/* 字先飛進拳頭，拳頭變大、從天上捶下來 */}
    {t<.95&&<Tile char="打" x={mix(400,MX-78,tile)} y={mix(96,286,tile)-90*sin(PI*tile)} size={132*(1-.35*tile)} r={-360*tile} hot="rad"/>}
    {t>=.95&&t<1.12&&<Glow x={MX-78} y={270} r={110} t={t}/>}
    {t>=1.12&&up<1&&<g opacity={1-up}><Fist x={fx} y={mix(fy,60,up)} size={big*(.45+.55*Math.min(1,slam*1.5))} r={-90} speed={slam<1?slam:0}/>{slam>.3&&<Tile char="打" x={fx} y={mix(fy,60,up)-big*.06} size={big*.5} hot="rad" color="#ffb52b" bare/>}</g>}
    <Flash c="打" x={556} y={84} t={t} a={1.98} b={3.3} size={124} card/>
    <Impact x={W} y={352} k={k(HIT,.5)} power={power}/><Dust x={W} y={G} k={k(HIT,.7)} s={1.2+power}/><Sparks x={W} y={340} k={k(HIT,.7)} n={18} reach={190+160*power}/>
    {seq(9).map(i=><Pop key={i} x={W+PIVOT[i][0]} y={G+PIVOT[i][1]} k={k(2.32+i*.09,.22)}/>)}
    <Waves x={W-130} y={G-168} k={k(3.02,.5)} reach={150}/><Waves x={W-130} y={G-168} k={k(3.42,.5)} reach={150}/>
    {/* 還多一顆螺絲：掉在頭上，彈回車裡，車就醒了 */}
    {t>=3.6&&flick<1&&(()=>{const p:Point=flick>0?lerp([MX-94,173],[W+150,260],flick):bolt<1?[MX-20,mix(-40,112,bolt*bolt)]:toss([MX-20,112],t>4.93?[MX-94,173]:[MX-66,226],t>4.93?1:k(4,.42),70);return <At x={p[0]} y={p[1]+(t>4.45&&flick<=0?5*sin(t*8):0)} r={t*300} s={1.35}><path d="M-17 0L-9 -16H9L17 0L9 16H-9Z" fill="#cdd6e6" stroke={ink} strokeWidth="6" strokeLinejoin="round"/><circle r="6" fill={ink}/></At>})()}
    <Pop x={MX-20} y={112} k={k(4,.35)}/><Pop x={W+150} y={262} k={k(5.22,.35)}/><Mark x={MX+96} y={150} s={1.1*over(k(4.45,.2))*(1-k(4.95,.1))} ask r={-10}/>
    {(rev||dash>0)&&t<6.4&&seq(4).map(i=><Dust key={i} x={(rev?W:W-60)+200-i*50*dash} y={G-20} k={(t*2.1+i*.25)%1} s={.8}/>)}
    {out&&<Waves x={wx-40} y={170} k={(t*1.8)%1} reach={70}/>}
  </Cam></g>
}
function DoCatch({t:real,power}:P){
  const t=stop(real,HIT,.1),{ease:e,k,arc}=timing(t),MX=530,n=6+2*Math.round(4*power),gap=2.35/n
  const wob=track(t,[[0,0],[2.4,.2],[4,1],[5,.55],[5.4,.4],[6.3,.4],[6.6,1],[8,1]]),lean=5*wob*sin(t*3.6)+(t>4.3&&t<6.3?8*e(4.4,.4)-8*e(6.2,.2):0),x=MX+26*wob*sin(t*1.8)*(t<5?1:0)
  const ready=e(.55,.4),tile=k(.42,.5),catchT=(i:number)=>HIT+i*gap,egg=62
  const side=(i:number)=>i%2,mine=(s:number)=>seq(n).filter(i=>side(i)===s)
  const bump=(s:number)=>mine(s).reduce((a,i)=>a+arc(catchT(i)-.02,.2),0)
  const L:Point=[mix(x-92,x-150,ready),mix(300,268,ready)+16*bump(0)+5*sin(t*4)],R:Point=[mix(x+84,x+140,ready),mix(300,262,ready)+16*bump(1)-5*sin(t*4)]
  const palm=(s:number):Point=>s?[R[0],R[1]-66]:[L[0],L[1]-66]
  /** 塔上第 j 顆：越上面晃得越大 */
  const seat=(s:number,j:number):Point=>{const p=palm(s);return [p[0]+(wob*11*sin(t*4.4+s*2)+lean*.9)*j*.55+(j%2?5:-5),p[1]-2-j*mix(45,54,e(6.6,.5))]}
  const hatch=(i:number)=>6.62+((i*5)%n)*.6/n
  const nose:Point=[x-42+lean*2.6,214],fall=k(4.35,.68),last=t>=4.35
  return <g transform={shake(t,HIT,.25*power)}><Cam z={track(t,[[0,1],[1.6,1],[3.6,.9-.08*power],[4.6,.9-.08*power],[5.1,1.3],[6.3,1.3],[6.8,.9],[8,.9]])} x={track(t,[[0,400],[4.6,430],[5.1,500],[6.3,500],[6.8,440]])} y={track(t,[[0,225],[1.6,225],[3.6,184],[4.6,184],[5.1,214],[6.3,214],[6.8,188]])}>
    <Factory t={t} belt={t<.9?t*60:54+(t-.9)*(t<4.3?300:0)+(t>=4.3?1020:0)} gear={t>.9&&t<4?3:1}/>
    {/* 皮帶上排隊的蛋 */}
    {t<4.1&&seq(6).map(i=>{const q=((t<.9?t*60:54+(t-.9)*300)+i*62)%372-140;return q<196&&<Art key={i} name="prop:egg" x={q} y={262} size={52} r={6*sin(t*20+i)}/>})}
    <Rig x={x} t={t} size={M} lean={lean} squash={.05*(bump(0)+bump(1))+.06*arc(5.02,.3)} hop={14*arc(.55,.35)} shadow
      l={{x:L[0],y:L[1],k:t<HIT?'open':'claw',r:t<HIT?-24:180,size:t<HIT?undefined:148}} r={{x:R[0],y:R[1],k:t<HIT?'open':'claw',r:t<HIT?24:180,flip:true,size:t<HIT?undefined:148}}/>
    {t<.95&&<Tile char="接" x={mix(400,x-150,tile)} y={mix(96,196,tile)-60*sin(PI*tile)} size={132*(1-.4*tile)} r={-360*tile} hot="rad"/>}
    {t>=.92&&t<HIT&&<Glow x={L[0]} y={L[1]-60} r={80} t={t}/>}
    {/* 一顆一顆：從皮帶飛出來，左接、右接，疊上去 */}
    {seq(n).map(i=>{const at=catchT(i),u=k(at-.5,.5),s=side(i),j=i>>1;if(u<=0)return null
      const home=seat(s,j),p=u<1?toss([216,250],home,u,110+j*14+(s?50:0)):home,h=t>=hatch(i)
      return <Art key={i} name={h?'prop:egg-chick':'prop:egg'} x={p[0]} y={p[1]-(h?9*abs(sin(t*10+i)):0)-(h?12:0)} size={h?egg*1.3:egg} r={u<1?t*500:h?8*sin(t*9+i):wob*7*sin(t*4+j)}/>})}
    <Pop x={palm(0)[0]} y={palm(0)[1]} k={k(HIT,.4)}/>{seq(n).map(i=>i>0&&<Pop key={i} x={seat(side(i),i>>1)[0]} y={seat(side(i),i>>1)[1]} k={k(catchT(i),.22)}/>)}
    <Flash c="接" x={196} y={86} t={t} a={HIT+.05} b={3.2} size={124} card/>
    {/* 最後一顆：飛到看不見，掉下來停在鼻子上；殼破了，是小雞 */}
    {last&&(()=>{const p:Point=fall<1?[mix(216,nose[0],fall),fall<.5?mix(250,-120,1-(1-fall*2)**2):mix(-120,nose[1]-22,(fall*2-1)**2)]:[nose[0]+(t<6.2?3*sin(t*24)*e(5.6,.4):0),nose[1]-22-(t>6.3?6*abs(sin(t*10)):0)];const c=t>=6.25;return <Art name={c?'prop:egg-chick':t>5.75?'prop:egg-crack':'prop:egg'} x={p[0]} y={p[1]-(c?10:0)} size={c?92:t>5.75?64:56} r={fall<1?t*620:c?6*sin(t*8):12*sin(t*5)}/>})()}
    <Pop x={nose[0]} y={nose[1]-20} k={k(5.03,.35)}/><Pop x={nose[0]} y={nose[1]-26} k={k(6.25,.4)}/>
    {t>5.1&&t<6.2&&sides.map(d=><path key={d} d={`M${x+d*92-20} ${150+(t*40)%30}q-9 15 0 19q9 -4 0 -19z`} fill="#8fdcff" stroke="#3f8fc4" strokeWidth="3" opacity={e(5.2,.2)}/>)}
  </Cam></g>
}

// ── 五、半夜偷走鐵手 ─────────────────────────────────
/** 睡著的鐵手猴：戴著護目鏡、拿著扳手就睡著了，鼻子有泡泡 */
function Asleep({t,x,bubble=1}:{t:number;x:number;bubble?:number}){
  const b=(.62+.38*sin(t*2.6))*bubble
  return <><C who="ironmonkey" act={still('bare-build')} x={x} t={t} size={M} r={-4+3*sin(t*1.3)} squash={.03*sin(t*2.6)}
    over={fit=>{const [a,c]=fit(.375,.6);return bubble>0&&<g><circle cx={a-20*b} cy={c+16*b} r={24*b} fill="#c9f1ff" stroke="#6fb8dd" strokeWidth="4" opacity=".92"/><circle cx={a-27*b} cy={c+8*b} r={6*b} fill="#fff"/></g>}}/>{bubble>0&&<Zzz x={x+34} y={136} s={.95} t={t}/>}</>
}
type Held=Hand&{k:keyof typeof GRIP}
function Night({t}:P){
  const {ease:e,k,arc,span}=timing(t),MX=640,take=1.62,got=t>=take
  const act=poses(t,[[0,'peek'],[1.42,'grab'],[2.15,'laugh'],[2.75,'sneak'],[3.12,'scared'],[3.86,'flee']])
  const x=track(t,[[0,400],[.75,400],[1.4,322],[1.62,300],[2.1,330],[2.7,340],[3.12,372],[3.8,372],[3.86,372],[4.1,300],[4.55,-260]]),climb=e(.05,.65)
  const flip=t>=2.6&&t<3.86,yy=mix(330,G,climb),tip=act.pose==='sneak'||act.pose==='peek'&&t>.7?12*abs(sin(t*9)):0
  const wake=t>=4.72,monkey=poses(t,[[4.72,'bare'],[5.08,'bare-shock'],[5.72,'bare-run']]),near=e(4.6,.55)
  // 兩隻手套：先在檯子上，被抱走；中途一隻指頭自己動，敲到扳手
  const twitch=span(2.35,3.1,.15),box:Point=[190,300]
  const hold=(d:number):Hand=>got?{x:x+(flip?1:-1)*(act.pose==='grab'?(d<0?152:122):d<0?96:-86),y:G-(act.pose==='grab'?(d<0?92:66):d<0?92:74)+5*sin(t*8+d)-tip,k:twitch>.4&&d<0?(sin(t*22)>0?'open':'fist'):'open',r:act.pose==='grab'?d*8-20:(flip?1:-1)*(d<0?34:-32)}:{x:box[0]+d*48,y:box[1]-6,k:'open',r:d*9+(t>1.2?4*sin(t*26):0)}
  return <Cam z={mix(track(t,[[0,1.05],[.9,1.05],[1.7,1.16],[2.9,1.12],[3.8,1.06],[4.4,1]]),1.42,near)} x={mix(track(t,[[0,400],[.9,390],[1.7,346],[2.9,372],[4.4,400]]),584,near)} y={mix(track(t,[[0,218],[1.7,250],[4.4,225]]),238,near)}>
    <Factory t={t} night={1} gear={.12} outside={climb<.5&&<C who="inkthief" act={still('peek')} x={400} y={mix(420,330,climb*2)} size={270} t={t} shadow={false} aura={1}/>}/>
    <path d="M294 46H506L560 420H170Z" fill="#cfd8ff" opacity=".13"/>
    <g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M112 300V396M268 300V396" strokeWidth="16"/><rect x="92" y="290" width="196" height="24" rx="8" fill="#8a6bb0"/></g>
    <g stroke={ink} strokeLinecap="round"><path d="M478 352V396" strokeWidth="18"/><path d="M448 350H510" strokeWidth="18"/><path d="M448 350H510" stroke="#8a6bb0" strokeWidth="8"/></g>
    {!got&&<Glow x={190} y={236} r={100} t={t} color="#ffdf7a"/>}
    {!got&&sides.map(d=><Glove key={d} {...hold(d) as Held} flip={d>0} size={150}/>)}
    {!wake&&<Asleep t={t} x={MX+(t>3.12?8*arc(3.12,.4):0)} bubble={t<4.62?1:0}/>}
    {climb>=.5&&t<4.6&&<C who="inkthief" act={act} x={x} y={yy} right={flip} size={T} t={t} aura={1} hop={tip+30*arc(3.12,.3)} squash={.14*arc(.68,.3)} r={act.pose==='scared'?3*sin(t*40):0}/>}
    {got&&t<4.6&&sides.map(d=><Glove key={d} {...hold(d) as Held} flip={flip?d<0:d>0} size={138}/>)}
    {/* 手指頭自己亂動，敲到桌上的鐵杯：匡啷 */}
    {(()=>{const u=k(3.05,.5);return <At x={mix(476,500,u)} y={mix(322,G-14,u*u)-(u>0&&u<1?50*sin(PI*u):0)-bounce(t-3.55,16)} r={u*200}><path d="M-17 -24H17L13 22H-13Z" fill="#cdd6e6" stroke={ink} strokeWidth="6" strokeLinejoin="round"/></At>})()}
    <Waves x={500} y={G-30} k={k(3.55,.5)} dir={-90} reach={90}/><Mark x={x-96} y={170} s={1.15*over(k(3.14,.18))*(1-k(3.8,.1))}/>
    <Pop x={MX-52} y={G-110} k={k(4.62,.35)} color="#c9f1ff"/>
    {wake&&<C who="ironmonkey" act={monkey} x={MX+(t>5.08&&t<5.72?3*sin(t*36):0)-e(5.72,.6)*190} t={t} size={M} hop={34*arc(5.08,.32)+(t>5.72?24*abs(sin(t*13)):0)} r={t<5.08?6*sin(t*9):0}/>}
    {t>5.08&&sides.map(d=><Mark key={d} x={MX-14+d*96} y={188-12*abs(sin(t*7+d))} s={.9*over(k(5.12+.1*(d+1),.2))*(1-k(5.7,.1))} r={d*16}/>)}
    {t>3.86&&t<4.6&&<g opacity=".8"><Speed t={t} k={.5}/></g>}
  </Cam>
}

// ── 六、鐵手自己跑了 ─────────────────────────────────
/** 跑多快；喊停的那一頁 1.7 秒煞住，剛好停在大樹旁邊（那時 pan 是 0） */
const RUN=620,BRAKE=1.7
const brake=(t:number)=>-RUN*BRAKE/2*(1-Math.min(1,t/BRAKE))**2
const wildPan=(t:number)=>{const end=-RUN*BRAKE/2,p0=end-RUN*(.35+4.7),u=Math.max(0,t-.8);return u<.7?p0+RUN*u*u/1.4:p0+RUN*(.35+u-.7)}
/** 搶來的東西：0 牛、1 車、2 招牌、3 路燈。(x,y) 是底部中間 */
function Loot({i,x,y,r=0,s=1,flip=false,lit=0}:{i:number;x:number;y:number;r?:number;s?:number;flip?:boolean;lit?:number}){
  return <At x={x} y={y} r={r} s={s} w={flip?-1:1}>{i===0?<image href="/props/cow-stand.png" x="-80" y="-152" width="160" height="160"/>:i===1?<image href="/props/car-blue.png" x="-90" y="-172" width="180" height="180"/>
    :i===2?<g stroke={ink} strokeLinejoin="round"><path d="M0 0V-70" strokeWidth="17"/><path d="M0 0V-70" stroke="#cdd6e6" strokeWidth="7"/><circle cy="-92" r="38" fill="#f04e3e" strokeWidth="6"/><rect x="-23" y="-100" width="46" height="16" rx="5" fill="#fff" stroke="none"/></g>
    :<g stroke={ink} strokeLinejoin="round">{lit>0&&<path d="M-52 -146L-128 0H24Z" fill="#fff0a0" stroke="none" opacity={.38*lit}/>}<path d="M0 0V-150Q0 -176 -26 -176H-46" fill="none" strokeWidth="19" strokeLinecap="round"/><path d="M0 0V-150Q0 -176 -26 -176H-46" fill="none" stroke="#7fb0c9" strokeWidth="8" strokeLinecap="round"/><path d="M-20 0H20" strokeWidth="15" strokeLinecap="round"/><path d="M-76 -152Q-74 -184 -50 -184T-24 -152Z" fill="#46518e" strokeWidth="6"/><ellipse cx="-50" cy="-148" rx="19" ry="9" fill={lit>0?'#fff6b8':'#b9bfe0'} strokeWidth="5"/></g>}</At>
}
/** 疊在手上的位置（離手心多遠）：越上面晃得越大 */
const PILED:[number,number,number,number][]=[[0,10,0,1],[6,-114,-4,.94],[-42,-206,-10,.86],[44,-202,8,.62]]
/** 上面那隻手舉東西的手心、下面那隻手腕 */
const PALM:Point=[306,118]
/** 鐵手套拖著偷字怪跑：一隻用兩根手指跑，一隻舉著搶來的東西。got(i) 是第 i 樣搶到後過了幾秒（負的還沒） */
function Runaway({t,got,go=1,dip=0,heave=0,x=0}:{t:number;got:(i:number)=>number;go?:number;dip?:number;heave?:number;x?:number}){
  const hop=(48+20*abs(sin(t*9)))*go+18*(1-go),wx=x+381,wy=G-hop-118,sway=5*sin(t*5)*go+3*sin(t*3)
  return <>
    <C who="inkthief" act={still('grab')} x={x+500} size={360} t={t} hop={hop} aura={1.6} r={4*sin(t*9)*go} squash={.03*sin(t*18)*go}
      over={fit=>{const [a,b]=fit(.358,.583),[c,d]=fit(.291,.607);return <g fill="#ffd21f" stroke="#2a1f55" strokeWidth="4"><circle cx={a} cy={b} r="17"/><circle cx={c} cy={d} r="10.5"/><g fill="#2a1f55" stroke="none"><circle cx={a-5} cy={b+3*sin(t*11)} r="5"/><circle cx={c-3} cy={d+2*sin(t*11)} r="3.6"/></g></g>}}/>
    <Glove k="walk" x={wx+8} y={G-172-14*abs(sin(t*15))*go} size={214} r={15*sin(t*15)*go}/>
    {seq(4).map(i=>{const s=got(i);if(s<.42)return null;const [px,py,pr,ps]=PILED[i],h=1+i*.6;return <Loot key={i} i={i} x={PALM[0]+x+px+sway*h*1.7} y={PALM[1]+py-heave*(26+12*i)-10*abs(sin(t*18+i))*go-24*Math.exp(-(s-.42)*5)*abs(sin((s-.42)*14))} r={pr+sway*h*.9} s={ps} lit={1}/>})}
    <Glove k="claw" x={wx} y={wy} size={196} r={mix(154,58,dip)+sway*.5}/>
  </>
}
const GRABS=[1.85,2.85,3.75,4.55]
function Wild({t}:P){
  const {ease:e,k,arc,span}=timing(t),pan=wildPan(t),go=e(1.15,.35),off=t>=1.18
  const act=poses(t,[[0,'flee'],[.36,'happy'],[.86,'surprised']]),x=track(t,[[0,690],[.36,470],[.86,470],[1.18,500]]),pull=e(.86,.32)
  const dip=GRABS.reduce((a,g)=>a+arc(g-.3,.6),0),heave=GRABS.slice(1).reduce((a,g)=>a+arc(g-.12,.5),0)
  // 剛戴上：手套在他手上，自己扭來扭去
  const worn=(i:number):Point=>{const [nx,ny]=HAND[act.pose]?.[i]??HAND.happy[i];return [x+(nx-.5)*T,G+(ny-.953)*T-(act.pose==='happy'?30*abs(sin((t-.36)*9)):0)]}
  const z=track(t,[[0,1.08],[.9,1.08],[1.5,.94],[2.6,.88],[3.2,.76],[3.9,.68],[6.2,.68]])
  return <Cam z={z} x={track(t,[[0,430],[1.5,400],[5,410],[6.2,410]])} y={track(t,[[0,235],[1.5,215],[2.6,176],[3.2,110],[3.9,72],[6.2,76]])}>
    <Field t={t} pan={pan} moon={[660,-60,66]}/><Speed t={t} k={.5*go}/>
    {/* 路過看到什麼拿什麼 */}
    {GRABS.map((g,i)=>{const s=t-g,wait=218-(g-t)*RUN;if(s>=.42||wait<-500)return null
      if(s<0)return <g key={i}><Loot i={i} x={wait} y={G-6} r={i===0&&s>-.5?6*sin(t*30):0} lit={1}/>{i===0&&s>-.6&&<Mark x={wait-20} y={G-170} s={.9}/>}</g>
      const u=s/.42,[a,b]=toss([218,G-6],[PALM[0]+PILED[i][0],PALM[1]+PILED[i][1]],u,60);return <Loot key={i} i={i} x={a} y={b} r={-360*u} s={mix(1,PILED[i][3],u)} lit={1}/>})}
    {!off?<><C who="inkthief" act={act} x={x} t={t} size={T} aura={1} hop={act.pose==='happy'?30*abs(sin((t-.36)*9)):0} r={act.pose==='surprised'?5*sin(t*44):0}/>
      {[0,1].map(i=>{const p=worn(i),q:Point=i?[389,G-172]:[381,G-166],a=lerp(p,q,pull),deg=HAND.happy[i][2];return <Glove key={i} k={act.pose==='surprised'?(i?'walk':'claw'):sin(t*16+i)>0?'open':'fist'} x={a[0]} y={a[1]} size={mix(150,i?214:196,pull)} r={act.pose==='surprised'?mix(i?0:180,i?0:154,pull)+16*sin(t*30+i*2):(sin(t*16+i)>0?deg:deg+90)} flip={i===1&&act.pose!=='surprised'}/>})}</>
      :<Runaway t={t} got={i=>t-GRABS[i]} go={go} dip={dip} heave={heave}/>}
    {GRABS.map((g,i)=><Pop key={i} x={218} y={G-60} k={k(g-.02,.3)}/>)}
    {off&&seq(3).map(i=>{const u=(t*2.6+i/3)%1;return <Dust key={i} x={330+260*u} y={G} k={u*.9+.05} s={.75} color="#cfc6ef"/>})}
    {t>4.7&&<C who="ironmonkey" act={still('bare-run')} x={track(t,[[4.7,1130],[5.5,800],[6.2,800]])} t={t} size={360} hop={40*abs(sin(t*10))} r={4*sin(t*10)}/>}
    <Mark x={x-10} y={74} s={1.2*span(.9,1.16,.1)}/>
  </Cam>
}

// ── 七、快叫鐵手＿ ───────────────────────────────────
/** 開頭共用：大家還在跑，鐵手猴把字喊出去，喊到舉東西的那隻手上 */
function Shout({c,t,x}:{c:string;t:number;x:number}){
  const {k}=timing(t),u=k(.9,HIT-.9),p=toss([x-70,196],[PALM[0]+20,96],u,60)
  return <>{t<.62&&<Tile char={c} x={mix(440,x-60,k(.34,.28))} y={mix(-60,206,k(.34,.28))} size={170*(1-.75*k(.34,.28))} hot="rad"/>}
    {u>0&&u<1&&<Tile char={c} x={p[0]} y={p[1]} size={70+190*u} r={14*sin(t*22)} hot="rad" color="#ffb52b" bare/>}<Waves x={x-70} y={200} k={k(.9,.75)} reach={360}/></>
}
const chaser=(t:number)=>poses(t,[[0,'bare-run'],[.55,'bare-think'],[.56,'bare-shout']])
function StopThrow({t:real,power}:P){
  const t=stop(real,HIT,.12),{ease:e,k,arc,span}=timing(t),pan=brake(t),go=1-e(.9,.7),loose=t>=1.62
  const LET=2.78,LAND=3.34,moonX=660,shoveB=5.95,shoveC=6.62
  const sag=26*over(k(LAND,.4))*.4+34*over(k(shoveB,.4))+10*over(k(shoveC,.4)),moonY=-60+sag,wob=7*Math.exp(-Math.max(0,t-LAND)*1.6)*sin((t-LAND)*13)*(t>LAND?1:0)+9*Math.exp(-Math.max(0,t-shoveB)*1.8)*sin((t-shoveB)*13)*(t>shoveB?1:0)
  // 掄牛：兩隻手套抓住尾巴，越轉越快
  const w=k(1.9,LET-1.9),ang=(-180-(720+180)*w*w)*PI/180,R=(150+90*power)*e(1.8,.4)+40,hub:Point=[318,214]
  const cow:Point=t<1.9?lerp([PALM[0],PALM[1]+6],[hub[0]-R,hub[1]+40],e(1.62,.28)):[hub[0]+cos(ang)*R,hub[1]+sin(ang)*R*.5+30]
  const fly=k(LET,LAND-LET),near=span(2.95,4.35,.32),on=t>=LAND
  const heldCar=k(5.02,.38),carFly=k(5.4,.55),lampFly=k(6.12,.5),thief=poses(t,[[1.72,'flat'],[5.4,'surprised'],[6.1,'dizzy'],[7.1,'surprised']])
  const hide=k(7.02,.6),clap=t>4.35&&t<5.02?abs(sin((t-4.35)*14)):0,monkey=poses(t,[[1.5,'bare-shout'],[1.95,'bare-shock'],[4.45,'bare-think'],[5.42,'bare-shock'],[6.9,'bare-shout'],[7.4,'bare-think']])
  const top=(dx:number):Point=>[moonX+dx,moonY-66+dx*dx/150]
  const g=(i:number):Held=>{
    if(hide>0)return {x:mix(i?250:330,i?164:-22,hide),y:G-150-20*abs(sin(t*18+i)),k:'walk',r:14*sin(t*18+i)}
    if(t<1.9)return {x:mix(i?389:381,hub[0]+(i?14:-10),e(1.62,.28)),y:mix(i?G-172:G-166,hub[1]+(i?10:-6),e(1.62,.28)),k:'claw',r:i?10:150}
    if(t<LET)return {x:hub[0]+cos(ang)*34,y:hub[1]+sin(ang)*26,k:'fist',r:ang*180/PI-180+(i?16:-16),flip:false}
    if(t<4.35)return {x:hub[0]+(i?64:-44)+10*sin(t*6),y:hub[1]+34,k:'open',r:(i?24:-24)+16*sin(t*11+i)}
    if(t<5.02)return {x:hub[0]+(i?mix(92,30,clap):mix(-72,-10,clap)),y:hub[1]+30,k:'open',r:i?-8:8,flip:i>0}
    const reach=t<5.4?heldCar:t<6.12?1-k(5.44,.3):t<6.5?1-abs(k(6.12,.36)*2-1):0
    return {x:mix(hub[0]+(i?80:-40),470+(i?70:-20),reach),y:mix(hub[1]+40,210,reach),k:reach>.3?'claw':'open',r:reach>.3?-40:(i?30:-20)+10*sin(t*9)}
  }
  const z=mix(track(t,[[0,.68],[1.5,.78],[2.3,.86],[2.9,.7],[4.5,.72],[7,.72],[8,.8]]),1.75,near),cx=mix(track(t,[[0,410],[2.3,410],[4.5,470],[7,440],[8,400]]),660,near),cy=mix(track(t,[[0,76],[1.5,130],[2.3,180],[2.9,100],[4.5,116],[7,116],[8,150]]),-112,near)
  return <g transform={shake(t,HIT,.3+.3*power)}><Cam z={z} x={cx} y={cy}>
    <Field t={t} pan={pan} moon={[moonX,moonY,66]} face={<At x={moonX} y={moonY} r={wob}>{on&&<g transform={`translate(${-moonX} ${-moonY})`}>{(()=>{const [a,b]=top(-8);return <Loot i={0} x={a+(carFly>=1?-28:0)} y={b+6-18*abs(sin(t*6))*(t<4.4?1:.3)} s={.74} r={carFly>=1?-10:9*sin(t*4)} flip={t>3.95&&t<4.4}/>})()}
      {carFly>=1&&<Loot i={1} x={top(34)[0]+6} y={top(34)[1]+4} s={.55} r={16}/>}{lampFly>=1&&<Loot i={3} x={top(4)[0]} y={moonY-60} s={.62} r={4} lit={1} flip/>}</g>}</At>}/>
    <BigTree x={TREE+pan} sway={2*sin(t*1.6)+(hide>=1?4*sin(t*9)*(1-k(7.7,.3)):0)}/>{hide>=1&&<At x={TREE} y={G-18}><Hugging t={t} rub={1}/></At>}
    {!loose?<Runaway t={t} got={()=>9} go={go}/>:<>
      <C who="inkthief" act={thief} x={520} t={t} size={T} aura={1} hop={t<1.9?0:30*arc(5.4,.4)} squash={.2*arc(1.9,.25)}/>
      {/* 剩下的東西掉在他身上 */}
      {carFly<1&&(()=>{const d=e(1.66,.26),lift=heldCar,p:Point=carFly>0?toss([470,90],top(34),carFly,60):[mix(mix(PALM[0]+6,524,d),470,lift),mix(mix(PALM[1]-128,G-46,d),110,lift)];return <Loot i={1} x={p[0]} y={p[1]-bounce(t-1.92,24)} s={mix(1,.55,carFly)} r={carFly*-700+3*sin(t*5)}/>})()}
      {(()=>{const d=e(1.72,.32);return <Loot i={2} x={mix(PALM[0]-34,628,d)} y={mix(PALM[1]-232,G,d)-bounce(t-2.04,40)} r={mix(-10,12,d)}/>})()}
      {lampFly<1&&(()=>{const d=e(1.76,.34),p:Point=lampFly>0?toss([400,G],top(4),lampFly,50):[mix(PALM[0]+42,420,d),mix(PALM[1]-226,G,d)-bounce(t-2.1,30)];return <Loot i={3} x={p[0]} y={p[1]} s={mix(1,.62,lampFly)} r={lampFly*720} lit={t<2?1:t>2.3?1:0}/>})()}
      {hide<1&&[0,1].map(i=><Glove key={i} {...g(i)} size={mix(200,172,hide)}/>)}
      {!on&&(()=>{const p=fly>0?toss(cow,top(-8),fly,40+70*power):cow,q=t>=1.9;return <g>{q&&fly<=0&&<path d={swipe(seq(9).map(i=>{const a=ang+(1.5*w)*(8-i)/8;return {x:hub[0]+cos(a)*R,y:hub[1]+sin(a)*R*.5}}),46,true)} fill="#fff" opacity={.5*w}/>}<Art name="prop:cow-fly" x={p[0]} y={p[1]-50} size={mix(185,130,fly)} r={q?ang*180/PI+90+fly*500:0}/></g>})()}
    </>}
    <C who="ironmonkey" act={t<1.5?chaser(t):monkey} x={track(t,[[0,800],[.6,790],[4.4,790],[5,740]])} t={t} size={360} right={false} hop={t<.55?40*abs(sin(t*10)):30*arc(1.95,.3)+26*arc(5.42,.3)} r={act0(t)}/>
    <Shout c="丟" t={t} x={790}/>
    <Impact x={PALM[0]+30} y={150} k={k(HIT,.5)} power={power*.7}/><Flash c="丟" x={560} y={20} t={t} a={HIT+.1} b={2.85} size={170}/>
    {t>1.55&&t<2&&<Mark x={250} y={90} s={1.3*over(k(1.56,.15))} ask r={-12}/>}
    <Pop x={moonX} y={moonY-60} k={k(LAND,.45)}/><Pop x={moonX+40} y={moonY-60} k={k(shoveB,.4)}/><Pop x={moonX} y={moonY-90} k={k(shoveC,.4)} color="#fff"/><Pop x={hub[0]+100} y={hub[1]-60} k={k(LET,.35)}/>
    <Waves x={moonX-66} y={moonY-108} k={k(3.62,.55)} reach={90}/><Waves x={moonX+50} y={moonY-108} k={k(4.05,.5)} dir={0} reach={90}/>
    {t>4.4&&t<5&&<Sparks x={hub[0]+18} y={hub[1]-50} k={((t-4.4)*2.2)%1} n={7} reach={80}/>}
    {t>1.7&&t<5.3&&thief.pose==='flat'&&seq(3).map(i=><Star key={i} x={440+cos(t*4+i*2.1)*44} y={318+sin(t*4+i*2.1)*13} s={11} fill="#ffe14d"/>)}
  </Cam></g>
}
/** 喊的時候整個人往前傾 */
const act0=(t:number)=>t>.55&&t<1.6?-6+5*sin(t*30):2*sin(t*4)
function StopHug({t:real,power}:P){
  const t=stop(real,HIT,.12),{ease:e,k,arc,span}=timing(t),pan=brake(t),go=1-e(.9,.7),loose=t>=1.68
  const jump=k(1.86,.54),hug=t>=2.4,rub=hug?span(2.7,5.2,.3)*(.7+.6*power):0
  const thief=poses(t,[[1.68,'surprised'],[2.3,'flat'],[4.9,'dizzy'],[6.2,'surprised'],[7.1,'sad']]),monkey=poses(t,[[1.5,'bare-shout'],[2.5,'bare-happy'],[3.5,'bare'],[5.4,'bare-shock'],[6.3,'bare']])
  // 東西先在半空中停一下，才發現沒有手了
  const drop=[2.95,2.42,3.2,3.6],home:Point[]=[[662,G-104],[654,G],[738,G],[566,G]],walk=k(5.5,.85)
  const lx=(i:number):Point=>{const from:Point=[PALM[0]+PILED[i][0],PALM[1]+PILED[i][1]],f=k(drop[i]-.42,.42),go2=e(1.9,.5)
    if(i===0&&walk>0)return toss(home[0],[266,G],walk,60)
    return [mix(from[0],home[i][0],go2),mix(from[1]-40*arc(1.7,.5),home[i][1],f*f)-bounce(t-drop[i],30)]}
  const leaf=span(2.5,6.6,.4),heart=k(3.9,.7)
  return <g transform={shake(t,HIT,.3+.3*power)}><g transform={shake(t,2.42,.15)}><Cam z={track(t,[[0,.68],[1.5,.78],[2.4,1.02],[2.9,1.28],[4.3,1.28],[5.1,.84],[6.6,.86],[8,1]])} x={track(t,[[0,410],[1.5,410],[2.4,300],[2.9,190],[4.3,190],[5.1,452],[6.6,460],[8,470]])} y={track(t,[[0,76],[1.5,130],[2.4,200],[2.9,236],[4.3,236],[5.1,176],[8,204]])}>
    <Field t={t} pan={pan} moon={[660,-60,66]}/>
    <BigTree x={TREE+pan} sway={2*sin(t*1.6)+12*(.5+power)*Math.exp(-Math.max(0,t-2.4)*2.4)*sin((t-2.4)*13)*(hug?1:0)+rub*2.4*sin(t*9)}/>
    {hug&&<At x={TREE} y={G-18}><Hugging t={t} k={over(k(2.4,.25))} rub={rub+.25}/></At>}
    {!loose?<Runaway t={t} got={()=>9} go={go}/>:<>
      {[1,0,2,3].map(i=>{const [a,b]=lx(i);return <Loot key={i} i={i} x={a} y={b} flip={i===0&&t>5.4} r={i===0&&walk>0&&walk<1?-14*sin(PI*walk):i===2?10:t<drop[i]?5*sin(t*30+i):0} lit={i===3?(t<2?1:t>3.95?1:0):0}/>})}
      <C who="inkthief" act={thief} x={440} t={t} size={T} aura={1} hop={t<2.3?60*(1-k(1.9,.4)**2):24*arc(6.2,.3)} squash={.2*arc(2.3,.25)} right={t>6.2&&t<6.75}/>
      {jump<1&&[0,1].map(i=>{const p=toss(i?[389,G-172]:[381,G-166],[TREE+(i?120:-70),G-110],e(1.86,.54),70+90*power);return <Glove key={i} k="open" x={p[0]} y={p[1]} size={190} flip={i>0} r={(i?-60:-110)*jump+(jump<=0?12*sin(t*40+i):0)}/>})}
    </>}
    {t>1.72&&t<1.98&&<Mark x={300} y={40} s={1.3}/>}
    <C who="ironmonkey" act={t<1.5?chaser(t):monkey} x={track(t,[[0,800],[2.5,800],[3.2,836],[8,836]])} t={t} size={360} hop={t<.55?40*abs(sin(t*10)):monkey.pose==='bare-happy'?34*abs(sin(t*8)):26*arc(5.4,.3)} r={t<1.6?act0(t):2*sin(t*3)}/>
    <Shout c="抱" t={t} x={790}/>
    <Pop x={PALM[0]+30} y={150} k={k(HIT,.45)}/><Pop x={PALM[0]+30} y={150} k={k(HIT+.12,.45)} color="#ff9ad0"/><Flash c="抱" x={330} y={150} t={t} a={1.95} b={3.5} size={150}/>
    {hug&&t<6.4&&<Hearts x={TREE} y={250} t={t} n={4+Math.round(4*power)} w={250} h={200}/>}
    {leaf>0&&seq(16).map(i=>{const u=(t*.42+i*.618)%1,free:Point=[TREE-190+i*71%400+26*sin(t*2+i),60+330*u];return <Art key={i} name="prop:leaf" x={free[0]} y={free[1]} size={26+i%3*7} r={t*110+i*50}/>})}
    {[2.42,2.95,3.2,3.6].map((g,i)=><Dust key={i} x={[654,662,738,566][i]} y={G} k={k(g,.6)}/>)}<Pop x={516} y={G-150} k={k(3.95,.4)} color="#fff6b8"/>
    {/* 牛走過來看他，舔一下 */}
    {t>6.45&&t<6.95&&<path d={`M318 ${G-62}q${40*arc(6.45,.5)} -8 ${66*arc(6.45,.5)} -24`} stroke="#ff8fa3" strokeWidth="17" strokeLinecap="round" fill="none"/>}
    {heart>0&&heart<1&&<Star x={TREE+84} y={180} s={26*sin(PI*heart)} fill="#ffe14d"/>}
  </Cam></g></g>
}

// ── 八、手好小 ───────────────────────────────────────
/** 他原來的手：細細小小的，手腕在 (x,y) */
function TinyHand({x,y,s=1,r=0,wave=0}:{x:number;y:number;s?:number;r?:number;wave?:number}){
  const d=seq(4).map(i=>`M${-7+i*4.6} -10L${-15+i*10+wave*3*sin(i*2)} ${-32-(i===1||i===2?6:0)}`).join('')+'M-7 -4L-21 -12'
  return <At x={x} y={y} s={s} r={r}><g fill="none" strokeLinecap="round"><path d={d+'M0 4V-8'} stroke="#c9b8ff" strokeWidth="13"/><path d={d} stroke="#2a1f55" strokeWidth="6.5"/><path d="M0 6V-8" stroke="#2a1f55" strokeWidth="15"/></g></At>
}
function Cry({t}:P){
  const {ease:e,k,arc,span}=timing(t),act=poses(t,[[0,'sad'],[.32,'cry'],[2.05,'sad']]),X=440,up=e(2.25,.45)*(1-e(4.55,.4)),pool=e(1,3.6),dream=over(k(2.95,.35))*(1-k(3.98,.12))
  const hx=X-96,hy=mix(326,220,up),frog=over(k(4.72,.3)),z=track(t,[[0,1.12],[.6,1.2],[2,1.2],[2.8,1.5],[4.3,1.5],[4.9,1.36],[6.2,1.28]])
  return <Cam z={z} x={track(t,[[0,420],[2,420],[2.8,412],[4.3,412],[6.2,430]])} y={track(t,[[0,216],[2,236],[2.8,232],[4.3,232],[4.9,262],[6.2,244]])}>
    <Field t={t} moon={[660,-60,66]}/><BigTree x={TREE} sway={1.6*sin(t*1.6)}/><At x={TREE} y={G-18}><Hugging t={t} rub={.22}/></At>
    <Loot i={3} x={566} y={G} lit={1}/><path d="M514 246L300 398H590Z" fill="#fff0a0" opacity=".14"/>
    <Loot i={0} x={240} y={G} flip r={-5+4*sin(t*2.2)} s={1}/>
    {/* 眼淚積成小水窪 */}
    {pool>0&&<At x={X-56} y={G+20} s={pool}><path d="M-132 0Q-120 -20 -58 -16Q-20 -28 30 -17Q92 -24 118 -6Q138 10 80 16Q0 26 -80 16Q-140 14 -132 0Z" fill="#59b9f0" stroke="#2f7fc0" strokeWidth="5"/>{seq(3).map(i=>{const u=(t*.9+i/3)%1;return <ellipse key={i} cx={-10+(i-1)*44} cy="0" rx={8+34*u} ry={2+7*u} fill="none" stroke="#dff6ff" strokeWidth="4" opacity={1-u}/>})}</At>}
    <C who="inkthief" act={act} x={X} t={t} size={345} aura={1} hop={act.pose==='cry'?10*abs(sin(t*9)):0} r={act.pose==='sad'?2*sin(t*2.4):4*sin(t*9)*(t>.3?1:0)} squash={act.pose==='sad'?.035*abs(sin(t*4.4)):0}/>
    {(act.pose==='sad'?[0,1]:[0,1,2,3]).map(i=>{const sad=act.pose==='sad',u=(t*(sad?1.05:1.7)+i*(sad?.5:.27))%1;return t>.4&&<path key={i} transform={`translate(${sad?X-38+i*30-8*u:X-4+(i%2?1:-1)*(66+52*u)} ${sad?mix(270,G+8,u*u):mix(176,G+6,u*u)-(sad?0:20*sin(PI*u))}) scale(${sad?1.1:1})`} d="M0 -16Q15 4 0 12Q-15 4 0 -16Z" fill="#8fdcff" stroke="#2f7fc0" strokeWidth="3.5"/>})}
    {/* 舉起來看：自己的手，和心裡想的那雙大手 */}
    {up>.01&&<g><Glow x={hx} y={hy-14} r={62*up} t={t} color="#e8dcff"/><path d={`M${X-36} 306Q${X-88} 322 ${hx} ${hy+4}`} stroke="#c9b8ff" strokeWidth="16" strokeLinecap="round" fill="none"/><path d={`M${X-36} 306Q${X-88} 322 ${hx} ${hy+4}`} stroke="#2a1f55" strokeWidth="10" strokeLinecap="round" fill="none"/><TinyHand x={hx} y={hy} s={1.05} r={12*sin(t*5)} wave={sin(t*10)}/></g>}
    {dream>0&&<At x={562} y={172} s={dream*1.05}><g fill="#fff" stroke={ink} strokeWidth="5"><circle cx="-72" cy="66" r="9"/><circle cx="-54" cy="50" r="14"/><path d="M-62 26Q-96 -4 -62 -34Q-58 -76 -8 -68Q34 -88 58 -48Q94 -26 68 12Q60 48 14 40Q-30 58 -62 26Z"/></g><Glove k="open" x={6} y={-12+3*sin(t*6)} by="mid" size={112} r={9*sin(t*7)}/></At>}
    <Pop x={562} y={160} k={k(3.98,.4)} color="#fff"/>
    {frog>0&&<Art name={t>5.35?'prop:frog-wink':'prop:frog'} x={X-112} y={G-18-34*(frog-1)-20*arc(5.35,.35)+20*(1-Math.min(1,frog))} size={78*frog} flip r={4*sin(t*6)}/>}<Pop x={X-112} y={G+4} k={k(4.72,.35)} color="#9fe0ff"/>
    {span(5.4,9)>0&&<ellipse cx={mix(900,742,e(5.45,.7))} cy={G+6} rx="96" ry="14" fill="#151238" opacity=".5"/>}
  </Cam>
}

// ── 九、我幫你做 ─────────────────────────────────────
/** 設計圖：藍紙白線，畫著一雙大手。k 0→1 攤開，draw 畫到哪裡，wave 圖上的手揮一揮 */
function Plan({x,y,k,draw,wave,t}:{x:number;y:number;k:number;draw:number;wave:number;t:number}){
  const w=318*k
  return k<=0?null:<At x={x} y={y} s={.9} r={1.6*sin(t*2)}><rect x={-w/2} y="-98" width={w} height="196" fill="#2b6fc4" stroke={ink} strokeWidth="6"/><g clipPath="none" stroke="#7fb4ee" strokeWidth="2" opacity=".6">{seq(8).map(i=>{const q=-w/2+w*(i+1)/9;return <path key={i} d={`M${q} -95V95`}/>})}{seq(4).map(i=><path key={i} d={`M${-w/2+3} ${-59+i*39}H${w/2-3}`}/>)}</g>
    {k>.9&&sides.map((d,i)=>{const u=clamp(draw*2-i);return u>0&&<g key={d} opacity={u}><InkHand x={d*70} y={64} s={148*(.7+.3*over(u))} flip={d>0} r={d*7+wave*15*sin(t*11+i)} open={1} line/></g>})}
    {sides.map(d=><rect key={d} x={d*w/2-12} y="-108" width="24" height="216" rx="12" fill="#dcecff" stroke={ink} strokeWidth="6"/>)}</At>
}
function Offer({t}:P){
  const {ease:e,k,arc}=timing(t),X=440,MX=track(t,[[0,900],[.62,664],[1.5,664],[1.85,642],[2.5,642],[2.9,684],[6.2,684]])
  const pat=t>1.62&&t<2.75,open=over(k(2.98,.45)),rig=t>=1.62,pats=[1.86,2.16,2.46],hit=pats.reduce((a,p)=>a+arc(p,.2),0)
  const act=poses(t,[[0,'bare-run'],[.62,'bare-kind'],[1.62,'bare']]),thief=poses(t,[[0,'sad'],[1.9,'sad'],[2.75,'surprised'],[4.35,'happy']])
  const head:Point=[X+2,198],px=MX-4,py=mix(340,324,e(2.85,.45))-(t>5.32?26*abs(sin((t-5.32)*8)):0)-14*arc(4.35,.3),reach=e(1.62,.22)*(1-e(2.6,.2)),half=141*open
  return <Cam z={track(t,[[0,1.3],[.7,1.3],[1.7,1.36],[2.7,1.3],[3.2,1.14],[4.3,1.14],[6.2,1.1]])} x={track(t,[[0,440],[.7,520],[2.7,530],[3.3,546],[6.2,540]])} y={track(t,[[0,244],[1.7,240],[3.2,226],[6.2,222]])}>
    <Field t={t} moon={[660,-60,66]}/><BigTree x={TREE} sway={1.6*sin(t*1.6)}/><At x={TREE} y={G-18}><Hugging t={t} rub={.22+.5*e(4.4,.5)}/></At>
    <Loot i={0} x={240} y={G-(t>4.4?16*abs(sin(t*8)):0)} flip r={-5+4*sin(t*2.2)}/>
    <At x={X-56} y={G+20} s={1-.75*e(3,2)}><path d="M-132 0Q-120 -20 -58 -16Q-20 -28 30 -17Q92 -24 118 -6Q138 10 80 16Q0 26 -80 16Q-140 14 -132 0Z" fill="#59b9f0" stroke="#2f7fc0" strokeWidth="5"/></At>
    <C who="inkthief" act={thief} x={X} t={t} size={345} aura={1} right={t>.9} hop={(thief.pose==='happy'?36*abs(sin((t-4.35)*8)):0)+26*arc(2.75,.3)} squash={.13*hit+(thief.pose==='sad'?.03*abs(sin(t*4.4)):0)} r={thief.pose==='sad'?2*sin(t*2.4):0}/>
    {!rig&&<C who="ironmonkey" act={act} x={MX} t={t} size={M} hop={t<.62?26*abs(sin(t*13)):0} r={act.pose==='bare-kind'?4*sin(t*9):0}/>}
    {rig&&<Rig x={MX} t={t} size={M} lean={pat?-7:3*sin(t*4)} squash={.04*hit} hop={t>5.32?26*abs(sin((t-5.32)*8)):14*arc(4.35,.3)}
      l={{x:mix(mix(MX-74,head[0]+40,reach),px-half,open),y:mix(mix(290,head[1]-6+26*hit,reach),py-8,open),k:'bare',r:pat?-62:-24}} r={{x:mix(MX+62,px+half,open),y:mix(300,py-8,open),k:'bare',r:open>0?12:150}}/>}
    <Plan x={px} y={py} k={open} draw={k(3.35,.8)} wave={e(4.35,.2)} t={t}/>
    {rig&&open>.5&&sides.map(d=><Palm key={d} x={px+d*(half+10)} y={py+4} s={1.1} r={d*-34}/>)}
    {pat&&pats.map((p,i)=><Star key={i} x={head[0]-46+i*40} y={150-14*i} s={16*arc(p,.3)} fill="#ffe14d"/>)}{t>1.7&&t<3&&<Hearts x={X+20} y={170} t={t} n={3} w={90} h={90}/>}
    {t>4.35&&seq(7).map(i=>{const u=(t*.9+i*.17)%1;return <Star key={i} x={px-170+i*56} y={py-116-50*u} s={15*sin(PI*u)} fill={i%2?'#ffe14d':'#fff'} r={t*50}/>})}
  </Cam>
}

// ── 十、毛？手？ ─────────────────────────────────────
/** 最後一筆慢慢走一遍：光點走過的地方發亮，走到底出現往右／往左的箭頭（毛往右勾、手往左勾） */
function Trace({char,x,y,size,u}:{char:string;x:number;y:number;size:number;u:number}){
  const line=useGlyph(char)?.medians.at(-1);if(!line||u<=0)return null
  const q=size*.86/1024,pts=line.map(([a,b])=>[x+(a-512)*q,y-(b-388)*q] as Point),seg=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));let left=seg.reduce((a,b)=>a+b,0)*Math.min(1,u)
  const run:Point[]=[pts[0]];for(let i=0;i<seg.length&&left>0;i++){run.push(lerp(pts[i],pts[i+1],Math.min(1,left/(seg[i]||1))));left-=seg[i]}
  const p=run[run.length-1],d='M'+run.map(a=>`${a[0].toFixed(1)} ${a[1].toFixed(1)}`).join('L')
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#fff3a0" strokeWidth={size*.075} opacity=".95"/><path d={d} stroke="#ff7a1f" strokeWidth={size*.03}/><circle cx={p[0]} cy={p[1]} r={size*.065} fill="#fff" stroke="#ff7a1f" strokeWidth={size*.025}/></g>
}
/** 做東西的機器：上面漏斗、兩個圓圓的錶像眼睛、左邊出口、右邊拉桿（pull 0～1） */
function Machine({t,run,pull}:{t:number;run:number;pull:number}){
  const j=run*(3+0*t),dx=j*sin(t*47),dy=j*cos(t*39)
  return <g transform={`translate(${400+dx} ${G+dy}) scale(${1+.03*run*sin(t*21)} ${1-.05*run*sin(t*21)})`} stroke={ink} strokeWidth="7" strokeLinejoin="round">
    <ellipse cy="4" rx="150" ry="13" fill="#1d183844" stroke="none"/><path d="M-84 -10V4M84 -10V4" strokeWidth="26"/>
    <path d="M104 -150H138" strokeWidth="16"/><g transform={`translate(138 -150) rotate(${mix(-28,52,pull)})`}><path d="M0 0V-86" strokeWidth="17"/><path d="M0 0V-86" stroke="#cdd6e6" strokeWidth="7"/><circle cy="-94" r="19" fill="#f04e3e"/></g>
    <path d="M-44 -214L-92 -290H92L44 -214Z" fill="#ffc62e"/><rect x="-104" y="-292" width="208" height="20" rx="9" fill="#ffe07a"/>
    <rect x="-112" y="-218" width="224" height="212" rx="30" fill="#3fa7a0"/><path d="M-88 -196H60" stroke="#8fe0d6" strokeWidth="10" strokeLinecap="round"/>
    {sides.map(d=><g key={d}><circle cx={d*46} cy="-148" r="33" fill="#fff6dc"/><path d={`M${d*46} -148l${22*cos(run?t*(d>0?17:-13):-1.2-d*.4)} ${22*sin(run?t*(d>0?17:-13):-1.2-d*.4)}`} stroke="#f04e3e" strokeWidth="8" strokeLinecap="round"/></g>)}
    <rect x="-58" y="-92" width="116" height="34" rx="14" fill="#2b2440"/>{seq(5).map(i=><rect key={i} x={-49+i*20} y="-85" width="15" height="20" rx="4" fill={run>0&&Math.floor(t*7)%5===i?'#ffe14d':'#5d5486'} stroke="none"/>)}
    <path d="M-108 -76L-158 -58V-8L-108 -20Z" fill="#8a6bb0"/><path d="M-158 -58L-172 -62V-2L-158 -8Z" fill="#2b2440"/>
  </g>
}
const MX2=672,TX=128
/** 毛、手兩頁共用的前 2.6 秒：先比最後那一勾，再把字丟進機器、拉桿 */
function Choose({c,t,power,children}:{c:'毛'|'手';t:number;power:number;children:(monkeyFree:boolean)=>ReactNode}){
  const {ease:e,k,arc,span}=timing(t),trace=k(.06,.56),gone=e(1,.18),go=e(1.08,.36),work=span(1.55,2.6,.15),end=over(k(.62,.2))
  return <>
    <Factory t={t} night={1} lamp={1} gear={1+3*work}/>
    <Machine t={t} run={work*(.6+power*.9)} pull={e(1.36,.15)*(1-e(2.4,.4))}/>
    {children(t>=2.7)}
    {t<1.46&&(['毛','手'] as const).map((w,i)=>{const mine=w===c,x=mix(i?556:244,400,mine?go:0),y=mix(148,86,mine?go:0)-(mine?16*sin(PI*go):0),s=226*(mine?mix(1+.1*end,.2,go):1-gone);if(s<8)return null
      return <g key={w} opacity={mine?1:1-gone*.5}>{mine&&<Glow x={x} y={y} r={s*.86} t={t}/>}<Tile char={w} x={x} y={y} size={s} hot={[3]} color={i?'#7a4be0':'#ff7a1f'}/>{go<=.02&&<Trace char={w} x={x} y={y} size={s} u={trace}/>}
        {end>0&&go<=.02&&<g opacity={mine?1:1-gone} transform={`translate(${x+(i?-62:62)} ${y+104}) scale(${(i?-1:1)*1.75*end*(1+.1*sin(t*16))} ${1.75*end})`} fill="none" strokeLinecap="round" strokeLinejoin="round">{([[ink,24],['#f0364f',13]] as [string,number][]).map(([col,w])=><path key={col} d="M-34 -4Q-4 22 32 2M32 2L12 -12M32 2L16 22" stroke={col} strokeWidth={w}/>)}</g>}</g>})}
    <Impact x={400} y={104} k={k(HIT,.42)} power={power*.7}/><Sparks x={400} y={130} k={k(HIT,.6)} n={16} reach={150+90*power}/>
    {work>0&&seq(6).map(i=>{const u=(t*1.7+i*.17)%1,d=i%2?1:-1;return <circle key={i} cx={400+d*(84+70*u)} cy={106-110*u-i*4} r={(12+30*u)*(.7+.6*power)} fill="#fff" opacity={.85*(1-u)}/>})}
    {t>1.62&&t<2.95&&<g transform={`translate(400 72) scale(${over(k(1.62,.25))*(1-k(2.75,.18))}) translate(-400 -72)`}><Tile char={c} x={400} y={80+4*sin(t*20)} size={164} hot={[3]} color={c==='手'?'#7a4be0':'#ff7a1f'} bare/></g>}
    <g opacity={arc(2.55,.4)}><Dust x={212} y={350} k={k(2.55,.5)} s={1+power}/></g>
  </>
}
/** 大毛球：只露出面具和眼睛。R 半徑，roll 滾幾度，look 眼睛看哪邊 */
function FurBall({x,y,R,roll=0,t,look=0,blink=0}:{x:number;y:number;R:number;roll?:number;t:number;look?:number;blink?:number}){
  if(R<4)return null
  const n=34,ring=(a:number,b:number,q:number)=>seq(n*2).map(i=>{const g=(i+q)*PI/n,d=i%2?b:a*(1+.05*sin(i*2.3+t*9));return `${i?'L':'M'}${(cos(g+(i%2?0:.05))*d).toFixed(1)} ${(sin(g)*d).toFixed(1)}`}).join('')+'Z'
  return <><ellipse cx={x} cy={G+4} rx={R*.8} ry={13} fill="#1d183855"/><g transform={`translate(${x} ${y}) rotate(${roll})`}>
    <path d={ring(R*1.1,R*.9,0)} fill="#a67bf0" stroke="#3a2470" strokeWidth="6" strokeLinejoin="round"/><path d={ring(R*.88,R*.7,.5)} fill="#bd97ff"/><path d={ring(R*.62,R*.48,.2)} fill="#d3b8ff"/>
    {seq(12).map(i=>{const a=i*PI/6+.2,d=R*(.62+i%3*.1);return <path key={i} d={`M${cos(a)*d} ${sin(a)*d}q${cos(a+.7)*R*.13} ${sin(a+.7)*R*.13} ${cos(a)*R*.2} ${sin(a)*R*.2}`} fill="none" stroke="#7a52c8" strokeWidth="5" strokeLinecap="round"/>})}
    <g transform={`scale(${R/120})`}><path d="M-58 -16Q-52 -46 -20 -38Q0 -28 20 -38Q52 -46 58 -16Q56 18 26 22Q8 20 0 8Q-8 20 -26 22Q-56 18 -58 -16Z" fill="#fff" stroke="#2a1f55" strokeWidth="6" strokeLinejoin="round"/>
      {sides.map(d=><g key={d} transform={`translate(${d*28} -10) scale(1 ${1-.9*blink})`}><ellipse rx="19" ry="16" fill="#ffd21f" stroke="#2a1f55" strokeWidth="5"/><circle cx={look*8} r="6.5" fill="#2a1f55"/></g>)}</g>
  </g></>
}
function CraftFur({t:real,power}:P){
  const t=stop(real,HIT,.12),{ease:e,k,arc}=timing(t),R=(96+52*power)*over(k(2.62,.55))*(t<6.75?1:0),burst=6.75
  const x=track(t,[[2.6,TX+20],[3.95,TX+26],[4.15,TX+4],[5,722],[5.12,722],[6.05,TX+30],[6.75,TX+36]]),roll=(x-TX-26)/Math.max(60,R)*57
  const bound=22*abs(sin(t*9))*(t>4.1&&t<6.1?1:0)+34*abs(sin((t-3.62)*8))*(t>3.62&&t<4.01?1:0),itch=t>6.15&&t<burst?1:0,jump=arc(4.42,.6)+arc(5.18,.6)
  const thief=poses(t,[[0,'surprised'],[1.5,'surprised'],[burst,'dizzy'],[7.35,'scared']]),monkey=poses(t,[[0,'bare'],[1.3,'bare-push'],[2.45,'bare'],[2.8,'bare-shock'],[4.42,'bare-happy'],[5.85,'bare-shock'],[burst+.2,'bare-think']])
  return <g transform={shake(t,HIT,.2+.6*power)}><g transform={shake(t,5.02,.3+.4*power)}><Cam z={track(t,[[0,1],[2.5,1],[3,1.24],[3.9,1.24],[4.3,1],[6.1,1],[6.6,1.16],[8,1.02]])} x={track(t,[[0,400],[2.5,400],[3,322],[3.9,322],[4.3,400],[6.1,400],[6.6,346],[8,396]])} y={track(t,[[0,225],[2.5,225],[3,264],[3.9,264],[4.3,225],[6.1,225],[6.6,264],[8,250]])}>
    <Choose c="毛" t={t} power={power}>{()=><>
      {(t<2.85||t>=burst)&&<C who="inkthief" act={thief} x={t<burst?TX:TX+36} t={t} size={T} aura={1} right={t<2.85} hop={t<1.4?10*abs(sin(t*8)):0} r={t>7.35?3*sin(t*38):0}
        over={fit=>{if(t<burst)return null;const [a,b]=fit(t<7.35?.46:.46,t<7.35?.44:.33);return <g fill="#b48af5" stroke="#3a2470" strokeWidth="5" strokeLinejoin="round">{seq(7).map(i=><path key={i} d="M-9 0L0 -46L9 0Z" transform={`translate(${a+(i-3)*15} ${b-34+abs(i-3)*7}) rotate(${(i-3)*19+4*sin(t*9+i)})`}/>)}</g>}}/>}
      <C who="ironmonkey" act={monkey} x={track(t,[[0,MX2],[1.3,MX2-20],[2.5,MX2],[4.42,MX2],[5,600],[5.85,MX2]])} t={t} size={M} hop={(150+60*power)*Math.min(1,jump)+26*arc(2.8,.3)+26*arc(5.85,.3)} squash={t<1.42&&t>1.3?.08:0} r={t>1.3&&t<2.45?3*sin(t*30):0}/>
      {/* 出口噴出來的毛，一團一團黏到他身上 */}
      {seq(9).map(i=>{const u=k(2.52+i*.05,.34),p=toss([214,350],[TX+20+(i%3-1)*40,270+(i%4)*26],u,60+i%3*30);return u>0&&u<1&&<circle key={i} cx={p[0]} cy={p[1]} r={16+22*u+8*power} fill={i%2?'#bd97ff':'#a67bf0'} stroke="#3a2470" strokeWidth="5"/>})}
      {t<burst&&<FurBall x={x+itch*7*sin(t*44)} y={G-R*.92-bound} R={R*(1+.12*itch*k(6.3,.45))} roll={t<4?5*sin(t*5):t<6.1?roll:7*sin(t*30)} t={t} look={t<4?Math.sign(sin(t*4.4)):0} blink={arc(3.3,.16)+arc(3.55,.16)+(itch?.8:0)}/>}
    </>}</Choose>
    <Dust x={760} y={G} k={k(5.02,.5)}/><Pop x={790} y={G-90} k={k(5.02,.4)}/>
    {/* 哈啾：毛全部炸開飄下來，手還是小小的 */}
    {t>=burst&&seq(26).map(i=>{const u=k(burst,1.25),a=i*2.4,d=(90+i*37%170)*(1+power*.5)*Math.sqrt(u);return u<1&&<path key={i} d="M-15 5Q-4 -15 15 -5Q5 12 -15 5Z" transform={`translate(${TX+36+cos(a)*d} ${280+sin(a)*d*.7+120*u*u}) rotate(${t*200+i*40}) scale(${1.3-.4*u})`} fill={i%2?'#bd97ff':'#a67bf0'} stroke="#3a2470" strokeWidth="3.5" opacity={Math.min(1,(1-u)*3)}/>})}
    <Pop x={TX+36} y={270} k={k(burst,.45)} color="#d3b8ff"/>
  </Cam></g></g>
}
function CraftHand({t:real,power}:P){
  const t=stop(real,HIT,.12),{ease:e,k,arc}=timing(t),on=3.02,fly=(i:number)=>k(2.56+i*.1,.42),THX=track(t,[[0,TX],[2.8,TX],[3.3,196],[8,196]])
  const thief=poses(t,[[0,'surprised'],[2.5,'happy'],[5.95,'reach']]),MXx=track(t,[[0,MX2],[1.3,MX2-20],[2.5,MX2],[4.6,MX2],[5.3,470],[8,470]])
  const monkey=poses(t,[[0,'bare'],[1.3,'bare-push'],[2.45,'bare'],[3.05,'bare-happy'],[4.6,'bare-run'],[5.3,'bare-happy'],[6.02,'bare-kind']])
  const grip=(i:number)=>{const s=i?[3.75,4.3]:[3.5,4.3];return 1-clamp(s.reduce((a,q)=>a+arc(q,.34),0)*1.4)},pats=[6.3,6.75,7.2,7.6],pat=pats.reduce((a,p)=>a+arc(p,.26),0),five=arc(5.22,.3)
  const hop=thief.pose==='happy'?(t>on&&t<3.4?34*arc(on,.38):t>4.7?28*abs(sin((t-4.7)*8)):0):0,anchor=(i:number):Point=>{const [a,b]=HAND.happy[i];return [THX+(a-.5)*T,G+(b-.953)*T]}
  return <g transform={shake(t,HIT,.2+.6*power)}><Cam z={track(t,[[0,1],[2.5,1],[3.2,1.2],[4.6,1.2],[5.3,1.1],[8,1.14]])} x={track(t,[[0,400],[2.5,400],[3.2,322],[4.6,322],[5.3,366],[8,364]])} y={track(t,[[0,225],[2.5,225],[3.2,206],[4.6,206],[5.3,208],[8,214]])}>
    <Choose c="手" t={t} power={power}>{()=><>
      {t>on&&<Glow x={THX} y={230} r={(150+60*power)*over(k(on,.4))} t={t} color="#ffe9a0"/>}
      <C who="ironmonkey" act={monkey} x={MXx} t={t} size={M} hop={(monkey.pose==='bare-happy'?26*abs(sin(t*8)):0)+(monkey.pose==='bare-run'?22*abs(sin(t*12)):0)} squash={.2*pat} r={t>1.3&&t<2.45?3*sin(t*30):0}/>
      <C who="inkthief" act={thief} x={THX} t={t} size={T} aura={1} right={t<2.5||t>=5.95} hop={hop+(t<1.4?10*abs(sin(t*8)):0)+(thief.pose==='reach'?70*e(5.95,.25)-24*pat:0)} open={t>=on?thief.pose==='reach'?[1,.1]:[grip(0),grip(1)]:undefined} r={thief.pose==='reach'?-4+12*pat:t>3.4&&t<4.7?5*sin(t*6):-6*five}/>
      {/* 機器吐出一雙手，自己飛到他手腕上 */}
      {t<on&&[0,1].map(i=>{const u=fly(i),p=toss([222,344],anchor(i),u,90+70*power);return u>0&&<InkHand key={i} x={p[0]} y={p[1]} s={T*.34*(.4+.6*u)} r={mix(-90,HAND.happy[i][2],u)-(1-u)*360*(i?1:-1)} flip={i===1}/>})}
    </>}</Choose>
    {[0,1].map(i=><Star key={i} x={anchor(i)[0]+(i?46:-46)} y={anchor(i)[1]-60} s={46*arc(on+i*.08,.45)} fill={i?'#ffe14d':'#fff'} r={t*60}/>)}
    {t>3.4&&t<5.3&&seq(8).map(i=>{const u=(t*1.1+i*.13)%1,a=anchor(i%2);return <Star key={i} x={a[0]+cos(i*2.4)*(50+30*u)} y={a[1]-30+sin(i*2.4)*(50+30*u)} s={17*sin(PI*u)} fill={i%3?'#ffe14d':'#fff'} r={t*50}/>})}
    {t>5.2&&<Hearts x={340} y={190} t={t} n={4+Math.round(3*power)} w={210} h={150}/>}<Star x={334} y={150} s={54*five} fill="#ffe14d"/>
  </Cam></g>
}

// ── 十一、一起做大車 ─────────────────────────────────
function CarPage({t}:P){
  const {ease:e,k,arc,span}=timing(t),big=over(k(4.92,.4)),s=.86+.34*big,CX=400
  // 每個零件什麼時候裝好、從哪裡來
  const when=[.42,1.72,1.3,.98,3.42,3.66,3.9,4.2,4.5],from:Point[]=[[0,-420],[0,-430],[190,-90],[-190,-150],[-150,-40],[-160,60],[140,-120],[-140,-190],[0,0]]
  const part=(i:number):Off=>{const at=when[i],d=i===1?.75:i===0?.36:.3,u=k(at-d,d);if(u<=0)return null;const q=i<2?u*u*(i?3-2*u:1)/(i?1:1):u;return {x:from[i][0]*(1-q),y:from[i][1]*(1-q)-(i<2?0:60*sin(PI*u)),r:i<2?0:(1-u)*-300,s:i===8?over(u):1+.16*arc(at,.2)}}
  const pops=when.reduce((a,w)=>a+arc(w,.18),0)
  const MXx=track(t,[[0,470],[.42,690],[4.8,690],[5.1,716]]),TXx=track(t,[[0,196],[.42,112],[4.8,112],[5.1,70]]),home=t>=3.04
  const monkey=poses(t,[[0,'bare-run'],[.42,'bare-build'],[2.12,'bare-shock'],[2.62,'bare-happy'],[3.04,'lift'],[3.24,'charge'],[3.4,'build'],[3.66,'charge'],[3.9,'build'],[4.5,'show'],[5.05,'happy']])
  const thief=poses(t,[[0,'dash'],[.42,'happy'],[1.02,'reach'],[1.75,'happy'],[2.12,'surprised'],[2.9,'happy'],[3.95,'reach'],[4.55,'surprised'],[5.05,'happy']])
  // 兩隻鐵手套自己走回來，跳回他手上
  const walk=k(1.86,.8),jump=k(2.66,.38),glove=(i:number):Point=>jump>0?toss([mix(-90,590,1)-i*96,G-120],[MXx+(i?64:-78),G-206],jump,120):[mix(-110,590,walk)-i*96,G-120-22*abs(sin(t*17+i*1.6))]
  const carY=G+0,bob=.05*pops+.16*arc(4.95,.25)+.08*arc(5.3,.25)+.08*arc(5.75,.25)
  return <Cam z={track(t,[[0,1.06],[.5,1],[4.85,1],[5.25,.84],[6.2,.84]])} y={track(t,[[0,232],[.5,225],[4.85,225],[5.25,196],[6.2,196]])}>
    <Factory t={t} gear={2}/>
    {t>.97&&t<1.95&&<g opacity={1-e(1.75,.2)}><path d={`M${CX+30} -300V${mix(-250,G-232*s-8,k(.97,.75))}`} stroke={ink} strokeWidth="9"/></g>}
    <Car x={CX} y={carY} s={s} t={t} part={part} spin={0} squash={bob} shadow={t>.3}
      rider={t>.97&&(()=>{const p=part(1);return p&&<C who="yang" act={poses(t,[[0,'jump'],[1.72,'happy'],[2.12,'surprised'],[2.7,'happy'],[4.4,'surprised'],[5.05,'happy']])} x={26} y={-130+p.y} size={215} t={t} shadow={false} hop={t>1.8&&t<4.8?10*abs(sin(t*7)):t>5.05?22*abs(sin(t*9)):0}/>})()}/>
    {when.map((w,i)=><g key={i}><Sparks x={CX+PIVOT[i][0]*s} y={G+PIVOT[i][1]*s} k={k(w,.4)} n={9} reach={120}/><Pop x={CX+PIVOT[i][0]*s} y={G+PIVOT[i][1]*s} k={k(w,.24)}/></g>)}
    <Dust x={CX} y={G} k={k(.42,.6)} s={1.4}/>
    <C who="inkthief" act={thief} x={TXx} size={T} t={t} right open={thief.pose==='reach'?[t%.5<.25?1:.4,0]:1} hop={(t<.42?24*abs(sin(t*14)):0)+(thief.pose==='happy'?20*abs(sin(t*8.5)):0)+26*arc(2.12,.3)} r={thief.pose==='reach'?5*sin(t*16):0}/>
    <C who="ironmonkey" act={monkey} x={MXx} size={M} t={t} right={t<.42} hop={(t<.42?26*abs(sin(t*14)):0)+(['bare-happy','happy'].includes(monkey.pose)?28*abs(sin(t*8.5)):0)+34*arc(2.12,.3)+40*arc(3.02,.3)} r={monkey.pose.endsWith('build')?4*sin(t*17):0} squash={.1*arc(3.02,.24)}/>
    {t>1.86&&!home&&[1,0].map(i=>{const [a,b]=glove(i);return <Glove key={i} k={jump>.25?'fist':'walk'} by="mid" x={a} y={b+(jump>0?0:40)} size={mix(176,146,jump)} flip={jump<=.25} r={jump>0?jump*360:13*sin(t*17+i*1.6)}/>})}
    {walk>0&&jump<=0&&<Dust x={mix(-110,590,walk)-120} y={G} k={(t*2.6)%1} s={.7}/>}
    <Pop x={MXx-78} y={G-216} k={k(3.04,.45)}/><Pop x={MXx+58} y={G-222} k={k(3.1,.45)}/><Hearts x={MXx} y={150} t={t} n={span(3.1,4.1)>.1?3:0} w={130} h={90}/>
    <Waves x={CX-150*s} y={G-168*s} k={k(5.1,.5)} dir={-112} reach={170}/><Waves x={CX-150*s} y={G-168*s} k={k(5.6,.5)} dir={-112} reach={170}/>
    {t>5&&seq(8).map(i=>{const u=(t*.8+i*.13)%1;return <Star key={i} x={60+i*98} y={160-110*u+(i%2)*60} s={18*sin(PI*u)} fill={i%2?'#ffe14d':'#fff'} r={t*50}/>})}
  </Cam>
}

// ── 十二、卡住了 ─────────────────────────────────────
const BIG=1.2,JAM=326,PUSHX=722,PULLX=2
/** 車頂天窗在車子裡的位置：楊捷睿坐在這裡 */
const driver=(t:number,act:Act,hop=0,r=0)=><C who="yang" act={act} x={-2} y={act.pose==='drive'||act.pose==='tired'?-168:-146} size={205} t={t} shadow={false} hop={hop} r={r}/>
function Heavy({t}:P){
  const {ease:e,k,arc}=timing(t),IN=.78,x=t<IN?mix(700,JAM,(t/IN)**1.3):JAM,crack=e(IN,.12)*.5+.5*e(1.6,1.5)
  const heave=t>1.4&&t<3.3?Math.max(0,sin((t-1.4)*10)):0,beep=arc(4.32,.3),give=e(3.3,.2)
  const monkey=poses(t,[[0,'push'],[IN,'surprised'],[1.32,'push'],[3.32,'flat'],[4.36,'surprised'],[4.98,'think'],[5.66,'know']]),thief=poses(t,[[0,'dash'],[IN+.08,'surprised'],[1.42,'grab'],[3.52,'dizzy'],[4.44,'surprised'],[5.35,'think']]),yang=poses(t,[[0,'happy'],[IN,'surprised'],[1.36,'drive'],[3.4,'tired'],[4.4,'surprised'],[4.9,'think']])
  return <g transform={shake(t,IN,.8)}><Cam z={track(t,[[0,.88],[.8,.8],[1.6,.8],[3.2,.82],[4.1,.8],[4.4,.82],[6.2,.8]])} x={track(t,[[0,450],[.8,392],[1.5,372],[4.4,376],[5,400],[6.2,400]])} y={186}>
    <Yard t={t}/><Shop t={t}/>
    <Car x={x+heave*-13} s={BIG} t={t} spin={-x*1.2+(t>1.4&&t<3.3?-t*420:0)} r={heave*-2.4} squash={.13*arc(IN,.3)+.06*heave+.05*beep+.02*give} rider={driver(t,yang,26*arc(IN,.3)+20*beep,yang.pose==='drive'?7*sin(t*9):0)}/>
    <Wall crack={crack}/>
    {t>1.4&&t<3.3&&seq(6).map(i=>{const u=(t*1.6+i*.17)%1;return <rect key={i} x={DOOR-30+i*12+30*(i%2?1:-1)*u} y={176+190*u*u} width="13" height="10" rx="3" fill="#e98f63" stroke={ink} strokeWidth="3" opacity={1-u*.5}/>})}
    {t>1.4&&t<3.3&&[JAM-118*BIG,JAM+118*BIG].map((a,j)=>seq(2).map(i=><Dust key={j+'-'+i} x={a+40} y={G+4} k={(t*2.4+i*.5+j*.2)%1} s={.7} color="#fff4dc"/>))}
    <C who="ironmonkey" act={monkey} x={PUSHX+(t<IN?(700-JAM)*(1-(t/IN)**1.3):0)-22*heave} t={t} size={M} r={-6*heave} hop={34*arc(IN,.28)+40*arc(4.36,.32)} squash={.06*heave+.16*arc(3.34,.24)}/>
    <C who="inkthief" act={thief} x={t<IN?mix(210,PULLX,t/IN):PULLX-20*heave} t={t} size={T} right={t>=IN} open={thief.pose==='grab'?.35:1} hop={(t<IN?20*abs(sin(t*13)):0)+34*arc(.86,.3)+42*arc(4.44,.32)} r={-6*heave} squash={.16*arc(3.54,.24)}/>
    {/* 汗 */}
    {t>1.7&&t<4.1&&[[PUSHX-6,206],[PULLX+98,232],[JAM-110,46]].map(([a,b],j)=>seq(3).map(i=>{const u=(t*1.5+i/3+j*.2)%1;return <path key={j+'-'+i} transform={`translate(${a+(i-1)*62*u+(i-1)*20} ${b-50*sin(PI*u)+70*u})`} d="M0 -15Q14 4 0 11Q-14 4 0 -15Z" fill="#9fe0ff" stroke="#3f8fc4" strokeWidth="3.5" opacity={1-u*u}/>}))}
    <Impact x={DOOR} y={150} k={k(IN,.45)} power={.55}/><Dust x={JAM} y={G} k={k(IN,.6)} s={1.3}/>
    {/* 只有喇叭：叭 */}
    <Waves x={JAM-150*BIG} y={G-168*BIG} k={k(4.32,.75)} reach={230}/>
    <Mark x={PUSHX-20} y={76} s={1.3*over(k(5.04,.2))*(1-k(5.6,.08))} ask r={9*sin(t*4)}/>{t>5.66&&<><Glow x={PUSHX+20} y={52} r={92} t={t}/><Art name="prop:bulb-on" x={PUSHX+20} y={50-10*abs(sin(t*8))} size={118*over(k(5.66,.25))}/></>}<Mark x={PULLX+20} y={84} s={1.2*over(k(5.42,.2))} ask r={-9*sin(t*4)}/>
  </Cam></g>
}

// ── 十三、三個結局 ───────────────────────────────────
/** 最後一段：他看看自己的新手，再看看胸口（少了一點），歪著頭想。u 是開始後幾秒 */
function Ponder({t,u,x,y,size=T,side=1,shadow=true}:{t:number;u:number;x:number;y:number;size?:number;side?:number;shadow?:boolean}){
  const look=u<.82,lean=over(clamp((u-1.02)/.3))-1.85*over(clamp((u-1.5)/.3)),dot=clamp((u-.8)/.2),grip=u<.12?1:.5+.5*cos((u-.12)*13)
  return <><C who="inkthief" act={look?{pose:'reach',since:9}:{pose:'think',since:u-.82}} x={x} y={y} size={size} t={t} shadow={shadow} open={look?[grip,.1]:0} r={look?3*sin(u*8):-13*lean}
    over={fit=>{if(dot<=0||look)return null;const [a,b]=fit(.49,.5);return <g transform={`translate(${a} ${b}) scale(${over(dot)*(1+.13*sin(t*8))})`}><circle r="31" fill="#ffe14d" opacity=".35"/><circle r="17" fill="#120c2c" stroke="#ffe14d" strokeWidth="6" strokeDasharray="9 6.7" transform={`rotate(${t*50})`}/></g>}}/>
    <Mark x={x+side*size*.37} y={y-size*.6} s={1.25*over(clamp((u-1.1)/.22))} ask r={side*10+10*sin(t*6)}/></>
}
const CODA=6.05
/** 車後面冒的煙：往右飄走 */
const Smoke=({x,y,t,k,power}:{x:number;y:number;t:number;k:number;power:number})=>k<=0?null:<g opacity={k}>{seq(12).map(i=>{const u=(t*1.5+i/12)%1;return <circle key={i} cx={x+420*u} cy={y+34*sin(i*2.1+u*5)*u+20*u} r={(16+(36+34*power)*u)} fill={i%3?'#fff':'#e4ddf2'} opacity={Math.min(1,(1-u)*1.8)}/>})}</g>
function LastPush({t:real,power}:P){
  const t=stop(real,HIT,.15),{ease:e,k,arc,span}=timing(t),GO=1.62,air=t>=GO,s=mix(BIG,.94,e(GO,.6))
  const H=e(1.72,1.5)*(820+520*power)-e(5.1,.8)*160,pan=air?1500*(t-GO)*.8:0,cloud=e(5.02,.68)
  const x=track(t,[[0,JAM],[GO,JAM],[1.9,190],[2.6,330],[5.6,318]]),y=track(t,[[0,G],[GO,G],[2.1,280],[3,336],[5.1,336],[5.68,356]])+(t>2&&t<5.5?13*sin(t*3.4):0),r=track(t,[[0,0],[GO,0],[2,16],[2.8,9],[5,6],[5.7,0]])
  const loop=k(3.75,1.05),turn=-360*loop*loop*(3-2*loop)
  const mk=k(1.72,.55),seat:Point=[x+122*s,y-142*s+4],mp=mk>0?toss([PUSHX-20,G],seat,mk,70):[PUSHX+(t>1.18&&t<GO?-14:0),G] as Point
  const leap=k(.3,.62),TB=968,hold:Point=[x+232*s+.35*T,y+70],tp=air?lerp([TB,G],hold,e(GO,.3)):toss([PULLX,G],[TB,G],leap,300),land=e(5.5,.4),spot:Point=[690,352]
  const monkey=poses(t,[[0,'know'],[.3,'charge'],[1.2,'push'],[1.72,'jump'],[2.5,'happy'],[3.7,'surprised'],[4.85,'laugh']]),yang=poses(t,[[0,'think'],[.4,'surprised'],[1.2,'drive'],[HIT,'surprised'],[2.4,'happy'],[3.75,'surprised'],[4.8,'happy']])
  const thief=poses(t,[[0,'think'],[.3,'happy'],[.92,'reach'],[GO,'grab'],[5.55,'happy']]),coda=t>=CODA,c=e(CODA-.2,.55)
  return <g transform={shake(t,HIT,.4+.6*power)}><Cam z={mix(track(t,[[0,.8],[.9,.74],[1.6,.75],[2.5,.84],[3.6,.86],[3.95,.6],[4.6,.6],[5,.84],[6,.84]]),1,c)} x={mix(track(t,[[0,400],[.9,534],[1.6,530],[2.5,430],[3.6,430],[3.95,470],[4.6,470],[5,430],[6,440]]),590,c)} y={mix(track(t,[[0,186],[1.6,186],[2.5,196],[3.6,196],[3.95,236],[4.6,236],[5,190]]),190,c)}>
    <g transform={`translate(0 ${H})`}><Yard t={t} pan={pan*.6}/>{pan<1500&&<Shop t={t} x={pan}/>}</g>
    {/* 雲從旁邊咻咻過去 */}
    {H>120&&seq(7).map(i=>{const q=((i*260+pan*(.75+i%2*.35))%1820)-500;return <At key={i} x={q} y={40+i*97%400} s={1+.3*(i%3)}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" opacity={.85*(1-cloud*.6)}/></At>})}
    <g transform={`rotate(${turn} 470 ${236-60*power})`}>
      <Smoke x={x+232*s} y={y-86*s} t={t} k={span(1.62,5.5,.3)} power={power}/>
      <Car x={x} y={y} s={s} r={r} t={t} spin={air?-t*620*(1-land):0} squash={(t<HIT?.03*e(1.2,.3):0)+.28*arc(HIT,.24)+.2*arc(5.55,.3)} shadow={!air} rider={driver(t,yang,t>2?9*abs(sin(t*8)):0,yang.pose==='drive'?7*sin(t*9):0)}/>
      {mk>=1&&<C who="ironmonkey" act={monkey} x={seat[0]} y={seat[1]} t={t} size={300} shadow={false} hop={monkey.pose==='happy'?22*abs(sin(t*8)):0} r={r}/>}
      {air&&land<1&&<C who="inkthief" act={thief.pose==='grab'?thief:still('grab')} x={mix(tp[0],spot[0],land)} y={mix(tp[1],spot[1],land)} t={t} size={T} open={.3} shadow={false} r={6*sin(t*10)*(1-land)+r*.6} hop={60*sin(PI*land)}/>}
    </g>
    {pan<1300&&<g transform={`translate(0 ${H})`}><Wall x={pan} crack={1} hole={e(GO,.12)}/></g>}
    {t>GO&&t<2.6&&seq(12).map(i=>{const u=k(GO,.9),a=i*2.4;return <rect key={i} x={DOOR+pan*.7+cos(a)*(160+i*17%120)*u} y={140+H*.8+sin(a)*170*u+300*u*u} width="24" height="16" rx="4" fill="#e98f63" stroke={ink} strokeWidth="5" opacity={1-u*u}/>})}
    {mk<1&&<C who="ironmonkey" act={monkey} x={mp[0]} y={mp[1]} t={t} size={M} r={t>.5&&t<1.2?4*sin(t*36):0} squash={t>.4&&t<1.2?.09:0} shadow={mk<=0}/>}
    {!air&&<C who="inkthief" act={thief} x={tp[0]} y={tp[1]} t={t} size={T} right={t<.92} open={1} shadow={leap<=0||leap>=1} r={leap>0&&leap<1?360*leap:t>.92?-5+4*sin(t*30):0}/>}
    {t<1&&<Tile char="推" x={mix(560,PUSHX-120,k(.42,.42))} y={mix(6,G-150,k(.42,.42))-70*sin(PI*k(.42,.42))} size={150*(1-.35*k(.42,.42))} r={-360*k(.42,.42)} hot="rad"/>}{t>=.84&&t<HIT&&<Glow x={PUSHX-130} y={G-140} r={100} t={t}/>}
    <Impact x={JAM+205*BIG} y={G-110} k={k(HIT,.3)} power={power}/><Dust x={JAM+200} y={G+H} k={k(HIT,.6)} s={1.3+power}/><Flash c="推" x={600} y={20} t={t} a={HIT+.06} b={2.7} size={160}/>
    {/* 小鳥跟著飛，嚇一跳；最後停在一朵大雲上 */}
    {t>4.6&&t<6&&<Art name="prop:bird" x={track(t,[[4.6,980],[5.1,690],[5.5,700],[6,1000]])} y={92+14*sin(t*8)} size={92} r={8*sin(t*12)}/>}
    {cloud>0&&<At x={430} y={mix(640,392,cloud)-10*arc(5.6,.3)} s={1}><path d="M-560 220V6Q-540 -44 -470 -30Q-440 -84 -350 -58Q-290 -100 -200 -58Q-110 -92 -40 -50Q50 -88 120 -46Q210 -80 280 -38Q370 -66 420 -22Q520 -34 540 20V220Z" fill="#fff" stroke="#c9e4f7" strokeWidth="6"/><path d="M-420 0q60 -26 110 2M-120 6q70 -30 130 0M200 14q60 -24 110 4" stroke="#d9edfa" strokeWidth="10" strokeLinecap="round" fill="none"/></At>}
    {coda?<Ponder t={t} u={t-CODA} x={spot[0]} y={spot[1]+30}/>:land>=1&&<C who="inkthief" act={thief} x={spot[0]} y={spot[1]+30} t={t} size={T} open={1}/>}
    <Dust x={330} y={372} k={k(5.6,.5)} s={1.6}/>
  </Cam></g>
}
/** 跳：樹在哪、樹頂多高 */
const LX=-300,LTOP=-96
function LastHop({t:real,power}:P){
  const id=useId(),t=stop(real,HIT,.12),{ease:e,k,arc}=timing(t),A=HIT,B=2.18,D=3.42,h1=120+70*power,h2=300+190*power
  const up1=k(A+.1,B-A-.1),up2=k(B+.08,D-B-.08),x=t<B?mix(JAM,60,up1):mix(60,LX,up2),wobble=t>D?Math.exp(-(t-D)*1.1)*sin((t-D)*7.5):0,dip=(38+26*power)*wobble
  const y=t<B?G-h1*4*up1*(1-up1):t<D?mix(G,LTOP,up2)-h2*4*up2*(1-up2):LTOP+dip,r=t<D?14*sin(PI*up2)-8*sin(PI*up1):-7+6*wobble
  const s=mix(BIG,1.02,e(B,1)),sq=.3*arc(A,.24)+.34*arc(B,.24)+.18*arc(D,.3)+(up1>0&&up1<1?-.12*sin(PI*up1):0)+(up2>0&&up2<1?-.16*sin(PI*up2):0)
  // 三個人：先跳上車，再一起往上跳、一起落下來
  const on=k(.42,.5),all=t>.98&&t<A?95*sin(PI*k(1.02,.46)):0,lag=(up1>0&&up1<1?46*sin(PI*up1):0)+(up2>0&&up2<1?(50+50*power)*sin(PI*up2):0),a=r*PI/180
  const seat=(dx:number,dy:number):Point=>[x+(dx*cos(a)-dy*(1-sq)*sin(a))*s,y+(dx*sin(a)+dy*(1-sq)*cos(a))*s]
  const back=seat(128,-140),hood=seat(-142,-132),mp=on<1?toss([PUSHX,G],back,on,170):back,tp=on<1?toss([PULLX,G],hood,on,170):hood
  const monkey=poses(t,[[0,'know'],[.32,'jump'],[A,'happy'],[B+.4,'surprised'],[D,'dizzy'],[4.5,'laugh']]),thief=poses(t,[[0,'think'],[.38,'happy'],[B+.5,'surprised'],[D,'happy'],[D+.02,'dizzy'],[4.7,'happy']]),yang=poses(t,[[0,'think'],[.4,'happy'],[A,'jump'],[B+.45,'surprised'],[D,'dizzy'],[4.45,'surprised'],[5.1,'laugh']])
  const c=e(CODA-.2,.55),coda=t>=CODA,joy=t>4.7?16*abs(sin(t*8)):0,bird=k(4.05,.42),tile=k(.3,.42)
  return <g transform={shake(t,A,.3+.5*power)}><g transform={shake(t,B,.4+.6*power)}><Cam z={mix(track(t,[[0,.8],[.5,.7],[1.5,.68],[1.8,.58],[2.18,.6],[2.9,.56],[3.5,.7],[4.3,.8],[6,.8]]),1.14,c)} x={mix(track(t,[[0,400],[1.5,370],[2.18,130],[2.9,-60],[3.5,-280],[6,-290]]),hood[0]+70,c)} y={mix(mix(track(t,[[0,186],[.5,108],[1.5,96],[1.8,60],[2.18,66],[6,66]]),mix(y-190,LTOP-160,e(3.3,.5)),e(2.2,.35)),hood[1]-140,c)}>
    <Yard t={t}/><Shop t={t}/>
    <g transform={`translate(0 ${dip*.55})`}><BigTree x={LX} y={G-20} size={690} sway={9*wobble+1.4*sin(t*1.7)}/></g>
    <Car x={x} y={y} s={s} r={r} t={t} spin={-(JAM-x)*1.3} squash={sq} shadow={t<B} rider={driver(t,yang,all*.6+lag*.7+joy)}/>
    <Wall crack={1} hole={e(A+.1,.12)}/>
    {t>A+.1&&t<2.6&&seq(9).map(i=>{const u=k(A+.1,.9),q=i*2.4;return <rect key={i} x={DOOR+cos(q)*(120+i*17%120)*u} y={130+sin(q)*150*u+320*u*u} width="24" height="16" rx="4" fill="#e98f63" stroke={ink} strokeWidth="5" opacity={1-u*u}/>})}
    <C who="ironmonkey" act={monkey} x={mp[0]} y={mp[1]} t={t} size={M*.94} shadow={on<=0} hop={all+lag+(monkey.pose==='laugh'?joy:0)} r={on>0&&on<1?-360*on:r} squash={.2*arc(A,.24)+.2*arc(B,.24)}/>
    {!coda&&<C who="inkthief" act={thief} x={tp[0]} y={tp[1]} t={t} size={T*.96} open={1} right={t<.38||t>=D} shadow={on<=0} hop={all*1.15+lag*1.2+(thief.pose==='happy'?joy:0)} r={on>0&&on<1?360*on:r} squash={.2*arc(A,.24)+.2*arc(B,.24)}/>}
    {/* 前面的樹葉蓋住輪子：車是卡在樹裡，不是浮在樹上 */}
    {t>D-.08&&<><clipPath id={id}><path d={`M${LX-420} 600V${LTOP-24+dip}${seq(14).map(i=>`q30 ${i%2?-34:-22} 60 0`).join('')}V600Z`}/></clipPath><g clipPath={`url(#${id})`}><g transform={`translate(0 ${dip*.55})`}><BigTree x={LX} y={G-20} size={690} sway={9*wobble+1.4*sin(t*1.7)}/></g></g></>}
    {t>D&&t<5.2&&seq(18).map(i=>{const u=k(D+i%5*.06,1.5),q=i*2.4;return u>0&&u<1&&<Art key={i} name="prop:leaf" x={LX+cos(q)*(150+i*37%170)*Math.sqrt(u)} y={LTOP-40+sin(q)*150*Math.sqrt(u)+330*u*u} size={34+i%3*8} r={t*220+i*40}/>})}
    {tile<1&&t<.9&&<Tile char="跳" x={mix(560,PUSHX-40,tile)} y={mix(6,G-60,tile)-70*sin(PI*tile)} size={150*(1-.35*tile)} r={-360*tile} hot="rad"/>}{tile>=1&&t<A&&<Glow x={mp[0]} y={mp[1]} r={90} t={t}/>}
    <Flash c="跳" x={590} y={-176} t={t} a={A+.06} b={2.62} size={200}/>
    <Impact x={JAM} y={G-30} k={k(A,.45)} power={power*.8}/><Dust x={JAM} y={G} k={k(A,.6)} s={1.5+power}/><Dust x={60} y={G} k={k(B,.7)} s={1.7+power}/><Impact x={60} y={G-6} k={k(B,.4)} power={power*.7}/><Pop x={LX} y={LTOP-10} k={k(D,.5)} color="#b9f08a"/>
    {/* 小鳥以為是新的窩，停在楊捷睿頭上 */}
    {bird>0&&(()=>{const home=seat(8,-300),p=bird<1?toss([LX-560,LTOP-260],home,bird,40):[home[0],home[1]-joy*1.1-(yang.pose==='dizzy'?-30:0)] as Point;return <Art name="prop:bird" x={p[0]} y={p[1]-18} size={104} flip={bird<1} r={bird<1?-14:7*sin(t*6)}/>})()}
    {coda&&<Ponder t={t} u={t-CODA} x={hood[0]} y={hood[1]} size={T*.96} side={-1} shadow={false}/>}
  </Cam></g></g>
}
function LastYell({t:real,power}:P){
  const t=stop(real,HIT,.12),{ease:e,k,arc,span}=timing(t),OUT=2.42,RUNS=2.78,V=820
  const halt=k(4.02,.28),again=t>=5.02,pan=t<RUNS?0:V*(Math.min(t,4.02)-RUNS)+V*.14*(1-(1-halt)**2),running=t>=RUNS&&t<4.12
  const fright=(90+75*power)*arc(HIT+.02,.55),eye=over(k(1.58,.25)),shy=e(OUT-.22,.2)*(1-e(RUNS,.2))
  const x=again?mix(150,-760,k(5.02,.75)**1.6):track(t,[[0,JAM],[HIT,JAM],[1.8,JAM-14],[OUT,JAM],[RUNS,60],[3.3,120],[4.1,140],[5.02,150]]),bobble=running||again?26*abs(sin(t*13)):0
  const leap=k(.26,.56),TB=996,YB=668,MB=826
  const run=(b:number,to:number,late:number)=>track(t,[[0,b],[RUNS+.05,b],[3.35+late,to],[8,to]])
  const mx=run(MB,572,0)-(t>5.2?e(5.2,.9)*1000:0),yx=run(YB,412,.02)-(t>5.12?e(5.12,.85)*1000:0),tx=run(TB,752,.06),scare=arc(4.36,.34)
  const monkey=poses(t,[[0,'know'],[.3,'hug'],[.98,'bare-shout'],[2.1,'surprised'],[RUNS,'dash'],[4.2,'surprised'],[5.12,'dash']]),yang=poses(t,[[0,'think'],[.3,'jump'],[.86,'idle'],[1,'point'],[2.05,'surprised'],[RUNS,'dash'],[4.26,'flee'],[4.72,'surprised'],[5.05,'dash']])
  const thief=poses(t,[[0,'think'],[.26,'happy'],[.94,'laugh'],[2.15,'surprised'],[RUNS,'dash'],[4.32,'scared'],[4.8,'surprised'],[5.2,'reach']]),yell=t>.98&&t<2,step=(o:number)=>running?24*abs(sin(t*13+o)):0,c=e(CODA-.2,.55),coda=t>=CODA,tile=k(.3,.42)
  const cup=(fit:(a:number,b:number)=>Point)=>yell&&monkey.pose==='bare-shout'?<>{[[.33,.47,-24,1],[.6,.5,24,0]].map(([a,b,q,f],i)=>{const [p,o]=fit(a,b);return <Glove key={i} k="open" by="mid" x={p+(i?14:-14)} y={o} size={M*.3} r={q} flip={f>0}/>})}</>:null
  const y0=leap<1?toss([JAM-2*BIG,G-128*BIG],[YB,G],leap,130):[yx,G] as Point,t0=leap<1?toss([PULLX,G],[TB,G],leap,330):[tx,G] as Point
  return <g transform={shake(t,HIT,.3+.6*power)}><g transform={shake(t,4.3,.25)}><Cam z={mix(track(t,[[0,.8],[.8,.72],[1.5,.74],[2.6,.76],[3.3,.8],[6,.8]]),1.24,c)} x={mix(track(t,[[0,400],[.8,556],[2.2,556],[2.6,584],[3.3,410],[6,410]]),748,c)} y={mix(track(t,[[0,186],[.8,176],[1.5,150],[1.7,116],[2.05,122],[2.4,176],[3.3,186]]),222,c)}>
    <Yard t={t} pan={pan}/>{pan<1300&&<Shop t={t} x={pan}/>}<Speed t={t} k={.35*span(RUNS+.1,4.05,.2)}/>
    <Car x={x} y={G-fright-bobble} s={BIG*mix(1,.82,e(RUNS,.5))} t={t} spin={-pan*1.1-(again?(t-5)*900:0)} r={running||again?-4+5*sin(t*13):8*sin(t*40)*arc(1.6,.6)} squash={.32*shy-.12*arc(HIT,.4)+.12*arc(2.02,.2)+.1*scare} eyes={t>1.58?eye*1.15:0} look={t>1.95&&t<OUT?1.15:t>3.25&&t<4.95?1.15:-.2} shadow rider={leap<=0&&driver(t,poses(t,[[0,'think']]))}/>
    {pan<1300&&<Wall x={pan} crack={1}/>}
    {coda?<Ponder t={t} u={t-CODA} x={tx} y={G}/>:<C who="inkthief" act={thief} x={t0[0]} y={t0[1]} t={t} size={T} right={t<.26} open={thief.pose==='scared'?.1:thief.pose==='reach'?[.55+.45*sin(t*15),.1]:1} shadow={leap<=0||leap>=1} hop={(thief.pose==='reach'?30*abs(sin((t-5.2)*7.4)):0)+step(2)+44*scare+(yell?34+14*abs(sin(t*20)):0)} r={leap>0&&leap<1?360*leap:yell?-9+4*sin(t*34):thief.pose==='reach'?-6*sin((t-5.2)*7.4):0} squash={.13*span(.84,1,.08)-(yell?.05*abs(sin(t*30)):0)}/>}
    <C who="ironmonkey" act={monkey} x={mx} t={t} size={M} hop={step(0)+(t>5.12?24*abs(sin(t*13)):0)+48*arc(4.26,.34)} r={yell?-8+4*sin(t*34):0} squash={.13*span(.82,.98,.08)-(yell?.05*abs(sin(t*30)):0)} over={cup}/>
    {leap>0&&<C who="yang" act={yang} x={y0[0]} y={y0[1]+(leap>=1?8:0)} t={t} size={Y} right={yang.pose==='flee'} shadow={leap>=1} hop={step(1)+(t>5.05?24*abs(sin(t*13+1)):0)+40*arc(4.3,.34)} r={leap<1?-360*leap:yell?-8+4*sin(t*34+1):0} squash={.13*span(.86,1.02,.08)}/>}
    {tile<1&&<Tile char="叫" x={mix(560,MB-30,tile)} y={mix(6,G-190,tile)-70*sin(PI*tile)} size={150*(1-.4*tile)} r={-360*tile} hot="rad"/>}
    {/* 三個人的聲音合成一個大大的「叫」，撞在車屁股上 */}
    {[[YB-80,250,0],[MB-60,112,.05],[TB-60,84,.1]].map(([a,b,q],i)=><Waves key={i} x={a} y={b} k={k(1+q,.7)} reach={230+130*power} color={['#ffe14d','#ff9a3d','#c3b2ff'][i]}/>)}
    {t>1.04&&t<HIT&&<Tile char="叫" x={mix(MB-90,JAM+200,k(1.04,.46))} y={mix(96,150,k(1.04,.46))} size={90+(120+90*power)*k(1.04,.46)} r={12*sin(t*30)} hot="rad" color="#ff7a1f" bare/>}
    <Impact x={JAM+130} y={G-140} k={k(HIT,.32)} power={power}/><Flash c="叫" x={104} y={0} t={t} a={HIT+.06} b={2.7} size={176}/>
    <Dust x={JAM} y={G} k={k(2.02,.5)} s={1.4}/><Dust x={300} y={G} k={k(OUT+.1,.6)} s={1.6}/>
    {(running||again)&&seq(4).map(i=><Dust key={i} x={x+220+i*40} y={G} k={(t*2.6+i*.25)%1} s={.95}/>)}
    {/* 車回頭叭一聲，換大家嚇一跳 */}
    <At x={x-130*.98} y={G-168*.98} s={1}><Waves x={-20} y={-30} k={k(4.3,.55)} dir={180} reach={210}/><Waves x={-20} y={-30} k={k(4.42,.55)} dir={228} reach={210}/></At>
    {[[mx,64],[yx,96],[tx,64]].map(([a,b],i)=><Mark key={i} x={a-10} y={b} s={1.15*over(k(4.36+i*.05,.16))*(1-k(4.85,.12))}/>)}
  </Cam></g></g>
}

const PAGES:Record<string,(p:P)=>ReactNode>={big:Big,make:Make,want:Want,'do打':DoHit,'do接':DoCatch,night:Night,wild:Wild,'stop丟':StopThrow,'stop抱':StopHug,cry:Cry,offer:Offer,'craft毛':CraftFur,'craft手':CraftHand,car:CarPage,heavy:Heavy,'last推':LastPush,'last跳':LastHop,'last叫':LastYell}
function HandsRun({page,c,t,hits,pulse,power=.5}:Shot){
  const Page=PAGES[page+c]
  return <Tap.Provider value={{pulse,hits}}><Page t={t} hits={hits} pulse={pulse} power={power}/></Tap.Provider>
}
export const reels:Reel[]=[{id:'handsrun',hero:'鐵手猴',push:true,thirdTap:clink,Scene:HandsRun}]
