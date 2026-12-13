import { useEffect, useId, useState } from 'react'
import type { Experiment } from '../../../shared/gags.mjs'
import { achoo, boing, bonk, crack, drum, hic, plop, poof, rumble, slide, splash, toot, whoosh } from '../../lib/sfx'
import { Baby, Thunder } from '../EggStage'
import { eggPose } from '../eggMotion'
import { Mouse } from '../bonus/shows/cake'
import { Pig } from '../bonus/Pig'
import { loadChar } from '../Strokes'
import type { StrokeData } from '../building'
import { clamp, tier, type Mode, type Touch } from './gesture'

const { sin, cos, PI } = Math
const ink = '#352850'
const palette = {
  hold:['#3c3e94','#c2b5fc'],tap:['#ff9170','#ffe7a9'],cloud:['#5460a0','#c7cefb'],
  stretch:['#4aaac9','#e4fcf6'],plant:['#59cbb0','#eaffac'],rub:['#5396d8','#d7ffff'],
}
export function sound(mode: Mode, result: number) {
  const sounds = {hold:[toot,toot,toot],tap:[plop,boing,poof],cloud:[crack,rumble,bonk],
    stretch:[hic,whoosh,achoo],plant:[plop,slide,boing],rub:[drum,crack,splash]}
  sounds[mode][result-1]()
}

function Actor({name,t,energy=0}: {name:'mouse'|'pig'|'frog'|'rex'; t:number; energy?:number}) {
  const age = energy ? .42 * energy : 10
  if (name==='mouse') return <Mouse t={t} crawl={0} run={0} nibble={energy} contact={0}/>
  if (name==='pig') return <Pig t={t} char="" tapAge={10} hits={0} acting={{gasp:energy>.5,look:-4,stride:0,lift:energy}}/>
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    {name==='rex' ? <g transform={`scale(${1.17+energy*.16} 1.17)`}><Baby t={t} join={0}/></g> :
      <Thunder t={t} p={{...eggPose('',false,0),x:0,y:0,leap:energy,tilt:sin(t*6)*4}} fear={age < 1}/>}
  </g>
}

export function Cover({mode}: {mode:Mode}) {
  return <svg viewBox="-135 -145 270 270" aria-hidden="true">
    {mode==='plant' ? <g transform="translate(0 91) scale(.9)"><Tree t={0} banana/></g> :
      <Actor name={mode==='tap'?'pig':mode==='cloud'?'frog':mode==='stretch'?'mouse':'rex'} t={1.3}/>}
    {mode==='rub' && <rect x="-103" y="-101" width="206" height="208" rx="32" stroke="#4c9ded" fill="#90e8ff66" strokeWidth="9"/>}
    <text x="46" y="-53" fontSize="76">{({hold:'💨',tap:'🍿',cloud:'⚡',stretch:'📣',plant:'🐵',rub:'❄️'})[mode]}</text>
  </svg>
}

function Tree({ t,banana }: { t:number;banana:boolean }) {
  return <g transform={`rotate(${3*sin(t*4)})`} stroke="#315c42" strokeWidth="6">
    <path d="M-24 0L-13 -147H16L25 0Z" fill="#bf7243"/>
    <path d="M-10 -64L-42 -99M8 -81L39 -119" stroke="#824731" strokeWidth="14"/>
    <path d="M-64 -104C-146 -122 -103 -193 -65 -185C-52 -267 56 -257 61 -190C138 -184 123 -81 44 -104Q-8 -60 -64 -104Z" fill="#82d144"/>
    <path d="M-74 -171Q-33 -181 -30 -209" stroke="#cfff70" strokeWidth="14" fill="none" strokeLinecap="round"/>
    {banana && <text x="8" y="-95" fontSize="65" stroke="none">🍌</text>}
  </g>
}

type Props = { game:Experiment; t:number; age:number; f:number; touch?:Touch; n:number; result:number }

