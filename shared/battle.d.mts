/** 招式家族（SCHOOLS 的鍵） */
export type School = 'star' | 'wind' | 'bolt' | 'leaf' | 'water' | 'fire'
/** 出招的節拍（BEATS 的鍵）；null 是沒在出招 */
export type Beat = 'ready' | 'charge' | 'pose' | 'hit' | 'land' | 'win'

/** 題目表的一列：word 挖掉第 blank 個字，跟兩個干擾字一起選 */
export type QuestionRow = { word: string; blank: number; decoys: [string, string]; sentence: string }
/** 一道題：補上答案（char）和家族 */
export type Question = QuestionRow & { school: School; char: string }
/** 排進這一場的題目：排序分數與洗過的三張字卡 */
export type Card = Question & { rank: number; cards: string[] }

/** 專屬大招表的一列（欄位說明見 MOVES） */
export type Move = { school: School; name: string; icon: string; lead?: [string, string]; pose: string; fx?: string }

/** 一位上場的角色。base 到 land 都是他姿勢包裡的圖名 */
export type Fighter = {
  id: string
  name: string
  school: School
  /** 命中時噴出來的東西 */
  element: string
  /** 招式名稱（唸得出來，在 BATTLE_LINES 裡） */
  move: string
  /** 飛出去的東西 */
  icon: string
  /** 特效名稱：src/play/battle/fx/index.tsx 的登記表（測試擋著每個名字都有登記） */
  fx: string
  base: string
  ready: string
  charge: string
  pose: string
  win: string
  hit: string
  land: string
  questions: Question[]
}

export type BattleEvent = {
  kind: 'battle'; mode: 'quick'; hero: string; rival: string
  word: string; char: string; picked: string; move: 2; result: 'won' | 'lost'
}

export const SCHOOLS: Record<School, { element: string; fx: string; questions: QuestionRow[] }>
export const MOVES: Record<string, Move>
export const FEATURED: string[]
export const BEATS: Record<Beat, number>
export const ROUND_MS: number
export const BATTLE: {
  title: string; pickMe: string; choose: string; rival: string; go: string; shuffle: string
  win: string; lose: string; change: string; review: string; replay: string; home: string
  you: string; foe: string; short: string; swap: string; hint: string
}
export const QUESTIONS: Question[]
export const BATTLE_LINES: string[]

export function fighter(id: string, name: string, poses: string[]): Fighter
export function deckFor(hero: Fighter, known: Set<string>, watched: Record<string, unknown>, history?: Record<string, { picked: string }>, random?: () => number): Card[]
export function duelResult(hero: string, rival: string, q: Card, picked: string): BattleEvent | null
export function validBattle(event: Record<string, unknown>): boolean
export function poseAt(hero: Fighter, winning: boolean, beat: Beat | null): string
