/**
 * 介面音效。全部用 Web Audio 現場合成，不需要任何音檔，也就不必等素材。
 * 音量刻意壓小：影片原音與系統朗讀才是主角，這些只是點擊的回饋。
 */
let ctx: AudioContext | null = null

/** 整個 app 共用一個 AudioContext：唸字音檔也從這裡播，第一次點擊解鎖之後大家都能出聲。 */
export function audioContext() {
  const Ctor = window.AudioContext || (window as any).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  wake()
  return ctx
}

/**
 * 聲音停住了就叫醒。suspended 是還沒有人碰過畫面；interrupted 是 iPad 鎖螢幕、切到別的 App、來電（Safari 才有）。
 * 兩種都不會自己好，不叫就一直沒聲音，他不會重新整理，iPad 版連重新整理都沒有。
 */
function wake() {
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {})
}

/** 回到畫面：先叫醒。Safari 有時說自己在跑、時鐘卻不動，等半秒還不動就關掉再開一次。 */
function comeBack() {
  if (!ctx || document.hidden) return
  wake()
  const ac = ctx, at = ac.currentTime
  window.setTimeout(() => {
    if (ac.state === 'running' && ac.currentTime === at) ac.suspend().then(() => ac.resume()).catch(() => {})
  }, 500)
}

if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', comeBack)
  window.addEventListener('pageshow', comeBack)
  // Safari 常常要等他真的碰到畫面（手指放開、點一下）才准出聲，所以每次都順手看一眼；已經在出聲就什麼都不做
  for (const type of ['touchend', 'click']) window.addEventListener(type, wake, { capture: true, passive: true })
}

/**
 * 一顆音：from → to 的滑音，指數收尾避免爆音。
 * 整段包 try/catch：音效是裝飾，絕不能讓例外往上竄到呼叫端。
 * （曾經因為指數滑音的目標值是 0 丟出 RangeError，把描字流程整個卡死。）
 */
