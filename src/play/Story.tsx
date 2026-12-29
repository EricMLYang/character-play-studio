import {EXTRAS,SHELF_VOICE as V} from '../../shared/story-extras.mjs'
import { FIXED_LINES } from '../../shared/voice-lines.mjs'
import {taiwanDay} from '../../shared/domain.mjs'
import {readItem,writeItem} from '../lib/deviceStore'
import {SHELF_KEY,beatBefore,bookmark,emptyShelf,reviewBook,tabs,unlocked,visibleBooks,type ShelfState,type Tab} from './storyShelf'
import SecretShow from './bonus/SecretShow'
import { questFor } from '../../shared/adventures.mjs'
import BonusShow from './bonus/BonusShow'
import { editions } from './bonus/registry'
import type { Edition } from './bonus/types'
import { bonusLines } from '../../shared/bonuses.mjs'
import PartTale, { availableFilms } from './PartTale'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CharEntry, Progress, StoryAnswer } from '../types'
import AnimPlayer from '../anim/AnimPlayer'
import { PROP_PREFIX, propSrc, type Clip } from '../anim/clip'
import { hasScenes, loadScenes, type Scenes } from '../story/scenes'
import { loadPlayer } from '../story/films/load'
import { lineOf } from '../story/scene'
import { preloadVoice, say, stopSpeech, lasts } from '../lib/audio'
import { withName } from '../lib/playerName'
import { blip, cheer, magic, tap, whoosh } from '../lib/sfx'
import { BLANK, STORY_FIXED, advances, askLead, beatOf, coverOf, filled, isChoice, type ChoicePage, type Story as Tale, type StoryOption } from '../../shared/stories.mjs'
import { FEW_OPEN, nearFirst, freeChoice, litIndex, missing, nextBook, shelfOf, yourTurn, type Book } from './stories'
import { gateQuestions, type GateQuestion } from './gateRules'
import Gate from './Gate'
import PushPart from './PushPart'
import ReadAloud, { canEcho } from './ReadAloud'
import { PushPower } from '../story/power'
import { playMusic } from '../lib/music'
import { Confetti, SubBar, emojiArt } from './ui'
import { stopAfter, type Stop, type StopGo } from './today'
import { holdCelebrations } from './hold'
import { runClock } from '../lib/frameClock'
import { BREAKFAST, BREAKFAST_STORY } from '../../shared/breakfast.mjs'

/**
 * 故事屋：他讀的字，決定故事怎麼演（為什麼做、故事怎麼寫在 shared/stories.mjs）。
 *
 * 一本故事一頁一頁走：
 *   讀的頁  演這一段、唸這一句，字跟著聲音一個一個亮；演完按「下一頁」
 *   選的頁  句子留一個空格，下面幾張卡片**只有字**（沒有圖、不唸）。他選了，字跳進空格、唸出整句，
 *           然後那個字的意思演出來。幫不上忙的那幾種是最好笑的，演完回來再選一次
 *   讀完    這本的貼紙簿：每一種結果一張，沒看過的是問號——想收齊就要回來把別的字也讀一遍
 *
 * 讀完過一遍的故事再讀，換他先讀（stories.ts 的 yourTurn）：字先出來、不唸，他讀好了按一下才演。
 * 任何時候點句子裡的字都會唸那個字。
 *
 * 舞台是識字動畫同一個播放器（AnimPlayer），每一段戲是一份沒有國字的劇本（src/story/scenes/）。
 * 紀錄：每看到一種結果記一筆 story（貼紙）、讀完記一筆 story done；自己選對字記一筆 book（算「在詞裡讀到」那顆星）。
 */
type Step = 'bonus' | 'cover' | 'wait' | 'play' | 'held' | 'choose' | 'filled' | 'push' | 'done'
type Reading = { book: Book; scenes: Scenes; turn: boolean; had: Set<string> }

const RATE = 0.85
const PUNCT = /[。！？，]/

/** 讀完要唸給他聽的那一句：他剛剛選出來的結局（翻到讀完頁時 picked 已經清掉，從選過的字找回來） */
function endingOf(tale: Tale, tried: Record<string, string[]>) {
  const page = tale.pages.filter(isChoice).at(-1)
  return page?.options.find((o) => o.char === tried[page.id]?.at(-1))?.text ?? tale.title
}

