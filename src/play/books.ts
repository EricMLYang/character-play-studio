import type { CharEntry, Progress } from '../types'
import { taiwanDay } from '../../shared/domain.mjs'
import { PATTERNS, patternChars, sentenceText, spokenPart, type Pattern } from '../../shared/books.mjs'
import { NO_PICTURE, wordsFor } from './puzzles'
import { pick, shuffle } from '../lib/random'

/**
 * 指讀小書（Book.tsx）的規則：今天這本書有哪幾句、每句用哪個句型與語詞、最後一頁的貨架。純函式，好測。
 *
 * - 句型只用字庫裡有的字（shared/books.mjs），空格放一個有圖的語詞
 * - 今天的字（今天的路上複習與新學的）優先進書；不夠就拿他看過、還沒在小書裡讀過的字補
 * - 同一本書句型不重複；句型照日期輪，同一天重開是同一本
 */
export type Word = { text: string; emoji?: string; char: string }
export type Segment = { text: string; say?: string; slot?: boolean }
export type ReadPage = { kind: 'read'; pattern: Pattern; word: Word; char: string; text: string; segments: Segment[] }
export type MinePage = { kind: 'mine'; pattern: Pattern; shelf: Word[] }
export type Page = ReadPage | MinePage

/**
 * 句型的空格要放「一個東西」（火車好大！）；動作、抽象的詞放進去會變成「大叫好可愛」。
 * 語詞沒有詞性資料，先用 puzzles.ts 的 NO_PICTURE（畫不出來的詞）加這兩張表擋；看到怪句子就把那個詞加進來。
 *
 * BOOK_SKIP：哪個句型都說不通，不進小書（顏色、時間、形容詞、「看到」「你好」這類）。
 */
const list = (text: string) => text.trim().split(/\s+/)
export const BOOK_SKIP = new Set(list(`
  大叫 睿智 一起 有趣 敏捷 快捷 小心 大家 一樣 一半 一直 上學 上車 上面 上廁所 忍不住 尖叫 急救 超車 搬家 熊抱 慢動作
  金色 黑色 紅色 黃色 藍色 深藍 綠色 白色 紫色 淺紫 橙色 粉紅 粉色 棕色 灰色 棕髮
  日出 中午 今天 明天 二月 星期二 四季 十分鐘 黃昏 白天 三秒鐘 早安 早上 提早 晚上 太晚 昨晚 半夜 夜晚 下午 分鐘 早起 日落 未來
  一百 一千 第二 分數 加法 十字路口 四川 空中 東邊 東方 在家 家裡 水裡 到家 角落 牆角
  開心 微笑 好笑 快樂 好吃 高興 聰明 明亮 好看 美麗 可愛 可怕 勇敢 勇氣 緊急 害怕 慢吞吞 累死了 好餓 肚子餓 好聽 真好吃
  瘦巴巴 呆萌 有名 剛好 防水 冷凍 麻辣 天氣 空氣 空白 長高 臉紅 紅臉 眉開眼笑 皺眉 濃眉 五顏六色 七彩 駝背 發呆 流鼻血 蛀牙 大肚子
  看到 聽到 聞到 聽見 看見 請問 問好 你好 謝謝你 說再見 再見 用手 赤腳 走路 點頭 大哭 叫醒 叫聲 說話 腦筋 動腦 參加 接住 丟掉
  坐下 利用 變形 變大 變小 吃飽 蝶式 蛙式 姓楊 猴年 蛇年 紫外線 小腿 美術 新聞 加油 緊急 生蛋 下課 龜兔賽跑 牛和羊 森林浴
  左邊 右邊 兒歌 國字 教師 住家 大聲 小聲 停車 緊張 晴天 掉牙齒 頭痛 體溫 生氣 受傷 掃除`))

/** 動作：放得進「好好玩！」「他要＿」「你愛＿」（洗澡好好玩！），放進「好大！」「好可愛！」「你有＿」就說不通 */
export const BOOK_ACTIONS = new Set(list(`
  喝水 爬山 洗手 拍手 遠足 下雨 下雪 打雷 開門 拉弓 開花 開車 跑步 賽跑 慢跑 玩水 玩沙 跳舞 跳高 跳繩 打球 吃飯 吃冰 喝湯 喝牛奶 喝茶 喝粥
  中秋 新年 好夢 回家 看書 刷牙 洗臉 洗澡 剪指甲 剪髮 坐車 睡覺 睡午覺 午睡 唱歌 合唱 游泳 爬樹 爬行 爬牆 拍照 拍球 擁抱 親一下 穿衣服 穿鞋 穿褲子 脫鞋 脫衣服
  摸頭 推門 推鞦韆 手拉手 丟球 丟垃圾 接球 接電話 過年 分享 抓蝦 衝浪 露營 點菜 摺紙 跳過 吃蘋果 吃飯糰 射箭 噴火 噴水
  寫字 寫信 寫功課 故事 放風箏 放屁 躲貓貓 音樂 讀書 做菜 做夢 春天 夏天 秋天 冬天 夏令營 坐船 送禮物 送信 收玩具 收衣服
  買菜 買東西 買票 賣菜 撞球 吹風 吹泡泡 吹蠟燭 泡澡 萬聖節`))
