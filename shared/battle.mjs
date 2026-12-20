/**
 * 英雄對戰：一個字決勝負（畫面在 src/play/battle/，玩法在 README 的「⚔️ 英雄對戰」）。
 *
 * 他挑自己的英雄和電腦對手，聽一個詞、從三張字卡補上空格裡的字：答對我方出招，答錯對手出招。
 * 這個檔是規則與資料，Mac 與 iPad 單機版共用：
 *   SCHOOLS   招式家族：命中噴出的元素、預設特效、這一家的題目
 *   MOVES     角色的專屬大招（選配）。沒有這一列的角色也能上場，用家族的「彩虹流星」
 *   BEATS     出招節拍：換姿勢、放音效、CSS 動畫的延遲都讀這一張
 *   fighter   把一位角色的姿勢包變成上場的樣子（每一格用哪張圖、哪種特效、出哪些題目）
 *   deckFor   題目怎麼排；duelResult、validBattle 一題的紀錄怎麼記、怎麼驗
 * 會唸到的句子（BATTLE_LINES）伺服器會預先做成音檔（server/voice.mjs）。
 */

/**
 * 招式家族。**順序不要改**：沒有專屬大招的角色是用 id 算出家族的（defaultMove），換了順序他們就換家族。
 *   element    命中時噴出來的東西；沒有專屬大招時飛出去的也是它
 *   fx         家族的預設特效（src/play/battle/fx/ 的登記表）。
 *              shot：飛行物帶著殘影沿著家族的軌跡飛過去；volley：再多兩顆元素，上下各一。
 *              命中的樣子每個家族不一樣（星芒、落雷、水柱、爆炸、葉片旋轉、旋渦），具名特效也有
 *   questions  這一家的題目：詞（word）挖掉第 blank 個字（從 0 算），跟兩個干擾字（decoys）一起給他選。
 *              出題時唸詞和例句（sentence），他聽得到這個詞怎麼用。題目只用字庫裡的字（測試擋著）
 */
export const SCHOOLS = {
  star: {
    element: '⭐', fx: 'shot',
    questions: [
      { word: '星光', blank: 1, decoys: ['手', '木'], sentence: '星光一閃一閃。' },
      { word: '月光', blank: 0, decoys: ['魚', '草'], sentence: '月光照在河上。' },
      { word: '天空', blank: 0, decoys: ['火', '耳'], sentence: '天空好藍。' },
      { word: '太陽', blank: 1, decoys: ['手', '車'], sentence: '太陽出來了！' },
      { word: '金星', blank: 1, decoys: ['足', '鳥'], sentence: '天上有金星。' },
      { word: '小星星', blank: 2, decoys: ['水', '馬'], sentence: '小星星在眨眼。' },
    ],
  },
  wind: {
    element: '🌪️', fx: 'shot',
    questions: [
      { word: '大風', blank: 1, decoys: ['米', '足'], sentence: '大風把帽子吹跑了！' },
      { word: '白雲', blank: 1, decoys: ['牛', '牙'], sentence: '白雲像小羊。' },
      { word: '飛鳥', blank: 0, decoys: ['石', '耳'], sentence: '飛鳥回家了。' },
      { word: '快跑', blank: 1, decoys: ['花', '瓜'], sentence: '小兔，快跑！' },
      { word: '風車', blank: 0, decoys: ['嘴', '草'], sentence: '風車轉呀轉。' },
      { word: '飛天', blank: 1, decoys: ['米', '牙'], sentence: '小龍飛天了！' },
    ],
  },
  bolt: {
    element: '⚡', fx: 'shot',
    questions: [
      { word: '打雷', blank: 1, decoys: ['花', '腳'], sentence: '轟隆，打雷了！' },
      { word: '閃電', blank: 0, decoys: ['草', '羊'], sentence: '閃電照亮天空。' },
      { word: '電車', blank: 0, decoys: ['口', '羊'], sentence: '我坐電車回家。' },
      { word: '雷雨', blank: 1, decoys: ['耳', '魚'], sentence: '雷雨過後有彩虹。' },
      { word: '電光', blank: 1, decoys: ['日', '馬'], sentence: '一道電光劃過。' },
      { word: '電燈', blank: 1, decoys: ['羊', '耳'], sentence: '我打開電燈。' },
    ],
  },
  leaf: {
    element: '🍃', fx: 'shot',
    questions: [
      { word: '樹葉', blank: 1, decoys: ['腳', '牛'], sentence: '樹葉落下來。' },
      { word: '森林', blank: 0, decoys: ['牙', '米'], sentence: '森林裡有小鹿。' },
      { word: '小草', blank: 1, decoys: ['聞', '足'], sentence: '小草冒出頭。' },
      { word: '石頭', blank: 1, decoys: ['雨', '鳥'], sentence: '石頭沉下去了。' },
      { word: '花生', blank: 0, decoys: ['雲', '耳'], sentence: '我愛吃花生。' },
      { word: '竹子', blank: 0, decoys: ['月', '雷'], sentence: '熊貓吃竹子。' },
    ],
  },
  water: {
    element: '💧', fx: 'shot',
    questions: [
      { word: '河水', blank: 0, decoys: ['牙', '火'], sentence: '河水跑得快。' },
      { word: '大海', blank: 1, decoys: ['書', '嘴'], sentence: '大海有浪花。' },
      { word: '雨水', blank: 1, decoys: ['馬', '力'], sentence: '雨水滴在傘上。' },
      { word: '冰山', blank: 0, decoys: ['耳', '雲'], sentence: '海上有冰山。' },
      { word: '雪人', blank: 0, decoys: ['米', '口'], sentence: '一起堆雪人！' },
      { word: '水球', blank: 1, decoys: ['鳥', '足'], sentence: '水球破了！' },
    ],
  },
  fire: {
    element: '🔥', fx: 'volley',
    questions: [
      { word: '火山', blank: 0, decoys: ['魚', '米'], sentence: '火山冒煙了！' },
      { word: '火車', blank: 0, decoys: ['口', '羊'], sentence: '火車過山洞。' },
      { word: '火花', blank: 1, decoys: ['耳', '魚'], sentence: '火花飛上天。' },
      { word: '紅花', blank: 0, decoys: ['門', '耳'], sentence: '小蝶停在紅花上。' },
      { word: '火光', blank: 1, decoys: ['腳', '米'], sentence: '火光照亮山洞。' },
      { word: '火球', blank: 1, decoys: ['耳', '手'], sentence: '火球飛過來了！' },
    ],
  },
}

