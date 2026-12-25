import type { CharEntry, Progress } from '../types'
import { looksAlike } from './dishes'
import { soundsAlike } from './parts'
import { pick, shuffle } from '../lib/random'
import { SHARE } from '../../shared/edition.mjs'

/**
 * 詞語拼圖：看圖、聽一個詞（生日🎂），詞裡缺一個字，從幾張字卡裡把它找出來補上。
 * 練的是詞彙：同一個字放進不同的詞（生日、日出、日記），他才知道這個字在生活裡怎麼用。
 * 缺的那個字一定是他看過的字；詞裡其他的字直接寫出來，不認得也沒關係。
 */

/** 一輪拼幾個詞 */
export const PIECES = 5
/** 一輪最多幾題「看詞找圖」 */
export const PICTURE_ROUNDS = 2
/** 一輪最多幾題複習（上次要靠提示才拼好的詞） */
export const REVIEWS = 2

/**
 * 難度跟著他走：看他拼過的詞第一下就找對的比例（至少拼過 8 次才算數）。
 * - easy（不到一半）：只放兩張卡
 * - hard（八成以上）：補字題放一張長得像的字（日、目），看詞找圖放一個有共同字的詞（火車、火山），要真的讀清楚
 * - 其他：三張卡、干擾的字長得不像
 */
export type Level = 'easy' | 'normal' | 'hard'
export function puzzleLevel(progress: Progress): Level {
  const all = Object.values(progress.puzzles || {})
  const count = all.reduce((n, p) => n + p.count, 0)
  if (count < 8) return 'normal'
  const rate = all.reduce((n, p) => n + p.right, 0) / count
  return rate < 0.5 ? 'easy' : rate >= 0.8 ? 'hard' : 'normal'
}

export type PuzzleItem = {
  /**
   * char：詞缺一個字，聽「生日的日」把字卡補上（聽音認字）。
   * picture：整個詞寫出來，圖是空的，讀懂了把對的那張圖放上去（讀懂詞義）；只出詞裡每個字他都看過的詞。
   */
  kind: 'char' | 'picture'
  /** 整個詞 */
  word: string
  /** 圖 */
  emoji: string
  /** 缺的那個字 */
  char: string
  /** 缺在第幾個位置 */
  slot: number
  /** 卡片（含答案，已經洗好）：char 題是字，picture 題是詞（卡片上畫那個詞的圖） */
  options: string[]
  /** 上次要靠提示才拼好、這輪回來複習的詞 */
  review?: boolean
}

/**
 * 字卡上的語詞是給大人解釋字用的，有些對幼兒太難、或只是文法（你的、有的），拿來拼圖只會卡住他。
 * 這些不出題。要調整直接改這張表（字卡上的語詞不受影響）。
 */
export const SKIP_WORDS = new Set([
  '你的', '他的', '其他', '有的', '我的', '好吃的', '大大的', '好了', '來了', '下雨了', '我們', '自我介紹', '在這裡', '還給', '交給', '時候', '辣的', '指著', '很快',
  '快捷', '敏捷', '膝關節', '屈膝', '犬齒', '獅子座', '腿軟', '翹腿', '龜速', '猴急', '多嘴', '嘴饞', '酸痛', '背部',
  '也好', '再也不', '都要', '都好', '全都', '根本', '千萬', '機會', '開會', '年紀', '題目', '目標', '子孫', '觸摸', '聳肩', '傘兵', '六邊形',
  // 跟「你的、他的」一樣只是文法
  '誰的', '她的', '它的',
  // 常用字那批（2026-12-26）裡太難或只是文法的
  '原因', '為了', '一同', '不但', '比如', '然而', '除了', '難受',
])
/**
 * 圖畫不出意思的詞（中間↔️、小心⚠️）：可以補字，但不出「看詞找圖」。
 * 童書裡最常出現的功能字（是、也、都）也放這裡而不是整個不出：圖畫不出來，但讀書很需要認得它們。
 */
