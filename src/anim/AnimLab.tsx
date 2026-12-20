import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { loadAllClips } from './clips'
import { loadScenes } from '../story/scenes'
import { loadNameScene } from '../names/scenes'
import type { Clip } from './clip'
import AnimPlayer, { type Art } from './AnimPlayer'
import BattleLab from '../play/battle/Lab'
import '../play/play.css'

/**
 * /anim：動畫取代影片的原型試播頁。
 * 網址可帶 ?char=果&t=3.2 直接定格在某一秒（截圖驗證用）；加 &v=old 看重做前的舊版（有留舊版的字才有）。
 * 故事屋的戲也在這裡看：?story=cold 列出那本故事的每一段（src/story/scenes/cold.ts），&char=<戲的編號> 選其中一段。
 * 主角館的動畫：?name=dino 看那個名字的那一支（src/names/scenes/dino.ts），試播頁用名字的 id 當它的名字。
 * 另外掛一個 window.__animSeek(t)：npm run anim:shot 在同一頁連續換秒數截圖，不必每格重新載入。
 * 英雄對戰的出招：?battle=frostlion:skyshot（src/play/battle/Lab.tsx，定格用 window.__battleSeek）。
 * 只有這個試播頁有（孩子端與 iPad 版都不打包 AnimLab）。
 */
/**
 * 舊版劇本（src/anim/clips-old/<字>.ts）：重做過的字留一份舊的，?v=old 時換成舊版，給爸爸新舊對照、給小孩盲看。
 * 只有試播頁會載入：孩子端、iPad 版不打包 AnimLab，anim:check 也只看 src/anim/clips/。
 */
const OLD = import.meta.glob<{ default: Clip }>('./clips-old/*.ts')

async function loadOldClips(): Promise<Map<string, Clip>> {
  const all = await Promise.all(Object.values(OLD).map((load) => load().then((m) => m.default)))
  return new Map(all.map((c) => [c.char, c]))
}

export default function AnimLab() {
  // 英雄對戰的舞台（?battle=我方:對手）有自己的試播頁：src/play/battle/Lab.tsx
  if (new URLSearchParams(location.search).has('battle')) return <BattleLab />
  return <ClipLab />
}

function ClipLab() {
  // 劇本是按需載入的，試播頁要全部列出來，先全部載入；?v=old 時有舊版的字換成舊版
  const [clips, setClips] = useState<Clip[] | null>(null)
  useEffect(() => {
    const qs = new URLSearchParams(location.search)
    const story = qs.get('story')
    // 故事的戲沒有國字，試播頁用「戲的編號」當它的名字（上面那排按鈕、?char= 都認這個）
    if (story) { loadScenes(story).then((scenes) => setClips(Object.entries(scenes ?? {}).map(([beat, clip]) => ({ ...clip, char: beat })))); return }
    const name = qs.get('name')
    if (name) { loadNameScene(name).then((clip) => setClips(clip ? [{ ...clip, char: name }] : [])); return }
    const old = qs.get('v') === 'old'
    Promise.all([loadAllClips(), old ? loadOldClips() : Promise.resolve(new Map<string, Clip>())])
      .then(([all, olds]) => setClips(all.map((c) => olds.get(c.char) ?? c)))
  }, [])
  if (clips && !clips.length) return <div className="boot">沒有這本故事的戲（或這個名字的動畫）</div>
  return clips ? <Lab clips={clips} /> : <div className="boot">載入動畫中…</div>
}

function Lab({ clips: CLIPS }: { clips: Clip[] }) {
  const qs = new URLSearchParams(location.search)
  const [char, setChar] = useState(() => CLIPS.find((c) => c.char === qs.get('char'))?.char ?? CLIPS[0].char)
  const [t, setT] = useState(() => Number(qs.get('t')) || 0)
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [art, setArt] = useState<Art>(() => (qs.get('art') === 'emoji' ? 'emoji' : '3d'))
  const clip = CLIPS.find((c) => c.char === char)!

  // 給 anim:shot 用：同步畫好那一秒才回來（flushSync），截圖工具接著等圖片載完就能截
  useEffect(() => {
    const w = window as unknown as { __animSeek?: (t: number) => number }
    w.__animSeek = (to) => { flushSync(() => { setPlaying(false); setT(to) }); return clip.duration }
    return () => { delete w.__animSeek }
  }, [clip])

  const pick = (c: string) => { setChar(c); setPlaying(false); setT(0) }
  const play = () => {
    if (t >= clip.duration - 0.05) setT(0)
    setRun((r) => r + 1)
    setPlaying(true)
  }

  return (
    <div className="anim-lab">
      <header className="anim-head">
        <h1>動畫試播</h1>
        <nav>
          {CLIPS.map((c) => (
            <button key={c.char} className={c.char === char ? 'on' : ''} onClick={() => pick(c.char)}>{c.char}</button>
          ))}
        </nav>
      </header>

      <div className="anim-frame">
        <AnimPlayer key={`${char}-${run}`} clip={clip} playing={playing} t={t} onTime={setT} onEnd={() => setPlaying(false)} art={art} />
        {!playing && t === 0 && <button className="anim-big-play" onClick={play} aria-label="播放">▶</button>}
      </div>

      <div className="anim-controls">
        <button onClick={playing ? () => setPlaying(false) : play}>{playing ? '⏸ 暫停' : t >= clip.duration - 0.05 ? '🔁 重播' : '▶ 播放'}</button>
        <input type="range" min={0} max={clip.duration} step={0.01} value={t}
          onChange={(e) => { setPlaying(false); setT(Number(e.target.value)) }} aria-label="時間" />
        <span className="anim-time">{t.toFixed(2)}s</span>
        <button className="anim-art" onClick={() => setArt((a) => (a === '3d' ? 'emoji' : '3d'))}
          aria-pressed={art === '3d'}>{art === '3d' ? '3D 角色' : 'Emoji 角色'}</button>
      </div>
    </div>
  )
}