function tone(delay: number, from: number, to: number, dur: number, type: OscillatorType, peak: number) {
  try {
    const ac = audioContext()
    if (!ac) return
    const at = ac.currentTime + delay
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    // exponentialRampToValueAtTime 的目標值不能是 0，也不能跨過 0
    if (to > 0 && to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + dur)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(peak, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    osc.connect(gain).connect(ac.destination)
    osc.start(at)
    osc.stop(at + dur + 0.03)
  } catch { /* 沒有音效也要能繼續玩 */ }
}

/** 點字卡。 */
export const tap = () => tone(0, 520, 880, 0.12, 'triangle', 0.11)
/** 換上一個／下一個。 */
export const swipe = () => tone(0, 900, 420, 0.16, 'sine', 0.08)
/** 描對一筆。每一筆往上爬一點，寫愈多愈有推進感。 */
export function stroke(index: number, total: number) {
  const pitch = 660 + (index / Math.max(total, 1)) * 520
  tone(0, pitch, pitch, 0.13, 'sine', 0.12)
}
/** 整個字寫完的小樂句。 */
export function cheer() {
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(i * 0.11, f, f, 0.26, 'triangle', 0.1))
}
/** 打一下小鼓：點菜前咚咚兩聲，讓孩子知道要聽了。 */
export const drum = () => tone(0, 190, 80, 0.16, 'sine', 0.2)
/** 肚子越脹越大：往上拉的嗚～ */
export function inflate() {
  tone(0, 160, 520, 0.9, 'sine', 0.1)
  tone(0.05, 240, 780, 0.85, 'triangle', 0.04)
}
/** 一陣白噪音：爆炸的「砰」靠它才有沙沙的質感。 */
function noise(delay: number, dur: number, peak: number) {
  try {
    const ac = audioContext()
    if (!ac) return
    const at = ac.currentTime + delay
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
    const src = ac.createBufferSource()
    const filter = ac.createBiquadFilter()
    const gain = ac.createGain()
    src.buffer = buffer
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1800, at)
    filter.frequency.exponentialRampToValueAtTime(200, at + dur)
    gain.gain.setValueAtTime(peak, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    src.connect(filter).connect(gain).connect(ac.destination)
    src.start(at)
  } catch { /* 沒有音效也要能繼續玩 */ }
}
/** 肚子撐爆：低低的砰，接一串亮晶晶的星星聲。 */
export function boom() {
  noise(0, 0.6, 0.22)
  tone(0, 140, 40, 0.5, 'sine', 0.25)
  ;[1318.5, 1568, 2093, 1760, 2637].forEach((f, i) => tone(0.25 + i * 0.07, f, f, 0.18, 'triangle', 0.05))
}
/** 打哈欠：往下滑的長長一聲。 */
export function yawn() {
  tone(0, 520, 380, 0.35, 'sine', 0.08)
  tone(0.3, 420, 180, 0.9, 'sine', 0.08)
}
/** 打呼：吸一口沙沙的氣，再呼嚕呼嚕吐出來。 */
export function snore() {
  noise(0, 0.5, 0.05)
  tone(0.55, 95, 70, 0.7, 'sawtooth', 0.045)
  tone(0.55, 190, 140, 0.7, 'sine', 0.03)
}
/** 超大的嗝：低低的、抖抖的。 */
export function burp() {
  ;[0, 0.07, 0.14, 0.21, 0.28].forEach((t, i) => tone(t, 130 - i * 8, 90 - i * 6, 0.1, 'sawtooth', 0.09))
  noise(0, 0.35, 0.06)
}
/** 咻～飛上天：比 whoosh 長，帶一陣風聲。 */
export function liftoff() {
  noise(0, 0.7, 0.08)
  tone(0, 300, 1600, 0.7, 'sine', 0.06)
}
/** 變身：一串往上爬的亮晶晶音階。 */
export function magic() {
  ;[523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(i * 0.08, f, f, 0.3, 'triangle', 0.06))
  tone(0.6, 1046.5, 2093, 0.5, 'sine', 0.05)
}
/** 拼圖卡進去：喀一聲，接兩個往上的亮音。 */
export function snap() {
  tone(0, 1800, 900, 0.05, 'square', 0.05)
  tone(0.06, 784, 784, 0.14, 'triangle', 0.1)
  tone(0.15, 1175, 1175, 0.22, 'triangle', 0.09)
}
/** 拿起一張卡（useDrag）：輕輕往上的「咻」 */
export const pickUp = () => tone(0, 420, 760, 0.09, 'sine', 0.07)
/** 放回去、沒放進目標：往下滑的軟音，不像「錯」——只是放回去而已 */
export const letGo = () => tone(0, 520, 300, 0.14, 'sine', 0.06)
/** 收進圖鑑：翻書頁的沙沙，接一個亮晶晶。 */
export function stash() {
  tone(0, 600, 1200, 0.18, 'sine', 0.06)
  tone(0.12, 1568, 2093, 0.25, 'triangle', 0.06)
}
/** 火車汽笛：嗚——，兩個音疊在一起才有汽笛的厚度。 */
export function toot() {
  tone(0, 520, 440, 0.45, 'sawtooth', 0.05)
  tone(0, 700, 592, 0.45, 'triangle', 0.045)
  tone(0.3, 392, 330, 0.3, 'sawtooth', 0.04)
}
/** 丟進鍋子：噗通。 */
export const plop = () => tone(0, 320, 140, 0.18, 'sine', 0.14)
/** 攪一攪：一串往上冒的泡泡。 */
export function bubble() {
  ;[0, 0.14, 0.26, 0.4, 0.5, 0.62, 0.72].forEach((t, i) => tone(t, 300 + i * 70 + (i % 2) * 90, 600 + i * 90, 0.09, 'sine', 0.08))
}
/** 變出來了：碰的一聲接一個亮音。 */
export function poof() {
  tone(0, 180, 60, 0.22, 'triangle', 0.14)
  tone(0.12, 880, 1760, 0.3, 'sine', 0.09)
}