export const NO_PICTURE = new Set([
  '是的', '不是', '就是', '不會', '不對', '也許', '也是', '都是', '可是', '相信', '互相', '相同',
  '中間', '上面', '入口', '小心', '大家', '時間', '準時', '現在', '今年', '星期', '分開', '超級', '好玩', '有趣', '沒有',
  '他們', '滿足', '忍耐', '忍住', '不怕', '著急', '急忙', '走開', '給你', '送給', '大叫', '背後', '親愛', '甜心', '辛苦', '吃苦',
  '很好', '很多', '很棒', '太好了', '太棒了', '好棒', '來了', '過來', '回去', '出去', '去哪裡', '我要', '想要', '不要', '可以', '學會',
  '一個', '六個', '七個', '八個', '九個', '第一', '第三', '一起', '下面', '用力', '力氣', '電力', '閃開', '閃亮', '打開', '拉開', '脫掉',
  '新的', '舊的', '累了', '好累', '乖巧', '乖孩子', '恭喜', '喜歡', '歡喜', '愛你', '晚安', '昨天', '今晚', '一秒', '哭了', '好醜',
  '矮小', '瘦高', '小胖', '胖嘟嘟',
  // 每個月都是 📅、親戚都是一個人：圖分不出來
  '四月', '五月', '六月', '七月', '八月', '九月', '十月', '大哥', '大姐', '小妹', '小弟', '阿叔', '大叔',
  '表哥', '表姐', '表妹', '表弟', '堂哥', '堂姐', '堂妹', '堂弟',
  // 讀橋樑書最常遇到的虛字（這、那、什麼、還、就…）：圖畫不出來，但要讓他在補字題裡一直遇到
  '這個', '這裡', '這是', '那個', '那裡', '那天', '幾個', '你們', '說對了', '你和我', '我和他',
  '就好', '就來了', '沒了', '還沒', '好想你', '不能', '可能', '能不能', '好多', '多少', '很少', '少一個',
  '門外', '前後', '前天', '眼前', '最後', '後來', '對不對', '對了', '對不起', '不用', '不見了', '聽話', '回來',
  '再來', '再說', '還有', '還要', '還好', '只有', '只要', '只能', '從前', '從頭', '從這裡',
  '什麼', '吃什麼', '是什麼', '這麼', '那麼', '是誰', '有誰', '幾天', '幾分', '最好', '最大', '最愛',
  '真的', '真心', '知道', '不知道', '知道了',
  // 童書主角那批字（2026-11-14）裡畫不出來的詞
  '假的', '真假', '前面', '後面', '好啦', '來啦', '夢見', '夢到', '一隻', '幾隻', '餓了', '一團', '消防', '奇怪', '好奇', '好巧', '手巧', '神奇', '神明', '偷吃', '紅布', '小屁屁',
  // 常用字那批（2026-12-26）：虛字、動作的樣子、要看前後文才懂的詞，圖一放就跟別的詞分不出來
  '隊友', '好友', '出來', '出門', '出口', '入學', '加入', '兒子', '女兒', '自己', '自動', '自由', '自己來', '靠自己', '名字', '她們', '它們',
  '地上', '土地', '地方', '方向', '動物', '運動', '動手', '食物', '寵物', '因為', '為什麼', '所以', '以後', '故意', '做事', '沒事', '上課', '功課',
  '教練', '同學', '同班', '班長', '上班', '進來', '進去', '前進', '抓住', '記住', '兩個', '兩隻', '兩人', '半天', '每天', '每次', '每個', '一次', '下次',
  '拿到', '拿走', '拿書', '放學', '找到', '找東西', '找人', '躲起來', '躲雨', '出發', '發現', '發光', '出現', '怎麼', '怎樣', '怎麼辦', '這樣',
  '一點點', '幾點', '一種', '各種', '身體', '全身', '身高', '體重', '體育課', '錄音', '請坐', '請進', '謝謝', '謝謝你', '多謝', '覺得', '感覺', '記得', '做得好', '忘記',
  '讀一讀', '朗讀', '工作', '作業', '合作', '先生', '先走', '最先', '又來了', '吃完', '寫完', '完成', '變成', '成功', '春風', '秋風', '北風', '冬眠', '過冬',
  '東西', '西邊', '台北', '很遠', '遠方', '永遠', '很近', '附近', '靠近', '一雙', '臭襪子', '站好', '站起來', '停下來', '不停', '帶路', '帶走', '迷路', '送你', '收到',
  '賣東西', '買賣', '多少錢', '需要', '不需要', '幫忙', '幫手', '幫我', '好忙', '很忙', '祝福', '祝你', '慶祝', '幸福', '福氣', '跟我來', '跟上', '跟你', '陪我', '陪你', '陪伴',
  '好嗎', '是嗎', '可以嗎', '你呢', '人呢', '怎麼辦呢', '走吧', '來吧', '好吧', '哪裡', '哪個', '哪天', '好啊', '對啊', '來啊', '來呀', '對呀', '好呀', '看著', '笑著', '拿著',
  '正在', '真正', '好像', '很像', '張開', '動物園', '旁邊', '一片', '放晴', '天晴', '彩色', '顏色', '漂亮', '好漂亮', '天亮', '咬一口', '咬到', '咬人', '好臭',
  '掉下來', '掉了', '打滾', '滾下來', '滾來滾去', '撞到', '撞車', '好痛', '肚子痛', '醒來', '睡醒', '剛才', '天才', '才藝', '溫水', '溫暖', '暖暖的', '暖爐', '被咬了', '棉花',
  '心情', '表情', '事情', '歡迎', '歡呼', '享受', '好久', '多久', '很久', '平常', '非常', '但是', '如果', '然後', '突然', '當然', '而且', '終於', '於是', '開始', '原始人',
  '向前', '招手', '招呼', '很輕', '輕輕的', '年輕', '低頭', '很低', '高低', '一萬', '零分', '中文', '作文', '文字', '國家', '您好', '謝謝您', '除草',
  // 圖跟詞對不上（🛡️ 當戰車、🏆 當挑戰、🔔 當電話、🦒 當個子、🚪 當把手、👣 當走道）
  '戰車', '挑戰', '電話', '個子', '把手', '走道',
  // 別人的角色名：給別人的版本字庫裡沒有這個詞，名字也不要留在安裝檔裡
  ...(SHARE ? [] : ['哆啦']),
])