function Glyph({game, t, touch, result, f, n}:Props) {
  const {mode,char}=game
  const letter = mode==='plant' && (result || n) ? '木林森'[(result||n)-1] : char
  const [data,setData]=useState<StrokeData>()
  useEffect(()=>{
    let live=true
    setData(undefined)
    loadChar(letter).then(d=>{if(live)setData(d)}).catch(()=>{})
    return ()=>{live=false}
  },[letter])
  const dragging = touch && (mode==='cloud' || mode==='plant') && touch.start.x < 310
  const dx = dragging ? touch.pos.x-152 : 0
  const dy = dragging ? (mode==='cloud'?92:touch.pos.y)-181 : 0
  return <>
    <rect x="31" y="67" width="242" height="242" rx="33" fill="#53367966"/>
    <rect x="31" y="59" width="242" height="242" rx="33" fill="#fffcef" stroke="white" strokeWidth="7"/>
    <path d="M36 180H268 M152 65V295" stroke="#e6cfb5" strokeDasharray="7 7" strokeWidth="2"/>
    <g transform="translate(152 181)">
      {data ? data.strokes.map((d,i)=>{
        const part = data.radStrokes?.includes(i) ?? true
        const k = mode==='stretch' && part ? 1+2*f : 1
        return <g key={i} transform={`translate(${mode==='stretch' && part ? f*169 : 0} 0) scale(${k} 1)`}>
          <path transform="scale(.204 -.204) translate(-512 -385)" d={d} fill={part ? mode==='tap'?'#e34024':'#066b92':ink}
            opacity={dragging && part && mode==='cloud' ? .19 : 1}/>
        </g>
      }):<text y="62" textAnchor="middle" fontSize="175" fill={ink}>{letter}</text>}
    </g>
    {dragging && <g transform={`translate(${152+dx} ${181+dy})`}>
      {mode==='plant' ? <text y="42" textAnchor="middle" fontSize="130" fill="#256943" stroke="white" strokeWidth="4" paintOrder="stroke">木</text> :
        data?.radStrokes?.map(i=><path key={i} d={data.strokes[i]} transform="translate(0 36) scale(.17 -.17) translate(-512 -385)"
          stroke="white" strokeWidth="32" paintOrder="stroke" fill="#185098"/>)}
    </g>}
    {mode!=='cloud' && [0,1,2].map(i=><rect key={i} x={42+i*76} y="338" width="66" height="25" rx="12"
      fill={i<(result || (mode==='plant'?n:touch || n?tier(f):0))?'#ffcf3f':'#ffffff85'} stroke="white" strokeWidth="3"/>)}
    {!touch && !result && !n && <text x={mode==='rub'?510:mode==='hold'?511:95} y={mode==='rub'||mode==='hold'?280:243}
      transform={`translate(${mode==='tap'||mode==='hold'?0:(mode==='rub'?86:61)*sin(t*4)} ${9*cos(t*7)})`} fontSize="61">👆</text>}
  </>
}

