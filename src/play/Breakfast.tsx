import { useEffect, useState } from 'react'
import { BREAKFAST, breakfastLines } from '../../shared/breakfast.mjs'
import AnimPlayer from '../anim/AnimPlayer'
import { preloadVoice, say, stopSpeech } from '../lib/audio'
import { cheer, tap } from '../lib/sfx'
import { BREAKFAST_SCENES } from './breakfastScenes'
import { Confetti, SubBar } from './ui'

type Beat = keyof typeof BREAKFAST_SCENES
const LINES = { order: BREAKFAST.order, fire: BREAKFAST.fire, ice: BREAKFAST.ice }

// 火、冰都讓早餐店演一段；這一輪只探索字義，沒有答錯或複習紀錄。
export default function Breakfast({ onBack }: { onBack: () => void }) {
  const [beat, setBeat] = useState<Beat>('order')
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [triedFire, setTriedFire] = useState(false)
  const done = beat === 'ice' && !playing
  const choose = beat === 'order' || (beat === 'fire' && !playing)
  const replay = () => say(beat === 'fire' && !playing ? BREAKFAST.retry : LINES[beat], 0.8)

  useEffect(() => {
    preloadVoice(breakfastLines())
    return stopSpeech
  }, [])

  const play = (next: Beat) => {
    tap()
    stopSpeech()
    setTime(0)
    setBeat(next)
    setPlaying(true)
    if (next === 'fire') setTriedFire(true)
    if (next === 'order') setTriedFire(false)
  }
  const ended = () => {
    setPlaying(false)
    if (beat === 'ice') cheer()
  }

  return (
    <div className="breakfast">
      <SubBar title="🥞 怪獸早餐店" onBack={onBack} backLabel="← 返回" />
      <div className="breakfast-main">
        <div className="breakfast-frame">
          <div className="breakfast-stage" role="img" aria-label="人馬機器人、火車和大怪獸在早餐店">
            <AnimPlayer key={beat} clip={BREAKFAST_SCENES[beat]} t={time} playing={playing} onTime={setTime} onEnd={ended} />
          </div>
        </div>
        <div className="breakfast-controls">
          <button className="breakfast-speech" onClick={replay} aria-label="再聽一次">
            <span aria-hidden>🔊</span> {choose ? '我要吃…' : LINES[beat]}
          </button>
          {beat !== 'ice' && (
            <div className="breakfast-choices">
              <button className="breakfast-card" disabled={!choose || triedFire} onClick={() => play('fire')}>火</button>
              <button className="breakfast-card" disabled={!choose} onClick={() => play('ice')}>冰</button>
            </div>
          )}
          {done && (
            <>
              <Confetti />
              <div className="game-actions">
                <button className="nav-btn primary" onClick={() => play('order')}>🔁 再玩一次</button>
                <button className="nav-btn" onClick={onBack}>← 返回</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