/** 這個字可以拿來拼的詞：要有圖、2～4 個字、這個字在詞裡只出現一次、不在 SKIP_WORDS。 */
export function wordsFor(entry: CharEntry) {
  return (entry.words || []).filter((w) => {
    const chars = [...w.text]
    return w.emoji && !SKIP_WORDS.has(w.text) && chars.length >= 2 && chars.length <= 4 && chars.filter((c) => c === entry.char).length === 1
  })
}

/**
 * 這一輪的詞。
 * - 只用他看過的字，看越多次的字越前面（最可能認得）
 * - 還沒拼過的詞優先，圖鑑才會一直有新東西；都拼過了就挑最久沒拼的
 * - 同一個字的新詞裡，畫得出來的具體詞先上（火山比小心好懂），再來是詞裡其他字他也看過的（火山比擁抱好認）
 * - 上次要靠提示才拼好的詞，下一輪先回來複習，但一輪最多 REVIEWS 個，不要整輪都是他不熟的
 * - 一輪裡每個字只出一次，不會整輪都在找同一個字；同一個詞也只出一次（火山同時是火和山的詞）
 * 第一題放最有把握的字暖身（不放複習的詞），而且只放兩張卡（做得很好的時候照樣三張）。
 */
/** want：他為了哪個字來的（字卡上點「🧩 拼好一個詞 → 去」），第一題就出那個字的詞 */
export function pickPuzzles(library: CharEntry[], progress: Progress, random = Math.random, n = PIECES, pictures = PICTURE_ROUNDS, want?: string): PuzzleItem[] {
  const level = puzzleLevel(progress)
  const cards = level === 'easy' ? 2 : 3
  const tricky = level === 'hard'
  const watched = library.filter((c) => progress.watched[c.char] && wordsFor(c).length)
  const seen = (c: CharEntry) => progress.watched[c.char]?.count || 0
  const done = progress.puzzles || {}
  const lastTime = (word: string) => (done[word] ? Date.parse(done[word].last) : -Infinity)
  /** 詞裡其他的字，他看過幾個 */
  const familiar = (word: string, char: string) => [...word].filter((c) => c !== char && progress.watched[c]).length
  // 每個字挑一個詞：上次沒拼對的先複習，再來是沒拼過的，都拼過了挑最久沒拼的
  const choices = watched.map((entry) => {
    const words = shuffle(wordsFor(entry), random)
    const concrete = (w: string) => (NO_PICTURE.has(w) ? 0 : 1)
    const again = words.find((w) => done[w.text]?.lastOk === false)
    const fresh = words.filter((w) => !done[w.text])
      .sort((a, b) => concrete(b.text) - concrete(a.text) || familiar(b.text, entry.char) - familiar(a.text, entry.char))
    const word = again ?? fresh[0] ?? [...words].sort((a, b) => lastTime(a.text) - lastTime(b.text))[0]
    return { entry, word, review: Boolean(again), fresh: !again && fresh.length > 0 }
  })
  const reviews = shuffle(choices.filter((c) => c.review), random).slice(0, REVIEWS)
  // 其他的：有新詞的字先；同樣有新詞的，看越多次的越前面，但打散一點，不要每次都同一批
  const ranked = shuffle(choices.filter((c) => !c.review), random).sort((a, b) => Number(b.fresh) - Number(a.fresh) || seen(b.entry) - seen(a.entry))
  const top = ranked.slice(0, n * 2)
  // 他指名要拼的字排第一題（那個字沒有畫得出來的詞就照原本的）
  const warm = (want ? choices.find((c) => c.entry.char === want) : undefined) ?? top[0] ?? reviews[0]
  // 複習的先排進去，再補其他的；畫面用詞當題目的編號，同一個詞不能出兩次
  const used = new Set(warm ? [warm.word.text] : [])
  const rest: typeof choices = []
  for (const c of [...reviews, ...shuffle(top.slice(1), random), ...ranked.slice(n * 2)]) {
    if (rest.length >= n - 1) break
    if (c === warm || used.has(c.word.text)) continue
    used.add(c.word.text)
    rest.push(c)
  }
  const picked = [warm, ...shuffle(rest, random)].filter(Boolean)
  const known = watched.map((c) => c.char)
  const everyone = library.map((c) => c.char)
  const allWords = library.flatMap((c) => wordsFor(c))
  // 看詞找圖：第一題不出（先暖身），只出每個字都看過的詞
  const readable = (w: string) => !NO_PICTURE.has(w) && [...w].every((c) => progress.watched[c])
  const pictureAt = new Set(shuffle(picked.map((_, i) => i).filter((i) => i > 0 && readable(picked[i].word.text)), random).slice(0, pictures))
  return picked.map(({ entry, word, review }, i) => {
    const chars = [...word.text]
    const base = { word: word.text, emoji: word.emoji!, char: entry.char, slot: chars.indexOf(entry.char), ...(review ? { review: true } : {}) }
    if (pictureAt.has(i)) {
      const others = pickPictureDecoys(word.text, word.emoji!, allWords, cards - 1, random, tricky)
      if (others.length === cards - 1) return { kind: 'picture' as const, ...base, options: shuffle([word.text, ...others], random) }
    }
    const decoys = pickDecoys(entry.char, word.text, known, everyone, (i === 0 && !tricky ? 2 : cards) - 1, random, tricky)
    return { kind: 'char' as const, ...base, options: shuffle([entry.char, ...decoys], random) }
  })
}

