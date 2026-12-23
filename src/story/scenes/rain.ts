import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import { sunRay } from '../../anim/shape'
import type { Scenes } from './index'

// 下大雨了：小兔（hero:bunny，兔子女孩）在外面跳著玩，一朵白雲飄過來，她開心揮手。
// 雲飄到她頭上，一變成烏雲就壞笑著擰出一場大雨——只下在她身上。她往右跑，雲跟過去；往左跑回來，雲又跟上，躲都躲不掉。
// 小兔全身是水、抖個不停，打一個大噴嚏、像小狗一樣甩水，雲再擰一下，又是一大盆。
// 給她傘：一把紅傘轉著飛進來，她一手高舉撐住；雨打在傘上濺開、從傘邊流下去，她開心地蹦兩下，烏雲氣得發抖、冒火。
// 給她葉：一片小小的葉子飄下來，剛好貼在她的鼻子上。她閉眼得意（以為擋住了），鏡頭推近——只有鼻子在葉子下面，其他全身照淋。
//   睜眼發現、冒汗，鼻子一癢，哈啾！葉子被噴飛，她又回到發抖。
// 給她書：一本藍色的書倒扣在她頭上當屋頂，她得意。書開始喝水，咕嘟、咕嘟，一下比一下胖，把雲都頂上去，她撐得發抖——
//   啪！整本泡爛的書塌下來，把她壓扁在地上，水噴得到處都是；她從底下推開書，坐著頭暈，再站起來發抖。
// 雲也到傘下來了：烏雲氣得發抖，吸一口氣一縮，縮成一小朵，從傘邊鑽到傘下面，就在她頭上對著她的臉下雨；她撐著傘大哭。
// 叫日公公：天一亮，日公公從右上方冒出來大笑，漲紅了臉往小雲照出熱光，小雲嚇壞、冒汗，咻地逃出畫面；
//   小兔把傘丟開，身上的水全變成熱氣冒走、毛蓬成一團。日公公越照越起勁，她熱到吐舌頭，又把傘撐起來當陽傘；日公公嚇一跳（照過頭了）、哈哈笑。
// 叫月公公：天一黑，星星亮起來，月公公（上一本的那一顆）從左上方飄下來，打一個大哈欠睡著了；小雲也跟著打哈欠、睡著，雨停了。
//   小雲飄上去窩在月公公旁邊一起睡，小兔鬆一口氣、放下傘——小雲流的一滴口水正好滴在她頭上。她愣一下，也打哈欠，趴下來睡了。
//
// 站位（接戲靠這幾個數字）：小兔 x 80（站在地上，圖朝左＝面向左）；烏雲在她正上方（x 80、y 20，size 34）；水窪在她腳下。
// W1（等他選「給小兔＿」）：小兔 cold 發抖，烏雲 cloud-dark 在她頭上下雨，水窪已經有了。「葉」「書」演完回到這裡。
// W2（等他選「叫＿公公來」）：小兔 cry、傘斜斜靠在她頭上，小小的烏雲（縮成 0.5 倍）在傘下、她的頭上下雨。
// 雨是一滴一滴的 rain 效果（n = 1，引擎把那一滴畫在錨點左邊 10、落 30，scale 放大落差）：跟著雲的頭頂走，雲移動雨就跟著。
type Fx = NonNullable<Clip['fx']>[number]
type Cue = Clip['cues'][number]
type Cam = NonNullable<Clip['camera']>[number]
// 陰陰的雨天：灰藍的天、綠綠的草地（背景的太陽由日公公關掉：AnimPlayer 的 noSun）
const BG = { top: '#8EA3BC', bottom: '#D9E1EA', floor: '#86B56F', scenery: 'hills' as const }
/** 叫日公公：大晴天（同一片山丘，天空換成鮮藍、草地換成鮮綠） */
const SUNNY = { top: '#3C9BEA', bottom: '#AEE3FF', floor: '#6CC44A', scenery: 'hills' as const }
/** 叫月公公：跟上一本「月公公下來了」一樣的夜空（深藍、偏亮一點，角色在上面看得清楚；不用 lights 把整個畫面壓暗） */
const NIGHT = { top: '#1E2A66', bottom: '#5D6FB8', floor: '#4B6A47', scenery: 'night' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
/** 畫出來的大小：引擎會把小的角色、道具放大（castScale） */
const eff = (size: number) => size * castScale(size)

// —— 小兔：圖朝左；(u, v) 是圖上的比例，換成舞台座標（腳底在 77）
const BS = 24
const BG_Y = gy(BS)
const BX = 80
const BE = eff(BS)
const bp = (u: number, v: number, x = BX, flip = false): Vec => ({ x: r1(x + (flip ? 0.5 - u : u - 0.5) * BE), y: r1(77 - 0.92 * BE + v * BE) })

// —— 烏雲：size 34（不放大），就在小兔（撐傘時是傘面）頭上不遠；頭頂在 y − 6.8，底在 y + 15.6
const CS = 34
const CY = 23
/** 雨從雲底下一點點開始落：錨點在雲的頭頂往下 RAIN_DY（scale 1.2：從 +4.8 落到 +40.8） */
const RAIN_DY = 18
/** 縮成小小一朵（W2）：在傘下、小兔的頭上（蓋住耳朵、不蓋到眼睛）；雲以腳底為準縮，所以 y 要另外算（雲底在 58） */
const TINY = 0.5
const TINY_AT: Vec = { x: BX, y: r1(58 - 0.42 * CS) }
const TINY_HEAD = r1(58 - (0.92 - 0.299) * CS * TINY)
/** 傘下的小雨：小一點的雨滴，從小雲底下落到地上 */
const TINY_RAIN = { x0: -8, x1: 8, per: 3, dy: 7.6, scale: 1, dur: 0.5 }

// —— 傘：float、畫在小兔後面；know（一手高舉）的手在 bp(0.25, 0.14)，傘柄就在那裡，傘面在耳朵上面
const US = 30
const UE = eff(US)
const HAND = bp(0.25, 0.14)
const UMB: Vec = { x: HAND.x, y: r1(49 - (0.45 - 0.5) * UE) }
/** 傘面的範圍（給雨避開、在傘面上濺水） */
const CANOPY = { x0: r1(UMB.x - 0.45 * UE), x1: r1(UMB.x + 0.45 * UE), top: r1(UMB.y + (0.1 - 0.5) * UE) }
/** W2：哭的時候傘斜斜靠在頭上 */
const UMB_LEAN: Vec = { x: UMB.x + 1, y: UMB.y + 2 }

// —— 水窪：畫在小兔腳下（她後面）
const PS = 26
const PUDDLE: Actor = { id: 'puddle', emoji: 'prop:puddle', x: BX + 2, y: gy(PS), size: PS }

const B = (pose: string) => `hero:bunny/${pose}`
const bs = (at: number, pose: string): Move => ({ at, actor: 'bunny', do: 'swap', emoji: B(pose) })
/** 雲換表情。嚇壞了、睡著的兩張（props-32）比 cloud-dark（props-15）暗一點，換過去時調亮，看起來才是同一朵 */
const cs = (at: number, pose: string): Move[] => [
  { at, actor: 'cloud', do: 'swap', emoji: `prop:cloud-${pose}` },
  { at, actor: 'cloud', do: 'tint', filter: pose === 'scared' || pose === 'sleep' ? 'brightness(1.3)' : '' },
]

const bunny = (pose = 'cold', x = BX, more: Partial<Actor> = {}): Actor => ({ id: 'bunny', emoji: B(pose), x, y: BG_Y, size: BS, ...more })
const cloud = (pose = 'dark', more: Partial<Actor> = {}): Actor => ({ id: 'cloud', emoji: `prop:cloud-${pose}`, x: BX, y: CY, size: CS, float: true, ...more })
const umbrella = (more: Partial<Actor> = {}): Actor => ({ id: 'umb', emoji: 'prop:umbrella', ...UMB, size: US, float: true, ...more })
/** 日公公：沒出場也要在（hidden），背景就不會先掛一顆太陽 */
const SUN_AT: Vec = { x: 114, y: 22 }
/** 第一頁結尾，白雲停在小兔右上方等著（在定住的鏡頭框裡） */
const CLOUD_WAIT = 116
const sun = (more: Partial<Actor> = {}): Actor => ({ id: 'sun', emoji: 'prop:sun-happy', ...SUN_AT, size: 26, float: true, pivot: 'center', hidden: true, ...more })

// —— 雨
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
type RainOpts = { actor?: string; x0?: number; x1?: number; per?: number; dy?: number; scale?: number; skip?: [number, number]; seed?: number; every?: number; dur?: number }
/**
 * t0～t1 每 every 秒落 per 滴，跟著 actor（雲）的頭頂走。x0～x1 是相對雲中心的範圍，skip 是不落的那一段（傘面）。
 * 一滴 = 一個 n 1 的 rain：引擎畫在錨點 x − 10 × scale，所以 dx 先補回來。
 */
function rain(t0: number, t1: number, o: RainOpts = {}): Fx[] {
  const { actor = 'cloud', x0 = -17, x1 = 17, per = 5, dy = RAIN_DY, scale = 1.2, skip, seed = 0, every = 0.1, dur = 0.55 } = o
  const out: Fx[] = []
  let i = seed * 1000
  for (let t = t0; t < t1 - 0.05; t += every) {
    for (let j = 0; j < per; j++) {
      i++
      const x = x0 + rnd(i) * (x1 - x0)
      if (skip && x > skip[0] && x < skip[1]) continue
      out.push({ at: r1(t + (j / per) * every), kind: 'rain', actor, n: 1, dx: r1(x + 10 * scale), dy, scale, dur, emoji: '💧' })
    }
  }
  return out
}
/** 定點落下的雨（不跟著誰）：傘邊流下來的水 */
function drip(t0: number, t1: number, x: number, y: number, every = 0.22, scale = 0.9): Fx[] {
  const out: Fx[] = []
  for (let t = t0, k = 0; t < t1 - 0.05; t += every, k++) out.push({ at: r1(t), kind: 'rain', x: r1(x + 10 * scale + (k % 2) * 0.8), y, n: 1, scale, dur: 0.5, emoji: '💧' })
  return out
}
/** 雨打在東西上濺開的小水花 */
function splash(t0: number, t1: number, xs: number[], y: number, every = 0.16): Fx[] {
  const out: Fx[] = []
  for (let t = t0, k = 0; t < t1 - 0.05; t += every, k++) out.push({ at: r1(t), kind: 'fountain', x: xs[k % xs.length], y, n: 4, scale: 0.45, dur: 0.4, emoji: '💧' })
  return out
}

/**
 * 換頁時鏡頭不跳：每一段開頭、結尾都定在同一個框（中間交給自動取景）。
 * 框住雲和小兔就好、不用全景：1.35 倍、中心 (80, 49)，看得到 y 15.6～82.4——雲頂剛好在框裡，小兔佔畫面高的三分之一以上（等他選字的定格看得清表情）
 */
const hold = (at: number, dur = 0.5): Cam => ({ at, dur, do: 'zoom', amount: 1.35, to: { x: 80, y: 49 } })
const release = (at: number, dur = 0.6): Cam => ({ at, dur, do: 'zoom', amount: 1 })
const START = hold(-0.3, 0.01)
const frame = (duration: number, rel = 0.4): Cam[] => [START, release(rel), hold(duration - 0.8, 0.5)]
/** 戲都在小兔身上的那幾段：整段定在同一個框，不交給自動取景（自動取景要把雲和小兔一起框，會退得太遠） */
const KEEP: Cam[] = [START]

/** 發抖：一下一下 */
const shiver = (times: number[], amount = 1, id = 'bunny'): Move[] => times.map((at): Move => ({ at, actor: id, do: 'shake', amount, dur: 0.45 }))
/** 烏雲是道具圖，不會自己動：給幾個時間點，輪流歪一下、鼓一下（壞笑） */
const smirk = (times: number[], id = 'cloud'): Move[] => times.flatMap((at, i): Move[] => i % 2
  ? [{ at, actor: id, do: 'squash', amount: -0.08, dur: 0.5 }]
  : [{ at, actor: id, do: 'tilt', amount: i % 4 ? 6 : -6, dur: 0.6 }])

// —— 葉：貼在鼻子上（smug、surprised 的鼻子差不多在同一個地方）
const NOSE = bp(0.27, 0.34)
const SNEEZE_NOSE = bp(0.17, 0.45)
// —— 書：倒扣在 lift（雙手舉高）的手上；以腳底為準放大，雲被頂上去
const KS = 28
const KE = eff(KS)
const BOOK: Vec = { x: BX, y: r1(56 - 0.42 * KE) }
const BOOK_GROW = 1.45
const BOOK_DOWN: Vec = { x: BX + 12, y: r1(76.5 - 0.42 * KE) }
// —— 晚上：月公公在左上方（跟上一本同一顆、同一個大小、一樣會發光）；睡著以後掉下來，坐在小兔右邊的地上
const MS = 26
const ME = eff(MS)
const GLOW = 'drop-shadow(0 0 1px #FFF6C8) drop-shadow(0 0 4px #FFE27A)'
const MOON_AT: Vec = { x: 56, y: 27 }
/** 月公公的圓臉底部在 y + 0.443E：坐在地上 */
const MOON_DOWN: Vec = { x: 106, y: r1(77 - 0.443 * ME) }
/** 小雲（0.5 倍、以腳底為準縮）掉在地上當枕頭；小兔躺下來，頭（sleep 的頭在圖的左邊）靠在枕頭右邊 */
const PILLOW: Vec = { x: 58, y: r1(77 - 0.42 * CS) }
const SLEEP_X = 75

const scenes: Scenes = {
  // 小兔在外面玩。——一路跳進來，轉一圈；一朵白雲飄進來，她開心地跟雲揮手
  play: scene({
    duration: 5.2,
    bg: BG,
    actors: [sun(), bunny('leap', BX, { hidden: true }), cloud('happy', { x: 184 })],
    moves: [
      { at: 0, actor: 'bunny', do: 'moveTo', to: { x: -16, y: BG_Y }, dur: 0.01 },
      { at: 0.05, actor: 'bunny', do: 'pop', dur: 0.01 },
      // 蹦、蹦、蹦
      { at: 0.1, actor: 'bunny', do: 'moveTo', to: { x: 22, y: BG_Y }, arc: 10, dur: 0.5, ease: 'linear' },
      { at: 0.65, actor: 'bunny', do: 'moveTo', to: { x: 52, y: BG_Y }, arc: 10, dur: 0.5, ease: 'linear' },
      { at: 1.2, actor: 'bunny', do: 'moveTo', to: { x: BX, y: BG_Y }, arc: 10, dur: 0.5, ease: 'linear' },
      bs(1.7, 'happy'),
      { at: 2.2, actor: 'bunny', do: 'hop', amount: 7, dur: 0.5 },
      { at: 2.2, actor: 'bunny', do: 'spin', times: 1, dur: 0.5, pivot: 'center' },
      // 白雲飄進來
      { at: 2.5, actor: 'cloud', do: 'moveTo', to: { x: CLOUD_WAIT, y: CY }, dur: 1.4, ease: 'out' },
      { at: 3.5, actor: 'bunny', do: 'flip' },
      bs(3.5, 'wave'),
      { at: 4.0, actor: 'cloud', do: 'hop', amount: 2, dur: 0.35 },
      { at: 4.0, actor: 'cloud', do: 'tilt', amount: -8, dur: 0.6 },
      { at: 4.5, actor: 'bunny', do: 'hop', amount: 3, dur: 0.3 },
      { at: 4.7, actor: 'cloud', do: 'hop', amount: 2, dur: 0.35 },
    ],
    fx: [
      { at: 2.25, kind: 'burst', actor: 'bunny', emoji: '✨', n: 6, dur: 0.7 },
      { at: 3.6, kind: 'pop', actor: 'bunny', emoji: '👋', dur: 0.8 },
    ],
    camera: frame(5.2),
    cues: [
      { at: 0.1, sfx: 'boing' },
      { at: 0.65, sfx: 'boing' },
      { at: 0.7, say: '小兔在外面玩。' },
      { at: 1.2, sfx: 'boing' },
      { at: 1.7, sfx: 'plop' },
      { at: 2.2, sfx: 'whoosh' },
      { at: 4.5, sfx: 'boing' },
    ],
  }),

  // 雲來了！下大雨了！——雲飄到她頭上，一變成烏雲就擰出一場大雨；她往右跑、雲跟過去，跑回來、雲又跟上，躲不掉
  rain: scene({
    duration: 6.6,
    bg: BG,
    actors: [sun(), bunny('wave', BX, { flip: true }), cloud('happy', { x: CLOUD_WAIT })],
    moves: [
      { at: 0.2, actor: 'cloud', do: 'moveTo', to: { x: BX, y: CY }, dur: 0.9 },
      bs(0.3, 'happy'),
      // 一變臉：壞笑，先吸一口氣再擰
      ...cs(1.15, 'dark'),
      { at: 1.2, actor: 'cloud', do: 'squash', amount: -0.15, dur: 0.3 },
      { at: 1.5, actor: 'cloud', do: 'squash', amount: 0.25, dur: 0.3 },
      bs(1.6, 'surprised'),
      { at: 1.6, actor: 'bunny', do: 'hop', amount: 4, dur: 0.3 },
      // 往右跑，雲跟過去
      bs(2.3, 'dash'),
      { at: 2.3, actor: 'bunny', do: 'moveTo', to: { x: 112, y: BG_Y }, dur: 0.5, ease: 'in' },
      { at: 2.75, actor: 'cloud', do: 'moveTo', to: { x: 112, y: CY }, dur: 0.4, ease: 'out' },
      bs(2.85, 'surprised'),
      // 轉身往左跑回來，雲又跟上
      { at: 3.4, actor: 'bunny', do: 'flip' },
      bs(3.4, 'dash'),
      { at: 3.4, actor: 'bunny', do: 'moveTo', to: { x: BX, y: BG_Y }, dur: 0.5, ease: 'in' },
      { at: 3.8, actor: 'cloud', do: 'moveTo', to: { x: BX, y: CY }, dur: 0.4, ease: 'out' },
      bs(4.0, 'cold'),
      ...shiver([4.1, 4.8, 5.5, 6.1]),
      { at: 4.4, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      { at: 4.75, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      ...smirk([5.3, 6.0]),
    ],
    fx: [
      ...rain(1.55, 6.6),
      { at: 1.65, kind: 'pop', actor: 'bunny', emoji: '❗', dur: 0.6 },
      { at: 2.95, kind: 'sweat', actor: 'bunny', dur: 0.6 },
      { at: 4.4, kind: 'pop', actor: 'cloud', emoji: '😆', dx: 14, dy: 4, dur: 1.0 },
    ],
    camera: frame(6.6),
    cues: [
      { at: 1.2, say: '雲來了！下大雨了！' },
      { at: 1.5, sfx: 'rumble' },
      { at: 2.3, sfx: 'whoosh' },
      { at: 3.4, sfx: 'whoosh' },
      { at: 4.7, sfx: 'tap' },
    ],
  }),

  // 小兔都是水！好冷！——腳下積成一灘水，抖、抖、哈啾！像小狗一樣甩水；雲再擰一下，又是一大盆（W1）
  wet: scene({
    duration: 5.8,
    bg: BG,
    actors: [sun(), { ...PUDDLE, hidden: true }, bunny(), cloud()],
    moves: [
      { at: 0.2, actor: 'puddle', do: 'pop', dur: 0.3 },
      { at: 0.2, actor: 'puddle', do: 'scaleTo', amount: 0.5, dur: 0.01 },
      { at: 0.4, actor: 'puddle', do: 'scaleTo', amount: 2, dur: 2.0, ease: 'out' },
      ...shiver([0.1, 0.7, 1.3, 1.9], 1.3),
      // 哈啾：先吸氣拉長，再往前噴
      { at: 2.3, actor: 'bunny', do: 'squash', amount: -0.25, dur: 0.35 },
      bs(2.65, 'sneeze'),
      { at: 2.65, actor: 'bunny', do: 'squash', amount: 0.35, dur: 0.3 },
      // 像小狗一樣用力甩水
      bs(3.3, 'angry'),
      { at: 3.3, actor: 'bunny', do: 'shake', amount: 3, dur: 0.7 },
      { at: 3.3, actor: 'bunny', do: 'hop', amount: 2, dur: 0.3 },
      // 雲再擰一下：又是一大盆
      { at: 4.0, actor: 'cloud', do: 'squash', amount: -0.15, dur: 0.25 },
      { at: 4.25, actor: 'cloud', do: 'squash', amount: 0.3, dur: 0.3 },
      bs(4.35, 'cold'),
      { at: 4.35, actor: 'bunny', do: 'squash', amount: 0.15, dur: 0.3 },
      ...shiver([4.7, 5.3], 1.3),
      { at: 2.9, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      ...smirk([1.0, 1.8, 5.0]),
    ],
    fx: [
      ...rain(0, 4.25, { seed: 1 }),
      ...rain(4.25, 4.9, { seed: 2, per: 7, x0: -18, x1: 18 }),
      ...rain(4.9, 5.8, { seed: 3 }),
      { at: 2.65, kind: 'burst', actor: 'bunny', emoji: '💦', n: 6, dx: -8, dy: 10, dur: 0.6 },
      { at: 3.3, kind: 'burst', actor: 'bunny', emoji: '💧', n: 12, dy: 12, dur: 0.8 },
      { at: 3.45, kind: 'burst', actor: 'bunny', emoji: '💦', n: 8, dy: 18, dur: 0.7 },
      { at: 4.3, kind: 'burst', actor: 'bunny', emoji: '💦', n: 8, dy: 4, dur: 0.6 },
      { at: 4.6, kind: 'sweat', actor: 'bunny', dur: 0.7 },
    ],
    camera: [
      ...KEEP,
      { at: 2.65, dur: 0.3, do: 'shake', amount: 1.2 },
      { at: 4.3, dur: 0.3, do: 'shake', amount: 1 },
    ],
    cues: [
      { at: 0.2, sfx: 'blip' },
      { at: 0.9, say: '小兔都是水！好冷！' },
      { at: 2.65, sfx: 'achoo' },
      { at: 3.3, sfx: 'splash' },
      { at: 4.25, sfx: 'splash' },
    ],
  }),

  // 給她傘：紅傘轉著飛進來，她一手高舉撐住；雨打在傘上濺開、從傘邊流下去，她蹦兩下，烏雲氣得發抖（接「雲也到傘下來了」）
  'cover:傘': scene({
    duration: 5.6,
    bg: BG,
    actors: [sun(), PUDDLE, umbrella({ hidden: true }), bunny(), cloud()],
    moves: [
      { at: 0.15, actor: 'umb', do: 'enter', from: { x: -20, y: 30 }, dur: 0.6, ease: 'out' },
      { at: 0.15, actor: 'umb', do: 'spin', times: 2, dur: 0.6, pivot: 'center' },
      bs(0.75, 'know'),
      { at: 0.75, actor: 'umb', do: 'squash', amount: 0.15, dur: 0.25 },
      // 蹦兩下（傘跟著一起）
      bs(1.6, 'happy'),
      bs(1.75, 'know'),
      ...[2.2, 2.7].flatMap((at): Move[] => [
        { at, actor: 'bunny', do: 'hop', amount: 4, dur: 0.35 },
        { at, actor: 'umb', do: 'hop', amount: 4, dur: 0.35 },
      ]),
      // 烏雲氣到發抖，擰得更用力也沒用
      { at: 3.3, actor: 'cloud', do: 'shake', amount: 1.2, dur: 0.5 },
      { at: 3.9, actor: 'cloud', do: 'squash', amount: 0.25, dur: 0.3 },
      { at: 4.6, actor: 'cloud', do: 'shake', amount: 0.8, dur: 0.5 },
      { at: 4.0, actor: 'umb', do: 'shake', amount: 0.4, dur: 0.4 },
    ],
    fx: [
      ...rain(0, 0.75, { seed: 4 }),
      ...rain(0.75, 5.6, { seed: 5, x0: -20, x1: 20, skip: [CANOPY.x0 - BX - 1, CANOPY.x1 - BX + 1] }),
      ...splash(0.8, 5.6, [CANOPY.x0 + 8, UMB.x, CANOPY.x1 - 7, UMB.x - 5, UMB.x + 6], CANOPY.top + 2),
      ...drip(0.9, 5.6, CANOPY.x0 + 1, CANOPY.top + 10),
      ...drip(1.0, 5.6, CANOPY.x1 - 1, CANOPY.top + 10),
      { at: 0.75, kind: 'burst', x: UMB.x, y: CANOPY.top + 4, emoji: '✨', n: 6, dur: 0.6 },
      { at: 3.35, kind: 'pop', actor: 'cloud', emoji: '😤', dx: 16, dy: 4, dur: 1.2 },
      { at: 4.0, kind: 'pop', actor: 'cloud', emoji: '💢', dx: -16, dy: 4, dur: 1.0 },
    ],
    camera: KEEP,
    cues: [
      { at: 0.15, sfx: 'whoosh' },
      { at: 0.75, sfx: 'poof' },
      { at: 1.1, say: '有傘了！雨打不到他了！' },
      { at: 2.2, sfx: 'boing' },
      { at: 2.7, sfx: 'boing' },
      { at: 3.9, sfx: 'rumble' },
    ],
  }),

  // 給她葉：小葉子飄下來貼在她鼻子上，她閉眼得意；鏡頭推近——只有鼻子在葉子下面。睜眼、冒汗，哈啾！葉子噴飛（回到 W1）
  'cover:葉': scene({
    duration: 6.6,
    bg: BG,
    actors: [
      sun(), PUDDLE, bunny(), cloud(),
      { id: 'leaf', emoji: 'prop:leaf', x: 50, y: -6, size: 8, float: true, pivot: 'center', hidden: true },
    ],
    moves: [
      // 左右飄下來
      { at: 0.1, actor: 'leaf', do: 'pop', dur: 0.2 },
      { at: 0.1, actor: 'leaf', do: 'moveTo', to: { x: 66, y: 20 }, dur: 0.5 },
      { at: 0.1, actor: 'leaf', do: 'rotateTo', amount: 40, dur: 0.5 },
      { at: 0.6, actor: 'leaf', do: 'moveTo', to: { x: 56, y: 38 }, dur: 0.45 },
      { at: 0.6, actor: 'leaf', do: 'rotateTo', amount: -80, dur: 0.45 },
      bs(0.7, 'surprised'),
      { at: 1.05, actor: 'leaf', do: 'moveTo', to: NOSE, dur: 0.4, ease: 'in' },
      { at: 1.05, actor: 'leaf', do: 'rotateTo', amount: -50, dur: 0.4 },
      // 貼上鼻子：閉眼得意
      bs(1.45, 'smug'),
      { at: 1.45, actor: 'leaf', do: 'squash', amount: 0.2, dur: 0.2 },
      { at: 2.4, actor: 'bunny', do: 'tilt', amount: -4, dur: 0.6 },
      // 睜眼，發現全身都是水
      bs(3.4, 'surprised'),
      { at: 3.4, actor: 'bunny', do: 'hop', amount: 2, dur: 0.25 },
      { at: 3.4, actor: 'leaf', do: 'hop', amount: 2, dur: 0.25 },
      // 鼻子癢……哈啾！
      { at: 4.0, actor: 'bunny', do: 'squash', amount: -0.25, dur: 0.35 },
      { at: 4.0, actor: 'leaf', do: 'shake', amount: 0.5, dur: 0.35 },
      bs(4.35, 'sneeze'),
      { at: 4.35, actor: 'bunny', do: 'squash', amount: 0.35, dur: 0.3 },
      { at: 4.35, actor: 'leaf', do: 'moveTo', to: SNEEZE_NOSE, dur: 0.05 },
      { at: 4.4, actor: 'leaf', do: 'moveTo', to: { x: -14, y: 18 }, arc: 10, dur: 0.6, ease: 'out' },
      { at: 4.4, actor: 'leaf', do: 'spin', times: -4, dur: 0.6 },
      bs(5.0, 'cold'),
      ...shiver([5.2, 5.9], 1.2),
      { at: 4.8, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      { at: 5.15, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      ...smirk([0.4, 1.6, 2.6]),
    ],
    fx: [
      ...rain(0, 6.6, { seed: 6 }),
      { at: 0.1, kind: 'burst', x: 50, y: -2, emoji: '✨', n: 5, dur: 0.6 },
      { at: 3.45, kind: 'sweat', actor: 'bunny', dur: 0.9 },
      { at: 4.35, kind: 'burst', actor: 'bunny', emoji: '💦', n: 6, dx: -9, dy: 12, dur: 0.6 },
      { at: 4.8, kind: 'pop', actor: 'cloud', emoji: '😆', dx: 14, dy: 4, dur: 1.0 },
    ],
    // 推近她的臉：葉子只蓋住鼻子
    camera: [
      ...frame(6.6),
      { at: 1.4, dur: 0.5, do: 'zoom', amount: 1.6, to: { x: BX - 4, y: 54 } },
      { at: 4.35, dur: 0.3, do: 'shake', amount: 1.2 },
      hold(4.9, 0.6),
    ],
    cues: [
      { at: 0.1, sfx: 'clink' },
      { at: 0.6, sfx: 'plop' },
      { at: 1.45, sfx: 'tap' },
      { at: 1.8, say: '葉太小了！只有鼻子不冷！' },
      { at: 3.65, sfx: 'tap' },
      { at: 4.35, sfx: 'achoo' },
      { at: 4.4, sfx: 'whoosh' },
      { at: 5.1, sfx: 'tap' },
    ],
  }),

  // 給她書：書倒扣在頭上當屋頂，她得意。書開始喝水，咕嘟、咕嘟，越來越胖，把雲都頂上去，她撐得發抖——
  // 啪！泡爛的書塌下來把她壓扁；她從底下把書推走，坐著頭暈，再站起來發抖（回到 W1）
  'cover:書': scene({
    duration: 7.8,
    bg: BG,
    actors: [
      sun(), PUDDLE, bunny(),
      { id: 'book', emoji: 'prop:book-tent', ...BOOK, size: KS, float: true, hidden: true },
      cloud(),
    ],
    moves: [
      { at: 0.15, actor: 'book', do: 'drop', dur: 0.45 },
      bs(0.55, 'lift'),
      { at: 0.6, actor: 'bunny', do: 'squash', amount: 0.12, dur: 0.25 },
      bs(1.0, 'happy'),
      bs(1.25, 'lift'),
      // 咕嘟、咕嘟、咕嘟：一下比一下胖，雲被頂上去、嚇壞了
      ...[[1.6, 1.15], [2.3, 1.26], [3.0, BOOK_GROW / (1.15 * 1.26)]].flatMap(([at, k], i): Move[] => [
        ...(i === 0 ? [{ at, actor: 'book', do: 'swap', emoji: 'prop:book-soggy' } as Move] : []),
        { at, actor: 'book', do: 'scaleTo', amount: k, dur: 0.35, ease: 'back' },
        { at, actor: 'bunny', do: 'squash', amount: 0.1 + 0.05 * i, dur: 0.35 },
      ]),
      { at: 1.05, actor: 'bunny', do: 'swap', emoji: 'hero:bunny/smug' },
      { at: 2.3, actor: 'cloud', do: 'moveTo', to: { x: BX, y: CY - 4 }, dur: 0.35, ease: 'back' },
      ...cs(2.3, 'scared'),
      { at: 3.0, actor: 'cloud', do: 'moveTo', to: { x: BX, y: CY - 9 }, dur: 0.35, ease: 'back' },
      { at: 2.5, actor: 'bunny', do: 'shake', amount: 0.6, dur: 0.5 },
      { at: 3.35, actor: 'bunny', do: 'shake', amount: 1, dur: 0.5 },
      { at: 3.35, actor: 'book', do: 'shake', amount: 0.6, dur: 0.5 },
      // 啪！塌下來
      bs(3.95, 'flat'),
      { at: 3.9, actor: 'book', do: 'moveTo', to: BOOK_DOWN, dur: 0.25, ease: 'in' },
      { at: 4.15, actor: 'book', do: 'squash', amount: 0.3, dur: 0.35 },
      { at: 4.6, actor: 'book', do: 'shake', amount: 0.7, dur: 0.3 },
      { at: 5.0, actor: 'book', do: 'shake', amount: 0.9, dur: 0.3 },
      // 推走
      { at: 5.4, actor: 'bunny', do: 'flip' },
      bs(5.4, 'push'),
      { at: 5.5, actor: 'book', do: 'moveTo', to: { x: 196, y: BOOK_DOWN.y }, dur: 0.7, ease: 'in' },
      bs(6.2, 'dizzy'),
      { at: 6.2, actor: 'bunny', do: 'flip' },
      // 雲回到原位，又開始下
      ...cs(4.2, 'dark'),
      { at: 4.3, actor: 'cloud', do: 'moveTo', to: { x: BX, y: CY }, dur: 0.5 },
      { at: 4.8, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      { at: 5.15, actor: 'cloud', do: 'hop', amount: 2, dur: 0.3 },
      bs(7.05, 'cold'),
      ...shiver([7.2], 1.2),
    ],
    fx: [
      ...rain(0, 0.6, { seed: 7 }),
      ...rain(0.6, 3.9, { seed: 8, x0: -20, x1: 20, skip: [-16, 16] }),
      ...splash(0.6, 3.9, [BX - 8, BX, BX + 8, BX - 4, BX + 5], 40),
      ...rain(4.1, 7.8, { seed: 9 }),
      { at: 2.4, kind: 'sweat', actor: 'bunny', dx: 6, dy: 10, dur: 0.9 },
      { at: 4.15, kind: 'fountain', actor: 'book', n: 10, dur: 0.8 },
      { at: 4.15, kind: 'burst', actor: 'book', n: 1, dur: 0.5 },
      { at: 4.6, kind: 'pop', actor: 'cloud', emoji: '😆', dx: 14, dy: 4, dur: 1.0 },
      { at: 6.3, kind: 'dizzy', actor: 'bunny', dur: 0.9 },
    ],
    camera: [...frame(7.8), { at: 4.1, dur: 0.4, do: 'shake', amount: 2 }],
    cues: [
      { at: 0.55, sfx: 'plop' },
      { at: 1.6, sfx: 'gulp' },
      { at: 1.7, say: '書喝了好多水！書好胖！' },
      { at: 2.3, sfx: 'gulp' },
      { at: 3.0, sfx: 'gulp' },
      { at: 4.1, sfx: 'splash' },
      { at: 5.1, sfx: 'tap' },
      { at: 5.5, sfx: 'slide' },
    ],
  }),

  // 雲也到傘下來了！——烏雲氣得發抖，吸一口氣一縮，縮成小小一朵，從傘邊鑽到傘下面，就在她頭上對著她下雨；她撐著傘大哭（W2）
  under: scene({
    duration: 6.0,
    bg: BG,
    actors: [sun(), PUDDLE, umbrella(), bunny('know'), cloud()],
    moves: [
      { at: 0.2, actor: 'cloud', do: 'shake', amount: 1.2, dur: 0.4 },
      { at: 0.7, actor: 'cloud', do: 'squash', amount: -0.2, dur: 0.3 },
      // 一縮
      { at: 1.0, actor: 'cloud', do: 'scaleTo', amount: TINY, dur: 0.3, ease: 'in' },
      // 從傘邊繞下來，鑽到傘下
      { at: 1.4, actor: 'cloud', do: 'moveTo', to: { x: CANOPY.x1 + 8, y: 34 }, dur: 0.3, ease: 'in' },
      { at: 1.7, actor: 'cloud', do: 'moveTo', to: TINY_AT, arc: 4, dur: 0.35, ease: 'out' },
      bs(2.1, 'surprised'),
      { at: 2.1, actor: 'bunny', do: 'hop', amount: 3, dur: 0.25 },
      { at: 2.1, actor: 'umb', do: 'hop', amount: 3, dur: 0.25 },
      { at: 2.5, actor: 'cloud', do: 'squash', amount: 0.3, dur: 0.3 },
      // 大哭，傘靠在頭上
      bs(3.2, 'cry'),
      { at: 3.2, actor: 'umb', do: 'moveTo', to: UMB_LEAN, dur: 0.3 },
      { at: 3.2, actor: 'umb', do: 'rotateTo', amount: 12, dur: 0.3 },
      ...shiver([3.6, 4.4, 5.2], 0.9),
      { at: 3.9, actor: 'cloud', do: 'hop', amount: 1.5, dur: 0.3 },
      { at: 4.25, actor: 'cloud', do: 'hop', amount: 1.5, dur: 0.3 },
      ...smirk([4.9, 5.5]),
    ],
    fx: [
      ...rain(0, 1.0, { seed: 10, x0: -20, x1: 20, skip: [CANOPY.x0 - BX - 1, CANOPY.x1 - BX + 1] }),
      ...splash(0, 1.0, [CANOPY.x0 + 8, UMB.x, CANOPY.x1 - 7], CANOPY.top + 2),
      ...drip(0, 1.0, CANOPY.x0 + 1, CANOPY.top + 10),
      ...drip(0.1, 1.0, CANOPY.x1 - 1, CANOPY.top + 10),
      // 傘下的小雨
      ...rain(2.5, 6.0, { seed: 11, ...TINY_RAIN }),
      { at: 0.2, kind: 'pop', actor: 'cloud', emoji: '💢', dx: 16, dy: 4, dur: 0.9 },
      { at: 1.05, kind: 'burst', actor: 'cloud', emoji: '💨', n: 6, dy: 6, dur: 0.5 },
      { at: 2.15, kind: 'pop', actor: 'bunny', emoji: '❗', dx: 14, dy: 12, dur: 0.6 },
      { at: 3.9, kind: 'pop', x: TINY_AT.x + 13, y: TINY_HEAD + 2, emoji: '😆', dur: 0.9 },
    ],
    camera: KEEP,
    cues: [
      { at: 0.2, sfx: 'rumble' },
      { at: 1.0, sfx: 'deflate' },
      { at: 1.4, sfx: 'whoosh' },
      { at: 1.9, say: '雲也到傘下來了！' },
      { at: 2.1, sfx: 'boing' },
      { at: 2.5, sfx: 'plop' },
      { at: 3.2, sfx: 'splash' },
      { at: 4.2, sfx: 'tap' },
    ],
  }),

  // 叫日公公：天一亮，日公公從右上方冒出來大笑，漲紅了臉照出熱光，小雲嚇壞、逃出畫面；小兔把傘丟開，水全變成熱氣冒走、毛蓬成一團。
  // 日公公越照越起勁，她熱到吐舌頭，又把傘撐起來當陽傘；日公公嚇一跳（照過頭了），哈哈笑
  'call:日': scene({
    duration: 7.6,
    bg: SUNNY,
    actors: [
      sun({ y: -24 }), PUDDLE, umbrella({ x: UMB_LEAN.x, y: UMB_LEAN.y }), bunny('cry'),
      cloud('dark', { x: TINY_AT.x, y: TINY_AT.y }),
    ],
    moves: [
      { at: 0, actor: 'umb', do: 'rotateTo', amount: 12, dur: 0 },
      { at: 0, actor: 'cloud', do: 'scaleTo', amount: TINY, dur: 0 },
      // 日公公出來
      { at: 0.2, actor: 'sun', do: 'pop', dur: 0.01 },
      { at: 0.2, actor: 'sun', do: 'moveTo', to: SUN_AT, dur: 0.6, ease: 'back' },
      { at: 0.85, actor: 'sun', do: 'squash', amount: -0.15, dur: 0.3 },
      { at: 1.15, actor: 'sun', do: 'tilt', amount: 10, dur: 0.4 },
      bs(0.9, 'surprised'),
      { at: 0.9, actor: 'bunny', do: 'flip' },
      // 漲紅了臉照過去
      { at: 1.6, actor: 'sun', do: 'swap', emoji: 'prop:sun-hot' },
      { at: 1.6, actor: 'sun', do: 'squash', amount: -0.15, dur: 0.3 },
      ...cs(1.8, 'scared'),
      { at: 1.8, actor: 'cloud', do: 'shake', amount: 0.8, dur: 0.5 },
      // 小雲逃走
      { at: 2.4, actor: 'cloud', do: 'moveTo', to: { x: 40, y: 42 }, dur: 0.3, ease: 'in' },
      { at: 2.7, actor: 'cloud', do: 'moveTo', to: { x: -24, y: 10 }, dur: 0.4, ease: 'in' },
      { at: 2.5, actor: 'sun', do: 'swap', emoji: 'prop:sun-happy' },
      { at: 2.5, actor: 'sun', do: 'hop', amount: 2, dur: 0.3 },
      // 把傘丟開、水變熱氣、毛蓬起來
      bs(2.6, 'happy'),
      { at: 2.6, actor: 'umb', do: 'moveTo', to: { x: 122, y: gy(US) + 2 }, arc: 8, dur: 0.5 },
      { at: 2.6, actor: 'umb', do: 'rotateTo', amount: 8, dur: 0.5 },
      { at: 3.2, actor: 'puddle', do: 'scaleTo', amount: 0.01, dur: 0.8, ease: 'in' },
      { at: 3.3, actor: 'bunny', do: 'stretchTo', amount: 1.3, dur: 0.3, ease: 'back' },
      { at: 3.3, actor: 'bunny', do: 'hop', amount: 3, dur: 0.3 },
      // 照過頭：熱到吐舌頭
      { at: 4.0, actor: 'sun', do: 'swap', emoji: 'prop:sun-hot' },
      { at: 4.0, actor: 'sun', do: 'shake', amount: 0.6, dur: 0.6 },
      bs(4.3, 'hot'),
      { at: 4.3, actor: 'bunny', do: 'stretchTo', amount: 1 / 1.3, dur: 0.3 },
      { at: 4.6, actor: 'bunny', do: 'shake', amount: 0.8, dur: 0.5 },
      // 把傘拿回來當陽傘
      { at: 5.2, actor: 'bunny', do: 'flip' },
      bs(5.2, 'know'),
      { at: 5.15, actor: 'umb', do: 'moveTo', to: UMB, arc: 6, dur: 0.4 },
      { at: 5.15, actor: 'umb', do: 'rotateTo', amount: -20, dur: 0.4 },
      { at: 5.6, actor: 'sun', do: 'swap', emoji: 'prop:sun-shock' },
      { at: 5.6, actor: 'sun', do: 'hop', amount: 2, dur: 0.3 },
      { at: 6.3, actor: 'sun', do: 'swap', emoji: 'prop:sun-happy' },
      { at: 6.35, actor: 'bunny', do: 'swap', emoji: 'hero:bunny/smug' },
      { at: 6.4, actor: 'sun', do: 'hop', amount: 2, dur: 0.3 },
      { at: 6.75, actor: 'sun', do: 'hop', amount: 2, dur: 0.3 },
      { at: 6.4, actor: 'bunny', do: 'hop', amount: 3, dur: 0.3 },
      // 轉著陽傘得意
      { at: 6.8, actor: 'umb', do: 'tilt', amount: -8, dur: 0.4 },
      { at: 7.15, actor: 'umb', do: 'tilt', amount: 8, dur: 0.4 },
      { at: 7.0, actor: 'bunny', do: 'hop', amount: 2, dur: 0.3 },
      { at: 7.1, actor: 'sun', do: 'hop', amount: 2, dur: 0.3 },
      { at: 7.35, actor: 'bunny', do: 'swap', emoji: 'hero:bunny/know' },
    ],
    fx: [
      ...rain(0, 1.8, { seed: 12, ...TINY_RAIN }),
      { at: 0.4, kind: 'burst', ...SUN_AT, emoji: '✨', n: 8, dur: 0.8 },
      { at: 0.95, kind: 'pop', actor: 'bunny', emoji: '❗', dx: 12, dy: 10, dur: 0.6 },
      // 熱光：從日公公照到小雲、再照到小兔
      sunRay(1.75, 0.6, (where) => { const p = where('sun'); return { x: p.x - 6, y: p.y + 6 } }, { x: TINY_AT.x + 3, y: 52 }, 13),
      { at: 1.9, kind: 'sweat', x: TINY_AT.x + 4, y: TINY_HEAD, dur: 0.7 },
      { at: 2.7, kind: 'puff', x: 40, y: 50, dur: 0.4 },
      // 身上的水變成熱氣冒走
      { at: 3.0, kind: 'burst', actor: 'bunny', emoji: '💨', n: 8, dy: 10, dur: 0.9 },
      { at: 3.3, kind: 'burst', actor: 'bunny', emoji: '✨', n: 6, dy: 6, dur: 0.7 },
      sunRay(4.0, 0.8, (where) => { const p = where('sun'); return { x: p.x - 6, y: p.y + 6 } }, { x: BX + 1, y: 63 }, 22),
      { at: 5.65, kind: 'sweat', x: SUN_AT.x + 4, y: SUN_AT.y - 11, dur: 0.8 },
    ],
    // 放晴：一選「日」，畫面白光一閃（-0.5 是上限），收掉時天空已經換成晴天的鮮藍、草地的鮮綠（SUNNY），之後不再蓋任何一層
    lights: [
      { at: -0.02, dur: 0.01, level: -0.5 },
      { at: 0.05, dur: 0.55, level: 0 },
    ],
    // 日公公、丟開的傘、小兔都在這個框裡：比全景近，小兔夠大
    camera: [START, { at: 0.3, dur: 0.6, do: 'zoom', amount: 1.25, to: { x: 90, y: 48 } }],
    cues: [
      { at: 0.2, sfx: 'poof' },
      { at: 0.8, sfx: 'cheer' },
      { at: 1.0, say: '日公公來了！雲跑了！' },
      { at: 1.75, sfx: 'laser' },
      { at: 2.4, sfx: 'whoosh' },
      { at: 3.0, sfx: 'bubble' },
      { at: 4.0, sfx: 'laser' },
      { at: 5.15, sfx: 'poof' },
      { at: 6.4, sfx: 'cheer' },
    ],
  }),

  // 叫月公公：一選「月」，天黑下來（深藍夜空，月公公發光）。月公公從左上方飄下來，張大嘴打一個超大的哈欠，
  // 呼——哈欠吹到傘下，小雲跟著打哈欠、睡著，雨停了。睡著的小雲從她頭上滑下來，咚，掉在地上變成一顆枕頭；
  // 小兔丟開傘、打哈欠，躺下來枕著小雲睡。月公公在天上也越點頭越低——一滑，又從天上掉下來（上一本就是這樣），
  // 咚！砸在小兔旁邊。小兔嚇得跳起來，月公公還在打呼；她翻白眼、偷笑，躺回去，月公公就在旁邊當她的小夜燈
  'call:月': scene({
    duration: 8.0,
    bg: NIGHT,
    actors: [
      sun(),
      { id: 'moon', emoji: 'prop:moon-happy', x: MOON_AT.x, y: -24, size: MS, float: true, pivot: 'center', hidden: true, tint: GLOW },
      PUDDLE, umbrella({ x: UMB_LEAN.x, y: UMB_LEAN.y }), bunny('cry'),
      cloud('dark', { x: TINY_AT.x, y: TINY_AT.y }),
    ],
    moves: [
      { at: 0, actor: 'umb', do: 'rotateTo', amount: 12, dur: 0 },
      { at: 0, actor: 'cloud', do: 'scaleTo', amount: TINY, dur: 0 },
      // 月公公飄下來
      { at: 0.2, actor: 'moon', do: 'pop', dur: 0.01 },
      { at: 0.2, actor: 'moon', do: 'moveTo', to: MOON_AT, dur: 0.8, ease: 'out' },
      bs(0.9, 'surprised'),
      { at: 0.9, actor: 'bunny', do: 'hop', amount: 3, dur: 0.3 },
      // 超大的哈欠：拉長、脹大，呼——
      { at: 1.3, actor: 'moon', do: 'squash', amount: -0.3, dur: 0.9 },
      { at: 1.3, actor: 'moon', do: 'scaleTo', amount: 1.25, dur: 0.4, ease: 'out' },
      { at: 2.1, actor: 'moon', do: 'scaleTo', amount: 0.8, dur: 0.3 },
      // 小雲被傳染：也打哈欠，睡著，雨停了
      { at: 1.9, actor: 'cloud', do: 'squash', amount: -0.25, dur: 0.5 },
      ...cs(2.35, 'sleep'),
      { at: 2.35, actor: 'moon', do: 'swap', emoji: 'prop:moon-sleep' },
      // 睡著的小雲從頭上滑下來，咚，掉在地上變成枕頭
      { at: 2.7, actor: 'cloud', do: 'rotateTo', amount: -25, dur: 0.3 },
      { at: 2.7, actor: 'cloud', do: 'moveTo', to: { x: 70, y: TINY_AT.y + 3 }, dur: 0.3, ease: 'in' },
      { at: 2.93, actor: 'cloud', do: 'moveTo', to: PILLOW, dur: 0.35, ease: 'in' },
      { at: 2.93, actor: 'cloud', do: 'rotateTo', amount: 25, dur: 0.35 },
      { at: 3.21, actor: 'cloud', do: 'stretchTo', amount: 1.25, dur: 0.2 },
      { at: 3.21, actor: 'cloud', do: 'squash', amount: 0.3, dur: 0.3 },
      bs(2.78, 'surprised'),
      // 丟開傘，打哈欠，枕著小雲睡
      bs(3.36, 'happy'),
      { at: 3.36, actor: 'umb', do: 'moveTo', to: { x: 130, y: gy(US) + 2 }, arc: 8, dur: 0.5 },
      { at: 3.36, actor: 'umb', do: 'rotateTo', amount: 8, dur: 0.5 },
      bs(3.87, 'yawn'),
      { at: 4.26, actor: 'bunny', do: 'moveTo', to: { x: SLEEP_X, y: BG_Y }, dur: 0.3 },
      bs(4.49, 'sleep'),
      // 月公公越點越低……一滑，又從天上掉下來
      { at: 3.25, actor: 'moon', do: 'tilt', amount: 8, dur: 0.7 },
      { at: 3.95, actor: 'moon', do: 'tilt', amount: -10, dur: 0.7 },
      { at: 4.65, actor: 'moon', do: 'tilt', amount: 16, dur: 0.8 },
      { at: 4.65, actor: 'moon', do: 'hop', amount: -3, dur: 0.8 },
      { at: 5.27, actor: 'moon', do: 'rotateTo', amount: 35, dur: 0.35, ease: 'in' },
      { at: 5.27, actor: 'moon', do: 'moveTo', to: { x: MOON_AT.x + 6, y: MOON_AT.y + 4 }, dur: 0.35, ease: 'in' },
      { at: 5.55, actor: 'moon', do: 'moveTo', to: MOON_DOWN, dur: 0.5, ease: 'in' },
      { at: 5.55, actor: 'moon', do: 'rotateTo', amount: 325, dur: 0.5 },
      // 咚！
      { at: 5.94, actor: 'moon', do: 'squash', amount: 0.3, dur: 0.35 },
      bs(5.94, 'surprised'),
      { at: 5.94, actor: 'bunny', do: 'hop', amount: 7, dur: 0.4 },
      // 他還在睡：打呼
      ...[6.37, 6.91].map((at): Move => ({ at, actor: 'moon', do: 'squash', amount: -0.08, dur: 0.6 })),
      bs(6.68, 'giggle'),
      bs(7.15, 'sleep'),
      ...[3.87, 4.65, 5.43].map((at): Move => ({ at, actor: 'cloud', do: 'squash', amount: 0.08, dur: 0.6 })),
      { at: 6.33, actor: 'bunny', do: 'swap', emoji: 'hero:bunny/tired' },
    ],
    fx: [
      ...rain(0, 2.35, { seed: 13, ...TINY_RAIN }),
      { at: 0.4, kind: 'burst', x: MOON_AT.x, y: MOON_AT.y, emoji: '✨', n: 8, dur: 0.8 },
      { at: 0.95, kind: 'pop', actor: 'bunny', emoji: '❗', dx: 14, dy: 12, dur: 0.6 },
      { at: 1.4, kind: 'blow', actor: 'moon', dx: 2, dy: 20, to: { x: TINY_AT.x, y: 52 }, n: 5, dur: 0.9 },
      { at: 2.45, kind: 'zzz', x: MOON_AT.x + 8, y: 14, dur: 3.7 },
      { at: 2.5, kind: 'zzz', actor: 'cloud', dx: 6, dur: 0.9 },
      { at: 3.21, kind: 'puff', actor: 'cloud', dur: 0.45 },
      { at: 3.91, kind: 'blow', actor: 'bunny', dx: -6, dy: 8, to: { x: 50, y: 50 }, n: 3, dur: 0.6 },
      { at: 4.65, kind: 'zzz', actor: 'bunny', dur: 1.5 },
      { at: 5.27, kind: 'pop', x: MOON_AT.x + 14, y: 14, emoji: '💤', dur: 0.4 },
      { at: 5.94, kind: 'burst', actor: 'moon', n: 1, dur: 0.5 },
      { at: 5.94, kind: 'puff', actor: 'moon', n: 6, dur: 0.6 },
      { at: 5.98, kind: 'pop', actor: 'bunny', emoji: '❗', dx: 14, dy: 12, dur: 0.6 },
      { at: 6.29, kind: 'zzz', actor: 'moon', dx: 6, dur: 1.7 },
      { at: 6.37, kind: 'sweat', actor: 'bunny', dur: 0.6 },
      { at: 7.26, kind: 'zzz', actor: 'bunny', dur: 0.45 },
    ],
    // 一選「月」：天先全黑一下，再亮出夜空（之後不蓋任何一層，角色顏色照舊）
    lights: [
      { at: -0.02, dur: 0.01, level: 0.75 },
      { at: 0.05, dur: 0.7, level: 0 },
    ],
    camera: [
      START, release(0.3),
      // 月公公點頭點到快掉下來：拉近到他和小兔中間，等他掉下來
      { at: 5.04, dur: 0.6, do: 'zoom', amount: 1.5, to: { x: 86, y: 52 } },
      { at: 5.94, dur: 0.45, do: 'shake', amount: 2 },
    ],
    cues: [
      { at: 0.2, sfx: 'whoosh' },
      { at: 1, sfx: 'plop' },
      { at: 1.3, say: '月公公來了，雲睡了！' },
      { at: 1.4, sfx: 'whoosh' },
      { at: 3.21, sfx: 'plop' },
      { at: 3.36, sfx: 'whoosh' },
      { at: 3.85, sfx: 'plop' },
      { at: 5.27, sfx: 'slide' },
      { at: 5.55, sfx: 'whoosh' },
      { at: 5.94, sfx: 'bonk' },
    ],
  }),
}

export default scenes