export default function Story({ guided: guiding = false, want, onAdventure, onScene, library, progress, path, onWalk, onPick, onBack, onBreakfast, onSticker, onDone, onAnswer, onGate, onRead }: {
  /** 帶路中（guide.ts）：讀完、返回都回首頁 */
  guided?: boolean
  /** 進來要直接打開的那本：帶路的下一步，或首頁那張新書封面 */
  want?: string
  onAdventure: (id:string)=>void
  onScene: (char: string) => void
  library: CharEntry[]
  progress: Progress
  /** 今天的路：讀完一本就給「下一站」按鈕 */
  path: Stop[]
  onWalk: (go: StopGo) => void
  /** 打開一個字的字卡（還沒認識、擋住故事的那幾個字） */
  onPick: (char: string) => void
  onBack: () => void
  onBreakfast: () => void
  /** 看到一種結果（一張貼紙） */
  onSticker: (story: string, beat: string) => void
  /** 讀完一遍 */
  onDone: (story: string) => void
  /** 過三關的每一題第一下點了什麼 */
  onAnswer: (answer: Omit<StoryAnswer, 'at'>) => void
  /** 過三關過了；skip 是家長長按放行 */
  onGate: (skip: boolean) => void
  /** 他自己選了讓故事往下走的字：text 是填好的整句，ok 是第一次就選到 */
  onRead: (text: string, char: string, ok: boolean) => void
}) {
  // 進來那一刻決定：第五本讀完帶路就結束了，讀到一半不能換一套按鈕
  const [guided] = useState(guiding)
  // 只放有戲可以演的故事（文字寫好、場景還沒寫的先不上架）
  const shelf = useMemo(() => shelfOf(library, progress).filter((b) => hasScenes(b.story.id)), [library, progress])
  const [tab,setTab]=useState<Tab>('all')
  const [secret,setSecret]=useState('')
  const [local,setLocal]=useState<ShelfState>(emptyShelf)
  const [loaded,setLoaded]=useState(false)
  const [saveFailed,setSaveFailed]=useState(false)
  useEffect(()=>{
    let live=true
    void readItem<ShelfState>(SHELF_KEY).then(state=>{
      if(!live)return
      if(state && Array.isArray(state.recent)&&Array.isArray(state.hearts)&&state.marks)setLocal(state)
      setLoaded(true)
    })
    return ()=>{live=false}
  },[])
  useEffect(()=>{
    if(loaded)void writeItem(SHELF_KEY,local).catch(()=>setSaveFailed(true))
  },[local,loaded])
  const day=taiwanDay()
  const recommend=useMemo(()=>reviewBook(shelf,progress,day),[shelf,progress,day])
  const [section, setSection] = useState<'books' | 'bonus' | 'parts'>('books')
  const [special, setSpecial] = useState<Edition>()
  const suggested = useMemo(() => nextBook(shelf), [shelf])
  const [film, setFilm] = useState<number>()
  const [reading, setReading] = useState<Reading | null>(null)
  const [at, setAt] = useState(0)
  const [step, setStep] = useState<Step>('cover')
  /** 過三關（gateRules.ts）：進故事屋時、打開一本書時各看一次。open 是過了之後要打開的那本，進門那次沒有 */
  const [gate, setGate] = useState<{ questions: GateQuestion[]; open?: () => void } | undefined>(() => {
    if (guided) return
    const questions = gateQuestions(library, progress)
    return questions && { questions }
  })
  const [encore, setEncore] = useState(false)
  /** 舞台上現在是哪一段戲；run 每加一就從頭演一次 */
  const [beat, setBeat] = useState('')
  /** 接著讀時，這一段直接停在最後一格（beatBefore） */
  const [resting, setResting] = useState('')
  const [run, setRun] = useState(0)
  const [t, setT] = useState(0)
  const [picked, setPicked] = useState<StoryOption | null>(null)
  /** 他剛剛把部件推回去的力氣（PushPart.tsx） */
  const [power, setPower] = useState(.5)
  /** 這一遍每個選的頁選過哪幾個字 */
  const [tried, setTried] = useState<Record<string, string[]>>({})
  /** 剛剛點的那個字（跳一下） */
  const [poked, setPoked] = useState(-1)
  const openingId = useRef(0)
  /** 進來要直接打開的那本；direct 是帶路打開的（讀完、返回都回首頁，不進書架） */
  const wanted = want ? shelf.find((b) => b.story.id === want && b.open) : undefined
  const direct = guided ? wanted : undefined
  const opened = useRef(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  const asked = useRef(false)

  const tale = reading?.book.story
  const page = tale?.pages[at]
  const clip: Clip | undefined = reading?.scenes[beat]
  /** 書架上的那一本會跟著紀錄更新（貼紙一拿到就亮） */
  const book = reading ? shelf.find((b) => b.story.id === reading.book.story.id) ?? reading.book : undefined

  useEffect(() => {
    preloadVoice([...Object.values(STORY_FIXED), ...shelf.map((b) => b.story.title)])
    if (!gate && !wanted) say(STORY_FIXED.storyHello, RATE)
    // 他還在挑書的時候，先把關節動畫共用的播放器載好；每一本的戲等他打開才載（films/load.ts）
    const warm = window.setTimeout(() => { loadPlayer().catch(() => {}) }, 600)
    return () => { clearTimeout(warm); openingId.current++; clear(); stopSpeech(); holdCelebrations(false) }
  }, [])
  // 故事還在演的時候，加冕、寶箱先等（跟魔法筆一樣）；讀完或回書架就放行
  useEffect(() => { holdCelebrations(Boolean(gate) || (Boolean(reading) && step !== 'done')) }, [gate, reading, step])

  /** 走到第 i 頁 */
  const enter = (r: Reading, i: number) => {
    clear()
    stopSpeech()
    setAt(i)
    setPicked(null)
    setPoked(-1)
    const next = r.book.story.pages[i]
    if (!next) { finish(r); return }
    if (isChoice(next)) { ask(next, 300); return }
    setResting('')
    setBeat(next.id)
    setRun((n) => n + 1)
    setT(0)
    setStep(r.turn ? 'wait' : 'play')
  }

  /** 選的頁：舞台停在上一段的最後一格，唸空格前面那一段，再請他選 */
  const ask = (p: ChoicePage, delay: number, line?: string) => {
    setStep('choose')
    let w = delay
    if (line) { later(() => say(line, RATE), w); w += lasts(line) + 250 }
    const lead = askLead(p)
    if (lead) { later(() => say(lead, RATE), w); w += lasts(lead) + 250 }
    if (!line && special && !asked.current) {
      later(() => say(special.invite, RATE), w)
      w += lasts(special.invite) + 250
    }
    if (!line) {
      const prompt = asked.current ? STORY_FIXED.storyChooseShort : STORY_FIXED.storyChoose
      asked.current = true
      later(() => say(prompt, RATE), w)
      w += lasts(prompt)
    }
    // 一直沒選：再提醒一次（只提醒一次，不催）
    later(() => say(STORY_FIXED.storyChooseShort, RATE), w + 9000)
  }

  // 保留完整的本頁選字，續讀時不再送出同一筆作答。捷徑與重播不能蓋掉原書籤。
  useEffect(()=>{
    if(!tale||!page||encore||step==='done'||step==='cover')return
    const mark={page:page.id,bonus:!!special,tried,picked:picked?.char}
    setLocal(prev=>({...prev,marks:{...prev.marks,[tale.id]:mark}}))
  },[tale,page,special,tried,picked,encore,step])

  useEffect(() => {
    // 該過三關的先過，過了就打開他點的那本
    if (!loaded || !wanted || gate || opened.current) return
    opened.current = true
    begin(wanted, undefined, bookmark(wanted, local) ? 'resume' : 'start', true)
  }, [loaded, gate])

  const showSecret=(b:Book)=>{
    if(!unlocked(b))return
    clear();stopSpeech();setSecret(b.story.id)
  }
  const begin = (b: Book, bonus?: Edition, mode:'start'|'resume'|'album'|'last'|'review'='start', passed=false) => {
    // 讀到一半的接著讀、翻貼紙簿不用過關；要看新的一本才要
    const questions=passed||guided||mode==='resume'||mode==='album'?undefined:gateQuestions(library,progress)
    if(questions){
      tap();clear();stopSpeech()
      setGate({questions,open:()=>begin(b,bonus,mode,true)})
      return
    }
    const saved=mode==='resume'?bookmark(b,local):undefined
    if(saved?.mark.bonus)bonus=editions.find(e=>e.id===b.story.id)
    const shortcut=mode==='album'||mode==='last'||mode==='review'
    setSpecial(bonus)
    if (bonus) preloadVoice(bonusLines(bonus))
    tap()
    clear()
    stopSpeech()
    const turn = yourTurn(b)
    setStep('cover')
    setEncore(shortcut)
    setTried(saved?.mark.tried??{})
    setPicked(null)
    asked.current = false
    setBeat('')
    const tale = b.story
    preloadVoice(tale.pages.flatMap((p) => (isChoice(p) ? [askLead(p), ...p.options.flatMap((o) => [o.char, filled(p, o), o.text])] : [p.text, ...p.text])))
    const intro=saved?V.resume:bookmark(b,local)?V.restart:tale.title
    if(!shortcut)say(intro,RATE)
    const opening=lasts(intro)+350
    if (turn && !saved && !shortcut) later(() => say(STORY_FIXED.storyYourTurn, RATE), opening)
    const wait = opening + (turn && !saved && !shortcut ? lasts(STORY_FIXED.storyYourTurn) + 200 : 0)
    const started = performance.now()
    const id = ++openingId.current
    void loadScenes(tale.id).catch(() => undefined).then((scenes) => {
      // 已返回分類或改選另一本時，舊的載入結果不能再把書打開。
      if (id !== openingId.current) return
      // 戲載不進來（檔案壞了、離線時還沒快取到）：回書架，不要卡在封面；帶路的孩子回首頁，不要丟在整面鎖住的書架前
      if (!scenes) { clear(); stopSpeech(); if (direct) onBack(); else setReading(null); return }
      const r: Reading = { book: b, scenes, turn, had: new Set(b.stickers.filter((s) => s.got).map((s) => s.beat)) }
      setReading(r)
      setAt(-1)
      later(() => {
        whoosh()
        if(shortcut){
          const target=mode==='last'?b.stickers.find(s=>!s.got)?.beat:undefined
          const i=tale.pages.findIndex(p=>isChoice(p)&&p.options.some(o=>
            mode==='review'?o.char===recommend?.char:beatOf(p,o)===target))
          if(i<0){album();say(V.collection,RATE)}
          else {
            setAt(i)
            if(mode==='review'&&recommend){
              say(V.review,RATE)
              ask(tale.pages[i] as ChoicePage,lasts(V.review)+200,recommend.char)
            }else ask(tale.pages[i] as ChoicePage,250,V.missing)
          }
          return
        }
        setLocal(prev=>({...prev,recent:[tale.id,...prev.recent.filter(id=>id!==tale.id)].slice(0,12)}))
        if(saved?.option){
          setAt(saved.index);setPicked(saved.option)
          if(bonus?.shots[saved.option.char])setStep('bonus')
          else playOption(tale.pages[saved.index] as ChoicePage,saved.option)
        }else {
          if(saved&&isChoice(tale.pages[saved.index])){
            const was=beatBefore(b,saved.index,saved.mark.tried)
            if(was){setBeat(was);setResting(was)}
          }
          enter(r,saved?.index??0)
        }
      }, shortcut?0:Math.max(0, wait - (performance.now() - started)))
    })
    // 封面先出來（scenes 還沒到之前也有東西看）
    setReading({ book: b, scenes: {}, turn, had: new Set() })
    setAt(-1)
  }

  /** 這一段演完了 */
  const live = useRef({ reading, at, picked, tried })
  live.current = { reading, at, picked, tried }
  const ended = () => {
    const { reading: r, at: i, picked: opt, tried: done } = live.current
    const p = r?.book.story.pages[i]
    if (!r || !p) return
    if (!isChoice(p) || !opt) { setStep('held'); return }
    const through = encore || (p.all ? p.options.every((o) => (done[p.id] ?? []).includes(o.char)) : Boolean(opt.ok))
    if (through) {
      setStep('held')
      if (encore) later(() => say(STORY_FIXED.storyAlbum, RATE), 300)
      return
    }
    setPicked(null)
    ask(p, 350, p.all ? STORY_FIXED.storyMore : STORY_FIXED.storyAgain)
  }

  const playOption = (p: ChoicePage, opt: StoryOption) => {
    magic()
    setResting('')
    setBeat(beatOf(p, opt))
    setRun(n => n + 1)
    setT(0)
    setStep('play')
  }

  /** 他選了一個字：跳進空格、唸整句，然後演那個字 */
  const pick = (p: ChoicePage, opt: StoryOption) => {
    if (step !== 'choose' || !reading || !tale) return
    clear()
    stopSpeech()
    blip()
    const before = tried[p.id] ?? []
    setTried({ ...tried, [p.id]: [...before, opt.char] })
    setPicked(opt)
    setStep('filled')
    onSticker(tale.id, beatOf(p, opt))
    if (!encore && advances(p, opt)) onRead(filled(p, opt), opt.char, p.all ? true : before.length === 0)
    const text = filled(p, opt)
    later(() => say(text, RATE), 200)
    later(() => {
      if (special && special.shots[opt.char]) setStep('bonus')
      else if (opt.by) setStep('push')
      else playOption(p, opt)
    }, 200 + lasts(text) + 300)
  }

  // 換結局只重演選項。沿用原來的貼紙簿，回去時不再送完讀或出題。
  const changeEnding = (p: ChoicePage) => {
    clear()
    stopSpeech()
    setEncore(true)
    if (!tale) return
    setAt(tale.pages.indexOf(p))
    setPicked(null)
    setBeat('')
    ask(p, 250)
  }
  const album = () => {
    clear()
    stopSpeech()
    setStep('done')
  }
  const turnPage = () => { if (!reading) return; tap(); whoosh(); enter(reading, at + 1) }
  const replay = () => {
    tap()
    clear()
    stopSpeech()
    if (special && picked && special.shots[picked.char]) { setStep('bonus'); return }
    setRun(n => n + 1)
    setT(0)
    setStep('play')
  }
  const reveal = () => { tap(); setStep('play') }

  const finish = (r: Reading) => {
    setLocal(prev=>{
      const marks={...prev.marks}
      delete marks[r.book.story.id]
      return {...prev,marks}
    })
    setStep('done')
    cheer()
    onDone(r.book.story.id)
  }
  const { stopDone, nextStop } = stopAfter(path, 'read')
  const walk = useRef({ stopDone, nextStop })
  walk.current = { stopDone, nextStop }
  /** 這一遍新拿到的貼紙 */
  const fresh = reading && book ? book.stickers.filter((s) => s.got && !reading.had.has(s.beat)).map((s) => s.beat) : []
  // 背景音樂跟著翻頁一直放，讀完（要錄音、聽他唸）就收掉
  const music = reading && step !== 'done' ? tale?.music : undefined
  useEffect(() => (music ? playMusic(music) : undefined), [music])
  useEffect(() => {
    if (step !== 'done' || !book) return
    let w = 500
    const line = (text: string) => { later(() => say(text, RATE), w); w += lasts(text) + 300 }
    if (encore) {
      if(unlocked(book)&&fresh.length)line(V.ready)
      return
    }
    line(STORY_FIXED.storyDone)
    if (fresh.length) line(STORY_FIXED.storyNewSticker)
    if (canEcho && book.story.echo) line(STORY_FIXED.storyAloud)
    // 帶路時大按鈕是「完成」，就不要再說「再讀一次，選別的字」
    if (guided) { if (!missing(book)) line(STORY_FIXED.storyAll); return }
    line(missing(book) ? STORY_FIXED.storyUnseen : STORY_FIXED.storyAll)
    if(unlocked(book)){line(V.ready);return}
    if (book.story.pages.some(freeChoice)) line(STORY_FIXED.storyEncore)
    if (book.story.id === BREAKFAST_STORY) line(BREAKFAST.invite)
    const { stopDone: done, nextStop: next } = walk.current
    const adventure=questFor('stories',book.story.id)
    if(adventure)line(adventure.ask)
    else if (done && next) line(next.say)
  }, [step])

  const leave = () => {
    openingId.current++; clear(); stopSpeech()
    if (direct) { onBack(); return }
    setReading(null); setStep('cover'); setBeat('')
  }
  const backTo = direct ? '← 回首頁' : '← 故事屋'
  /** 點句子裡的一個字：唸那個字（正在演的時候不搶話） */
  const poke = (c: string, i: number) => {
    if (step === 'play' || step === 'filled' || PUNCT.test(c) || c === BLANK) return
    stopSpeech()
    say(c, RATE)
    setPoked(i)
    later(() => setPoked(-1), 500)
  }
  const locked = (b: Book) => {
    clear()
    stopSpeech()
    let w = 0
    for (const text of [STORY_FIXED.storyLocked, ...b.need]) { later(() => say(text, RATE), w); w += lasts(text) + 250 }
  }

  if(secret)return <SecretShow id={secret} back={()=>setSecret('')}/>
  if (gate) {
    const through = (skip: boolean) => { onGate(skip); setGate(undefined); gate.open?.() }
    return <Gate questions={gate.questions} library={library} onAnswer={onAnswer}
      onPass={() => through(false)} onSkip={() => through(true)}
      onBack={() => { if (gate.open) { setGate(undefined); leave() } else onBack() }} />
  }

  if (film !== undefined) return <PartTale index={film} progress={progress} onScene={onScene} back={() => setFilm(undefined)} />

  // ---------- 書架 ----------
  if (!reading || !tale || !book) {
    const bonuses = editions.flatMap(edition => {
      const book = shelf.find(b => b.story.id === edition.id && b.open)
      return book ? [{ edition, book }] : []
    })
    const films = availableFilms(library, progress)
    const sections = [
      ['books', '📚', STORY_FIXED.shelfBooks, shelf.length],
      ['bonus', '🎬', STORY_FIXED.shelfBonus, bonuses.length],
      ['parts', '🧩', STORY_FIXED.shelfParts, films.length],
    ] as const
    const active = sections.find(([id, , , count]) => id === section && count) ?? sections.find(s => s[3]) ?? sections[0]
    const category = active[0]
    // 打得開的還很少（剛開始玩）：能讀的、快要能讀的排前面。不然第一眼是整面鎖住的新書
    const few=shelf.filter(b=>b.open).length<FEW_OPEN
    const shown=few&&tab==='all'?nearFirst(shelf):visibleBooks(shelf,local,tab)
    const stat = category === 'books' ? `${shelf.filter(b => b.count > 0).length} / ${shelf.length} 本` : `${active[3]} 部`
    return (
      <div className="story">
        <SubBar title="📚 故事屋" stat={active[3] ? stat : undefined} onBack={onBack} />
        {sections.filter(s => s[3]).length > 1 && <nav className="story-sections" aria-label="故事分類">
          {sections.map(([id, icon, label, count]) => count > 0 && (
            <button key={id} aria-pressed={category === id} onClick={() => {
              clear(); stopSpeech(); setSection(id); say(label, RATE)
            }}><span aria-hidden>{icon}</span>{label}</button>
          ))}
        </nav>}
        {category==='books'&&<nav className="shelf-tools" aria-label="挑故事">
          {(Object.keys(tabs) as Tab[]).map(id=><button key={id} aria-pressed={tab===id}
            onClick={()=>{clear();setTab(id);say(visibleBooks(shelf,local,id).length?V[id]:id==='hearts'?V.empty:V.none,RATE)}}><span>{tabs[id].split(' ')[0]}</span> {tabs[id].split(' ')[1]}</button>)}
          {recommend&&<button className="shelf-review" aria-label={'複習「'+recommend.char+'」'} onClick={()=>begin(recommend.book,undefined,'review')}><img src={coverSrc(recommend.book.story)} alt=""/>{recommend.char}</button>}
        </nav>}
        {saveFailed&&<span role="status">{V.failed}</span>}
        {!active[3] && <p className="story-empty">故事還在路上！</p>}
        <div key={category+tab} className={'story-shelf' + (category === 'books' ? '' : ' story-shows')}>
          {category === 'bonus' && bonuses.map(({ edition, book }) => {
            const resume=bookmark(book,local)?.mark.bonus
            return (
            <article className="story-book" key={edition.id}>
              <button className="story-cover bonus-door" data-story={edition.id} onClick={() => begin(book, edition,resume?'resume':'start')}>
                <span className="story-cover-art" aria-hidden><svg viewBox="-130 -130 260 260"><edition.Cover/></svg></span>
                <b className="story-cover-title">{book.story.title}</b>
                <span className="story-cover-tag">{resume?'▶ 接著讀':'▶ 加演版'}</span>
              </button>
              {resume&&<button className="shelf-link" onClick={()=>begin(book,edition)}>↻ 從頭讀</button>}
            </article>
          )})}
          {category === 'parts' && films.map(({ film, index, score }) => (
            <article className="story-book" key={film.hero}>
              <button className="story-cover" onClick={() => { clear(); stopSpeech(); setFilm(index) }}>
                <span className="story-cover-art" aria-hidden>
                  <img src={'/hero/' + film.hero + '/' + film.cover + '.png'} alt="" draggable={false}/>
                </span>
                <b className="story-cover-title">{film.title}</b>
                <span className="story-cover-tag">⭐ {score}　▶</span>
              </button>
            </article>
          ))}
          {category==='books'&&!shown.length&&<p className="shelf-empty">{tab==='hearts'?V.empty:V.none}</p>}
          {category === 'books' && loaded && shown.map((b) => {
            const id=b.story.id
            const saved=bookmark(b,local)
            const liked=local.hearts.includes(id)
            const gift=unlocked(b)
            const last=b.count>0&&missing(b)===1
            const open=()=>{
              if(!b.open)return locked(b)
              if(tab==='gifts'&&gift)return showSecret(b)
              if(tab==='last'&&last)return begin(b,undefined,'last')
              begin(b,undefined,saved?'resume':'start')
            }
            return (
            <article key={b.story.id} className={'story-book' + (b.open ? '' : ' locked') + (suggested === b ? ' next' : '')}>
              <div className="shelf-card">
              <button className="story-cover" onClick={open} aria-label={b.open ? `讀「${b.story.title}」` : `「${b.story.title}」還沒打開`}>
                <span className="story-cover-art" aria-hidden>
                  <img loading="lazy" src={coverSrc(b.story, b.open)} alt="" draggable={false} />
                  <Emoji lazy emoji={b.story.emoji} className="story-cover-emoji" />
                </span>
                <b className="story-cover-title">{b.story.title}</b>
                <span className="story-cover-tag">{!b.open ? (few ? `🔒 再認識 ${b.need.length} 個字` : '🔒') : tab==='gifts'&&gift?'🎁 看彩蛋':tab==='last'&&last?'⭐ 補貼紙':saved?'▶ 接著讀 '+(saved.index+1)+'/'+b.story.pages.length : b.count === 0 ? '🆕 新故事' : missing(b) ? `讀過 ${b.count} 次` : '👑 全部找到'}</span>
              </button>
              <button className="shelf-star" aria-pressed={liked} aria-label={'最愛「'+b.story.title+'」'}
                onClick={()=>{
                  setLocal(prev=>({...prev,hearts:liked?prev.hearts.filter(k=>k!==id):[id,...prev.hearts]}))
                  say(liked?V.unlike:V.like,RATE)
                }}>{liked?'♥':'♡'}</button>
              </div>
              {saved&&<button className="shelf-link" onClick={()=>begin(b,saved.mark.bonus?editions.find(e=>e.id===id):undefined)}>↻ 從頭讀</button>}
              {tab==='gifts'&&!gift&&<button className="shelf-link" onClick={()=>say(V.locked,RATE)}>🔒 {missing(b)} 張</button>}
              {gift&&tab!=='gifts'&&<button className="shelf-link gift" onClick={()=>showSecret(b)}>🎁 {EXTRAS[id].title}</button>}
              {b.open
                ? <button disabled={!b.count} onClick={()=>begin(b,undefined,last?'last':'album')} className="story-stickers" aria-label={`貼紙 ${b.stickers.filter((s) => s.got).length} / ${b.stickers.length}`}>
                    {b.stickers.map((s) => <span key={s.beat} className={'story-dot' + (s.got ? ' got' : '')} aria-hidden>{s.got ? <Emoji lazy emoji={s.emoji} /> : '?'}</span>)}
                  </button>
                : <div className="story-need">
                    <span>先認識</span>
                    {(few?b.need.slice(0,4):b.need).map((c) => <button key={c} className="story-need-char" onClick={() => { tap(); onPick(c) }} aria-label={`看「${c}」的字卡`}>{c}</button>)}
                  </div>}
            </article>
          )})}
        </div>
      </div>
    )
  }

  // ---------- 讀完：貼紙簿 ----------
  if (step === 'done') {
    const adventure=guided?undefined:questFor('stories',tale.id)
    const left = missing(book)
    return (
      <div className="story">
        <SubBar title={`📚 ${tale.title}`} onBack={leave} backLabel={backTo} />
        <div className="story-done">
          <Confetti />
          <b className="story-done-title"><img src={coverSrc(tale)} alt="" draggable={false} />讀完了！</b>
          <div className="story-album">
            {book.stickers.map((s, i) => (
              <button key={s.beat} className={'story-sticker' + (s.got ? ' got' : '') + (fresh.includes(s.beat) ? ' fresh' : '')} style={{ ['--i' as any]: i }}
                onClick={()=>{
                  const i=tale.pages.findIndex(p=>isChoice(p)&&p.options.some(o=>beatOf(p,o)===s.beat))
                  const p=tale.pages[i]
                  if(!p||!isChoice(p))return
                  if(!s.got){changeEnding(p);return}
                  const option=p.options.find(o=>beatOf(p,o)===s.beat)!
                  clear();stopSpeech();setEncore(true);setAt(i);setPicked(option)
                  if(special?.shots[s.char])setStep('bonus')
                  else playOption(p,option)
                }} aria-label={s.got ? s.char : '還沒找到的貼紙'}>
                <span className="story-sticker-art" aria-hidden>{s.got ? <Emoji emoji={s.emoji} /> : '?'}</span>
                <b>{s.got ? s.char : ''}</b>
              </button>
            ))}
          </div>
          {tale.echo && !encore && <ReadAloud hero={tale.echo} line={endingOf(tale, tried)} faces={tale.id === 'whoami' ? ['unmask', 'show'] : undefined} />}
          <p className="story-done-note">{left ? `還有 ${left} 張貼紙沒找到，試試別的字！` : '這本的貼紙全部找到了！'}</p>
          <div className="story-actions">
            {guided&&<button className="story-btn go pulse" data-nudge={FIXED_LINES.guideNext} onClick={()=>{tap();leave()}}>完成 ✓</button>}
            {!guided&&unlocked(book)&&<button className="story-btn go" onClick={()=>showSecret(book)}>🎁 {EXTRAS[tale.id].title}</button>}
            {adventure && <button className="story-btn go story-adventure" onClick={()=>{tap();clear();stopSpeech();onAdventure(adventure.id)}}>
              {adventure.icon} {adventure.title} →
            </button>}
            {tale.pages.filter(freeChoice).map(p => (
              <button key={p.id} className="story-btn" onClick={() => changeEnding(p)}>🌈 換結局</button>
            ))}
            {!guided && tale.id === BREAKFAST_STORY && (
              <button className="story-btn go" onClick={() => { tap(); clear(); stopSpeech(); onBreakfast() }}>🥞 怪獸早餐店 →</button>
            )}
            <button className={'story-btn' + (left && !guided ? ' go' : '')} onClick={() => begin(book, special)}>🔁 再讀一次</button>
            {guided ? null : stopDone && nextStop
              ? <button className="story-btn go next-stop" data-nudge={FIXED_LINES.guideNext} onClick={() => { tap(); clear(); stopSpeech(); onWalk(nextStop.go) }}>下一站：{nextStop.icon} {nextStop.title} →</button>
              : <button className="story-btn" onClick={() => { tap(); leave() }}>📚 選別本</button>}
          </div>
        </div>
      </div>
    )
  }

  // ---------- 一頁 ----------
  const choice = page && isChoice(page) ? page : undefined
  const text = withName(!page ? '' : !isChoice(page) ? page.text : (step === 'filled' || step === 'push') && picked ? filled(page, picked) : picked ? picked.text : page.ask)
  const line = clip ? lineOf(clip) : undefined
  const lit = step === 'play' && line ? litIndex(text, t - line.at, lasts(line.say) / 1000) : -1
  const done = choice ? tried[choice.id] ?? [] : []
  const last = at + 1 >= tale.pages.length

  return (
    <div className={`story step-${step}`}>
      <SubBar title={`📚 ${tale.title}`} stat={at >= 0 ? `${at + 1} / ${tale.pages.length}` : undefined} onBack={encore ? album : leave} backLabel={encore ? "看貼紙 →" : backTo} />
      {step === 'bonus' && special && picked && choice
        ? <BonusShow edition={special} char={picked.char} onFinish={() => playOption(choice, picked)} />
        : <div className="story-page">
        <div className="story-frame">
          <div className="story-stage" key={beat}>
            {clip
              ? <PushPower.Provider value={power}><StoryStage special={special} clip={clip} run={run} resting={resting === beat} playing={step === 'play'} onTime={setT} onEnd={ended} /></PushPower.Provider>
              : <div className="story-title-card">
                  <img src={coverSrc(tale)} alt="" draggable={false} />
                  <b>{tale.title}</b>
                </div>}
            {step === 'push' && choice && picked?.by && <PushPart key={picked.char} char={picked.char} by={picked.by} part={picked.part}
              onDone={(force) => { setPower(force); playOption(choice, picked) }} />}
            {step === 'wait' && (
              <button className="story-reveal" onClick={reveal} aria-label="讀好了，演給我看">
                <span>▶</span>
                <b>讀好了！</b>
              </button>
            )}
          </div>
        </div>

        <div className="story-panel">
          {at >= 0 && (
            <p className={'story-line' + (choice && !picked ? ' asking' : '')} aria-label={text}>
              {[...text].map((c, i) => (
                c === BLANK
                  ? <span key={i} className="story-blank" aria-hidden />
                  : <button key={i} className={'story-char' + (PUNCT.test(c) ? ' punct' : '') + (lit === i ? ' lit' : '') + (poked === i ? ' poked' : '')
                      + (step === 'filled' && picked && c === picked.char ? ' landed' : '')}
                      disabled={PUNCT.test(c)} onClick={() => poke(c, i)} aria-label={c}>{c}</button>
              ))}
            </p>
          )}

          {(step === 'choose' || step === 'filled') && choice && (
            <div className="story-options">
              {choice.options.map((o, i) => {
                // 選過的卡片右上角貼著那個結果的貼紙（字跟意思連在一起）；剛選的那張先不算選過
                const mine = step === 'filled' && picked?.char === o.char
                const used = !encore && done.includes(o.char) && !mine
                const seen = encore && book.stickers.some(s => s.beat === beatOf(choice, o) && s.got)
                return (
                  <button key={o.char} className={'story-option' + (used ? ' used' : '') + (mine ? ' mine' : step === 'filled' ? ' gone' : '')} style={{ ['--i' as any]: i }}
                    disabled={used || step === 'filled'} onClick={() => pick(choice, o)} aria-label={o.char}>
                    <b>{o.char}</b>
                    {(used || seen) && <Emoji emoji={o.emoji} className="story-option-was" />}
                  </button>
                )
              })}
            </div>
          )}

          {step === 'held' && (
            <div className="story-actions">
              <button className="story-btn" onClick={replay} aria-label="再看一次">🔁 再看一次</button>
              {encore && choice && freeChoice(choice) && <button className="story-btn" onClick={() => changeEnding(choice)}>🌈 換結局</button>}
              {encore
                ? <button className="story-btn go" onClick={album}>看貼紙 →</button>
                : <button className="story-btn go pulse" data-nudge={FIXED_LINES.guideNext} onClick={turnPage}>{last ? '讀完了 ✓' : '下一頁 →'}</button>}
            </div>
          )}
          {step === 'wait' && <p className="story-hint">👀 你先讀讀看，不會的字點一下</p>}
        </div>
      </div>}
    </div>
  )
}

/**
 * 舞台：把一段戲演完，然後時間繼續走（角色繼續呼吸、雪繼續下），停在最後的樣子等他按下一頁或選字。
 * playing 是 false 時停在第一格（換他先讀的時候）。
 */
function StoryStage({ special, clip, run, resting, playing, onTime, onEnd }: { special?: Edition; clip: Clip; run: number; /** 一打開就停在最後一格（接著讀） */ resting: boolean; playing: boolean; onTime: (t: number) => void; onEnd: () => void }) {
  const [t, setT] = useState(resting ? clip.duration : 0)
  const [over, setOver] = useState(resting)
  useEffect(() => { setT(resting ? clip.duration : 0); setOver(resting) }, [clip, run, resting])
  useEffect(() => {
    if (over) return runClock((_, step) => { setT((v) => v + step) })
  }, [over])
  return (
    <AnimPlayer key={run} clip={clip} playing={playing && !over} t={t}
      actorArt={special?.actorArt}
      onTime={(v) => { setT(v); onTime(v) }} onEnd={() => { setOver(true); onEnd() }} />
  )
}

/** 封面那張圖的網址：一般是主角的 idle／happy；主演是公版人物（只有道具圖）的書用 cover 寫的那兩張 */
export function coverSrc(story: Tale, open = true) {
  // 全程動畫直接用劇中角色合成封面，不走場景道具的切圖流程。
  if (story.reelCover) return '/story-covers/' + story.id + '.png'
  const art = coverOf(story, open)
  return art.startsWith(PROP_PREFIX) ? propSrc(art) : `/hero/${art.slice('hero:'.length)}.png`
}

/**
 * 有 3D 圖就用圖（貼紙放大了才好看），沒有就用 emoji 字。
 * lazy 給書架用：一百多本的封面與貼紙一次全載要一百多 MB（iPad 吃不消），捲到才載。loading 一定要寫在 src 前面，
 * React 照順序設，src 先設好就已經開始載了。
 */
function Emoji({ emoji, className = '', lazy = false }: { emoji: string; className?: string; lazy?: boolean }) {
  const art = emojiArt(emoji)
  return art ? <img loading={lazy ? 'lazy' : undefined} className={`story-emoji ${className}`} src={art} alt="" draggable={false} /> : <span className={`story-emoji ${className}`}>{emoji}</span>
}
