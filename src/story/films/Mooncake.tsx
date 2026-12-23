import { useEffect, useState } from 'react'
import { loadChar } from '../../play/Strokes'
import type { StrokeData } from '../../play/building'
import { Pig, type PigMood } from '../../play/bonus/Pig'
import { Card } from '../../play/bonus/Kit'
import { clamp01 } from '../../play/bonus/motion'
import { boing, toot, twinkle } from '../../lib/sfx'
import { Cake, Turtle, Cloud, Night } from './MoonArt'
import { moonPose } from './moonMotion'
import type { Reel } from './ReelKit'

const { PI, sin, cos } = Math
type Pose = ReturnType<typeof moonPose>
const targets: Record<string, [number, number]> = {
  跑: [395, 334], 跳: [395, 334], 沙: [482, 327], 冰: [486, 329], 水: [421, 314],
  雷: [458, 115], 雪: [458, 115], 雲: [458, 115], 糖: [459, 198], 蛋: [440, 172], 豆: [434, 187],
}

function Word({ char, t }: { char: string; t: number }) {
  const [data, setData] = useState<StrokeData>()
  useEffect(() => {
    let alive = true
    loadChar(char).then(d => { if (alive) setData(d) }).catch(() => {})
    return () => { alive = false }
  }, [char])
  const [x, y] = targets[char]
  const whole = char === '水' || char === '豆'
  const k = .62
  return <g transform={`translate(0 -28) scale(${k})`} opacity={clamp01(t * 4) * clamp01((5.6-t)*2)}>
    <Card char={char} t={t*.77} data={data}
      shot={{ line: '', color: '#083672', targets: [[x/k,(y+28)/k]], groups: whole ? 'whole' : undefined }}/>
  </g>
}

function Table({ p, t }: { p: Pose; t: number }) {
  return <g transform={`translate(${549+p.chase*98} ${282-p.run*8*sin(t*17)})`} stroke="#512b45" strokeWidth="6">
    {[-1,1].map(s => <g key={s} transform={`translate(${s*92} 0) rotate(${s * p.run * sin(t*17)*44})`}>
      <rect x="-12" y="0" width="24" height="89" rx="9" fill="#873e42"/>
      {p.run > 0 && <ellipse cx="6" cy="87" rx="28" ry="12" fill="#f5434b"/>}
    </g>)}
    <rect x="-137" y="-7" width="274" height="31" rx="13" fill="#cf6937"/>
    <rect x="-142" y="-18" width="284" height="24" rx="12" fill="#ffc66a"/>
    <ellipse cy="-26" rx="102" ry="15" fill="#ddfaff" stroke="#326594"/>
  </g>
}

function Weather({ p, t }: { p: Pose; t: number }) {
  return <>
    {p.ice > 0 && <g opacity={p.ice}>
      <path d="M0 337L321 281L800 302V450H0Z" fill="#98e6ff" stroke="#f1ffff" strokeWidth="10"/>
      <path d="M138 405l95 -46m176 38l98 -48m-60 63l56 -29" stroke="#effdff" strokeWidth="9"/>
    </g>}
    {p.shock > 0 && <path d={`M450 64L371 127L412 123L${p.x} 159L370 104L338 100Z`} fill="#ffe046" stroke="#fffbad" strokeWidth="5"/>}
    {p.spout > 0 && (() => {
      // 水柱：腳邊一圈水花、頂端圓圓地頂著烏龜（不要拿一塊兩頭切平的藍板子去拉長）
      const H = 450*p.spout, w = (u: number, s: number) => (90 - 32*u)*(1 + .05*sin(9*t - 9*u + s))
      const side = (s: number) => [0,.25,.5,.75,1].map(u => `${s*w(u, s)} ${-H*u}`)
      const [a0,a1,a2,a3,a4] = side(-1), [b0,b1,b2,b3,b4] = side(1)
      return <g opacity={1-p.at(2.9,.75)} transform="translate(516 393)">
        <path d={`M${a0}C${a1} ${a2} ${a3}L${a4}C${-w(1,-1)} ${-H-78*p.spout} ${w(1,1)} ${-H-78*p.spout} ${b4}L${b3}C${b2} ${b1} ${b0}Q0 34 ${a0}Z`} fill="#41d3fa" stroke="#a1ffff" strokeWidth="10" strokeLinejoin="round"/>
        {[-34,6,38].map((x,i) => <path key={x} d={`M${x*1.2} -14Q${x+8*sin(8*t+i)} ${-H*.5} ${x*.8} ${-H*.9}`} fill="none" stroke="#a9f0ff" strokeWidth={7-i} strokeLinecap="round" strokeDasharray="70 46" strokeDashoffset={420*t+i*50}/>)}
        {[-98,-58,-18,24,64,100].map((x,i) => <circle key={x} cx={x} cy={4+7*sin(11*t+i*2)} r={(20+i%3*5)*Math.min(1, p.spout*5)} fill="#dffcff"/>)}
        {[0,1,2,3,4,5].map(i => { const u = (t*1.3+i/6)%1, s = i%2 ? 1 : -1; return <circle key={i} cx={s*(80+95*u)} cy={-150*sin(3.14*u)} r={9*(1-u)*Math.min(1, p.spout*5)} fill="#a1ffff"/> })}
      </g>
    })()}
    {p.cloud > 0 && <g transform={`translate(425 ${400-74*p.cloud}) scale(${p.cloud*1.52} ${p.cloud*.7})`}><Cloud/></g>}
    {p.fart > 0 && [0,1,2,3,4].map(i => <g key={i} opacity={p.fart*.9}
      transform={`translate(${p.x-40+sin(i*8)*62} ${p.y+113+i*32}) scale(${p.fart*(.2+i*.085)})`}><Cloud/></g>)}
  </>
}

