import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { PART_CHARS, PART_FILMS, PART_LINES, PART_HINTS } from '../shared/part-tales.mjs'
import { registerHooks } from 'node:module'

// 前端模組用不帶副檔名的相對路徑（給 Vite 用），Node 找不到時補上 .ts 再試
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context) } catch (error) {
      if (specifier.startsWith('.') && !/\.\w+$/.test(specifier)) return next(`${specifier}.ts`, context)
      throw error
    }
  },
})

const { PLAY_EVENTS, acceptEvent, applyEvent, eventKind } = await import('../shared/play-events.mjs')
const { LINES, linesForEntry } = await import('../shared/voice-lines.mjs')
const { migrateProgress, pruneCompleted, KEEP_EVENT_DAYS, PROGRESS_VERSION } = await import('../server/progress.mjs')
const { parseRoute, formatRoute } = await import('../src/play/route.ts')
const { flow, initialFlow } = await import('../src/play/viewerFlow.ts')

const at = '2026-10-01T10:00:00Z'
const known = (c) => '山木日火'.includes(c)

test('every play event kind has an error message and an apply rule', () => {
  for (const [kind, rule] of Object.entries(PLAY_EVENTS)) {
    assert.equal(typeof rule.error, 'string', kind)
    assert.equal(typeof rule.apply, 'function', kind)
  }
  assert.equal(eventKind({ char: '山' }), 'watch', 'events queued before kinds existed are watches')
})

test('the server-side check uses one set of rules for every kind', () => {
  const now = Date.parse(at)
  assert.equal(acceptEvent('watch', { char: '山', id: 'event-0001', at }, known, now), true)
  assert.equal(acceptEvent('watch', { char: '海', id: 'event-0001', at }, known, now), false, 'unknown character')
  assert.equal(acceptEvent('watch', { char: '山', id: 'bad id!', at }, known, now), false, 'bad id')
  assert.equal(acceptEvent('watch', { char: '山', id: 'event-0001', at: '2026-10-01T10:05:00Z' }, known, now), false, 'from the future')
  assert.equal(acceptEvent('watch', { char: '山', id: 'event-0001', at: 'yesterday' }, known, now), false, 'unreadable time')
  assert.equal(acceptEvent('word', { char: '山木', id: 'event-0001', at }, known, now), true)
  assert.equal(acceptEvent('word', { char: '山海', id: 'event-0001', at }, known, now), false, 'every character of a word is checked')
  assert.equal(acceptEvent('trace', { char: '山', id: 'event-0001', at, strokes: [[1.5, 2]] }, known, now), false)
  assert.equal(acceptEvent('dance', { char: '山', id: 'event-0001', at }, known, now), false, 'unknown kind')
})

test('applying an event the app does not know leaves progress untouched', () => {
  const progress = { watched: {} }
  assert.equal(applyEvent(progress, { kind: 'dance', char: '山', id: 'x', at }), progress)
  assert.equal(applyEvent(progress, { char: '山', id: 'x', at }).watched['山'].count, 1)
})

test('每一種紀錄送「格式正確但 id 不存在」的事件，套用時都不丟例外', () => {
  // 孩子端開機會把排隊中的紀錄疊一次，不先過伺服器的檢查：字、故事、冒險後來被拿掉，都不能弄壞開機。
  // 新增一種紀錄就要在這裡補一筆樣本（下面第一條斷言會提醒）。
  const samples = {
    battle: { char: '無', word: '無無', picked: '無', hero: 'nobody', rival: 'none', move: 0, result: 'won' },
    quest: { char: 'gone', source: 'home', index: 0 },
    townVisit: { char: 'town' },
    factory: { char: '無無', mode: 'mission', target: '無有' },
    gag: { char: '無', result: 1 },
    partScene: { char: '無' },
    watch: { char: '無' },
    trace: { char: '無', strokes: [[0, 0, 1, 1]], blind: true },
    discover: { char: '無' },
    word: { char: '無有' },
    recall: { char: '無', ok: true },
    puzzle: { char: '無', word: '無有', ok: true },
    radical: { char: '無', family: 'nofamily', ok: true, word: '無有' },
    book: { char: '無', text: '無有句子', ok: true, mine: true },
    story: { char: 'nobook', beat: 'p1:無', done: true },
    storyRecall: { story: 'nobook', char: '無', picked: '有', cards: ['無', '有', '沒'], after: 1, origin: '2026-09-29T00:00:00Z' },
    gate: { char: 'story', skip: true },
    name: { char: 'noname', done: true },
    fuse: { char: '無有' },
  }
  assert.deepEqual(Object.keys(samples).sort(), Object.keys(PLAY_EVENTS).sort())
  const actions = { quest: ['start', 'pick', 'branch', 'finish', 'restart', 'change', 'leave', 'replay'] }
  for (const [kind, body] of Object.entries(samples)) {
    for (const action of actions[kind] ?? [undefined]) {
      const event = { kind, id: 'event-0001', at, ...body, ...(action && { action }) }
      assert.doesNotThrow(() => applyEvent(applyEvent({ watched: {} }, event), event), `${kind} ${action ?? ''}`)
    }
  }
})

