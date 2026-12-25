// 換語音之前的試聽：同樣 20 句，現在的「美佳」跟 Azure 的台灣語音並排聽。
//
//   npm run voice:trial -- --dry   # 不連網：只列出要送的句子、先做好美佳那一欄
//   npm run voice:trial            # 把這 20 句送到 Azure，做成 .voice-trial/index.html
//
// 會把下面 SAMPLES 的文字送到外部服務（Microsoft Azure），其他什麼都不送；句子裡有孩子的名字就不跑。
// 金鑰不寫進檔案：放在 macOS 鑰匙圈（服務名稱 azure-speech），或環境變數 AZURE_SPEECH_KEY。
// 區域：環境變數 AZURE_SPEECH_REGION，預設 eastasia，要跟 Azure 上語音資源的區域一樣。
// 只有付費版（S0）做的音檔能拿去給別人用；免費版（F0）只能自己試聽。
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadVoiceIndex } from '../server/voice.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, '.voice-trial')
const dry = process.argv.includes('--dry')
const region = process.env.AZURE_SPEECH_REGION || 'eastasia'
const PRIVATE = '楊捷睿'

/** 每一句都已經有美佳的音檔，才能並排比 */
const SAMPLES = [
  ['單字', '長'], ['單字', '樂'], ['單字', '跑'],
  ['破音字', '海龍王，生日快樂！'], ['破音字', '還記得嗎？聽一聽，找出這個字！'], ['破音字', '大家都是水！消防車回家了。'],
  ['破音字', '是花生，花生。他好累。'], ['破音字', '貓和小老鼠一起吃蛋糕。'], ['破音字', '不怕粉的！他愛粉的花！'],
  ['大叫', '他大叫，是花生！花生！'], ['大叫', '打雷了！好怕！好怕！'], ['大叫', '太陽大叫，我也想吃雪花冰！'],
  ['好笑', '大家都愛他的屁了！'], ['好笑', '好苦！大家的臉都綠了！'], ['好笑', '是星！他的屁是星星！'], ['好笑', '是小犬！汪！他跳上去了！'],
  ['安靜', '夜晚，月公公在天上睡。'], ['安靜', '大家都怕他的屁。他哭了。'], ['安靜', '超人抱抱小貓。不怕了。'],
  ['鼓勵', '這次換你先讀！讀好了，按一下，看看對不對！'],
]

const stop = (message) => { console.error(`✗ ${message}`); process.exit(1) }
const texts = SAMPLES.map(([, text]) => text)
if (new Set(texts).size !== 20) stop('要剛好 20 句、不重複')
if (texts.some((t) => t.includes(PRIVATE))) stop('有孩子的名字，不能送出去')
const { items } = loadVoiceIndex()
const absent = texts.filter((t) => !items[t])
if (absent.length) stop(`沒有美佳的音檔可以比：${absent.join('、')}`)

function key() {
  if (process.env.AZURE_SPEECH_KEY) return process.env.AZURE_SPEECH_KEY.trim()
  try { return execFileSync('security', ['find-generic-password', '-s', 'azure-speech', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return '' }
}

const host = `https://${region}.tts.speech.microsoft.com/cognitiveservices`
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
async function ask(url, options) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) })
  if (r.status === 401 || r.status === 403) stop(`Azure 不收這把金鑰（${r.status}）：金鑰貼錯，或區域不是 ${region}`)
  if (r.status === 429) stop('Azure 說太快了（429），等一分鐘再跑')
  if (!r.ok) stop(`Azure 回 ${r.status}：${(await r.text()).slice(0, 200)}`)
  return r
}

fs.mkdirSync(OUT, { recursive: true })
const columns = [{ id: 'meijia', name: '現在的美佳' }]
texts.forEach((t, i) => fs.copyFileSync(path.join(ROOT, 'public/voice', items[t].file), path.join(OUT, `meijia-${i}.m4a`)))

console.log(`${dry ? '會送' : '要送'}到 Azure 的 20 句，共 ${texts.join('').length} 字：`)
SAMPLES.forEach(([kind, t]) => console.log(`  ${kind}　${t}`))
if (!dry) {
  const secret = key()
  if (!secret) stop('找不到金鑰，做法看這支檔案開頭')
  const headers = { 'Ocp-Apim-Subscription-Key': secret, 'User-Agent': 'voice-trial' }
  // 有哪些台灣語音以 Azure 當下回的清單為準
  const voices = (await (await ask(`${host}/voices/list`, { headers })).json()).filter((v) => v.Locale === 'zh-TW' && v.VoiceType === 'Neural')
  if (!voices.length) stop(`${region} 沒有台灣語音，換一個區域`)
  for (const v of voices) {
    columns.push({ id: v.ShortName, name: `${v.LocalName}（${v.Gender === 'Female' ? '女' : '男'}）` })
    for (const [i, text] of texts.entries()) {
      const r = await ask(`${host}/v1`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3' },
        // 放慢一點，跟現在講給六歲聽的速度接近
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-TW"><voice name="${v.ShortName}"><prosody rate="-15%">${esc(text)}</prosody></voice></speak>`,
      })
      fs.writeFileSync(path.join(OUT, `${v.ShortName}-${i}.mp3`), Buffer.from(await r.arrayBuffer()))
    }
    console.log(`✓ ${v.LocalName} 20 句`)
  }
}

const cell = (c, i) => `<td><audio controls preload="none" src="${c.id}-${i}.${c.id === 'meijia' ? 'm4a' : 'mp3'}"></audio></td>`
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>語音試聽</title>
<style>body{font:18px/1.5 system-ui;margin:24px;color:#2e2a26}table{border-collapse:collapse}th,td{padding:8px 12px;border-bottom:1px solid #ddd;text-align:left}th{position:sticky;top:0;background:#fff}audio{width:210px;height:36px}small{color:#777}</style>
<h1>語音試聽：同一句橫著比</h1><p>聽三件事：字有沒有唸錯、大叫和好笑的句子有沒有感情、孩子聽不聽得清楚。</p>
<table><tr><th>句子</th>${columns.map((c) => `<th>${esc(c.name)}</th>`).join('')}</tr>
${SAMPLES.map(([kind, t], i) => `<tr><td><small>${kind}</small><br>${esc(t)}</td>${columns.map((c) => cell(c, i)).join('')}</tr>`).join('\n')}</table></html>`)
console.log(`✓ ${path.join(OUT, 'index.html')}`)
