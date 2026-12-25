import {useId,type ReactNode} from 'react'
import {Art,At,Gust,Pop,ink,seq,sides,sin,cos,abs,PI,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Actor,Puff,Shadow,Sweat} from './PullDoor'
import {burp} from '../../lib/sfx'

// 《朋友，出來玩！》：樹上那塊點點大布是鐵甲龜的褲子。披著、當船帆、拿在手上、穿在身上都是同一種點點，
// 孩子有機會比雷蛙先發現。雷蛙帶電、鐵甲龜是鐵的，所以抱在一起會滋滋滋。
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const clamp=(u:number)=>Math.max(0,Math.min(1,u))
const SIZE=216, G=376
/** 河這邊雷蛙站的地方、車停的地方、船停的地方；河那邊雷蛙站的地方、殼的位置、船靠岸的位置 */
const BANK=112, CAR=304, DOCK=664, HERE=246, DEN=566, MOOR=34
/** 水面、船浮在水上的高度 */
const SEA=318, FLOAT=374
/** 船上兩個人的位置（船的座標：水線正中間是 (0,0)）。鐵甲龜站高一點，才看得到他的褲子 */
const AFT:Point=[-88,-16], FORE:Point=[94,-50]
const DOT='#ff5468', SKIN='#ff9d1e'

const Dots=({x0,x1,y0,y1,gap=27,rad=7.5}:{x0:number;x1:number;y0:number;y1:number;gap?:number;rad?:number})=><g fill={DOT}>{seq(Math.ceil((y1-y0)/gap)).map(j=>seq(Math.ceil((x1-x0)/gap)).map(i=><circle key={i+'-'+j} cx={x0+i*gap+(j%2?gap/2:0)} cy={y0+j*gap} r={rad}/>))}</g>
/** 大布：上緣掛在 (0,0) 左右各 top 寬，往下垂 len。lean 是下緣被風吹到旁邊多少 */
function Cloth({t,top=62,bottom=62,len=92,lean=0,wave=1}:{t:number;top?:number;bottom?:number;len?:number;lean?:number;wave?:number}){
  const id=useId(),q=(i:number)=>wave*7*sin(t*8+i*1.5)
  const d=`M${-top} 0Q0 -9 ${top} 0Q${mix(top,bottom,.5)+lean*.4+q(1)} ${len*.5} ${bottom+lean+q(2)} ${len}Q${bottom*.5+lean} ${len-14+q(3)} ${lean} ${len+q(4)*.6}Q${-bottom*.5+lean} ${len+14+q(5)} ${-bottom+lean+q(6)} ${len}Q${-mix(top,bottom,.5)+lean*.4+q(7)} ${len*.5} ${-top} 0Z`
  const far=Math.max(top,bottom)+abs(lean)+20
  return <g><clipPath id={id}><path d={d}/></clipPath><path d={d} fill="#fff"/><g clipPath={`url(#${id})`}><Dots x0={-far} x1={far} y0={12} y1={len+30}/></g><path d={d} fill="none" stroke={ink} strokeWidth="6" strokeLinejoin="round"/></g>
}
/** 攤開來就看得出是褲子：腰的正中間是 (0,0)。sway 是褲管被風吹到右邊多少，puff 是裝滿風，kick 是褲管亂踢 */
function Pants({t,sway=0,puff=0,kick=1}:{t:number;sway?:number;puff?:number;kick?:number}){
  const id=useId(),foot=(d:number):Point=>{const q=t*9+(d>0?1.9:0);return [d*35+sway+kick*9*sin(q),112-abs(sway)*.25+kick*5*cos(q)]}
  const [ax,ay]=foot(-1),[bx,by]=foot(1),m=sway*.4
  const d=`M-58 0H58Q${68+puff*18+m} 44 ${bx+29} ${by}L${bx-27} ${by+4}Q${12+m} 86 ${m} 62Q${-12+m} 86 ${ax+27} ${ay+4}L${ax-29} ${ay}Q${-68+puff*6+m} 44 -58 0Z`
  return <g strokeLinejoin="round"><clipPath id={id}><path d={d}/></clipPath><path d={d} fill="#fff"/><g clipPath={`url(#${id})`}><Dots x0={-110+m} x1={150+m} y0={30} y1={140}/><path d="M-64 -4H64V13H-64Z" fill="#ffd44c" stroke={ink} strokeWidth="5"/></g><path d={d} fill="none" stroke={ink} strokeWidth="6"/></g>
}
/** 鐵甲龜穿著褲子時，褲子中心在圖上的左右位置（各姿勢的腿不一樣；圖朝左） */
const HIP:Record<string,number>={idle:.485,lookup:.465,show:.455,smug:.405,ponder:.475,giggle:.485,surprised:.465,know:.465,lift:.465,wait:.475}
function Turtle({x,y,pose,size=SIZE,r=0,h=1,w=1,right=false,pants=false}:{x:number;y:number;pose:string;size?:number;r?:number;h?:number;w?:number;right?:boolean;pants?:boolean}){
  const id=useId(),hip=HIP[pose]
  const d='M-.205 -.03Q0 .03 .215 -.03L.262 .14Q.17 .178 .055 .16L.004 .075L-.055 .16Q-.17 .178 -.272 .14Z'
  return <><Actor who="ironturtle" pose={pose} x={x} y={y} size={size} r={r} h={h} w={w} right={right}/>
    {pants&&hip&&<g transform={`translate(${x} ${y}) rotate(${r}) scale(${(right?-1:1)*w} ${h}) translate(${(hip-.5)*size} ${(.765-.953)*size}) scale(${size})`}>
      <clipPath id={id}><path d={d}/></clipPath><path d={d} fill="#fff"/><g clipPath={`url(#${id})`}><g transform="scale(.0046)"><Dots x0={-70} x1={70} y0={8} y1={50} gap={21} rad={6}/><path d="M-60 -14Q0 14 60 -14V0Q0 26 -60 0Z" fill="#ffd44c"/></g></g><path d={d} fill="none" stroke={ink} strokeWidth=".024" strokeLinejoin="round"/></g>}</>
}
/** 雷蛙：披風綁在脖子上，拖在後面；run 是跑多快（披風飄起來） */
function Frog({x,y,pose,size=SIZE,r=0,h=1,w=1,right=true,cape=0,run=0,t}:{x:number;y:number;pose:string;size?:number;r?:number;h?:number;w?:number;right?:boolean;cape?:number;run?:number;t:number}){
  return <>{cape>0&&<g transform={`translate(${x} ${y}) rotate(${r}) scale(${(right?-1:1)*w*size/SIZE*cape} ${h*size/SIZE*cape})`}><g transform={`translate(26 -104) rotate(${-34-44*run})`}><Cloth t={t} top={16} bottom={50} len={104} lean={8}/></g></g>}
    <Actor who="boomfrog" pose={pose} x={x} y={y} size={size} r={r} h={h} w={w} right={right}/></>
}
/** 青蛙的長舌頭 */
const Tongue=({a,b,sag=0}:{a:Point;b:Point;sag?:number})=>{const d=`M${a[0]} ${a[1]}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+sag} ${b[0]} ${b[1]}`;return <g fill="none" strokeLinecap="round"><path d={d} stroke={ink} strokeWidth="21"/><path d={d} stroke="#ff7b9c" strokeWidth="13"/><circle cx={b[0]} cy={b[1]} r="15" fill="#ff7b9c" stroke={ink} strokeWidth="5"/></g>}
/** 從殼裡伸出來的一隻手：a 是殼口，b 是手掌，r 是手掌轉幾度 */
function Arm({a,b,r=0,bend=0}:{a:Point;b:Point;r?:number;bend?:number}){
  const d=`M${a[0]} ${a[1]}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+bend} ${b[0]} ${b[1]}`
  return <g strokeLinecap="round"><path d={d} fill="none" stroke={ink} strokeWidth="40"/><path d={d} fill="none" stroke={SKIN} strokeWidth="28"/>
    <At x={b[0]} y={b[1]} r={r}><g fill={SKIN} stroke={ink} strokeWidth="6">{[-34,0,34].map(q=><ellipse key={q} cy="-34" rx="11" ry="19" transform={`rotate(${q})`}/>)}<ellipse cy="-28" rx="10" ry="17" transform="rotate(92)"/><circle r="25"/></g><circle r="21" fill={SKIN}/><circle cy="-17" r="14" fill={SKIN}/></At></g>
}
const Bubble=({x,y,s=1,children}:{x:number;y:number;s?:number;children:ReactNode})=><At x={x} y={y} s={s}><path d="M-104 0C-128 -44 -84 -84 -42 -70C-22 -104 40 -104 56 -70C104 -84 132 -36 104 -2C126 40 78 78 40 62C14 88 -40 86 -54 60C-98 72 -124 36 -104 0Z" fill="#fff" stroke={ink} strokeWidth="6"/>{children}</At>
const Say=({x,y,s,children}:{x:number;y:number;s:number;children:string})=><text x={x} y={y} textAnchor="middle" fontSize={s} fontWeight="700" fill="#e2553f" stroke="#fff" strokeWidth={s*.18} paintOrder="stroke" strokeLinejoin="round" style={{fontFamily:'var(--kai)'}}>{children}</text>