// ---------- 自己寫字的特效（strokeThemes.ts）：每寫對一筆一聲，pitch 跟著第幾筆往上爬 ----------
const lift = (index: number, total: number) => 1 + (index / Math.max(total, 1)) * 0.6
/** 忍者刀：唰——一陣風切過去，尾巴一聲亮的「鏘」 */
export function slash(index: number, total: number) {
  noise(0, 0.16, 0.09)
  tone(0, 2400 * lift(index, total), 700, 0.14, 'sawtooth', 0.025)
  tone(0.1, 2600 * lift(index, total), 2600 * lift(index, total), 0.12, 'triangle', 0.05)
}
/** 噴火：呼——低低的風聲 */
export function flame(index: number, total: number) {
  noise(0, 0.4, 0.1)
  tone(0, 180 * lift(index, total), 90, 0.35, 'sawtooth', 0.03)
}
/** 閃電：滋滋往下掉的電流聲 */
export function zap(index: number, total: number) {
  tone(0, 1800 * lift(index, total), 120, 0.18, 'square', 0.04)
  noise(0.02, 0.12, 0.06)
}
/** 彩虹：三個音一起往上滑 */
export function chime(index: number, total: number) {
  const f = 660 * lift(index, total)
  ;[1, 1.25, 1.5].forEach((m, i) => tone(i * 0.05, f * m, f * m * 1.5, 0.3, 'sine', 0.05))
}
/** 星星：叮叮叮亮晶晶 */
export function twinkle(index: number, total: number) {
  const f = 1320 * lift(index, total)
  ;[0, 0.07, 0.14].forEach((t, i) => tone(t, f + i * 220, f + i * 220, 0.12, 'triangle', 0.05))
}
/** 泡泡：啵啵兩聲 */
export function pops(index: number, total: number) {
  ;[0, 0.1].forEach((t, i) => tone(t, 400 * lift(index, total) + i * 160, 900 + i * 200, 0.07, 'sine', 0.09))
}
/** 開花：軟軟往上的一聲 */
export function blossom(index: number, total: number) {
  tone(0, 520 * lift(index, total), 1040 * lift(index, total), 0.28, 'sine', 0.07)
  tone(0.08, 1560 * lift(index, total), 1560 * lift(index, total), 0.2, 'triangle', 0.03)
}
/** 恐龍腳印：咚、咚 */
export function stomp(index: number, total: number) {
  ;[0, 0.16].forEach((t) => tone(t, 150 * lift(index, total), 55, 0.16, 'sine', 0.2))
}
/** 結冰：喀啦喀啦的冰晶 */
export function frost(index: number, total: number) {
  const f = 2200 * lift(index, total)
  ;[0, 0.05, 0.1].forEach((t, i) => tone(t, f - i * 300, f - i * 300, 0.09, 'triangle', 0.04))
  noise(0, 0.1, 0.03)
}
/** 火箭：咻——飛過去 */
export function blast(index: number, total: number) {
  noise(0, 0.3, 0.06)
  tone(0, 300 * lift(index, total), 1500 * lift(index, total), 0.3, 'sine', 0.06)
}

// ---------- 動畫短片用（src/anim）----------
/** 蛋殼裂開：兩聲短促的喀。 */
export function crack() {
  tone(0, 1400, 300, 0.06, 'square', 0.05)
  tone(0.07, 900, 200, 0.08, 'square', 0.04)
}
/** 彈一下。 */
export const boing = () => tone(0, 200, 620, 0.2, 'sine', 0.12)
/** 杯子碰杯子。 */
export function clink() {
  tone(0, 2100, 2100, 0.12, 'triangle', 0.06)
  tone(0.03, 2700, 2700, 0.1, 'triangle', 0.04)
}
/** 咕嚕咕嚕。 */
export function gulp() {
  ;[0, 0.2, 0.4].forEach((t) => tone(t, 320, 140, 0.13, 'sine', 0.13))
}
/** 悶悶的雷聲：低頻往下沉，刻意壓小，不要嚇到人。 */
export function rumble() {
  tone(0, 95, 38, 0.9, 'sawtooth', 0.07)
  tone(0.06, 70, 32, 1.0, 'triangle', 0.12)
}
/** 東西砸到頭：咚＋一聲亮的。 */
export function bonk() {
  tone(0, 260, 90, 0.16, 'triangle', 0.16)
  tone(0.02, 1500, 1200, 0.08, 'square', 0.04)
}
/** 咻：快速飛過去。 */
export const whoosh = () => tone(0, 300, 1400, 0.22, 'sine', 0.06)
/** 滑音笛往上：跳很高、嚇一大跳。 */
export const slide = () => tone(0, 400, 1600, 0.45, 'sine', 0.09)
/** 滑音笛往下：失望、洩氣。 */
export const deflate = () => tone(0, 900, 180, 0.6, 'sine', 0.09)
/** 噗滋噴水。 */
export function splash() {
  ;[0, 0.05, 0.1, 0.15].forEach((t, i) => tone(t, 1200 - i * 150, 300, 0.1, 'sine', 0.07))
}
/** 打嗝：嗝！ */
export const hic = () => tone(0, 500, 900, 0.09, 'square', 0.06)
/** 小小的冒出來。 */
export const blip = () => tone(0, 700, 1300, 0.08, 'sine', 0.08)
/** 雷射：咻嗶。 */
export function laser() {
  tone(0, 1900, 260, 0.18, 'square', 0.05)
  tone(0.02, 2400, 400, 0.14, 'sine', 0.05)
}
/** 哈——啾！ */
export function achoo() {
  tone(0, 300, 700, 0.35, 'sine', 0.06)
  tone(0.4, 1400, 200, 0.16, 'square', 0.08)
  tone(0.42, 900, 150, 0.2, 'sawtooth', 0.05)
}

