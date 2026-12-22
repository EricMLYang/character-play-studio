import { questById } from './adventures.mjs'
import { radicalById } from './radicals.mjs'
import { soundById } from './phonetics.mjs'
/**
 * All daily records use Taiwan time, including timestamps saved as UTC.
 * 格式器建一次就好：首頁每拿到一顆星星就會對每一筆紀錄算一次台灣日期
 * （今天的路、星星），每次都 new 一個要花十幾毫秒。
 */
let dayFormat = null
export function taiwanDay(value = new Date()) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  dayFormat ||= new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  })
  return dayFormat.format(date)
}

/** 把這筆紀錄的那一天（台灣日期）加進玩過的日子：不重複、照日期排，家長才看得出隔天有沒有回來玩。 */
export const addDay = (days, at) => [...new Set([...days, taiwanDay(at)])].sort()

/** 玩過的日子（addDay 排好的）裡有幾次是「昨天玩過、今天又來」。 */
export const nextDayReturns = (days) =>
  days.filter((day, i) => i > 0 && Date.parse(day) - Date.parse(days[i - 1]) === 86400000).length

/**
 * 每個字的場景：決定孩子端字卡的背景小動畫。
 * 存在字卡的 scene 欄位；沒填的字（含還沒分類的新字）一律是 sparkle。
 */
export const SCENES = ['rain', 'fire', 'glow', 'grow', 'fly', 'bounce', 'zap', 'sparkle']

// Existing imported media predates review; preserve its published behavior.
export const isPublished = (media) => media.review === undefined || media.review === 'published'
export const publishedMedia = (entry) => (entry.media || []).filter(isPublished)

export function completeWatch(progress, char, at = new Date().toISOString()) {
  const previous = progress.watched?.[char]
  // 舊紀錄只看過一次時，最後一次就是第一次。看過多次則保留未知。
  const earliest = previous?.first ?? (previous?.count === 1 ? previous.last : undefined)
  let first = previous ? earliest : at
  if (first && Date.parse(at) < Date.parse(first)) first = at
  return {
    ...progress,
    watched: { ...progress.watched, [char]: { count: (previous?.count || 0) + 1, ...(first ? { first } : {}),
      last: previous?.last && Date.parse(previous.last) > Date.parse(at) ? previous.last : at } },
  }
}

/**
 * 描完一個字，它就搬進孩子的小鎮。筆跡存最新的一次（字是他寫的，不是字型），
 * 次數決定居民長多大。strokes 是 hanzi-writer 內部座標（0–1024，y 朝上）。
 */
/**
 * 他描完一個字。blind＝遮起來、沒有外框，憑記憶寫出來的（研究上寫字的好處來自分析字的結構，
 * 描線條只有一半；所以 traces 算每一次，blind 另外算，小鎮長大與寫字那顆星看的是 blind）。
 */
export function addTrace(progress, char, strokes, at = new Date().toISOString(), blind = false) {
  const previous = progress.town?.[char]
  const newer = !previous || Date.parse(at) >= Date.parse(previous.last)
  return {
    ...progress,
    town: { ...progress.town, [char]: {
      traces: (previous?.traces || 0) + 1,
      blind: (previous?.blind || 0) + (blind ? 1 : 0),
      first: previous?.first && Date.parse(previous.first) < Date.parse(at) ? previous.first : at,
      last: newer ? at : previous.last,
      strokes: newer ? strokes : previous.strokes,
    } },
  }
}

/** 小鎮居民長到第幾級（1～5）：搬進來是 1，每憑記憶寫一次長一級，第 5 級戴皇冠 */
export const residentLevel = (resident) => Math.min(1 + (resident?.blind || 0), 5)
export const CROWN_LEVEL = 5

/**
 * 魔法筆的合體（shared/spells.mjs 的 COMBOS）：這個詞最近一次合出來的時間（合過的就一直住在魔法世界裡）。
 * 原本記第一次（像魔法鍋記「發現」），但用到它的都要的是「最近」：挑一輪時三天內合過的先不排、首頁路旁站最近合的。
 * 離線補送的舊紀錄晚到，不蓋掉新的。
 */
export function fuseWord(progress, word, at = new Date().toISOString()) {
  const previous = progress.fused?.[word]
  if (previous && Date.parse(previous) >= Date.parse(at)) return progress
  return { ...progress, fused: { ...progress.fused, [word]: at } }
}

