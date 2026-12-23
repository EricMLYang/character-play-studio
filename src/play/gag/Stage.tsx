import { useEffect, useId, useState } from 'react'
import type { Experiment } from '../../../shared/gags.mjs'
import { achoo, boing, bonk, crack, drum, hic, plop, poof, rumble, slide, splash, toot, whoosh } from '../../lib/sfx'
import { Actor } from './Actor'
import { sketches } from './Sketches'
import { loadChar } from '../Strokes'
import type { StrokeData } from '../building'
import { clamp, tier, type Mode, type Touch } from './gesture'

const { sin, cos, PI } = Math
const ink = '#352850'
const palette = {
  hold:['#3c3e94','#c2b5fc'],tap:['#ff9170','#ffe7a9'],cloud:['#5460a0','#c7cefb'],
  stretch:['#4aaac9','#e4fcf6'],plant:['#59cbb0','#eaffac'],rub:['#5396d8','#d7ffff'],
}
export function sound({char,mode}: Experiment, result: number) {
  if (sketches[char]) return sketches[char].sounds[result-1]()
  if (char==='問') return [hic,slide,toot][result-1]()
  if (char==='蛋') return [plop,crack,boing][result-1]()
  if (char==='雪') return [plop,bonk,whoosh][result-1]()
  const sounds = {hold:[toot,toot,toot],tap:[plop,boing,poof],cloud:[crack,rumble,bonk],
    stretch:[hic,whoosh,achoo],plant:[plop,slide,boing],rub:[drum,crack,splash]}
  sounds[mode][result-1]()
}

export function Cover({game:{mode,char}}: {game:Experiment}) {
  const prop = sketches[char]?.icon ?? (char==='問'?'🚪':char==='蛋'?'🥚':char==='雪'?'⛄':null)
  return <svg viewBox="-135 -145 270 270" aria-hidden="true">
    {mode==='plant' ? <g transform="translate(0 91) scale(.9)"><Tree t={0} banana/></g> :
      <Actor name={sketches[char]?.actor ?? (char==='問'?'mouse':char==='蛋'?'rex':char==='雪'?'pig':mode==='tap'?'pig':mode==='cloud'?'frog':mode==='stretch'?'mouse':'rex')} t={1.3}/>}
    {char==='冰' && <rect x="-103" y="-101" width="206" height="208" rx="32" stroke="#4c9ded" fill="#90e8ff66" strokeWidth="9"/>}
    <text x="46" y="-53" fontSize="76">{prop ?? ({hold:'💨',tap:'🍿',cloud:'⚡',stretch:'📣',plant:'🐵',rub:'❄️'})[mode]}</text>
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

export type Props = { game:Experiment; t:number; age:number; f:number; touch?:Touch; n:number; result:number }

// 把部件中心移到指尖，雷的雨字頭則固定在角色上方。
const dragTransform:Record<string,string>={
  吃:'translate(65 0) scale(.24 -.24) translate(-512 -385)',
  聞:'translate(0 -20) scale(.185 -.185) translate(-512 -385)',
  問:'translate(0 -32) scale(.29 -.29) translate(-512 -385)',
  雷:'translate(0 36) scale(.17 -.17) translate(-512 -385)',
}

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
  const dy = dragging ? (mode==='cloud' && char!=='雷'?Math.max(60,Math.min(325,touch.pos.y)):mode==='cloud'?92:touch.pos.y)-181 : 0
  return <>
    <rect x="31" y="67" width="242" height="242" rx="33" fill="#53367966"/>
    <rect x="31" y="59" width="242" height="242" rx="33" fill="#fffcef" stroke="white" strokeWidth="7"/>
    <path d="M36 180H268 M152 65V295" stroke="#e6cfb5" strokeDasharray="7 7" strokeWidth="2"/>
    <g transform="translate(152 181)">
      {data ? data.strokes.map((d,i)=>{
        const part = char==='哭' ? i<6 : data.radStrokes?.includes(i) ?? true
        const k = mode==='stretch' && part ? 1+2*f : 1
        return <g key={i} transform={`translate(${mode==='stretch' && part ? f*169 : 0} 0) scale(${k} 1)`}>
          <path transform="scale(.204 -.204) translate(-512 -385)" d={d} fill={part ? mode==='tap'?'#e34024':'#066b92':ink}
            opacity={dragging && part && mode==='cloud' ? .19 : 1}/>
        </g>
      }):<text y="62" textAnchor="middle" fontSize="175" fill={ink}>{letter}</text>}
    </g>
    {dragging && <g transform={`translate(${152+dx} ${181+dy})`}>
      {mode==='plant' ? <text y="42" textAnchor="middle" fontSize="130" fill="#256943" stroke="white" strokeWidth="4" paintOrder="stroke">木</text> :
        data?.radStrokes?.map(i=><path key={i} d={data.strokes[i]} transform={dragTransform[char]}
          stroke="white" strokeWidth="32" paintOrder="stroke" fill="#185098"/>)}
    </g>}
    {mode!=='cloud' && [0,1,2].map(i=><rect key={i} x={42+i*76} y="338" width="66" height="25" rx="12"
      fill={i<(result || (mode==='plant'?n:touch || n?tier(f):0))?'#ffcf3f':'#ffffff85'} stroke="white" strokeWidth="3"/>)}
    {/* 點：手指停在字卡右下角，不蓋到字；按住：指尖停在下巴以下，不蓋到臉 */}
    {!touch && !result && !n && <text x={mode==='rub'?510:mode==='hold'?511:mode==='tap'?204:95} y={mode==='rub'?280:mode==='hold'?348:mode==='tap'?322:243}
      transform={`translate(${mode==='tap'||mode==='hold'?0:(mode==='rub'?86:61)*sin(t*4)} ${9*cos(t*7)})`} fontSize="61">👆</text>}
  </>
}

