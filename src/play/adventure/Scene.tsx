import { useEffect, useId, useState } from 'react'
import type { Quest } from '../../../shared/adventures.mjs'
import { Actor } from '../gag/Actor'
import { Pig, type PigMood } from '../bonus/Pig'
import { Engine, Prop } from '../factory/Film'
import { clamp } from '../gag/gesture'

const {sin,cos,PI}=Math
const ink='#482c4b'
export function Costume({q,index,t=0}:{q:Quest;index:number;t?:number}){
  if(index<0)return null
  if(q.id==='frost' && index===1)return <g stroke="#a6592b" strokeWidth="5">
    <path d="M-69 38Q0 58 69 38L58 90L7 91L0 77L-9 92L-58 89Z" fill="#ffdd80"/>
    <path d="M-50 56l13 9m50 -4l15 7m12 10l9 -11" stroke="#65964a" strokeWidth="8"/>
  </g>
  if(q.id==='frost' && index===2)return <>{[-1,1].map(s=><g key={s} transform={`translate(${s*78} -91) rotate(${s*31})`}>
    <rect x="-20" y="-42" width="40" height="86" rx="12" fill="#ffbd53" stroke="#924c2e" strokeWidth="5"/>
    <ellipse cy="-40" rx="19" ry="9" fill="#974b20" stroke="#ffe693" strokeWidth="6"/>
    <path d="M-18 -9L18 -23M-18 20L18 5" stroke="#fff0b2" strokeWidth="7"/>
  </g>)}</>
  const icon=q.paths[index][1]
  if(q.id==='breakfast' && index===2)return <Prop x={101} y={43+8*sin(t*12)} a={-36+19*sin(t*12)} size={80}>🦐</Prop>
  if((q.id==='breakfast' && index===0)||(q.id==='moontrip' && index===2))return <g stroke={ink} strokeWidth="5">
    <path d="M-84 7Q0 36 84 7L51 114Q0 129 -51 114Z" fill={q.id==='breakfast'?'#ffcf6f':'#bd72fa'}/>
    <path d="M-80 13L49 113M79 13L-11 64" stroke="#fff6bf" strokeWidth="12"/>
  </g>
  if(q.id==='concert' && index===1)return <>{[-1,1].map(s=><ellipse key={s} cx={s*69} cy="-98" rx="20" ry={55+8*sin(8*t)} fill="#98e487" stroke={ink} strokeWidth="6"/>)}</>
  if(q.id==='concert' && index===2)return <Prop x={0} y={-106} a={t*167} size={99}>🌀</Prop>
  if(q.id==='laundry' && index===1)return <Prop x={5} y={63} a={t*223} size={141}>🧶</Prop>
  if(q.id==='laundry' && index===2)return <><path d="M-85 -70Q-24 -198 102 -94Q47 -108 64 -83Z" fill="#786beb" stroke={ink} strokeWidth="6"/><Prop x={103} y={-82} size={50}>💤</Prop></>
  if(q.id==='ocean' && index===1)return <Prop x={0} y={7} size={67}>⭐</Prop>
  if(q.id==='express' && index===0)return <>{[-1,1].map(s=><g key={s} transform={`scale(${s} 1)`}><Prop x={111} y={-25} a={sin(t*14)*31} size={93}>🪽</Prop></g>)}</>
  return <Prop x={0} y={-111+3*sin(t*6)} a={7*sin(t*4)} size={93}>{icon}</Prop>
}

export function Badge({q,index}:{q:Quest;index:number}){
  return <svg viewBox="-157 -170 314 310" aria-hidden><Actor name={q.hero} t={1.5}/><Costume q={q} index={index}/></svg>
}

