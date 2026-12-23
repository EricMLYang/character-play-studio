import type { ReactNode } from 'react'
import type { Shot } from '../../../shared/bonuses.mjs'
import type { StageProps, Show } from './types'
import type { StrokeData } from '../building'
import { flight, strokeGroup } from './motion'

const { sin, cos, PI } = Math
const cocoa = '#50253a'
const ink = '#00698b'

export function Card({ char, shot, t, data }: { char: string; shot: Shot; t: number; data?: StrokeData }) {
  const part = (i: number) => strokeGroup(shot, i, data?.radStrokes ?? [])
  const strokes = (group: number) => data?.strokes.map((d, i) => part(i) === group ? <path key={i} d={d}/> : null)
  const matrix = 'scale(.222 -.222) translate(-512 -385)'
  const from = [162, 207]
  const color = shot.color ?? ink
  return <>
    <rect x="33" y="78" width="258" height="270" rx="36" fill="#bd6a3e"/>
    <rect x="33" y="68" width="258" height="270" rx="36" fill="#fffbea" stroke="#fff" strokeWidth="8"/>
    <path d="M162 72V334 M38 203H286" stroke="#edcda1" strokeWidth="2" strokeDasharray="8 9"/>
    <g transform={`translate(162 207) ${matrix}`} fill={cocoa}>{strokes(-1)}</g>
    {!data && <text x="162" y="275" textAnchor="middle" fontSize="190" fill={ink}>{char}</text>}
    {shot.targets.map(([x, y], i) => {
      const k = flight(t, i)
      const px = from[0] + (x - from[0]) * k
      // 落點越高，拋物線越平，避免上方部件（如「早」的日）飛出畫面。
      const arc = Math.min(91, Math.max(18, (y - 80) * .72))
      const py = from[1] + (y - from[1]) * k - arc * sin(PI * k)
      return <g key={i}>
        <g transform={`translate(162 207) ${matrix}`} fill={color} opacity=".21">{strokes(i)}</g>
        <g transform={`translate(${px} ${py}) rotate(${k * 8 * sin(13 * t)}) scale(${1 - k * .33})`}>
          <g transform={matrix} fill={color} stroke={k ? '#fff' : 'none'} strokeWidth="24" paintOrder="stroke">{strokes(i)}</g>
        </g>
      </g>
    })}
  </>
}

export function Eyes({ blink, look, lift, small = false, cold = false, hide = false }: {
  /** hide：只留腮紅，眼睛自己畫 */
  blink: boolean; look: number; lift: number; small?: boolean; cold?: boolean; hide?: boolean
}) {
  return <>
        {[-1, 1].map(s => <g key={s} transform={`translate(${s * 44} 3)`}>
          <ellipse cx={s * 17} cy="24" rx="19" ry="9" stroke="none" fill="#ff8e82" opacity=".77"/>
          {hide ? null : blink ? <path d="M-14 4 Q0 -14 14 4" fill="none" strokeWidth="8"/> :
            <g transform={`translate(${look} ${lift * -8})`}>
              <ellipse rx="11" ry={cold ? 11 : 16} fill={cocoa}/>
              <circle cx="-3" cy="-6" r="4.7" fill="white" stroke="none"/>
            </g>}
          {!small && <path d={`M-12 -24 Q0 ${-34 - 7 * lift} 12 -26`} fill="none"/>}
        </g>)}
  </>
}

export function Arms({ t, lift, fill = '#fff0bb' }: { t: number; lift: number; fill?: string }) {
  return <>
        {[-1, 1].map(s => <g key={s} transform={`translate(${s * 90} 20) scale(${s} 1) rotate(${18 - 87 * lift + sin(t * 8) * 9})`}>
          <path d="M0 0 Q26 13 42 -5" strokeWidth="8" fill="none"/>
          <circle cx="43" cy="-5" r="13" fill={fill}/>
        </g>)}
  </>
}

export function Burst({ k, hits, icon }: { k: number; hits: number; icon: string }) {
  const pulse = sin(PI * k)
  return <>
      {k > 0 && k < 1 && Array.from({length: 4 + Math.min(hits, 3)}, (_, i) => {
        const angle = PI * (.08 + .84 * i / (3 + Math.min(hits, 3)))
        const x = 545 + cos(angle) * (105 + 85 * k)
        const y = 231 - sin(angle) * 135 - 56 * pulse + k * k * 145
        return <text key={i} transform={`translate(${x} ${y}) rotate(${(i%2 ? -1 : 1)*k*90})`} textAnchor="middle" fill="white" fontWeight="bold" fontSize={44 * Math.min(1, 4 * pulse)}>{icon}</text>
      })}
  </>
}

export function Camera({ zoom, children, shake = 0 }: { zoom: number; children: ReactNode; shake?: number }) {
  return <g transform={`translate(${544 + shake} 230) scale(${zoom}) translate(-544 -230)`}>{children}</g>
}

// 播放器和逐格總覽共用同一張畫面，字的部件最後畫，不會被道具蓋住。
export function Frame({ Stage, shot, data, ...props }: StageProps & { Stage: Show['Stage']; shot: Shot; data?: StrokeData }) {
  const { char, t, hits } = props
  return <svg viewBox="0 0 800 450" aria-hidden="true" className="bonus-film">
    <Stage {...props}/>
    <Card char={char} shot={shot} t={t} data={data}/>
    {/* 指尖停在角色下緣：再高就戳在臉上（貓趴著，臉最低） */}
    {t < 1.4 && !hits && <text x="613" y={374 + 9 * sin(11*t)} fontSize="65">👆</text>}
  </svg>
}
