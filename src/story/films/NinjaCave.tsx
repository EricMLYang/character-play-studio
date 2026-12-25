import type {ReactNode} from 'react'
import type {StrokeData} from '../../play/building'
import {Art,At,Gust,Pop,Zzz,ink,seq,sides,sin,cos,abs,PI,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Actor,Bitten,Puff,Shadow,Sweat} from './PullDoor'
import {useGlyph} from './WriteFriend'
import {achoo} from '../../lib/sfx'

// 《忍者找寶石》：山上的兩個洞是大怪獸的鼻孔。孩子一看就知道那是一張睡著的臉，只有忍者不知道。
// 兩個景：外面是那張臉（Giant），洞裡是鼻子裡面（Inside）。選字的頁從哪裡開始，幫倒忙的演完就回到哪裡。
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const clamp=(u:number)=>Math.max(0,Math.min(1,u))
const SIZE=216, G=392
/** 山前面、洞裡（還沒點燈）、洞裡（拿到寶石）、最後那片草地：每個景他站的地方 */
const HOME:Point=[150,412], DARK=250, LOOT=400, MEADOW=250
/** 鼻子底下那一點；兩個洞口；立在中間的牌子 */
const FACE:Point=[500,392], LEFT=416, RIGHT=584, SIGN:Point=[500,240]
/** 山站起來以後鼻子底下那一點、縮成多大（整張臉、兩隻腳都看得到） */
const UP:Point=[560,258], UPS=.56
/** 燈放在地上的位置、點亮以後掛的位置、寶石黏在牆上的位置、寶石放在草地上的位置 */
const LAMP:Point=[450,392], HUNG:Point=[400,112], GEM:Point=[664,286], PRIZE:Point=[520,318]
const PART:Record<string,number[]>={左:[2,3,4],右:[2,3,4]}
const SKIN='#dca06a', HAIR='#5f8f3a'

/** 一叢毛（他以為是草）：從 (x,y) 長出來，往 (dx,dy) 彎 */
function Tuft({x,y,dx,dy,t,n=5,w=11,spread=16}:{x:number;y:number;dx:number;dy:number;t:number;n?:number;w?:number;spread?:number}){
  return <g fill="none" strokeLinecap="round">{[ink,HAIR].map((c,l)=><g key={c} stroke={c} strokeWidth={l?w-6:w}>{seq(n).map(i=>{const o=(i-(n-1)/2)*spread,s=4*sin(t*2.3+i);return <path key={i} d={`M${x+o*.5} ${y}q${dx*.1+o*.3} ${dy*.6} ${dx+o+s} ${dy*(1-abs(o)*.004)}`}/>})}</g>)}</g>
}
const Pine=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r}><path d="M-6 0V-16H6V0Z" fill="#9b6238" stroke={ink} strokeWidth="5"/><path d="M-30 -14L0 -62L30 -14ZM-22 -42L0 -84L22 -42Z" fill="#3f9152" stroke={ink} strokeWidth="5" strokeLinejoin="round"/></At>