function Experiment(props: Props) {
  const Scene = sketches[props.game.char]?.scene
  if (Scene) return <Scene {...props}/>
  if (props.game.char==='問') return <Doors {...props}/>
  if (props.game.char==='蛋') return <Hatch {...props}/>
  if (props.game.char==='雪') return <Snow {...props}/>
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
        <Actor name="rex" t={t} energy={f || reaction} mood={r===1&&age>.25?'gasp':undefined}/>
      </g>
    </>
  }
  if (mode==='tap') return <>
    <g transform={`translate(543 ${243 - 43*reaction + 14*f}) rotate(${sin(23*t)*f*10})`}><Actor name="pig" t={t} energy={reaction||f} mood={r===2&&age>.5?'grin':r===3&&age>.3?'gasp':r===1&&age>.7?'smile':undefined}/></g>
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
          <Actor name={name} t={t} energy={hit?reaction:0} mood={r===2?hit?age<.9?'gasp':'grin':undefined:r&&!hit?'grin':undefined}/>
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
        <Actor name="pig" t={t} energy={reaction} mood={r>=2?'ouch':r?'grin':undefined}/>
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
      <image href="/props/monkey.png" x="-10" y="-86" width="112" height="112"/>{r===3 && <text x="46" y="-48" fontSize="52">🍌</text>}
    </g>)}
  </>
  return <>
    <g transform={`translate(${537+sin(t*47)*(r===1?9:3)} 239)`}>
      <Actor name="rex" t={t} energy={reaction} mood={r===1||f>.2&&!r?'cold':r===2?'gasp':undefined}/>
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
  const colors=sketches[props.game.char]?.colors ?? (props.game.char==='蛋'?['#ffb83e','#fff5bb']:props.game.char==='問'?['#45a398','#d8f8cf']:palette[props.game.mode])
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

function Doors({result:r,age,t,touch,f}:Props) {
  const open=clamp(age/.32)
  const pop=clamp((age-.16)/.42)
  return <>{(['mouse','frog','pig'] as const).map((name,i)=>{
    const hit=i+1===r
    const color=['#f45563','#ffd447','#399aed'][i]
    const lit=touch && touch.pos.x>305 && tier(f)===i+1
    return <g key={name} transform={`translate(${387+i*155} 247)`}>
      <rect x="-69" y="-123" width="138" height="221" rx="19" fill="#352846" stroke={lit?'#ffff68':'#fff7dd'} strokeWidth={lit?12:7}/>
      <g transform={`translate(-63 0) scale(${hit?1-.96*open:1} 1)`}>
        <rect y="-116" width="126" height="208" rx="13" fill={color}/>
        <path d="M13 73V-99H113V73Z" stroke="white" strokeOpacity=".5" strokeWidth="5" fill="none"/>
        <circle cx="98" cy="17" r="10" fill="#fffad5" stroke={ink} strokeWidth="4"/>
        <text x="62" y="-17" fill={ink} textAnchor="middle" fontWeight="bold" fontSize="68">?</text>
      </g>
      {hit && <>
        <g transform={`translate(0 ${15-20*Math.sin(pop*PI)+5*sin(9*t)}) rotate(${i===1?180*pop:i===2?28*pop:0}) scale(${.71*pop})`}>
          <Actor name={name} t={t} energy={.7} mood={i===2?'grin':undefined}/>
          {i===2 && <g stroke={ink} strokeWidth="6" fill="#ffb9ad">
            <path d="M0 97C-134 124 -111 -35 0 6C111 -35 134 124 0 97Z"/>
            <path d="M0 20q26 -41 33 -9t-19 2q-6 -20 30 -35" strokeLinecap="round" fill="none"/>
          </g>}
        </g>
        {[0,1,2].map(j=>{
          const u=Math.max(0,age-.45-j*.28)%1.45/1.45
          return <text key={j} fontSize="53" opacity={u?1-u:0} textAnchor="middle"
            transform={`translate(${32*sin(u*8+j)} ${-35-u*156}) scale(${.7+u})`}>{['🫧','🎵','💨'][i]}</text>
        })}
      </>}
    </g>
  })}</>
}

