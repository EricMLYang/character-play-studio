/**
 * 孩子端固定會唸的句型。伺服器照這裡預先把每個字會唸到的句子做成音檔（server/voice.mjs），
 * 畫面也用同一個函式組句子，兩邊才會一字不差地對上；對不上的句子會退回瀏覽器朗讀，聲音不一樣、手機上可能沒聲音。
 *
 * 新遊戲有固定台詞：跟字有關的在 LINES 加句型並放進 linesForEntry；跟字無關的放 FIXED_LINES。
 * 臨時組出來、沒辦法預先做的句子（例如字火車接的詞）不用放這裡。
 */
export const LINES = {
  /** 小鎮居民的自我介紹 */
  townHello: (char) => `我是${char}！`,
  townWord: (char, word) => `我是${char}！${word}的${char}`,
  /** 餵大怪獸：點菜、點錯時說那是什麼字 */
  feedAsk: (char) => `我要吃${char}！`,
  feedNotThis: (char) => `這是${char}耶！`,
  /** 詞語拼圖：先唸詞，再說要補的是哪個字（生日的日） */
  puzzleAsk: (char, word) => `${word}的${char}`,
  /** 詞語拼圖：這個字的詞全部收集到了 */
  puzzleAll: (char) => `${char}的詞全部找到了！`,
}

/** 跟字無關、每次都一樣的句子 */
export const FIXED_LINES = {
  eggStart: '這顆蛋會打嗝！白的左邊，放誰呢？',
  eggNext: '小恐龍叫雷蛙媽媽！包的左邊，放誰呢？',
  eggPat: '提手旁加白，拍！雷蛙用手拍一拍，蛋裂開了！',
  eggFear: '豎心旁加白，怕！雷蛙心裡好怕，蛋還追著他跑！',
  eggHug: '提手旁加包，抱！雷蛙用手抱寶寶，寶寶也抱住了他的臉！',
  eggRun: '足字旁加包，跑！雷蛙拔腿就跑，寶寶搭便車！',
  eggAgain: '再點同一隻，牠還會搗蛋喔！',
  eggHatch: '蛋裡是誰？',
  eggGuide: '按住小怪獸，看看會發生什麼事！拖到空格，或點一下！',
  eggPatMore: '拍！用手再拍一下，蛋噗的一聲，把雷蛙噴上天！',
  eggFearMore: '怕！雷蛙心裡怕怕的，嚇得放了一個超大的屁！',
  eggRunMore: '跑！兩隻腳跑太快，臭襪子飛到寶寶頭上啦！',
  eggHugMore: '抱！兩隻手抱太緊，寶寶打了個嗝，雷蛙轉了三圈！',
  eggHand: '提手旁！不要搔我癢啦！',
  eggHeart: '豎心旁！我的心跳得好快！',
  eggFoot: '足字旁！誰的腳這麼臭？',
  eggReplay: '再玩一次',

  feedHungry: '我肚子好餓喔！',
  feedFull: '我吃飽了！謝謝你！',
  feedRecap: '我吃到了這些字！',
  /** 肚子撐滿了要爆炸、爆完縮回來 */
  feedSwell: '肚子好撐喔…',
  feedBoom: '砰！',
  feedAgain: '好好玩！我還要吃！',
  /** 吃太飽睡著 */
  feedSleepy: '吃得好飽…好想睡喔…',
  feedSnore: '呼…呼…',
  feedWake: '我睡飽了！還要吃！',
  /** 打嗝飛上天 */
  feedBloat: '肚子好脹喔…',
  feedBurp: '嗝～！',
  feedFly: '哇！我飛上天又掉下來了！',
  /** 變成彩虹怪獸 */
  feedWarm: '肚子熱熱的…',
  feedMagic: '變！',
  feedRainbow: '我變成彩虹怪獸了！',
  /** 看過的字再打開：先想一下再看（每次重看都變成一次回想） */
  recallAsk: '你還記得這是什麼字嗎？',
  /** 他自己把字描完了（先唸那個字，再唸這句）：整個看字流程最值得講的一刻 */
  movedIn: '搬進你的小鎮了！',
  /** 描完之後邀他遮起來憑記憶寫；寫出來了先唸那個字再唸這句 */
  blindInvite: '遮起來，自己寫寫看！',
  wroteBlind: '沒有偷看就寫出來了！好厲害！',
  movedGrow: '在小鎮長大了！',
  movedCrown: '戴上皇冠了！好厲害！',
  /** 開寶箱：最大的時刻之一，他讀不到字，要唸出來 */
  chestOpen: '哇！新朋友來了！',
  /** 一個字的星星集滿了（先唸那個字，再唸這句） */
  crownFull: '的星星集滿了！好厲害！',
  /** 今天的路（src/play/today.ts）：每一站的那句話，以及走完 */
  pathRecall: '先把前幾天的字想起來！',
  pathNew: '來認識今天的新朋友！',
  pathWrite: '拿起魔法筆！寫什麼，就變什麼！',
  pathFamily: '看看今天的字住在哪一家！',
  pathRead: '用今天的字，讀一本小書！',
  /** 讀一讀那一站有故事可以讀的時候（src/play/stories.ts）：去故事屋 */
  pathStory: '去故事屋！你讀的字，會決定故事怎麼演！',
  pathHome: '回家囉！去小鎮看看！',
  pathAllDone: '今天的路走完了！好厲害！',
  /** 帶路（src/play/guide.ts）：全新的孩子頭五本書，每一步一句 */
  guideRescue: '小豬凍住了！快去救牠！',
  guideLearn: '認識這幾個字，就能打開一本新故事！',
  guideRead: '字都認識了！故事打開了，快來讀！',
  guideRest: '今天的故事讀完了！明天還有新故事！',
  guideToy: '打開一個新玩具了！按按看！',
  guideGrad: '五本故事都讀完了！整座樂園都打開了！',
  guideTap: '按橘色的大按鈕，就可以出發！',
  guideNext: '按橘色的按鈕，繼續下一步！',
  guideTrace: '換你用手指描！',
  guideStroke: '從亮亮的地方開始，跟著描！',
  guideNextChar: '好棒！再來認識下一個字！',
  guideLastChar: '好棒！字都認識了，去讀故事！',
  guideFriends: '好棒！今天的新字都認識了！',
  /** 今日戰報（src/play/DayCard.tsx）：後面一個一個接今天的字 */
  dayCard: '今天你認識了這些字！',
  /** 字卡上「以前長這樣」（src/play/origins.ts）：前面先唸那個字 */
  originSay: '以前長這樣！',
  /** 回家那一站：小鎮裡有字睡著了（src/play/naps.ts） */
  pathWake: '小鎮裡有字睡著了，去叫醒他們！',
  /** 小鎮：點睡著的居民，要找出他的名字叫醒他（後面接那個字） */
  wakeAsk: '他睡著了！找出這個字，叫醒他：',
  wakeUp: '醒來了！謝謝你！',
  /** 餵大怪獸的神秘料理（原本的小偵探）：怪獸不說字，盤子上一筆一筆畫出來，猜猜是誰 */
  guessWho: '猜猜我要吃誰？',
  /** 詞語拼圖 */
  puzzleHello: '來拼詞語囉！',
  puzzleRecap: '你拼好了這些詞！',
  puzzlePicture: '哪一張圖是這個詞？',
  puzzleNew: '新的詞！',
  // 哪個畫面當掉了（Oops.tsx）
  oops: '哎呀，跌倒了！按一下，再玩一次！',
  puzzlePerfect: '全部自己拼出來了！好厲害！',
  /** 識字動畫 v2 的「問他」：畫面暗下來只剩國字，明星轉向觀眾問，安靜等他回答（src/anim/clip.ts 的 ask） */
  clipAsk: '這是什麼字？',
}