/** 船：水線正中間是 (0,0)。sail 0 是光光的桿子，1 是掛著點點大布；up 是帆拉上去多少 */
function Boat({x,y,r=0,t,sail=0,up=1,wind=0,children}:{x:number;y:number;r?:number;t:number;sail?:number;up?:number;wind?:number;children?:ReactNode}){
  return <At x={x} y={y} r={r}><g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M-3 -40V-272H11V-40Z" fill="#b4713f"/><path d="M4 -272V-302L38 -289L4 -278" fill="#ffd44c"/><path d="M-86 -258Q4 -270 94 -258V-246Q4 -258 -86 -246Z" fill="#b4713f"/></g>
    {sail>0&&<g transform={`translate(4 ${mix(-70,-250,up)}) scale(1.42 ${1.42*mix(.2,1,up)})`}><Pants t={t} sway={34*wind} puff={wind} kick={.4+wind}/></g>}
    {children}
    <g stroke={ink} strokeWidth="7" strokeLinejoin="round"><path d="M-160 -48Q0 -32 160 -48Q150 22 100 36H-100Q-150 22 -160 -48Z" fill="#ffb247"/><path d="M-152 -18Q0 -2 152 -18" fill="none" stroke="#e58a2c" strokeWidth="8"/></g>{sides.map(d=><circle key={d} cx={d*84} cy="6" r="11" fill="#fff3d0" stroke={ink} strokeWidth="5"/>)}</At>
}
/** 敞篷小車，朝右；(0,0) 是輪子底。坐在裡面的人畫在車身後面 */
const Car=({x,y,r=0,spin=0,children}:{x:number;y:number;r?:number;spin?:number;children?:ReactNode})=><At x={x} y={y} r={r}>{children}
  <g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M56 -82L74 -122L90 -118L82 -78Z" fill="#d6f2ff"/><path d="M-116 -46Q-122 -84 -88 -86L62 -86Q106 -82 118 -58Q126 -34 110 -26H-106Q-118 -30 -116 -46Z" fill="#ff5a5a"/><path d="M-52 -86Q-56 -56 -32 -54H26Q42 -56 40 -86" fill="none" stroke="#c93a44" strokeWidth="5"/><ellipse cx="110" cy="-56" rx="9" ry="12" fill="#ffe27a"/></g>
  {sides.map(d=><At key={d} x={d*66} y={-25} r={spin}><circle r="25" fill="#4a4259" stroke={ink} strokeWidth="6"/><circle r="11" fill="#e9e4f2"/><path d="M-11 0H11M0 -11V11" stroke="#8c84a3" strokeWidth="4"/></At>)}</At>

/** 曬衣繩：中間空著兩個夾子——少了一件 */
const Line=({t,s=1,x=0,y=0}:{t:number;s?:number;x?:number;y?:number})=><At x={x} y={y} s={s}><g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M448 352V150H460V352ZM772 352V150H784V352Z" fill="#b4713f"/></g><path d="M454 162Q616 198 778 162" fill="none" stroke={ink} strokeWidth="5"/>
  <At x={506} y={174} r={5*sin(t*2)}><Art name="🧦" x={0} y={34} size={66}/></At><At x={722} y={174} r={5*sin(t*2+1)}><Art name="👕" x={0} y={36} size={76}/></At>
  {[588,642].map((px,i)=><At key={px} x={px} y={176} r={14*sin(t*3+i*2)}><path d="M-5 -10H5L7 16H-7Z" fill="#ffd44c" stroke={ink} strokeWidth="4"/></At>)}</At>

