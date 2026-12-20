import type { Progress } from '../types'
import { recordPlay, ApiError } from './api'
import { applyEvent, eventKind, type PlayEvent } from '../../shared/play-events.mjs'

/**
 * 孩子端的紀錄先排進瀏覽器的佇列、畫面先動，再依序送給伺服器；離線時留著，連上線再補送。
 * 紀錄有哪幾種、怎麼套用，在 shared/play-events.mjs（伺服器用同一張表）。
 */
export { applyEvent, type PlayEvent }

// 沿用舊的 key：升級前還沒送出的觀看紀錄（沒有 kind）照樣當觀看送出
const KEY = 'character-play-pending-watches'

let memory: PlayEvent[] | undefined
export function pendingEvents(): PlayEvent[] {
  if (memory) return memory
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '[]')
    if (Array.isArray(saved)) return saved
  } catch { /* Restricted storage must not interrupt playback. */ }
  return []
}
function save(events: PlayEvent[]) {
  memory = events
  try { localStorage.setItem(KEY, JSON.stringify(events)); memory = undefined } catch { /* Keep in memory and retry the API. */ }
}

/**
 * 開機時把伺服器還沒收到的紀錄疊到它給的進度上，剛剛玩的才不會看起來不見了。
 * 有一筆套不上（例如那個冒險後來改名、拿掉了）就只跳過那一筆：不能讓整個孩子端開不起來，
 * 也不能擋住後面的補送——那筆送到伺服器會被 422 丟掉，佇列才清得乾淨。
 */
export function replayPending(progress: Progress, completed: Progress['completedEvents'] = {}): Progress {
  return pendingEvents().filter((e) => !completed[e.id]).reduce((p, e) => {
    try {
      return applyEvent(p, e)
    } catch (error) {
      console.warn('跳過套不上的紀錄', e, error)
      return p
    }
  }, progress)
}
export function queueEvent(event: PlayEvent) {
  const events = pendingEvents()
  if (!events.some((e) => e.id === event.id)) save([...events, event])
}
let flushing: Promise<void> | undefined
export function flushEvents(): Promise<void> {
  if (flushing) return flushing
  flushing = (async () => {
    while (pendingEvents().length) {
      const event = pendingEvents()[0]
      const { kind: _kind, ...body } = event
      try {
        await recordPlay(eventKind(event), body)
      } catch (error) {
        // 422：伺服器永遠不會收這筆（例如字已經被家長刪掉），留著只會擋住後面的紀錄
        if (!(error instanceof ApiError && error.status === 422)) throw error
        console.warn('丟掉伺服器不收的紀錄', body, error.message)
      }
      save(pendingEvents().filter((e) => e.id !== body.id))
    }
  })().finally(() => { flushing = undefined })
  return flushing
}
