import type { QuestAction, QuestSource } from './adventures.mjs'
import type { Progress, StoryAnswer } from '../src/types'

export type PlayEvent =
  | {kind:'battle';mode?:'quick';char:string;word:string;picked:string;hero:string;rival:string;move:number;result:'playing'|'won'|'lost';id:string;at:string}
  | {kind:'quest';char:string;action:QuestAction;source?:QuestSource;index?:number;id:string;at:string}
  | {kind:'townVisit';char:'town';id:string;at:string}
  | { kind:'factory'; char:string; mode:'free'|'pen'|'mission'|'retry'; target?:string; id:string; at:string }
  | { kind: 'gag'; char: string; result: number; id: string; at: string }
  | { kind?: 'watch'; char: string; id: string; at: string }
  /** blind＝遮起來憑記憶寫的 */
  | { kind: 'trace'; char: string; id: string; at: string; strokes: number[][]; blind?: boolean }
  | { kind: 'discover'; char: string; id: string; at: string }
  /** char 是整個詞 */
  | { kind: 'word'; char: string; id: string; at: string; remove?: boolean }
  /** 餵大怪獸：ok 是第一次就找對 */
  | { kind: 'recall'; char: string; id: string; at: string; ok: boolean }
  /** 詞語拼圖：char 是補上的字，word 是整個詞，ok 是第一下就找對 */
  | { kind: 'puzzle'; char: string; id: string; at: string; word: string; ok: boolean }
  /** 部首小劇場：char 是演過的那個字 */
  | { kind: 'partScene'; char: string; id: string; at: string }
  /** 部首家族：family 是 shared/radicals.mjs 的 id，char 是找到的那個家人，ok 是第一下就找對 */
  | { kind: 'radical'; char: string; id: string; at: string; family: string; ok: boolean; word?: string }
  /** 指讀小書：text 是整句，char 是他指出來的字，ok 是第一下就指對；mine＝最後一頁他自己接的 */
  | { kind: 'book'; char: string; id: string; at: string; text: string; ok: boolean; mine?: boolean }
  /** 故事屋：char 是哪一本故事的 id；beat 是看到的那種結果（頁 id:字），done 是讀完一遍 */
  | { kind: 'story'; char: string; id: string; at: string; beat?: string; done?: true }
  | ({ kind: 'storyRecall'; id: string } & StoryAnswer)
  /** 故事屋的過三關；skip 是家長長按放行 */
  | { kind: 'gate'; char: 'story'; id: string; at: string; skip?: true }
  /** 主角館：char 是名字的 id（shared/names.mjs），done 是拼完、看完那一段 */
  | { kind: 'name'; char: string; id: string; at: string; done: true }
  /** 魔法筆的合體：char 是合出來的詞（shared/spells.mjs 的 COMBOS） */
  | { kind: 'fuse'; char: string; id: string; at: string }
export type PlayEventKind = NonNullable<PlayEvent['kind']>

export const PLAY_EVENTS: Record<PlayEventKind, {
  error: string
  valid?: (event: any) => boolean
  chars?: (event: any) => string[]
  apply: (progress: Progress, event: any) => Progress
}>
export function eventKind(event: PlayEvent): PlayEventKind
export function validEventId(id: unknown): id is string
export function acceptEvent(kind: string, event: Record<string, unknown>, isKnown: (char: string) => boolean, now?: number): boolean
export function applyEvent(progress: Progress, event: PlayEvent): Progress
export const KEEP_EVENT_DAYS: number
export function pruneCompleted(completed?: Progress['completedEvents'], today?: string): NonNullable<Progress['completedEvents']>
export function recordEvent(progress: Progress, kind: string, event: Record<string, unknown>, isKnown: (char: string) => boolean, today?: string, now?: number):
  { progress: Progress; added: boolean; error?: undefined } | { error: string; progress?: undefined; added?: undefined }
