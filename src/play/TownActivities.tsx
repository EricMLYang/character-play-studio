import { useEffect, useRef, useState } from 'react'
import { TOWN_ACTIVITY_LINES as VOICE } from '../../shared/town-activities.mjs'
import { LINES } from '../../shared/voice-lines.mjs'
import { sayAll } from '../lib/audio'
import { boing, cheer, tap } from '../lib/sfx'
import { pick } from '../lib/random'
import type { CharEntry, CharWord, Progress, Resident } from '../types'
import { pickDecoy } from './dishes'
import { Handwriting } from './Glyphs'

type Person = { entry: CharEntry; resident: Resident }
type CastMember = Person & { words: CharWord[] }
type Activity = 'mail' | 'stage'
type Speak = (...lines: string[]) => void

/** 同一個居民換了詞，就換成詞裡那個東西的動作。沒指定動作的詞照常上台。 */
const stageActions: Record<string, string> = {
  '☀️': 'shine', '🌞': 'shine', '🌅': 'shine', '💡': 'shine', '⭐': 'shine', '🌝': 'shine',
  '☂️': 'open', '🎒': 'open', '📔': 'open', '📅': 'open', '🧧': 'open',
  '🚂': 'roll', '🏎️': 'roll', '🚜': 'roll', '🏃': 'run', '🏁': 'run',
  '🚀': 'fly', '👼': 'fly', '🌠': 'fall', '🌨️': 'fall', '❄️': 'fall',
  '⛰️': 'climb', '🌳': 'climb', '👶': 'crawl',
  '🌋': 'burst', '🎆': 'burst',
  '🍽️': 'eat', '🥯': 'eat', '🍞': 'eat', '🍦': 'eat', '🎂': 'eat', '🥛': 'drink',
}

export default function TownActivities({ people, watched, library, children }: {
  children?: React.ReactNode
  people: Person[]
  watched: Progress['watched']
  library: CharEntry[]
}) {
  const [activity, setActivity] = useState<Activity | null>(null)
  const cast = people.flatMap((person): CastMember[] => {
    const words = person.entry.words?.filter((word) => word.text && word.text.includes(person.entry.char)) ?? []
    return words.length ? [{ ...person, words }] : []
  })

  return (
    <>
      <div className="town-activities">
        {children}
        <button className="town-place town-mail" onClick={() => { tap(); setActivity('mail') }}><span aria-hidden>📬</span>送信</button>
        {cast.length > 0 && <button className="town-place town-stage" onClick={() => { tap(); setActivity('stage') }}><span aria-hidden>🎭</span>小舞台</button>}
      </div>
      {activity && (
        <ActivityDialog key={activity} title={activity === 'mail' ? '送信' : '小舞台'} onClose={() => setActivity(null)}>
          {(speak) => activity === 'mail'
            ? <PostOffice people={people} known={library.filter((entry) => watched[entry.char]).map((entry) => entry.char)} speak={speak} />
            : <Stage cast={cast} speak={speak} />}
        </ActivityDialog>
      )}
    </>
  )
}

function ActivityDialog({ title, onClose, children }: {
  title: string
  onClose: () => void
  children: (speak: Speak) => React.ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancelSpeech = useRef<(() => void) | null>(null)
  const speak: Speak = (...lines) => {
    cancelSpeech.current?.()
    cancelSpeech.current = sayAll(lines, 0.8, 140)
  }
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => {
      cancelSpeech.current?.()
      node?.close()
    }
  }, [])

  return (
    <dialog ref={dialog} className="town-activity-dialog" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose() }}>
      <header className="town-activity-header">
        <h2>{title}</h2>
        <button className="town-activity-close" onClick={onClose} aria-label="回小鎮">✕</button>
      </header>
      {children(speak)}
    </dialog>
  )
}

function makeLetter(people: Person[], known: string[], previous?: string) {
  const others = people.filter(({ entry }) => entry.char !== previous)
  const pool = others.length ? others : people
  const person = pick(pool)
  const char = person.entry.char
  const residents = people.map(({ entry }) => entry.char)
  const decoy = pickDecoy(char, residents, known) ?? residents.find((other) => other !== char) ?? known.find((other) => other !== char)
  const choices = decoy ? (Math.random() < 0.5 ? [char, decoy] : [decoy, char]) : [char]
  return { person, choices }
}