// ---------- 聲音設計包（2026-11-05）：每個地方有自己的聲音、連對會越爬越高 ----------
// 研究上沒有證據說音效幫助認字，這些是讓「做對了」更有感覺；音量都比唸字小很多（peak ≤ 0.07），
// 會跟唸字同時響的那幾個（ladder）刻意又短又輕，不能蓋到字音。

/** 五聲音階（C 大調去掉 4、7 級）：怎麼接都好聽，小孩連對十題也不會出現難聽的音 */
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093]

/**
 * 連對第 step 題（從 1 算）的三個音。連對越多起點越高，最多爬到第 8 級；
 * 錯一次 step 就回到 1（呼叫端算連對，dragDrop 之外的純函式，tests/sound-kit.test.mjs）。
 */
export function ladderNotes(step: number) {
  const start = Math.max(0, Math.min(PENTA.length - 3, Math.floor(step) - 1))
  return PENTA.slice(start, start + 3)
}
/** 答對的那一下：三個音一路往上，0.18 秒內結束 */
export function ladder(step: number) {
  ladderNotes(step).forEach((f, i) => tone(i * 0.06, f, f, 0.16, 'triangle', 0.06 - i * 0.012))
}

/**
 * 主角館拼對第 step 個字（從 1 算）的兩個音：比 tap() 亮、往上跳一個大一點的音程，
 * 每多拼一個字起點就高一級（五聲音階），拼到最後一個字聽起來「快好了」。純函式（tests/sound-kit.test.mjs）。
 */
export function rightNotes(step: number) {
  const start = Math.max(0, Math.min(PENTA.length - 3, Math.floor(step) - 1))
  return [PENTA[start], PENTA[start + 2]]
}
/** 主角館拼對一個字：叮－咚往上兩聲，再加一點很輕的高音亮片，0.25 秒內結束（跟唸字同時響，所以輕） */
export function rightNote(step: number) {
  const [a, b] = rightNotes(step)
  tone(0, a, a, 0.12, 'triangle', 0.07)
  tone(0.07, b, b * 1.02, 0.16, 'triangle', 0.06)
  tone(0.07, b * 2, b * 2, 0.12, 'sine', 0.015)
}

/** 每個地方的到站小旋律（stageScenes.ts 的景 id） */
export const ARRIVALS: Record<string, number[]> = {
  home: [523.25, 659.25, 783.99],
  feed: [392, 523.25, 659.25, 783.99],
  roots: [659.25, 783.99, 880],
  book: [523.25, 587.33, 659.25, 783.99],
  puzzle: [440, 523.25, 659.25],
  town: [783.99, 659.25, 523.25, 783.99],
  train: [392, 392, 523.25],
  meadow: [523.25, 783.99],
}
/** 走進一個地方：一陣輕輕的風聲，接那個地方自己的小旋律 */
export function arrive(scene: string) {
  noise(0, 0.22, 0.03)
  ;(ARRIVALS[scene] ?? ARRIVALS.meadow).forEach((f, i) => tone(0.12 + i * 0.09, f, f, 0.2, 'sine', 0.045))
}

/** 景裡飛過去的小動物（Stage 的 flyer）：小鳥啾啾、蜜蜂嗡、蝴蝶一聲很輕的叮 */
export function critter(emoji: string) {
  if (emoji === '🐦') { tone(0, 2600, 3400, 0.07, 'sine', 0.025); tone(0.12, 2800, 3600, 0.06, 'sine', 0.02); return }
  if (emoji === '🐝') { tone(0, 220, 240, 0.5, 'sawtooth', 0.012); return }
  tone(0, 1760, 2093, 0.18, 'sine', 0.015)
}