function Treat({ p, t }: { p: Pose; t: number }) {
  const { char, at, arc } = p
  const open = p.page === 'inside' ? at(1.82,.51) : 0
  const fly = char === '豆' ? at(4.65,1.52) : 0
  const sugar = char === '糖' ? at(3.37,.97) : 0
  const baby = char === '蛋' ? at(3.6,.64) : 0
  return <>
    {p.present > 0 && <g transform={`translate(${656-248*p.present+155*fly} ${221+81*p.present-107*sin(PI*p.present)-209*fly}) rotate(${fly*720 + 12*p.tilt*sin(19*t)}) scale(${p.present*.85*(1-.3*open)})`}>
      <Cake/>
      {open > 0 && <path d="M0 -64L-19 -29L9 -13L-13 23L8 26L-4 65" stroke="#703352" strokeWidth={8*open} fill="none"/>}
    </g>}
    {char === '蛋' && open > 0 && <g transform={`translate(405 ${260-64*open-52*arc(3.6,1.1)}) scale(${open})`}>
      {baby < 1 && <path d="M0 -67C49 -67 75 52 0 52C-75 52 -49 -67 0 -67" fill="#fffde2" stroke="#583a48" strokeWidth="5"/>}
      {baby > 0 && <g transform={`scale(${baby*.65})`}><Turtle show={1} t={t} step={sin(t*20)}/></g>}
    </g>}
    {sugar > 0 && <g transform={`translate(${p.x} ${p.y}) scale(${sugar})`}>
      {Array.from({length: 12},(_,i) => <circle key={i} cx={cos(i*PI/6)*90} cy={sin(i*PI/6)*88} r="24" fill={['#fff4c4','#ff82b9','#89e8f5'][i%3]} stroke="white" strokeWidth="4"/>)}
      <text x="-33" y="15" fontSize="60">🍬</text>
    </g>}
    {(p.page === 'bean' || char === '豆' || char === '糖') && [0,1,2,3,4].map(i => {
      const k = at((p.page === 'bean' ? .84 : 2) + i*.2, 1.27)
      return k < 1 && k > 0 && <g key={i} transform={`translate(${419 - k*172} ${295 - sin(PI*k)*144}) rotate(${460*k})`}>
        {char === '糖' ? <text fontSize="42">🍬</text> : <path d="M-12 -12Q-24 17 6 16Q26 12 9 -2Q-2 1 -1 -10Z" fill="#ae453c" stroke="#642e3e" strokeWidth="4"/>}
      </g>
    })}
  </>
}