function Hatch({result:r,age,t,n}:Props) {
  const p=r?clamp(age/.55):0
  const jump=sin(PI*p)
  const crackLine='M-122 0l44 24 38 -43 46 36 37 -40 38 43 41 -20'
  return <g transform={`translate(540 228) rotate(${n?sin(t*46)*n*2:0})`}>
    <ellipse cy="121" rx="180" ry="42" fill="#bd7843" stroke="#7c4226" strokeWidth="8"/>
    {r===1 && <g transform={`translate(0 ${37-141*p}) scale(${p})`}>
      {[-1,1].map(i=><path key={i} d={`M0 0l${i*36} -62`} stroke={ink} strokeWidth="7" strokeLinecap="round"/>)}
      {[3,2,1,0].map(i=><circle key={i} cy={i*40} cx={i*9*sin(t*6+i)} r={i?39:53} fill={i%2?'#cede53':'#8ad75b'} stroke={ink} strokeWidth="6"/>)}
      <path d="M-20 -13v8M20 -13v8M-15 12q15 23 30 0" stroke={ink} strokeWidth="8" fill="none" strokeLinecap="round"/>
    </g>}
    {r>=2 && <g transform={`translate(0 ${39-56*p-jump*64}) scale(${p})`}><Actor name={r===2?'rex':'pig'} t={t} energy={jump} mood={r===3&&age>.6?'grin':undefined}/></g>}
    <g fill="#fffcdf" stroke={ink} strokeWidth="7" strokeLinejoin="round">
      <g transform={`translate(${r===2?0:161*p} ${r===2?-85*p-49*jump:90*p-143*jump}) rotate(${r===2?-9*p:111*p}) scale(${1-.48*p})`}>
        <path d={crackLine+'C114 -208 -114 -208 -122 0Z'}/>
        <ellipse cx="-44" cy="-66" rx="21" ry="29" fill="#ff9d73" stroke="none"/>
        <circle cx="43" cy="-89" r="18" fill="#5acaba" stroke="none"/>
      </g>
      <g transform={`translate(0 ${(r===3?38:72)*p}) scale(${1-.34*p} ${1-.57*p})`}>
        <path d={crackLine+'C143 158 -143 158 -122 0Z'}/>
        <path d="M-85 47Q0 99 85 47" fill="none" stroke="#5acaba" strokeWidth="18"/>
      </g>
      {!r && <path d={crackLine} stroke="#fffcdf" strokeWidth={n?0:10} fill="none" opacity={n?0:1}/>}
    </g>
  </g>
}

function Snow({result:r,age,t,f,touch}:Props) {
  const p=r?clamp(age/.83):0
  const x=touch?Math.max(391,Math.min(687,touch.pos.x)):391
  const roll=r===3?p:0
  return <>
    <path d="M284 357Q432 307 800 338V420H284Z" fill="#fcffff"/>
    {Array.from({length:23},(_,i)=><circle key={i} cx={311+i*161%470} cy={(i*71+t*56)%365} r={3+i%6} fill="white"/>)}
    <g transform={`translate(${577+roll*15} ${233-93*roll+(r===2?41*p:0)}) rotate(${r===2?87*p:roll*360})`}>
      <Actor name="pig" t={t} energy={p} mood={p<.4?undefined:r===1?'gasp':r===2?'ouch':r===3?'grin':undefined}/>
    </g>
    <g transform={`translate(${r?391+p*(r===1?186:r===2?62:201)+roll*12*sin(t*11):x} ${r?301-p*(r===1?71:r===2?19:28)-104*sin(p*PI):307-46*f}) scale(${r?1+p*(r===1?0:r===2?1:2.45):1+2*f})`}>
      <circle r="32" fill="#d5efff" stroke="#689cca" strokeWidth="2"/>
      <circle cx="-3" cy="-4" r="28" fill="white"/>
      {r===3 && p>.8 && <>
        <path d="M-22 -23Q0 -16 22 -23" stroke="#e94857" strokeWidth="7" strokeLinecap="round" fill="none"/>
        {[-10,3,16].map(y=><circle key={y} cy={y} r="3" fill={ink}/>)}
      </>}
    </g>
  </>
}
