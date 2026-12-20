/**
 * 造詞工廠（src/play/Factory.tsx）的內容：四個主題字，各配三個字，每個組起來都是真詞。
 * 只有任務模式指定目標；自由玩時三個答案都可以演。
 *
 * 一個主題一筆，畫面不認得任何一個主題，加一個主題只要在這裡加一筆、在 factory/Film.tsx 演那三個詞：
 * - base：主題字。prefix 為 true 時選的字放在它前面（足＋球＝足球），不然接在後面（火＋車＝火車）
 * - icon：主題鈕上的圖示；sky：短片的天空色；snow：短片裡飄雪
 * - hero：演短片的角色；title：主題名（念給他聽的 aria-label）；intro：自由玩時的開場白
 * - choices：三個選項。char 選的字、icon 選項鈕上的圖示、sound 演出的音效（src/lib/sfx.ts 的函式名字）、
 *   line 演完說的那句、ask 任務模式的題目
 */
export const THEMES = [
  {
    base: '火', icon: '🚂', sky: '#57cfff', hero: 'pig', title: '小豬出門', intro: '小豬趕著出門！火，接上什麼字呢？',
    choices: [
      { char: '車', icon: '🚂', sound: 'toot', line: '火車！車門關不起來，屁股太大啦！', ask: '小豬要沿著鐵軌去阿嬤家，該搭什麼？' },
      { char: '山', icon: '🌋', sound: 'rumble', line: '火山！咻！小豬飛上天，變成小黑炭！', ask: '小豬想看岩漿從山頂噴出來，要去哪裡？' },
      { char: '箭', icon: '🚀', sound: 'liftoff', line: '火箭！飛到月球才發現，褲子還在地球！', ask: '小豬要飛到月球，該搭什麼？' },
    ],
  },
  {
    base: '蛋', icon: '🍳', sky: '#ffc77b', hero: 'rex', title: '恐龍早餐', intro: '小恐龍餓了！蛋，後面放哪個字？',
    choices: [
      { char: '糕', icon: '🎂', sound: 'plop', line: '蛋糕！小恐龍，誰把奶油擠在你的頭上？', ask: '今天過生日，哪一樣可以插蠟燭？' },
      { char: '餅', icon: '🌯', sound: 'snap', line: '蛋餅！捲一捲，連恐龍也包進去啦！', ask: '早餐店煎好一張薄餅，加了蛋，要點哪一份？' },
      { char: '捲', icon: '🧇', sound: 'slide', line: '蛋捲！脆脆的蛋捲，怎麼長腳跑掉了？', ask: '小恐龍想吃又脆又空心的長條點心，選哪個？' },
    ],
  },
  {
    base: '雪', icon: '⛄', sky: '#689cd9', snow: true, hero: 'frog', title: '雷蛙過冬', intro: '雷蛙跑到雪地了！雪，可以變成什麼？',
    choices: [
      { char: '人', icon: '⛄', sound: 'whoosh', line: '雪人！誰說雪人不會跑？快逃啊！', ask: '雷蛙想堆兩顆雪球，用紅蘿蔔做鼻子，要堆什麼？' },
      { char: '花', icon: '❄️', sound: 'achoo', line: '雪花！鑽進鼻子，哈啾！全飛回天上了！', ask: '天上飄下白白的小冰晶，一片一片的，是什麼？' },
      { char: '糕', icon: '🍦', sound: 'bubble', line: '雪糕！冰冰涼涼，舌頭黏住啦！', ask: '雷蛙想舔一口冰涼的甜點，選哪一個？' },
    ],
  },
  {
    base: '球', icon: '⚽', sky: '#57cfff', prefix: true, hero: 'mouse', title: '老鼠玩球', intro: '小老鼠想玩球！這次把字放在球的前面！',
    choices: [
      { char: '足', icon: '⚽', sound: 'bonk', line: '足球！球沒進球門，小老鼠倒是進去了！', ask: '小老鼠要用腳把球踢進球門，選哪個？' },
      { char: '氣', icon: '🎈', sound: 'boing', line: '氣球！小老鼠飛上天，跟雲打招呼！', ask: '小老鼠要綁一條線，讓球飄起來，選哪個？' },
      { char: '地', icon: '🌏', sound: 'rumble', line: '地球！這顆球太大了，快跑啊！', ask: '我們住的星球叫什麼名字？' },
    ],
  },
]

/** 這個主題配上一個字組成的詞（還沒選的時候傳「？」，畫面就顯示「火？」「？球」） */
export const wordOf = (theme, char) => (theme.prefix ? char + theme.base : theme.base + char)
/** 一個主題的三個詞，照選項的順序 */
export const themeWords = (theme) => theme.choices.map((c) => wordOf(theme, c.char))
/** 全部的詞，照主題、選項的順序 */
export const FACTORY_WORDS = THEMES.flatMap(themeWords)
/** 他已經看過幾個詞演出來（遊戲架的副標、工廠頂列、家長的學習小結都用這個數） */
export const factoryFound = (progress) => FACTORY_WORDS.filter((w) => progress.factory?.[w]?.seen).length

/**
 * 伺服器收不收這筆造詞工廠紀錄：char 是十二個詞之一；任務模式的 target 要是同一個主題的詞，
 * 其他模式不帶 target。
 */
export function validFactory(e) {
  const theme = THEMES.find((t) => themeWords(t).includes(e.char))
  if (!theme) return false
  if (e.mode === 'mission') return themeWords(theme).includes(e.target)
  return ['free', 'pen', 'retry'].includes(e.mode) && e.target === undefined
}

/** 字火車（Train.tsx）接出這幾個詞時的特別車廂：[圖示, 開出去時說的那句] */
export const TRAINS = {
  火車: ['🚂', '火車冒煙了，嘟嘟，出發！'], 飛車: ['🪽', '飛車長出翅膀，飛過山頂！'],
  牛車: ['🐂', '牛車！小牛拉著車，哞！'], 風車: ['🌬️', '風車呼呼轉，把車吹起來啦！'],
  怪獸: ['👾', '怪獸張開大嘴，把車廂吞了！'], 恐龍: ['🦖', '恐龍！火車長出恐龍腳，跑起來了！'],
  屁車: ['💨', '你發明的屁車！噗！用屁加速！'],
}

/** 造詞工廠與字火車的固定台詞 */
export const FACTORY_SAY = {
  choose: '選一個字，看看會發生什麼事！', try: '哎呀，再想想看！', win: '答對了！換個任務吧！',
  pen: '魔法筆！選一個字，寫完就變出來！', write: '照著筆順寫寫看！', train: '接兩個字，按開火車！也可以點上面的圖，看火車變身！',
  made: '你發明的新組合！', known: '找到詞語了！', ride: '開火車囉！',
}

/** 要預先做成音檔的句子（server/voice.mjs） */
export const FACTORY_LINES = [
  ...Object.values(FACTORY_SAY), ...FACTORY_WORDS, ...Object.keys(TRAINS), ...Object.values(TRAINS).map(([, line]) => line),
  ...THEMES.flatMap((t) => [t.intro, ...t.choices.flatMap((c) => [c.char, c.line, c.ask])]),
]
