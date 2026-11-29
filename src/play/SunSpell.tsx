import { useEffect, useRef, useState } from 'react'
import { SUN_SPELL_LINES as lines } from '../../shared/sun-spell.mjs'
import { preloadVoice, say, stopSpeech } from '../lib/audio'
import { tap } from '../lib/sfx'
import { inkBox } from './Conjure'
import { inkPath } from './conjuring'
import Strokes from './Strokes'
import { SubBar } from './ui'

type Phase = 'intro' | 'write' | 'rise' | 'day' | 'unavailable'

/** 一字番外：自己的筆跡發亮，太陽出來後才看見人馬手上的鍋。 */
export default function SunSpell({ onTraced, onBack, onTown }: {
  onTraced: (char: string, strokes: number[][], blind: boolean) => void
  onBack: () => void
  onTown?: () => void
}) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [hand, setHand] = useState<number[][]>([])
  const [flight, setFlight] = useState<{ x: number; y: number; scale: number }>()
  const pad = useRef<HTMLDivElement>(null)
  const sky = useRef<HTMLDivElement>(null)
  const submitted = useRef(false)
  const bright = phase === 'rise' || phase === 'day'
  const line = phase === 'intro' ? lines.intro : phase === 'write' ? lines.write : phase === 'day' ? lines.reveal : phase === 'unavailable' ? lines.unavailable : ''

  useEffect(() => { preloadVoice(Object.values(lines)) }, [])
  useEffect(() => { if (line) say(line, 0.85) }, [line])
  useEffect(() => {
    if (phase !== 'rise') return
    const timer = window.setTimeout(() => setPhase('day'), 960)
    return () => clearTimeout(timer)
  }, [phase])

  const done = (strokes: number[][], blind: boolean) => {
    if (submitted.current) return
    submitted.current = true
    const from = inkBox(pad.current)
    const to = sky.current?.getBoundingClientRect()
    if (from && to && to.width) {
      setFlight({ x: from.left - to.left + (from.width - to.width) / 2, y: from.top - to.top + (from.height - to.height) / 2, scale: from.width / to.width })
    }
    setHand(strokes)
    setPhase('rise')
    onTraced('日', strokes, blind)
  }

  return (
    <div className={`spell spell-sun spell-sun-${phase}`} data-sun-phase={phase}>
      <SubBar title={`☀️ ${lines.title}`} backLabel={`← ${lines.back}`} onBack={onBack} />
      <div className="spell-sun-scene">
        <div className="spell-sun-moon" aria-hidden />
        <div className="spell-sun-sky" ref={sky} aria-hidden>
          {bright && (
            <svg className="spell-sun-ink" viewBox="0 0 1024 1024"
              style={{ transformOrigin: 'center', transform: flight ? `translate(${flight.x}px, ${flight.y}px) scale(${flight.scale})` : undefined }}>
              <g className="spell-sun-rays">
                {Array.from({ length: 12 }, (_, i) => <path key={i} d="M512 95v100" transform={`rotate(${i * 30} 512 512)`} />)}
                <circle cx="512" cy="512" r="275" />
              </g>
              <g className="spell-sun-hand" transform="scale(1,-1) translate(0,-900)">
                {hand.map((stroke, i) => <path key={i} d={inkPath(stroke)} />)}
              </g>
            </svg>
          )}
        </div>
        <div className="spell-sun-track" aria-hidden />
        <div className="spell-sun-train">
          <img src="/hero/trainmachine/dash.png" alt="火車衝鋒" draggable={false} />
          <img className="spell-sun-food" src="/props/pancake.png" alt="早餐" draggable={false} />
        </div>
        <div className="spell-sun-horse">
          <img src={phase === 'day' ? '/hero/flyking/surprised.png' : '/hero/flyking/hold.png'} alt="人馬機器人" draggable={false} />
          <img className="spell-sun-pan" src="/props/pan.png" alt="平底鍋" draggable={false} />
        </div>
        {phase === 'write' && <div className="spell-sun-pad" ref={pad} data-char="日">
          <Strokes char="日" onTraced={done} onUnavailable={() => setPhase('unavailable')} />
        </div>}
      </div>
      {line && <button className="spell-sun-line" onClick={() => { tap(); say(line, 0.85) }}>{line} <span aria-hidden>🔊</span></button>}
      <div className="spell-sun-actions">
        {phase === 'intro' && <button className="spell-btn spell-go spell-sun-start" aria-label={lines.write} onClick={() => { tap(); setPhase('write') }}>✍️ 寫「日」</button>}
        {phase === 'day' && <>
          <button className="spell-btn spell-go spell-sun-retry" onClick={() => { tap(); submitted.current = false; setPhase('intro') }}>🔁 {lines.retry}</button>
          {onTown && <button className="spell-btn spell-sun-town" onClick={() => { tap(); stopSpeech(); onTown() }}>🏘️ {lines.town}</button>}
        </>}
      </div>
    </div>
  )
}
