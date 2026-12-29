import { BATTLE_LINES } from '../shared/battle.mjs'
import { QUEST_LINES } from '../shared/adventures.mjs'
import { FACTORY_LINES } from '../shared/factory.mjs'
import { GAG_LINES } from '../shared/gags.mjs'
import { PART_LINES } from '../shared/part-tales.mjs'
// 唸字音檔：孩子端會唸的每一句（字、語詞、小故事、小鎮自我介紹、動畫劇本的 cue）
// 預先用這台 Mac 的 `say` 做成 m4a，放在 public/voice/，前端照 index.json 播音檔。
// 好處：唸字時機是固定的（可以用音檔長度驗證）、手機上也出聲、每台裝置聲音一樣。
// 沒有音檔的句子（例如字火車臨時接出來的詞）前端會退回瀏覽器即時朗讀。
//
// 字庫一變動、動畫劇本一存檔，伺服器就會自動補做缺的句子；手動重做：npm run voice
// 換聲音：CPS_VOICE=Sandy npm run dev（會整批重做）；CPS_VOICE=off 完全關掉（測試用）。
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { ROOT, VOICE, loadCharacters } from './core.mjs'
import { linesForEntry, spokenFor, FIXED_LINES, PARTNER_SERVES, READINGS } from '../shared/voice-lines.mjs'
import { radicalLines } from '../shared/radicals.mjs'
import { bookLines } from '../shared/books.mjs'
import { SOUNDS, soundLines } from '../shared/phonetics.mjs'
import { spellLines } from '../shared/spells.mjs'
import { storyLines } from '../shared/stories.mjs'
import { nameLines } from '../shared/names.mjs'
import { breakfastLines } from '../shared/breakfast.mjs'
import { SUN_SPELL_LINES } from '../shared/sun-spell.mjs'
import { TOWN_ACTIVITY_LINES } from '../shared/town-activities.mjs'
import { zhuyinLines } from '../shared/zhuyin.mjs'
import { SHARE } from '../shared/edition.mjs'
import { forOthers } from './share-library.mjs'

export const VOICE_NAME = process.env.CPS_VOICE && process.env.CPS_VOICE !== 'off' ? process.env.CPS_VOICE : 'Meijia'
const enabled = () => process.platform === 'darwin' && process.env.CPS_VOICE !== 'off'
const INDEX = () => path.join(VOICE, 'index.json')
const CLIPS = path.join(ROOT, 'src/anim/clips')
const PARALLEL = 4

// 與對戰選單一樣，直接讀取新登記角色的名稱。
function battleNames(){
  const dir=path.join(ROOT,'src/anim/heroes')
  return fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')).name).filter(Boolean)
}

/** 音檔檔名：聲音＋句子的雜湊。換聲音就是另一組檔，舊的會在整批同步時清掉；改了讀音（spoken 跟原句不同）也會換檔名，才會重做。 */
export const voiceFile = (text, spoken = text) =>
  createHash('sha1').update(`${VOICE_NAME}\n${text}${spoken === text ? '' : `\n${spoken}`}`).digest('hex').slice(0, 16) + '.m4a'

/** 一個字在孩子端會唸到的所有句子。句型跟畫面共用 shared/voice-lines.mjs，才會一字不差。 */
export const textsForEntry = linesForEntry

/** 要換讀音的句子 → 實際交給語音唸的文字（shared/voice-lines.mjs 的 READINGS）；沒列在裡面的照原句唸 */
export function spokenTexts(db) {
  const out = new Map()
  const add = (char, text) => {
    const spoken = spokenFor(char, text)
    if (spoken !== text) out.set(text, spoken)
  }
  for (const entry of db.characters) if (READINGS[entry.char]) textsForEntry(entry).forEach((text) => add(entry.char, text))
  // 聲音的家一個一個介紹家人：「種，念起來像重！」
  for (const { forms, change, members } of SOUNDS) for (const [char, text] of [[forms[0], change], ...Object.entries(members)]) add(char, text)
  return out
}

/** 整個字庫（含孩子端隱藏中的字，開放時才不用等）加上額外句子，去重。 */
export function voiceTexts(db, extra = []) {
  const out = new Set()
  for (const entry of db.characters) for (const t of textsForEntry(entry)) out.add(t)
  for (const t of extra) out.add(t)
  out.delete('')
  return [...out]
}

/**
 * 不屬於哪一個字的句子：動畫劇本的 cue、對戰角色的名字，加上 shared 裡每一張語音表。
 * 新增一張語音表（shared 裡匯出的 XXX_LINES、XXX_FIXED 或 xxxLines()）要加在這裡，不然那些句子不會有音檔，
 * 孩子聽到的會是系統朗讀；tests/voice.test.mjs 會擋漏掉的。
 */
export function sharedVoiceLines() {
  return [
    ...clipSayTexts(), ...BATTLE_LINES, ...battleNames(), ...Object.values(FIXED_LINES), ...PART_LINES, ...GAG_LINES, ...FACTORY_LINES, ...QUEST_LINES, ...PARTNER_SERVES,
    ...radicalLines(), ...bookLines(), ...soundLines(), ...spellLines(), ...storyLines(), ...nameLines(), ...zhuyinLines(), ...breakfastLines(),
    ...Object.values(SUN_SPELL_LINES), ...Object.values(TOWN_ACTIVITY_LINES),
  ]
}