/**
 * 餵大怪獸每一輪由一位夥伴來端菜，一進來先說這句：十八位各一句。
 * 字面是 src/play/partners.ts 的 serveLine 組出來的；放在這裡是因為音檔要先做好
 * （server/voice.mjs 只看得到 shared/）。兩邊對不上的話 tests/partners.test.mjs 會擋下來。
 */
export const PARTNER_SERVES = [
  '楊捷睿端菜來了！', '小老鼠端菜來了！', '大怪獸端菜來了！', '機器人端菜來了！', '海盜端菜來了！', '恐龍端菜來了！',
  '浣熊端菜來了！', '小豬端菜來了！', '太空人端菜來了！', '披風英雄端菜來了！', '忍者端菜來了！', '警長端菜來了！',
  '鯊魚端菜來了！', '勇士端菜來了！', '消防員端菜來了！', '外星人端菜來了！', '小汽車端菜來了！', '積木人端菜來了！',
]

/**
 * 系統語音單獨唸會唸錯音的字 → 改唸哪個同音字（沒有合適的同音字就寫注音）。畫面上的字不變，只換交給語音的那份文字。
 *
 * 這些字在詞裡面唸得對（教室、因為），單獨唸才會錯：「只」唸成ㄓ、「地」唸成˙ㄉㄜ、「教」唸成ㄐㄧㄠ。
 * 字卡一打開就是單獨唸，注音寫一個、聲音唸另一個，等於教錯。2026-12-26 用同音字的波形逐字比出來的
 * （做法在 docs/common-chars/README.md）；加新的多音字時照樣比一次。
 * 「重」不在字庫，是聲音的家的門牌：「重跑到字的旁邊」會唸成重新的重。
 */
export const READINGS = {
  只: '紙', 假: '甲', 什: '神',
  地: '弟', 著: 'ㄓㄜ˙', 得: '的', 漂: '票', 覺: '決', 為: '位', 種: '腫', 教: '叫', 發: 'ㄈㄚ', 重: '眾',
  還: '孩', 背: '貝', 相: '香', 樂: '勒',
}

/**
 * 一句話實際要交給語音唸的文字。只換單獨出現的那個字：字本身、「我是○！」「教室的教」「○的詞全部找到了！」，
 * 還有講這個字本身的地方（地的左邊有一個土、什總是跟著麼；聲音的家：種，念起來像重！）。
 */
export function spokenFor(char, text) {
  const say = READINGS[char]
  if (!say || !text.includes(char)) return text
  if (text === char) return say
  return text
    .replace(new RegExp(`^(我是|我要吃|這是)${char}(?=[！耶])`), `$1${say}`)
    .replace(new RegExp(`的${char}$`), `的${say}`)
    .replace(new RegExp(`(^|[，。！？：])${char}(?=[的就總]|，念起來|跑到字的)`, 'g'), `$1${say}`)
}

/** 一個字在孩子端會唸到的所有句子：字、語詞、小故事、小鎮自我介紹。 */
export function linesForEntry(entry) {
  const out = [entry.char, LINES.townHello(entry.char), LINES.feedAsk(entry.char), LINES.feedNotThis(entry.char)]
  for (const w of entry.words ?? []) if (w?.text) out.push(w.text, LINES.townWord(entry.char, w.text), LINES.puzzleAsk(entry.char, w.text))
  if (entry.words?.length) out.push(LINES.puzzleAll(entry.char))
  if (entry.concept?.hook) out.push(entry.concept.hook)
  return out
}