/**
 * 專屬大招（選配）。角色只要有站姿就能上場；想給他自己的招式就加一列：
 *   school  招式家族（SCHOOLS 的鍵）：決定光色、軌跡、命中的聲音和題目
 *   name    招式名稱：選角色、出招時唸出來，畫面上也看得到
 *   icon    飛出去的東西（emoji）
 *   lead    （可省略）出招前的兩格姿勢：[預備, 蓄力]。沒寫就從姿勢包裡挑（FALLBACK）
 *   pose    出招那一格的姿勢
 *   fx      （可省略）具名特效，沒寫就用家族的預設特效。兩個角色可以共用同一種，
 *           有哪些見 src/play/battle/fx/index.tsx 的登記表：
 *             arrow 一箭穿三星    rebound 回力球      icicles 地面三連冰柱   quake 地震腳印
 *             rain 從天而降       beam 光束／水柱     roll 滾地             dash 衝刺
 *             sonic 音波          volley 一次三顆（火系的預設，別家也能用）
 * 姿勢是 public/hero/<id>/ 底下的檔名（不寫副檔名），一定要在角色自己的姿勢包裡：
 * 打錯字會默默換成別張圖，所以測試會擋。
 */
export const MOVES = {
  frostlion: { school: 'water', name: '冰山三連擊', icon: '🧊', lead: ['ready', 'lift'], pose: 'slam', fx: 'icicles' },
  skyshot: { school: 'star', name: '一箭穿三星', icon: '🏹', lead: ['nock', 'draw'], pose: 'release', fx: 'arrow' },
  comet: { school: 'wind', name: '閃電回力球', icon: '⚽', lead: ['dash', 'stride'], pose: 'kick', fx: 'rebound' },
  boltking: { school: 'bolt', name: '雷鳴彈弓', icon: '⚡', lead: ['aim', 'power'], pose: 'fire' },
  boomfrog: { school: 'bolt', name: '肚皮響雷鼓', icon: '🥁', lead: ['ready', 'jump'], pose: 'croak', fx: 'sonic' },
  ironturtle: { school: 'water', name: '鐵甲大浪', icon: '🌊', lead: ['shell', 'peek'], pose: 'balance' },
  hercules: { school: 'fire', name: '大力流星拳', icon: '👊', lead: ['club', 'lift'], pose: 'slam', fx: 'quake' },
  cerberus: { school: 'fire', name: '三頭火球', icon: '🔥', lead: ['guard', 'drool'], pose: 'chomp' },
  flyking: { school: 'star', name: '天馬光炮', icon: '☄️', pose: 'jump', fx: 'beam' },
  trainmachine: { school: 'bolt', name: '火車衝鋒', icon: '🚂', pose: 'dash', fx: 'dash' },
  bigfoot: { school: 'leaf', name: '腳印地震', icon: '🐾', lead: ['tiptoe', 'sole'], pose: 'stomp', fx: 'quake' },
  bot: { school: 'bolt', name: '伸縮電拳', icon: '🥊', pose: 'extend' },
  bunny: { school: 'leaf', name: '紅蘿蔔雨', icon: '🥕', lead: ['ready', 'dash'], pose: 'leap', fx: 'rain' },
  burglar: { school: 'wind', name: '布袋旋風', icon: '💰', pose: 'sack' },
  climbgoat: { school: 'leaf', name: '山頂飛石', icon: '🪨', lead: ['climb', 'charge'], pose: 'headbutt', fx: 'rain' },
  dragonking: { school: 'water', name: '龍王大海嘯', icon: '🌊', lead: ['windup', 'leap'], pose: 'stomp' },
  eric: { school: 'fire', name: '火輪衝刺', icon: '🛞', pose: 'dash', fx: 'roll' },
  flydragon: { school: 'wind', name: '飛龍捲風', icon: '🌪️', pose: 'fly' },
  golem: { school: 'leaf', name: '石頭保齡球', icon: '🪨', pose: 'ball', fx: 'roll' },
  hippo: { school: 'water', name: '河馬噴泉', icon: '💦', lead: ['gape', 'cannonball'], pose: 'spout', fx: 'beam' },
  jerry: { school: 'star', name: '月光骨頭', icon: '🦴', pose: 'throw' },
  mouse: { school: 'bolt', name: '起司電光輪', icon: '🧀', pose: 'cheese', fx: 'roll' },
  pegasus: { school: 'wind', name: '飛馬流雲', icon: '☁️', pose: 'fly' },
  pig: { school: 'star', name: '放大鏡光束', icon: '🔎', pose: 'point', fx: 'beam' },
  raccoon: { school: 'leaf', name: '花生連發', icon: '🥜', pose: 'throw', fx: 'volley' },
  rex: { school: 'fire', name: '恐龍大腳印', icon: '🦖', pose: 'bigStomp', fx: 'quake' },
  sheriff: { school: 'bolt', name: '閃電警笛', icon: '🚨', pose: 'whistle', fx: 'sonic' },
  shinobi: { school: 'wind', name: '忍法木頭陣', icon: '🪵', lead: ['sign', 'power'], pose: 'sign', fx: 'rain' },
  sleepanda: { school: 'leaf', name: '竹葉大翻滾', icon: '🎋', pose: 'ball', fx: 'roll' },
  snowy: { school: 'water', name: '冰雪大雪球', icon: '❄️', lead: ['inhale', 'chill'], pose: 'blow', fx: 'roll' },
  strongman: { school: 'fire', name: '大力飛啞鈴', icon: '🏋️', pose: 'press' },
  three: { school: 'star', name: '三倍幸運星', icon: '🌟', pose: 'jump', fx: 'volley' },
  thunder: { school: 'bolt', name: '連環落雷', icon: '⚡', lead: ['windup', 'frenzy'], pose: 'bang', fx: 'rain' },
  yang: { school: 'wind', name: '賽車衝刺', icon: '🏎️', pose: 'dash', fx: 'dash' },
  alien: { school: 'star', name: '飛碟光波', icon: '🛸', pose: 'beam', fx: 'beam' },
  astronaut: { school: 'star', name: '月球彈跳', icon: '🌕', pose: 'float', fx: 'rebound' },
  brick: { school: 'leaf', name: '積木大山', icon: '🧱', pose: 'stack', fx: 'rain' },
  cape: { school: 'wind', name: '披風旋風', icon: '🌀', pose: 'fly' },
  car: { school: 'bolt', name: '閃電車輪', icon: '🏎️', pose: 'fast', fx: 'dash' },
  dino: { school: 'leaf', name: '恐龍吼叫', icon: '🦕', pose: 'roar', fx: 'sonic' },
  firefighter: { school: 'water', name: '消防水柱', icon: '💦', pose: 'hose', fx: 'beam' },
  monster: { school: 'fire', name: '大嘴辣椒', icon: '🌶️', pose: 'roar' },
  ninja: { school: 'wind', name: '旋轉飛星', icon: '💫', pose: 'throw' },
  pirate: { school: 'water', name: '海盜水炮', icon: '💣', pose: 'treasure' },
  robot: { school: 'bolt', name: '機器雷射', icon: '🔋', pose: 'fly', fx: 'beam' },
  shark: { school: 'water', name: '鯊魚浪花', icon: '🫧', pose: 'chomp' },
  warrior: { school: 'fire', name: '火花飛盾', icon: '🛡️', pose: 'swing', fx: 'rebound' },
}