function PostOffice({ people, known, speak }: { people: Person[]; known: string[]; speak: Speak }) {
  const [letter, setLetter] = useState(() => makeLetter(people, known))
  const [wrong, setWrong] = useState<string | null>(null)
  const [delivered, setDelivered] = useState(false)
  const { entry, resident } = letter.person
  const ask = () => speak(VOICE.mailAsk, entry.char)
  useEffect(ask, [])

  const pick = (char: string) => {
    if (char !== entry.char) {
      boing()
      setWrong(char)
      speak(LINES.feedNotThis(char), VOICE.mailRetry, entry.char)
      return
    }
    cheer()
    setDelivered(true)
    speak(LINES.townHello(char), VOICE.mailDelivered)
  }

  const nextLetter = () => {
    tap()
    const next = makeLetter(people, known, entry.char)
    setLetter(next)
    setWrong(null)
    setDelivered(false)
    speak(VOICE.mailAsk, next.person.entry.char)
  }

  return delivered ? (
    <>
      <div className="town-letter town-letter-open" role="status" aria-label={`${entry.char}收到信了`}>
        <span className="town-letter-paper"><Handwriting strokes={resident.strokes} char={entry.char} /><span aria-hidden>{entry.emoji}</span></span>
      </div>
      <button className="town-activity-action" onClick={nextLetter}>✉️ 再送一封</button>
    </>
  ) : (
    <>
      <div className="town-letter" aria-hidden>✉️</div>
      <button className="town-activity-action" onClick={() => { tap(); ask() }}>🔊 聽收件人</button>
      <div className="town-activity-choices">
        {letter.choices.map((char) => (
          <button key={char} className="town-mail-pick" disabled={wrong === char} onClick={() => pick(char)}>{char}</button>
        ))}
      </div>
    </>
  )
}

function Stage({ cast, speak }: { cast: CastMember[]; speak: Speak }) {
  const [castIndex, setCastIndex] = useState(0)
  const [performance, setPerformance] = useState<{ word: CharWord; take: number } | null>(null)
  const { entry, resident, words } = cast[castIndex]
  const action = stageActions[performance?.word.emoji ?? ''] ?? 'present'
  const ask = () => speak(VOICE.stageAsk, entry.char)
  useEffect(ask, [])

  const changeCast = () => {
    tap()
    const next = (castIndex + 1) % cast.length
    setCastIndex(next)
    setPerformance(null)
    speak(VOICE.stageCast, cast[next].entry.char)
  }

  const perform = (word: CharWord) => {
    tap()
    setPerformance((last) => ({ word, take: (last?.take ?? 0) + 1 }))
    speak(word.text)
  }

  return (
    <>
      <div className="town-theater">
        {performance ? (
          <div key={performance.take} className="town-performance" data-action={action} role="status" aria-label={performance.word.text}>
            <span className="town-performance-emoji" aria-hidden>{performance.word.emoji || entry.emoji}</span>
            <div className="town-stage-word" aria-hidden>
              {[...performance.word.text].map((char, i) => (
                <span className={char === entry.char ? 'town-own-glyph' : ''} key={i}>
                  {char === entry.char ? <Handwriting strokes={resident.strokes} char={char} /> : char}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <button className="town-stage-actor town-own-glyph" onClick={() => { tap(); ask() }} aria-label={`聽玩法，${entry.char}`}>
            <Handwriting strokes={resident.strokes} char={entry.char} /><span aria-hidden>🔊</span>
          </button>
        )}
      </div>
      <div className="town-activity-choices">
        {words.map((word) => (
          <button key={word.text} className="town-word-pick" aria-pressed={performance?.word.text === word.text} onClick={() => perform(word)}>
            <span aria-hidden>{word.emoji}</span>{word.text}
          </button>
        ))}
      </div>
      {cast.length > 1 && <button className="town-activity-action" onClick={changeCast}>🔄 換人上台</button>}
    </>
  )
}
