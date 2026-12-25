import type { CharEntry, Library } from '../types'
import { toneless } from '../../shared/zhuyin.mjs'

/** 一個藏在別的字裡面的字，以及它在那個字裡佔掉哪幾筆。伺服器在字庫變動時重算，跟著字庫一起送來。 */
export type Part = Library['parts'][string][number]

let parts: Library['parts'] = {}
let inside = new Map<string, string[]>()

/** 字庫載入時呼叫一次。 */
export function setParts(table: Library['parts']) {
  parts = table || {}
  inside = new Map()
  for (const [whole, list] of Object.entries(parts)) {
    for (const part of list) {
      const found = inside.get(part.char)
      if (found) found.push(whole)
      else inside.set(part.char, [whole])
    }
  }
}

let sounds = new Map<string, string>()

/** 字庫載入時跟 setParts 一起呼叫：記住每個字怎麼唸（去掉聲調）。 */
export function setSounds(library: Pick<CharEntry, 'char' | 'zhuyin'>[]) {
  sounds = new Map(library.filter((c) => c.zhuyin).map((c) => [c.char, toneless(c.zhuyin)]))
}

/**
 * 兩個字聽起來一不一樣（只差聲調也算）。用聽的找字時，這種不能放在同一題：
 * 「我要吃他！」盤子上擺他、她、它，誰都分不出來。不知道怎麼唸的字當作不一樣。
 */
export const soundsAlike = (a: string, b: string) => sounds.has(a) && sounds.get(a) === sounds.get(b)

/** 這個字裡面有哪些他也在學的字。 */
export const partsOf = (char: string): Part[] => parts[char] || []

/** 反過來看：這個字躲在哪些字裡面。學會「口」之後，吃喝器都跟著變好記。 */
export const hidesIn = (char: string): string[] => inside.get(char) || []