/**
 * 魔法鍋第一次變出這個字的時間，之後再變出來不改。魔法鍋 2026-10-24 拿掉了，孩子端不再送這種紀錄；
 * 留著是為了收舊裝置佇列裡還沒送到的，而且這份紀錄仍算「找到牠的家」那顆星（下面的 foundHome）。
 */
export function discover(progress, char, at = new Date().toISOString()) {
  const previous = progress.lab?.[char]
  if (previous && Date.parse(previous) <= Date.parse(at)) return progress
  return { ...progress, lab: { ...progress.lab, [char]: at } }
}

/** 孩子自己組的詞最多留幾個：首頁要放得下，新的擠掉最舊的。 */
export const MAX_WORDS = 8

/** 自己組的詞：2～4 個字，可以重複（跳跳）。 */
export const validWord = (text) => typeof text === 'string' && [...text].length >= 2 && [...text].length <= 4

/**
 * 孩子自己組的詞（字火車）：記最後一次組出來的時間，新的排前面，超過上限丟掉最舊的。
 * remove 是他自己按掉；比那次更新的組合不受影響（離線補送時順序可能亂掉）。
 */
export function saveWord(progress, text, at = new Date().toISOString(), remove = false) {
  const { [text]: previous, ...rest } = progress.words || {}
  if (previous && Date.parse(previous) > Date.parse(at)) return progress
  if (remove) return previous === undefined ? progress : { ...progress, words: rest }
  const words = Object.entries({ ...rest, [text]: at }).sort((a, b) => Date.parse(b[1]) - Date.parse(a[1])).slice(0, MAX_WORDS)
  return { ...progress, words: Object.fromEntries(words) }
}

/**
 * 餵大怪獸：聽到字、自己把字找出來。每個字有一個「記住程度」box（0–5），
 * 答對升一級、隔更久再考；答錯降一級、今天再考一次。隔幾天再想起來，比一直重看記得牢。
 */
export const RECALL_DAYS = [0, 1, 2, 4, 7, 15]

export function recall(progress, char, ok, at = new Date().toISOString()) {
  const previous = progress.recall?.[char]
  const counts = { right: (previous?.right || 0) + (ok ? 1 : 0), wrong: (previous?.wrong || 0) + (ok ? 0 : 1) }
  // 離線補送的舊事件：次數照算，但不能把比較新的那次決定的排程改掉
  if (previous && Date.parse(at) < Date.parse(previous.last)) return { ...progress, recall: { ...progress.recall, [char]: { ...previous, ...counts } } }
  const box = ok ? Math.min((previous?.box ?? 0) + 1, RECALL_DAYS.length - 1) : Math.max((previous?.box ?? 0) - 1, 0)
  const due = taiwanDay(Date.parse(at) + (ok ? RECALL_DAYS[box] : 0) * 864e5)
  return { ...progress, recall: { ...progress.recall, [char]: { box, due, last: at, ...counts } } }
}

/**
 * 詞語拼圖：看圖聽詞，把詞裡缺的那個字補上。拼好的詞收進他的詞語圖鑑。
 * 記第一次拼好的時間（圖鑑照這個排）、最後一次、拼了幾次、其中幾次第一下就找對，
 * 以及最後一次是不是第一下就對（lastOk：沒對的詞下一輪先回來複習）。
 */
export const validPuzzle = (event) => typeof event.word === 'string' && typeof event.ok === 'boolean' &&
  [...event.word].length >= 2 && [...event.word].length <= 4 && [...event.word].includes(event.char)

export function solvePuzzle(progress, word, char, ok, at = new Date().toISOString()) {
  const previous = progress.puzzles?.[word]
  const time = Date.parse(at)
  // 離線補送的舊紀錄：次數照算，但「最後一次」的時間與結果留給比較新的那筆
  const newer = !previous || Date.parse(previous.last) <= time
  const entry = {
    char,
    first: previous && Date.parse(previous.first) < time ? previous.first : at,
    last: newer ? at : previous.last,
    count: (previous?.count || 0) + 1,
    right: (previous?.right || 0) + (ok ? 1 : 0),
    lastOk: newer ? ok : previous.lastOk ?? true,
  }
  return { ...progress, puzzles: { ...progress.puzzles, [word]: entry } }
}