/**
 * 整批同步要有音檔的每一句：字庫的每個字（含隱藏中的）加上上面那些，去重。打包 App 也用它檢查音檔齊不齊。
 * 給別人的版本拿掉幾個語詞以後，會多出「我是隊！隊長的隊」這種新的句子（server/share-library.mjs），一起算進來，兩種版本的音檔才都齊。
 */
export const allVoiceTexts = (db = loadCharacters()) =>
  voiceTexts(db, [...sharedVoiceLines(), ...voiceTexts({ characters: forOthers(db.characters) })])

/** 動畫劇本裡 cues 的 say 字串（劇本一律寫成 say: '…'）。 */
export function clipSayTexts(dir = CLIPS) {
  const out = new Set()
  if (!fs.existsSync(dir)) return []
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.ts') || f === 'index.ts') continue
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\bsay: '([^']+)'/g)) out.add(m[1])
  }
  return [...out]
}

export function loadVoiceIndex() {
  try { return JSON.parse(fs.readFileSync(INDEX(), 'utf8')) } catch (error) {
    if (error.code === 'ENOENT') return { voice: VOICE_NAME, items: {} }
    throw error
  }
}

function exec(cmd, args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', (d) => { out += d })
    child.stderr.on('data', (d) => { err += d })
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`${cmd} 失敗（${code}）：${err.trim() || out.trim()}`))))
    if (input !== undefined) { child.stdin.end(input) }
  })
}

/** 一句話 → m4a，回傳秒數。文字走 stdin，句子開頭是「-」也不會被當成參數。 */
async function render(text, out) {
  const tmp = path.join(os.tmpdir(), `cps-voice-${process.pid}-${Math.random().toString(36).slice(2)}.aiff`)
  try {
    await exec('say', ['-v', VOICE_NAME, '-o', tmp, '-f', '-'], text)
    await exec('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', tmp, out])
    const info = await exec('afinfo', [out])
    const dur = Number(/estimated duration: ([\d.]+)/.exec(info)?.[1])
    if (!Number.isFinite(dur)) throw new Error('讀不到音檔長度')
    return Math.round(dur * 1000) / 1000
  } finally { fs.rmSync(tmp, { force: true }) }
}

let queue = Promise.resolve()

/**
 * 補做缺的音檔。texts 給了就只做那幾句（加進索引，不清別的）；沒給就是整批：
 * 字庫全部＋劇本 cue，並清掉用不到的檔。一次只跑一個，連續呼叫會排隊。
 *
 * 給別人的版本（SHARE）只補、不清：它的字庫少了自家的字，試玩時 public/voice 又是連到真的那一份，
 * 照它清的話，家裡那一版要用的音檔就被刪掉了。
 */
export function syncVoice({ texts, onProgress } = {}) {
  if (!enabled()) return Promise.resolve({ skipped: process.platform === 'darwin' ? 'off' : 'not-mac' })
  const run = async () => {
    fs.mkdirSync(VOICE, { recursive: true })
    const full = !texts && !SHARE
    const spoken = spokenTexts(loadCharacters())
    const wanted = texts ? [...new Set(texts.filter(Boolean))] : allVoiceTexts()
    const index = loadVoiceIndex()
    if (index.voice !== VOICE_NAME) index.items = {}
    const items = full ? {} : { ...index.items }
    const todo = []
    for (const text of wanted) {
      const file = voiceFile(text, spoken.get(text))
      const known = index.items[text]
      if (known?.file === file && fs.existsSync(path.join(VOICE, file))) items[text] = known
      else todo.push(text)
    }
    const failed = []
    let written = 0
    const workers = Array.from({ length: PARALLEL }, async () => {
      for (let text = todo.shift(); text !== undefined; text = todo.shift()) {
        const file = voiceFile(text, spoken.get(text))
        try {
          const dur = await render(spoken.get(text) ?? text, path.join(VOICE, file))
          items[text] = { file, dur }
          written++
          onProgress?.(written, text)
        } catch (error) {
          failed.push({ text, error: error.message })
        }
      }
    })
    await Promise.all(workers)
    if (full) {
      const keep = new Set(Object.values(items).map((i) => i.file))
      for (const name of fs.readdirSync(VOICE)) {
        if (name.endsWith('.m4a') && !keep.has(name)) fs.rmSync(path.join(VOICE, name))
      }
    }
    const next = { voice: VOICE_NAME, items }
    // 暫存檔名帶程序編號：試玩伺服器（5199）跟 5180 同時開，寫的是同一份 index.json，同名會互相搬走
    const tmp = `${INDEX()}.${process.pid}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(next) + '\n')
    fs.renameSync(tmp, INDEX())
    return { voice: VOICE_NAME, total: Object.keys(items).length, written, failed }
  }
  const result = queue.then(run)
  queue = result.catch(() => {})
  return result
}
