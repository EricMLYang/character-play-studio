import { useContext, useEffect, useState } from 'react'
import { loadChar } from '../../play/Strokes'
import type { StrokeData } from '../../play/building'
import { Card } from '../../play/bonus/Kit'
import { boing, clink } from '../../lib/sfx'
import { PushPower } from '../power'
import { timing, type Point, type Reel } from './ReelKit'

/**
 * 故事屋的關節動畫：AnimPlayer 遇到劇本有 film 的戲就交給這裡，照故事代號找那本的動畫。
 *
 * 一本一筆 Reel（欄位見 ReelKit.tsx），寫在 films/ 那本的檔裡、匯出成 reels，這裡自動收集。
 * 這裡管大家共用的：點畫面的反應、輕微運鏡、選字後部件卡飛出去再合回來。
 * 加一本：films/ 加一個檔，畫好戲、匯出 reels，這裡不用改。
 */
// 排除自己要寫成 !(StoryReel)：寫成 ['./*.tsx', '!./StoryReel.tsx'] 的話，開著的伺服器不會發現新加的檔（Vite 會把新檔全當成要排除的）
const files = import.meta.glob<{ reels?: Reel[] }>('./!(StoryReel).tsx', { eager: true })
export const REELS = Object.values(files).flatMap((file) => file.reels ?? [])

type SceneReel = Exclude<Reel, { Player: unknown }>
type Frame = { book: string; beat: string; time: number }

function reelOf(id: string) {
  const reel = REELS.find((r) => r.id === id)
  if (!reel) throw new Error('films/ 沒有這本故事的動畫：' + id)
  return reel
}

// 筆畫順序取自 public/strokes。提示和部首不同時，依實際說出的部件取筆畫（只在某一本這樣說的，寫在那本的 pieces）
const PIECES: Record<string, number[][]> = {
  鼻: [[0, 1, 2, 3, 4, 5]], 石: [[2, 3, 4]], 辣: [[7, 8, 9, 10, 11, 12, 13]],
  雨: [[4], [5], [6], [7]], 黑: [[8, 9, 10, 11]],
}
// 雨的四點各飛向一滴雨（直接寫部件卡裡的座標）
const RAIN: Point[] = [[548, 214], [597, 320], [696, 232], [755, 331]]

/** 那本沒寫落點的字：腳、跑、跳飛到下方，花、雲、星這類飛到上方，其餘飛到中間 */
function spotOf(c: string): Point {
  if ('跑跳腳'.includes(c)) return [415, 346]
  if ('花菜葉笑雲雪星'.includes(c)) return [453, 110]
  return [431, 194]
}

/** 部件卡縮小放在左上（translate(0 -24) scale(.61)），舞台上的點換成卡片裡的座標 */
const toCard = ([x, y]: Point): Point => [x / .61, (y + 24) / .61]

/**
 * 部件卡的時間放慢成 0.78 倍。主角吃掉道具或跑離落點的書（quickReturn），
 * 部件碰到以後不多停：2.05～2.2 秒把卡片的時間往前撥，部件直接飛回字裡。
 */
const cardTime = (t: number, quick?: boolean) => quick ? t * .78 + 1.07 * Math.max(0, Math.min(1, (t - 2.05) / .15)) : t * .78

function Word({ c, t, reel }: { c: string; t: number; reel: SceneReel }) {
  const [data, set] = useState<StrokeData>()
  useEffect(() => {
    let active = true
    loadChar(c).then((d) => { if (active) set(d) }).catch(() => {})
    return () => { active = false }
  }, [c])
  // 沒有部首資料的字（牛、手、飛這種只有一個部件的）沒寫拆法就整個字一起飛
  const groups = reel.pieces?.[c] ?? PIECES[c] ?? (data && !data.radStrokes?.length ? 'whole' : undefined)
  const spot = reel.spots?.[c]
  const points = spot && (Array.isArray(spot[0]) ? spot as Point[] : [spot as Point])
  const targets = points ? points.map(toCard) : c === '雨' ? RAIN : [toCard(spotOf(c))]
  return <g transform="translate(0 -24) scale(.61)" opacity={1 - timing(t).ease(5, .65)}>
    <Card t={cardTime(t, reel.quickReturn)} data={data} char={c} shot={{ line: '', groups, targets, color: '#075584' }}/>
  </g>
}

/** 一格畫面：那本的戲加上選字後的部件卡。連點時整個畫面彈一下（pulse），沒選字的頁慢慢推近 */
export function ReelFrame({ book, beat, time: t, hits = 0, age = 10 }: Frame & { hits?: number; age?: number }) {
  const reel = reelOf(book)
  if ('Player' in reel) throw new Error(book + ' 自備播放器，不用 ReelFrame')
  const [page, c = ''] = beat.split(':')
  const power = useContext(PushPower)
  const pulse = timing(age).arc(0, .77)
  const z = 1 + .045 * pulse + (c ? 0 : .045 * timing(t).ease(.5, 4))
  // aria-label 給 npm run anim:shot 認這一段載好了沒（跟 Mooncake 一樣）
  return <svg className="anim-stage" viewBox="0 0 800 450" aria-hidden="true" aria-label={`${beat} 的動畫`} data-ready="" data-reel={book} data-beat={beat}>
    <g transform={`translate(400 225) scale(${z}) translate(-400 -225)`}>
      <reel.Scene page={page} t={t} c={c} hits={hits} pulse={pulse} power={power}/>
    </g>
    {c && !reel.push && <Word key={c} c={c} t={t} reel={reel}/>}
  </svg>
}

/** 點畫面：每點一下彈一下，第三下是那本自己的音效 */
function Tappable({ reel, ...frame }: Frame & { reel: SceneReel }) {
  const [tap, set] = useState({ at: -10, hits: 0 })
  const age = frame.time - tap.at
  function poke() {
    if (age < .22 && age >= 0) return
    const hits = tap.hits + 1
    set({ at: frame.time, hits })
    if (hits % 3 === 0) reel.thirdTap()
    else if (hits % 2) boing()
    else clink()
  }
  return <button className="bonus-tap" style={{ width: '100%', height: '100%' }} onClick={poke} aria-label={'點點' + reel.hero}>
    <ReelFrame {...frame} age={age} hits={tap.hits}/>
  </button>
}

export default function StoryReel({ duration, ...frame }: Frame & { duration: number }) {
  const reel = reelOf(frame.book)
  if ('Player' in reel) return <reel.Player beat={frame.beat} time={frame.time} duration={duration}/>
  return <Tappable reel={reel} {...frame}/>
}
