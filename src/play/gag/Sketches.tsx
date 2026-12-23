import type { ComponentType, ComponentProps } from 'react'
import { achoo, boing, bonk, bubble, burp, clink, crack, drum, gulp, hic, inflate, laser, magic, plop, poof, slide, snap, splash, toot, whoosh } from '../../lib/sfx'
import type { Fx } from '../../anim/clip'
import { flameJet, waterSheet } from '../../anim/shape'
import { NightNote } from '../../anim/AnimPlayer'
import { Actor } from './Actor'
import type { Props } from './Stage'
import { clamp, tier } from './gesture'

const {sin,cos,PI}=Math
const ink='#38244b'
/** 畫動畫引擎的色塊（火、水）：引擎一格 160 寬，這裡放大 5 倍 */
const S5=5
const Paint=({fx,t}:{fx:Fx;t:number})=><g transform={`scale(${S5})`}>{fx.draw?.(t,()=>({x:0,y:0})).map((p,i)=>
  <path key={i} d={p.d} fill={p.fill??'none'} stroke={p.stroke} strokeWidth={p.sw} strokeLinecap="round" strokeLinejoin="round" opacity={p.o}/>)}</g>
/** 兩道眼淚：從眼角噴出去、落到兩旁 */
const tears=waterSheet(-9,999,[-1,1].map(s=>({w:5.5,pts:Array.from({length:17},(_,i)=>{const p=i/16,q=1-p
  return {x:s*(q*q*48+2*q*p*123+p*p*137)/S5,y:(q*q*-6+2*q*p*-47+p*p*247)/S5}})})))
type Hero=ComponentProps<typeof Actor>['name']
type Sketch={actor:Hero; icon:string; scene:ComponentType<Props>; colors:[string,string]; sounds:[()=>void,()=>void,()=>void]}
export const sketches:Record<string,Sketch>={
  吃:{actor:'pig',icon:'🌶️',scene:Snack,colors:['#ff9565','#fff0a9'],sounds:[gulp,burp,poof]},
  跳:{actor:'frog',icon:'⭐',scene:Jump,colors:['#4052bd','#98dfff'],sounds:[boing,slide,bonk]},
  洗:{actor:'rex',icon:'🫧',scene:Wash,colors:['#3fbfcf','#c5fcfa'],sounds:[bubble,poof,inflate]},
  唱:{actor:'frog',icon:'🎤',scene:Sing,colors:['#835dda','#ffc5d6'],sounds:[clink,boing,crack]},
  花:{actor:'pig',icon:'🌼',scene:Bloom,colors:['#93d955','#fff0ad'],sounds:[plop,boing,magic]},
  聞:{actor:'mouse',icon:'👂',scene:Listen,colors:['#ffad59','#ffebd2'],sounds:[hic,achoo,toot]},
  哭:{actor:'mouse',icon:'💧',scene:Tears,colors:['#697bc0','#bfdafa'],sounds:[plop,splash,bubble]},
  跑:{actor:'rex',icon:'👟',scene:Race,colors:['#58b7df','#f6e3ac'],sounds:[bonk,whoosh,slide]},
  拉:{actor:'mouse',icon:'🥕',scene:Pull,colors:['#91cb61','#fdf5ca'],sounds:[plop,boing,snap]},
  海:{actor:'frog',icon:'🐙',scene:Surf,colors:['#25bde4','#ffead1'],sounds:[plop,snap,splash]},
  電:{actor:'mouse',icon:'⚡',scene:Charge,colors:['#323881','#9371db'],sounds:[laser,whoosh,drum]},
}

function Prop({x,y,size=64,angle=0,children}:{x:number;y:number;size?:number;angle?:number;children:string}) {
  // 'prop:名字' 畫自製道具圖（跟角色同樣的粗框），其餘是 emoji
  if (children.startsWith('prop:')) return <image href={`/props/${children.slice(5)}.png`} transform={`translate(${x} ${y}) rotate(${angle})`}
    x={-size*.6} y={-size*.6} width={size*1.2} height={size*1.2}/>
  return <text transform={`translate(${x} ${y}) rotate(${angle})`} textAnchor="middle" y={size*.34} fontSize={size}>{children}</text>
}