/** 天、遠山、河。scroll 是船跑了多遠（遠的慢、近的快） */
function River({t,scroll=0}:{t:number;scroll?:number}){
  const id=useId(),wrap=(v:number,n:number)=>((v%n)+n)%n
  const ridge=(y:number,amp:number,sp:number)=>`M-420 520`+seq(56).map(i=>{const x=-420+i*30,q=(x+scroll*sp)/100;return `L${x} ${(y+amp*sin(q)+amp*.5*sin(q*2.3+1)).toFixed(1)}`}).join('')+'V520Z'
  return <><defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="320"><stop stopColor="#ffb9d6"/><stop offset="1" stopColor="#fff6cf"/></linearGradient></defs>
    <rect x="-420" y="-420" width="1660" height="1000" fill={`url(#${id})`}/><circle cx="652" cy="82" r="42" fill="#fffbe6" stroke="#ffffff88" strokeWidth="16"/>
    {seq(6).map(i=><At key={i} x={wrap(i*263-scroll*.14+t*7,1560)-340} y={54+i%3*40} s={.74+i%2*.2}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fffc"/></At>)}
    <path d={ridge(278,17,.2)} fill="#dcc6f3"/><path d={ridge(300,11,.36)} fill="#a8dfc4"/>
    <rect x="-420" y={SEA} width="1660" height="600" fill="#57c6de"/><path d={`M-420 ${SEA}H1240V${SEA+9}H-420Z`} fill="#a9ecf4"/>
    {seq(28).map(i=>{const row=i%4;return <path key={i} d={`M${wrap(i*173-scroll*(.7+row*.22)+t*9,1560)-340} ${340+row*28}q14 -9 28 0t28 0`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".65"/>})}
  </>
}
/** 草地：left 是河這邊、right 是河那邊、all 整片都是。岸蓋在船和水的前面；ox 是往右推多少 */
function Bank({t,side,ox=0}:{t:number;side:'left'|'right'|'all';ox?:number}){
  const d=side==='all'?'M-420 332Q200 316 420 330T1240 326V900H-420Z':side==='left'?'M-420 334Q60 322 450 332Q490 338 482 372Q490 420 450 900H-420Z':'M1240 330Q600 320 168 332Q128 338 136 372Q128 420 168 900H1240Z'
  return <g transform={`translate(${ox} 0)`}><path d={d} fill="#bfe67e" stroke="#84c053" strokeWidth="6"/>{side!=='all'&&<path d={side==='left'?'M478 352Q486 420 452 900':'M140 352Q132 420 166 900'} fill="none" stroke="#a5d566" strokeWidth="12"/>}
    {seq(26).map(i=>{const x=i*61%1240-190,on=side==='all'||(side==='left'?x<430:x>196);return on&&<g key={i} transform={`translate(${x} ${352+i*37%92}) rotate(${6*sin(t*2+i)})`}>{i%3?<path d="M-9 0q-3 -13 -9 -17M0 0V-20M9 0q3 -13 9 -17" stroke="#84c053" strokeWidth="5" fill="none" strokeLinecap="round"/>:<><path d="M0 0V-18" stroke="#5aa845" strokeWidth="5"/><circle cy="-22" r="8" fill={i%2?'#fff':'#ffd44c'}/><circle cy="-22" r="3.4" fill={i%2?'#ffb33c':'#fff'}/></>}</g>})}</g>
}
/** 船身前面那層水：船看起來才是浮著的 */
const Foam=({t,x0=-420,x1=1240,y=388,scroll=0}:{t:number;x0?:number;x1?:number;y?:number;scroll?:number})=>{const n=Math.ceil((x1-x0)/28);return <g><path d={`M${x0} 900`+seq(n+1).map(i=>{const x=Math.min(x1,x0+i*28);return `L${x} ${(y+5*sin((x+scroll)/34+t*2.4)).toFixed(1)}`}).join('')+`V900Z`} fill="#49b8d4" opacity=".93"/><path d={'M'+seq(n+1).map(i=>{const x=Math.min(x1,x0+i*28);return `${x} ${(y+5*sin((x+scroll)/34+t*2.4)).toFixed(1)}`}).join('L')} fill="none" stroke="#d3f6fb" strokeWidth="6" strokeLinejoin="round"/></g>}
const Splash=({x,y,k,s=1}:{x:number;y:number;k:number;s?:number})=>k<=0||k>=1?null:<g>{seq(13).map(i=>{const q=(i/12-.5)*2;return <ellipse key={i} cx={x+q*130*s*k} cy={y-(170-abs(q)*90)*s*sin(PI*Math.min(1,k*1.05))*(.6+i%3*.2)} rx={(9+i%3*4)*(1-k*.4)*s} ry={(13+i%3*4)*(1-k*.4)*s} fill="#d9f8ff" stroke="#58c4de" strokeWidth="3"/>})}</g>
const Splashes=({x,y,k,s=.8}:{x:number;y:number;k:number;s?:number})=><>{sides.map(d=><Splash key={d} x={x+d*178} y={y} k={k} s={s}/>)}</>
/** 船底兩邊濺起來的水 */
const Wake=({x,y,t,v}:{x:number;y:number;t:number;v:number})=>v<=0?null:<g>{seq(12).map(i=>{const u=(t*2.3+i/12)%1;return <circle key={i} cx={x-130-190*u*v} cy={y-70*sin(PI*u)*(.4+i%3*.3)*v} r={(8+i%3*4)*(1-u*.6)} fill="#fff" stroke="#8fdcec" strokeWidth="3" opacity={1-u}/>})}</g>
/** 樹：上面掛著大布，站著、跳起來都搆不到。r 是被拉彎多少 */
const TREE:Point=[612,G], TALL=1.45, HANG:Point=[-116*TALL,-214*TALL]
const Tree=({r,t,cloth}:{r:number;t:number;cloth:boolean})=><At x={TREE[0]} y={TREE[1]} r={r} s={TALL}><g stroke={ink} strokeWidth="4.5" strokeLinejoin="round"><path d="M-22 4Q-12 -90 -24 -168Q-80 -196 -156 -204L-154 -219Q-70 -216 -14 -196L22 -196Q12 -90 28 4Z" fill="#b4713f"/><path d="M-66 -190Q-100 -246 -46 -270Q-34 -330 30 -326Q92 -346 118 -290Q170 -264 146 -208Q128 -160 70 -178Q10 -150 -26 -180Q-50 -174 -66 -190Z" fill="#8ed07a"/></g>
  {[[-10,-216],[44,-236],[92,-206]].map(([x,y],i)=><Art key={i} name="🍎" x={x} y={y} size={34}/>)}
  {cloth&&<g transform="translate(-116 -214) scale(.72)"><Cloth t={t} top={46} bottom={58} len={88} wave={.8}/></g>}</At>
/** 傘面：桿子就是船的桅杆，所以只留圖的上半截。(0,0) 是傘頂；up 是 1 撐開、負的是被風吹翻 */
function Canopy({y,s,up}:{y:number;s:number;up:number}){
  const id=useId()
  return <g transform={`translate(4 ${y}) scale(${s} ${s*up})`}><clipPath id={id}><rect x="-170" y="-90" width="340" height="213"/></clipPath><g clipPath={`url(#${id})`}><Art name="prop:umbrella-flower" x={0} y={78} size={310}/></g></g>
}

export function ComeOut({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const zone=p==='go'||p==='cloth'?'meadow':p==='water'||p==='ride'?'left':['sail','nosail','engine'].includes(p)?'open':'right',open=zone==='open'
  // 雷蛙。wet 是人在水裡（畫在前面那層水的後面）
  let x=zone==='right'?HERE:BANK,y=G,pose='idle',right=true,r=0,size=SIZE,h=1+.014*sin(t*5),w=1-.01*sin(t*5),o=1,wet=false
  let cape=p==='water'||p==='ride'?1:0,run=0
  // 鐵甲龜（殼裡或站著）
  let tx=DEN,ty=G,tpose='shell',tr=0,th=1,tw=1,tsize=SIZE,pants=false,turtle=zone==='right'
  // 船。aboard 時雷蛙的座標是船的座標
  const sailing=['sail','call','come','why','pants'].includes(p)
  const boat={x:zone==='right'?MOOR:400,y:FLOAT+4*sin(t*2),r:1.6*sin(t*1.7),sail:sailing?1:0,up:1,wind:p==='sail'?1:.25+.15*sin(t*1.4),show:zone!=='meadow'}
  // ox：河那邊的岸、殼、曬衣繩往右推多少（船靠岸的時候用）
  let aboard=open,scroll=0,shake=0,ox=0,sea=true
  const cam={x:400,y:225,z:1}
  // 由後到前：天空的特效、水裡（船後面）、船上、船和前面那層水之間、岸上、最前面
  const sky:ReactNode[]=[],deep:ReactNode[]=[],crew:ReactNode[]=[],mid:ReactNode[]=[],back:ReactNode[]=[],front:ReactNode[]=[]
  const hop=(speed=13,by=12)=>by*abs(sin(t*speed))
  /** 雷蛙圖上的比例換成座標（圖朝左）；嘴巴大約在 (.41,.5) */
  const spot=(u:number,v:number):Point=>{const dx=(right?-1:1)*(u-.5)*size,dy=(v-.953)*size,q=r*PI/180;return [x+dx*cos(q)-dy*sin(q),y+dx*sin(q)+dy*cos(q)]}
  /** 以肚子為軸翻跟斗 */
  const roll=(bx:number,by:number,deg:number)=>{const q=deg*PI/180,l=.42*size;x=bx-l*sin(q);y=by+l*cos(q);r=deg}
  const belly=(ground:number)=>ground-.42*size
  const stars=(cx:number,cy:number,from:number,to:number,list=front)=>{if(t>from&&t<to)list.push(...seq(3).map(i=><Art key={'st'+i} name="⭐" x={cx+62*cos(t*5+i*2.1)} y={cy+13*sin(t*5+i*2.1)} size={30}/>))}
  const hearts=(cx:number,cy:number,n=4)=>front.push(...seq(n).map(i=>{const u=(t*.8+i/n)%1;return <path key={'ht'+i} transform={`translate(${cx+(i-(n-1)/2)*40+10*sin(t*4+i)} ${cy-120*u}) scale(${.75*sin(PI*u)})`} d="M0 26C-52 -8 -34 -46 -12 -36C-4 -33 0 -26 0 -20C0 -26 4 -33 12 -36C34 -46 52 -8 0 26Z" fill="#ff6b86" stroke={ink} strokeWidth="5"/>}))
  const lines=(n:number,o:number)=>sky.push(...seq(n).map(i=>{const u=(t*2+i/n)%1;return <path key={'w'+i} d={`M${1060-1500*u} ${-20+i*47}h${80+i%3*44}`} stroke="#fff" strokeWidth={6+i%2*3} strokeLinecap="round" opacity={.8*o}/>}))
  /** 拿在手上的褲子 */
  const held=(dx=66,dy=-104,s=.86)=>front.push(<At key="held" x={x+(right?1:-1)*dx} y={y+dy} s={s} r={4*sin(t*4)}><Pants t={t} kick={.35}/></At>)
  const mark=(key:string,name:string,mx:number,my:number,s:number,rr=0,flip=false)=><Art key={key} name={name} x={mx} y={my} size={s} r={rr} flip={flip}/>
  /** 游得比船快的那隻鴨子：朝右游，順便划水 */
  const duck=(from:number,dur:number,x0=-90,x1=900)=>{const u=k(from,dur);if(u>0&&u<1)mid.push(mark('dk','prop:duck',mix(x0,x1,u),FLOAT-14+5*sin(t*9),116,6*sin(t*9),true))}

  if(p==='go'){
    // 他好開心，一跳跳到天上去，再掉下來「啪」
    const come=k(0,1.1),up=k(2.9,.34),down=k(3.55,.3),land=3.85,out=k(5,1.25)
    if(t<1.1){x=mix(-6,250,come);const q=abs(sin(come*PI*3));y-=56*q;pose=q>.35?'happy':'idle'}
    else if(t<2.55){x=250;pose=t<1.9?'know':'giggle';y-=10*abs(sin(t*6))}
    else if(t<2.9){x=250;pose='ready';h=1-.16*a(2.55,.4)}
    else if(t<land){x=mix(250,430,k(2.9,.95));y=t<3.55?mix(G,-200,1-(1-up)**2):mix(-200,G,down*down);pose=t<3.55?'happy':'fall'}
    else if(out<=0){x=430;pose=t<4.5?'flat':'giggle';if(t<4.5)h=1-.3*(1-k(land,.25));else y-=8*abs(sin(t*7))}
    else{x=mix(430,960,out);const q=abs(sin(out*PI*3));y-=60*q;pose=q>.35?'happy':'idle'}
    const bub=span(1.1,2.7,.25);if(bub>.02)front.push(<g key="th">{[[338,196,9],[366,172,14]].map(([bx,by,br],i)=><circle key={i} cx={bx} cy={by} r={br*bub} fill="#fff" stroke={ink} strokeWidth="5"/>)}<Bubble x={474} y={112} s={1.18*bub}><Actor who="ironturtle" pose={sin(t*7)>0?'lift':'giggle'} right={false} x={0} y={58} size={128}/></Bubble></g>)
    // 鴨子抬頭看：影子越來越大
    const jolt=a(land,.6),look=span(3.05,land,.2);back.push(mark('duck','prop:duck',640,G-44-90*jolt,124,24*look-50*jolt))
    if(t>3.05&&t<land)back.push(<ellipse key="sh" cx="430" cy={G+2} rx={96*k(3.05,.8)} ry={15*k(3.05,.8)} fill="#27436566"/>)
    front.push(<Puff key="u" x={430} y={G} k={k(land,.6)} n={9}/>,<Pop key="p" x={430} y={G-60} k={k(land,.4)}/>);shake=10*span(land,land+.3,.12)
  }
  if(p==='cloth'){
    // 跳起來搆不到，就用舌頭黏；拉呀拉，樹彈回去，大布蓋在頭上；撞到樹，變成披風
    const lick=2.45,snap=3.55,bump=4.6,under=436,far=226
    const bend=t<snap?-15*e(lick+.2,.8)+(t>lick+.2?1.4*sin(t*26):0):13*sin((t-snap)*13)*Math.exp(-(t-snap)*2.2)+(t>bump?7*sin((t-bump)*24)*Math.exp(-(t-bump)*4):0)
    const q=bend*PI/180,lx=HANG[0],ly=HANG[1]+48,hang:Point=[TREE[0]+lx*cos(q)-ly*sin(q),TREE[1]+lx*sin(q)+ly*cos(q)]
    size=200;x=mix(-20,under,e(0,.7));pose=t<.7?'dash':t<1?'surprised':t<1.86?'happy':t<lick?'ready':t<snap?'pull':'happy';if(t<.7)y-=hop(12,22)
    if(t>=1&&t<1.8)y-=46*abs(sin((t-1)*PI/.4))
    if(t>=1.86){const u=k(1.86,.42);x=mix(under,far,u);y-=70*sin(PI*u)}
    if(t>=lick&&t<snap){r=-13*e(lick+.2,.6);x-=16*e(lick+.2,.7)}
    const fly=k(snap,.26),blind=t>=snap+.26&&t<bump
    if(t>=snap+.26){x=mix(far,502,k(snap+.3,bump-snap-.3));pose=t<bump?'walk':t<5.1?'dizzy':'show';if(blind)y-=hop(15,14);if(t>=bump)x=502-34*e(bump,.3);if(t>=5.1)y-=14*abs(sin((t-5.1)*5))}
    back.push(<Tree key="tree" r={bend} t={t} cloth={t<snap}/>)
    if(t>=lick&&t<snap+.26){const m=spot(.41,.5),u=t<snap?k(lick,.14):1-fly,tip:Point=[mix(m[0],hang[0],u),mix(m[1],hang[1],u)];front.push(<Tongue key="tg" a={m} b={tip} sag={t<lick+.2?0:-6*sin(t*30)}/>);if(t>=snap)front.push(<At key="cl" x={tip[0]} y={tip[1]-40} r={-60*fly}><Cloth t={t*2} top={50} bottom={60}/></At>)}
    // 大布從頭上滑到背後，變成披風
    const off=k(bump+.1,.5);cape=off>=1?1:0
    if(t>=snap+.26&&off<1){const at=<At key="on" x={mix(x+4,x-26,off)} y={y-mix(188,97,off)-90*sin(PI*off)} s={mix(1.05,.78,off)} r={blind?5*sin(t*15):-34*off}><Cloth t={t*1.6} top={mix(42,20,off)} bottom={mix(78,56,off)} len={mix(142,112,off)}/></At>;(off<.5?front:back).push(at)}
    front.push(<Pop key="p" x={566} y={246} k={k(bump,.4)}/>);const ap=k(bump+.1,.5),away=k(bump+.6,.8);if(ap>0)front.push(mark('ap','🍎',mix(548,x+6,ap)+130*away,(ap<1?mix(66,y-188,ap*ap):mix(G-188,G+14,away*away)-60*sin(PI*away)),48,300*ap+400*away))
    if(t>=1&&t<1.86)front.push(<Sweat key="sw" x={x} y={y-186} t={t}/>)
  }
  /** 河那邊：小小的殼和曬衣繩 */
  if(zone==='left')deep.push(<g key="far" transform="translate(556 326) scale(.38)"><path d="M-330 26Q-300 -18 -160 -16H190Q260 -10 270 26Z" fill="#bfe67e" stroke="#84c053" strokeWidth="12"/><Line t={t} x={-616} y={-366}/><Actor who="ironturtle" pose="shell" x={-40} y={6} size={236}/></g>)
  if(p==='water'){
    // 助跑、起跳……掉進水裡，被大魚頂回來，頭上還多一條小魚。車和船都來了
    const go=1.9,hit=2.6,back2=3.2,home=3.95,into=600;x=mix(-30,BANK+20,e(0,.6));if(t<.6){pose='dash';y-=hop(12,22);run=1}
    else if(t<1.45){pose=sin(t*5)>0?'know':'happy';y-=10*abs(sin(t*6))}
    else if(t<go){pose='ready';x=BANK+20-34*e(1.45,.3);h=1-.12*e(1.5,.3)}
    else if(t<back2){const u=k(go,hit-go),sink=k(hit,.3);x=mix(BANK-14,into,u);y=mix(G,FLOAT+30,u*u)-180*sin(PI*u)+260*sink;pose=u<.55?'happy':'fall';run=1;r=24*u;wet=t>=hit-.06}
    else if(t<home){const u=k(back2,home-back2);pose='slip';roll(mix(into,BANK,u),mix(FLOAT-10,belly(G),u)-150*sin(PI*u),-720*u);run=1}
    else{pose=t<4.45?'flat':t<4.95?'surprised':t<5.5?'ponder':sin(t*4)>0?'surprised':'ponder'}
    front.push(<Splash key="s1" x={into} y={FLOAT} k={k(hit,.75)}/>,<Splash key="s2" x={into} y={FLOAT} k={k(back2,.7)} s={.8}/>,<Puff key="u" x={BANK} y={G} k={k(home,.5)}/>)
    if(t>hit&&t<back2)front.push(...seq(5).map(i=><circle key={'b'+i} cx={into-34+i*20} cy={FLOAT+4-34*((t*2+i*.3)%1)} r={7+i%2*4} fill="#d9f8ff" stroke="#58c4de" strokeWidth="3"/>))
    const fish=k(back2-.1,.95);if(fish>0&&fish<1)mid.push(mark('fj','prop:fish-jump',into+26,FLOAT+90-210*sin(PI*fish),190,-20+40*fish))
    const leap=k(5,.8);if(t>=home&&leap<1){const hx=mix(BANK+6,into-20,leap),hy=(t<4.45?G-104:G-190)*(1-leap)+(FLOAT+10)*leap-130*sin(PI*leap);front.push(mark('sf','prop:fish',hx,hy+4*sin(t*14),84,14*sin(t*22)+300*leap,true))}
    front.push(<Splash key="s3" x={into-20} y={FLOAT} k={k(5.75,.5)} s={.5}/>)
    const drive=e(5,1);boat.x=mix(1080,DOCK,e(4.9,1.2));back.push(<Car key="car" x={mix(-190,CAR,drive)} y={G} spin={t<6?t*500:0}/>)
  }
  if(p==='ride'){
    boat.x=DOCK;pose=t<1.86?(sin(t*4)>0?'ponder':'surprised'):'happy'
    let cx=CAR,cy=G,cr=0,spin=0,swim=false,seat:ReactNode=null
    if(c==='車'){
      // 開進水裡，只剩一顆頭；水柱把他送回來，大魚一頂，車也回來了
      const inn=k(2,.5),dash=k(2.62,.58),dip=3.2,sink=e(dip,1),jet=4.7,toss=k(5.4,.7),land=6.1,header=k(5.85,.85)
      const over=clamp((dash-.45)/.55),sunk=t>=2.62+.58*.62&&header<=0
      cx=t<2.62?CAR:mix(CAR,612,dash*(2-dash)*.4+dash*.6);cy=G+mix(0,40,over*over)-70*sin(PI*over)+(t>=dip?26*sink+5*sin(t*5)*sink:0);cr=over>0&&over<1?mix(-16,18,over):t>=dip?mix(18,4,k(dip,.4))+4*sin(t*3):0;spin=t<5.85?t*(t>2.5?900:0):0;swim=sunk
      if(t>=2.5&&t<2.62)cy-=3*abs(sin(t*50))
      if(header>0){cx=mix(612,CAR,header);cy=mix(G+66,G,header)-190*sin(PI*header);cr=-360*header;if(t>6.7)cy-=26*a(6.7,.35)}
      if(t>=2&&inn<1){x=mix(BANK,cx-14,inn);y=mix(G,cy-40,inn)-150*sin(PI*inn);size=mix(SIZE,184,inn)}
      const inside=inn>=1&&t<jet
      if(inside){o=0;const face=t<3.1?'happy':t<3.6?'surprised':t<4.2?'wait':'scared';seat=<Frog t={t} x={-14} y={-40} size={184} pose={face} cape={1} run={dash>0&&dash<1?1:.2} r={3*sin(t*22)}/>}
      const col=span(jet,5.5,.3)*(1+.05*sin(t*20))
      if(t>=jet){o=1;size=SIZE;run=1;if(t<5.4){size=190;x=598+5*sin(t*17);y=mix(G-6,250,e(jet,.35))+7*sin(t*20);pose=sin(t*9)>0?'fall':'scared'}else if(toss<1){pose='slip';roll(mix(598,BANK,toss),mix(180,belly(G),toss)-60*sin(PI*toss),-720*toss)}else{x=BANK;run=0;pose=t<6.6?'flat':t<7.1?'scared':sin(t*4)>0?'ponder':'surprised'}}
      front.push(<Splash key="s1" x={506} y={FLOAT} k={k(dip,.8)} s={.9}/>,<Splash key="s1b" x={738} y={FLOAT} k={k(dip,.8)} s={.9}/>,<Splash key="s2" x={612} y={FLOAT} k={k(5.85,.6)} s={.8}/>,<Pop key="ph" x={650} y={FLOAT-16} k={k(5.85,.35)}/>)
      if(t>dip+.3&&t<5.85)front.push(...seq(8).map(i=>{const u=(t*1.7+i/8)%1;return <circle key={'sp'+i} cx={cx-70+i*20} cy={FLOAT+16-30*u} r={(7+i%3*4)*(1-u*.5)} fill="#e6fbff" stroke="#58c4de" strokeWidth="3"/>}))
      // 水柱：頂端開成一朵花，他坐在上面
      if(col>.02)mid.push(<g key="jet"><path d={`M560 ${FLOAT+30}Q576 ${FLOAT-60*col} 566 ${FLOAT-118*col}Q598 ${FLOAT-142*col} 630 ${FLOAT-118*col}Q620 ${FLOAT-60*col} 636 ${FLOAT+30}Z`} fill="#c9f4ff" stroke="#58c4de" strokeWidth="5"/><path d={`M586 ${FLOAT}V${FLOAT-96*col}M610 ${FLOAT+6}V${FLOAT-86*col}`} stroke="#fff" strokeWidth="9" strokeLinecap="round"/>{seq(9).map(i=>{const u=(t*2.2+i/9)%1,d=i%2?1:-1;return <circle key={i} cx={598+d*(30+80*u)} cy={FLOAT-118*col-40*sin(PI*u)+120*u*u} r={11*(1-u*.5)} fill="#e6fbff" stroke="#58c4de" strokeWidth="3"/>})}</g>)
      if(t>5.55&&t<6.5)mid.push(mark('fp','prop:fish',mix(790,668,e(5.55,.3)),FLOAT+mix(80,0,e(5.55,.3))+130*e(6.05,.4),190,mix(0,34,e(5.7,.15))+4*sin(t*20)))
      // 水花把船推開，等一下再漂回來
      boat.x=DOCK+420*e(2.9,1)-420*e(6.3,1.2);boat.r+=8*sin((t-3.1)*9)*(t>3.1?Math.exp(-(t-3.1)*2):0)
      front.push(<Puff key="u" x={BANK} y={G} k={k(land,.5)}/>,<Puff key="u2" x={CAR} y={G} k={k(6.7,.5)}/>)
    }
    if(c==='船'){
      // 船不走，鴨子都比他快；他用力一吹，船往後退，撞到岸
      const inn=k(2,.6),blow=3.95,bump=4.85,fly=k(bump,.75),drift=e(2.6,.8)*(1-e(blow,.9))
      boat.x=DOCK+58*drift-22*e(blow+.1,.8)+22*e(5.6,1.2)+(t>=bump&&t<5.4?9*sin((t-bump)*28)*Math.exp(-(t-bump)*6):0);boat.r+=t>2.6?7*sin((t-2.6)*12)*Math.exp(-(t-2.6)*2.4):0
      if(t>=2&&inn<1){x=mix(BANK,DOCK+AFT[0],inn);y=mix(G,FLOAT+AFT[1],inn)-190*sin(PI*inn);size=mix(SIZE,184,inn);run=1}
      if(inn>=1&&t<bump){aboard=true;x=AFT[0];y=AFT[1];size=184;pose=t<2.95?'happy':t<3.25?'wait':t<3.55?'surprised':t<blow?'croak':'blow';if(pose==='croak'){const u=k(3.55,.4);h=1+.1*u;w=1+.12*u}
        if(t>=blow)front.push(<g key="gu" transform={`translate(${2*(boat.x+x+44)} 0) scale(-1 1)`}>{[0,.42].map(d=><Gust key={d} x={boat.x+x+44} y={boat.y+y-98} k={k(blow+d,.6)} reach={220} spread={64} drops={5}/>)}</g>)}
      if(t>=bump){pose=fly<1?'slip':t<6.2?'flat':t<6.55?'surprised':t<7.4?'show':sin(t*4)>0?'ponder':'happy';if(fly<1){size=mix(184,SIZE,fly);roll(mix(642+AFT[0],BANK,fly),mix(FLOAT-90,belly(G),fly)-110*sin(PI*fly),-720*fly)}else{x=BANK;size=SIZE}
        // 大布慢慢飄下來，蓋在他頭上——想到了！
        const fall=k(bump+.1,1.1);if(t<6.2){cape=0;front.push(<At key="cl" x={mix(520,BANK+4,fall)+30*sin(fall*9)*(1-fall)} y={mix(200,G-112,fall)-60*sin(PI*fall)} r={24*sin(fall*7)*(1-fall)}><Cloth t={t} top={48} bottom={70} len={100}/></At>)}
        if(t>6.5&&t<7.5){const u=e(6.5,.25)*(1-k(7.3,.2));front.push(<g key="bulb">{seq(8).map(i=><path key={i} d={`M${x+16+54*u*cos(i*PI/4)} ${100+54*u*sin(i*PI/4)}l${17*u*cos(i*PI/4)} ${17*u*sin(i*PI/4)}`} stroke="#ffb81f" strokeWidth="8" strokeLinecap="round"/>)}<Art name="💡" x={x+16} y={100-5*abs(sin(t*6))} size={84*u}/></g>)}}
      duck(2.75,2,300,960)
      front.push(<Pop key="p" x={484} y={FLOAT-30} k={k(bump,.4)}/>,<Puff key="u" x={BANK} y={G} k={k(bump+.75,.5)}/>)
    }
    (swim?deep:back).push(<Car key="car" x={cx} y={cy} r={cr} spin={spin}>{seat}</Car>)
  }
  if(p==='sail'){
    // 帆一裝滿風，船就衝出去；他只剩舌頭黏在桿子上，人飛在後面
    const start=.6,pull=2.35,jump=k(2.85,.8),fast=span(start,5.3,.5),near=e(4.55,1.5);boat.up=e(-.1,.6);boat.wind=e(start,.25)*(1-.5*e(5.2,.5));size=184
    scroll=60*t+(t>start?760*(t-start)*Math.min(1,(t-start)/.6):0)-(t>4.8?380*(Math.min(t,5.8)-4.8)**2:0);boat.x=400-26*e(start,.3)+34*sin(t*1.3)*fast*(1-near);boat.x=mix(boat.x,MOOR+166,near)
    boat.y-=9*abs(sin(t*9))*fast+72*sin(PI*jump);boat.r=-4*fast+3*sin(t*9)*fast+(jump>0&&jump<1?mix(-13,15,jump):0);x=AFT[0];y=AFT[1]
    if(t<start){pose='pull';y-=5*abs(sin(t*18))}
    else if(t<pull+.3){const back3=e(pull,.3),q=70+7*sin(t*17);pose=sin(t*13)>0?'happy':'fall';const out=e(start,.25)*(1-back3);roll(mix(AFT[0],-196,out),mix(AFT[1]-76,-148+12*sin(t*15),out),q*out);crew.push(<Tongue key="tg" a={spot(.45,.41)} b={[2,-176]} sag={8*sin(t*25)}/>)}
    else{pose=jump>0&&jump<1?'surprised':t<4.9?(sin(t*5)>0?'happy':'giggle'):sin(t*5)>0?'know':'happy';y-=8*abs(sin(t*8))}
    front.push(<Wake key="wk" x={boat.x} y={boat.y+8} t={t} v={fast*(jump>0&&jump<1?.2:1)}/>,<Pop key="p" x={404} y={170} k={k(start,.4)}/>,<Splashes key="sp" x={boat.x} y={FLOAT} k={k(3.62,.6)}/>)
    ;[0,1,2].forEach(i=>{const u=k(2.8+i*.16,.9);if(u>0&&u<1)mid.push(mark('f'+i,'prop:fish-jump',560+i*96-90*u,FLOAT+60-210*sin(PI*u),104,-30+70*u))})
    const dk=k(3.8,.9);if(dk>0&&dk<1)front.push(mark('dk','prop:duck',mix(900,-90,dk),FLOAT-14-90*sin(PI*dk),116,-420*dk))
    ox=mix(1250,166,near);turtle=true;tx=DEN+ox;if(fast>.3)lines(8,fast)
  }
  /** 殼口（手從這裡伸出來） */
  const door:Point=[DEN-26,G-52]
  if(p==='call'){
    // 叫一聲，殼嚇得轉圈；再敲三下，露出兩顆眼睛。手一伸過去，殼就關上
    const land=k(0,.5),puff=1.2,shout=1.7,near=e(2.9,.4),shut=4.72,away=e(shut+.05,.6)
    ox=166*(1-e(0,.5));boat.x=MOOR+ox;tx=DEN+ox
    x=t<.5?mix(MOOR+166+AFT[0],HERE,land):mix(HERE,408,near*(1-away));if(t<.5){y=mix(FLOAT+AFT[1],G,land)-110*sin(PI*land);size=mix(184,SIZE,land)}
    pose=t<puff?'happy':t<shout?'croak':t<2.9?'surprised':t<3.3?'walk':t<4.08?'pull':t<4.4?'happy':t<shut?'pull':t<5.6?'cry':'ponder';if(t>=.5&&t<puff)y-=12*abs(sin(t*7));if(t>=puff&&t<shout){const u=k(puff,.45);h=1+.08*u;w=1+.12*u}
    if(t>=2.9&&t<3.3)y-=hop(14,12);if(t>=4.08&&t<4.4)y-=16*abs(sin((t-4.08)*10));if(t>=shut&&t<5.6)y-=30*abs(sin((t-shut)*9))
    if(t>=shout&&t<2.9)front.push(...seq(4).map(i=>{const u=((t-shout)*1.5+i*.25)%1;return <path key={'r'+i} d={`M${x+60+260*u} ${G-110-52*(.4+u)}Q${x+92+270*u} ${G-104} ${x+60+260*u} ${G-104+52*(.4+u)}`} fill="none" stroke="#fff" strokeWidth={13*(1-u*.5)} strokeLinecap="round" opacity={1-u}/>}))
    const kn=[3.36,3.6,3.84];kn.forEach((q,i)=>front.push(<Pop key={'k'+i} x={500} y={G-92} k={k(q,.24)}/>));const hit=Math.max(...kn.map(q=>a(q,.2)));tx+=9*hit;th=1-.06*hit;if(t>=3.3&&t<4.08)x+=12*hit;if(t>=4.4&&t<shut)x+=16*e(4.4,.2)
    tpose=t>=4.05&&t<shut?'peek':'shell';if(t>=shut&&t<shut+.3)th=1-.1*a(shut,.3);front.push(<Pop key="sh" x={486} y={G-60} k={k(shut,.35)} color="#ff8a5c"/>)
    if(t>=2&&t<2.85){tr=720*e(2,.85);const q=tr*PI/180;tx+=.2*SIZE*sin(q);ty=G-.21*SIZE*(1-cos(q))-24*sin(PI*k(2,.85))}
  }
  if(p==='come'){
    pose=t<1.86?(sin(t*4)>0?'ponder':'listen'):'surprised'
    if(c==='飛'){
      // 殼像飛碟一樣轉起來，繞一圈，「砰」坐在他頭上
      const up=e(2,.6),loop=k(2.6,1.15),dive=k(3.75,.3),bonk=4.05,sit=t>=bonk&&t<5.15,home=k(5.15,.6),air=t>=2&&t<bonk
      if(air){const q=-PI/2+loop*2*PI;tx=mix(DEN,mix(430+170*cos(q)*(loop>0?1:0)+(loop>0?0:136),HERE,dive*dive),up);ty=mix(G,mix(190+(loop>0?62*(1+sin(q)):0),G-150,dive*dive),up);tw=cos(t*24)>0?1:-1;tr=8*sin(t*9)}
      if(sit){tx=HERE+4;ty=G-54+5*sin(t*7);tpose=t<4.4?'shell':'peek'}
      if(home>0){tx=mix(HERE,DEN,home);ty=mix(G-54,G,home)-120*sin(PI*home);tr=-360*home}
      pose=t<1.86?pose:t<2.6?'surprised':t<bonk?'scared':t<5.15?'flat':t<6.2?'dizzy':t<6.9?'angry':sin(t*4)>0?'ponder':'listen';if(t>=2.6&&t<3.75)right=tx>HERE;if(t>=6.2&&t<6.9)y-=16*abs(sin(t*9))
      if(air)back.push(...seq(3).map(i=><ellipse key={'ring'+i} cx={tx} cy={ty-14+i*12} rx={(118-i*22)*(1+.08*sin(t*30+i))} ry="12" fill="none" stroke="#fff" strokeWidth="6" opacity={.8-i*.2} strokeDasharray={`${60+20*i} 26`} strokeDashoffset={-t*700}/>))
      front.push(<Pop key="p" x={HERE} y={G-120} k={k(bonk,.45)}/>,<Puff key="u" x={HERE} y={G} k={k(bonk,.5)}/>);stars(HERE,G-196,5.2,6.2);shake=9*span(bonk,bonk+.25,.1)
    }
    if(c==='出'){
      // 一隻手伸出來，他以為是要握手；手搖一搖：不要！再把他推走
      const out=e(1.9,.45),meet=e(2.5,.4),grab=t>=2.9&&t<3.9,wag=t>=3.9&&t<5,push=k(5,.18),inn=e(5.5,.4),gone=e(5.12,.45)
      x=mix(mix(HERE,358,meet),HERE,gone);pose=t<1.86?pose:t<2.5?'surprised':t<2.9?'happy':t<3.9?'pull':t<5?'surprised':t<5.5?'fall':t<6.5?'dizzy':t<7.1?'wait':sin(t*4)>0?'ponder':'listen';if(t>=2.5&&t<2.9)y-=hop(14,14)
      const shakeHand=grab?18*sin(t*17):0;if(grab)y-=.35*abs(shakeHand);if(gone>0&&gone<1)r=-16*sin(PI*gone)
      const hand:Point=grab?[470,G-92+shakeHand]:wag?[458+30*sin(t*11),G-150]:t>=5?[mix(458,404,push)+70*inn,mix(G-150,G-104,push)+40*inn]:[482,G-108];tpose=out>0&&inn<1?'peek':'shell'
      if(out>0&&inn<1)front.push(<Arm key="arm" a={door} b={[mix(door[0],hand[0],out*(1-inn)),mix(door[1],hand[1],out*(1-inn))]} r={grab?-74:wag?24*sin(t*11):t>=5?-70:-60*out} bend={-14}/>)
      const say=span(3.95,5.2,.2);if(say>.02)front.push(<Say key="say" x={596} y={168-6*abs(sin(t*8))} s={74*say}>不要！</Say>)
      front.push(<Pop key="p" x={396} y={G-104} k={k(5.08,.35)}/>);stars(x,G-196,5.5,6.5);tr=grab?1.6*sin(t*17):0
    }
  }
  if(p==='why'){
    // 哭到變成一個池子，殼、船、雷蛙都浮起來，鴨子也來游
    const sob=t<4.7,pool=136*span(1.2,4.6,1.2),top=G+44-pool,lift=(rest:number,sink:number)=>Math.min(rest,top+sink)
    tpose='peek';tx=DEN+(sob?3*sin(t*31):0);th=1+(sob?.03*sin(t*9):0);ty=lift(G,36+4*sin(t*4));tr=pool>40?4*sin(t*2.6):0;boat.y=lift(boat.y,-18+4*sin(t*3))
    x=mix(HERE,372,e(.3,.5))-120*e(1.9,.9)+18*sin(t*1.6)*clamp(pool/60);y=lift(G,62+6*sin(t*4));pose=t<.8?'walk':t<1.5?'listen':t<2.1?'surprised':t<4.7?(sin(t*2.6)>0?'happy':'fall'):t<5.5?'scared':'ponder';if(t<.8)y-=hop(13,10);if(pool>40)r=7*sin(t*3)
    if(sob)front.push(...sides.flatMap(d=>seq(9).map(i=>{const u=(t*1.25+i/9)%1;return <path key={'t'+d+i} d="M0 -15Q13 5 0 10Q-13 5 0 -15Z" transform={`translate(${tx-20+d*(20+118*u)} ${ty-58-86*sin(PI*Math.min(1,u*1.1))*(1-u*.2)+66*u*u}) scale(${1.25-u*.4}) rotate(${d*70*u})`} fill="#7fdcff" stroke="#2c8ed0" strokeWidth="3"/>})))
    const dk=k(2.2,2.7);if(dk>0&&dk<1)back.push(mark('dk','prop:duck',mix(880,-90,dk),top-22+5*sin(t*6),126,5*sin(t*6)))
    if(pool>1)front.push(<g key="pool" opacity=".9"><Foam t={t*1.4} y={top}/></g>)
    if(pool<=30&&t<2)front.push(<ellipse key="pud" cx={DEN-10} cy={G+18} rx={150*e(.3,1)} ry={17*e(.3,1)} fill="#7fdcff" stroke="#58b8dc" strokeWidth="4"/>)
  }
  if(p==='pants'){
    // 殼裡的手指著曬衣繩的空位；想像泡泡裡，褲子被風吹走。鏡頭轉過去看船帆——咦？
    const see=span(3,4.7,.28),wind=k(1.5,1.1),lick=5.05,got=5.5;tpose='peek';tx=DEN+2*sin(t*27)*(t<3?1:0)
    const out=span(.2,2.95,.3);if(out>.03)front.push(<Arm key="arm" a={door} b={[mix(door[0],604,out),mix(door[1],G-138,out)-8*abs(sin(t*7))]} r={12*sin(t*7)} bend={14}/>)
    const bub=span(.35,2.9,.25);if(bub>.02)front.push(<g key="th">{[[484,266,9],[466,238,13]].map(([bx,by,br],i)=><circle key={i} cx={bx} cy={by} r={br*bub} fill="#fff" stroke={ink} strokeWidth="5"/>)}<Bubble x={420} y={118} s={1.22*bub}><path d="M-88 -42Q0 -28 88 -42" fill="none" stroke={ink} strokeWidth="3.5"/><At x={mix(0,-128,wind*wind)} y={-34-30*wind} r={-70*wind} s={.64*(1-.5*wind)}><Pants t={t} sway={wind>0?-40:0} kick={wind>0?1.4:.5}/></At>{wind>0&&wind<1&&seq(3).map(i=><path key={i} d={`M${70-150*((t*2+i/3)%1)} ${-20+i*22}q-14 -8 -28 0t-28 0`} fill="none" stroke="#9fd8ec" strokeWidth="5" strokeLinecap="round"/>)}</Bubble></g>)
    pose=t<1.5?'listen':t<2.85?'ponder':t<4.6?'surprised':t<lick?'scared':t<got?'pull':'hold';right=t<2.9||t>=got
    cam.x=mix(400,96,see);cam.y=mix(225,196,see);cam.z=1+.95*see;boat.wind=.25+.75*see;if(see>.5)boat.r=3*sin(t*5)
    if(see>.6)front.push(...seq(3).map(i=><Art key={'sp'+i} name="✨" x={MOOR-70+i*84} y={134+i%2*66} size={34+10*sin(t*8+i)}/>))
    if(t>=4.6&&t<lick)x+=2*sin(t*40)
    if(t>=lick&&t<got){const m=spot(.41,.5),u=t<5.2?k(lick,.15):1-k(5.25,.25),tip:Point=[mix(m[0],MOOR+20,u),mix(m[1],170,u)];front.push(<Tongue key="tg" a={m} b={tip}/>);if(t>=5.25)front.push(<At key="fly" x={tip[0]} y={tip[1]-20} s={.9} r={-300*k(5.25,.25)}><Pants t={t} kick={1.4}/></At>)}
    if(t>=5.25)boat.sail=0;if(t>=got){y-=9*abs(sin((t-got)*7));held()}
    front.push(<Pop key="p" x={x+60} y={G-80} k={k(got,.35)}/>)
  }
  if(p==='give'){
    tpose='peek';pose=t<1.86?(sin(t*4)>0?'hold':'giggle'):'hold';if(t<1.86)held()
    // 一隻螃蟹走過來看熱鬧
    let kx=mix(900,738,e(.1,1.1)),ky=G-30,kr=5*sin(t*9)*(t<1.3?1:0),wear=false,walk=t<1.3
    if(c==='丟'){
      const go=2.35,got=3.1,u=k(got+.25,1.1),v=k(4.55,1),yank=5.75,home=e(6.2,.6)
      if(t<go){if(t>=1.86){pose=t<2?'hold':'throw';held()}r=-12*e(2,.3)}
      else{const f=k(go,got-go);if(f<1)front.push(<At key="fly" x={mix(HERE+70,738,f)} y={mix(G-110,G-40,f)-190*sin(PI*f)} s={.86} r={500*f}><Pants t={t} kick={1.6}/></At>);pose=t<got?'throw':'surprised'
        // 蟹穿上褲子，繞著他跑
        if(t>=got){wear=t<yank;walk=true;kx=t<4.55?mix(738,96,u):mix(96,430,v);ky=G-52-12*abs(sin(t*16));kr=6*sin(t*16);if(t>=yank){const q=k(yank,.65);kx=mix(430,920,q);ky-=120*sin(PI*q);kr=600*q}}
        if(t>=3.5&&t<4.55)right=kx>HERE
        // 他一跳一跳追，最後用舌頭把褲子黏回來
        if(t>=4.55){right=true;x=mix(HERE,320,e(4.55,.9))-74*home;pose=t<5.4?'dash':t<yank?'pull':t<6.2?'fall':t<6.9?'dizzy':sin(t*4)>0?'hold':'giggle';if(t<5.4)y-=hop(15,30);if(t>=6.2&&t<6.8)y-=hop(12,10)}
        if(t>=5.4&&t<yank){const m=spot(.41,.5);front.push(<Tongue key="tg" a={m} b={[mix(m[0],kx-10,k(5.4,.12)),mix(m[1],ky+30,k(5.4,.12))]}/>);r=-8}
        if(t>=yank)held(66,t<6.2?-60:-104);front.push(<Pop key="p" x={400} y={G-60} k={k(yank,.4)}/>,<Pop key="p2" x={738} y={G-50} k={k(got,.35)}/>)}
    }
    if(c==='送'){
      // 恭恭敬敬送到殼口；殼裡面一陣亂踢，砰！穿好了
      const near=e(1.95,.55),take=k(2.9,.3),busy=t>=3.2&&t<4.7,pop=4.7,rise=k(pop,.5),out=t>=pop,home=e(3.3,.7)
      x=mix(mix(HERE,392,near),HERE,home);pose=t<1.86?pose:t<2.5?'walk':t<3.2?'giggle':t<4?'walk':t<pop?'ponder':t<5.3?'surprised':sin(t*4)>0?'giggle':'happy';right=!(t>=3.3&&t<4);if(t>=1.95&&t<2.5||t>=3.3&&t<4)y-=hop(13,10);if(t>=5.3)y-=14*abs(sin(t*5))
      if(t>=1.86&&t<2.9)held(64,-88,.8)
      if(take>0&&take<1)front.push(<At key="in" x={mix(456,door[0],take)} y={mix(G-88,door[1]-20,take)} s={mix(.8,.2,take)} r={-40*take}><Pants t={t} kick={1.5}/></At>)
      if(t>=2.6&&t<3.2)front.push(<Arm key="arm" a={door} b={[mix(door[0],474,e(2.6,.25)*(1-take)),mix(door[1],G-66,e(2.6,.25)*(1-take))]} r={-80}/>)
      if(busy){tpose='shell';tr=7*sin(t*34);tx=DEN+10*sin(t*23);ty=G-22*abs(sin(t*13));th=1+.09*sin(t*27);front.push(<Puff key={'pf'+Math.floor(t*4)} x={DEN} y={G+4} k={(t*4)%1} n={6}/>,...seq(3).map(i=>{const u=(t*1.7+i/3)%1;return <Art key={'z'+i} name={i%2?'🧦':'⭐'} x={DEN+(i-1)*70*(1+u)} y={G-120-90*sin(PI*u)} size={40*(1-u*.4)} r={400*u}/>}))}
      if(out){pants=true;tpose=t<5.2?'lift':t<6.1?'show':t<7?'smug':'lift';ty=G-90*sin(PI*rise);tr=t>=6.1?6*sin(t*8):0;if(t>=7)ty-=16*abs(sin(t*6));if(t>5.2)front.push(...seq(4).map(i=><Art key={'tw'+i} name="✨" x={DEN+[-104,98,-70,112][i]} y={[210,190,330,316][i]} size={40*abs(sin(t*2.4+i*1.1))}/>))}
      front.push(<Pop key="p" x={DEN} y={G-90} k={k(pop,.5)}/>);if(t>=2.4&&t<2.9)r=8*a(2.45,.45)
    }
    // 蟹把褲子拉到肚子上，臉還看得到
    (wear?front:back).push(<At key="crab" x={kx} y={ky} r={kr}><Art name={walk?'prop:crab-walk':c==='送'&&t>4.7&&sin(t*6)>0?'prop:crab-pinch':'prop:crab'} x={0} y={0} size={144}/>{wear&&<At x={0} y={34} s={.56}><Pants t={t*1.4} kick={1.4}/></At>}</At>)
  }
  if(p==='hug'){
    // 雷蛙帶電，鐵甲龜是鐵的：一抱，滋滋滋。整個畫面只暗一次，不要一閃一閃
    const near=e(.75,.6),zap=span(2.55,3.75,.12),on=t>=2.55&&t<3.75,burnt=t>=3.75&&t<4.9,part=e(4.9,.5);pants=true
    x=mix(HERE,340,near)-26*part;tx=mix(DEN,446,near)+34*part;pose=t<.75?'happy':t<1.35?'dash':t<2.55?'hug':on?'fall':burnt?'dizzy':sin(t*5)>0?'giggle':'happy';tpose=t<.75?'lift':t<1.35?'show':t<2.55?'lift':on?'surprised':burnt?(t<4.4?'surprised':'wait'):sin(t*5+1)>0?'giggle':'lift'
    if(t<1.35){y-=hop(13,18);ty-=hop(13,18)}if(t>=1.35&&t<2.55){r=5*sin(t*6);tr=-5*sin(t*6);y-=8*abs(sin(t*6));ty-=8*abs(sin(t*6));hearts(394,170,5)}
    if(zap>.02){x+=5*sin(t*70)*zap;tx+=5*sin(t*63)*zap;shake=5*zap;back.push(<rect key="flash" x="-420" y="-420" width="1700" height="1300" fill="#2c1f55" opacity={.62*zap}/>)
      front.push(...seq(8).map(i=>{const q=i*PI/4+Math.floor(t*6)*.5,s0=104,s1=184+22*sin(i*2.4+Math.floor(t*6)),cx=394,cy=G-104;return <path key={'z'+i} d={`M${cx+s0*cos(q)} ${cy+s0*.9*sin(q)}L${cx+(s0+34)*cos(q+.13)} ${cy+(s0+34)*.9*sin(q+.13)}L${cx+(s0+30)*cos(q-.1)} ${cy+(s0+30)*.9*sin(q-.1)}L${cx+s1*cos(q+.03)} ${cy+s1*.9*sin(q+.03)}`} fill="none" stroke={i%2?'#ffe64a':'#fff'} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" opacity={zap}/>}))}
    if(t>=3.75&&t<5.6)front.push(...seq(8).map(i=>{const u=(t*.7+i/8)%1;return <circle key={'sm'+i} cx={(i%2?tx:x)+((i>>1)-1.5)*26+14*sin(u*6+i)} cy={186-120*u} r={11+22*u} fill="#6b6478" opacity={.6*(1-u)*(1-e(5,.5))}/>}))
    if(t>=4.9){y-=14*abs(sin(t*6));ty-=14*abs(sin(t*6+1));hearts(394,170,3)}
  }
  /** 兩個人都在船上 */
  const both=()=>{x=AFT[0];y=AFT[1];size=184;tx=FORE[0];ty=FORE[1];tsize=176;pants=true;turtle=true}
  if(p==='nosail'){
    // 抬頭看光光的桿子……雷蛙慢慢看向褲子。鐵甲龜：不行！
    both();scroll=26*t;const lick=2.15,slap=3.1,hide=t>=3.55&&t<4.6
    pose=t<1.5?(t<.8?'surprised':'ponder'):t<lick?'smug':t<slap?'pull':t<3.9?'dizzy':t<4.6?'giggle':'ponder';tpose=t<1.5?'lookup':t<lick?'idle':t<slap?'surprised':t<3.55?'wait':hide?(t<4.1?'shell':'peek'):'ponder'
    if(t>=lick&&t<slap){const m=spot(.41,.5),u=k(lick,.14),pull=e(lick+.3,.5);tx-=10*sin(t*20)*pull+8*pull;tr=-6*pull;r=-9*pull;crew.push(<Tongue key="tg" a={m} b={[mix(m[0],tx-24,u),mix(m[1],ty-24,u)]} sag={5*sin(t*24)}/>)}
    crew.push(<Pop key="p" x={-20} y={-100} k={k(slap,.4)}/>);if(t>=slap){boat.r+=t<4.6?9*sin((t-slap)*7)*Math.exp(-(t-slap)*1.6):0;if(t<3.55){tx-=26*a(slap,.4);tr=-10*a(slap,.4)}}stars(x,y-172,slap+.1,3.9,crew)
    if(t>=4.6){front.push(...sides.map(d=><text key={'q'+d} x={boat.x+4+d*92} y={156-12*abs(sin(t*4+d))} textAnchor="middle" fontSize="58" fontWeight="900" fill="#e2553f" stroke="#fff" strokeWidth="10" paintOrder="stroke" opacity={e(4.6,.2)}>?</text>));r=4*sin(t*2.4);tr=-4*sin(t*2.4);duck(4.5,1.9)}
    if(t>=1.5&&t<lick)crew.push(...seq(2).map(i=><Art key={'e'+i} name="✨" x={tx-30+i*52} y={ty-24-i*18} size={38*abs(sin(t*6+i))}/>))
  }
  if(p==='engine'){
    both();scroll=26*t;pose=t<1.86?'ponder':'surprised';tpose=t<1.86?'ponder':'surprised';r=t<1.86?4*sin(t*2.4):0;tr=-r
    if(c==='屁'){
      // 鼓起來、鼓起來……噗——船像火箭一樣衝上天，停在月亮旁邊
      const puff=k(1.95,.95),go=2.95,rise=e(go+.1,1.7),night=e(3.9,1),stop=e(5.2,.9),fire=span(go,5.6,.2)
      if(t>=1.95&&t<go){pose='croak';h=1+.16*puff;w=1+.2*puff;x+=3*sin(t*40)*puff;tpose=t<2.4?'surprised':'wait'}
      if(t>=go){pose=t<5.5?(sin(t*7)>0?'smug':'giggle'):sin(t*4)>0?'happy':'giggle';tpose=t<4.4?(sin(t*7)>0?'wait':'surprised'):t<5.5?'lookup':sin(t*4+1)>0?'lift':'giggle'}
      scroll+=t>go?500*(t-go):0;cam.z=1-.16*rise;cam.y=225-10*rise
      boat.x=400+30*sin(t*2)*rise;boat.y=mix(boat.y,322,e(go,.7))+16*sin(t*2.4)*rise-(stop>0?0:9*sin(t*31)*fire);boat.r=mix(boat.r,-24,e(go,.5))*(1-stop)+5*sin(t*2)*stop;shake=4*fire
      const rnd=(i:number)=>{const v=sin(i*12.9898)*43758.5453;return v-Math.floor(v)}
      sky.push(<g key="space"><rect x="-420" y="-420" width="1700" height="1300" fill="#2b2160" opacity={night}/>{seq(46).map(i=><circle key={i} cx={rnd(i+1)*1100-150} cy={(rnd(i+77)*640+t*150*(1-stop))%640-90} r={2.4+2*abs(sin(t*3+i))} fill="#fff6c9" opacity={night}/>)}<Art name="🌙" x={700} y={mix(-190,96,e(4.4,1.2))} size={170}/></g>)
      sea=false;sky.unshift(<g key="sea" transform={`translate(0 ${720*rise})`}><Foam t={t}/></g>)
      if(t>=go)deep.push(<g key="fart" transform={`translate(${boat.x} ${boat.y}) rotate(${boat.r})`}>{seq(15).map(i=>{const u=(t*1.5+i/15)%1;return <circle key={i} cx={-150-360*u} cy={-14+(i%5-2)*26*u*1.5+8*sin(t*20+i)} r={(20+34*u)*fire} fill={i%3?'#e8cf5a':'#c9a93c'} stroke="#8c7426" strokeWidth="4" opacity={.94*(1-u*.8)}/>})}</g>)
      // 小鳥聞到，就掉下去了
      const bd=k(3.3,1.5);if(bd>0&&bd<1)front.push(mark('bd','🐦',mix(900,150,Math.min(1,bd*1.6)),bd<.62?34:mix(34,640,((bd-.62)/.38)**2),84,bd<.62?8*sin(t*20):900*(bd-.62)))
      if(t>5.4)hearts(400,70,3)
    }
    if(c==='傘'){
      // 「人」飛到桿子上，變成一把大傘；傘接住風，整條船吊在下面。傘翻過去了，撲通
      const pop=1.88,opened=e(pop,.35),wind=e(2.45,.5),up=e(2.75,1.1),flip=5.3,drop=k(flip+.25,.5),hit=flip+.75,inside=e(flip,.12),far=e(2.7,.8),near=e(hit,.8)
      const hgt=t<flip+.25?up:1-drop*drop,sw=12*sin((t-2.7)*2.4)*up*(t<flip?1:0)
      boat.x=400+(t<flip+.25?110*sin((t-2.75)*1.1)*up:110*sin(2.8*1.1));if(t>=hit)boat.x=mix(boat.x,400,e(hit,1))
      boat.y=FLOAT+4*sin(t*2)*(1-up)-96*hgt+(t>=hit?16*sin((t-hit)*9)*Math.exp(-(t-hit)*2.6):0);boat.r=sw;cam.z=1-opened*(.14+.1*far-.01*near);cam.y=225-opened*(30+45*far-2*near)
      pose=t<1.86?pose:t<2.45?'surprised':t<flip?(sin(t*4)>0?'happy':'giggle'):t<hit?'fall':t<6.8?'scared':'giggle';tpose=t<1.86?tpose:t<flip?(t<2.6?'show':sin(t*4+1)>0?'lift':'giggle'):t<6.8?'surprised':'lift';if(t>=6.8){y-=9*abs(sin(t*7));ty-=9*abs(sin(t*7+1))}
      const dk=k(hit-.05,.6);if(dk>0)crew.push(mark('dk','prop:duck',4,mix(-760,-436,dk)-16*a(hit+.55,.3),116,8*sin(t*9)))
      if(t>=pop)crew.push(<Canopy key="umb" y={mix(-285,-345,opened)} s={Math.max(.02,opened)} up={mix(1,-.8,inside)}/>)
      sky.push(...seq(9).map(i=>{const u=(t*1.4+i/9)%1;return <path key={'w'+i} d={`M${-260+1400*u} ${-40+i*46}q26 -16 52 0t52 0`} fill="none" stroke="#fff" strokeWidth={8-i%3*2} strokeLinecap="round" opacity={.85*wind*(1-e(flip,.3))}/>}))
      front.push(<Splashes key="s" x={boat.x} y={FLOAT} k={k(hit,.9)} s={1}/>,<Pop key="p" x={boat.x} y={boat.y-345} k={k(flip,.4)}/>,<Pop key="p0" x={404} y={80} k={k(pop,.4)}/>)
    }
    if(c==='魚'){
      // 大魚咬著繩子衝，船在浪上一跳一跳；大魚跳起來，船也跟著飛過去
      const bite=1.95,go=2.6,fast=e(go,.35),leap=k(4.3,1),leap2=k(6.1,1),lp=(u:number)=>u>0&&u<1?sin(PI*u):0,late=.16,b1=k(4.3+late,1),b2=k(6.1+late,1)
      scroll+=t>go?1150*(t-go):0;cam.z=1-.13*fast;cam.y=225-20*fast
      boat.x=400-70*fast+(t<go+.3?16*sin(t*40)*fast:0);boat.y-=8*abs(sin(t*11))*fast+110*lp(b1)+124*lp(b2);boat.r=-7*fast+3*sin(t*11)*fast+(b1>0&&b1<1?mix(-14,18,b1)+7:0)+(b2>0&&b2<1?mix(-16,20,b2)+7:0)
      const fx=mix(1000,690,e(bite-.4,.4))+10*sin(t*9)*fast,fy=FLOAT-6-7*abs(sin(t*12))*fast-160*lp(leap)-180*lp(leap2),fr=(leap>0&&leap<1?mix(-28,30,leap):0)+(leap2>0&&leap2<1?mix(-30,32,leap2):0)+4*sin(t*13)*fast
      const bow:Point=[boat.x+158*cos(boat.r*PI/180),boat.y+158*sin(boat.r*PI/180)-46]
      if(t>=bite-.4)mid.push(<path key="rope" d={`M${bow[0]} ${bow[1]}Q${(bow[0]+fx-86)/2} ${(bow[1]+fy)/2+44*(1-fast)} ${mix(bow[0],fx-60,k(bite,.3))} ${mix(bow[1],fy+4,k(bite,.3))}`} fill="none" stroke="#b4713f" strokeWidth="9" strokeLinecap="round"/>,mark('fish','prop:fish',fx,fy-40,220,fr,true))
      pose=t<1.86?pose:t<go?'surprised':t<go+.5?'fall':sin(t*5)>0?'happy':'giggle';tpose=t<1.86?tpose:t<go+.5?'surprised':sin(t*5+1)>0?'lift':'giggle';if(t>go+.5){y-=10*abs(sin(t*8));ty-=10*abs(sin(t*8+1))}if(t>=go&&t<go+.5)r=-20*a(go,.5)
      front.push(<Wake key="wk" x={boat.x} y={boat.y+8} t={t} v={fast*(lp(b1)+lp(b2)>.2?0:1)}/>,<Splash key="s1" x={fx-20} y={FLOAT+6} k={k(4.3,.6)} s={.7}/>,<Splashes key="s2" x={boat.x} y={FLOAT} k={k(5.42,.7)}/>,<Splash key="s3" x={fx-20} y={FLOAT+6} k={k(6.1,.6)} s={.7}/>,<Splashes key="s4" x={boat.x} y={FLOAT} k={k(7.22,.7)}/>)
      if(fast>.3)lines(9,fast)
    }
  }

  const frog=o>0&&<Frog t={t} x={x} y={y-22*pulse} pose={pose} r={r+7*pulse} h={h} w={w} size={size} right={right} cape={cape} run={run}/>
  const mate=turtle&&<Turtle x={tx} y={ty} pose={tpose} r={tr} h={th} w={tw} size={tsize} pants={pants}/>
  const thin=(gy:number)=>clamp(1-(G-gy)/230),land=p==='sail'?'right':open?null:zone==='meadow'?'all':zone
  const gx=aboard?boat.x+x:x,gy=aboard?boat.y+y:y
  return <g transform={`translate(${400+shake*sin(t*53)} ${225+shake*cos(t*47)}) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}>
    <River t={t} scroll={scroll}/>{sky}{deep}{wet&&frog}
    {boat.show&&<Boat x={boat.x} y={boat.y} r={boat.r} t={t} sail={boat.sail} up={boat.up} wind={boat.wind}>{aboard&&<>{open&&p!=='sail'&&mate}{frog}</>}{crew}</Boat>}
    {mid}{zone!=='meadow'&&sea&&<Foam t={t} scroll={scroll}/>}
    {land&&<Bank t={t} side={land} ox={ox}/>}{land==='right'&&<Line t={t} x={ox}/>}{back}
    {turtle&&land==='right'&&<Shadow x={tx} rx={76*thin(ty)} y={G+4}/>}{!open&&!aboard&&!wet&&o>0&&<Shadow x={abs(r)>30?x+.42*size*sin(r*PI/180):x} rx={62*thin(y)*(size/SIZE)*(p==='why'&&y<G-6?0:1)} y={G+3}/>}
    {land==='right'&&mate}{!aboard&&!wet&&frog}{front}
    {pulse>0&&<Pop x={gx} y={gy-120} k={pulse}/>}
    {hits>0&&hits%3===0&&pulse>0&&seq(5).map(i=><Art key={'zz'+i} name="⚡" x={gx+(90+70*(1-pulse))*cos(i*1.26-1.57)} y={gy-100+(80+60*(1-pulse))*sin(i*1.26-1.57)} size={58*Math.min(1,pulse*2)}/>)}
  </g>
}

const under=(px:number,py:number,dx:number,dy:number):Point=>[px-dx,py-dy]
export const reels:Reel[]=[{
  id:'comeout',Scene:ComeOut,hero:'雷蛙',thirdTap:burp,quickReturn:true,
  // 部件落在東西上：車、船身、殼、手上的褲子、雷蛙的肚子、桿子頂、大魚
  spots:{車:under(CAR,324,.6,-1),船:under(DOCK,362,-22.7,-.8),飛:under(DEN,322,1.9,.2),出:under(DEN,322,2.4,22.6),丟:under(HERE+66,320,.8,3.2),送:under(HERE+66,320,.9,-.4),屁:under(312,292,-12.6,-.3),傘:under(404,112,2.9,-22.9),魚:under(690,336,1.1,26.1)},
  pieces:{丟:[[1,2,3,4,5]],魚:[[7,8,9,10]]},
}]