function Cold({t,melt,wrong}:{t:number;melt:number;wrong:string}){
  const k=wrong==='水'?1+.19*clamp(t):1
  return <g opacity={1-melt} transform={`scale(${k})`}>
    <path d="M-148 -97L-108 -151H106L147 -107V113L110 147H-117L-148 115Z" fill="#7addff52" stroke="#f5ffff" strokeWidth="8"/>
    <path d="M-148 -97H147L106 -151H-108ZM-148 115H147L110 147H-117Z" fill="#dcfbff85"/>
    <path d="M-116 -52l56 -56m-50 103l34 -34m159 120l44 -44" stroke="white" strokeWidth="10" opacity=".88" strokeLinecap="round"/>
    <path d={`M-13 -3q-9 21 -6 ${23+15*sin(t*4)}q16 16 19 -11`} fill="#a6f4ff" stroke="white" strokeWidth="3"/>
    {melt>0 && <path d="M-22 -145l-42 60 39 35 -46 57 22 66 -62 64M96 -145L45 -54 87 -7 41 75 67 141" stroke="white" strokeWidth="7" fill="none"/>}
  </g>
}

type SceneProps={q:Quest; stage:number; pick?:number; branch?:number; strokes?:number[][]; preview?:boolean}
export default function Scene({q,stage,pick=-1,branch=-1,strokes,preview}:SceneProps){
  const [t,setTime]=useState(0)
  const id=useId()
  useEffect(()=>{
    let frame=0,last=0
    const start=performance.now()
    const tick=(now:number)=>{
      if(now-last>33){setTime((now-start)/1000);last=now}
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[])
  const beat=(start:number,duration:number)=>clamp((t-start)/duration)
  const picked=stage===0 && pick>=0?q.picks[pick]:undefined
  const ok=picked?.[0]===q.answer
  const ice=q.id==='frost', space=q.id==='moontrip', sea=q.id==='ocean'
  const finale=stage===3, grew=stage===1 && branch>=0
  const impact=picked||grew?beat(.1,.72):0
  const react=sin(PI*beat(.67,.89))
  const run=finale?beat(.45,2.2):0
  const shiver=ice && stage===0 && !ok
  // 睡著的就別再跑：站著睡著的小豬、穿上睡衣的小老鼠
  const asleep=q.id==='express'?picked?.[0]==='睡'&&t>.8:q.id==='laundry'&&branch===2&&(stage===2||finale||t>1.7)
  const moving=!asleep&&(q.id==='express'||q.id==='laundry')
  const skip=sin(PI*beat(.77,1.06))
  const costume=finale||stage===2||grew && t>.85
  const lift=finale?sin(PI*run):0
  const x=400+(shiver?sin(48*t)*5:0)+(moving&&!finale?42*sin(3*t):0)
  const y=203+(moving&&!finale?9*sin(14*t):0)-(picked||grew?44*react:0)
  // 小豬的臉跟著話走：凍到發抖、冰變大更慘、烤到火好舒服、追車睡著、變裝完笑開
  const pigFace:PigMood|undefined=asleep?'bliss':finale||grew&&t>1.7||stage===2?'grin'
    :ice&&stage===0?ok?(t>.9?'bliss':'gasp'):picked?.[0]==='水'?'ouch':'sad'
    :picked&&!ok&&t>1.5?'sad':undefined
  function actor(px:number,py:number,size:number,angle=0){
    return <g transform={`translate(${px} ${py}) rotate(${angle}) scale(${size})`}>
      {q.hero==='pig'?<Pig char="" hits={0} tapAge={9} t={t} acting={{lift:react+lift,stride:moving?sin(t*17):.13*sin(4*t),look:4*sin(2*t),gasp:shiver||react>.2,mood:react>.2&&!ice?undefined:pigFace}}/>:
        <Actor name={q.hero} t={t} energy={Math.max(react,lift)} sleep={asleep} squint={picked?.[0]==='日'&&t>.6}/>}
      {costume && <Costume q={q} index={branch} t={t}/>}
      {ice && stage===0 && <Cold t={t} melt={ok?beat(.42,.61):0} wrong={picked?.[0]??''}/>}
    </g>
  }
  const train=finale && (ice||q.id==='express')
  const trackX=179+317*run
  return <svg className="adv-film" viewBox="0 0 800 390" aria-hidden>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={q.colors[0]}/><stop offset="1" stopColor={q.colors[1]}/></linearGradient></defs>
    <rect width="800" height="390" fill={`url(#${id})`}/>
    {sea ? <>
      <path d="M0 0H210L495 390H313ZM253 0H309L651 390H550Z" fill="#ffffff30"/>
      {[61,146,658,749].map((xx,i)=><Prop key={i} x={xx} y={269+17*sin(i)} size={105} a={9*sin(3*t+i)}>🪸</Prop>)}
      <Prop x={115+54*sin(t)} y={122+25*sin(2*t)} size={78}>🐠</Prop>
    </>:space ? <>
      <circle cx={620+155*run} cy={93-66*run} r="77" fill="#ffe68f"/>
      <Prop x={91} y={112} size={107}>🌏</Prop>
    </>:<>
      <path d="M0 236L146 67L298 240L526 87L800 259V390H0Z" fill={ice?'#82bde4':'#6abda6'}/>
      <path d="M83 142L146 67L201 130L153 116L134 134Z" fill="#fff"/>
      <path d="M0 224Q115 163 371 277Q651 149 800 204V390H0Z" fill={ice?'#caeaf9':'#98d783'}/>
      {!sea && [85,688,759].map((xx,i)=><Prop key={i} x={xx} y={224+i*21} size={i===1?145:93}>{i===1?'🏡':'🌲'}</Prop>)}
      {!sea && <Prop x={630+sin(t)*23} y={73} size={111}>☁️</Prop>}
    </>}
    <path d="M0 295Q201 239 438 288T800 282V390H0Z" fill={space?'#b1a7da':ice?'#fff':sea?'#efd294':'#d0e995'}/>
    {(space||ice||sea) && Array.from({length:32},(_,i)=><circle key={i} cx={i*149%806+8*sin(t+i)} cy={space?i*71%364:sea?401-(i*41+t*42)%430:(i*83+t*38)%415} r={sea?6+i%8:2+i%5} fill={sea?'#fff4':'white'} stroke="white" opacity=".73"/>)}
    <ellipse cx={400} cy="335" rx={151-55*lift} ry="20" fill="#45306425"/>
    {train ? <>
      <path d="M0 328H800" stroke="#985943" strokeWidth="20" strokeDasharray="15 16" strokeDashoffset={run*562}/>
      <path d="M0 317H800M0 339H800" stroke={ink} strokeWidth="6"/>
      <g transform={`translate(${trackX} ${256-27*lift})`}>
        <Engine t={Math.min(t,2.8)}/>
        <rect x="-282" y="-15" width="165" height="50" rx="12" fill="#4e80b9" stroke={ink} strokeWidth="6"/>
        {[-251,-152].map(cx=><circle key={cx} cx={cx} cy="40" r="23" fill={ink}/>)}
        {ice && actor(-200,-83,.83,-9*lift)}
        {Array.from({length:6},(_,i)=><circle key={i} cx={-306-34*i} cy={11-10*i+9*sin(i+t*10)} r={(20+i*3)*lift} fill="#fcffa6"/>)}
      </g>
      {!ice && actor(525+150*run,197-13*Math.abs(sin(t*12)),.87,12)}
    </>:<>
      {q.id==='express' && <g transform={`translate(${653+18*sin(t*3)} 267) scale(.83)`}><Engine t={t}/></g>}
      {q.id==='breakfast' && <ellipse cx="403" cy="321" rx="209" ry="44" fill="#47607e" stroke={ink} strokeWidth="7"/>}
      {q.id==='concert' && <>{[-1,1].map(s=><g key={s} transform={`translate(${395+s*255} 259)`}><rect x="-59" y="-88" width="118" height="160" rx="14" fill={ink}/><circle r={40+sin(t*13)*6} fill="#976bd6" stroke="#fff" strokeWidth="7"/></g>)}<Prop x={562} y={230} size={82}>🎤</Prop></>}
      {q.id==='laundry' && <path d="M0 51Q400 133 800 51" stroke={ink} strokeWidth="5" fill="none"/>}
      {actor(x+ (space?85*lift:0),y-(space?47*sin(3*t):0),ice && stage===0?.94:1,grew?360*skip:space?17*sin(t*3):picked&&!ok?16*sin(t*26)*react:0)}
      {q.id==='laundry' && !finale && [119,246,585,698].map((xx,i)=><Prop key={i} x={xx} y={105+13*(i%2)} size={72} a={15*sin(t*4+i)}>{['👕','🩳','👗','🩲'][i]}</Prop>)}
      {q.id==='concert' && grew && branch===0 && <Prop x={400+305*skip} y={215-149*sin(PI*skip)} size={64*skip} a={570*skip}>🦷</Prop>}
      {q.id==='concert' && finale && Array.from({length:9},(_,i)=><Prop key={i} x={50+86*i} y={348-43*Math.abs(sin(t*6+i))} size={62}>⭐</Prop>)}
      {q.id==='breakfast' && picked?.[0]==='石' && [-1,1].map(s=><Prop key={s} x={410+s*118} y={147+53*sin(t*15+s)} size={58}>🦷</Prop>)}
      {q.id==='express' && grew && branch===1 && <Prop x={120+42*sin(t*4)} y={267} size={145}>🐂</Prop>}
      {shiver && picked?.[0]==='雪' && <Prop x={402} y={214} size={267*impact}>⛄</Prop>}
      {ice && ok && <ellipse cx="385" cy="344" rx={192*impact} ry="20" fill="#7ad6ff"/>}
      {stage===0 && !picked && !ice && <Prop x={185} y={120+17*sin(3*t)} size={109} a={sin(t*3)*14}>{q.icon}</Prop>}
      {picked && <Prop x={128+138*impact} y={263-115*sin(PI*impact)} size={122} a={360*impact}>{picked[1]}</Prop>}
      {stage===1 && branch<0 && <Prop x={226} y={126+13*sin(t*6)} size={93}>❓</Prop>}
      {grew && <>
        <Prop x={164+243*impact} y={85+155*impact-70*sin(PI*impact)} size={141*(1-beat(.77,.23))} a={360*impact}>{q.paths[branch][1]}</Prop>
        {ice && branch===1 && [-1,1].map(s=><rect key={s} x="-60" y="-109" width="120" height="217" rx="39" fill="#ffcd63" stroke="#a86429" strokeWidth="7" transform={`translate(${400+s*(177-119*impact)} 230) rotate(${-s*23}) scale(${impact*(1-beat(1.21,.5))})`}/>)}
      </>}
      {finale && <Prop x={q.id==='laundry'?555-155*run:sea?501:546+21*sin(t*6)} y={q.id==='laundry'?264-run*162:250-92*lift} size={112} a={run*360}>
        {space?'💨':sea?'🐙':q.id==='laundry'?'🩳':q.id==='concert'?'🎵':'💨'}
      </Prop>}
    </>}
    {finale && <>
      {Array.from({length:12},(_,i)=><Prop key={i} x={398+cos(i*1.7)*run*340} y={170+sin(i*2)*run*144} size={28+9*sin(t*4+i)}>✨</Prop>)}
      {/* 字卡縮到右上的天空；追火車那關小豬跑在右邊，改縮到左上，不壓到耳朵 */}
      <g transform={`translate(${400+(q.id==='express'?-215:223)*run} ${162-69*run}) scale(${1-.61*run})`}>
        <rect x="-88" y="-88" width="176" height="176" rx="32" fill="#fff9e9" stroke="#f6ba47" strokeWidth="9"/>
        {strokes?.length?<g transform="scale(.155 -.155) translate(-512 -388)" fill="none" stroke={ink} strokeWidth="60" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s,i)=><polyline key={i} points={s.join(' ')}/>)}
        </g>:<text textAnchor="middle" y="48" fontSize="126" fill={ink}>{q.write}</text>}
      </g>
    </>}
    {preview && ice && <Prop x={650} y={128+14*sin(5*t)} size={66}>{q.icon}</Prop>}
  </svg>
}