/**
 * 故事屋：記下他看過哪幾種結果（一種一張貼紙）、讀完幾遍。
 * beat 是「頁 id:字」（shared/stories.mjs 的 beatOf），第一次看到的時間留著；done 是讀完一遍。
 */
export function readStory(progress, id, beat, done, at = new Date().toISOString()) {
  const previous = progress.stories?.[id]
  const time = Date.parse(at)
  const entry = {
    first: previous && Date.parse(previous.first) < time ? previous.first : at,
    last: !previous || Date.parse(previous.last) <= time ? at : previous.last,
    count: (previous?.count || 0) + (done ? 1 : 0),
    // 舊紀錄只有 last。收到新貼紙之前先保留已知的讀完日。
    completed: done && time >= Date.parse(previous?.completed ?? '1970-01-01') ? at :
      previous?.completed ?? (previous?.count ? previous.last : undefined),
    seen: { ...previous?.seen, ...(beat && !previous?.seen?.[beat] ? { [beat]: at } : {}) },
  }
  return { ...progress, stories: { ...progress.stories, [id]: entry } }
}

/**
 * 主角館：他把這個名字拼完、看完那一段（shared/names.mjs 的 id）。記第一次、最後一次、拼了幾次。
 * 離線補送的舊紀錄：次數照算，第一次換成比較早的、最後一次留給比較新的。
 */
export function spellName(progress, id, at = new Date().toISOString()) {
  const previous = progress.names?.[id]
  const time = Date.parse(at)
  const entry = {
    first: previous && Date.parse(previous.first) < time ? previous.first : at,
    last: !previous || Date.parse(previous.last) <= time ? at : previous.last,
    count: (previous?.count || 0) + 1,
  }
  return { ...progress, names: { ...progress.names, [id]: entry } }
}

/** 剛讀完的辨識另記，避免影響隔幾天再考的排程。 */
export function recordStoryRecall(progress, { story, char, picked, at, cards, after, origin, ask }) {
  const answer = { story, char, picked, at, ...(cards && { cards }), ...(after && { after, origin }), ...(ask && { ask }) }
  return { ...progress, storyRecall: [...(progress.storyRecall ?? []), answer] }
}

/**
 * 故事屋的過三關（src/play/gateRules.ts）：記下過關時一共讀完幾遍，下一次從這裡再數。
 * skip 是家長長按放行，一樣重新數，但不算過關。離線補送的舊紀錄不把時間往回改。
 */
export function passGate(progress, skip, at = new Date().toISOString()) {
  const old = progress.gate ?? { passes: 0, skips: 0, last: '', reads: 0 }
  return { ...progress, gate: {
    passes: old.passes + Number(!skip), skips: old.skips + Number(skip),
    last: old.last && Date.parse(old.last) > Date.parse(at) ? old.last : at,
    reads: Object.values(progress.stories ?? {}).reduce((n, s) => n + s.count, 0),
  } }
}

/** 指讀小書：text 是整句（含標點），char 是他要指出來的那個字（要在句子裡），ok 是第一下就指對 */
export const validBook = (event) => typeof event.text === 'string' && [...event.text].length >= 3 && [...event.text].length <= 16 &&
  typeof event.char === 'string' && [...event.text].includes(event.char) && typeof event.ok === 'boolean' &&
  (event.mine === undefined || typeof event.mine === 'boolean')

/** 記下他讀過的一句：讀了幾次、幾次第一下就指對；mine＝最後一頁他自己接的 */
export function readBook(progress, text, char, ok, at = new Date().toISOString(), mine = false) {
  const previous = progress.books?.[text]
  const time = Date.parse(at)
  const newer = !previous || Date.parse(previous.last) <= time
  const entry = {
    char,
    first: previous && Date.parse(previous.first) < time ? previous.first : at,
    last: newer ? at : previous.last,
    count: (previous?.count || 0) + 1,
    right: (previous?.right || 0) + (ok ? 1 : 0),
    ...(mine || previous?.mine ? { mine: true } : {}),
  }
  return { ...progress, books: { ...progress.books, [text]: entry } }
}