/** 沒有專屬大招的角色都用這一招；飛出去的是家族的元素 */
const DEFAULT_MOVE = { name: '彩虹流星', pose: 'jump' }

/** 選角色時排最前面的幾位（新來的、招式最精彩的）；其他照 src/play/poses.ts 的順序 */
export const FEATURED = ['frostlion', 'skyshot', 'comet', 'boltking', 'boomfrog', 'ironturtle', 'cerberus', 'hercules', 'flyking', 'trainmachine']

/**
 * 出招節拍：從選字那一刻算起，每一格在第幾毫秒換上。**這是唯一的出處**——
 * 畫面照它換姿勢、放音效（src/play/battle/timeline.ts），CSS 從舞台上的 --t-<格> 讀同一組數字推出動畫的延遲。
 *   ready   贏的一方擺出第一格前置姿勢
 *   charge  蓄力：出招的人腳下的底座聚光，題目區把答案填進空格
 *   pose    發招：出招姿勢、飛行物出發（咻一聲）
 *   hit     命中：輸的一方受擊閃一下、舞台震動、衝擊波和家族的命中、家族的聲音
 *   land    輸的一方倒地，贏的一方開心
 *   win     收尾：贏的一方腳下噴出元素、頭上彈出獎盃、比分加一跳一下（兩邊的姿勢跟 land 一樣）
 * 改一格的時間，CSS 裡掛在那一格的動畫會跟著移。「必須剛好在命中那一刻到」的動畫（飛行物、最後一根冰柱…）
 * 長度也從 發招→命中 的時間推（battle-fx.css 的 --fly），會跟著縮放；純裝飾的收尾長度是固定的。
 */