/**
 * 看詞找圖的其他圖：圖不能跟答案一樣、彼此也不重複；跟答案沒有共同字的詞先挑（日出 跟 生日 都有日，太像）。
 * alike（難一點）：反過來先挑一個有共同字的詞，要讀清楚另一個字才分得出來。
 */
export function pickPictureDecoys(word: string, emoji: string, all: { text: string; emoji?: string }[], n: number, random = Math.random, alike = false) {
  const share = (w: string) => [...w].some((c) => word.includes(c))
  const pool = shuffle(all.filter((w) => w.text !== word && w.emoji && w.emoji !== emoji && !NO_PICTURE.has(w.text)), random)
    .sort((a, b) => Number(share(a.text)) - Number(share(b.text)))
  if (alike) {
    const i = pool.findIndex((w) => share(w.text))
    if (i > 0) pool.unshift(...pool.splice(i, 1))
  }
  const out: string[] = []
  const used = new Set([emoji])
  for (const w of pool) {
    if (out.length >= n) break
    if (used.has(w.emoji!)) continue
    used.add(w.emoji!)
    out.push(w.text)
  }
  return out
}

/**
 * 其他的字卡：不在這個詞裡、長得不像答案、聽起來也不一樣、彼此不重複；優先挑他看過的字。
 * 看過的字不夠就從整個字庫補。
 */
