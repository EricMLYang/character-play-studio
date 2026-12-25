import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

process.env.CPS_VOICE = 'off'
const { textsForEntry, voiceTexts, clipSayTexts, syncVoice, sharedVoiceLines, allVoiceTexts, spokenTexts, voiceFile } = await import('../server/voice.mjs')
const { READINGS, spokenFor } = await import('../shared/voice-lines.mjs')

test('a character\'s spoken lines match what the player and the town actually say', () => {
  const entry = { char: '火', words: [{ text: '火車', emoji: '🚂' }, { text: '火山' }], concept: { hook: '小火苗跳舞。' } }
  assert.deepEqual(textsForEntry(entry), ['火', '我是火！', '我要吃火！', '這是火耶！', '火車', '我是火！火車的火', '火車的火', '火山', '我是火！火山的火', '火山的火', '火的詞全部找到了！', '小火苗跳舞。'])
  // 沒語詞、沒小故事的新字也要有自己的字音
  assert.deepEqual(textsForEntry({ char: '串' }), ['串', '我是串！', '我要吃串！', '這是串耶！'])
})

test('the library list is de-duplicated and includes hidden characters and clip cues', () => {
  const db = { characters: [{ char: '日', words: [{ text: '日出' }] }, { char: '出', hidden: true, words: [{ text: '日出' }], concept: { hook: '' } }] }
  const texts = voiceTexts(db, ['日', '出來'])
  assert.deepEqual(texts, ['日', '我是日！', '我要吃日！', '這是日耶！', '日出', '我是日！日出的日', '日出的日', '日的詞全部找到了！', '出', '我是出！', '我要吃出！', '這是出耶！', '我是出！日出的出', '日出的出', '出的詞全部找到了！', '出來'])
})

test('clip cues are read from the script files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cps-clips-'))
  fs.writeFileSync(path.join(dir, '果.ts'), "cues: [{ at: 1, say: '果' }, { at: 5, sfx: 'cheer' }, { at: 6, say: '蘋果' }]")
  fs.writeFileSync(path.join(dir, 'index.ts'), "say: '不算'")
  assert.deepEqual(clipSayTexts(dir), ['果', '蘋果'])
  fs.rmSync(dir, { recursive: true })
})

test('單獨唸會唸錯音的字：字本身、句型裡單獨那個字換成同音字，詞裡面的照原樣', () => {
  // 教室的教＝ㄐㄧㄠˋ：詞裡唸得對，單獨那個「教」系統會唸成ㄐㄧㄠ
  const entry = { char: '教', words: [{ text: '教室' }], concept: { hook: '教室裡有黑板，大家一起在裡面上課。' } }
  assert.deepEqual(textsForEntry(entry).map((t) => spokenFor('教', t)),
    ['叫', '我是叫！', '我要吃叫！', '這是叫耶！', '教室', '我是叫！教室的叫', '教室的叫', '叫的詞全部找到了！', '教室裡有黑板，大家一起在裡面上課。'])
  // 小故事裡講這個字的長相也是單獨唸；後面的「土地」不能動
  assert.equal(spokenFor('地', '地的左邊有一個土：拖拉機在土地上跑，準備種菜。'), '弟的左邊有一個土：拖拉機在土地上跑，準備種菜。')
  assert.equal(spokenFor('得', '做得好、吃得飽，得就站在中間。'), '做得好、吃得飽，的就站在中間。')
  // 句型會讓字唸成別的音：「我是還」唸成環、「這是背」唸成杯、「我要吃相」接近像、「樂的詞」唸成月
  assert.deepEqual(['還', '背', '相', '樂'].map((c) => spokenFor(c, `我是${c}！`)), ['我是孩！', '我是貝！', '我是香！', '我是勒！'])
  // 沒列在表上的字一個字都不換
  assert.equal(spokenFor('火', '火車的火'), '火車的火')
})