// 放手後依序飛出、撞上、反應，靜止時不提前播結局。
function beat({result,age}:Props,start=0,duration=.58){
  return result?clamp((age-start)/duration):0
}

function Targets({p,food}:{p:Props;food?:boolean}) {
  return <>{[0,1,2].map(i=>{
    const hit=p.result===i+1
    const lit=hit || (p.touch && p.touch.pos.x>305 && tier(p.f)===i+1)
    const k=hit?beat(p):0
    const x=387+i*155
    return <g key={i}>
      <ellipse cx={x} cy="347" rx="70" ry="23" fill={lit?'#ffda45':'#eee5ff'} stroke="white" strokeWidth="6"/>
      {food ? <Prop x={x+(545-x)*k} y={312-147*k-76*sin(PI*k)} size={78*(1-(i===2?0:k))} angle={k*360}>{['prop:lemon','prop:chili','prop:sock'][i]}</Prop> :
        <g transform={`translate(${x} ${275-38*sin(PI*k)}) rotate(${hit?sin(p.t*25)*11*sin(PI*k):0}) scale(.68)`}>
          <Actor name={(['mouse','rex','pig'] as const)[i]} t={p.t} energy={k} mood={!hit||k<.3?undefined:i===1?p.age<1.6?'ouch':'gasp':'grin'}/>
          {i===1 && <Prop x={0} y={-100-128*k} angle={k*360} size={105}>🎩</Prop>}
        </g>}
    </g>
  })}</>
}

function Snack(p:Props){
  const {result:r,t}=p
  const k=beat(p,.43)
  return <>
    <g transform={`translate(545 155) scale(${r===1?.87-.47*k:.87}) rotate(${r===1?k*sin(37*t)*15:0})`}>
      {/* 酸到擠眼、辣到臉紅張嘴、臭到擠眼 */}
      <Actor name="pig" t={t} energy={k} mood={k<.2?undefined:r===2?'gasp':r?'ouch':undefined} red={r===2?k:0}/>
    </g>
    <Targets p={p} food/>
    {r===2 && <>
      {k>.08&&<Paint t={t} fx={flameJet(-9,999,{x:108,y:36},{x:108+40*k,y:38},8*k)}/>}
      <Prop x={712} y={197-112*k} size={86*k} angle={k*380}>🍞</Prop>
    </>}
  </>
}

function Listen(p:Props){
  const {result:r,age}=p
  return <>
    <Targets p={p}/>
    {!r && <Prop x={692} y={99} size={97}>👂</Prop>}
    {r>0 && [0,1,2].map(i=>{
      const u=clamp(age-i*.2)%1
      return <g key={i} opacity={1-u}>
        <Prop x={387+155*(r-1)+sin(6*u)*21} y={235-u*176} size={40+52*u}>{['🫧','🤧','💨'][r-1]}</Prop>
      </g>
    })}
  </>
}

function Jump(p:Props){
  const {f,result:r,t}=p
  const k=beat(p,0,1.07), up=sin(k*PI), squash=f*.35+.14*sin(PI*beat(p,.94,.3))
  const h=[0,26,117,150][r]*up
  return <>
    <ellipse cx="530" cy="344" rx="166" ry={25+18*up} fill="#ff678b" stroke="#fff3ac" strokeWidth="11"/>
    <Prop x={714} y={315-(r===1?101*up:0)} size={50}>🐜</Prop>
    <g transform={`translate(530 ${263-h+squash*88}) rotate(${r===2?k*360:0}) scale(${.84+squash} ${.84-squash})`}>
      <Actor name="frog" t={t} energy={up+f}/>
    </g>
    {/* 接到以後停在頭頂的兩根閃電中間，不蓋到眼睛 */}
    <Prop x={530} y={r===3 && k>.49?Math.max(22,150-h):48} size={85} angle={sin(t*6)*14}>⭐</Prop>
  </>
}

