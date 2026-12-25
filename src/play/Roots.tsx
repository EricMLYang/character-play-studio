import PartTale, { PartDoor } from './PartTale'
import { useEffect, useMemo, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'
import type { CharEntry, Progress } from '../types'
import { preloadVoice, say, stopSpeech, lasts } from '../lib/audio'
import { blip, boing, cheer, ladder, magic, tap, whoosh } from '../lib/sfx'
import { FIXED_LINES, LINES } from '../../shared/voice-lines.mjs'
import { RADICAL_FIXED, RADICAL_LINES } from '../../shared/radicals.mjs'
import { SOUND_LINES } from '../../shared/phonetics.mjs'
import { loadChar } from './Strokes'
import { familiesIn, familyFor, parseFamilyWant, foundIn, homesFor, nameFamilies, pickFinds, sizeOf, storyMembers, type Family, type FindRound } from './families'
import { PARTNERS } from './partners'
import { useDrag } from './useDrag'
import { stopAfter, type Stop, type StopGo } from './today'
import MeaningFx from './MeaningFx'
import Workshop from './Workshop'
import { Confetti, SubBar, hueVar } from './ui'

/**
 * 部首家族：一個部首原本是什麼字、怎麼變身成部首、家裡住了哪些字、它們有什麼共同點。
 *
 * - 大廳：每一家一棟房子，門牌是部首；最上面一條是「你的名字住在哪三家」
 * - 變身故事：圖 → 原本的字 → 變身成部首 → 家人一個一個出來（部首那幾筆亮藍色）→ 共同點。全程唸出來
 * - 找家人：三張字卡裡哪一張有這個部首？找到的家人飛進房子，記一筆 radical 紀錄
 *
 * 內容（每一家的故事、每個家人為什麼住這裡）在 shared/radicals.mjs，規則在 families.ts。
 */
type Screen = { kind: 'hall' } | { kind: 'story'; family: Family } | { kind: 'find'; family: Family } | { kind: 'done'; family: Family }
  | { kind: 'build'; family: Family; round: number }
type Stage = 'origin' | 'change' | 'members' | 'common' | 'end'

/** 句子之間的空拍 */
const BEAT = 360
const RATE = 0.8
/** 詞家族的故事最多介紹幾個詞 */
const STORY_MEMBERS_WORDS = 4

export default function Roots({ onScene, library, progress, want, path, onWalk, onFind, onPick, onBack }: {
  /** 今天的路：牠的家這一站做完就給「下一站」按鈕 */
  path: Stop[]
  onWalk: (go: StopGo) => void
  onScene: (char: string) => void
  library: CharEntry[]
  progress: Progress
  want?: string
  onFind: (family: string, char: string, ok: boolean, word?: string) => void
  onPick: (char: string) => void
  onBack: () => void
}) {
  const families = useMemo(() => familiesIn(library), [library])
  // want 可以是「字」（今天的路：開它的部首家）或「家族id:字」（字卡上點的那一家）
  const [film, setFilm] = useState<number>()
  const { family: wantFamily, char: wantChar } = parseFamilyWant(want)
  const [screen, setScreen] = useState<Screen>(() => {
    const family = wantFamily ? families.find((f) => f.id === wantFamily) : wantChar ? familyFor(wantChar, families) : undefined
    return family ? { kind: 'story', family } : { kind: 'hall' }
  })
  // 用 id 找：字庫重新整理後 families 是新的一批，手上這一家還是舊的那個物件，用 indexOf 會變成 -1、門牌沒有顏色
  const hue = (family: Family) => Math.max(0, families.findIndex((f) => f.id === family.id)) % 8
  const total = families.reduce((n, f) => n + foundIn(f, progress), 0)
  const toHall = () => { stopSpeech(); setScreen({ kind: 'hall' }) }
  const { stopDone, nextStop } = stopAfter(path, 'family')
  /** 做完牠的家這一站：大合照、蓋字做完的畫面都多一顆「下一站」 */
  const next = stopDone && nextStop ? { label: `下一站：${nextStop.icon} ${nextStop.title} →`, say: nextStop.say, go: () => { stopSpeech(); onWalk(nextStop.go) } } : undefined

  if (film !== undefined) return <PartTale index={film} progress={progress} onScene={onScene} back={() => setFilm(undefined)} />

  return (
    <div className="roots">
      <SubBar title="🏠 字的家族" stat={`找到 ${total} 個家人`}
        onBack={screen.kind === 'hall' ? onBack : toHall} backLabel={screen.kind === 'hall' ? '← 回首頁' : '← 回字的家族'} />
      {screen.kind === 'hall' && <PartDoor library={library} progress={progress} open={setFilm} />}
      {screen.kind === 'hall' && <Hall families={families} progress={progress} hue={hue} onOpen={(family) => setScreen({ kind: 'story', family })} />}
      {screen.kind === 'story' && (
        <Story key={screen.family.id} family={screen.family} lead={wantChar} progress={progress} hue={hue(screen.family)}
          onFind={() => setScreen({ kind: 'find', family: screen.family })} onHall={toHall} onPick={onPick} />
      )}
      {screen.kind === 'find' && (
        <Find key={screen.family.id} family={screen.family} families={families} progress={progress} hue={hue(screen.family)}
          onFind={onFind} onDone={() => setScreen({ kind: 'done', family: screen.family })} />
      )}
      {screen.kind === 'done' && (
        <Done family={screen.family} progress={progress} hue={hue(screen.family)}
          onAgain={() => setScreen({ kind: 'find', family: screen.family })} onHall={toHall}
          onBuild={() => setScreen({ kind: 'build', family: screen.family, round: 0 })} next={next} />
      )}
      {/* 第三幕：蓋字（只有部首家；聲音家、詞家族拆不出「管意思的那一塊」） */}
      {screen.kind === 'build' && (
        <Workshop key={`${screen.family.id}-${screen.round}`} family={screen.family} families={families} progress={progress} hue={hue(screen.family)}
          onFind={onFind} onHall={toHall} next={next} onAgain={() => setScreen({ kind: 'build', family: screen.family, round: screen.round + 1 })} />
      )}
    </div>
  )
}

/** 一個字一筆一筆寫出來；glow 的話部首那幾筆是藍色（筆順資料的 radStrokes 就是部首） */
function Glyph({ char, glow = false, color = '#2E2A26' }: { char: string; glow?: boolean; color?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    const host = box.current
    if (!host) return
    let alive = true
    setMissing(false)
    loadChar(char).then((data) => {
      if (!alive) return
      const size = Math.max(60, Math.min(host.clientWidth, host.clientHeight))
      const writer = HanziWriter.create(host, char, {
        width: size, height: size, padding: Math.round(size * 0.06),
        showCharacter: false, showOutline: false, strokeColor: color,
        radicalColor: glow ? '#0F7FA8' : null,
        strokeAnimationSpeed: 2.2, delayBetweenStrokes: 60,
        charDataLoader: () => data,
      })
      writer.animateCharacter()
    }).catch(() => { if (alive) setMissing(true) })
    return () => { alive = false; host.replaceChildren() }
  }, [char, glow, color])
  return <div className="roots-glyph" ref={box}>{missing && <span>{char}</span>}</div>
}

