import { audioContext } from './sfx'
import { withName } from './playerName'

/**
 * 唸字。優先播伺服器預先做好的音檔（public/voice/，見 server/voice.mjs）：
 * 時機固定、手機也出聲、每台裝置一樣。沒有音檔的句子（例如字火車臨時接的詞）
 * 退回瀏覽器的系統朗讀。兩種都是「新的打斷舊的」，一次只唸一句。
 * 句子裡的名字在這裡換成這台裝置設的（playerName.ts），呼叫的人照原句傳就好。
 */
type Item = { file: string; dur: number }

let items: Record<string, Item> = {}
let current: { stop: () => void } | null = null
/** 音檔唸到幾點（performance.now 的毫秒）；isSpeaking 用 */
let speakingUntil = 0

/** 抓音檔清單。沒抓到就等久一點再試（1、2、4……32 秒）：只試一次的話，網路斷一下，整場就都變成系統朗讀 */
function loadList(wait = 1000) {
  fetch('/voice/index.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
    .then((j) => { if (j?.items) items = j.items })
    .catch(() => { if (wait <= 32_000) setTimeout(loadList, wait, wait * 2) })
}
if (typeof fetch !== 'undefined' && typeof window !== 'undefined') loadList()

/** 音檔長度（秒）；沒有音檔回 undefined。 */
export const voiceDuration = (text: string) => items[withName(text)]?.dur

// ---------- 音檔放在哪 ----------
// 抓下來的原檔一句約 20KB，留著；解開的聲音一秒 0.2MB（原檔的二十倍），只留最近用到的 KEEP 句，要唸時再解只要幾毫秒。
// 以前解開的全部留到關掉為止：進一次搞怪字就 70MB，玩越久佔越多（2026-12-30 量的）。
const KEEP = 48
/** 這麼多句以內是馬上要唸的，先解開；再長的（書架上每一本的書名）只先抓下來 */
const SOON = 12
/** 先抓著等的，一次抓幾個 */
const LANES = 3
const files = new Map<string, Promise<ArrayBuffer | null>>()
/** 順序就是多久沒用到，最前面的最久 */
const opened = new Map<string, Promise<AudioBuffer | null>>()
let waiting: string[] = []
let busy = 0

function grab(file: string) {
  let p = files.get(file)
  if (!p) {
    p = fetch(`/voice/${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      // 網路斷一下沒抓到：不要記著，下次再抓
      .catch(() => { files.delete(file); return null })
    files.set(file, p)
  }
  return p
}

function open(file: string) {
  let p = opened.get(file)
  opened.delete(file)
  p ??= grab(file)
    // 解開會把原檔用掉，給它一份拷貝
    .then((data) => (data && audioContext()?.decodeAudioData(data.slice(0))) || null)
    .catch(() => null)
    .then((buffer) => { if (!buffer) opened.delete(file); return buffer })
  opened.set(file, p)
  if (opened.size > KEEP) opened.delete(opened.keys().next().value!)
  return p
}

function pump() {
  while (busy < LANES && waiting.length) {
    const file = waiting.shift()!
    if (files.has(file)) continue
    busy++
    void grab(file).then(() => { busy--; pump() })
  }
}

/**
 * 先把等一下會唸的句子抓下來，開口時不用等。
 * 一長串的要排隊：字的家族一進門就要五百句，全部一起抓的話，他馬上點的那一句會排在五百句後面。
 * 要唸的那句（say）不用排，直接抓；換到別的畫面時，新的那一串排前面。
 */
export function preloadVoice(texts: (string | undefined)[]) {
  const wanted = [...new Set(texts.flatMap((raw) => (raw && items[withName(raw)]?.file) || []))]
  if (wanted.length <= SOON) { wanted.forEach((file) => void open(file)); return }
  waiting = [...wanted, ...waiting.filter((file) => !wanted.includes(file))]
  pump()
}

function playFile(text: string, volume: number) {
  let source: AudioBufferSourceNode | null = null
  let cancelled = false
  current = { stop: () => { cancelled = true; try { source?.stop() } catch { /* 已經停了 */ } } }
  void open(items[text].file).then((buffer) => {
    const ac = audioContext()
    if (cancelled || !ac) return
    if (!buffer) { speak(text, 0.75, volume); return }
    source = ac.createBufferSource()
    source.buffer = buffer
    const gain = ac.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(ac.destination)
    source.start()
    speakingUntil = performance.now() + buffer.duration * 1000
  })
}

// ---------- 後援：系統朗讀 ----------
let voice: SpeechSynthesisVoice | null = null

const pickVoice = () => {
  const vs = speechSynthesis.getVoices()
  voice =
    vs.find((v) => v.lang === 'zh-TW') ||
    vs.find((v) => v.lang?.startsWith('zh')) ||
    null
}
if (typeof speechSynthesis !== 'undefined') {
  pickVoice()
  speechSynthesis.onvoiceschanged = pickVoice
}

function speak(text: string, rate: number, volume: number) {
  if (typeof speechSynthesis === 'undefined') return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-TW'
  u.rate = rate
  u.pitch = 1.15
  u.volume = volume
  if (voice) u.voice = voice
  speechSynthesis.speak(u)
}

/**
 * 慶祝畫面（寶箱、加冕）蓋住整個畫面的時候，背後那個遊戲還活著、計時器照跑，
 * 它排好的下一句會蓋掉慶祝的那句（say 一開頭就 stopSpeech）。
 * 蓋上去的畫面先 holdSpeech()，背後的 say 就變成不出聲；自己要講話時用 over=true 繞過。
 * 回傳解除函式，關掉的時候呼叫。
 */
let held = 0
export function holdSpeech() {
  held += 1
  stopSpeech()
  let done = false
  return () => { if (!done) { done = true; held = Math.max(0, held - 1) } }
}

/** 唸一句。rate 只影響後援的系統朗讀（音檔的速度是做好的）。over：蓋在最上面的那一層才用。 */
export function say(line: string, rate = 0.75, volume = 1, over = false) {
  if (held && !over) return
  const text = withName(line)
  stopSpeech()
  if (items[text]) playFile(text, volume)
  else speak(text, rate, volume)
}

/** 唸 n 次，每次間隔 gap 毫秒。回傳取消函式。 */
export function sayRepeat(text: string, times = 3, gap = 1100, volume = 1) {
  let i = 0
  say(text, 0.75, volume)
  const id = setInterval(() => {
    if (++i >= times) return clearInterval(id)
    say(text, 0.75, volume)
  }, gap)
  return () => { clearInterval(id); stopSpeech() }
}

/**
 * 這句大概唸多久（毫秒）：有音檔照音檔的長度，沒有（系統朗讀）就用字數估。
 * 下一句、下一個動作要等它唸完才接，不然會蓋掉他正在聽的那句。
 */
export const lasts = (text: string) => (voiceDuration(text) ?? 0.3 * [...withName(text)].length + 0.5) * 1000

/**
 * 一句接一句唸完，回傳取消函式。
 * 帶數字或帶字的句子做不出音檔，拆成幾句固定句子＋那個字就都有音檔可以用（首頁那隻角色就是這樣講話的）。
 */
export function sayAll(texts: string[], rate = 0.75, gap = 300, over = false) {
  const timers: number[] = []
  let at = 0
  for (const text of texts) {
    timers.push(window.setTimeout(() => say(text, rate, 1, over), at))
    at += lasts(text) + gap
  }
  return () => { timers.forEach(clearTimeout); stopSpeech() }
}

/**
 * 現在有沒有在唸字。景裡飛過去的小鳥叫一聲之前先問這個：唸字是主角，裝飾的聲音不能蓋到它。
 */
export function isSpeaking() {
  if (performance.now() < speakingUntil) return true
  return typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking
}

export function stopSpeech() {
  speakingUntil = 0
  current?.stop()
  current = null
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}