const ACTION_PATTERNS = new Set(['fun', 'want', 'love'])

/** 這個詞放進這個句型說不說得通 */
export const fits = (pattern: Pattern, word: string) => !BOOK_ACTIONS.has(word) || ACTION_PATTERNS.has(pattern.id)

/** 一本書幾句、最後一頁貨架幾個詞 */
export const SENTENCES = 4
export const SHELF = 6

/** 這個字庫用得上的句型（固定的字都在孩子端看得到） */
export function usablePatterns(library: CharEntry[]) {
  const known = new Set(library.map((c) => c.char))
  return PATTERNS.filter((p) => patternChars(p).every((c) => known.has(c)))
}

/** 把一句拆成會亮的段落：前面固定的字、語詞（slot）、後面固定的字；標點跟在段落裡顯示但不唸 */
export function segmentsOf(pattern: Pattern, word: string): Segment[] {
  const out: Segment[] = []
  if (pattern.before) out.push({ text: pattern.before, say: spokenPart(pattern.before) })
  out.push({ text: word, say: word, slot: true })
  if (pattern.after) out.push({ text: pattern.after, say: spokenPart(pattern.after) || undefined })
  return out
}

const dayNumber = (today: string) => Math.floor(Date.parse(`${today}T00:00:00Z`) / 864e5)

export function pickBook(library: CharEntry[], progress: Progress, focus: string[], random = Math.random, today = taiwanDay()): Page[] {
  const patterns = usablePatterns(library)
  if (!patterns.length) return []
  const byChar = new Map(library.map((c) => [c.char, c]))
  const watched = progress.watched || {}
  const read = new Set(Object.keys(progress.books || {}))
  const readChars = new Set(Object.values(progress.books || {}).map((b) => b.char))
  const pictureWords = (entry: CharEntry): Word[] => wordsFor(entry).filter((w) => !NO_PICTURE.has(w.text) && !BOOK_SKIP.has(w.text))
    .map((w) => ({ text: w.text, emoji: w.emoji, char: entry.char }))

  // 進書的字：今天的字先，再補他看過、還沒讀過的，最後才是讀過的
  const seen = library.filter((c) => watched[c.char] && pictureWords(c).length)
  const pool = [
    ...focus.map((c) => byChar.get(c)).filter((c): c is CharEntry => Boolean(c) && pictureWords(c!).length > 0),
    ...shuffle(seen.filter((c) => !focus.includes(c.char) && !readChars.has(c.char)), random),
    ...shuffle(seen.filter((c) => !focus.includes(c.char) && readChars.has(c.char)), random),
  ]
  const targets: CharEntry[] = []
  for (const c of pool) if (!targets.includes(c) && targets.length < SENTENCES) targets.push(c)

  const start = dayNumber(today)
  // 句型照日期輪、不重複。只有動作詞的字先挑（它們只有三種句型能用），挑不到說得通的才照輪到的用
  const turn = patterns.map((_, i) => patterns[(start + i) % patterns.length])
  const chosen = new Map<CharEntry, Pattern>()
  const choosy = (c: CharEntry) => pictureWords(c).every((w) => BOOK_ACTIONS.has(w.text))
  for (const entry of [...targets.filter(choosy), ...targets.filter((c) => !choosy(c))]) {
    const left = turn.filter((p) => ![...chosen.values()].includes(p))
    const pattern = left.find((p) => pictureWords(entry).some((w) => fits(p, w.text))) ?? left[0] ?? turn[0]
    chosen.set(entry, pattern)
  }
  const pages: Page[] = targets.map((entry) => {
    const pattern = chosen.get(entry)!
    const all = pictureWords(entry)
    const good = all.filter((w) => fits(pattern, w.text))
    const words = good.length ? good : all
    // 還沒在小書裡讀過的詞先上
    const fresh = words.filter((w) => !read.has(sentenceText(pattern, w.text)))
    const word = pick(fresh.length ? fresh : words, random)
    return { kind: 'read', pattern, word, char: entry.char, text: sentenceText(pattern, word.text), segments: segmentsOf(pattern, word.text) }
  })
  if (!pages.length) return []

  // 最後一頁：自己接一句。貨架上放他看過的字的詞，每個字一個；放進這句說不通的不上架
  const minePattern = turn[targets.length % turn.length]
  const shelf: Word[] = []
  for (const c of shuffle(seen, random)) {
    if (shelf.length >= SHELF) break
    if (shelf.some((w) => w.char === c.char)) continue
    const words = pictureWords(c).filter((w) => fits(minePattern, w.text))
    if (words.length) shelf.push(pick(words, random))
  }
  if (shelf.length >= 2) pages.push({ kind: 'mine', pattern: minePattern, shelf })
  return pages
}

/** 這一頁他要指出來的字在句子的第幾個位置（一句裡那個字只出現一次才能問） */
export const askable = (page: ReadPage) => [...page.text].filter((c) => c === page.char).length === 1