/**
 * 字的家族的「找家人」：family 是哪一家（radicals.mjs 的部首家、phonetics.mjs 的聲音家，
 * 或 word-<字> 的詞家族），char 是他自己找出來的那個字。詞家族找的是詞（word），那個詞要含這個字。
 */
export const validRadical = (event) => {
  if (typeof event?.char !== 'string' || typeof event.ok !== 'boolean') return false
  if (typeof event.family === 'string' && event.family.startsWith('word-')) {
    return event.family === `word-${event.char}` && typeof event.word === 'string' && [...event.word].length >= 2 && [...event.word].length <= 4 && [...event.word].includes(event.char)
  }
  const family = radicalById(event.family) || soundById(event.family)
  return Boolean(family && Object.hasOwn(family.members, event.char))
}

/** 記下他在哪一家找到了哪個字；第一次找到的時間留著（離線補送的舊紀錄比較早就換成它） */
export function findFamily(progress, family, char, at = new Date().toISOString(), word) {
  const key = word || char
  if (!progress.familyLast || Date.parse(at)>Date.parse(progress.familyLast)) progress={...progress,familyLast:at}
  const found = progress.radicals?.[family] || {}
  if (found[key] && Date.parse(found[key]) <= Date.parse(at)) return progress
  return { ...progress, radicals: { ...progress.radicals, [family]: { ...found, [key]: at } } }
}

/**
 * 一個字可以收集的五顆星，剛好是五個不同的地方：看過它、自己把它寫出來、餵大怪獸時自己認出來、
 * 在詞裡讀到它（詞語拼圖或指讀小書）、在部首家族找到它的家。集滿五顆＝這個字他整個樂園都玩過一遍了。
 *
 * 星星完全從已經在記的紀錄算出來，不另外存一份：舊的進度檔一打開就有星星，
 * 也不會有「紀錄有、星星沒有」這種對不起來的狀況。
 * where 是缺這顆星時要去哪個遊戲（games.tsx 的 id），watch 這顆在字卡裡就拿得到，所以是 null。
 */
export const STAR_DEEDS = [
  { id: 'watch', icon: '👀', label: '看過這個字', where: null, todo: (char) => `看一次「${char}」就拿到了` },
  { id: 'write', icon: '✏️', label: '憑記憶寫出來', where: null, todo: (char) => `描完「${char}」之後，按「遮起來，自己寫寫看」` },
  { id: 'recall', icon: '🍽️', label: '自己認出來', where: 'feed', todo: (char) => `去餵大怪獸，聽到「${char}」自己把它找出來` },
  { id: 'puzzle', icon: '📖', label: '在詞裡讀到', where: 'puzzle', todo: (char) => `去詞語拼圖，把「${char}」補進一個詞裡` },
  { id: 'family', icon: '🏠', label: '找到牠的家', where: 'roots', todo: (char) => `去部首家族，找到「${char}」住哪一家` },
]
export const MAX_STARS = STAR_DEEDS.length

/**
 * 2026-10-25 之前「描完」就有寫字那顆星，之後要憑記憶寫（blind）。
 * 在那之前搬進小鎮的字照舊算拿到，他已經拿到的星星不會變少。
 */
export const WRITE_STAR_CUTOVER = Date.parse('2026-10-25T00:00:00+08:00')
const wroteIt = (resident) => Boolean(resident) && ((resident.blind || 0) > 0 || Date.parse(resident.first) < WRITE_STAR_CUTOVER)
/** 魔法鍋刪掉之前變出來過的字，直接算成「找到牠的家」 */
const foundHome = (progress, char) => Boolean(progress.lab?.[char]) ||
  Object.entries(progress.radicals || {}).some(([id, family]) => Boolean(family?.[char]) || (id === `word-${char}` && Object.keys(family || {}).length > 0))

/** 一個字拿到哪幾顆星：{ watch: true, write: false, ... }。 */
export function charStars(progress, char) {
  return {
    watch: (progress.watched?.[char]?.count || 0) > 0,
    write: wroteIt(progress.town?.[char]),
    // 靠提示才吃到的不算：這顆星要的是「他自己認出來」
    recall: (progress.recall?.[char]?.right || 0) > 0,
    // 在詞裡讀到：詞語拼圖補上過，或在小書裡指出來過
    puzzle: Object.values(progress.puzzles || {}).some((p) => p.char === char) || Object.values(progress.books || {}).some((b) => b.char === char),
    family: foundHome(progress, char),
  }
}