/** 小豬每一頁的臉，跟著唸的那句走；沒列到的就是平常的笑臉。頁尾的臉要接得上下一頁開頭 */
function pigMood(page: string, char: string, t: number, p: Pose): PigMood | undefined {
  if (p.shock > 0) return 'gasp'
  if (p.fart > .15) return 'ouch'
  switch (page) {
    case 'moon': return t > 2.2 ? 'sad' : undefined
    case 'plate': return t < .9 ? 'sad' : t < 4 ? 'grin' : undefined
    case 'toes': return t > 2 ? 'gasp' : undefined
    case 'chase': return char === '跳' && t > 4.15 && t < 6.2 ? 'ouch' : undefined
    case 'eyes': return t < 1.7 ? 'gasp' : 'sad'
    case 'hello': return t < .8 ? 'sad' : t < 2 ? 'gasp' : t < 4.6 ? 'grin' : undefined
    case 'home': return t > 1.3 ? 'sad' : undefined
    case 'bed': return (char === '冰' && t > 2 && t < 5.4) || (char === '水' && t > 2.6 && t < 6) ? 'grin'
      : t < 1.8 || char !== '水' ? 'sad' : undefined
    case 'spout': return t > 1.3 ? 'gasp' : undefined
    case 'bean': return t < .9 ? 'sad' : undefined
    case 'fall': return 'gasp'
    case 'sky': return char === '雲' && t > 4 ? 'grin' : 'gasp'
    case 'together': return 'grin'
    case 'gift': return t > 1.6 && t < 4.6 ? 'grin' : undefined
    case 'listen': return t > .8 && t < 4.6 ? 'bliss' : undefined
    case 'inside': return char === '蛋' && t > 3.6 ? (t < 4.7 ? 'gasp' : 'bliss') : t > 4.2 ? 'grin' : undefined
  }
}

/** 小龜難過的時候：回不了家、往下掉；有水了、上冰玩、被接到就笑 */
const turtleSad = (page: string, char: string, t: number) => page === 'eyes' || page === 'home' || page === 'fall'
  || (page === 'bed' && !(char === '水' && t > 2.2) && !(char === '冰' && t > 2 && t < 5.4))
  || (page === 'sky' && !(char === '雲' && t > 4))