/** 門牌：部首變身後的樣子、聲音家與詞家族就是那個字 */
const shapeOf = (family: Family) => family.forms[family.forms.length - 1]
/** 找家人那句問話 */
const askOf = (family: Family) => family.kind === 'sound' ? SOUND_LINES.ask(family) : family.kind === 'word' ? RADICAL_FIXED.wordAsk : RADICAL_LINES.ask(family)
/** 大廳裡詞家族最多放幾家 */
const WORD_HOUSES = 12
const KIND_TITLE: Record<Family['kind'], string> = { radical: '🏠 部首的家：意思連得上', sound: '🔊 聲音的家：念起來像', word: '📚 詞的家：同一個字的詞' }

function Hall({ families, progress, hue, onOpen }: {
  families: Family[]
  progress: Progress
  hue: (family: Family) => number
  onOpen: (family: Family) => void
}) {
  const name = PARTNERS[0].name
  const homes = useMemo(() => nameFamilies(name, families), [name, families])
  const timers = useRef<number[]>([])
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => {
    say(RADICAL_FIXED.hello, RATE)
    preloadVoice([RADICAL_FIXED.hello, RADICAL_FIXED.nameHome, ...families.map((f) => f.kind === 'sound' ? SOUND_LINES.home(f) : f.kind === 'word' ? f.forms[0] : RADICAL_LINES.home(f))])
    return () => { clear(); stopSpeech() }
  }, [])
  const sayName = () => {
    clear()
    stopSpeech()
    let t = 0
    const lines = [RADICAL_FIXED.nameHome, ...homes.flatMap((h) => [h.char, RADICAL_LINES.home(h.family)])]
    for (const line of lines) { timers.current.push(window.setTimeout(() => say(line, RATE), t)); t += lasts(line) + BEAT }
  }
  return (
    <div className="roots-hall">
      {homes.length > 0 && (
        <div className="roots-name">
          <button className="roots-name-say" onClick={sayName} aria-label="聽你的名字住在哪裡">🔊</button>
          {homes.map((h) => (
            <button key={h.char} className="roots-name-home" style={{ ['--hue' as any]: hueVar(hue(h.family)) }}
              onClick={() => { tap(); onOpen(h.family) }} aria-label={`${h.char}住在${h.family.name}的家`}>
              <b>{h.char}</b><span>{h.family.emoji} {h.family.name}</span>
            </button>
          ))}
        </div>
      )}
      {(['radical', 'sound', 'word'] as const).map((kind) => {
        // 詞家族每個字都有一家，兩百多家攤開他挑不了：只放他看過的字，看最多次的在前，最多 WORD_HOUSES 家
        const group = kind === 'word'
          ? families.filter((f) => f.kind === 'word' && progress.watched[f.list[0].char])
            .sort((a, b) => (progress.watched[b.list[0].char]?.count || 0) - (progress.watched[a.list[0].char]?.count || 0)).slice(0, WORD_HOUSES)
          : families.filter((f) => f.kind === kind)
        if (!group.length) return null
        return (
          <section key={kind} className="roots-kind">
            <h3 className="roots-kind-title">{KIND_TITLE[kind]}</h3>
            <div className="roots-houses">
              {group.map((family) => {
                const found = foundIn(family, progress)
                const size = sizeOf(family)
                return (
                  <button key={family.id} className={'roots-house' + (found >= size ? ' full' : '')}
                    style={{ ['--hue' as any]: hueVar(hue(family)) }}
                    onClick={() => { tap(); say(kind === 'sound' ? SOUND_LINES.home(family) : kind === 'word' ? family.forms[0] : RADICAL_LINES.home(family), RATE); onOpen(family) }}>
                    <span className="roots-roof" aria-hidden />
                    <span className="roots-house-emoji" aria-hidden>{family.emoji}</span>
                    <b className="roots-house-shape">{shapeOf(family)}</b>
                    <span className="roots-house-name">{family.name}</span>
                    <span className="roots-house-count">{found >= size ? '👑 ' : ''}{found} / {size}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/**
 * 變身故事：一句一句唸、畫面跟著換。時間照音檔長度排，他按「跳過」就直接到結尾。
 * 家人那一排可以點，點了重唸那個字和它住這裡的原因。
 */
function Story({ family, lead, progress, hue, onFind, onHall, onPick }: {
  family: Family
  /** 從哪個字的字卡點進來：那個字第一個出場 */
  lead?: string
  progress: Progress
  hue: number
  onFind: () => void
  onHall: () => void
  onPick: (char: string) => void
}) {
  /** 故事裡出場的家人：部首家、聲音家是字；詞家族是詞（用詞的圖、詞的文字，不畫筆順） */
  const members = useMemo<{ char: string; emoji?: string; glyph: boolean }[]>(() => family.kind === 'word'
    ? family.words!.slice(0, STORY_MEMBERS_WORDS).map((w) => ({ char: w.text, emoji: w.emoji, glyph: false }))
    : storyMembers(family, progress, lead).map((c) => ({ char: c.char, emoji: c.emoji, glyph: true })), [family, lead, progress.watched])
  const [stage, setStage] = useState<Stage>('origin')
  const [shown, setShown] = useState(0)
  const timers = useRef<number[]>([])
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  const at = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)) }

  const play = () => {
    clear()
    stopSpeech()
    setStage('origin')
    setShown(0)
    let t = 300
    at(t, () => { say(family.intro, RATE); boing() })
    t += lasts(family.intro) + BEAT
    at(t, () => { setStage('change'); magic(); say(family.change, RATE) })
    t += Math.max(lasts(family.change), 1600) + BEAT
    at(t, () => setStage('members'))
    members.forEach((c, i) => {
      at(t, () => { setShown(i + 1); blip(); say(c.char, RATE) })
      t += Math.max(lasts(c.char), 600) + 200
      at(t, () => say(family.members[c.char], RATE))
      t += lasts(family.members[c.char]) + BEAT
    })
    at(t, () => { setStage('common'); cheer(); say(family.common, RATE) })
    t += lasts(family.common) + BEAT
    at(t, () => setStage('end'))
  }
  useEffect(() => {
    preloadVoice([family.intro, family.change, family.common, ...members.flatMap((c) => [c.char, family.members[c.char]])])
    play()
    return () => { clear(); stopSpeech() }
  }, [family.id])

  const skip = () => { clear(); stopSpeech(); setShown(members.length); setStage('end') }
  const replay = (c: { char: string }) => {
    stopSpeech()
    say(c.char, RATE)
    window.setTimeout(() => say(family.members[c.char], RATE), Math.max(lasts(c.char), 600) + 200)
  }
  const changed = stage !== 'origin'
  const origin = family.forms.length > 1 ? family.forms[0] : undefined
  const shapeColor = family.kind === 'radical' ? '#0F7FA8' : '#2E2A26'

  return (
    <div className={`roots-story stage-${stage}`} style={{ ['--hue' as any]: hueVar(hue) }}>
      <div className="roots-change">
        <span className="roots-picture" aria-hidden>{family.emoji}</span>
        {origin && <div className={'roots-origin' + (changed ? ' gone' : '')}><Glyph char={origin} color="#2E2A26" /></div>}
        {origin && <span className={'roots-arrow' + (changed ? ' on' : '')} aria-hidden>➜</span>}
        <div className={'roots-shape' + (changed || !origin ? ' on' : '')}>
          {/* 部首一出現就開始演自己的意思：三點水滴水、火字旁冒火（radicalFx.ts） */}
          {(changed || !origin) && (
            <MeaningFx family={family.id} on={family.kind === 'radical'} loop>
              <Glyph char={shapeOf(family)} color={shapeColor} />
            </MeaningFx>
          )}
          <span className="roots-shape-name">{family.name}</span>
        </div>
      </div>
      <div className="roots-members">
        {members.slice(0, shown).map((c) => (
          <button key={c.char} className={'roots-member' + (c.glyph ? '' : ' word')} onClick={() => replay(c)} aria-label={`${c.char}：${family.members[c.char]}`}>
            <span className="roots-member-emoji" aria-hidden>{c.emoji}</span>
            {c.glyph ? <Glyph char={c.char} glow={family.kind === 'radical'} /> : <b className="roots-member-word">{[...c.char].map((ch, i) => <span key={i} className={ch === family.forms[0] ? 'hit' : ''}>{ch}</span>)}</b>}
            <span className="roots-member-why">{family.members[c.char]}</span>
          </button>
        ))}
      </div>
      {stage === 'common' || stage === 'end' ? <p className="roots-common">{family.common}</p> : <p className="roots-common" aria-hidden />}
      <div className="roots-actions">
        {stage === 'end' ? (
          <>
            <button className="roots-btn" onClick={() => { tap(); play() }}>🔁 再看一次</button>
            <button className="roots-btn go next-stop" data-nudge={FIXED_LINES.guideNext} onClick={() => { tap(); onFind() }}>🔍 找家人</button>
            <button className="roots-btn" onClick={() => { tap(); onHall() }}>🏠 換一家</button>
          </>
        ) : (
          <button className="roots-btn" onClick={skip}>跳過 ⏭</button>
        )}
        {stage === 'end' && (
          <button className="roots-btn ghost" onClick={() => onPick(family.kind === 'word' ? family.forms[0] : members[0]?.char ?? family.forms[0])}>
            看「{family.kind === 'word' ? family.forms[0] : members[0]?.char}」的字卡
          </button>
        )}
      </div>
    </div>
  )
}

/** 找家人：三張字卡選一張有這個部首的，找到就飛進房子 */
function Find({ family, families, progress, hue, onFind, onDone }: {
  family: Family
  families: Family[]
  progress: Progress
  hue: number
  onFind: (family: string, char: string, ok: boolean, word?: string) => void
  onDone: () => void
}) {
  const [rounds] = useState<FindRound[]>(() => pickFinds(family, families, progress))
  const [index, setIndex] = useState(0)
  const [missed, setMissed] = useState<string[]>([])
  const [right, setRight] = useState(false)
  const [home, setHome] = useState<string[]>([])
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const round = rounds[index]
  const ask = askOf(family)
  const head = family.forms[0]
  /** 詞家族那句問話後面接那個字：「哪一個詞裡面有」＋「火」 */
  const askNow = () => { say(ask, RATE); if (family.kind === 'word') later(() => say(head, RATE), lasts(ask) + 120) }

  useEffect(() => {
    preloadVoice([ask, head, RADICAL_FIXED.play, ...rounds.flatMap((r) => [r.char, family.members[r.char], ...r.options])])
    say(RADICAL_FIXED.play, RATE)
    later(askNow, lasts(RADICAL_FIXED.play) + BEAT)
    return () => { timers.current.forEach(clearTimeout); stopSpeech() }
  }, [])

  // 字卡可以拖進房子裡（點一下照樣算）
  const house = useRef<HTMLButtonElement>(null)
  const pickRef = useRef<(c: string) => void>(() => {})
  const drag = useDrag({ target: () => house.current, onDrop: (c) => pickRef.current(c) })
  /** 連對幾題（答對的音一路往上爬） */
  const streak = useRef(0)

  // 每一家至少兩個家人（families.ts 的 MIN_MEMBERS），不會沒有題目
  if (!round) return null

  const pick = (char: string) => {
    if (right || missed.includes(char)) return
    stopSpeech()
    if (char !== round.char) {
      boing()
      streak.current = 0
      setMissed((m) => [...m, char])
      // 字：「這是水耶！」；詞：直接唸那個詞
      say(family.kind === 'word' ? char : LINES.feedNotThis(char), RATE)
      return
    }
    setRight(true)
    whoosh()
    if (missed.length === 0) { streak.current += 1; ladder(streak.current) }
    onFind(family.id, family.kind === 'word' ? head : char, missed.length === 0, family.kind === 'word' ? char : undefined)
    say(char, RATE)
    later(() => say(family.members[char], RATE), Math.max(lasts(char), 600) + 200)
    later(() => {
      setHome((h) => [...h, char])
      if (index + 1 >= rounds.length) { cheer(); onDone(); return }
      setIndex(index + 1)
      setMissed([])
      setRight(false)
      askNow()
    }, Math.max(lasts(char), 600) + 200 + lasts(family.members[char]) + 600)
  }

  pickRef.current = pick
  return (
    <div className="roots-find" style={{ ['--hue' as any]: hueVar(hue) }}>
      <button ref={house} className="roots-find-house" onClick={askNow} aria-label={ask}>
        <span className="roots-roof" aria-hidden />
        <div className="roots-find-shape"><Glyph char={shapeOf(family)} color={family.kind === 'radical' ? '#0F7FA8' : '#2E2A26'} /></div>
        <span className="roots-house-name">{family.name}的家 🔊</span>
        <span className="roots-find-home">{home.map((c) => <b key={c}>{c}</b>)}</span>
      </button>
      <div className="roots-find-cards">
        {round.options.map((c) => (
          <button key={`${index}-${c}`} disabled={missed.includes(c)} {...drag(c)}
            className={'roots-card' + (missed.includes(c) ? ' wrong' : '') + (right && c === round.char ? ' right' : '') + ([...c].length > 1 ? ' word' : '')}
            onClick={() => pick(c)} aria-label={c}>
            {right && c === round.char && family.kind === 'radical' ? <MeaningFx family={family.id}><Glyph char={c} glow /></MeaningFx>
              : <span className="roots-card-char">{[...c].map((ch, i) => <span key={i} className={right && ch === head && family.kind !== 'radical' ? 'hit' : ''}>{ch}</span>)}</span>}
          </button>
        ))}
      </div>
      <p className="roots-find-step">{index + 1} / {rounds.length}</p>
    </div>
  )
}

/** 家族大合照：這一家他找到的家人全部站出來 */
/** 做完今天的路上這一站之後的「下一站」（Roots 算好傳下來） */
export type NextStop = { label: string; say: string; go: () => void }

function Done({ family, progress, hue, onAgain, onHall, onBuild, next }: {
  family: Family
  progress: Progress
  hue: number
  onAgain: () => void
  onHall: () => void
  onBuild: () => void
  next?: NextStop
}) {
  const got = progress.radicals?.[family.id] || {}
  const found = family.kind === 'word'
    ? family.words!.filter((w) => got[w.text]).map((w) => ({ char: w.text, emoji: w.emoji }))
    : family.list.filter((c) => got[c.char]).map((c) => ({ char: c.char, emoji: c.emoji }))
  useEffect(() => {
    say(RADICAL_FIXED.allFound, RATE)
    const t = window.setTimeout(() => say(family.common, RATE), lasts(RADICAL_FIXED.allFound) + BEAT)
    const t2 = next ? window.setTimeout(() => say(next.say, RATE), lasts(RADICAL_FIXED.allFound) + lasts(family.common) + BEAT * 2) : 0
    return () => { clearTimeout(t); clearTimeout(t2); stopSpeech() }
  }, [])
  return (
    <div className="roots-done" style={{ ['--hue' as any]: hueVar(hue) }}>
      <Confetti />
      <div className="roots-photo">
        <span className="roots-roof" aria-hidden />
        <b className="roots-house-shape">{shapeOf(family)}</b>
        <div className="roots-photo-row">{found.map((c, i) => (
          <span key={c.char} className="roots-photo-member" style={{ ['--i' as any]: i }}>
            <span aria-hidden>{c.emoji}</span><b>{c.char}</b>
          </span>
        ))}</div>
      </div>
      <p className="roots-common">{family.common}</p>
      <div className="roots-actions">
        {next && <button className="roots-btn go next-stop" data-nudge={FIXED_LINES.guideNext} onClick={() => { tap(); next.go() }}>{next.label}</button>}
        {family.kind === 'radical' && <button className={'roots-btn' + (next ? '' : ' go')} onClick={() => { tap(); onBuild() }}>🔨 來蓋字</button>}
        <button className={'roots-btn' + (family.kind === 'radical' ? '' : ' go')} onClick={() => { tap(); onAgain() }}>🔍 再找一次</button>
        <button className="roots-btn" onClick={() => { tap(); onHall() }}>🏠 換一家</button>
      </div>
    </div>
  )
}