export const BEATS = { ready: 0, charge: 155, pose: 330, hit: 680, land: 920, win: 1110 }
/** 一場演完：舞台淨空、接下一題。收尾那一格的歡呼要演半秒，演完再停一下獎盃和比分才收（最多 1.8 秒，孩子等不住） */
export const ROUND_MS = 1760

/** 畫面上的字（他讀不到，都要唸得出來，所以也都在 BATTLE_LINES 裡） */
export const BATTLE = {
  title: '英雄對戰', pickMe: '選你的英雄', choose: '選你的英雄，再選一位對手。', rival: '換你選對手！', go: '開始對戰', shuffle: '隨機配對',
  win: '你贏了！', lose: '對手贏了！', change: '換英雄', review: '再聽一次', replay: '重播上一場', home: '回首頁',
  you: '我方', foe: '對手', short: '字卡不夠，請先回首頁。', swap: '對調',
  hint: '聽詞選字。答對你出招，答錯對手出招！',
}

/** 所有題目攤平成一張：每題補上答案（char）和它的家族 */
export const QUESTIONS = Object.entries(SCHOOLS).flatMap(([school, { questions }]) =>
  questions.map((q) => ({ ...q, school, char: q.word[q.blank] })))

/** 對戰會唸到的每一句。角色的名字另外從主角設定讀（server/voice.mjs 的 battleNames） */
export const BATTLE_LINES = [
  DEFAULT_MOVE.name,
  ...Object.values(BATTLE),
  ...Object.values(MOVES).map((m) => m.name),
  ...QUESTIONS.flatMap((q) => [q.word, q.sentence, q.char, ...q.decoys]),
]

/**
 * 每一格沒有指定姿勢時，依序找姿勢包裡有的那一張；都沒有就用站姿
 * （所以只有一張 idle 的新角色每一格都有畫面）。
 */
const FALLBACK = {
  base: ['show', 'idle'],
  ready: ['ready', 'think', 'angry', 'idle'],
  charge: ['dash', 'jump', 'reach', 'show', 'happy'],
  pose: ['throw', 'jump', 'happy'],
  win: ['happy', 'show'],
  hit: ['surprised', 'scared', 'dizzy'],
  land: ['dizzy', 'slip', 'oops', 'surprised'],
}