function Suds({x,y,r}:{x:number;y:number;r:number}){
  return <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={r<23?"#e4faff":"#b0efff70"} stroke="#fff" strokeWidth="4"/>
    <circle cx={-r*.4} cy={-r*.45} r={r*.18} fill="white"/>
  </g>
}
function Wash(p:Props){
  const {result:r,t,f}=p
  const k=beat(p), lift=r===3?111*beat(p,.38,.87):r===1?65*k:24*k
  return <>
    <g transform={`translate(${545+f*13*sin(t*25)} ${250-lift}) scale(.88)`}>
      <Actor name="rex" t={t} energy={f}/>
      {r===3?<Suds x={0} y={0} r={145*k}/>:
        Array.from({length:r===1?7:17},(_,i)=>{
          const a=i/(r===1?6:16)*PI
          return <Suds key={i} x={r===1?47*cos(a)-35:102*cos(a)} y={r===1?15+10*sin(a):-66-58*sin(a)} r={(r===1?18:31)*(k||f)+3*sin(i+t)**2}/>
        })}
    </g>
    <path d="M336 294H756Q748 396 664 396H428Q350 396 336 294" fill="#f69aca" stroke={ink} strokeWidth="6"/>
    <rect x="319" y="284" width="451" height="30" rx="15" fill="#fff" stroke={ink} strokeWidth="6"/>
    {Array.from({length:11},(_,i)=><Suds key={i} x={351+38*i} y={277-16*sin(t*3+i)**2} r={18+12*f}/>)}
  </>
}

function Sing(p:Props){
  const {result:r,f,t}=p
  const k=beat(p,.32), spread=f || r*.28
  return <>
    <g transform={`translate(420 265) rotate(${-14*spread})`}>
      <Actor name="frog" t={t} energy={spread}/>
      <ellipse cx="23" cy="26" rx={10+spread*34} ry={7+spread*26} fill="#83285b" stroke={ink} strokeWidth="5"/>
    </g>
    <Prop x={505} y={296} size={78} angle={-15}>🎤</Prop>
    {r>0 && Array.from({length:r===1?1:6},(_,i)=>{
      const u=(p.age*1.4+i/6)%1
      return <Prop key={i} x={490+169*u} y={234-137*u+21*sin(i+u*9)} size={55} angle={u*28}>🎵</Prop>
    })}
    <g transform={`translate(668 ${281-(r===2?147*sin(k*PI):0)}) rotate(${r===2?k*360:0})`}>
      {r===3 && k>0?<><Prop x={0} y={-55*k} size={89*k}>prop:duck</Prop>
        {[0,1,2,3,4,5,6].map(i=><path key={i} d="M-19 0L10 -34L17 15Z" fill="#bff" stroke="white" strokeWidth="4"
          transform={`translate(${(i-3)*34*k} ${50*k-sin(k*PI)*(70+17*i)}) rotate(${87*i*k})`}/>)}</>:
        <path d="M-57 -95H57L39 52H-39Z" fill="#b7edffae" stroke="#fff" strokeWidth="8"/>}
    </g>
  </>
}