test('old progress files are upgraded: leftovers dropped, event ids get a day so they can expire', () => {
  const old = { watched: { 山: { count: 1, last: at } }, days: { '2026-09-04': ['日'] }, stickers: ['日'], completedEvents: { 'event-1': '山' } }
  const next = migrateProgress(old, '2026-10-17')
  assert.equal(next.version, PROGRESS_VERSION)
  assert.ok(!('days' in next) && !('stickers' in next))
  assert.deepEqual(next.completedEvents, { 'event-1': { char: '山', day: '2026-10-17' } })
  assert.deepEqual(next.watched, old.watched)
  assert.equal(migrateProgress(next), next, 'already upgraded files are left alone')
})

test('event ids older than the retention window are pruned', () => {
  const completed = { recent: { char: '山', day: '2026-10-10' }, edge: { char: '山', day: '2026-08-18' }, stale: { char: '山', day: '2026-08-01' } }
  assert.equal(KEEP_EVENT_DAYS, 60)
  assert.deepEqual(Object.keys(pruneCompleted(completed, '2026-10-17')), ['recent', 'edge'])
})

test('spoken lines come from one place for the town and for the voice files', () => {
  const entry = { char: '火', words: [{ text: '火車' }], concept: { hook: '小火苗跳舞。' } }
  assert.deepEqual(linesForEntry(entry), ['火', LINES.townHello('火'), LINES.feedAsk('火'), LINES.feedNotThis('火'), '火車', LINES.townWord('火', '火車'), LINES.puzzleAsk('火', '火車'), LINES.puzzleAll('火'), '小火苗跳舞。'])
})

test('routes round-trip through the address bar', () => {
  for (const route of [{ screen: 'home' }, { screen: 'lab' }, { screen: 'lab', char: '口' }, { screen: 'home', ride: '山木' }, { screen: 'town', char: '日' },
    // 「為了哪個字來的」：字卡上按「去 →」、首頁角色說「只差一顆星星」都走這條
    { screen: 'lab', want: '楊' }, { screen: 'feed', want: '雨' }, { screen: 'puzzle', char: '日', want: '日' }]) {
    assert.deepEqual(parseRoute(formatRoute(route)), route)
  }
  assert.equal(formatRoute({ screen: 'home' }), '#/')
  assert.equal(formatRoute({ screen: 'lab', want: '楊' }), '#/lab?w=%E6%A5%8A')
  assert.deepEqual(parseRoute(''), { screen: 'home' }, 'no hash is the home page')
  // 沒帶的欄位不要變成空字串：PlayApp 的 key 是用 want 組的，'' 跟 undefined 要是同一件事
  assert.deepEqual(parseRoute('#/lab?w='), { screen: 'lab' })
  assert.deepEqual(parseRoute('#/lab'), { screen: 'lab' })
})

test('the viewer flow keeps the writing panel when the demo finishes, and replay starts clean', () => {
  let s = flow(initialFlow, { type: 'phase', phase: 'write' })
  s = flow(s, { type: 'finish' })
  assert.equal(s.phase, 'write', 'finishing the stroke demo must not close the writing panel')
  assert.equal(flow(initialFlow, { type: 'finish' }).phase, 'finished')
  s = flow(s, { type: 'traced', moved: 'grow' })
  assert.equal(s.moved, 'grow')
  s = flow(s, { type: 'trace' })
  assert.equal(s.trace, true, 'trace with no value toggles')
  const again = flow(s, { type: 'replay' })
  assert.deepEqual(again, { ...initialFlow, round: 1 })
})

test('部首小劇場只收集演過的字，重玩不改第一次時間，也不算答對', () => {
  const event = { kind: 'partScene', id: 'event-0001', at, char: '拍' }
  const valid = char => acceptEvent(event.kind, { ...event, char }, () => true, Date.parse(at))
  assert.equal(valid('白'), false)
  for (const char of PART_CHARS) {
    assert.equal(valid(char), true)
    const p = applyEvent({}, { ...event, char })
    assert.deepEqual(p, { partScenes: { [char]: at } })
    assert.deepEqual(applyEvent(p, { ...event, char, at: '2026-10-02T10:00:00Z' }), p)
  }
})