export function MoonFrame({ beat, t, age = 10, hits = 0 }: { beat: string; t: number; age?: number; hits?: number }) {
  const p = moonPose(beat,t)
  const { page, char, at, arc, span } = p
  const bump = char === '跳' ? span(4.15,6.6,.28) : 0
  const gasp = p.fart > 0 || p.shock > 0 || p.sand > 0 || page === 'eyes' || page === 'toes' || page === 'fall' || page === 'spout'
  const showFeet = page === 'toes' ? p.feet : 1
  const wobble = p.run * sin(t*18) + p.glide
  const nod = page === 'moon' ? 8*span(2.3,4.6)*sin(t*7) : page === 'eyes' ? 12*span(.7,4.9) :
    page === 'plate' ? -8*arc(.4,2.6) : page === 'spout' ? -11*arc(1.4,3.7) :
    page === 'hello' ? 7*arc(1.1,3.7) : page === 'home' ? -6*arc(1.3,2.6) : 0
  const zoom = page === 'eyes' || page === 'listen' ? .31 * span(.1,5.65,.98) : page === 'hello' ? .16*arc(0,5.6) : 0
  const pop = clamp01(age / .78)
  const fireworks = page === 'inside' ? clamp01((t-5.38)/1.52) : 0
  return <>
    <g transform={`translate(400 225) scale(${1+zoom}) translate(${-400 - 116*zoom} ${-225 - 151*zoom})`}>
      <Night p={p} t={t}/>
      {p.kitchen && <Table p={p} t={t}/>}
      {p.mother > 0 && <g transform={`translate(${701 - 59*p.hug} ${197 + 110*(1-p.mother) + sin(4*t)*5}) scale(${p.mother*(p.last ? .83 : .65)})`}>
        <Turtle mom t={t} show={1} step={sin(t*6)}/>
      </g>}
      <Weather p={p} t={t}/>
      <ellipse cx={p.x} cy="375" rx="100" ry="14" opacity={.23*(1-p.up)} fill="#352039"/>
      <g transform={`translate(${p.x} ${p.y}) rotate(${nod + p.tilt*27 + wobble*9 + 12*p.leap + p.fart*12}) scale(${1+.21*p.swallow} 1)`}>
        <Pig t={t} char="" tapAge={age} hits={hits} acting={{ lift: p.lift, stride: p.stride, look: 6, gasp, mood: pigMood(page, char, t, p) }}/>
        {bump > 0 && <ellipse cy="-108" rx="29" ry={bump*28} fill="#ff858e" stroke="#712738" strokeWidth="5"/>}
        {p.shock > 0 && <path d="M-45 -87L-57 -157L-20 -121L-12 -180L14 -130L49 -161L42 -89Z" fill="#48233d" stroke="#ffcb45" strokeWidth="4"/>}
      </g>
      {p.sand > 0 && <g transform={`translate(0 ${(1-p.sand)*253})`}>
        <path d="M0 311Q236 62 454 307Q567 350 800 310V450H0Z" fill="#f9cb72" stroke="#ffe49a" strokeWidth="10"/>
        <ellipse cx="247" cy="265" rx={39+4*sin(t*12)} ry="24" fill="#ff8490" stroke="#632542" strokeWidth="5"/>
        {[234,260].map(x => <ellipse key={x} cx={x} cy="265" rx="6" ry="11" fill="#633146"/>)}
        {Array.from({length: 21},(_,i) => <circle key={i} cx={34*i} cy={340+38*sin(i*25)} r={3+i%4} fill="#d69b5a"/>)}
      </g>}
      {page !== 'moon' && <g transform={`translate(${p.tx} ${p.ty + 3*sin(t*6)}) scale(${(p.kitchen ? .8 : .89)*(page === 'plate' ? at(.3,1.1) : 1)}) rotate(${wobble*8 + p.spout*420 + (page === 'inside' ? 5*sin(t*9) : 0)})`}>
        {page === 'plate' || !showFeet ? <Cake/> : <Turtle t={t} show={p.reveal} feet={p.feet} step={p.stride + p.feet*.25*sin(t*9) + p.wet*sin(t*8)}
          sad={turtleSad(page, char, t)}/>}
        {page === 'eyes' && [0,1].map(i => <text key={i} x={49+i*23} y={-70-i*32+sin(t*5)*10} fontSize="50" fill="#fffcc5">?</text>)}
      </g>}
      {(page === 'together' || (page === 'inside' && t > 5)) && [0,1,2].map(i =>
        <text key={i} x={363+105*i} y={164+sin(t*4+i)*21} fontSize="42">💗</text>)}
      {p.snow > 0 && <>
        {[p.x,p.tx].map((x,i) => <g key={i} transform={`translate(${x} ${i?p.ty:p.y}) scale(${p.snow*(i ? .74 : 1)})`}>
          <circle cy="53" r="83" fill="#d9f6ff"/><circle cy="-36" r="81" fill="white"/>
          {[-29,29].map(a => <circle key={a} cx={a} cy="-49" r="10" fill="#352342"/>)}
          <ellipse cy="-16" rx="29" ry="17" fill={i?'#7bdb65':'#ff7b9a'}/>
        </g>)}
        {Array.from({length: 44},(_,i) => <circle key={i} cx={i*107%800} cy={(t*160+i*53)%450} r="6" fill="white"/>)}
      </>}
      {page === 'moon' && <g opacity={span(2.45,4.65)} transform={`translate(${p.x} ${p.y+68})`}>
        {[-1,1].map(s => <path key={s} transform={`scale(${s} 1) translate(${8*sin(t*21)} 0)`}
          d="M63 -13q13 12 0 25M77 -21q24 19 0 42" fill="none" stroke="#ffde68" strokeWidth="7" strokeLinecap="round"/>)}
      </g>}
      <Treat p={p} t={t}/>
    </g>
    {char && <Word key={char} char={char} t={t}/>}
    {[pop,fireworks].map((k,j) => k > 0 && k < 1 && <g key={j}>
      {Array.from({length: 10},(_,i) => {
        const angle = i*PI/5
        const r = 43 + 129*k
        return <text key={i} textAnchor="middle" fontSize={40*sin(PI*k)} x={(j ? 545 : p.x)+cos(angle)*r} y={(j ? 211 : p.y-50)+sin(angle)*r}>
          {j ? '✨' : hits%3 === 0 ? '🥮' : '⭐'}
        </text>
      })}
    </g>)}
    {page === 'moon' && !hits && t > 2.4 && t < 5 && <text x="297" y={284+sin(8*t)*9} fontSize="65">👆</text>}
  </>
}

export default function Mooncake({ beat, time, duration }: { beat: string; time: number; duration: number }) {
  const [tap, setTap] = useState({ at: -10, hits: 0 })
  const age = time - tap.at
  const poke = () => {
    if (age < .22) return
    const hits = tap.hits + 1
    setTap({ at: time, hits })
    if (hits % 3 === 0) toot()
    else if (hits % 2) boing()
    else twinkle(2, 4)
  }
  return <button className="bonus-tap" style={{width:'100%', height:'100%'}} onClick={poke} aria-label="點點小豬">
    <svg className="anim-stage" viewBox="0 0 800 450" data-ready="" aria-label={`${beat} 的動畫`} aria-hidden="true">
      <MoonFrame beat={beat} t={Math.min(time, duration)} age={age} hits={tap.hits}/>
    </svg>
  </button>
}

// 比 StoryReel 早做：部件卡、點畫面的反應、時間停在最後一格都是自己的，所以自備播放器
export const reels: Reel[] = [{ id: 'mooncake', Player: Mooncake }]