/** 描過、但還沒憑記憶寫過：寫字那顆星先亮一半 */
export const tracedOnly = (progress, char) => Boolean(progress.town?.[char]) && !wroteIt(progress.town[char])

/**
 * 每個字幾顆星，整份紀錄只掃一遍。首頁有兩百多張字卡，一張一張去翻紀錄會把每次更新都變慢。
 * 回傳的 Map 只有「至少一顆星」的字；沒出現過的字就是 0 顆。
 */
export function starIndex(progress) {
  const stars = new Map()
  const mark = (char) => stars.set(char, (stars.get(char) || 0) + 1)
  for (const [char, watched] of Object.entries(progress.watched || {})) if (watched?.count > 0) mark(char)
  for (const [char, resident] of Object.entries(progress.town || {})) if (wroteIt(resident)) mark(char)
  for (const [char, box] of Object.entries(progress.recall || {})) if (box?.right > 0) mark(char)
  for (const char of new Set([...Object.values(progress.puzzles || {}).map((p) => p.char), ...Object.values(progress.books || {}).map((b) => b.char)])) mark(char)
  const homes = new Set([...Object.keys(progress.lab || {}), ...Object.entries(progress.radicals || {}).flatMap(([id, f]) =>
    id.startsWith('word-') ? (Object.keys(f || {}).length ? [id.slice(5)] : []) : Object.keys(f || {}))])
  for (const char of homes) mark(char)
  return stars
}

/** 總共幾顆星。字庫裡已經刪掉的字也算進去——那些星星他確實拿過。 */
export const totalStars = (progress) => [...starIndex(progress).values()].reduce((sum, n) => sum + n, 0)

/** 筆跡只收合理的形狀：最多 40 筆，每筆最多 64 個點，座標在字框附近。 */
export function validStrokes(strokes) {
  return Array.isArray(strokes) && strokes.length > 0 && strokes.length <= 40 && strokes.every((s) =>
    Array.isArray(s) && s.length >= 2 && s.length <= 128 && s.length % 2 === 0 &&
    s.every((n) => Number.isInteger(n) && n >= -400 && n <= 1500))
}

export const negativeTags =['unclear', 'noisy', 'confusing', 'fast']
export const feedbackTags = ['love', 'clear', ...negativeTags]
export const revisionTags = (entry) => negativeTags.filter((tag) =>
  (entry.feedback || []).some((feedback) => feedback.tags.includes(tag)))

export function addFeedback(entry, tags, at = new Date().toISOString(), mediaFile) {
  if (!Array.isArray(tags) || !tags.length || tags.some((tag) => !feedbackTags.includes(tag))) {
    throw new Error('請選擇有效的回饋標籤')
  }
  entry.feedback = [...(entry.feedback || []), { tags, at, ...(mediaFile ? { mediaFile } : {}) }]
  entry.needsRedo = Boolean(entry.needsRedo || tags.some((tag) => negativeTags.includes(tag)))
}

export function publishMedia(entry, file, audioMode, volume, checks) {
  const media = entry.media.find((m) => m.file === file)
  if (!media) throw new Error('找不到這個版本')
  if (!['original', 'narration'].includes(audioMode) || !Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new Error('發音或音量設定不正確')
  }
  if (!checks?.shape || !checks?.pronunciation || !checks?.volume) throw new Error('請先確認字形、發音與音量')
  for (const other of entry.media) {
    if (other.kind === media.kind && isPublished(other)) other.review = 'paused'
  }
  Object.assign(media, { review: 'published', audioMode, volume, checkedAt: new Date().toISOString(), checks })
  entry.status = 'live'
  // An old version must not clear feedback received after it was produced.
  if (media.kind === 'video' && !(entry.feedback || []).slice(media.feedbackCount ?? 0)
    .some((f) => f.tags.some((t) => negativeTags.includes(t)))) entry.needsRedo = false
  return media
}

/** 自由選部首，只收集看過的戲，不影響認字、找家人或複習。 */
export function seePartScene(progress, char, at) {
  if (progress.partScenes?.[char]) return progress
  return { ...progress, partScenes: { ...progress.partScenes, [char]: at } }
}