/** 一位角色上場的樣子：名字、招式、每一格用哪張圖、哪種特效、出哪一家的題目。poses 是他姿勢包裡有的圖 */
export function fighter(id, name, poses) {
  const move = Object.hasOwn(MOVES, id) ? MOVES[id] : defaultMove(id)
  const school = SCHOOLS[move.school]
  const own = (...list) => list.find((p) => poses.includes(p)) ?? 'idle'
  const [first, second] = move.lead ?? []
  return {
    id, name,
    school: move.school, element: school.element,
    move: move.name, icon: move.icon, fx: move.fx ?? school.fx,
    base: own(...FALLBACK.base),
    ready: own(first, ...FALLBACK.ready),
    charge: own(second, ...FALLBACK.charge),
    pose: own(move.pose, ...FALLBACK.pose),
    win: own(...FALLBACK.win),
    hit: own(...FALLBACK.hit),
    land: own(...FALLBACK.land),
    questions: QUESTIONS.filter((q) => q.school === move.school),
  }
}

/** 沒有專屬大招：用 id 算出一個固定的家族（同一位角色每次都一樣） */
function defaultMove(id) {
  const keys = Object.keys(SCHOOLS)
  const school = keys[[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % keys.length]
  return { school, name: DEFAULT_MOVE.name, icon: SCHOOLS[school].element, pose: DEFAULT_MOVE.pose }
}

/**
 * 這一場的題目順序，分數小的先出：上次選錯的詞 0、自己家族的 2、其他 5；上次選對的再往後 5，
 * 還沒看過那個字的影片往後 1，同分的隨機。三張字卡也洗過。
 * 詞和干擾字都要是他看得到的字（known）才出。
 */
export function deckFor(hero, known, watched, history, random = Math.random) {
  const available = (q) => [...q.word, ...q.decoys].every((c) => known.has(c))
  const own = hero.questions.filter(available)
  return QUESTIONS.filter(available).map((q) => {
    const prev = history?.[q.word]
    const missed = prev && prev.picked !== q.char
    const rank = (missed ? 0 : own.includes(q) ? 2 : 5) + (prev?.picked === q.char ? 5 : 0) + (watched[q.char] ? 0 : 1) + random()
    const cards = [q.char, ...q.decoys].map((char) => ({ char, key: random() })).sort((a, b) => a.key - b.key).map((o) => o.char)
    return { ...q, rank, cards }
  }).sort((a, b) => a.rank - b.rank)
}

const pickResult = (q, picked) => (q.char === picked ? 'won' : 'lost')

/** 選了一張字卡：一題就是一場，馬上結算。重播只讀這份結果，不會再記一次。同一位角色打自己、不在選項裡的字不算 */
export function duelResult(hero, rival, q, picked) {
  if (hero === rival || !q.cards.includes(picked)) return null
  return { kind: 'battle', hero, rival, word: q.word, char: q.char, picked, move: 2, result: pickResult(q, picked), mode: 'quick' }
}

const RESULTS = ['playing', 'won', 'lost']
const validId = (id) => typeof id === 'string' && /^[a-z][a-z0-9_-]{0,63}$/.test(id)

/** 收一筆對戰紀錄之前先驗（伺服器和單機版都走 shared/play-events.mjs） */
export function validBattle(e) {
  const q = QUESTIONS.find((p) => p.word === e.word && p.char === e.char)
  if (!q) return false
  if (![q.char, ...q.decoys].includes(e.picked)) return false
  if (![0, 1, 2].includes(e.move) || !RESULTS.includes(e.result)) return false
  if (!validId(e.hero) || !validId(e.rival) || e.hero === e.rival) return false
  // 舊版（一場打好幾回合）還在排隊沒送出的紀錄沒有 mode，照原本的規則收
  if (e.mode === undefined) return true
  // 一字決勝：一題一場，勝負要跟選的字對得上
  return e.mode === 'quick' && e.move === 2 && e.result === pickResult(q, e.picked)
}

/**
 * 某一格這位角色擺哪張圖。beat 是節拍名，不是檔名：受擊要用他自己的 surprised、dizzy 之類。
 * winning：這一場他是出招的那一邊。
 */
export function poseAt(hero, winning, beat) {
  if (!beat) return 'idle'
  // 輸的一方：先站著，被打中受擊，之後倒地到收尾
  if (!winning) {
    if (beat === 'hit') return hero.hit
    if (beat === 'land' || beat === 'win') return hero.land
    return 'idle'
  }
  // 出招的一方：預備、蓄力、出招照自己的；命中那一格維持出招姿勢，之後開心
  if (beat === 'hit') return hero.pose
  if (beat === 'land') return hero.win
  return hero[beat]
}
