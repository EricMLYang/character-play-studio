import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react'
import { loadChar, type CharData } from '../play/Strokes'
import { preloadVoice, say } from '../lib/audio'
import * as sfx from '../lib/sfx'
import { FOLEY, foley, preloadFoley, type Foley } from '../lib/foley'
import Scenery, { FloorDecor, Foreground, Ground, isDark } from './Scenery'
import Tinted, { TintedImage } from './Tinted'
import { swipe } from './shape'
import { loadPlayer } from '../story/films/load'
import { EMOJI_3D } from './emoji3d'
import { PROP_BOX } from './props'
import { FLIP_3D } from './flip3d'
import { runClock } from '../lib/frameClock'
import { actorsAt, askAt, askFxAt, cameraAt, emptyFrameAt, fxAt, glyphAt, glyphDoneAt, hasGlyph, isV2, lightAt, landings, strokesAt, toStage, FLOOR, PROP_PREFIX, propSrc, GLYPH_MID, GLYPH_TRANSFORM, type Clip, type Vec } from './clip'
import './anim.css'

const isFoley = (name: string): name is Foley => (FOLEY as readonly string[]).includes(name)

const StoryReel = lazy(loadPlayer)

/**
 * 播放一份劇本。畫面只看 t：播放時用 rAF 推進 t，拖曳或 frozenAt 時直接指定 t。
 * 唸字與音效只在「正常往前播」跨過時間點時觸發，拖曳不會出聲。
 */