test('部首短劇每幕兩種不同部首，保留相同筆數的右半邊，台詞與彩蛋都有動畫', async () => {
  const { partMovie } = await import('../src/play/partMovies.ts')
  assert.equal(new Set(PART_CHARS).size, PART_CHARS.length, '一個字只收一顆星')
  for (const film of PART_FILMS) {
    assert.equal(film.acts.length, 2)
    for (const act of film.acts) {
      const counts = new Set()
      assert.equal(new Set(act.options.map(o => o.part)).size, 2)
      for (const o of act.options) {
        const strokes = JSON.parse(readFileSync(new URL('../public/strokes/' + o.char + '.json', import.meta.url)))
        assert.ok(strokes.radStrokes.length > 0)
        counts.add(strokes.strokes.length - strokes.radStrokes.length)
        assert.ok(PART_HINTS[o.part])
        for (const line of [o.line, o.extra]) assert.ok(line.includes(o.char) && PART_LINES.includes(line))
        const clips = [false, true].map(again => partMovie(film.hero, act.base, o.char, again))
        assert.notDeepEqual(clips[0], clips[1])
        for (const clip of clips) {
          assert.ok(clip.moves.length && clip.cues.length, o.char)
          const ids = new Set(clip.actors.map(a => a.id))
          for (const move of clip.moves) {
            assert.ok(ids.has(move.actor), move.actor)
            assert.ok(move.at + (move.dur ?? 0) <= clip.duration)
          }
          for (const { emoji } of [...clip.actors, ...clip.moves]) {
            if (!emoji || !/^(prop|hero):/.test(emoji)) continue
            const file = emoji.replace('hero:', 'hero/').replace('prop:', 'props/')
            assert.ok(existsSync(new URL('../public/' + file + '.png', import.meta.url)), file)
          }
        }
      }
      assert.equal(counts.size, 1, act.base)
    }
  }
})

test('玩過的日子：同一天只記一次、照日期排，隔天回訪數得出來（搞怪字、造詞工廠、冒險共用）', async () => {
  const { addDay, nextDayReturns } = await import('../shared/domain.mjs')
  // 台灣時間 12/02 凌晨 1 點，UTC 還是 12/01
  let days = addDay([], '2026-12-01T17:00:00Z')
  days = addDay(days, '2026-11-30T03:00:00Z')
  days = addDay(days, '2026-12-01T18:00:00Z')
  assert.deepEqual(days, ['2026-11-30', '2026-12-02'])
  assert.equal(nextDayReturns(days), 0)
  assert.equal(nextDayReturns(addDay(days, '2026-12-01T03:00:00Z')), 2)
})

test('洗牌、抽一個、估一句唸多久都只有一份（src/lib/random.ts、audio.ts 的 lasts），各遊戲不要自己抄一份', async () => {
  const { readdirSync } = await import('node:fs')
  const { join } = await import('node:path')
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : /\.tsx?$/.test(d.name) ? [join(dir, d.name)] : []))
  const root = new URL('..', import.meta.url).pathname
  const files = ['src/play', 'src/studio', 'src/lib'].flatMap((d) => walk(join(root, d))).filter((f) => !f.endsWith('src/lib/random.ts') && !f.endsWith('src/lib/audio.ts'))
  const copies = files.flatMap((f) => {
    const src = readFileSync(f, 'utf8')
    const hits = []
    // 亂數函式叫什麼都算（random、rand…）
    if (/\w\(\)\s*\*\s*\(i \+ 1\)/.test(src)) hits.push('洗牌')
    if (/\[Math\.floor\((?:Math\.)?\w+\(\)\s*\*\s*[\w.]+\.length\)\]/.test(src)) hits.push('抽一個')
    if (/voiceDuration\([^)]*\)\s*\?\?\s*0?\.\d+\s*\*\s*\[\.\.\./.test(src)) hits.push('lasts')
    return hits.map((h) => `${f.slice(root.length)}：${h}`)
  })
  assert.deepEqual(copies, [])

  const { shuffle, pick } = await import('../src/lib/random.ts')
  // 出題的測試用固定種子，洗出來的順序要跟這個 Fisher–Yates（從最後一張往前換）一模一樣，換寫法那些題目會全變
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const deck = ['甲', '乙', '丙', '丁', '戊']
  const before = [...deck]
  const out = [...deck]
  let s2 = 7
  const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r2() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  assert.deepEqual(shuffle(deck, random), out)
  assert.deepEqual(deck, before, '不改原本的陣列')
  assert.equal(pick(['a', 'b', 'c'], () => 0.99), 'c')
  assert.equal(pick([], Math.random), undefined)
})

test('收檔清單（import.meta.glob）不用「!」排除：Vite 會把新檔全當成要排除的，開著的 5180 看不到新書（#306）', () => {
  const src = new URL('../src/', import.meta.url)
  const bad = readdirSync(src, { recursive: true }).filter((f) => /\.tsx?$/.test(f))
    .filter((f) => [...readFileSync(new URL(encodeURI(f), src), 'utf8').matchAll(/import\.meta\.glob(?:<[^(]*>)?\(([^)]*)\)?/g)].some((m) => /['"`]!/.test(m[1])))
  assert.deepEqual(bad, [], "改成 './!(index).ts' 這種寫法")
})

test('孩子端整個包在 Oops 裡：哪個畫面當掉了，看到的是跌倒的小豬和「再玩一次」，不是整片白', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  assert.match(read('src/main.tsx'), /<Oops><PlayApp \/><\/Oops>/)
  assert.ok(LINES && read('shared/voice-lines.mjs').includes("oops: '"), '那句話要有音檔')
  assert.ok(existsSync(new URL('../public/hero/pig/dizzy.png', import.meta.url)))
})