test('換了讀音的句子要換檔名才會重做；其他句子的檔名不變', () => {
  const db = { characters: [{ char: '只', words: [{ text: '只有' }] }, { char: '火', words: [{ text: '火車' }] }] }
  const spoken = spokenTexts(db)
  assert.equal(spoken.get('只'), '紙')
  assert.equal(spoken.get('只有的只'), '只有的紙')
  assert.equal(spoken.has('只有'), false)
  assert.equal(spoken.has('火車的火'), false)
  assert.notEqual(voiceFile('只', '紙'), voiceFile('只'))
  assert.equal(voiceFile('火', undefined), voiceFile('火'))
})

test('voice generation is skipped quietly when turned off', async () => {
  assert.deepEqual(await syncVoice(), { skipped: 'off' })
})

test('FIXED_LINES 的每一句都有程式在用：沒人唸的句子不要留著做音檔、打包進 iPad', async () => {
  const { FIXED_LINES } = await import('../shared/voice-lines.mjs')
  const ROOT = path.resolve(import.meta.dirname, '..')
  const files = []
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name)
      if (f.isDirectory()) walk(p)
      else if (/\.(ts|tsx|mjs)$/.test(f.name) && !f.name.startsWith('voice-lines.')) files.push(p)
    }
  }
  for (const dir of ['src', 'shared', 'server']) walk(path.join(ROOT, dir))
  const code = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n')
  const unused = Object.keys(FIXED_LINES).filter((key) => !new RegExp(`\\.${key}\\b`).test(code))
  assert.deepEqual(unused, [])
})

test('shared 裡每一張語音表都進了整批同步的清單（漏了，那些句子就沒有音檔，iPad 上只能用系統朗讀）', async () => {
  const ROOT = path.resolve(import.meta.dirname, '..')
  const { BONUSES, bonusLines } = await import('../shared/bonuses.mjs')
  // 要帶參數的表沒辦法直接叫，這裡寫怎麼列出它的全部句子；新加一個帶參數的就要在這裡補一行
  const WITH_ARGS = { bonusLines: () => Object.values(BONUSES).flatMap(bonusLines) }
  const wanted = new Set(sharedVoiceLines())
  const tables = []
  for (const file of fs.readdirSync(path.join(ROOT, 'shared')).filter((f) => f.endsWith('.mjs'))) {
    const mod = await import(`../shared/${file}`)
    for (const [name, value] of Object.entries(mod)) {
      // 語音表的命名：XXX_LINES、XXX_FIXED、XXX_SAY、XXX_VOICE、XXX_SERVES（物件或陣列），或 xxxLines()
      if (!/(_LINES|Lines|_FIXED|_SAY|_VOICE|_SERVES)$/.test(name)) continue
      let lines
      if (typeof value === 'function') {
        if (value.length && !WITH_ARGS[name]) assert.fail(`${file} 的 ${name} 要帶參數：在這個測試的 WITH_ARGS 寫怎麼列出它的全部句子`)
        lines = value.length ? WITH_ARGS[name]() : value()
      } else lines = Array.isArray(value) ? value : Object.values(value).filter((v) => typeof v === 'string')
      tables.push(name)
      const missing = lines.filter((line) => line && !wanted.has(line))
      assert.deepEqual(missing.slice(0, 5), [], `${file} 的 ${name} 有 ${missing.length} 句不在 server/voice.mjs 的 sharedVoiceLines`)
    }
  }
  // 確定真的有掃到東西（命名規則改了這個測試就會變成空轉）
  for (const name of ['FIXED_LINES', 'BATTLE_LINES', 'storyLines', 'bonusLines', 'SHELF_VOICE']) assert.ok(tables.includes(name), name)
  // 整批清單＝字庫的每一句＋上面那些
  const db = { characters: [{ char: '日', words: [{ text: '日出' }] }] }
  const all = new Set(allVoiceTexts(db))
  assert.ok(textsForEntry(db.characters[0]).every((t) => all.has(t)) && [...wanted].every((t) => !t || all.has(t)))
})