/** 左邊洞口那一把「草」（其實是鼻毛）：平常直直長著；被抓住（hand）五根拉成一束；swing 是彈回去的抖動。(0,0) 是洞口底下正中間 */
function Whiskers({t,hand,swing=0}:{t:number;hand?:Point;swing?:number}){
  return <g fill="none" strokeLinecap="round">{[ink,HAIR].map((col,l)=><g key={col} stroke={col} strokeWidth={l?6:12}>{seq(5).map(i=>{
    const rx=-36+i*18,sway=3*sin(t*2.4+i)+46*swing,[tx,ty]=hand?[hand[0]+i*2,hand[1]+(i-2)*5]:[rx-20+i*8+sway,-62-i%2*18+8*abs(swing)]
    return <path key={i} d={`M${rx} 0Q${hand?rx-6:rx-2} ${hand?-34:-30} ${tx} ${ty}`}/>})}</g>)}</g>
}
type Mood={open?:number;look?:Point;mouth?:number;flare?:number;twitch?:number;squint?:number;hair?:boolean}
/** 那座山：(0,0) 是鼻子底下、貼著地的那一點。地面以下還有嘴巴和下巴，站起來才看得到 */
function Giant({x,y,s=1,r=0,t,open=0,look=[0,0],mouth=0,flare=0,twitch=0,squint=0,hair=true}:Mood&{x:number;y:number;s?:number;r?:number;t:number}){
  const nose=twitch*7*sin(t*23),blink=open>.9&&sin(t*1.7)>.985?.1:1
  return <At x={x} y={y} s={s} r={r}><g stroke={ink} strokeLinejoin="round">
    {sides.map(d=><ellipse key={d} cx={d*110} cy="262" rx="84" ry="44" fill="#b97c48" strokeWidth="9"/>)}
    <path d="M-346 130C-392 10 -366 -150 -312 -258C-262 -382 -140 -468 0 -470C140 -468 262 -382 312 -258C366 -150 392 10 346 130C300 262 -300 262 -346 130Z" fill="#c98d57" strokeWidth="9"/>
    <path d="M-300 100C-338 0 -318 -130 -276 -220" fill="none" stroke="#e0aa74" strokeWidth="16" strokeLinecap="round"/>
    <path d={'M'+seq(37).map(i=>{const q=(196+i*4.1)*PI/180,k=i%2?1.12+.03*sin(i*3):.93;return `${(330*k*cos(q)).toFixed(0)} ${(-172+302*k*sin(q)).toFixed(0)}`}).join('L')+'C190 -400 -190 -400 -316 -250Z'} fill="#6cb653" strokeWidth="8"/>
    <Pine x={-206} y={-392} r={-20}/><Pine x={36} y={-462} s={1.15}/><Pine x={214} y={-386} s={.9} r={20}/>
    {sides.map(d=><g key={d} transform={`translate(${d*132} -236)`}>
      <path d={`M-58 ${-70+16*open}Q0 ${-112+4*open} 58 ${-70+16*open}`} fill="none" strokeWidth="34" strokeLinecap="round"/><path d={`M-58 ${-70+16*open}Q0 ${-112+4*open} 58 ${-70+16*open}`} fill="none" stroke="#4f9a45" strokeWidth="21" strokeLinecap="round"/>
      {open>.06?<><ellipse rx="56" ry={62*open*blink*(1-.72*squint)} fill="#fff" strokeWidth="8"/>{open*blink>.3&&<g transform={`translate(${26*look[0]} ${30*look[1]*open*(1-squint)})`}><circle r={24*Math.min(1,open*1.4)*(1-.4*squint)} fill={ink} stroke="none"/><circle cx="-8" cy="-9" r="7" fill="#fff" stroke="none"/></g>}</>
        :<><path d="M-58 -8Q0 44 58 -8" fill="none" strokeWidth="10" strokeLinecap="round"/><path d="M-46 14l-10 17M-16 27l-4 20M16 27l4 20M46 14l10 17" fill="none" strokeWidth="8" strokeLinecap="round"/></>}
    </g>)}
    {sides.map(d=><ellipse key={d} cx={d*246} cy="-84" rx="46" ry="27" fill="#f2987c" stroke="none" opacity=".85"/>)}
    {mouth>.04?<><path d={`M-128 54Q0 38 128 54Q122 ${74+112*mouth} 0 ${80+122*mouth}Q-122 ${74+112*mouth} -128 54Z`} fill="#7a2436" strokeWidth="9"/><path d={`M-70 ${74+66*mouth}Q0 ${52+52*mouth} 70 ${74+66*mouth}Q40 ${78+112*mouth} 0 ${78+116*mouth}Q-40 ${78+112*mouth} -70 ${74+66*mouth}Z`} fill="#ff8a86" stroke="none"/><path d={`M-74 49V${60+26*mouth}H-40V46ZM40 46V${60+26*mouth}H74V49Z`} fill="#fff" strokeWidth="6"/></>
      :<path d="M-104 72Q0 116 104 72" fill="none" strokeWidth="10" strokeLinecap="round"/>}
    <g transform={`rotate(${nose} 0 -150) translate(0 -2) scale(${1+.05*flare} ${1+.03*flare})`}>
      <path d="M-46 -238C-58 -176 -96 -134 -150 -118C-212 -98 -212 -6 -166 2H166C212 -6 212 -98 150 -118C96 -134 58 -176 46 -238Q0 -266 -46 -238Z" fill={SKIN} strokeWidth="9"/>
      <path d="M-20 -216Q-30 -164 -62 -136" fill="none" stroke="#f3c997" strokeWidth="14" strokeLinecap="round"/>
      {sides.map(d=><path key={d} transform={`translate(${d*84} 2) scale(${1+.16*flare} ${1+.1*flare})`} d="M-55 0V-46Q-54 -108 0 -108Q54 -108 55 -46V0Z" fill="#3b1c30" strokeWidth="8"/>)}
      {hair&&<g transform="translate(-84 0)"><Whiskers t={t}/></g>}
    </g>
  </g></At>
}
/** 外面：天、遠山、草地。low 是地面線 */
function Land({t,far=false}:{t:number;far?:boolean}){
  return <>
    <rect x="-300" y="-300" width="1400" height="700" fill="#83d3f4"/><rect x="-300" y="150" width="1400" height="300" fill="#c9eef2"/>
    {seq(5).map(i=><At key={i} x={((i*241+t*7)%1250)-190} y={52+i%3*34} s={.8}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fffd"/></At>)}
    <path d="M-300 340Q-160 236 -20 300Q120 210 270 300Q420 232 560 304Q700 220 860 296Q960 250 1100 330V420H-300Z" fill="#8fcf9c"/>
    {far&&<g opacity=".96"><Giant x={690} y={326} s={.21} t={t}/><Zzz x={646} y={214} s={.7} t={t}/></g>}
    <path d="M-300 344Q100 326 420 340T1100 338V800H-300Z" fill="#b7e276" stroke="#7fba4d" strokeWidth="6"/>
    {seq(22).map(i=><g key={i} transform={`translate(${(i*97)%900-40} ${364+i*37%84}) rotate(${6*sin(t*2+i)})`}>{i%3?<path d="M-9 0q-3 -13 -9 -17M0 0V-21M9 0q3 -13 9 -17" stroke="#78b84e" strokeWidth="5" fill="none" strokeLinecap="round"/>:<><path d="M0 0V-18" stroke="#5aa845" strokeWidth="5"/><circle cy="-22" r="8" fill={i%2?'#ff9ac2':'#ffd44c'}/><circle cy="-22" r="3.4" fill="#fff"/></>}</g>)}
  </>
}
/** 鼻子裡面：粉紅色軟軟的牆，天花板和地上都長毛 */
function Inside({t,shake=0}:{t:number;shake?:number}){
  return <g transform={`translate(${shake*sin(t*49)} ${shake*cos(t*43)})`}>
    <rect x="-80" y="-80" width="960" height="620" fill="#c9788a"/>
    {seq(4).map(i=><path key={i} d={`M${150+i*190} -80Q${90+i*190+10*sin(t*1.6+i)} 210 ${150+i*190} 540`} fill="none" stroke="#b56378" strokeWidth="26" strokeLinecap="round" opacity=".7"/>)}
    <ellipse cx="-34" cy="246" rx="112" ry="164" fill="#d9f4ff" stroke="#8d4259" strokeWidth="16"/>
    <path d="M-80 -80H880V66Q770 118 664 84T452 92T244 78T64 100T-80 70Z" fill="#a4536b" stroke="#7a3650" strokeWidth="9"/>
    <path d={`M-80 372Q160 ${352+5*sin(t*1.6)} 400 368T880 360V560H-80Z`} fill="#dc93a2" stroke="#a4536b" strokeWidth="9"/>
    {[138,246,344,470,566,762].map((x,i)=><Tuft key={i} x={x} y={88} dx={(i%2?1:-1)*18} dy={70+i%3*22} t={t+i} n={3} w={12} spread={20}/>)}
    {[72,318,556].map((x,i)=><Tuft key={'g'+i} x={x} y={384} dx={i%2?14:-12} dy={-50-i*6} t={t+i*2} n={3} w={12} spread={20}/>)}
    {[[204,88,30],[520,90,44],[708,96,34]].map(([x,y,l],i)=><path key={'d'+i} d={`M${x-13} ${y}Q${x-7} ${y+l*.6} ${x-9} ${y+l+5*sin(t*2+i)}a9 9 0 0 0 18 0Q${x+7} ${y+l*.6} ${x+13} ${y}Z`} fill="#c6e66d" stroke="#7fa83a" strokeWidth="4"/>)}
  </g>
}
/** 燈籠：lit 亮不亮、legs 長出腳、face 睜開眼 */
function Lantern({x,y,s=1,r=0,lit=0,legs=0,face=0,t,step=0}:{x:number;y:number;s?:number;r?:number;lit?:number;legs?:number;face?:number;t:number;step?:number}){
  return <At x={x} y={y} s={s} r={r}><g stroke={ink} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
    {legs>0&&sides.map(d=>{const q=step*sin(t*22+(d>0?PI:0));return <path key={d} d={`M${d*20} -8L${d*20+18*q} ${26*legs}L${d*20+30*q-(d>0?0:4)} ${50*legs}h20`} fill="none" strokeWidth="11"/>})}
    <path d="M-22 -118Q0 -152 22 -118" fill="none"/>
    <path d={`M-32 -112H32V-98H-32ZM-32 -14H32V0H-32Z`} fill={lit>.5?'#ffcf4a':'#8a6a3a'}/>
    <path d="M-32 -98H32Q78 -86 78 -56T32 -14H-32Q-78 -26 -78 -56T-32 -98Z" fill={`rgb(${mix(172,255,lit)},${mix(52,150,lit)},${mix(62,60,lit)})`}/>
    <path d="M-18 -96Q-46 -56 -18 -16M18 -96Q46 -56 18 -16" fill="none" strokeWidth="4" opacity=".55"/>
    {lit>0&&<ellipse cy="-56" rx={40} ry={28} fill="#fff6b0" stroke="none" opacity={.8*lit}/>}
    {face>0&&<g>{sides.map(d=><g key={d}><ellipse cx={d*22} cy="-62" rx="15" ry={17*face} fill="#fff" strokeWidth="5"/><circle cx={d*22-5} cy="-60" r={6*face} fill={ink} stroke="none"/></g>)}<path d="M-14 -34Q0 -20 14 -34" fill="none" strokeWidth="5"/></g>}
  </g></At>
}
/** 寶石：綠綠亮亮的，黏黏的 */
function Gem({x,y,s=1,r=0,t,drip=1}:{x:number;y:number;s?:number;r?:number;t:number;drip?:number}){
  return <At x={x} y={y} s={s} r={r}>
    {drip>0&&seq(3).map(i=><path key={i} d={`M${-40+i*36} 26q4 ${22+i%2*16} -2 ${(34+i%2*20)*drip+4*sin(t*2+i)}a8 8 0 0 0 16 0q-4 -18 4 -44Z`} fill="#c6e66d" stroke="#7fa83a" strokeWidth="4"/>)}
    <g stroke={ink} strokeWidth="6" strokeLinejoin="round"><path d="M-46 -48H46L74 -8L0 66L-74 -8Z" fill="#3fce7c"/><path d="M-74 -8H74M-46 -48L-26 -8L0 -48L26 -8L46 -48M-26 -8L0 66L26 -8" fill="none" strokeWidth="4"/></g>
    <path d="M-46 -48H0L-26 -8Z" fill="#c9ffdc" opacity=".85"/><path d="M-20 0H20L0 50Z" fill="#8df0b4" opacity=".7"/>
    {seq(3).map(i=>{const q=abs(sin(t*2.6+i*1.4));return <path key={'s'+i} transform={`translate(${[-62,66,30][i]} ${[-50,-44,40][i]}) scale(${q})`} d="M0 -17L5 -5L17 0L5 5L0 17L-5 5L-17 0L-5 -5Z" fill="#fff" stroke="#3aa869" strokeWidth="2"/>})}
  </At>
}
/** 黏黏的一條 */
const Goo=({a,b,sag=26}:{a:Point;b:Point;sag?:number})=>{const d=`M${a[0]} ${a[1]}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+sag} ${b[0]} ${b[1]}`;return <g fill="none" strokeLinecap="round"><path d={d} stroke="#7fa83a" strokeWidth="16"/><path d={d} stroke="#c6e66d" strokeWidth="9"/></g>}
/** 大怪獸的手指，從左邊洞口伸進來；(x,y) 是指尖 */
const Finger=({x,y,r=0,goo=0}:{x:number;y:number;r?:number;goo?:number})=><At x={x} y={y} r={r}><g stroke={ink} strokeWidth="8" strokeLinejoin="round">
  <path d="M-900 -66H-64Q0 -64 0 0Q0 64 -64 64H-900Z" fill={SKIN}/><path d="M-62 -50Q-16 -46 -10 -8Q-34 -20 -66 -18Q-74 -34 -62 -50Z" fill="#ffe9d2" strokeWidth="6"/><path d="M-206 -44Q-194 0 -206 42M-232 -40Q-220 0 -232 38" fill="none" strokeWidth="6" strokeLinecap="round"/></g>
  {goo>0&&<path d={`M-86 58q8 ${40*goo} 2 ${56*goo}a9 9 0 0 0 18 0q-2 -20 6 ${-52*goo}M-40 52q4 ${22*goo} 0 ${30*goo}a7 7 0 0 0 14 0q0 -14 4 ${-34*goo}`} fill="#c6e66d" stroke="#7fa83a" strokeWidth="4"/>}
</At>
function Strokes({data,list,fill}:{data:StrokeData;list:number[];fill:string}){
  return <g transform={`scale(${92.8/1024} ${-92.8/1024}) translate(-512 -388)`} fill={fill}>{list.map(i=><path key={i} d={data.strokes[i]}/>)}</g>
}
/** 兩個洞中間的牌子：選字之前兩頭都是箭頭，選了就翻面變成「左」或「右」 */
function Sign({dir,data,part,t,r=0}:{dir:number;data?:StrokeData;part:number[];t:number;r?:number}){
  const flip=dir?clamp((t-.12)/.4):0,shown=dir&&flip>.5,land=t>=1.86,wob=land?6*sin((t-1.86)*11)*Math.exp(-(t-1.86)*1.7):0
  const board=!shown?'M-128 0L-78 -54H78L128 0L78 54H-78Z':dir<0?'M-128 0L-78 -56H78V56H-78Z':'M128 0L78 -56H-78V56H78Z'
  return <At x={SIGN[0]} y={SIGN[1]} r={r+wob}><path d="M-10 40V152H10V40Z" fill="#a8693c" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>
    <g transform={`scale(${Math.max(.06,abs(cos(PI*flip)))} 1)`}><path d={board} fill="#ffe2a6" stroke={ink} strokeWidth="7" strokeLinejoin="round"/>
      {!shown?<text textAnchor="middle" y="28" fontSize="78" fontWeight="900" fill="#c4553a">?</text>:data&&<><Strokes data={data} list={seq(data.strokes.length).filter(i=>!part.includes(i))} fill="#2b2340"/>{land&&<Strokes data={data} list={part} fill="#ff5a2e"/>}</>}</g></At>
}
/** 紙上的地圖：一座山、兩個洞、一顆寶石。k 0→1 是畫好了多少 */
function Map({x,y,s,r=0,t,k=1,walk=-1}:{x:number;y:number;s:number;r?:number;t:number;k?:number;walk?:number}){
  const w=clamp(walk),px=w<.55?mix(-94,-22,w/.55):w<.62?-22:mix(24,86,(w-.62)/.38),py=w<.55?mix(56,34,w/.55):w<.62?34:mix(34,56,(w-.62)/.38)
  return <At x={x} y={y} s={s} r={r}><g stroke={ink} strokeLinejoin="round" strokeLinecap="round">
    <path d="M-122 -76Q-60 -84 0 -76T122 -76Q116 0 122 78Q60 70 0 78T-122 78Q-116 0 -122 -76Z" fill="#fff4d2" strokeWidth="4"/>
    <g fill="none" strokeWidth="4" strokeDasharray="460 460" strokeDashoffset={460*(1-k)}><path d="M-74 36C-92 -6 -34 -22 -20 -56Q0 -72 20 -56C34 -22 92 -6 74 36Z" fill={k>.95?'#ecc08f':'none'}/></g>
    {k>.5&&sides.map(d=><path key={d} d={`M${d*26-14} 36V16Q${d*26} 0 ${d*26+14} 16V36Z`} fill="#3b1c30" strokeWidth="3"/>)}
    {k>.7&&<g transform={`translate(74 -40) scale(${.36+.03*sin(t*6)}) rotate(${8*sin(t*3)})`}><path d="M-46 -48H46L74 -8L0 66L-74 -8Z" fill="#3fce7c" strokeWidth="10"/><path d="M-46 -48H0L-26 -8Z" fill="#c9ffdc" stroke="none"/></g>}
    {k>.8&&<path d="M-104 58Q-60 62 -30 40" fill="none" stroke="#e2553f" strokeWidth="5" strokeDasharray="2 11"/>}
  </g>{walk>=0&&!(w>.52&&w<.64)&&<><Actor who="shinobi" pose={w>.62?'happy':'dash'} right x={px} y={py+16} size={52}/>{w>.62&&<g transform={`translate(${px+2} ${py-40}) scale(.2)`}><path d="M-46 -48H46L74 -8L0 66L-74 -8Z" fill="#3fce7c" stroke={ink} strokeWidth="12"/></g>}</>}</At>
}
/** 小怪獸：蛋裡出來的，跟那座山長得一模一樣，只是有腳 */
const Baby=({x,y,s=.3,t,mouth=.6,r=0,look=[0,0],squint=0}:{x:number;y:number;s?:number;t:number;mouth?:number;r?:number;look?:Point;squint?:number})=><Giant x={x} y={y-296*s} s={s} r={r} t={t} open={1} look={look} mouth={mouth} squint={squint}/>
/** 忍者撞到的那棵樹 */
const Maple=({r=0}:{r?:number})=><At x={352} y={G} r={r}><path d="M-22 4Q-12 -60 -18 -130H20Q14 -60 26 4Z" fill="#b4713f" stroke={ink} strokeWidth="6"/><path d="M-96 -130Q-120 -186 -76 -212Q-70 -270 -10 -270Q42 -292 70 -246Q116 -232 104 -176Q112 -122 60 -116Q8 -94 -40 -114Q-80 -106 -96 -130Z" fill="#ffb45c" stroke={ink} strokeWidth="6"/><path d="M-62 -206Q-50 -240 -12 -240M24 -218Q48 -228 62 -206" fill="none" stroke="#ffe0a8" strokeWidth="7" strokeLinecap="round"/></At>

export function NinjaCave({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const signData=useGlyph(p==='way'?c:'')
  let x=HOME[0],y=HOME[1],pose='idle',right=true,r=0,h=1+.014*sin(t*5),w=1-.01*sin(t*5),size=SIZE,o=1
  /** 現在看的是洞裡還是洞外；dark 是多黑；drop 是地面往下掉多少（飛上天的時候） */
  let inside=['dark','lamp','light','pull','speak','quick'].includes(p),dark=0,shake=0,quake=0,drop=0
  const cam={x:400,y:225,z:1}
  const face:Mood&{x:number;y:number;s:number;r?:number}={x:FACE[0],y:FACE[1],s:1}
  const back:ReactNode[]=[],front:ReactNode[]=[]
  const step=(speed=13,by=12)=>by*abs(sin(t*speed))
  /** 手（圖上的比例；圖朝左）在舞台上的位置，身體歪了也跟著歪 */
  const grip=(u:number,v:number):Point=>{const dx=(right?-1:1)*(u-.5)*size,dy=(v-.953)*size,q=r*PI/180;return [x+dx*cos(q)-dy*sin(q),y+dx*sin(q)+dy*cos(q)]}
  /** 翻跟斗：以肚子為軸，(bx,by) 是肚子 */
  const roll=(bx:number,by:number,deg:number)=>{const q=deg*PI/180,l=.45*size;x=bx-l*sin(q);y=by+l*cos(q);r=deg}
  const belly=(ground:number)=>ground-.45*size
  const toss=(name:string,at:number,dur:number,from:Point,to:Point,high:number,s:number,spin=500)=>{const u=k(at,dur);if(u>0&&u<1)front.push(<Art key={name+at} name={name} x={mix(from[0],to[0],u)} y={mix(from[1],to[1],u)-high*sin(PI*u)} size={s} r={spin*u}/>)}
  const stars=(cx:number,cy:number,from:number,to:number)=>{if(t>from&&t<to)front.push(...seq(3).map(i=><Art key={'st'+i} name="⭐" x={cx+62*cos(t*5+i*2.1)} y={cy+13*sin(t*5+i*2.1)} size={30}/>))}
  /** 鼻息：v 大於 0 是吸氣，葉子被吸進洞；小於 0 是呼氣，葉子吹出來 */
  const breath=(v:number)=>{if(abs(v)>.06)front.push(...seq(10).map(i=>{const u=(t*1.15+i/10)%1,d=i%2?1:-1,reach=v>0?1-u:u;return <g key={'lf'+i} opacity={Math.min(1,abs(v)*2,u*6,(1-u)*6)}><Art name="🍃" x={(d<0?LEFT:RIGHT)+d*(14+210*reach)} y={346+46*sin(i*2.4)*reach+10*sin(t*6+i)} size={28} r={t*260+i*50}/></g>}))}
  const hearts=(cx:number,cy:number)=>front.push(...seq(4).map(i=>{const u=(t*.8+i/4)%1;return <path key={'ht'+i} transform={`translate(${cx+i*34-50+10*sin(t*4+i)} ${cy-110*u}) scale(${.7*sin(PI*u)})`} d="M0 26C-52 -8 -34 -46 -12 -36C-4 -33 0 -26 0 -20C0 -26 4 -33 12 -36C34 -46 52 -8 0 26Z" fill="#ff6b86" stroke={ink} strokeWidth="5"/>}))

  if(p==='paper'){
    // 忍者走得很帥，一張紙飛來貼在臉上；什麼都看不見，撞到樹
    const slap=1.75,bump=2.95,off=3.75
    y=G;x=t<1.05?mix(40,170,k(0,1.05)):t<slap?170:t<bump?mix(170,262,k(slap,bump-slap)):mix(262,214,e(bump,.35))
    pose=t<1.05?'sneak':t<slap?'show':t<2?'surprised':t<bump?'reach':t<off?'fall':t<4.5?'surprised':sin(t*4)>0?'happy':'know'
    if(t<1.05)y-=step(8,8);if(t>2&&t<bump){y-=step(9,8);r=6*sin(t*7)}if(t>=4.5)y-=22*abs(sin(t*4))
    const on=t>=slap&&t<off,fly=k(.75,1),take=e(off,.4)
    const fx=x+14,fy=(t>=bump?y-92:y-124),hx=x+112,hy=y-118
    const px=on?fx:t<slap?mix(860,fx,fly):mix(fx,hx,take),py=on?fy:t<slap?mix(96,fy,fly)+40*sin(fly*9):mix(fy,hy,take)
    front.push(<Map key="m" x={px} y={py} s={on?.56:mix(.5,.62,take)} r={on?8*sin(t*8):t<slap?200*fly+20*sin(t*9):5*sin(t*4)} t={t}/>)
    back.push(<Maple key="tree" r={3*sin(t*30)*(1-k(bump,.6))*(t>bump?1:0)}/>)
    front.push(<Pop key="p1" x={184} y={266} k={k(slap,.4)}/>,<Pop key="p2" x={322} y={270} k={k(bump,.5)}/>)
    for(let i=0;i<4;i++)toss('🍂',bump+.05+i*.13,1.3,[300+i*34,190],[250+i*52,410],-20,34,300)
    stars(x,214,bump+.2,off)
  }
  if(p==='hill'){
    // 紙放大給大家看：兩個洞的山，小小的忍者走進去、抱著寶石走出來
    const open=e(.1,.6),shut=e(5.1,.4),run=k(5.45,.7);y=G
    x=run>0?mix(214,980,run*run):mix(214,150,open*(1-shut));pose=t<1?'surprised':t<2.4?'ponder':t<4.1?(sin(t*3)>0?'point':'know'):run>0?'dash':'drool'
    if(t>=4.1&&run<=0)y-=26*abs(sin(t*6));if(run>0)y-=step(15,12)
    const big=open*(1-shut),hx=x+112,hy=y-118
    front.push(<Map key="m" x={mix(hx,522,big)} y={mix(hy,196,big)} s={mix(.62,1.86,big)} r={run>0?14*sin(t*20):mix(5*sin(t*4),1.4*sin(t*2),big)} t={t} walk={t<1.5?-1:clamp((t-1.6)/2.6)}/>)
    back.push(<Maple key="tree"/>)
  }
  if(p==='two'){
    // 兩朵雲飄開，才看到閉著的眼睛。山吸一口氣，他被吸過去；吐一口氣，他被吹回來——他還是只看到兩個洞
    const come=e(-.15,.9),apart=e(1,1.5),inn=a(2.75,1),out=a(3.75,1)
    x=mix(-60,HOME[0],come)+128*e(2.75,.8)-170*e(3.8,.45)+42*e(4.8,.4);y=HOME[1]
    pose=t<.75?'dash':t<1.7?'surprised':t<2.75?'point':t<3.78?'slip':t<4.8?'stinky':t<5.2?'walk':'ponder'
    if(t<.75||t>=4.8&&t<5.2)y-=step(15,12);if(t>=1.7&&t<2.75)r=sin(t*6)>0?-7:6
    if(t>=2.75&&t<4.8){r=13*inn-17*out;y-=5*abs(sin(t*17))}
    face.flare=.4+.9*inn-.9*out;face.mouth=0;breath(t<2.75?.4*sin(t*2.3):inn-out)
    front.push(...sides.map(d=><At key={'cl'+d} x={FACE[0]+d*(122+370*apart)} y={214-24*apart} s={1.5}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" stroke="#d5edf5" strokeWidth="4"/></At>),<Zzz key="z" x={746} y={128} s={1.1*e(2.2,.4)} t={t}/>)
    if(t>=5.2)front.push(...sides.map(d=><text key={'q'+d} x={x+10+d*40} y={186-14*abs(sin(t*4+d))} textAnchor="middle" fontSize="46" fontWeight="900" fill="#e2553f" stroke="#fff" strokeWidth="8" paintOrder="stroke" opacity={e(5.2,.2)}>?</text>))
  }
  if(p==='way'){
    const v=.8*sin(t*2.1);pose=t<.6?'idle':t<1.86?'ponder':t<2.1?'know':'idle';face.flare=.5+.5*v
    if(c==='左'){
      // 他以為是草，拉了又拉，草彈回去；一撮黏在臉上變成鬍子，他還很得意
      const snap=4.6,go=e(2.05,.7),near=go*(1-e(snap-.02,.4)),pull=t>=2.95&&t<snap,tug=pull?.55+.45*sin(t*8.5):0,fly=k(snap,.6)
      cam.x=mix(400,416,near);cam.y=mix(225,300,near);cam.z=1+.72*near;size=mix(SIZE,150,near)
      if(t>=2.05){
        x=mix(HOME[0],338,go)-26*tug;y=mix(HOME[1],398,go);right=t<6.9||t>=7.35
        pose=t<2.7?'dash':t<2.95?'surprised':t<snap?'pull':fly<1?'slip':t<5.75?'fall':t<6.5?'smug':t<6.9?'itchy':t<7.35?'achoo':'idle'
        if(t<2.7)y-=step(15,8);if(pull)r=-9-9*tug
        if(t>=snap){x=HOME[0];y=HOME[1];if(fly<1)roll(mix(312,HOME[0],fly),mix(330,belly(HOME[1]),fly)-30*sin(PI*fly),-360*fly)}
        if(pose==='smug')r=5*sin(t*7)
      }
      const [gx,gy]=grip(.17,.54),swing=t>=snap?Math.exp(-(t-snap)*2.6)*sin((t-snap)*24):0
      face.hair=false;face.twitch=pull?.5*tug:t>=snap&&t<5.5?1-k(snap,.9):0
      front.push(<At key="hair" x={LEFT} y={394}><Whiskers t={t} hand={pull?[gx-LEFT,gy-394]:undefined} swing={swing}/></At>)
      if(pull)front.push(<Sweat key="sw" x={x} y={y-128} t={t}/>)
      front.push(<Puff key="u" x={HOME[0]} y={HOME[1]} k={k(5.2,.6)}/>)
      if(fly>=1&&t<7.35){const off=k(6.95,.4),[mx,my]=pose==='fall'?grip(.41,.545):pose==='smug'?grip(.41,.41):pose==='itchy'?grip(.48,.445):grip(.41,.45);front.push(<At key="must" x={mx-300*off} y={my-70*off+(pose==='smug'?2*sin(t*14):0)} r={r-200*off}>{[ink,HAIR].map((col,l)=><g key={col} fill="none" stroke={col} strokeWidth={l?7:14} strokeLinecap="round">{sides.map(d=><path key={d} d={`M${d*3} 0C${d*14} 13 ${d*34} 13 ${d*42} -2Q${d*46} -13 ${d*37} -16`}/>)}</g>)}</At>)}
      if(t>6.9&&t<7.6)front.push(<Gust key="g" x={x-40} y={y-106} k={k(6.92,.6)} reach={150} spread={60} drops={6}/>)
    }else if(c==='右'){
      // 走進右邊的洞，黑黑的只剩兩顆眼睛；呼——連人帶一堆破爛被吹出來
      const puff=3.55,go=e(2.05,.9),into=k(2.9,.3),out=k(puff,.8),near=go*(1-e(puff,.6))
      cam.x=mix(400,560,near);cam.y=mix(225,300,near);cam.z=1+.66*near;size=mix(SIZE,150,go)
      if(t>=2.05&&t<puff){x=mix(HOME[0],RIGHT,go);y=mix(HOME[1],398,go)-step(15,8)*(into>0?0:1);pose=t<2.9?'dash':'sneak';size*=1-.4*into;o=1-into;y-=14*into}
      if(t>=puff){size=SIZE;pose=out<1?'slip':t<4.95?'flat':t<5.75?'surprised':t<6.5?'stinky':t<7.3?'angry':'idle';if(out<1){size=mix(100,SIZE,out);roll(mix(RIGHT,HOME[0],out),mix(340,belly(HOME[1]),out)-76*sin(PI*out),-720*out)}}
      if(into>=1&&t<puff)front.push(<g key="eyes">{sides.map(d=><g key={d} transform={`translate(${RIGHT+d*13} ${334+3*sin(t*9)})`}><ellipse rx="10" ry={t>3.3?13:11} fill="#fff"/><circle cx={t>3.3?0:-3} r="4.5" fill={ink}/></g>)}</g>)
      face.flare=t>=puff&&t<4.8?1.6:t>3.1&&t<puff?-.6:.5+.5*v
      if(t>=puff&&t<4.8)back.push(<Gust key="g" x={RIGHT-20} y={346} k={k(puff-.04,1.1)} reach={560} spread={150} drops={12}/>)
      // 鼻子裡飛出來的東西；襪子剛好套在頭上，他聞一聞丟掉
      const junk:[string,number,Point,number][]=[['🍌',3.75,[262,424],60],['prop:fish-bone',3.95,[52,428],74],['👟',4.2,[330,424],62],['🦇',4.35,[-80,60],70]]
      junk.forEach(([n,at,to,s])=>{toss(n,at,.85,[RIGHT,350],to,130,s);if(n!=='🦇'&&t>=at+.85)front.push(<Art key={n+'l'} name={n} x={to[0]} y={to[1]} size={s} r={500}/>)})
      const sock=k(4.6,.7),away=k(6.1,.6);if(sock>0&&away<1)front.push(<Art key="sock" name="🧦" x={sock<1?mix(RIGHT,x+8,sock):mix(x+8,-60,away)} y={(sock<1?mix(350,y-196,sock)-110*sin(PI*sock):mix(y-196,300,away)-90*sin(PI*away))+(sock>=1&&away<=0?3*sin(t*9):0)} size={72} r={sock<1?420*sock:60-300*away}/>)
    }
    if(t<2||t>5.6)breath(v)
  }
  /** 掛在洞頂的燈：點亮以後每一段洞裡的戲都有它 */
  const hung=(sway=1)=>back.push(<At key="glow" x={HUNG[0]} y={HUNG[1]-56}><circle r="230" fill="#fff3a8" opacity={.2+.03*sin(t*7)}/><circle r="130" fill="#fff6c4" opacity=".28"/></At>,<g key="hung"><path d={`M${HUNG[0]} -40V${HUNG[1]-140}`} stroke={ink} strokeWidth="6"/><Lantern x={HUNG[0]} y={HUNG[1]+18} s={.86} r={sway*5*sin(t*2)} lit={1} t={t}/></g>)
  /** 黏在牆上的寶石；gx 比 GEM 小就是被拉出來了 */
  const onWall=(gx=GEM[0],gy=GEM[1],rr=0,show=1)=>back.push(<g key="gem" opacity={show}>{gx<GEM[0]-3&&seq(3).map(i=><Goo key={i} a={[GEM[0]+26,GEM[1]-34+i*36]} b={[gx+20,gy-20+i*20]} sag={12}/>)}<ellipse cx={GEM[0]+28} cy={GEM[1]+4} rx="52" ry="78" fill="#c6e66d" stroke="#7fa83a" strokeWidth="6"/><Gem x={gx} y={gy} r={rr} t={t}/></g>)
  /** 黏在手上的寶石：線畫在他後面，轉身時才不會橫過臉 */
  const stuck=(gx:number,gy:number,rr=0,s=.92,sag=24)=>{back.push(<Goo key="goo" a={grip(.22,.62)} b={[gx,gy]} sag={sag}/>);front.push(<Gem key="gem" x={gx} y={gy} s={s} r={rr} t={t}/>)}

  if(p==='dark'){
    // 什麼都看不見：撞牆、撞牆、踩到毛彈上去。每撞一下火花一亮，看得見粉紅色的牆
    const hitsAt=[1.35,2.55,3.85,4.35],flash=Math.max(...hitsAt.map(q=>t>=q?1-k(q,.34):0)),up=k(3.45,.9);dark=.88-.74*flash;y=G
    x=t<1.35?mix(56,566,k(0,1.35)):t<1.6?mix(566,520,k(1.35,.25)):t<2.55?mix(520,96,k(1.6,.95)):t<2.8?mix(96,140,k(2.55,.25)):mix(140,318,k(2.8,.65))
    right=t<1.6||t>=2.8
    const walking=(t<1.35||t>1.6&&t<2.55||t>2.8&&t<3.45);if(walking){y-=step(11,9);r=5*sin(t*9)}
    if(up>0&&up<1)roll(318+30*up,belly(G)-108*sin(PI*up),360*up)
    pose=flash>.3?(t<3.7?'dizzy':t<4.3?'surprised':'flat'):'black';if(t>=4.35){x=348+6*sin((t-4.35)*12)*(1-k(4.35,1));h=1-.2*(1-k(4.35,.3))}
    front.push(...([[606,250],[60,250],[334,96],[348,384]] as Point[]).map(([px,py],i)=><Pop key={'p'+i} x={px} y={py} k={k(hitsAt[i],.4)}/>))
    if(t>5.1){x=mix(348,DARK,e(5.1,.7));right=t>5.9;if(t<5.85)y-=step(11,8)}
    if(t>4.9)front.push(...seq(2).map(i=><text key={'q'+i} x={x+70+i*44} y={210-i*26-10*abs(sin(t*4+i))} fontSize={44+i*14} fontWeight="900" fill="#ffe64a" stroke={ink} strokeWidth="8" paintOrder="stroke" opacity={e(4.9+i*.35,.2)}>?</text>))
  }
  if(p==='lamp'){
    // 從衣服裡掏東西：香蕉、魚、襪子……最後擠出一個比他還大的燈，砸在他頭上
    dark=.36;x=DARK;y=G
    pose=t<.7?'ponder':t<2.3?(sin(t*9)>0?'itchy':'power'):t<3.15?'power':t<3.95?'surprised':t<4.75?'flat':t<5.6?'show':'idle'
    if(t>=.7&&t<3.15){x+=4*sin(t*34);h=1+.05*sin(t*22)}
    if(t>=3.15&&t<3.95)y-=26*a(3.15,.4)
    const from:Point=[x+20,y-70]
    toss('🍌',.95,1,from,[90,420],190,58);toss('🐟',1.45,1,from,[610,424],210,68);toss('🧦',1.95,1,from,[130,420],170,62)
    ;([['🍌',.95,90,420,58],['🐟',1.45,610,424,68],['🧦',1.95,130,420,62]] as const).forEach(([n,at,px,py,s])=>{if(t>=at+1)back.push(<Art key={n+'g'} name={n} x={px} y={py} size={s} r={500+(n==='🐟'?16*sin(t*16):0)}/>)})
    const grow=k(2.3,.85),up=k(3.15,.8),off=e(4.6,.55),top=y-84
    if(grow>0){const lx=up<1?x+mix(8,0,up):mix(x,LAMP[0],off),ly=up<=0?y-34+4*sin(t*30):up<1?mix(y-34,top,up*up)-230*sin(PI*up):mix(top,LAMP[1],off)-40*sin(PI*off)
      front.push(<Lantern key="lan" x={lx} y={ly} s={up<=0?.1+.4*grow*(1+.1*sin(t*30)):mix(.5,1.12,clamp(up*2))} r={up<1&&up>0?360*up:off>0&&off<1?360*off:5*sin((t-5.15)*8)*Math.exp(-(t-5.15)*2)*(t>5.15?1:0)} t={t}/>)}
    front.push(<Pop key="p" x={x} y={y-100} k={k(3.15,.4)}/>,<Pop key="p2" x={x} y={top} k={k(3.95,.45)}/>)
  }
  if(p==='light'){
    x=DARK;y=G;dark=.36
    if(c==='跑'){
      // 燈長出腳跑掉；從洞外面看最清楚：左邊進、右邊出，最後變成燈追他
      const run=t>=2.95&&t<6.35;inside=!run
      const up=e(1.92,.3)*(1-e(7.05,.3)),stand=50*up
      if(!run){
        pose=t<1.86?(sin(t*4)>0?'sign':'know'):t<2.55?'surprised':t<2.95?'dash':t<7.15?'tired':'idle';if(t>=6.35&&t<7.15)h=1-.05*abs(sin(t*8))
        const go=k(2.5,.45),lx=t<3?mix(LAMP[0],900,go*go):mix(860,LAMP[0],e(6.35,.6));if(t>=2.55&&t<2.95){x=mix(DARK,470,k(2.55,.4));y-=step(16,12)}
        if(t<1.86&&pose==='sign')front.push(<Pop key="mg" x={LAMP[0]} y={330} k={(t*1.3)%1}/>)
        front.push(<Lantern key="lan" x={lx} y={LAMP[1]-stand-(t>2.5&&t<6.95?step(16,12):0)} s={1.12} r={t>2.5&&t<2.95?12:t>1.95&&t<2.4?6*sin(t*30):0} legs={up} face={up} step={t>2.5&&t<2.95||t>6.35&&t<6.95?1:0} t={t}/>)
        if(t>=6.35&&t<7.1)front.push(<Sweat key="sw" x={x} y={y-160} t={t}/>)
      }else{
        cam.x=500;cam.y=300;cam.z=1.32
        // 一圈：從左洞進去，隔一下從右洞出來，繞到前面再回左洞。頭兩圈忍者在後面追，第三圈換燈追他
        const loop=(delay:number):{x:number;y:number;r:boolean;in:boolean;s:number}=>{const u=((t-2.95-delay)/1.13);if(u<0)return{x:mix(240,LEFT,clamp((t-2.8)/.3)),y:396,r:true,in:false,s:1};const f=u%1
          return f<.16?{x:LEFT,y:386,r:true,in:true,s:1}:f<.42?{x:mix(RIGHT,700,(f-.16)/.26),y:mix(388,420,(f-.16)/.26),r:true,in:false,s:mix(.7,1,(f-.16)/.26)}:f<.84?{x:mix(700,330,(f-.42)/.42),y:426,r:false,in:false,s:1}:{x:mix(330,LEFT,(f-.84)/.16),y:mix(426,388,(f-.84)/.16),r:true,in:false,s:mix(1,.7,(f-.84)/.16)}}
        const swap=t>4.9,L=loop(swap?.36:0),N=loop(swap?0:.36)
        x=N.x;y=N.y-step(16,10);right=N.r;o=N.in?0:1;size=150*N.s;pose=swap?(t%.4<.2?'slip':'dash'):'dash'
        if(!L.in)front.push(<Lantern key="lan" x={L.x} y={L.y-40*L.s-step(17,9)} s={.72*L.s} r={L.r?10:-10} legs={1} face={1} step={1} t={t}/>)
        if(swap&&!N.in)front.push(<Sweat key="sw" x={x} y={y-116} t={t}/>)
        face.twitch=.35;face.flare=.4
      }
    }else{
      // 亮：燈一下子大亮，自己飄到洞頂；這才看到牆上那顆綠綠黏黏的寶石
      const on=e(1.86,.35),float=e(2.25,.8);dark=.36*(1-on)
      pose=t<1.86?(sin(t*4)>0?'sign':'know'):t<2.9?'hot':t<4?'drool':t<4.75?'dash':t<6.3?'hug':t<7.1?'surprised':'happy'
      if(t<1.86&&pose==='sign')front.push(<Pop key="mg" x={LAMP[0]} y={330} k={(t*1.3)%1}/>)
      if(t>=2.9&&t<4)y-=30*abs(sin(t*6));x=mix(DARK,548,e(4,.75));if(t>=4&&t<4.75)y-=step(15,12)
      if(t>=4.75&&t<6.3){r=5*sin(t*5);y-=4*abs(sin(t*5))}if(t>=7.1)y-=20*abs(sin(t*5))
      const lx=mix(LAMP[0],HUNG[0],float),ly=mix(LAMP[1],HUNG[1]+18,float)
      back.push(<At key="glow" x={lx} y={ly-60}><circle r={230*on} fill="#fff3a8" opacity={.2+.03*sin(t*7)}/><circle r={130*on} fill="#fff6c4" opacity=".28"/></At>)
      if(t<4.6)front.push(<g key="ray" opacity={span(1.86,3.3,.4)*.6}>{seq(12).map(i=><path key={i} d="M-13 -70L0 -270L13 -70Z" fill="#fff2a0" transform={`translate(${lx} ${ly-60}) rotate(${i*30+t*24})`}/>)}</g>)
      onWall(GEM[0],GEM[1],0,on)
      ;(t<2.9?front:back).push(<g key="lan">{float>=1&&<path d={`M${HUNG[0]} -40V${HUNG[1]-140}`} stroke={ink} strokeWidth="6"/>}<Lantern x={lx} y={ly} s={mix(1.12,.86,float)} lit={on} r={5*sin(t*2)*float} t={t}/></g>)
      if(t>6.2)front.push(<Goo key="goo" a={[GEM[0]-40,GEM[1]+14]} b={grip(.2,.62)} sag={30+10*sin(t*9)}/>)
      if(t>=4.75&&t<6.3)hearts(640,200)
    }
  }
  if(p==='pull'){
    // 越拉越長，整座山跟著動；外面看：眼睛睜開了一隻
    inside=!(t>=3.55&&t<4.95);x=548;y=G
    const tug=t<2.35?e(.3,.5)*(.62+.38*sin(t*7)):t<2.6?1-k(2.35,.16):t>=3?e(3,.45)*(.8+.2*sin(t*9)):0,pop=k(5.35,.55)
    if(inside){
      hung(1+3*tug);quake=tug*(t>3?9:4);const gx=GEM[0]-tug*(t>3?128:78)
      x=548-(t<2.35?64:112)*tug;pose=t<.3?'happy':t<2.35?'pull':t<3?'fall':t<5.35?'pull':pop<1?'slip':'surprised'
      if(t>=2.35&&t<3)x=mix(484,430,k(2.35,.3));if(t>=2.7&&t<3)x=mix(430,548,k(2.7,.3))
      r=pose==='pull'?-10-10*tug:0
      if(pop>0){x=LOOT;y=G;if(pop<1)roll(mix(452,LOOT,pop),belly(G)-60*sin(PI*pop),-360*pop);stuck(mix(536,LOOT+126,pop),mix(GEM[1],G-62,pop)-90*sin(PI*pop),-360*pop,.92,16);back.push(<ellipse key="spot" cx={GEM[0]+28} cy={GEM[1]+4} rx="46" ry="70" fill="#c6e66d" stroke="#7fa83a" strokeWidth="6"/>)}
      else onWall(gx,GEM[1]+6*sin(t*9)*tug,-6*tug)
      if(pose==='pull')front.push(<Sweat key="sw" x={x-10} y={y-190} t={t}/>)
      front.push(<Pop key="p" x={430} y={340} k={k(2.6,.4)}/>,<Pop key="p2" x={540} y={280} k={k(5.35,.45)}/>)
    }else{
      cam.y=205;cam.z=.94;o=0;shake=5;face.twitch=1
      const wake=e(3.95,.3),look=t<4.4?-20:-20+16*sin((t-4.4)*9)
      front.push(<g key="eye" transform={`translate(${FACE[0]+132} ${FACE[1]-236})`}><ellipse rx="70" ry="58" fill="#c98d57"/><ellipse rx="56" ry={56*wake} fill="#fff" stroke={ink} strokeWidth="8"/>{wake>.4&&<><circle cx={look} cy="18" r="22" fill={ink}/><circle cx={look-8} cy="9" r="7" fill="#fff"/></>}</g>,
        ...seq(5).map(i=>{const u=k(3.7+i*.08,1.1);return u>0&&u<1&&<Art key={'bd'+i} name="🐦" x={370+i*66+(i-2)*170*u} y={34-120*u+8*sin(t*20+i)} size={54*e(3.7+i*.08,.15)} flip={i>2}/>}))
    }
  }
  if(p==='speak'){
    // 聲音變成四個大字，一個一個撞上來
    x=LOOT;y=G;hung(2);const chars=[...'誰在拉？'],at=(i:number)=>1.15+i*.5
    const hitN=chars.filter((_,i)=>t>=at(i)+.42).length,last=at(hitN-1)+.42,kick=hitN?1-k(last,.34):0
    x-=16*Math.min(4,hitN)*(1-e(3.6,.6))+20*kick;r=-12*kick;quake=6*span(1,3.3,.3)
    pose=t<.9?'listen':t<1.5?'surprised':kick>0?'slip':t<3.6?'surprised':t<5?(sin(t*6)>0?'kick':'strain'):'scared';if(t>=5)right=sin(t*3.2)>-.2
    chars.forEach((ch,i)=>{const u=k(at(i),.42),gone=k(at(i)+.42,.4);if(u>0&&gone<1)front.push(<text key={ch} textAnchor="middle" transform={`translate(${mix(900,x+74,u)+70*gone} ${mix(170,G-96,u)-90*gone}) rotate(${10*sin(t*18+i)+60*gone}) scale(${mix(.7,1.25,u)*(1-gone*.5)})`} y="34" fontSize="104" fontWeight="700" fill="#fff" stroke={ink} strokeWidth="16" paintOrder="stroke" opacity={1-gone} style={{fontFamily:'var(--kai)'}}>{ch}</text>,<Pop key={'p'+i} x={x+60} y={G-100} k={gone}/>)})
    const swing=t>=3.6&&t<5?46*sin(t*9):0;stuck(LOOT+126+swing*.6,G-62-abs(swing),swing*.5)
  }
  if(p==='quick'){
    x=LOOT;y=G;if(t<1.86)pose=sin(t*5)>0?'scared':'surprised'
    if(c==='躲'){
      hung();const hide=e(2,.5),leave=e(6.2,.45),home=e(6.75,.6)
      x=mix(mix(LOOT,640,hide),LOOT,home);pose=t<1.86?pose:t<2.5?'dash':t<4.7?'peek':t<5.5?'frozen':t<5.95?'itchy':t<6.3?'achoo':t<6.75?'laugh':t<7.35?'walk':'scared';right=!(t>=2.55&&t<7.35)
      if(t>=2&&t<2.5||t>=6.75&&t<7.35)y-=step(14,10);if(t>=4.7&&t<5.5)x+=2*sin(t*40)
      // 手指在地上點一下、點一下，越點越近，最後摸到他的頭
      const come=e(2.55,.5),taps:[number,number][]=[[3.05,250],[3.6,372],[4.15,486]],cur=taps.filter(([q])=>t>=q).length
      let fx=mix(-60,150,come),fy=250;if(cur){const [q0,px]=taps[cur-1],prev=cur>1?taps[cur-2][1]:150,u=clamp((t-q0)/.3);fx=mix(prev,px,u);fy=250-46*sin(PI*u)+82*clamp((t-q0-.2)/.12)*(1-clamp((t-q0-.4)/.12))}
      if(t>=4.7){const pat=t<5.95?16*abs(sin(t*7)):0;fx=mix(486,606,e(4.7,.25))+(t>5.5?14*sin(t*16):0);fy=mix(250,214,e(4.7,.25))-pat}
      if(t>=5.95){fx=mix(606,-120,leave);fy=mix(214,190,leave);if(t<6.2)fx+=10*sin(t*50)}
      stuck(x+(t>=6.75?126:104),G-62)
      // 躲在一叢毛後面，可是圍巾和眼睛都看得到
      front.push(<g key="bush" opacity={span(1.98,6.75,.2)}><Tuft x={628} y={G+18} dx={-10} dy={-104} t={t} n={7} w={14} spread={17}/></g>,<Finger key="f" x={fx} y={fy} r={t>=4.7&&t<5.95?4*sin(t*7):0} goo={t>5.95?1:0}/>)
      front.push(...taps.map(([q,px],i)=><Puff key={'tp'+i} x={px-30} y={G-4} k={k(q+.32,.45)} n={5}/>))
      if(t>5.9&&t<6.5)front.push(<Gust key="gu" x={x-50} y={G-110} k={k(5.95,.5)} reach={330} spread={90}/>)
    }else{
      // 手指伸進來，他踩著手指跳出去，好得意；寶石黏在手上甩不掉，飛過來敲他的頭
      const cut=3.12,bonk=5;inside=t<cut
      if(inside){
        hung();const come=e(1.7,.55),crouch=t>=1.95&&t<2.35,j1=k(2.35,.42),run=k(2.77,.35)
        pose=t<1.86?pose:t<1.95?'surprised':crouch?'land':j1<1?'jump':'dash';if(crouch)h=1-.12*a(1.95,.4)
        const fx=mix(-80,380,come);if(t>=2.35){x=j1<1?mix(LOOT,336,j1):mix(336,250,run);y=j1<1?mix(G,262,j1)-90*sin(PI*j1):262-step(16,10);right=j1<1&&j1<.4}
        if(t>1.7)front.push(<Finger key="f" x={fx+(t>2.77?10*sin(t*30):0)} y={326} r={t>2.77?-3:0}/>)
        stuck(t<2.35?LOOT+126:x+130,t<2.35?G-62:y-60+14*sin(t*14),t<2.35?0:40*sin(t*9))
      }else{
        const fly=k(cut,1.05),gu=k(3.5,bonk-3.5),up=t>=6.1
        face.open=e(cut,.3);face.look=[mix(.5,-1,fly),mix(.2,.8,fly)];face.flare=.6
        pose=fly<1?'jump':t<bonk?'show':!up?'dizzy':sin(t*4)>0?'happy':'laugh'
        x=HOME[0];y=HOME[1];if(fly<1){size=mix(110,SIZE,fly);roll(mix(RIGHT,HOME[0],fly),mix(330,belly(HOME[1]),fly)-104*sin(PI*fly),-360*fly)}
        if(t>=bonk&&!up)r=5*sin(t*8);if(up)y-=18*abs(sin(t*4))
        const land=e(5.4,.4),gx=t<bonk?mix(RIGHT+20,x+6,gu*gu):mix(x+6,HOME[0]+122,land),gy=t<bonk?mix(350,HOME[1]-206,gu)-120*sin(PI*gu):mix(HOME[1]-206,HOME[1]-62,land)-60*sin(PI*land)
        stuck(gx,gy,t<bonk?540*gu:0,mix(.5,.92,gu),t<bonk?-20:22)
        front.push(<Pop key="p" x={x+4} y={y-196} k={k(bonk,.45)}/>,<Puff key="u" x={HOME[0]} y={HOME[1]} k={k(cut+1.05,.6)}/>);stars(x,y-190,bonk+.1,6.1)
      }
    }
  }
  if(p==='nose'){
    // 地面一直抖，山站起來了，還有嘴巴和腳。他慢慢回頭——
    const rise=e(1,1.5),itch=e(4.5,.4);face.x=mix(FACE[0],UP[0],rise);face.y=mix(FACE[1],UP[1],rise);face.s=mix(1,UPS,rise);drop=-130*rise
    face.open=1;face.look=[-1,.8];face.mouth=.4*e(2.9,.3)*(1-e(4.3,.3))+.2*itch;face.twitch=itch;face.flare=.4+itch*.8;face.squint=.7*itch;shake=6*span(1,2.4,.2)
    pose=t<1?(sin(t*4)>0?'happy':'laugh'):t<2?'surprised':t<2.6?'back':t<3.4?'frozen':t<4.5?'wave':t<5.3?'surprised':'scared';if(pose==='wave')y-=16*abs(sin(t*6));if(t<1)y-=18*abs(sin(t*4));if(t>=1&&t<2)y-=14*abs(sin(t*15))
    front.push(...seq(6).map(i=><Puff key={'d'+i} x={280+i*96} y={G+20} k={k(1.05+i*.13,1.1)} n={7}/>));stuck(HOME[0]+122,HOME[1]-62)
    if(itch>0)front.push(<text key="ah" x={300} y={132-10*abs(sin(t*9))} textAnchor="middle" fontSize={50+30*itch} fontWeight="700" fill="#e2553f" stroke="#fff" strokeWidth="12" paintOrder="stroke" style={{fontFamily:'var(--kai)'}}>哈…</text>)
  }
  if(p==='sneeze'){
    const boom=1.7,sky=t>=2.35,inhale=e(.1,1.4),nx=UP[0]-84*UPS,ny=UP[1]
    face.x=UP[0];face.y=UP[1];face.s=UPS;drop=-130
    if(!sky){
      // 吸——葉子、寶石、忍者都被吸過去；噴——整張臉跟著往前衝
      const b=k(boom,.6);face.open=1;face.look=[-1,.6];face.squint=t<boom?.55+.4*inhale:1;face.flare=t<boom?1.2*inhale:2;face.mouth=t<boom?.25+.45*inhale:1.15;face.r=t<boom?7*inhale:-9*(1-b*.6);face.s=UPS+(t<boom?.05*inhale:.12*a(boom,.5));face.x+=t<boom?16*inhale:-36
      x=mix(HOME[0],330,inhale*inhale);pose=t<boom?(sin(t*7)>0?'slip':'scared'):'flat';r=12*inhale;shake=t>=boom?14*(1-b):3*inhale;y-=4*abs(sin(t*21))*inhale
      if(t>=boom)roll(mix(330,-240,b),belly(HOME[1])-110*b,-540*b)
      if(t<boom)front.push(...seq(10).map(i=>{const u=(t*1.1+i/10)%1;return <Art key={'lf'+i} name="🍃" x={mix(-30,nx,u*u)} y={mix(120+i*30,ny,u)} size={26} r={t*300+i*40}/>}))
      if(t>=boom)front.push(<Gust key="g" x={nx} y={ny+10} k={k(boom,.75)} reach={680} spread={260} drops={18}/>,...seq(9).map(i=>{const u=k(boom+i*.02,.5);return <circle key={'s'+i} cx={nx-620*u} cy={ny+(i-4)*52*u-30*sin(PI*u)} r={9+i%3*7} fill="#c6e66d" stroke="#7fa83a" strokeWidth="4" opacity={u<1?1:0}/>}))
      stuck(t<boom?mix(HOME[0]+122,446,inhale*inhale):mix(446,-160,b),HOME[1]-62-(t<boom?10*inhale:170*b),t<boom?0:-600*b)
    }else{
      // 飛過天空：雲往右跑、撞到鳥，最後掉在草地上，全身都是鼻涕
      const fall=k(4.45,.75),land=t>=5.2,u=(t-2.35)/2.85;drop=300*(1-e(4.3,.9))
      const bx=mix(mix(690,360,e(2.35,1.7)),MEADOW,fall),by=mix(214+26*sin(t*3),G-.45*SIZE,fall*fall)
      x=MEADOW;y=G;pose=land?(t<5.6?'flat':'slobber'):t<3.6?'slip':'surprised';if(!land)roll(bx,by,-1080*u)
      const gx=land?PRIZE[0]:mix(bx+150*cos(t*5),PRIZE[0],fall),gy=land?PRIZE[1]:mix(by+84*sin(t*5),PRIZE[1],fall*fall)
      if(!land)back.push(<Goo key="goo" a={[bx,by]} b={[gx,gy]} sag={10}/>)
      front.push(<Gem key="gem" x={gx} y={gy} r={land?0:t*300*(1-fall)} t={t}/>,<Puff key="u" x={MEADOW} y={G} k={k(5.2,.6)}/>,<Puff key="u2" x={PRIZE[0]} y={G} k={k(5.2,.6)}/>)
      const bird=k(3,1.2);if(bird>0&&bird<1)front.push(<Art key="bird" name="🐦" x={mix(-40,330,Math.min(1,bird*2))+(bird>.5?-280*(bird-.5)*2:0)} y={200-(bird>.5?300*(bird-.5)*2:0)} size={74} r={bird>.5?-900*(bird-.5):0} flip/>,<Pop key="bp" x={350} y={210} k={k(3.6,.4)}/>)
      shake=8*span(5.2,5.45,.1)
    }
  }
  if(p==='last'){
    x=MEADOW;y=G;pose=t<.5?'slobber':t<1.86?(sin(t*4)>0?'ponder':'think'):'surprised'
    if(c==='糖'){
      const wrap=e(1.86,.4),bites=t<3.5?0:Math.min(4,1+Math.floor((t-3.5)/.32)),yuck=t>=5
      x=mix(MEADOW,380,e(2.7,.5))-(yuck?90*e(5,.5):0)+(yuck&&t>5.9?40*sin((t-5.9)*4.4):0)
      pose=t<1.86?pose:t<2.4?'surprised':t<3.5?'drool':t<4.7?(sin(t*19)>0?'eat':'happy'):t<5.2?'frozen':t<5.9?'stinky':sin(t*5)>0?'spicy':'stinky';if(t>=2.4&&t<3.5)y-=20*abs(sin(t*7));if(t>=5.9){right=cos((t-5.9)*4.4)>0;y-=step(12,10)}
      front.push(<At key="candy" x={PRIZE[0]} y={PRIZE[1]+10} r={(t<2.6?14*sin(t*24)*(1-k(1.9,.7)):3*sin(t*3))}>
        <g transform="translate(0 80)"><Bitten spots={[[-100,-80,52],[-66,-110,34],[-72,-66,36],[-42,-86,36]]} n={bites}><g transform="translate(0 -80)">{sides.map(d=><path key={d} transform={`scale(${wrap})`} d={`M${d*62} 0L${d*122} -46Q${d*102} -14 ${d*124} 0Q${d*102} 14 ${d*122} 46Z`} fill="#8df0b4" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>)}
        <g opacity={wrap}><circle r="76" fill="#3fce7c" stroke={ink} strokeWidth="7"/><path d="M0 0C-10 -40 -50 -52 -66 -34M0 0C40 -10 52 -50 34 -66M0 0C10 40 50 52 66 34M0 0C-40 10 -52 50 -34 66" fill="none" stroke="#c9ffdc" strokeWidth="13" strokeLinecap="round"/></g></g></Bitten></g></At>)
      if(wrap<1)front.push(<g key="g0" opacity={1-wrap}><Gem x={PRIZE[0]} y={PRIZE[1]} t={t}/></g>)
      if(t>3.5&&t<4.8)front.push(...seq(6).map(i=>{const u=(t*1.9+i/6)%1;return <circle key={'cr'+i} cx={446-60*u*(i%2?1:.4)} cy={300-30*sin(u*3)+90*u*u} r={7*(1-u*.5)} fill="#3fce7c" stroke={ink} strokeWidth="3"/>}))
      // 臭：綠煙一圈一圈、蒼蠅來了，路過的小鳥也掉下來
      if(yuck)front.push(...seq(5).map(i=>{const u=(t*.55+i/5)%1;return <path key={'st'+i} d={`M${456+i*32} ${250-150*u}q12 -14 0 -28t0 -28`} fill="none" stroke="#8fae3a" strokeWidth="9" strokeLinecap="round" opacity={sin(PI*u)}/>}),...seq(3).map(i=><g key={'fl'+i} transform={`translate(${PRIZE[0]+100*cos(t*3.4+i*2.1)} ${222+46*sin(t*4.3+i*2.1)})`}><ellipse rx="9" ry="7" fill={ink}/>{sides.map(d=><ellipse key={d} cx={d*7} cy={-8-4*sin(t*50)} rx="7" ry="5" fill="#fff" stroke={ink} strokeWidth="2"/>)}</g>))
      const bd=k(5.9,1.5);if(bd>0)front.push(<Art key="bird" name="🐦" x={bd<.55?mix(860,600,bd/.55):600+40*(bd-.55)} y={bd<.55?130+14*sin(t*14):mix(130,404,((bd-.55)/.45)**2)} size={74} r={bd<.55?0:180*Math.min(1,(bd-.55)*4)}/>)
    }
    if(c==='蛋'){
      // 蛋裡跳出一隻一模一樣的小怪獸，抱著他叫媽媽，然後……
      const crack=e(1.9,.5),hatch=k(2.75,.4),jump=k(3.35,.55),hugs=t>=3.9,ah=t>=5.35&&t<5.85,snz=t>=5.85,hop=hugs&&!ah&&!snz?12*abs(sin(t*6)):0
      pose=t<1.86?pose:t<2.7?'surprised':t<3.35?'hot':t<4.5?'frozen':t<5.35?(sin(t*4)>0?'laugh':'hug'):t<5.85?'surprised':t<7?'slobber':'laugh'
      x-=30*e(3.4,.4)+44*a(5.85,.7);if(t>=4.5&&t<5.35||t>=7)y-=10*abs(sin(t*5))
      const bx=mix(PRIZE[0],408,jump),by=G+4-110*sin(PI*jump)-hop
      if(hatch<=0)front.push(<At key="egg" x={PRIZE[0]} y={G} r={8*sin(t*26)*crack}><g transform="translate(0 -74)"><Gem x={0} y={0} t={t}/>{crack>0&&<path d="M-52 -20L-34 0L-16 -18L2 4L20 -16L38 2L54 -18" fill="none" stroke={ink} strokeWidth={8*crack} strokeLinejoin="round"/>}</g></At>)
      else{back.push(<At key="top" x={PRIZE[0]+130*hatch} y={PRIZE[1]+70*hatch-200*sin(PI*hatch)} r={180*hatch}><path d="M-46 -48H46L60 -22L38 2L20 -16L2 4L-16 -18L-34 0L-60 -22Z" fill="#3fce7c" stroke={ink} strokeWidth="6" strokeLinejoin="round"/></At>)
        front.push(<Baby key="baby" x={bx} y={by} s={.31*e(2.75,.35)} t={t} mouth={ah?.7:snz&&t<6.3?1.2:hugs?.5+.2*sin(t*6):.8} squint={ah||snz&&t<6.3?.9:0} look={[-1,-.2]} r={ah?10*e(5.35,.3):snz&&t<6.2?-14:6*sin(t*6)}/>,
        jump<1&&<path key="bot" transform={`translate(${PRIZE[0]} ${PRIZE[1]+10})`} d="M-60 -8L-34 12L-16 -6L2 16L20 -4L38 14L62 -8L0 66Z" fill="#3fce7c" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>,<Pop key="p" x={PRIZE[0]} y={PRIZE[1]} k={k(2.75,.5)}/>)}
      if(hugs&&t<5.35){hearts(300,196);front.push(<text key="ma" x={440} y={112-8*abs(sin(t*6))} textAnchor="middle" fontSize={70*e(3.95,.25)} fontWeight="700" fill="#e2553f" stroke="#fff" strokeWidth="13" paintOrder="stroke" style={{fontFamily:'var(--kai)'}}>媽媽！</text>)}
      if(snz&&t<6.6)front.push(<Gust key="gu" x={bx-34} y={G-80} k={k(5.85,.6)} reach={240} spread={110}/>)
    }
    if(c==='蟲'){
      // 寶石長出腳、翅膀和一張臉，拉著他飛上天
      const wake=e(1.9,.5),lift=e(2.9,.8),fly=t-2.9,d=cos(fly*1.15)>0||t<2.9?1:-1,hang=t>=3.25,s=mix(1,.84,lift)
      const gx=t<2.9?PRIZE[0]:mix(PRIZE[0],424+200*sin(fly*1.15),lift),gy=t<2.9?PRIZE[1]:mix(PRIZE[1],138+22*sin(fly*2.3),lift);drop=88*e(3.3,1.4)
      pose=t<1.86?pose:t<2.9?'surprised':!hang?'reach':sin(t*2.2)>0?'lift':'laugh'
      if(hang){const u=e(3.25,.6);right=d>0;size=mix(SIZE,190,u);r=14*sin(t*3.4);x=mix(MEADOW,gx-6-20*d,u);y=mix(G,gy+248,u)}
      back.push(<Goo key="goo" a={hang?[x+4,y-.62*size]:grip(.22,.62)} b={[gx,gy+30]} sag={hang?0:40}/>)
      front.push(<At key="bug" x={gx} y={gy} s={s} r={t<2.9?7*sin(t*24)*(1-k(1.9,.9)):8*sin(t*5)} w={d}>
        {wake>0&&seq(3).map(i=>sides.map(s2=><path key={i+'l'+s2} d={`M${s2*24} ${10+i*14}l${s2*(26*wake)} ${10+6*sin(t*20+i)}l${s2*8} 14`} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round"/>))}
        {t>2.55&&sides.map(s2=><ellipse key={s2} cx={s2*58} cy={-44} rx="58" ry={20+10*sin(t*46)} fill="#e8fbff" stroke={ink} strokeWidth="5" opacity=".9" transform={`rotate(${s2*-26+s2*20*sin(t*46)} ${s2*20} -30)`}/>)}
        <Gem x={0} y={0} t={t} drip={1-wake}/>
        {wake>0&&<g transform={`translate(0 -62) scale(${wake})`}><path d="M-18 -26q-8 -30 -30 -34M18 -26q8 -30 30 -34" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round"/><circle cx="-48" cy="-60" r="7" fill="#ffd44c" stroke={ink} strokeWidth="4"/><circle cx="48" cy="-60" r="7" fill="#ffd44c" stroke={ink} strokeWidth="4"/><ellipse rx="42" ry="32" fill="#2b8f58" stroke={ink} strokeWidth="6"/>{sides.map(s2=><g key={s2}><ellipse cx={s2*18} cy="-4" rx="15" ry="18" fill="#fff" stroke={ink} strokeWidth="4"/><circle cx={s2*18+5} cy="-2" r="7" fill={ink}/></g>)}<path d="M-10 18Q0 28 10 18" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round"/></g>}
      </At>)
      if(hang)front.push(...seq(4).map(i=>{const u=(t*1.4+i/4)%1;return <path key={'v'+i} d={`M${gx-d*(96+80*u)} ${gy-20+i*18}h${-d*46}`} stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity={1-u}/>}))
    }
  }

  const sky=p==='sneeze'&&t>=2.35,giant=!inside&&!['paper','hill','last'].includes(p)&&!sky
  /** 腳下的地在哪裡：洞外面在山前面的草地，其餘在 G */
  const floor=['two','way','nose'].includes(p)||p==='sneeze'&&!sky?mix(398,HOME[1],clamp((size-150)/66)):G
  const air=clamp(1-(floor-y)/220)*(drop>40?0:1)
  return <g transform={`translate(${400+shake*sin(t*53)} ${225+shake*cos(t*47)}) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}>
    {inside?<Inside t={t} shake={quake}/>:<g transform={`translate(0 ${Math.max(0,drop)})`}><Land t={t} far={p==='last'||sky}/></g>}
    {sky&&drop>0&&seq(6).map(i=><At key={'sk'+i} x={((i*173+t*520)%1100)-150} y={50+i*71%330} s={.8+i%3*.2}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" opacity={.92*drop/300}/></At>)}
    {giant&&<><Giant {...face} t={t}/>{drop>-129&&<path d="M-300 402Q100 384 420 398T1100 396V900H-300Z" transform={`translate(0 ${-drop})`} fill="#b7e276" stroke="#7fba4d" strokeWidth="6"/>}</>}
    {giant&&['two','way','light'].includes(p)&&<Sign dir={p==='way'?(c==='左'?-1:1):0} data={signData} part={PART[c]??[]} t={t}/>}
    {back}
    {p==='dark'&&<rect x="-100" y="-100" width="1000" height="700" fill="#170a1e" opacity={dark}/>}
    {o>0&&<Shadow x={r&&abs(r)>30?x+.45*size*sin(r*PI/180):x} rx={58*air*(size/SIZE)} y={floor+3}/>}
    {o>0&&<g opacity={o}><Actor who="shinobi" pose={pose} x={x} y={y-24*pulse} r={r+7*pulse} h={h} w={w} size={size} right={right}/></g>}
    {front}
    {p!=='dark'&&dark>0&&inside&&<rect x="-100" y="-100" width="1000" height="700" fill="#170a2e" opacity={dark}/>}
    {pulse>0&&<Pop x={x} y={y-140} k={pulse}/>}
    {hits>0&&hits%3===0&&pulse>0&&<Gust x={x-20} y={y-120} k={clamp(1-pulse)} reach={260}/>}
  </g>
}

const under=(px:number,py:number,dx:number,dy:number):Point=>[px-dx,py-dy]
export const reels:Reel[]=[{
  id:'ninjacave',Scene:NinjaCave,hero:'忍者',thirdTap:achoo,quickReturn:true,
  // 部件要落在東西上（牌子、燈的腳下、燈的頂上、他身上、寶石上），所以整張字框往反方向偏
  spots:{左:SIGN,右:SIGN,跑:under(LAMP[0],376,-24,-2),亮:under(LAMP[0],282,1,-32),躲:under(LOOT,300,-23,-5),跳:under(LOOT,378,-24,-1),糖:under(494,318,-25,-1),蛋:under(520,340,-1,17),蟲:under(520,288,-2,-22)},
}]