export default function AnimPlayer({ clip, playing, t, onTime, onEnd, actorArt, art = '3d' }: {
  clip: Clip
  playing: boolean
  t: number
  onTime: (t: number) => void
  onEnd?: () => void
  /** 特寫版可在角色原來的位置畫關節動畫，沿用劇本的對位、遮擋和運鏡。 */
  actorArt?: (emoji: string, size: number, time: number) => React.ReactNode
  /** 3d（預設）：public/emoji3d 的 3D 渲染圖（沒有圖的照樣用 emoji 字）；emoji：系統 emoji 字 */
  art?: Art
}) {
  const [data, setData] = useState<CharData | null>(null)
  const last = useRef(t)

  useEffect(() => {
    let alive = true
    setData(null)
    // 故事屋的場景沒有國字，不用抓筆順
    if (hasGlyph(clip)) loadChar(clip.char).then((d) => alive && setData(d)).catch(() => {})
    // 唸字音檔先抓好，cue 到的那一刻才不會慢半拍
    preloadVoice([clip.film?.hint, ...clip.cues.map((c) => ('say' in c ? c.say : undefined))])
    preloadFoley(clip.cues.flatMap((c) => ('sfx' in c ? [c.sfx] : [])))
    return () => { alive = false }
  }, [clip])

  const centers = useMemo<Vec[]>(() => (data?.medians ?? []).map((m) => {
    const x = m.reduce((s, p) => s + p[0], 0) / m.length
    const y = m.reduce((s, p) => s + p[1], 0) / m.length
    return toStage(x, y)
  }), [data])

  const ticks = useMemo(() => landings(clip), [clip])
  // 劇本自己掛了窗戶（🪟 或道具圖 prop:window…）：背景那扇就不畫，不然兩扇疊在一起
  const noWindow = useMemo(() => clip.actors.some((a) => /🪟|^prop:window/u.test(a.emoji)), [clip])
  // 日公公（prop:sun-*，故事屋「下大雨了」）也算劇本自己的太陽：下雨天背景不能先掛一顆，他出來時天上也不能有兩個
  const noSun = useMemo(() => clip.actors.some((a) => /☀|🌞|🌤|🌅|^prop:sun-/u.test(a.emoji)), [clip])
  // 月公公（prop:moon-*，故事屋「月公公下來了」）也算劇本自己的月亮：他掉下來以後天上不能還有一個
  const noMoon = useMemo(() => clip.actors.some((a) => /🌙|🌕|🌛|🌜|🌝|🌚|^prop:moon-/u.test(a.emoji)), [clip])

  // 夜裡、深色房間：音符貼紙是黑的會看不見，改畫亮黃色
  const night = isDark(clip.bg.top)
  // 白天的佈景演到天黑、月亮出來：背景的太陽跟著變暗淡掉，天上才不會兩顆
  const moonrise = useMemo(() => noMoon || !!clip.bg.dusk || clip.moves.some((m) => m.do === 'swap' && /🌙|🌕|🌛|🌜|🌝|🌚|^prop:moon-/u.test(m.emoji ?? '')), [clip, noMoon])

  // 時鐘：從目前的 t 接著播
  useEffect(() => {
    if (!playing) return
    return runClock((next) => {
      if (next >= clip.duration) { onTime(clip.duration); onEnd?.(); return false }
      onTime(next)
    }, t)
    // t 只在開始播的那一刻讀一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, clip])

  // 兩個角色同時落地會排到兩個一樣的音效，疊在一起會突然變大聲：同一瞬間只留一個
  const cues = useMemo(() => clip.cues.filter((c, i) => 'say' in c || !clip.cues.some((o, j) =>
    'sfx' in o && o.sfx === c.sfx && (o.at < c.at ? c.at - o.at < 0.06 : o.at === c.at && j < i))), [clip])

  // 跨過的時間點才出聲
  useEffect(() => {
    const prev = last.current
    last.current = t
    if (!playing || t <= prev || t - prev > 0.5) return
    const crossed = (at: number) => at > prev && at <= t
    if (clip.film?.hint && crossed(.25)) say(clip.film.hint, .8)
    for (const c of cues) {
      if (!crossed(c.at)) continue
      if ('say' in c) say(c.say, 0.8)
      else if (isFoley(c.sfx)) foley(c.sfx)
      else sfx[c.sfx]()
    }
    for (const k of ticks) if (crossed(k.at)) sfx.stroke(k.i, k.n)
  }, [t, playing, clip, cues, ticks])

  const actors = actorsAt(clip, t)
  // 0.05 秒前的位置：算速度，快速移動時畫速度線、沿著方向拉長、拖殘影
  const before = new Map(actorsAt(clip, Math.max(0, t - 0.05)).map((a) => [a.id, a]))
  const velocity = (a: { id: string; x: number; y: number }) => {
    const b = before.get(a.id)
    if (!b || !b.visible) return { vx: 0, vy: 0, speed: 0 }
    const vx = (a.x - b.x) / 0.05, vy = (a.y - b.y) / 0.05
    return { vx, vy, speed: Math.hypot(vx, vy) }
  }
  const doneAt = useMemo(() => glyphDoneAt(clip), [clip])
  const strokes = data ? strokesAt(clip, t, centers) : []
  const g = glyphAt(clip, t)
  const fx = fxAt(clip, t)
  const cam = cameraAt(clip, t, actors)
  // 畫面正中間對到的舞台座標（背景視差的支點）
  const mid = { x: cam.cx + (80 - cam.cx - cam.px) / cam.z, y: cam.cy + (45 - cam.cy - cam.py) / cam.z }
  const visible = actors.filter((a) => a.visible)
  // 殘影：跑得非常快的角色後面留一個很淡的分身（卡通的「咻」）。以前兩個分身疊在一起像糊掉，現在只留一個，
  // 而且直接用 0.05 秒前那一格（上面算速度時已經算過），不用再多算一次
  const ghosts = visible.filter((a) => !a.top && velocity(a).speed > 110).flatMap((a) => {
    const past = before.get(a.id)
    return past && past.visible ? [{ ...past, id: `${a.id}-ghost`, o: past.o * 0.16, glow: 0 }] : []
  })
  const dark = lightAt(clip, t)
  // v2：空字框（還沒拼上去的筆畫的淡輪廓）、問他（ask）的黑幕與留在黑幕上面的角色
  const frame = data ? emptyFrameAt(clip, t, data.strokes.length) : null
  const ask = askAt(clip, t)
  const kept = new Set(ask > 0 ? askFxAt(clip, t)?.keep ?? [] : [])
  const lit = (a: { id: string; top: boolean }) => a.top || kept.has(a.id)
  // 筆畫落定的星光要噴在國字當下的位置（v2 拼字時國字在上方、變小）
  const v2 = isV2(clip)
  const onGlyph = (c: Vec) => (v2 ? { x: g.x + (c.x - GLYPH_MID.x) * g.k, y: g.y + (c.y - GLYPH_MID.y) * g.k } : c)
  // 同一頁可能有兩個播放器（Studio 預覽），漸層 id 不能撞
  const uid = useId().replace(/:/g, '')
  // 故事屋的關節動畫整段交給 StoryReel，照故事代號找那本的動畫（src/story/films/）
  if (clip.film) return <Suspense fallback={null}>
    <StoryReel key={clip.film.id+clip.film.beat} book={clip.film.id} beat={clip.film.beat} time={t} duration={clip.duration}/>
  </Suspense>
  const warm = `warm${uid}`
  const sky = `sky${uid}`, gloss = `gloss${uid}`, vignette = `vig${uid}`, shine = `shine${uid}`, glyphClip = `gclip${uid}`

  const renderActor = (a: (typeof visible)[number]) => {
    // 以腳底為支點：壓扁、翻倒都從地板上發生。
    // 但側躺（接近 90°）時身體會轉到地板下面，所以轉得越斜就把支點往上抬，側躺時剛好躺在地板上。
    // pivot: 'center' 轉的那部分（rc）另外繞身體中心轉，不抬支點：滾動的球原地轉、不離地也不陷進地板。
    const rf = a.r - a.rc
    const tip = a.float ? 0 : Math.min(1, Math.abs(Math.sin((rf * Math.PI) / 180)))
    const base = a.y + a.size * 0.42 - tip * a.size * 0.42 * a.s
    // 站在地上的角色會微微呼吸，畫面不會有完全靜止的死角；每個角色節奏錯開
    const breath = a.float ? 0 : Math.sin(t * 6.9 + phase(a.id)) * 0.022
    // 3D 圖有些跟 Apple emoji 朝反方向，劇本照 Apple 寫，這裡再翻回來
    const flip = a.flip !== (art === '3d' && FLIP_3D.has(codeOf(a.emoji)))
    // lean：引擎自動加的身體歪斜（走路、急停、換重心），以腳底為支點斜切，上半身像果凍一樣晚一點跟上
    // 拉伸：移動得快就順著方向拉長一點、另一軸縮一點（squash & stretch），停下來自然回彈
    const v = velocity(a)
    const k = Math.min(0.22, Math.max(0, v.speed - 40) / 700)
    const horizontal = Math.abs(v.vx) >= Math.abs(v.vy)
    const stretchX = horizontal ? 1 + k : 1 - k * 0.5, stretchY = horizontal ? 1 - k * 0.5 : 1 + k
    const sx = a.s * a.sx * (flip ? -1 : 1) * (1 - breath * 0.5) * stretchX
    const sy = a.s * a.sy * (1 + breath) * stretchY
    // 身體中心離腳底多高（已經壓扁／拉長過）：以中心轉就先移到這裡、轉完再移回來
    const hc = a.size * 0.42 * Math.abs(sy)
    const spin = a.rc ? ` translate(0 ${-hc}) rotate(${a.rc}) translate(0 ${hc})` : ''
    const special = a.half ? undefined : actorArt?.(a.emoji, a.size, t)
    // 只畫一半的：顏色染在整張圖上再切，外框的光（drop-shadow）等切完才加，才會沿著切口走
    const cutAt = a.half ? (a.tint ?? '').search(/drop-shadow/) : -1
    const [dyeing, edge] = cutAt < 0 ? [a.tint, ''] : [a.tint!.slice(0, cutAt), a.tint!.slice(cutAt)]
    const body = a.half
      ? <Tinted css={edge} size={a.size}>
          {/* 只畫左半或右半（把東西分成兩半）、上面或下面一截（身體跟腳分開）：clipPath 在角色自己的座標裡，翻面、旋轉都跟著走 */}
          <clipPath id={`half${uid}-${a.id}`}>
            {isEgg(a.emoji)
              ? <path d={eggHalf(a.half, a.cut ?? 0.5, a.size)} />
              : a.half === 'top' || a.half === 'bottom'
                ? <rect x={-a.size} y={a.half === 'top' ? -a.size : ((a.cut ?? 0.5) - 0.5) * a.size} width={a.size * 2}
                    height={a.half === 'top' ? (a.cut ?? 0.5) * a.size + a.size / 2 : a.size * 2} />
                : <rect x={a.half === 'left' ? -a.size : 0} y={-a.size} width={a.size} height={a.size * 2} />}
          </clipPath>
          <g clipPath={`url(#half${uid}-${a.id})`}><Emoji char={a.emoji} size={a.size} art={art} tint={dyeing} /></g>
          {isEgg(a.emoji) && <polyline points={eggCrack(a.half, a.cut ?? 0.5, a.size)} fill="none" stroke="#1C1210"
            strokeWidth={0.02 * a.size} strokeLinejoin="round" strokeLinecap="round" />}
        </Tinted>
      : special ? <Tinted css={a.tint} size={a.size}>{special}</Tinted> : <Emoji char={a.emoji} size={a.size} art={art} tint={a.tint} />
    return (
      <g key={a.id} opacity={a.o}
        transform={`translate(${a.x} ${base}) rotate(${rf})${spin} skewX(${-a.lean}) scale(${sx} ${sy}) translate(0 ${-a.size * 0.42})`}>
        <Tinted css={a.glow ? `drop-shadow(0 0 ${2 + a.glow * 4}px #FFD400) brightness(${1 + a.glow * 0.6})` : ''} size={a.size}>
          {/* 白色貼紙描邊＋軟陰影：emoji 看起來像一張張立體貼紙，不再平貼在背景上。
              這層寫成 CSS，Safari 不會畫：只是好看，每個角色都套一層 SVG 濾鏡 iPad 會吃力 */}
          <g style={{ filter: art === '3d' ? SOFT : STICKER }}>{body}</g>
        </Tinted>
      </g>
    )
  }

  // 國字那一層：平常畫在角色後面；問他（ask）的時候畫在黑幕上面
  // 以中心為支點：讓位（park）時縮小移到上方，home 回到正中央
  const glyphLayer = (
    <g transform={`translate(${g.x + g.dx} ${g.y}) rotate(${g.r}) scale(${g.s * g.k}) translate(${-GLYPH_MID.x} ${-GLYPH_MID.y})`}>
      <Tinted css={ask > 0 ? `drop-shadow(0 1.2px 0 rgba(0,0,0,.18)) drop-shadow(0 0 ${1 + 3 * ask}px rgba(255,236,160,${0.9 * ask}))` : ''} size={70}>
      <g style={ask > 0 ? undefined : { filter: 'drop-shadow(0 1.2px 0 rgba(0,0,0,.18))' }}>
      {/* v2 的空字框：白色半透明的底＋深色虛線邊，淺色、深色背景上都看得到，又一看就知道是「空的」；唸字時亮一下 */}
      {frame && data && <g transform={GLYPH_TRANSFORM}>
        {frame.strokes.map((f) => (
          <g key={`frame-${f.index}`} opacity={f.o}>
            <path d={data.strokes[f.index]} fill="#fff" fillOpacity={0.38 + 0.4 * frame.glow}
              stroke={frame.glow > 0 ? '#F5B400' : '#3A2E5C'} strokeOpacity={0.5 + 0.4 * frame.glow} strokeWidth={14 + 10 * frame.glow}
              strokeDasharray="44 30" strokeLinejoin="round" strokeLinecap="round" />
            {frame.glow > 0 && <path d={data.strokes[f.index]} fill="#FFE066" opacity={0.7 * frame.glow} />}
          </g>
        ))}
      </g>}
      {strokes.map((s) => (
        <g key={s.index} opacity={s.o}
          transform={`translate(${s.dx + s.cx} ${s.dy + s.cy}) rotate(${s.r}) scale(${s.s}) translate(${-s.cx} ${-s.cy})`}>
          <g transform={GLYPH_TRANSFORM}>
            {/* 底下一層深色往下錯開：像一塊厚厚的玩具積木 */}
            <path d={data!.strokes[s.index]} fill={shade(s.color, 0.62)} transform="translate(0 -26)" />
            <path d={data!.strokes[s.index]} fill={s.color} stroke="rgba(0,0,0,.2)" strokeWidth="12" strokeLinejoin="round" />
            <path d={data!.strokes[s.index]} fill={`url(#${gloss})`} />
          </g>
        </g>
      ))}
      {/* 國字拼好、還有最後要結束時，各有一道光從左掃到右 */}
      {data && [doneAt + 0.05, clip.duration - 0.85].map((at, i) => {
        const p = (t - at) / 0.7
        if (p < 0 || p > 1) return null
        const x = 40 + p * 90
        return <g key={i} clipPath={`url(#${glyphClip})`}>
          <rect x={x - 10} y="8" width="20" height="76" fill={`url(#${shine})`} transform={`skewX(-18) translate(14 0)`} />
        </g>
      })}
      </g>
      </Tinted>
    </g>
  )

  return (
    <svg className="anim-stage" viewBox="0 0 160 90" style={{ filter: 'saturate(1.18) contrast(1.06)' }} role="img" aria-label={`${clip.char} 的動畫`}
      data-ready={data || !hasGlyph(clip) ? '' : undefined}>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={clip.bg.top} />
          <stop offset="1" stopColor={clip.bg.bottom} />
        </linearGradient>
        {/* 國字那層上下翻過（hanzi-writer 的 y 朝上），所以亮面從 y=1 往下 */}
        <linearGradient id={gloss} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {data && <clipPath id={glyphClip}>
          {/* clipPath 裡不能放 <g>，轉換要寫在每個 path 上 */}
          {data.strokes.map((d, i) => <path key={i} d={d} transform={GLYPH_TRANSFORM} />)}
        </clipPath>}
        <radialGradient id={warm} cx=".2" cy=".05" r="1.1">
          <stop offset="0" stopColor="#FFF1C9" stopOpacity=".6" />
          <stop offset=".55" stopColor="#FFF1C9" stopOpacity=".15" />
          <stop offset="1" stopColor="#3A2A55" stopOpacity=".4" />
        </radialGradient>
        <radialGradient id={vignette} cx=".5" cy=".5" r=".75">
          <stop offset=".6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".16" />
        </radialGradient>
      </defs>

      {/* 以 (cx, cy) 為定點推近，再平移 (px, py)：自動取景把畫面中心對到正在演的角色 */}
      <g transform={`translate(${cam.cx + cam.dx + cam.px} ${cam.cy + cam.dy + cam.py}) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`}>
        {/* 背景畫大一點，鏡頭震動或推近時邊緣不會露白 */}
        <rect x="-20" y="-20" width="200" height="130" fill={`url(#${sky})`} />
        {/* 視差：背景只跟著鏡頭動一部分，推近、震動時才有景深 */}
        {/* 以畫面中心看到的那一點為準縮放，推近、平移時背景的邊才不會露出來 */}
        <g transform={`translate(${mid.x} ${mid.y}) scale(${(1 + (cam.z - 1) * 0.4) / cam.z}) translate(${-mid.x - cam.dx * 0.6} ${-mid.y - cam.dy * 0.6})`}>
          <Scenery kind={clip.bg.scenery} t={t} floor={clip.bg.floor} sky={clip.bg.top} bottom={clip.bg.bottom} uid={uid} noMoon={noMoon} noSun={noSun} noWindow={noWindow} sunset={moonrise ? Math.max(0, Math.min(1, dark / 0.3)) : 0} />
        </g>
        <Ground kind={clip.bg.scenery} floor={clip.bg.floor} sky={clip.bg.top} bottom={clip.bg.bottom} uid={uid} />
        <FloorDecor kind={clip.bg.scenery} t={t} />

        {/* 地上的影子：離地愈高愈小愈淡，跳起來才看得出高度 */}
        {/* 只畫上面一截（half 'top'）的沒有腳，不畫影子 */}
        {visible.filter((a) => !a.float && a.half !== 'top').map((a) => {
          const feet = a.y + a.size * 0.42
          const h = Math.max(0, FLOOR - feet)
          const k = 1 - Math.min(1, h / 40)
          // 站在比較前面的地上（腳在地平線下面）的角色，影子跟著畫在腳下
          // prop: 的影子照內容的寬度（細高的楊桃、樹不要拖一大片影子）
          const body = PROP_BOX[a.emoji.startsWith(PROP_PREFIX) ? a.emoji.slice(PROP_PREFIX.length) : '']
          const full = body ? (body[2] - body[0]) * 0.37 : 0.34
          // 只畫半邊的角色：影子也只有那半邊（窄一半、往那一邊偏）
          const lr = a.half === 'left' || a.half === 'right'
          const wide = lr ? full / 2 : full
          const side = lr ? (a.half === 'left' ? -1 : 1) * (a.flip ? -1 : 1) * a.size * wide * a.s : 0
          return <ellipse key={`sh-${a.id}`} cx={a.x + side} cy={Math.max(FLOOR + 1.4, feet - 1.6)} rx={a.size * wide * a.s * a.sx * (0.4 + 0.6 * k)}
            ry={a.size * 0.06 * (0.4 + 0.6 * k)} fill="#000" opacity={0.16 * k * a.o} />
        })}

        {ask === 0 && glyphLayer}

        {/* 每一筆落定時噴一圈小星光 */}
        {ticks.map((k) => {
          const p = (t - k.at) / 0.4
          const c0 = centers[k.stroke]
          if (p < 0 || p > 1 || !c0) return null
          const c = onGlyph(c0)
          return <g key={`spark-${k.i}`} opacity={1 - p}>
            {[0, 1, 2, 3, 4].map((j) => {
              const ang = j * 1.2566 + k.i
              const d = 2 + p * 7
              return <circle key={j} cx={c.x + Math.cos(ang) * d} cy={c.y + Math.sin(ang) * d} r={0.9 * (1 - p) + 0.2} fill={j % 2 ? '#FFF6B0' : '#fff'} />
            })}
          </g>
        })}

        {/* 速度線：跑得快、飛得快的角色後面拖幾條白線 */}
        {visible.filter((a) => !a.top).map((a) => {
          const { vx, vy, speed } = velocity(a)
          if (speed < 45) return null
          const ux = vx / speed, uy = vy / speed
          const len = Math.min(speed * 0.08, 14) * a.s
          const o = Math.min(1, (speed - 45) / 60) * 0.8 * a.o
          return <g key={`speed-${a.id}`} opacity={o} stroke="#fff" strokeWidth=".6" strokeLinecap="round">
            {[-0.28, 0, 0.28].map((k, j) => {
              const ox = a.x - uy * a.size * k - ux * a.size * 0.35
              const oy = a.y + ux * a.size * k - uy * a.size * 0.35
              const l = len * (j === 1 ? 1 : 0.7)
              return <line key={j} x1={ox} y1={oy} x2={ox - ux * l} y2={oy - uy * l} />
            })}
          </g>
        })}

        {ghosts.map(renderActor)}
        {visible.filter((a) => !lit(a)).map(renderActor)}
        <Foreground kind={clip.bg.scenery} t={t} floor={clip.bg.floor} sky={clip.bg.top} bottom={clip.bg.bottom} />
        {/* 關燈：黑幕蓋住整個舞台，只剩 top 的角色（發亮的眼睛）和漫畫效果 */}
        {dark > 0 && <rect x="-20" y="-20" width="200" height="130" fill="#120E24" opacity={dark * 0.94} />}
        {/* level 是負的：相機閃光燈，整個畫面一白 */}
        {dark < 0 && <rect x="-20" y="-20" width="200" height="130" fill="#fff" opacity={-dark} />}
        {/* 問他：畫面暗一半，國字和明星（keep）畫在上面亮著 */}
        {ask > 0 && <rect x="-20" y="-20" width="200" height="130" fill="#120E24" opacity={ask * 0.52} />}
        {ask > 0 && glyphLayer}
        {visible.filter(lit).map(renderActor)}

        {fx.map((f) => (
          <g key={f.key} opacity={f.o} transform={`translate(${f.x} ${f.y}) rotate(${f.r}) scale(${f.s})`}>
            {f.bubble && <>
              <circle cx={-7} cy={7.5} r={0.9} fill="#fff" stroke="rgba(0,0,0,.15)" strokeWidth=".3" />
              <circle cx={-4.6} cy={5.2} r={1.5} fill="#fff" stroke="rgba(0,0,0,.15)" strokeWidth=".3" />
              <ellipse rx={6.8} ry={5.2} fill="#fff" stroke="rgba(0,0,0,.15)" strokeWidth=".4" />
            </>}
            {f.emoji && (night && (f.emoji === '🎵' || f.emoji === '🎶') ? <NightNote pair={f.emoji === '🎶'} size={f.size} /> : SPLAT[f.emoji]
              // 色塊方塊當成油漆／顏料點：畫成一顆有亮點的圓滴，不要一塊方形貼紙
              ? <g><circle r={f.size * 0.36} fill={SPLAT[f.emoji]} /><circle cx={-f.size * 0.12} cy={-f.size * 0.12} r={f.size * 0.1} fill="#fff" opacity=".7" /></g>
              // 效果的 emoji 也是照 Apple 的朝向挑的：3D 版朝向相反的要翻回來
              : art === '3d' && FLIP_3D.has(codeOf(f.emoji))
                ? <g transform="scale(-1 1)"><Emoji char={f.emoji} size={f.size} art={art} /></g>
                : <Emoji char={f.emoji} size={f.size} art={art} />)}
            {/* 伸縮管：深色描邊＋本色＋一圈一圈的環節 */}
            {f.tube && (() => {
              const { from, to, color, width, rings } = f.tube
              const len = Math.hypot(from.x - to.x, from.y - to.y) || 1
              const nx = -(from.y - to.y) / len * (width / 2 + 0.35), ny = (from.x - to.x) / len * (width / 2 + 0.35)
              return <>
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#3E4250" strokeWidth={width + 1} strokeLinecap="round" />
                <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={width} strokeLinecap="round" />
                <line x1={from.x - nx * 0.35} y1={from.y - ny * 0.35} x2={to.x - nx * 0.35} y2={to.y - ny * 0.35} stroke="#fff" strokeOpacity=".35" strokeWidth={width * 0.22} strokeLinecap="round" />
                {rings.map((r, i) => <line key={i} x1={r.x - nx} y1={r.y - ny} x2={r.x + nx} y2={r.y + ny} stroke="#3E4250" strokeWidth={0.5} strokeLinecap="round" />)}
              </>
            })()}
            {/* 會變形的色塊（海、浪、土、洞）：漸層照舞台座標上到下 */}
            {f.shapes?.map((q, i) => {
              const id = `${uid}sh${f.key}-${i}`
              return <g key={i} opacity={q.o ?? 1}>
                {q.fill2 && <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={q.y0 ?? 0} y2={q.y1 ?? 90}>
                  <stop offset="0" stopColor={q.fill} /><stop offset="1" stopColor={q.fill2} />
                </linearGradient>}
                <path d={q.d} fill={q.fill2 ? `url(#${id})` : q.fill ?? 'none'} stroke={q.stroke} strokeWidth={q.sw} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            })}
            {f.beam && <polygon points={f.beam.map((q) => `${q.x},${q.y}`).join(' ')} fill="#FFF27A" opacity=".45" />}
            {/* 線外圈一層淡淡的光；粗線的光只多一點點，不然會糊成一大圈 */}
            {f.line && <>
              <line x1={f.line.from.x} y1={f.line.from.y} x2={f.line.to.x} y2={f.line.to.y} stroke={f.line.color}
                strokeWidth={Math.min(f.line.width * 2.6, f.line.width + 2)} strokeLinecap="round" opacity=".3" />
              <line x1={f.line.from.x} y1={f.line.from.y} x2={f.line.to.x} y2={f.line.to.y} stroke={f.line.color}
                strokeWidth={f.line.width} strokeLinecap="round" />
            </>}
            {f.wave && <path d="M0,4 q-2,-2 0,-4 q2,-2 0,-4" fill="none" stroke="#7BC74D" strokeWidth="1" strokeLinecap="round" />}
            {/* 弧線：白色的風切是兩頭尖的月牙；有顏色的（尾巴、揮棒）描深色邊、尾細頭粗 */}
            {f.swoosh && (() => {
              const { pts, color, width } = f.swoosh, white = /^#fff(fff)?$/i.test(color), d = swipe(pts, width, white)
              return <>
                <path d={d} fill={white ? '#7FA6C9' : '#3A2E5C'} stroke={white ? '#7FA6C9' : '#3A2E5C'} strokeWidth={white ? 0.7 : 1.3} strokeLinejoin="round" opacity={white ? 0.3 : 0.45} />
                <path d={d} fill={color} stroke={color} strokeWidth=".2" strokeLinejoin="round" opacity={white ? 0.92 : 1} />
              </>
            })()}
            {f.bolt && <>
              <polyline points={f.bolt.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#FFE14D" strokeWidth="3.2"
                strokeLinejoin="round" strokeLinecap="round" opacity=".55" />
              <polyline points={f.bolt.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#fff" strokeWidth="1.1"
                strokeLinejoin="round" strokeLinecap="round" />
            </>}
          </g>
        ))}
      </g>
      {/* 整體光線：左上方暖暖的陽光、下方稍暗，畫面才有空氣感 */}
      <rect width="160" height="90" fill={`url(#${warm})`} pointerEvents="none" style={{ mixBlendMode: 'soft-light' }} />
      <rect width="160" height="90" fill={`url(#${vignette})`} pointerEvents="none" />
    </svg>
  )
}

/** 把 #RRGGBB 調暗（k < 1）。 */
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = (v: number) => Math.round(v * k).toString(16).padStart(2, '0')
  return `#${c(n >> 16)}${c((n >> 8) & 255)}${c(n & 255)}`
}

/** 角色描邊：兩層白色細光暈疊成貼紙邊，再加一點往下的軟陰影。 */
const SPLAT: Record<string, string> = {
  '🟥': '#F0473E', '🟦': '#3D8BEF', '🟨': '#F7C531', '🟩': '#4CBF5A', '🟪': '#9B5DE5', '🟧': '#F58A2E', '⬛': '#2B2B33', '⬜': '#F4F4F4', '🟫': '#8A5A3B', '🩷': '#F48FB1',
}

/** 3D 角色：不描白邊，只有一點往下的柔和陰影，像打了光的玩偶。 */
const SOFT = 'drop-shadow(0 0.9px 0.8px rgba(40,30,60,.28))'

const STICKER = 'drop-shadow(0 0 0.45px #fff) drop-shadow(0 0 0.45px #fff) drop-shadow(0 0 0.3px #fff) drop-shadow(0 0.8px 0.6px rgba(0,0,0,.3))'

/** 由 id 算一個固定的相位，讓每個角色呼吸的節奏不一樣。 */
function phase(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 1000
  return h / 159
}

export type Art = 'emoji' | '3d'

const codeOf = (e: string) => [...e.replace(/\uFE0F/g, '')].map((c) => c.codePointAt(0)!.toString(16)).join('-')

/** 主角圖：劇本寫 emoji: 'hero:<主角>/<姿勢>'，圖在 public/hero/<主角>/<姿勢>.png（npm run hero 產生）。 */
export const HERO_PREFIX = 'hero:'

/** 蛋切成兩半的時候，切口是鋸齒的裂縫（平平地切一刀看起來像碗，不像破掉的蛋）。 */
const isEgg = (emoji: string) => emoji === `${PROP_PREFIX}egg`
/** 裂縫的折線（角色自己的座標，圖的中心在 0,0）：上下切是橫的、左右切是直的，兩端剛好在蛋的邊上，兩半合起來對得上 */
function eggZig(half: string, cut: number, size: number): [number, number][] {
  const across = half === 'top' || half === 'bottom'
  // 蛋的輪廓：最寬的地方在 v 0.56、半寬 0.36；頂 0.041、底 0.961
  const q = cut < 0.56 ? (0.56 - cut) / 0.52 : (cut - 0.56) / 0.4
  const [from, to] = across ? [-0.36 * Math.sqrt(Math.max(0, 1 - q * q)), 0.36 * Math.sqrt(Math.max(0, 1 - q * q))] : [-0.455, 0.455]
  const N = 8
  return Array.from({ length: N + 1 }, (_, i) => {
    const along = from + ((to - from) * i) / N
    const off = i === 0 || i === N ? 0 : i % 2 ? 0.035 : -0.035
    return across ? [along * size, (cut - 0.5 + off) * size] : [off * size, along * size]
  })
}
const eggCrack = (half: string, cut: number, size: number) => eggZig(half, cut, size).map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ')
function eggHalf(half: string, cut: number, size: number) {
  const line = eggZig(half, cut, size)
  const [a, b] = [line[0], line[line.length - 1]]
  const far = half === 'top' || half === 'left' ? -size : size
  const ends = half === 'top' || half === 'bottom'
    ? [[-size, a[1]], ...line, [size, b[1]], [size, far], [-size, far]]
    : [[a[0], -size], ...line, [b[0], size], [far, size], [far, -size]]
  return `M${ends.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L')}Z`
}

/** 亮黃色、深色描邊的音符（🎵 一個、🎶 兩個連在一起） */
export function NightNote({ pair, size }: { pair: boolean; size: number }) {
  const d = pair
    ? 'M-2.9,-3.4 L3.6,-4.6 V2.6 a1.75,1.4 0 1 1 -1.2,-1.35 V-1.9 L-1.7,-1.1 V3.6 a1.75,1.4 0 1 1 -1.2,-1.35 Z'
    : 'M-0.2,-4.5 H1 C1.3,-2.6 3.9,-2.2 3,1 C2.7,-0.7 1.8,-1.2 1,-1.3 V3 a1.95,1.55 0 1 1 -1.2,-1.4 Z'
  return <path d={d} transform={`scale(${size / 10})`} fill="#FFE25A" stroke="#3A2A5E" strokeWidth="1.1" strokeLinejoin="round" paintOrder="stroke" />
}

/** 一個 emoji，置中在 (0,0)。3D 圖的四邊留白比 emoji 字多一點，放大一點才會一樣大。 */
function Emoji({ char, size, art, tint }: { char: string; size: number; art: Art; tint?: string }) {
  if (char.startsWith(HERO_PREFIX)) return <TintedImage href={`/hero/${char.slice(HERO_PREFIX.length)}.png`} size={size} css={tint} />
  // 自製道具圖（沒有合適 emoji 的東西）：跟主角圖一樣是 512×512、四周留 4%、底部對齊，emoji 與 3D 模式都畫同一張
  if (char.startsWith(PROP_PREFIX)) return <TintedImage href={propSrc(char)} size={size} css={tint} />
  const code = art === '3d' ? codeOf(char) : ''
  if (code && EMOJI_3D.has(code)) return <TintedImage href={`/emoji3d/${code}.png`} size={size * 1.08} css={tint} />
  return <Tinted css={tint} size={size}><text fontSize={size} textAnchor="middle" dominantBaseline="central">{char}</text></Tinted>
}