// 0 只記開啟，1～3 才是孩子操作得到的結果。保留台灣日期以便辨識隔天回訪。
// 不更新 watched 或星星，收藏重播也不送事件。
export function recordGag(progress, { char, result, at }) {
  const old = progress.gags?.[char] ?? { opens: 0, days: [], counts: [0, 0, 0] }
  const days = addDay(old.days, at)
  const counts = old.counts.map((n, i) => n + Number(result === i + 1))
  const first = result && (!old.first || Date.parse(at) < Date.parse(old.first)) ? at : old.first
  const entry = { ...old, opens: old.opens + Number(result === 0), days, counts, ...(first && { first }) }
  return { ...progress, gags: { ...progress.gags, [char]: entry } }
}

// 造詞工廠的發現、筆順完成與詞義首答分開計，不改拼圖、複習或星星。
export function recordFactory(progress, {char, mode, target, at}) {
  const factory = progress.factory ?? {}
  const empty = () => ({ seen:0, free:0, writes:0, right:0, attempts:0, days:[] })
  const found = factory[char] ?? empty()
  const days = addDay(found.days, at)
  const next = { ...factory, [char]: { ...found, days, seen:found.seen+1,
    free:found.free+Number(mode==='free'), writes:found.writes+Number(mode==='pen') } }
  if (mode==='mission') {
    const row = next[target] ?? empty()
    next[target] = { ...row, attempts:row.attempts+1, right:row.right+Number(char===target) }
  }
  return { ...progress, factory:next }
}

// 冒險按劇情保存，不以日期重設。錯誤選項也保存，隔天接續不重算第一次作答。
// 找不到那個冒險（排隊中的舊紀錄，冒險後來改名或拿掉了）就原樣不動：孩子端開機會把排隊的紀錄疊一次，丟例外就整個開不起來。
export function recordQuest(progress,e){
  const q=questById(e.char)
  if (!q) return progress
  const old=progress.quests?.[e.char]
  const log=old?{...old}:{stage:0,branch:-1,missed:[],badges:[],starts:0,resumes:0,days:[],sources:{},finishes:0,replays:0,
    changes:0,attempts:0,right:0,leaves:[0,0,0]}
  const i=e.index
  switch(e.action){
    case 'start':
      if(e.source==='town')break
      log.starts++
      if(old && old.stage<3)log.resumes=(log.resumes??0)+1
      log.sources={...log.sources,[e.source]:(log.sources[e.source]??0)+1}
      if(log.stage===3){ log.stage=0;log.branch=-1;log.missed=[] }
      break
    case 'pick':{
      if(log.stage!==0 || log.missed.includes(i) || !q.picks[i])break
      const ok=q.picks[i][0]===q.answer
      if(!log.missed.length){log.attempts++;log.right+=Number(ok)}
      if(ok)log.stage=1
      else log.missed=[...log.missed,i]
      break
    }
    case 'branch':
      if(log.stage===1){log.stage=2;log.branch=i}
      break
    case 'finish':
      if(log.stage===2 && i===log.branch){
        log.stage=3
        log.finishes++
        log.badges=[...new Set([...log.badges,i])]
      }
      break
    case 'change':
      if(log.stage>=2){log.stage=1;log.changes++}
      break
    case 'restart':
      log.stage=0;log.branch=-1;log.missed=[]
      break
    case 'leave':
      if(log.stage<3)log.leaves=log.leaves.map((n,j)=>n+Number(j===log.stage))
      break
    case 'replay':log.replays++;break
  }
  log.days=addDay(log.days,e.at)
  if(!log.last || Date.parse(log.last)<Date.parse(e.at))log.last=e.at
  return {...progress,quests:{...progress.quests,[q.id]:log}}
}

// 一場記一次，picked 是選的字。重播不計次，舊版的未完回合不算場數。
export function recordBattle(progress,{word,char,picked,result,at}){
  const b=progress.battle??{games:0,wins:0,words:{}}
  const prev=b.words[word]??{tries:0,first:0}
  const recent=Date.parse(prev.last)>Date.parse(at)?{last:prev.last,picked:prev.picked}:{last:at,picked}
  const entry={tries:prev.tries+1,first:prev.first+Number(char===picked),...recent}
  return {...progress,battle:{games:b.games+Number(result!=='playing'),wins:b.wins+Number(result==='won'),words:{...b.words,[word]:entry}}}
}