function Experiment(props: Props) {
  const {game:{mode},t,age,f,result:r,touch,n}=props
  const k = r ? clamp(age/.68) : 0
  const bounce = sin(k*PI)
  const reaction = r ? sin(PI*clamp(age/1.1)) : 0
  if (mode==='hold') {
    const h = r===1?bounce*24:r===2?157*bounce:r===3?162*k:0
    return <>
      {Array.from({length:16},(_,i)=><circle key={i} cx={308+i*197%482} cy={(i*47+t*13+h)%381} r={3+2*sin(t+i)} fill="white"/>)}
      <g transform={`translate(${669+(r===3?100*clamp((age-.46)/.84):0)} 83) rotate(${r===3?clamp((age-.46)/.84)*488:0})`}>
        <circle r="58" fill="#ffec9e" stroke="#fff5ce" strokeWidth="6"/>
        <path d="M-24 -11v10M20 -11v10M-8 21q7 -13 16 0" stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none"/>
      </g>
      {[0,1,2].map(i=><ellipse key={i} cx={459+i*82} cy={207+i%2*15} rx="57" ry="24" fill="#f8f6ffb0"/>)}
      {r>0 && <g transform={`translate(510 ${311-h}) scale(${r===1?.38:1})`}>
        {Array.from({length:6},(_,i)=><circle key={i} cx={sin(i+t*7)*i*10} cy={i*39} r={12+i*7} fill={i<2?'#ffe770':'#fffafaad'}/>)}
      </g>}
      <g transform={`translate(${497+(r===3?58*k:0)} ${268-h+26*f}) rotate(${f*5*sin(t*51)-reaction*19}) scale(${1+f*.22} ${1-f*.26})`}>
        <Actor name="rex" t={t} energy={f || reaction}/>
      </g>
    </>
  }
  if (mode==='tap') return <>
    <g transform={`translate(543 ${243 - 43*reaction + 14*f}) rotate(${sin(23*t)*f*10})`}><Actor name="pig" t={t} energy={reaction||f}/></g>
    {[0,1,2].map(i=><path key={i} d="M0 0Q-40 -14 -8 -54L0 -82Q38 -29 21 -8Q12 3 0 0"
      fill={i===1?'#ffd751':'#ff5f33'} transform={`translate(${370+i*29} 363) scale(${.6+f+.08*sin(t*12+i)})`}/>)}
    {Array.from({length:r===3?55:r===2?18:r===1?1:n},(_,i)=>{
      const u=clamp((age-i*.016)/.87)
      const x=r===1?541:338+(i*151)%432
      const y=r===3?273+((i*37)%140):r===1?151:110+i*71%279
      return <text key={i} transform={`translate(${396+(x-396)*u} ${329+(y-329)*u-sin(PI*u)*163}) rotate(${i*83+u*360})`} fontSize={r===3?75:58} textAnchor="middle">🍿</text>
    })}
    {r===3 && age>1 && <>
      <path d="M289 280Q461 16 793 241V420H289Z" fill="#fff5bb"/>
      {Array.from({length:42},(_,i)=><circle key={i} cx={302+i*91%495} cy={268+i*113%172-100*sin(PI*(i*91%495)/495)} r={28+i%15} fill={i%2?'#ffde7e':'#fff6bb'}/>)}
      <ellipse cx="543" cy="232" rx={45+4*sin(t*8)} ry="30" fill="#ff8797" stroke={ink} strokeWidth="6"/>
      {[-1,1].map(s=><ellipse key={s} cx={543+s*17} cy="232" rx="7" ry="13" fill={ink}/>)}
    </>}
  </>
  if (mode==='cloud') return <>
    {(['mouse','pig','frog'] as const).map((name,i)=>{
      const x=387+i*155
      const hit=r===i+1
      return <g key={name} transform={`translate(${x} ${270-(hit?bounce*32:0)})`}>
        <ellipse cy="88" rx="73" ry="19" stroke={touch && tier(f)===i+1?'#ffe752':'#b4adeb'} strokeWidth="7" fill="#544579"/>
        {hit && <path d="M-27 -212L19 -215L0 -169H27L-21 -91L-7 -146H-30Z" fill="#fff151" stroke="white" strokeWidth="5"/>}
        <g transform={`scale(.72) rotate(${hit?sin(43*t)*reaction*9:0})`}>
          {hit && i===2 && Array.from({length:17},(_,j)=><circle key={j} cx={99*cos(j*2*PI/17)} cy={99*sin(j*2*PI/17)} r="36" fill="#394680" stroke={ink} strokeWidth="4"/>)}
          <Actor name={name} t={t} energy={hit?reaction:0}/>
          {hit && i===0 && <path d="M-88 -49L-98 -120L-47 -89L-32 -160L4 -99L39 -154L54 -91L98 -122L81 -44Q0 -71 -88 -49" fill="#67403e" stroke={ink} strokeWidth="5"/>}
          {hit && i===1 && Array.from({length:9},(_,j)=><circle key={j} cx={j*23-92} cy={-67-44*sin(j*PI/8)} r="23" fill="#ca76ed" stroke={ink} strokeWidth="4"/>)}
        </g>
      </g>
    })}
  </>
  if (mode==='stretch') {
    const spread=r?r/3:f
    return <>
      <g transform={`translate(428 ${263-22*reaction}) rotate(${-12*spread})`}>
        <Actor name="mouse" t={t} energy={spread}/>
        <ellipse cx="24" cy="4" rx={8+65*spread} ry={7+47*spread} fill="#91264b" stroke={ink} strokeWidth="5"/>
        <ellipse cx="26" cy={5+23*spread} rx={5+36*spread} ry={3+15*spread} fill="#ff8b9d"/>
      </g>
      <g transform={`translate(${644+(r>=2?63*k:0)} ${279-(r>=2?121*bounce:0)}) rotate(${r>=2?k*360:0}) scale(.66)`}>
        <Actor name="pig" t={t} energy={reaction}/>
      </g>
      {r>=2 && [0,1,2].map(i=><path key={i} d={`M505 ${232+i*28}q62 -31 103 0`} stroke="white" strokeWidth="7" fill="none" opacity={1-k}/>)}
      {r===3 && <g transform={`translate(${465+k*201} ${240-137*k-98*bounce}) rotate(${720*k})`}>
        <rect x="-49" y="-24" width="98" height="45" rx="19" fill="white" stroke="#e5597e" strokeWidth="9"/>
        <path d="M-21 -16V16M0 -16V16M21 -16V16M-44 0H44" stroke={ink} strokeWidth="3"/>
      </g>}
    </>
  }
  if(mode==='plant') return <>
    <ellipse cx="551" cy="342" rx="219" ry="51" fill="#a25c39" stroke={touch?'#ffe54f':'#804638'} strokeWidth="7" strokeDasharray="17 9"/>
    {!n && !r && <text x="503" y="340" fontSize="98">🌱</text>}
    {Array.from({length:r||n},(_,i)=>{
      const x=551+(i-((r||n)-1)/2)*142
      return <g key={i} transform={`translate(${x} 337) scale(${(r? .36+.55*k:.36)})`}><Tree t={t} banana={r!==3||k<.6}/></g>
    })}
    {r>=2 && Array.from({length:r===2?1:3},(_,i)=><g key={i} transform={`translate(${r===2?517:345+i*147} ${316-88*bounce-19*sin(t*7+i)})`}>
      <text fontSize="89">🐒</text>{r===3 && <text x="46" y="-48" fontSize="52">🍌</text>}
    </g>)}
  </>
  return <>
    <g transform={`translate(${537+sin(t*47)*(r===1?9:3)} 239)`}>
      <Actor name="rex" t={t} energy={reaction}/>
      {r===3 && <g transform={`translate(0 ${63-160*(1-k)})`}>
        <path d="M-62 -29H62L48 24H8L0 2L-10 24H-48Z" fill="#f06190" stroke={ink} strokeWidth="6"/>
        <text x="-48" y="11" fontSize="30">🌸</text><text x="8" y="8" fontSize="30">🌸</text>
      </g>}
    </g>
    <g opacity={r===3?1-k:1-.55*f}>
      <rect x="381" y="84" width={r===2?222:318} height="278" rx="38" fill="#98eafa77" stroke="#e6ffff" strokeWidth="11"/>
      <path d="M409 172l47 -56m-39 90l24 -31" stroke="#fff" strokeWidth="13" strokeLinecap="round"/>
      {r===2 && <path d="M568 84L527 169L573 158L517 251L545 248L489 359" stroke="white" strokeWidth="11" fill="none"/>}
    </g>
    {r===3 && <ellipse cx="541" cy="367" rx={k*189} ry="24" fill="#4ec9f4" stroke="white" strokeWidth="5"/>}
  </>
}

export function Stage(props:Props) {
  const id=useId()
  const colors=palette[props.game.mode]
  return <svg className="bonus-film" viewBox="0 0 800 420" aria-hidden>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={colors[0]}/><stop offset="1" stopColor={colors[1]}/></linearGradient></defs>
    <rect width="800" height="420" fill={`url(#${id})`}/>
    <circle cx="670" cy="63" r="97" fill="#ffffff20"/>
    <path d="M0 330Q240 270 494 341T800 319V420H0" fill="#ffffff45"/>
    <ellipse cx="544" cy="359" rx="173" ry="20" fill="#40325633"/>
    <Experiment {...props}/>
    <Glyph {...props}/>
  </svg>
}
