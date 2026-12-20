import { useEffect, useState } from 'react'
import { EXTRAS } from '../../../shared/story-extras.mjs'
import { say, stopSpeech, voiceDuration } from '../../lib/audio'
import { boing } from '../../lib/sfx'
import { Pop, World, abs, sin, timing } from '../../story/films/ReelKit'
import { SubBar } from '../ui'
import type { Secret } from './types'

/**
 * 故事屋的番外篇（隱藏彩蛋）：三幕的小短劇，每幕一句旁白。點畫面戳主角一下，他會彈起來。
 *
 * 一部一檔，放在 secrets/<故事 id>.tsx（音效、走位、那一部的戲）；名字與旁白在 shared/story-extras.mjs。
 * 加一部：EXTRAS 加一筆、secrets/ 加一個同名的檔，這裡不用改。
 */
const files = import.meta.glob<Secret>('./secrets/*.tsx', { eager: true, import: 'default' })
const SECRETS: Record<string, Secret> = Object.fromEntries(Object.keys(EXTRAS).map((id) => {
  const secret = files[`./secrets/${id}.tsx`]
  if (!secret) throw new Error('缺少番外篇的畫面：' + id)
  return [id, secret]
}))

/** 一格畫面。每幕的進度（u）照旁白長度伸縮，角色的呼吸和被戳的反應（t、bump）用實際秒數 */
export function SecretFrame({ id, t, u, bump }: { id: string; t: number; u: number; bump: number }) {
  const { night, move, Scene } = SECRETS[id]
  const { ease, arc, k } = timing(u)
  const act = ease(1, .26), end = ease(2, .26)
  const dance = abs(sin(10 * t))
  const bounce = 44 * bump
  const { dx = 0, lift = 0 } = move?.({ t, act, end, dance }) ?? {}
  // 主角站在正中間，被戳時往上彈
  const x = 405 + dx
  const y = 255 - bounce - lift
  return <svg className="anim-stage" viewBox="0 0 800 450" data-secret={id} aria-hidden="true">
    <World t={t} night={!!night} water={false} />
    <ellipse cx={x} cy="370" rx={137 - 26 * bump} ry="18" fill="#46285d30" />
    <Scene t={t} u={u} bump={bump} act={act} end={end} dance={dance} bounce={bounce} x={x} y={y} ease={ease} arc={arc} />
    <Pop x={x} y={y} k={k(2, .34)} />
  </svg>
}

export default function SecretShow({ id, back }: { id: string; back: () => void }) {
  const { title, lines } = EXTRAS[id]
  const { sounds } = SECRETS[id]
  const [time, setTime] = useState(0)
  /** 上一次戳的時間（秒）；-2 是還沒戳過 */
  const [poke, setPoke] = useState(-2)
  /** 第幾次播：按「再看一次」從頭來 */
  const [run, setRun] = useState(0)
  // 每幕至少 3.2 秒、旁白唸完再停 0.8 秒（沒音檔就照字數估），動作才不會比話先演完
  const lengths = lines.map((l) => Math.max(3.2, (voiceDuration(l) ?? l.length * .3) + .8))
  const starts = [0, lengths[0], lengths[0] + lengths[1]]
  const total = starts[2] + lengths[2]

  useEffect(() => {
    let raf = 0, last = 0
    const start = performance.now()
    const timers = starts.map((s, i) => window.setTimeout(() => { sounds[i](); say(lines[i], .85) }, s * 1000 + 100))
    // 畫面最多每 32 毫秒更新一次，最後一格一定畫到
    const tick = (now: number) => {
      const t = (now - start) / 1000
      if (now - last >= 32 || t >= total) { setTime(Math.min(total, t)); last = now }
      if (t < total) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); stopSpeech() }
  }, [id, run])

  const i = time >= starts[2] ? 2 : time >= starts[1] ? 1 : 0
  const again = () => { setPoke(-2); setTime(0); setRun((r) => r + 1) }
  return <div className="story secret-show">
    <SubBar title={'🎁 ' + title} onBack={back} backLabel="← 回去" />
    <main><button aria-label="戳戳看" onClick={() => { if (time >= total) again(); else { boing(); setPoke(time) } }}>
      <SecretFrame id={id} t={time} u={i + (time - starts[i]) / lengths[i]} bump={time >= total ? 0 : timing(time - poke).arc(0, .68)} />
    </button><p>{lines[i]}</p><button className="story-btn go" onClick={again}>🔁 再看一次</button></main>
  </div>
}