function Bloom(p:Props){
  const {result:r,t,n}=p
  const k=beat(p)
  return <>
    <g transform={`translate(544 254) rotate(${sin(21*t)*n*2})`}>
      <Actor name="pig" t={t} energy={k} mood={k<.5?undefined:r===2?'gasp':r?'grin':undefined}/>
    </g>
    {Array.from({length:[n,1,2,15][r]},(_,i)=>{
      const a=i*.75
      const x=r===2?544+(i-.5)*35:544+(i?cos(a)*125:0)
      const y=r===2?254:163-(i?sin(a)**2*65:0)
      const h=r===2?49:33
      const size=r?beat(p,i*.039,.38):.42
      return <g key={i} transform={`translate(${x} ${y}) rotate(${(r===2?(i-.5)*115:0)+7*sin(i+4*t)}) scale(${size})`}>
        <path d={`M0 0v-${h}`} stroke="#3a8c38" strokeWidth="8"/>
        <Prop x={0} y={-h} size={r===1?105:62}>{r===2?'🌷':i%2?'🌺':'🌼'}</Prop>
      </g>
    })}
    {r===3 && <Prop x={798-k*108} y={111+sin(t*9)*22} size={90}>prop:bee</Prop>}
  </>
}

// 水鋪滿整個畫面，字卡浮在前面：從字卡右邊才開始畫的話，左邊會切成一道直直的牆
function Water({top,t,amp}:{top:number;t:number;amp:number}){
  return <>{[0,1].map(i=>{
    const a=amp*sin(t*5+i*2)
    return <path key={i} d={`M-110 0 q60 ${a} 132 0t132 0t132 0t132 0t132 0t132 0t132 0V450H-110Z`}
      transform={`translate(0 ${top+i*27})`} fill={i?'#1d99daa0':'#5fe0faba'} stroke="white" strokeWidth="6"/>
  })}</>
}
function Tears(p:Props){
  const {result:r,f,t}=p
  const k=beat(p,0,1)
  return <>
    <g transform={`translate(526 ${251-(r===3?109*k:0)}) scale(${.9+f*.11})`}>
      <Actor name="mouse" t={t} energy={f+k} sad/>
      {[-1,1].map(s=><ellipse key={s} cx={s*48} cy="-6" rx={6+f*15} ry={5+f*13} fill="#64e9ff"/>)}
      {r>=2 && <Paint t={t} fx={tears}/>}
    </g>
    {r===1 && <Prop x={480} y={237+k*94-50*sin(k*PI)} size={66}>💧</Prop>}
    {r===3 && <path d={`M383 ${305-104*k}h294l-62 80H444Z`} fill="#ffac53" stroke={ink} strokeWidth="7"/>}
    {r>=2 && <Water top={403-k*(r===2?67:153)} amp={18} t={t}/>}
    {r===2 && <Prop x={692} y={404-k*96+sin(t*5)*10} size={91}>prop:duck</Prop>}
  </>
}

function Race(p:Props){
  const {result:r,t,n}=p
  const k=beat(p,0,1.05)
  const x=440+(r===2?73:165)*k
  return <>
    <path d="M0 322H800V420H0Z" fill="#d57458"/>
    <path d="M0 379H800" stroke="white" strokeWidth="10" strokeDasharray="80 41" strokeDashoffset={k*1110}/>
    <g transform={`translate(${x} ${246+(r===1?25*k:-Math.abs(sin(t*14))*(n*3+15*sin(k*PI)))}) rotate(${r===1?89*k:-9*sin(PI*k)}) scale(.84)`}>
      <Actor name="rex" t={t} energy={k} mood={r===1&&k>.6?'ouch':r===3&&k>.8?'gasp':undefined}/>
    </g>
    <Prop x={x-38} y={323+10*sin(18*t)} size={69}>👟</Prop>
    <Prop x={x+46+(r===2?136*k:r===3?-55*k:0)} y={324-124*sin(PI*k)-(r===3?182*k:0)} size={79} angle={k*360}>👟</Prop>
    {r===1 && <Prop x={x} y={320} size={59*k}>🪢</Prop>}
    {r>0 && [0,1,2].map(i=><path key={i} d={`M${x-180-i*19} ${213+i*32}h85`} stroke="white" strokeWidth="8" opacity={sin(k*PI)}/>)}
  </>
}

