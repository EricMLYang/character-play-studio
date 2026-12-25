import { readItem, writeItem } from './deviceStore'

/**
 * 小主角的名字：每台裝置自己設（單機版第一次打開會問；之後在家長面板或 Studio 改）。
 *
 * 故事、語音表裡一律寫 AUTHOR_NAME，那就是名字的位置；**顯示與唸出來的那一刻**才換成這台設的名字。
 * 進度紀錄、語音索引、亮字的時間都照原句走，不要把換過名字的句子存進紀錄（故事的句子就是紀錄的 key，會對不上）。
 *
 * - 要唸的：say、sayAll、preloadVoice、lasts 都已經在 audio.ts 換好，呼叫的人不用管
 * - 要顯示的：自己包 withName()
 * 換成別的名字後，帶名字的句子沒有預先做好的音檔，會退回系統朗讀。
 */
export const AUTHOR_NAME = '楊捷睿'
export const NAME_MAX = 8
const KEY = 'player-name-v1'

let current = AUTHOR_NAME
let saved = false

/** 名字只收文字（中文、英文、注音都可以），標點、數字、空白會讓句子唸壞、字按不下去。回傳整理好的名字，不行就是 undefined */
export function cleanName(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const name = raw.normalize('NFC').replace(/\s+/g, '')
  return /^\p{L}+$/u.test(name) && [...name].length <= NAME_MAX ? name : undefined
}

/** 開畫面之前讀一次（main.tsx）；讀不到就是原本的名字 */
export async function loadPlayerName() {
  const name = cleanName(await readItem<string>(KEY))
  saved = Boolean(name)
  current = name ?? AUTHOR_NAME
}

/** 存起來。畫面上到處都有名字，存完呼叫端重新整理一次最乾淨；不能用的名字回 false */
export async function savePlayerName(raw: string) {
  const name = cleanName(raw)
  if (!name) return false
  await writeItem(KEY, name)
  current = name
  saved = true
  return true
}

export const playerName = () => current
/** 這台設過名字了沒（沒有的話單機版先問） */
export const hasPlayerName = () => saved

/** 句子裡的名字換成這台的 */
export const withName = (text: string) => current === AUTHOR_NAME ? text : text.replaceAll(AUTHOR_NAME, () => current)

/** 字卡的意思有「…；楊捷睿的捷」這種寫給他的說明：換了名字就不成立，拿掉那一段 */
export const plainMeaning = (meaning: string) => current === AUTHOR_NAME || !meaning.includes(AUTHOR_NAME) ? meaning
  : meaning.split(/[；，]/).filter((part) => !part.includes(AUTHOR_NAME)).join('；')