export function pickDecoys(target: string, word: string, known: string[], everyone: string[], n: number, random = Math.random, alike = false) {
  const inWord = new Set(word)
  const ok = (c: string) => c !== target && !inWord.has(c) && !looksAlike(c, target) && !soundsAlike(c, target)
  const out: string[] = []
  // 難一點：先放一張他看過、長得像的字
  if (alike) {
    const similar = shuffle(known.filter((c) => c !== target && !inWord.has(c) && looksAlike(c, target) && !soundsAlike(c, target)), random)[0]
    if (similar && n > 0) out.push(similar)
  }
  for (const pool of [shuffle(known.filter(ok), random), shuffle(everyone.filter(ok), random)]) {
    for (const c of pool) if (out.length < n && !out.includes(c)) out.push(c)
  }
  return out
}

/**
 * 圖鑑按字排：每個拼過詞的字一排，最近拼的字在前；同一排先放拼好的詞，再放這個字還沒拼過的詞（只露出影子）。
 * 他會看到「火」還有別的詞可以收，字跟詞就這樣一串串連起來。
 */
export function shelves(library: CharEntry[], progress: Progress) {
  const done = collection(progress)
  const order = [...new Set(done.map((d) => d.char))]
  const byChar = new Map(library.map((c) => [c.char, c]))
  const have = new Set(done.map((d) => d.word))
  return order.map((char) => {
    const entry = byChar.get(char)
    // 這個字的詞只要拼過就算（火山在「火」那題拼的，「山」這排也算拼過）
    const own = done.filter((d) => d.char === char).map((d) => d.word)
    const words = (entry ? wordsFor(entry) : []).map((w) => w.text)
    const solved = [...new Set([...own, ...words.filter((w) => have.has(w))])]
    const rest = words.filter((w) => !have.has(w))
    // 只有一個詞的字不算「收集完」，太容易了
    return { char, solved, rest, complete: rest.length === 0 && solved.length > 1 }
  })
}

/**
 * 別的遊戲要順口唸一個有這個字的詞（餵大怪獸找對時）：每次換一個，畫得出來的具體詞優先，
 * 不要每次都是字卡上的第一個詞。沒有能用的就退回第一個詞。
 */
export function exampleWord(entry: CharEntry, random = Math.random) {
  const concrete = wordsFor(entry).filter((w) => !NO_PICTURE.has(w.text))
  return concrete.length ? pick(concrete, random) : entry.words?.[0]
}

/** 拼好 word 之後，這個字能拼的詞是不是全部收集到了（have：已經拼過的詞）。 */
export function completesChar(entry: CharEntry | undefined, have: Set<string>) {
  const words = entry ? wordsFor(entry) : []
  return words.length > 1 && words.every((w) => have.has(w.text))
}

/** 圖鑑：拼好過的詞，新的在前。 */
export function collection(progress: Progress) {
  return Object.entries(progress.puzzles || {}).sort((a, b) => Date.parse(b[1].first) - Date.parse(a[1].first)).map(([word, p]) => ({ word, ...p }))
}