function Pull(p:Props){
  const {result:r,t,f}=p
  const k=beat(p), snapBack=r===3?beat(p,.46,.38):0
  const x=407+192*(r?k:f)
  return <>
    <ellipse cx="396" cy="339" rx="94" ry="35" fill="#985c42" stroke="#623935" strokeWidth="6"/>
    <g transform={`translate(${x} 215) rotate(${18*(f+sin(PI*k))}) scale(.81)`}>
      <Actor name="mouse" t={t} energy={f+k}/>
    </g>
    <path d={`M396 ${327-93*k}L${x-32} 271`} stroke="#97572d" strokeWidth="10" strokeLinecap="round" opacity={1-snapBack}/>
    {!r && <Prop x={398} y={318} size={64}>🌱</Prop>}
    {r===1 && <Prop x={410} y={335-k*148} angle={k*347} size={135*k}>🥕</Prop>}
    {r===2 && <Prop x={404} y={335-k*154} angle={12*sin(t*12)} size={154*k}>prop:snake-flower</Prop>}
    {r===3 && <Prop x={405+191*snapBack} y={335-106*k-100*snapBack-78*sin(PI*snapBack)} angle={180+360*snapBack} size={136*k}>🩳</Prop>}
  </>
}

function Surf(p:Props){
  const {result:r,t,f,touch}=p
  const k=beat(p,0,1.05), wave=sin(PI*k)
  const x=543+(touch?clamp((touch.pos.x-300)/456)*120-60:0)
  return <>
    <circle cx="684" cy="82" r="52" fill="#fff593"/>
    <g transform={`translate(${x} ${229-wave*68+sin(5*t)*10}) rotate(${f*21*sin(t*9)-wave*24}) scale(.92)`}>
      <Actor name="frog" t={t} energy={wave}/>
    </g>
    <Water top={313-62*f-64*wave*r} amp={28+f*69+wave*74} t={t}/>
    {r>0 && <Prop x={744-[0,133,141,201][r]*k} y={338-[0,91,53,234][r]*k-128*wave+sin(5*t)*10}
      angle={360*k} size={r===3?130:84}>{['','prop:fish','prop:crab','prop:octopus'][r]}</Prop>}
  </>
}

function Charge(p:Props){
  const {result:r,n,t}=p
  const k=beat(p)
  const dance=r===3?Math.sign(sin(t*8)):0
  return <>
    <rect x="316" y="59" width="75" height="209" rx="15" fill={ink} stroke="white" strokeWidth="5"/>
    {[0,1,2,3,4].map(i=><rect key={i} x="328" y={223-38*i} width="51" height="28" rx="6" fill={i<(r?r*2-1:n)?'#b1f957':'#5e5780'}/>)}
    <g transform={`translate(${558+dance*39} ${258-(r===2?89*k:0)-dance*17}) rotate(${dance*16}) scale(.89)`}>
      <Actor name="mouse" t={t} energy={k}/>
      <rect x="-46" y="48" width="92" height="58" rx="12" fill="#7895b0" stroke={ink} strokeWidth="6"/>
      <Prop x={0} y={74} size={45}>⚡</Prop>
      {r===1 && <><circle r={66+9*sin(9*t)} fill="#ffee8866"/><Prop x={0} y={0} size={81*k}>💡</Prop></>}
      {r===2 && <g transform="translate(0 -126)">
        <path d="M0 54V0" stroke={ink} strokeWidth="11"/>
        <ellipse rx="93" ry="14" fill="#fff" transform={`scale(${cos(24*t)} 1)`}/>
        <circle r="16" fill="#ff7258"/>
      </g>}
      {r===3 && [-1,1].map(s=><path key={s} d={`M${67*s} 44h${64*s}v${dance*s*63}`} stroke="#e6fffe" strokeWidth="22" fill="none"/>)}
    </g>
    {r===3 && [0,1,2].map(i=><g key={i} transform={`translate(${437+145*i} ${62+sin(t*8+i)*13})`}><NightNote pair size={56}/></g>)}
  </>
}
