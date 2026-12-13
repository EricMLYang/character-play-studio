import { useEffect, useRef, useState } from 'react'
import { say, stopSpeech, voiceDuration } from '../../lib/audio'
import { snap, toot, twinkle, whoosh } from '../../lib/sfx'
import { litIndex } from '../stories'
import { loadChar } from '../Strokes'
import type { StrokeData } from '../building'
import { Frame } from './Kit'
import { canTap, endAfterTap, lengthOfAct } from './motion'
import type { Cue, Edition } from './types'
import '../styles/bonus.css'

export default function BonusShow({ edition, char, onFinish }: { edition: Edition; char: string; onFinish: () => void }) {
  const { Stage, shots, sounds } = edition
  const [data, setData] = useState<StrokeData>()
  useEffect(() => {
    let live = true
    loadChar(char).then(d => { if (live) setData(d) }).catch(() => {})
    return () => { live = false }
  }, [char])
  const shot = shots[char]
  const line = shot.line
  const [seconds] = useState(() => voiceDuration(line) ?? .27 * line.length)
  const duration = lengthOfAct(seconds, shot.duration)
  const [t, setT] = useState(0)
  const taps = useRef({ at: -10, hits: 0 })
  const finish = useRef(onFinish)
  finish.current = onFinish
  useEffect(() => {
    const start = performance.now()
    let frame = 0, last = -1
    const cues: Cue[] = [[.75, whoosh], ...sounds(char), [3.34, snap]]
    say(line, .85)
    const tick = (now: number) => {
      const time = (now - start) / 1000
      if (time >= endAfterTap(duration, taps.current.at)) { finish.current(); return }
      for (const [at, play] of cues) if (at > last && time >= at && time - at < .3) play()
      last = time
      setT(time)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); stopSpeech() }
  }, [char, line, duration, sounds])
  const poke = () => {
    if (!canTap(t, taps.current.at, duration)) return
    const hits = taps.current.hits + 1
    taps.current = { at: t, hits }
    if (edition.onTap) edition.onTap(hits)
    else if (hits % 3 === 0) toot()
    else twinkle(hits % 5, 5)
  }
  const lit = litIndex(line, t, seconds)
  return <div className="story-page">
    <div className="story-frame">
      <button className="story-stage bonus-tap" onClick={poke} aria-label={edition.tap}>
        <Frame Stage={Stage} shot={shot} data={data} char={char} t={t} tapAge={t - taps.current.at} hits={taps.current.hits}/>
      </button>
    </div>
    <div className="story-panel">
      <p className="story-line">{[...line].map((c, i) => <span className={'story-char' + (i === lit ? ' lit' : '')} key={i}>{c}</span>)}</p>
      <button className="story-btn" onClick={onFinish} aria-label="接著演">▶</button>
    </div>
  </div>
}
