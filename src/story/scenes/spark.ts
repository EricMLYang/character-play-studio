import { scene } from '../scene'
import { castScale } from '../../anim/clip'
import type { Actor, Clip, Move, Vec } from '../../anim/clip'
import type { Scenes } from './index'

// 電太多了：雷公（hero:thunder）的第二本。第一本「雷公打雷」是白天在田裡、鼓破了、敲東西求雨；這本是晚上在楊捷睿家，
// 家裡沒有電，雷公來送電——他有好多電，可是電太多了：送給什麼，什麼就出包。笑點是「電太多」，每樣東西出包的方式都不一樣。
// 天黑了：一片黑，只看得到爸爸和楊捷睿的眼睛在眨（黑的畫面只有開頭 1.4 秒）；眼睛習慣了，看得到晚上藍藍的家：
//   爸爸按立燈的開關——喀、喀、喀，沒有電；窗外閃一下、轟隆，兩個人回頭看窗戶——窗戶上冒出一雙發亮的眼睛。
// 雷公飛來了：窗戶「砰」一聲打開，雷公帶著一身金光飛進來、降落、得意亮相，小閃電到處冒；他把鼓槌一轉，冒出一串小閃電煙火（W1）。
// 他把電給（全部都要；每一種通電的聲音不一樣）：他把鼓槌往前一伸（H 表 send），一道小閃電（prop:bolt）沿著一條電光飛過去——
//   機：楊捷睿的機器人（hero:bot）一通電就開機（blip 嗶嗶），跳起舞來、越跳越快、頭上冒煙，抱住雷公一起轉圈圈；
//     轉到當機（glitch）、一屁股坐下沒電了，雷公頭暈；機器人抖著跳回角落（回到 W1）。
//   車：玩具小車（hero:car）一通電就「咻」（whoosh／slide）在地上亂衝，大家像跳繩一樣一個一個跳起來；撞到機器人、掉頭、撞到立燈；
//     再衝回來把雷公鏟起來載走（H 表 ride），衝出畫面；從右邊衝回來緊急煞車，雷公被甩出去摔扁；小車頭暈、慢慢開回去（回到 W1）。
//   燈：天花板垂下一顆燈泡；一通電「叮」（clink）亮了，然後「變大、變大」（boing），大家遮眼、雷公摀耳朵——啵！（poof）
//     燈泡炸成一場星星雨，不見了，只剩一條電線晃呀晃（回到 W1）。
// 電太多了：楊捷睿跑過去摸雷公、爸爸搭著楊捷睿的肩——電一路傳過去，兩個人的頭髮炸成刺蝟頭（prop:hair-puff）；
//   互相指著對方笑，爸爸想把頭髮壓下去，「啵嗯」又彈起來更大；雷公不好意思地抓頭（H 表 oops）。頭髮消下去，大家站回去（W2）。
// 大家給他（有目標）：
//   心（對的）：楊捷睿掏出一張自己畫的愛心卡片送他——他抱著卡片（cuddle）、害羞到捧臉（shy）、身上冒小小的金光、背後的鼓自己咚咚響（show）；
//     小閃電輕輕飛出去，立燈、另一盞立燈、天花板的燈泡一個一個亮起來——原來他開心的時候電剛剛好；大家歡呼，楊捷睿抱他也不會被電（往下走）。
//   苦：爸爸拿一條苦瓜給他，他大口一咬——臉皺成一團、吐舌頭（bitter），全身冒電（crackle），像放掉的氣球一樣在家裡亂飛（blown），
//     苦瓜咻地飛出窗外；他撞到牆、扁扁地滑下來，爬起來還在苦、走回原位（回到 W2）。
//   木：楊捷睿給他一根木頭當新的鼓槌——敲下去只有「叩」一聲、沒有電，再敲還是「叩」；他氣到全身冒電，閃電打在木頭上，
//     木頭燒成一小截黑炭、冒煙，一吹就散了（回到 W2）。
// 晚上有光了：家裡暖暖的亮了，大家拍手；雷公越來越開心：拍手、跳舞、鼓發金光、身上的電越冒越多，燈跟著一閃一閃——他舉起鼓槌蓄力，爸爸比「等一下」。
// 回馬槍（他打了一個大雷）：轟！燈一盞一盞熄掉，整個家又黑了——只剩大家的眼睛眨呀眨，跟他不好意思的笑（黑的畫面只有最後 1.5 秒）。
// 通電的聲音：機器人 laser＋blip（嗶嗶）、小車 laser＋whoosh（咻）、燈泡 laser＋clink（叮）、卡片之後的燈 clink 一聲比一聲輕、
//   苦瓜 gulp→hic→crack＋deflate（漏氣亂飛）、木頭 tap（叩，沒電）→crack＋poof（燒焦）、回馬槍 crack＋rumble。
//
// 站位（接戲靠這幾個數字）：雷公 size 40（S）站在 TX（朝左，一身金光 GLOW）；爸爸 DX、楊捷睿 YX 在左邊（朝右看他）；
// 玩具小車 CX 在最左邊、機器人 BX 在最右邊（沒電時壓暗 OFF）；兩盞立燈 LLX、LRX；窗戶在左上。
// W1（等「他把電給＿」）、W2（等「大家給他＿」）站位一樣：W1 他 idle、W2 他 oops；窗戶開著、燈都是暗的、沒有燈泡。
// 心之後（lit、end）換成亮的家（BG_LIT），燈泡掛在 BULB。
type Fx = NonNullable<Clip['fx']>[number]
type Cam = NonNullable<Clip['camera']>[number]
type Cue = Clip['cues'][number]
type Light = NonNullable<Clip['lights']>[number]

/** 晚上沒有電的家：深藍灰的牆、深色木地板（靛藍色的雷公靠身上的金光跟描邊跳出來） */
const BG = { top: '#1C2F4E', bottom: '#2F4A70', floor: '#4E3D31', scenery: 'room' as const }
/** 有電了：暖黃的牆 */
const BG_LIT = { top: '#FFD98F', bottom: '#FFF0CF', floor: '#C49468', scenery: 'room' as const }
const gy = (size: number) => +(77 - 0.42 * size).toFixed(1)
const r1 = (n: number) => +n.toFixed(1)
const r2 = (n: number) => +n.toFixed(2)
/** 要畫出來 eff 那麼大的小東西，劇本要寫多大（引擎會把 34 以下的放大，castScale；float 的以中心放大） */
const sizeFor = (eff: number) => {
  let s = eff
  for (let i = 0; i < 40; i++) s = eff / castScale(s)
  return +s.toFixed(2)
}
/** 地上的角色被引擎放大以後，畫出來的中心（腳底不動） */
const effCenter = (size: number) => 77 - 0.461 * size * castScale(size)

// —— 雷公
const S = 40
const G = gy(S)
const TX = 94
/** 他身上一直發著金光（他自己就是電） */
const GLOW = 'drop-shadow(0 0 1.2px #FFF3A6) drop-shadow(0 0 3.2px rgba(255,208,0,0.85))'
const TH = (pose: string) => `hero:thunder/${pose}`
const th = (pose: string, more: Partial<Actor> = {}): Actor => ({ id: 'th', emoji: TH(pose), x: TX, y: G, size: S, tint: GLOW, ...more })
const ts = (at: number, pose: string): Move => ({ at, actor: 'th', do: 'swap', emoji: TH(pose) })
/** 雷公圖上 (u, v) 那一點在舞台上的位置（他站在 p；flip＝朝右） */
const onTh = (p: Vec, u: number, v: number, flip = false): Vec => ({ x: r1(p.x + (flip ? 0.5 - u : u - 0.5) * S), y: r1(p.y + (v - 0.5) * S) })
const HOME: Vec = { x: TX, y: G }
/** send 的鼓槌圓球頭（量過切好的圖） */
const tipOf = (p: Vec = HOME, flip = false) => onTh(p, 0.065, 0.604, flip)
/** 他身上冒小電光（等著的時候也一直在冒，畫面不會停） */
const crackle = (times: number[], p: Vec = HOME, scale = 0.7): Fx[] => times.map((at, i): Fx => ({
  at, kind: 'burst', x: r1(p.x + [-13, 12, -6, 14, -14, 8][i % 6]), y: r1(p.y + [-6, -12, 6, 2, -14, -3][i % 6]), emoji: '⚡', n: 3, scale, dur: 0.45,
}))

// —— 爸爸、楊捷睿（朝右看他）
const DS = 36
const DY = gy(DS)
const DX = 42
const YS = 24
const YY = gy(YS)
const YX = 62
const dad = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'dad', emoji: `hero:eric/${pose}`, x: DX, y: DY, size: DS, flip: true, ...more })
const yang = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'yang', emoji: `hero:yang/${pose}`, x: YX, y: YY, size: YS, flip: true, ...more })
const ds = (at: number, pose: string): Move => ({ at, actor: 'dad', do: 'swap', emoji: `hero:eric/${pose}` })
const ys = (at: number, pose: string): Move => ({ at, actor: 'yang', do: 'swap', emoji: `hero:yang/${pose}` })
/** 眼睛（在黑暗裡）：爸爸、楊捷睿的眼睛在畫出來的臉上 */
const DAD_EYES: Vec = { x: DX, y: r1(DY + (0.2 - 0.5) * DS) }
const YANG_EYES: Vec = { x: YX, y: r1(effCenter(YS) + (0.22 - 0.5) * YS * castScale(YS)) }

// —— 玩具小車、機器人（沒電的時候壓暗）
const OFF = 'brightness(0.6) saturate(0.55)'
/** 楊捷睿的玩具小車（prop:car-blue：圓圓的、車頂平的，雷公坐得上去；朝左，停著時 flip 朝右） */
const CS = 28
const CY = gy(CS)
const CX = 20
const car = (more: Partial<Actor> = {}): Actor => ({ id: 'car', emoji: 'prop:car-blue', x: CX, y: CY, size: CS, flip: true, tint: OFF, ...more })
const BS = 22
const BY = gy(BS)
const BX = 140
const bot = (pose = 'idle', more: Partial<Actor> = {}): Actor => ({ id: 'bot', emoji: `hero:bot/${pose}`, x: BX, y: BY, size: BS, tint: OFF, ...more })
const bs = (at: number, pose: string): Move => ({ at, actor: 'bot', do: 'swap', emoji: `hero:bot/${pose}` })

// —— 窗戶、立燈、燈泡
/** 背景自己畫的窗戶是白天的藍天：放一個藏起來的 🪟 讓它不畫，改用道具窗戶（壓暗一點像晚上） */
const NOWIN: Actor = { id: 'nowin', emoji: '🪟', x: -60, y: -60, size: 4, hidden: true, float: true }
const WIN: Vec = { x: 30, y: 26 }
const WS = 26
const WIN_TINT = 'brightness(0.55) saturate(0.7)'
const win = (open = true): Actor => ({ id: 'win', emoji: open ? 'prop:window-open' : 'prop:window', ...WIN, size: sizeFor(WS), float: true, tint: WIN_TINT })
const LS = 34
const LY = gy(LS)
const LLX = 20
const LRX = 120
const LAMP_OFF = 'brightness(0.5) saturate(0.4)'
const LAMP_ON = 'drop-shadow(0 0 2px #FFF2A8) drop-shadow(0 0 5px rgba(255,214,90,0.9))'
const lamp = (id: 'lampL' | 'lampR', on = false): Actor => ({ id, emoji: 'prop:lamp', x: id === 'lampL' ? LLX : LRX, y: LY, size: LS, tint: on ? LAMP_ON : LAMP_OFF })
/** 天花板垂下來的燈泡 */
const BULB: Vec = { x: 70, y: 30 }
const BUE = 20
const BULB_SIZE = sizeFor(BUE)
const bulb = (on = false, more: Partial<Actor> = {}): Actor => ({ id: 'bulb', emoji: on ? 'prop:bulb-on' : 'prop:bulb', ...BULB, size: BULB_SIZE, float: true, pivot: 'center', ...(on ? { tint: LAMP_ON } : {}), ...more })
/** 燈泡的電線：從燈泡頂上拉到天花板（燈泡放大時要另外接一段） */
const cord = (at: number, dur: number, top = r1(-0.42 * BUE)): Fx => ({ at, dur, kind: 'line', actor: 'bulb', dy: top, to: { x: BULB.x, y: -12 }, color: '#2B2B33', width: 0.8 })

// —— 小閃電（prop:bolt）：從鼓槌飛到東西身上，後面拖一條電光
const BOLT_SIZE = sizeFor(12)
const boltA = (id = 'bolt'): Actor => ({ id, emoji: 'prop:bolt', x: -40, y: -40, size: BOLT_SIZE, float: true, pivot: 'center', hidden: true, top: true })
/** 一道小閃電從 from 飛到 to（at 出發、dur 秒到）；trail：電光從誰（加 dx／dy）拉過來 */
const zapTo = (at: number, from: Vec, to: Vec, dur = 0.35, arc = 6, id = 'bolt', trail?: { actor: string; dx: number; dy: number }): { moves: Move[]; fx: Fx[] } => ({
  moves: [
    { at, actor: id, do: 'moveTo', to: from, dur: 0.01 },
    { at: r2(at + 0.01), actor: id, do: 'pop', dur: 0.1 },
    { at: r2(at + 0.02), actor: id, do: 'moveTo', to, dur, arc, ease: 'in' },
    { at: r2(at + 0.02), actor: id, do: 'spin', times: 1, dur, pivot: 'center' },
    { at: r2(at + dur + 0.02), actor: id, do: 'vanish', dur: 0.06 },
  ],
  fx: [
    { at, kind: 'burst', ...from, emoji: '✨', n: 4, scale: 0.45, dur: 0.35 },
    ...(trail ? [
      { at: r2(at + 0.02), dur: r2(dur + 0.08), kind: 'line', actor: trail.actor, dx: trail.dx, dy: trail.dy, target: id, color: '#FFE14D', width: 1.4 } as Fx,
      { at: r2(at + 0.02), dur: r2(dur + 0.08), kind: 'line', actor: trail.actor, dx: trail.dx, dy: trail.dy, target: id, color: '#FFFFFF', width: 0.5 } as Fx,
    ] : []),
    { at: r2(at + dur + 0.02), kind: 'burst', ...to, emoji: '⚡', n: 7, scale: 0.7, dur: 0.5 },
    { at: r2(at + dur + 0.02), kind: 'burst', ...to, emoji: '💥', n: 1, scale: 0.55, dur: 0.25 },
  ],
})
/** 鼓槌往前一伸送電：先舉槌蓄力（windup），at 伸出去（send）；回傳鼓槌頭的位置 */
const sendAt = (at: number, flip = false, p: Vec = HOME): { moves: Move[]; tip: Vec; trail: { actor: string; dx: number; dy: number } } => {
  const tip = tipOf(p, flip)
  return {
    moves: [
      ts(r2(at - 0.3), 'windup'),
      { at: r2(at - 0.28), actor: 'th', do: 'squash', amount: -0.1, dur: 0.26 },
      ts(at, 'send'),
      { at, actor: 'th', do: 'squash', amount: 0.12, dur: 0.2 },
    ],
    tip,
    trail: { actor: 'th', dx: r1(tip.x - p.x), dy: r1(tip.y - p.y) },
  }
}

// —— 黑暗裡的眼睛（top：畫在黑幕上面）
const EYE_E = 13
const EYE_SIZE = sizeFor(EYE_E)
/** 眼睛的圖（內容在 v 0.48～0.96）：內容中心落在 p */
const eyesAt = (id: string, p: Vec, more: Partial<Actor> = {}): Actor => ({ id, emoji: 'prop:eyes', x: p.x, y: r1(p.y - 0.22 * EYE_E), size: EYE_SIZE, float: true, top: true, ...more })
const blink = (id: string, times: number[]): Move[] => times.map((at): Move => ({ at, actor: id, do: 'squash', amount: 0.85, dur: 0.16 }))
/** 黑暗裡的雷公：只有眼睛、閃電眉毛、鳥嘴（prop:thunder-dark） */
const FACE_E = 13
const FACE: Vec = { x: TX - 2, y: r1(G - 0.1 * S) }
const faceA = (more: Partial<Actor> = {}): Actor => ({ id: 'face', emoji: 'prop:thunder-dark', ...FACE, size: sizeFor(FACE_E), float: true, top: true, tint: 'drop-shadow(0 0 2px rgba(255,214,0,0.9))', ...more })

// —— 頭髮炸開（prop:hair-puff，下緣的弧線中間在 v 0.75）
const HAIR_D = 20
const HAIR_Y = 14
const hairOn = (head: Vec, d: number): Vec => ({ x: r1(head.x), y: r1(head.y - 0.25 * d) })
/** 爸爸、楊捷睿的頭頂（弧線中間要貼的地方），站在 x */
const dadHead = (x: number): Vec => ({ x, y: r1(DY + (0.15 - 0.5) * DS) })
const yangHead = (x: number): Vec => ({ x, y: r1(effCenter(YS) + (0.13 - 0.5) * YS * castScale(YS)) })

// —— 鏡頭
const MID = { x: 80, y: 45 }
/** zoom 的 to 是不動的定點：要讓畫面中心落在 c、推到 z 倍，定點要放這裡 */
const aim = (c: Vec, z: number): Vec => ({ x: r1((z * c.x - MID.x) / (z - 1)), y: r1((z * c.y - MID.y) / (z - 1)) })
type Frame = { z: number; c: Vec }
const frame = (at: number, dur: number, f: Frame): Cam => ({ at, dur, do: 'zoom', amount: f.z, to: aim(f.c, f.z) })
/** 全家（開場、亮燈）：窗戶、兩盞立燈、三個人都在 */
const ROOM: Frame = { z: 1.2, c: { x: 76, y: 48 } }
/** W1／W2：爸爸、楊捷睿在左，他在右（他佔畫面高度六成） */
const W: Frame = { z: 1.45, c: { x: 76, y: 51 } }
const WIDE: Frame = { z: 1.12, c: { x: 80, y: 47 } }
const START = frame(-0.3, 0, W)

/** 布景（後 → 前）：藏起來的 🪟、窗戶、兩盞立燈 */
const SET = (open = true, lit = false): Actor[] => [NOWIN, win(open), lamp('lampL', lit), lamp('lampR', lit)]
/** W1／W2 的全部角色（後 → 前）：布景、燈泡、爸爸、楊捷睿、小車、雷公、機器人、小閃電 */
const WA = (thPose = 'idle', extra: Actor[] = []): Actor[] => [...SET(), bulb(false, { hidden: true }), dad(), yang(), car(), th(thPose), bot(), boltA(), ...extra]
/** 等著的時候：他身上一直冒小電光、偶爾跳一下 */
const idleCrackle = (t0: number, t1: number, step = 0.7): Fx[] => {
  const out: number[] = []
  for (let at = t0; at < t1 - 0.2; at = r2(at + step)) out.push(at)
  return crackle(out)
}
const thud = (at: number, p: Vec, amount = 1, scale = 0.8): { fx: Fx[]; camera: Cam[] } => ({
  fx: [{ at, kind: 'burst', ...p, emoji: '💥', n: 1, scale, dur: 0.3 }],
  camera: [{ at, dur: 0.3, do: 'shake', amount }],
})

/** 回到等著的樣子以後：三個人各做一個小動作撐到結尾（錯開，不會一起動） */
const tailBeats = (t: number): Move[] => [
  { at: t, actor: 'yang', do: 'hop', amount: 1.8, dur: 0.22 },
  { at: r2(t + 0.3), actor: 'dad', do: 'tilt', amount: 4, dur: 0.35 },
  { at: r2(t + 0.55), actor: 'th', do: 'hop', amount: 2, dur: 0.22 },
]

const scenes: Scenes = {
  // 天黑了，家裡沒有電了！——一片黑，只看得到爸爸和楊捷睿的眼睛眨呀眨、左看右看（1.4 秒）；眼睛習慣了，看得到晚上藍藍的家：
  // 爸爸伸手按立燈——喀、喀、喀，沒有亮，他抱胸斜眼；楊捷睿托著下巴想。窗外閃一下、轟隆一聲，兩個人跳起來回頭看窗戶——
  // 窗戶上冒出一雙發亮的眼睛和閃電眉毛（雷公在外面），楊捷睿指著窗戶
  dark: (() => {
    const DADL = 37
    const dEyes = { x: DADL, y: DAD_EYES.y }
    return scene({
      duration: 5.8,
      bg: BG,
      actors: [...SET(false), dad('idle', { flip: false }), yang('idle', { flip: false }), car(), bot(),
        eyesAt('eyesD', { x: DX, y: DAD_EYES.y }), eyesAt('eyesY', YANG_EYES), faceA({ x: WIN.x, y: r1(WIN.y + 1), hidden: true, size: sizeFor(11) })],
      moves: [
        // 黑漆漆：眼睛眨呀眨、左看右看
        { at: 0.2, actor: 'eyesD', do: 'moveTo', to: { x: DX + 1.5, y: r1(DAD_EYES.y - 0.22 * EYE_E) }, dur: 0.25 },
        { at: 0.75, actor: 'eyesD', do: 'moveTo', to: { x: DX - 1.5, y: r1(DAD_EYES.y - 0.22 * EYE_E) }, dur: 0.25 },
        { at: 0.35, actor: 'eyesY', do: 'moveTo', to: { x: YX - 1.5, y: r1(YANG_EYES.y - 0.22 * EYE_E) }, dur: 0.25 },
        { at: 0.85, actor: 'eyesY', do: 'moveTo', to: { x: YX + 1.2, y: r1(YANG_EYES.y - 0.22 * EYE_E) }, dur: 0.25 },
        ...blink('eyesD', [0.45, 1.0]),
        ...blink('eyesY', [0.6, 1.12]),
        { at: 1.08, actor: 'eyesD', do: 'vanish', dur: 0.12 },
        { at: 1.08, actor: 'eyesY', do: 'vanish', dur: 0.12 },
        // 爸爸按立燈：喀、喀、喀，沒有電
        ds(1.4, 'reach'),
        { at: 1.4, actor: 'dad', do: 'moveTo', to: { x: DADL, y: DY }, dur: 0.3 },
        ...[1.8, 2.15, 2.5].flatMap((at): Move[] => [
          { at, actor: 'dad', do: 'squash', amount: 0.06, dur: 0.15 },
          { at: r2(at + 0.03), actor: 'lampL', do: 'shake', amount: 0.4, dur: 0.15 },
        ]),
        ds(2.85, 'doubt'),
        { at: 2.9, actor: 'dad', do: 'tilt', amount: -5, dur: 0.4 },
        // 楊捷睿：看看四周，托下巴想
        ys(1.5, 'surprised'),
        { at: 1.55, actor: 'yang', do: 'tilt', amount: 6, dur: 0.35 },
        ys(2.3, 'ponder'),
        { at: 2.4, actor: 'yang', do: 'tilt', amount: -5, dur: 0.4 },
        // 窗外閃一下、轟隆：兩個人跳起來看窗戶
        { at: 3.35, actor: 'win', do: 'shake', amount: 0.5, dur: 0.35 },
        ds(3.45, 'surprised'),
        { at: 3.45, actor: 'dad', do: 'hop', amount: 3.5, dur: 0.3 },
        ys(3.5, 'surprised'),
        { at: 3.5, actor: 'yang', do: 'hop', amount: 4, dur: 0.3 },
        // 窗戶上冒出一雙發亮的眼睛
        { at: 4.15, actor: 'face', do: 'pop', dur: 0.25 },
        { at: 4.7, actor: 'face', do: 'squash', amount: 0.8, dur: 0.16 },
        { at: 5.0, actor: 'face', do: 'tilt', amount: 8, dur: 0.4 },
        { at: 5.45, actor: 'face', do: 'squash', amount: 0.8, dur: 0.16 },
        ys(4.45, 'point'),
        { at: 4.45, actor: 'yang', do: 'hop', amount: 2.5, dur: 0.25 },
        ds(4.6, 'listen'),
        { at: 4.65, actor: 'dad', do: 'tilt', amount: -6, dur: 0.5 },
        { at: 5.3, actor: 'yang', do: 'hop', amount: 2, dur: 0.22 },
      ],
      fx: [
        { at: 2.95, kind: 'pop', actor: 'dad', emoji: '❓', dur: 0.7 },
        { at: 3.3, kind: 'burst', x: WIN.x, y: WIN.y, emoji: '⚡', n: 5, scale: 0.7, dur: 0.45 },
        { at: 3.5, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.6 },
        { at: 4.15, kind: 'burst', x: WIN.x, y: WIN.y, emoji: '✨', n: 5, scale: 0.5, dur: 0.5 },
        { at: 4.9, kind: 'burst', x: WIN.x + 6, y: WIN.y - 4, emoji: '⚡', n: 3, scale: 0.4, dur: 0.4 },
      ],
      camera: [frame(-0.3, 0, { z: 1.6, c: { x: 48, y: 54 } }), frame(3.4, 0.7, { z: 1.35, c: { x: 48, y: 46 } })],
      lights: [{ at: 0, dur: 0, level: 1 }, { at: 1.05, dur: 0.35, level: 0 }, { at: 3.3, dur: 0.05, level: -0.25 }, { at: 3.35, dur: 0.25, level: 0 }],
      cues: [
        { at: 0.3, say: '天黑了，家裡沒有電了！' },
        { at: 1.8, sfx: 'tap' },
        { at: 2.15, sfx: 'tap' },
        { at: 2.5, sfx: 'tap' },
        { at: 3.3, sfx: 'rumble' },
        { at: 4.15, sfx: 'blip' },
        { at: 4.5, sfx: 'boing' },
      ],
    })
  })(),

  // 雷公飛來了！他有好多電！——窗戶砰一聲被撞開，雷公帶著一身金光、拖著小閃電從窗戶飛進來（越飛越近、越來越大），降落、得意亮相；
  // 爸爸和楊捷睿嚇一跳、轉身看他、開心起來；他把鼓槌一伸，冒出一串小閃電煙火；最後站好、身上一直冒小電光（W1）
  come: (() => {
    const DADL = 37
    const from = { x: WIN.x + 2, y: WIN.y + 2 }
    return scene({
      duration: 5.6,
      bg: BG,
      actors: [...SET(false), bulb(false, { hidden: true }), dad('listen', { x: DADL, flip: false }), yang('point', { flip: false }), car(),
        th('fly', { ...from, hidden: true, flip: true }), bot(), boltA(), faceA({ x: WIN.x, y: r1(WIN.y + 1), size: sizeFor(11) })],
      moves: [
        // 砰！窗戶打開
        { at: 0.2, actor: 'face', do: 'vanish', dur: 0.08 },
        { at: 0.22, actor: 'win', do: 'swap', emoji: 'prop:window-open' },
        { at: 0.22, actor: 'win', do: 'shake', amount: 0.8, dur: 0.3 },
        // 雷公飛進來：從窗戶那麼小，飛到前面變大
        { at: 0.22, actor: 'th', do: 'pop', dur: 0.12 },
        { at: 0.221, actor: 'th', do: 'scaleTo', amount: 0.45, dur: 0.01 },
        { at: 0.3, actor: 'th', do: 'moveTo', to: { x: 100, y: 40 }, dur: 0.75, ease: 'out', arc: 2 },
        { at: 0.3, actor: 'th', do: 'scaleTo', amount: r2(1 / 0.45), dur: 0.75, ease: 'out' },
        { at: 1.05, actor: 'th', do: 'moveTo', to: HOME, dur: 0.22, ease: 'in' },
        { at: 1.05, actor: 'th', do: 'flip' }, // 從左邊的窗戶往右飛進來，落地才轉身看他們
        ts(1.27, 'show'),
        { at: 1.35, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        // 嚇一跳、轉身看他
        ds(0.3, 'surprised'),
        { at: 0.3, actor: 'dad', do: 'hop', amount: 4, dur: 0.3 },
        ys(0.3, 'surprised'),
        { at: 0.32, actor: 'yang', do: 'hop', amount: 4.5, dur: 0.3 },
        { at: 0.95, actor: 'dad', do: 'flip' },
        { at: 1.0, actor: 'yang', do: 'flip' },
        { at: 1.05, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.3 },
        ys(1.65, 'happy'),
        { at: 1.65, actor: 'yang', do: 'hop', amount: 4, dur: 0.3 },
        ds(1.8, 'laugh'),
        // 鼓槌一伸：一串小閃電煙火
        ts(2.45, 'windup'),
        { at: 2.47, actor: 'th', do: 'squash', amount: -0.1, dur: 0.3 },
        ts(2.8, 'send'),
        { at: 2.8, actor: 'th', do: 'squash', amount: 0.12, dur: 0.2 },
        ys(2.95, 'happy'),
        { at: 2.95, actor: 'yang', do: 'hop', amount: 5, dur: 0.32 },
        ds(3.05, 'giggle'),
        ts(3.6, 'smug'),
        { at: 3.65, actor: 'th', do: 'tilt', amount: 5, dur: 0.4 },
        // 站好（W1）
        ts(4.35, 'idle'),
        ys(4.45, 'idle'),
        ds(4.55, 'idle'),
        ...tailBeats(4.75),
      ],
      fx: [
        { at: 0.22, kind: 'burst', x: WIN.x, y: WIN.y, emoji: '💥', n: 1, scale: 0.7, dur: 0.3 },
        { at: 0.45, kind: 'burst', x: 52, y: 30, emoji: 'prop:bolt', n: 4, scale: 0.6, dur: 0.45 },
        { at: 0.75, kind: 'burst', x: 80, y: 32, emoji: 'prop:bolt', n: 4, scale: 0.7, dur: 0.45 },
        { at: 0.35, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.5 },
        { at: 1.3, kind: 'puff', x: TX, y: 77, dur: 0.45 },
        { at: 1.35, kind: 'burst', actor: 'th', emoji: '✨', n: 8, dy: -6, dur: 0.7 },
        ...crackle([1.5, 1.9, 2.2]),
        { at: 2.85, kind: 'burst', ...tipOf(), emoji: 'prop:bolt', n: 6, scale: 0.75, dur: 0.6 },
        { at: 3.0, kind: 'burst', x: r1(tipOf().x - 4), y: r1(tipOf().y - 10), emoji: '✨', n: 6, scale: 0.6, dur: 0.6 },
        { at: 3.05, kind: 'burst', x: 46, y: 40, emoji: '🎵', n: 3, scale: 0.7, dur: 0.6 },
        ...idleCrackle(3.7, 5.6),
      ],
      camera: [frame(-0.3, 0, { z: 1.35, c: { x: 48, y: 46 } }), frame(0.35, 1.0, W), { at: 1.27, dur: 0.25, do: 'shake', amount: 0.6 }],
      cues: [
        { at: 0.22, sfx: 'bonk' },
        { at: 0.3, sfx: 'whoosh' },
        { at: 1.27, sfx: 'plop' },
        { at: 1.35, say: '雷公飛來了！他有好多電！' },
        { at: 1.7, sfx: 'cheer' },
        { at: 2.8, sfx: 'laser' },
        { at: 3.0, sfx: 'clink' },
      ],
    })
  })(),

  // 是機器人！他跳跳跳！——他轉身把鼓槌往右一伸，小閃電飛過去打在角落的機器人身上——嗶！開機了，跳起舞來、越跳越快、頭上冒煙；
  // 雷公也跟著跳；機器人抱住雷公一起轉圈圈，越轉越快——當機了（glitch），一屁股坐下沒電了，雷公轉到頭暈坐地；
  // 機器人抖著跳回角落，雷公不好意思地抓頭、轉回來站好（回到 W1）
  'give:機': (() => {
    const BOTF: Frame = { z: 1.6, c: { x: 98, y: 52 } }
    const send = sendAt(0.4, true)
    const head: Vec = { x: BX - 2, y: 56 }
    const zap = zapTo(0.45, send.tip, head, 0.35, 8, 'bolt', send.trail)
    const BOT_ON = 'drop-shadow(0 0 2.5px rgba(110,235,255,0.95))'
    const slow = [1.25, 1.55, 1.85]
    const slowX = [134, 128, 123]
    const fast = [2.1, 2.3, 2.5, 2.7]
    const fastX = [122, 120, 119, 118]
    const turns = [2.95, 3.33, 3.65, 3.93]
    const turnDur = [0.36, 0.3, 0.26, 0.22]
    return scene({
      duration: 7.1,
      bg: BG,
      actors: WA('idle'),
      moves: [
        { at: 0.05, actor: 'th', do: 'flip' },
        ...send.moves,
        ...zap.moves,
        // 嗶！開機
        { at: 0.82, actor: 'bot', do: 'tint', filter: BOT_ON },
        bs(0.82, 'surprised'),
        { at: 0.82, actor: 'bot', do: 'hop', amount: 5, dur: 0.3 },
        { at: 0.82, actor: 'bot', do: 'flash', dur: 0.5 },
        bs(1.12, 'happy'),
        // 跳舞：越跳越快、往雷公那邊靠
        ...slow.flatMap((at, i): Move[] => [
          { at, actor: 'bot', do: 'hop', amount: 4, dur: 0.26 },
          { at, actor: 'bot', do: 'tilt', amount: i % 2 ? -12 : 12, dur: 0.26 },
          { at, actor: 'bot', do: 'moveTo', to: { x: slowX[i], y: BY }, dur: 0.26 },
        ]),
        bs(2.1, 'laugh'),
        ...fast.flatMap((at, i): Move[] => [
          { at, actor: 'bot', do: 'hop', amount: 3.5, dur: 0.17 },
          { at, actor: 'bot', do: 'tilt', amount: i % 2 ? -18 : 18, dur: 0.17 },
          { at, actor: 'bot', do: 'moveTo', to: { x: fastX[i], y: BY }, dur: 0.17 },
        ]),
        // 雷公也跟著跳
        ts(1.0, 'surprised'),
        { at: 1.0, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        ts(1.6, 'dance'),
        ...[1.6, 1.95, 2.3, 2.6].map((at, i): Move => ({ at, actor: 'th', do: 'hop', amount: 3, dur: 0.26 })),
        ...[1.6, 1.95, 2.3, 2.6].map((at, i): Move => ({ at, actor: 'th', do: 'tilt', amount: i % 2 ? 8 : -8, dur: 0.26 })),
        // 抱住雷公一起轉圈圈：兩個一直交換位置、翻面，越轉越快
        ts(2.92, 'surprised'),
        bs(2.92, 'hug'),
        ...turns.flatMap((at, i): Move[] => [
          { at, actor: 'th', do: 'moveTo', to: { x: i % 2 ? TX : 118, y: G }, dur: turnDur[i], arc: 10, ease: 'linear' },
          { at, actor: 'bot', do: 'moveTo', to: { x: i % 2 ? 118 : TX, y: BY }, dur: turnDur[i], arc: 1, ease: 'linear' },
          { at: r2(at + turnDur[i] / 2), actor: 'th', do: 'flip' },
          { at: r2(at + turnDur[i] / 2), actor: 'bot', do: 'flip' },
        ]),
        // 當機了：冒煙、發抖、坐下沒電
        bs(4.22, 'glitch'),
        { at: 4.22, actor: 'bot', do: 'shake', amount: 1, dur: 0.6 },
        { at: 4.85, actor: 'bot', do: 'tint', filter: OFF },
        bs(4.85, 'dizzy'),
        ts(4.22, 'dizzy'),
        // 機器人抖著跳回角落
        bs(5.3, 'idle'),
        ...[5.35, 5.6, 5.85].flatMap((at, i): Move[] => [
          { at, actor: 'bot', do: 'moveTo', to: { x: [124, 132, BX][i], y: BY }, dur: 0.22 },
          { at, actor: 'bot', do: 'hop', amount: 2.5, dur: 0.22 },
          { at, actor: 'bot', do: 'tilt', amount: i % 2 ? 6 : -6, dur: 0.22 },
        ]),
        // 雷公不好意思，轉回來站好
        ts(5.4, 'oops'),
        { at: 5.45, actor: 'th', do: 'tilt', amount: -5, dur: 0.4 },
        { at: 6.15, actor: 'th', do: 'flip' },
        ts(6.2, 'idle'),
        // 爸爸、楊捷睿
        ys(1.15, 'surprised'),
        ys(1.6, 'happy'),
        { at: 1.6, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        { at: 2.0, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        ds(1.3, 'surprised'),
        ds(2.5, 'giggle'),
        ys(4.35, 'laugh'),
        ds(4.45, 'laugh'),
        ys(6.1, 'idle'),
        ds(6.2, 'idle'),
        ...tailBeats(6.4),
      ],
      fx: [
        ...zap.fx,
        { at: 0.85, kind: 'burst', ...head, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        ...[1.3, 1.9, 2.4].map((at): Fx => ({ at, kind: 'burst', x: 128, y: 48, emoji: '🎵', n: 2, scale: 0.6, dur: 0.5 })),
        { at: 2.5, kind: 'burst', actor: 'bot', emoji: 'prop:smoke', n: 1, scale: 0.4, dur: 0.45 },
        { at: 2.75, kind: 'burst', actor: 'bot', emoji: 'prop:smoke', n: 1, scale: 0.5, dur: 0.45 },
        ...[3.0, 3.4, 3.75].map((at): Fx => ({ at, kind: 'burst', x: 105, y: 56, emoji: '⚡', n: 5, scale: 0.55, dur: 0.4 })),
        { at: 4.22, kind: 'burst', actor: 'bot', emoji: 'prop:smoke', n: 1, scale: 0.7, dur: 0.6 },
        { at: 4.25, kind: 'pop', actor: 'bot', emoji: '❓', dur: 0.6 },
        { at: 4.3, kind: 'dizzy', actor: 'th', dy: 4, dur: 1.1 },
        { at: 4.9, kind: 'burst', actor: 'bot', emoji: 'prop:smoke', n: 1, scale: 0.4, dur: 0.5 },
        { at: 5.45, kind: 'sweat', actor: 'th', dur: 0.8 },
        ...idleCrackle(6.3, 7.1),
      ],
      camera: [START, frame(0.05, 0.4, BOTF), { at: 0.82, dur: 0.25, do: 'shake', amount: 0.5 }, frame(6.1, 0.6, W)],
      cues: [
        { at: 0.1, sfx: 'whoosh' },
        { at: 0.45, sfx: 'laser' },
        { at: 0.82, sfx: 'blip' },
        { at: 1.12, say: '是機器人！他跳跳跳！' },
        ...slow.map((at): Cue => ({ at, sfx: 'blip' })),
        { at: 2.3, sfx: 'blip' },
        { at: 2.7, sfx: 'blip' },
        { at: 2.95, sfx: 'whoosh' },
        { at: 3.65, sfx: 'whoosh' },
        { at: 4.22, sfx: 'crack' },
        { at: 4.85, sfx: 'deflate' },
        { at: 5.35, sfx: 'tap' },
        { at: 5.6, sfx: 'tap' },
        { at: 5.85, sfx: 'tap' },
      ],
    })
  })(),
  // 是小車！小車跑太快了！——他把鼓槌往左一伸，小閃電飛過大家的頭，打在角落的玩具小車上——小車醒了、轟轟催油門，
  // 「咻」地沿著地板衝過去，大家像跳繩一樣一個一個跳起來；撞到機器人、掉頭衝回來（大家又跳）、撞到立燈；
  // 再衝一次把雷公鏟起來、倒著載走衝出畫面；從右邊衝回來緊急煞車，雷公被甩出去摔扁；小車頭暈、沒電了，一頓一頓開回角落（回到 W1）
  'give:車': (() => {
    const CARF: Frame = { z: 1.5, c: { x: 53, y: 52 } }
    const CHASE: Frame = { z: 1.22, c: { x: 80, y: 50 } }
    const send = sendAt(0.35)
    const carTop: Vec = { x: CX, y: 60 }
    const zap = zapTo(0.4, send.tip, carTop, 0.4, 14, 'bolt', send.trail)
    const CAR_ON = 'drop-shadow(0 0 2.5px rgba(255,226,80,0.95))'
    /** 坐在小車上：屁股在車頂（車頂在 car-blue 的 v 0.36；ride 的屁股約在圖的 v 0.8） */
    const RIDE_DY = r1(effCenter(CS) + (0.36 - 0.5) * CS * castScale(CS) - 0.3 * S - CY)
    const ride = (x: number): Vec => ({ x: r1(x + 1), y: r1(CY + RIDE_DY) })
    const carTo = (at: number, x: number, dur: number, ease: Move['ease'] = 'linear'): Move => ({ at, actor: 'car', do: 'moveTo', to: { x, y: CY }, dur, ease })
    return scene({
      duration: 7.0,
      bg: BG,
      actors: WA('idle'),
      moves: [
        ...send.moves,
        ...zap.moves,
        // 小車醒了：催油門
        { at: 0.82, actor: 'car', do: 'tint', filter: CAR_ON },
        { at: 0.82, actor: 'car', do: 'hop', amount: 4, dur: 0.25 },
        { at: 0.82, actor: 'car', do: 'flash', dur: 0.5 },
        { at: 1.05, actor: 'car', do: 'shake', amount: 0.6, dur: 0.2 },
        { at: 1.05, actor: 'car', do: 'tilt', amount: 6, dur: 0.2 },
        ts(0.9, 'surprised'),
        // 第一趟：往右衝，大家一個一個跳起來
        carTo(1.25, 117, 0.3),
        { at: 1.22, actor: 'dad', do: 'hop', amount: 6, dur: 0.26 },
        { at: 1.28, actor: 'yang', do: 'hop', amount: 6.5, dur: 0.26 },
        { at: 1.36, actor: 'th', do: 'hop', amount: 7, dur: 0.28 },
        ds(1.22, 'surprised'),
        ys(1.27, 'surprised'),
        // 撞到機器人，掉頭
        { at: 1.55, actor: 'bot', do: 'shake', amount: 0.8, dur: 0.3 },
        { at: 1.55, actor: 'bot', do: 'tilt', amount: 10, dur: 0.35 },
        carTo(1.55, 110, 0.12, 'out'),
        { at: 1.74, actor: 'car', do: 'flip' },
        // 第二趟：往左衝
        carTo(1.85, 19, 0.32),
        { at: 1.84, actor: 'th', do: 'hop', amount: 7, dur: 0.28 },
        { at: 1.95, actor: 'yang', do: 'hop', amount: 6.5, dur: 0.26 },
        { at: 2.02, actor: 'dad', do: 'hop', amount: 6, dur: 0.26 },
        // 撞到立燈
        { at: 2.17, actor: 'lampL', do: 'tilt', amount: -12, dur: 0.4 },
        carTo(2.17, 23, 0.12, 'out'),
        { at: 2.32, actor: 'car', do: 'flip' },
        // 第三趟：鏟起雷公、倒著載走
        carTo(2.42, 92, 0.26, 'in'),
        { at: 2.45, actor: 'yang', do: 'hop', amount: 6, dur: 0.26 },
        { at: 2.4, actor: 'dad', do: 'hop', amount: 5, dur: 0.24 },
        ts(2.66, 'ride'),
        { at: 2.66, actor: 'th', do: 'moveTo', to: ride(92), dur: 0.08 },
        carTo(2.76, 210, 0.4, 'in'),
        { at: 2.76, actor: 'th', do: 'moveTo', to: ride(210), dur: 0.4, ease: 'in' },
        // 從右邊衝回來，緊急煞車
        { at: 3.3, actor: 'car', do: 'flip' },
        carTo(3.55, 124, 0.4, 'out'),
        { at: 3.55, actor: 'th', do: 'moveTo', to: ride(124), dur: 0.4, ease: 'out' },
        { at: 3.93, actor: 'car', do: 'squash', amount: 0.2, dur: 0.2 },
        { at: 3.93, actor: 'car', do: 'tilt', amount: -10, dur: 0.25 },
        // 雷公被甩出去、摔扁
        ts(3.95, 'blown'),
        { at: 3.95, actor: 'th', do: 'moveTo', to: HOME, dur: 0.32, arc: 10, ease: 'in' },
        { at: 3.95, actor: 'th', do: 'spin', times: 1, dur: 0.3, pivot: 'center' },
        ts(4.27, 'flat'),
        { at: 4.27, actor: 'th', do: 'squash', amount: 0.25, dur: 0.25 },
        // 小車頭暈、沒電了，一頓一頓開回角落
        { at: 4.45, actor: 'car', do: 'tint', filter: OFF },
        carTo(4.8, 100, 0.3, 'out'),
        { at: 4.8, actor: 'car', do: 'hop', amount: 1.5, dur: 0.3 },
        carTo(5.2, 62, 0.3, 'out'),
        { at: 5.2, actor: 'car', do: 'hop', amount: 1.5, dur: 0.3 },
        carTo(5.6, CX, 0.35, 'out'),
        { at: 5.6, actor: 'car', do: 'hop', amount: 1.5, dur: 0.35 },
        { at: 6.0, actor: 'car', do: 'flip' },
        { at: 5.25, actor: 'yang', do: 'hop', amount: 3, dur: 0.22 },
        { at: 5.7, actor: 'dad', do: 'hop', amount: 3, dur: 0.22 },
        // 雷公爬起來
        ts(4.85, 'dizzy'),
        ts(5.65, 'oops'),
        ts(6.3, 'idle'),
        // 爸爸、楊捷睿
        ys(2.8, 'surprised'),
        ds(2.85, 'surprised'),
        ys(4.35, 'laugh'),
        ds(4.4, 'laugh'),
        ys(6.2, 'idle'),
        ds(6.3, 'idle'),
        ...tailBeats(6.4),
      ],
      fx: [
        ...zap.fx,
        { at: 0.85, kind: 'burst', actor: 'car', emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 0.9, kind: 'pop', actor: 'car', emoji: '❗', dur: 0.5 },
        { at: 1.05, kind: 'burst', x: 4, y: 72, emoji: '💨', n: 3, scale: 0.7, dur: 0.4 },
        { at: 1.55, kind: 'burst', x: 132, y: 64, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.17, kind: 'burst', x: 12, y: 64, emoji: '💥', n: 1, scale: 0.6, dur: 0.3 },
        { at: 2.7, kind: 'pop', actor: 'th', emoji: '😱', dur: 0.5 },
        { at: 3.93, kind: 'puff', x: 124, y: 77, dur: 0.45 },
        ...thud(4.27, { x: TX - 4, y: 70 }, 1.0, 0.8).fx,
        { at: 4.3, kind: 'dizzy', actor: 'car', dur: 1.0 },
        { at: 4.45, kind: 'burst', actor: 'car', emoji: 'prop:smoke', n: 1, scale: 0.45, dur: 0.5 },
        { at: 4.9, kind: 'dizzy', actor: 'th', dy: 4, dur: 0.9 },
        { at: 5.7, kind: 'sweat', actor: 'th', dur: 0.8 },
        ...idleCrackle(6.3, 7.0),
      ],
      camera: [START, frame(0.05, 0.4, CARF), frame(1.15, 0.3, CHASE), { at: 1.55, dur: 0.25, do: 'shake', amount: 0.6 }, { at: 2.17, dur: 0.25, do: 'shake', amount: 0.6 },
        ...thud(4.27, HOME, 1.0).camera, frame(6.0, 0.6, W)],
      cues: [
        { at: 0.05, sfx: 'whoosh' },
        { at: 0.4, sfx: 'laser' },
        { at: 0.82, sfx: 'blip' },
        { at: 1.1, say: '是小車！小車跑太快了！' },
        { at: 1.25, sfx: 'whoosh' },
        { at: 1.55, sfx: 'bonk' },
        { at: 1.85, sfx: 'whoosh' },
        { at: 2.17, sfx: 'bonk' },
        { at: 2.76, sfx: 'whoosh' },
        { at: 3.55, sfx: 'whoosh' },
        { at: 3.9, sfx: 'slide' },
        { at: 4.27, sfx: 'bonk' },
        { at: 4.45, sfx: 'deflate' },
        { at: 4.8, sfx: 'tap' },
        { at: 5.2, sfx: 'tap' },
        { at: 5.6, sfx: 'tap' },
      ],
    })
  })(),

  // 是燈！燈變大，變大，不見了！——天花板垂下一顆燈泡；他指著它、把鼓槌一伸，小閃電飛上去——叮，亮了！
  // 然後燈泡「變大」「變大」，越來越亮、一直發抖，大家遮著眼睛縮起來、雷公摀住耳朵——啵！燈泡炸成一場星星雨，不見了，
  // 只剩一條電線晃呀晃；楊捷睿以為是煙火、開心地跳，雷公不好意思地抓頭（回到 W1）
  'give:燈': (() => {
    const LAMPF: Frame = { z: 1.45, c: { x: 76, y: 47 } }
    const send = sendAt(0.95)
    const under: Vec = { x: BULB.x, y: r1(BULB.y + 0.4 * BUE) }
    const zap = zapTo(1.0, send.tip, under, 0.28, 2, 'bolt', send.trail)
    const k1 = 1.4
    const k2 = 1.4
    const POP = 3.35
    return scene({
      duration: 6.4,
      bg: BG,
      actors: WA('idle'),
      moves: [
        // 燈泡垂下來
        { at: 0.05, actor: 'bulb', do: 'enter', from: { x: BULB.x, y: -14 }, dur: 0.45, ease: 'back' },
        ts(0.2, 'surprised'),
        ts(0.5, 'point'),
        { at: 0.5, actor: 'th', do: 'hop', amount: 2.5, dur: 0.25 },
        ...send.moves,
        ...zap.moves,
        // 叮，亮了
        { at: 1.3, actor: 'bulb', do: 'swap', emoji: 'prop:bulb-on' },
        { at: 1.3, actor: 'bulb', do: 'tint', filter: LAMP_ON },
        { at: 1.3, actor: 'bulb', do: 'flash', dur: 0.4 },
        ts(1.4, 'happy'),
        // 變大！
        { at: 1.85, actor: 'bulb', do: 'scaleTo', amount: k1, dur: 0.3, ease: 'back' },
        { at: 1.85, actor: 'bulb', do: 'moveTo', to: { x: BULB.x, y: r1(BULB.y + 0.5 * BUE * (k1 - 1)) }, dur: 0.3, ease: 'back' },
        { at: 1.85, actor: 'bulb', do: 'tint', filter: 'brightness(1.15) drop-shadow(0 0 3px #FFF2A8) drop-shadow(0 0 7px rgba(255,214,90,0.95))' },
        ys(1.9, 'surprised'),
        ds(1.95, 'surprised'),
        ts(2.0, 'surprised'),
        // 再變大！
        { at: 2.6, actor: 'bulb', do: 'scaleTo', amount: k2, dur: 0.3, ease: 'back' },
        { at: 2.6, actor: 'bulb', do: 'moveTo', to: { x: BULB.x, y: r1(BULB.y + 0.5 * BUE * (k1 * k2 - 1)) }, dur: 0.3, ease: 'back' },
        { at: 2.6, actor: 'bulb', do: 'tint', filter: 'brightness(1.3) drop-shadow(0 0 4px #FFF6C0) drop-shadow(0 0 10px rgba(255,220,90,1))' },
        { at: 2.95, actor: 'bulb', do: 'shake', amount: 0.6, dur: 0.2 },
        { at: 3.15, actor: 'bulb', do: 'shake', amount: 1.2, dur: 0.2 },
        ts(2.65, 'huh'),
        ts(3.0, 'cover'),
        { at: 3.0, actor: 'th', do: 'shake', amount: 0.4, dur: 0.35 },
        ys(3.0, 'duck'),
        ds(3.05, 'duck'),
        // 啵！不見了，只剩電線晃呀晃（看不見的燈泡帶著電線的尾巴晃）
        { at: POP, actor: 'bulb', do: 'vanish', dur: 0.08 },
        { at: r2(POP + 0.1), actor: 'bulb', do: 'moveTo', to: { x: BULB.x - 4, y: 14 }, dur: 0.3 },
        { at: r2(POP + 0.4), actor: 'bulb', do: 'moveTo', to: { x: BULB.x + 3, y: 14 }, dur: 0.35 },
        { at: r2(POP + 0.75), actor: 'bulb', do: 'moveTo', to: { x: BULB.x - 2, y: 14 }, dur: 0.35 },
        { at: r2(POP + 1.1), actor: 'bulb', do: 'moveTo', to: { x: BULB.x, y: 14 }, dur: 0.35 },
        // 星星雨：楊捷睿以為是煙火
        ts(3.75, 'huh'),
        ys(3.7, 'happy'),
        { at: 3.7, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        { at: 4.1, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        ds(3.8, 'surprised'),
        ds(4.3, 'giggle'),
        ys(4.6, 'laugh'),
        ts(4.45, 'oops'),
        { at: 4.5, actor: 'th', do: 'tilt', amount: -5, dur: 0.4 },
        ts(5.35, 'idle'),
        ys(5.3, 'idle'),
        ds(5.4, 'idle'),
        ...tailBeats(5.75),
      ],
      fx: [
        cord(0.05, r2(1.85 - 0.05)),
        cord(1.85, 0.75, r1(-0.42 * BUE * k1)),
        cord(2.6, r2(POP - 2.6), r1(-0.42 * BUE * k1 * k2)),
        { at: POP, dur: 1.6, kind: 'line', actor: 'bulb', dy: 0, to: { x: BULB.x, y: -12 }, color: '#2B2B33', width: 0.8 },
        ...zap.fx,
        { at: 1.3, kind: 'burst', ...BULB, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 1.85, kind: 'burst', x: BULB.x, y: 34, emoji: '✨', n: 8, scale: 0.7, dur: 0.5 },
        { at: 2.6, kind: 'burst', x: BULB.x, y: 38, emoji: '✨', n: 10, scale: 0.8, dur: 0.5 },
        { at: 2.7, kind: 'sweat', actor: 'th', dur: 0.7 },
        // 啵！
        { at: POP, kind: 'burst', x: BULB.x, y: 38, emoji: '⭐', n: 10, scale: 1.1, dur: 0.7 },
        { at: POP, kind: 'burst', x: BULB.x, y: 38, emoji: '🌟', n: 6, scale: 0.8, dur: 0.6 },
        { at: POP, kind: 'burst', x: BULB.x, y: 38, emoji: 'prop:smoke', n: 1, scale: 1.0, dur: 0.45 },
        { at: r2(POP + 0.25), kind: 'rain', x: 64, y: 30, emoji: '⭐', n: 7, dur: 1.3 },
        { at: r2(POP + 0.35), kind: 'rain', x: 92, y: 30, emoji: '🌟', n: 6, dur: 1.3 },
        { at: r2(POP + 0.6), kind: 'rain', x: 48, y: 34, emoji: '⭐', n: 5, dur: 1.2 },
        { at: 4.5, kind: 'sweat', actor: 'th', dur: 0.8 },
        ...idleCrackle(5.5, 6.4),
      ],
      camera: [START, frame(0.05, 0.35, LAMPF), { at: POP, dur: 0.35, do: 'shake', amount: 1.1 }, frame(5.0, 0.6, W)],
      lights: [{ at: POP, dur: 0.04, level: -0.4 }, { at: r2(POP + 0.04), dur: 0.3, level: 0 }],
      cues: [
        { at: 0.05, sfx: 'slide' },
        { at: 1.0, sfx: 'laser' },
        { at: 1.1, say: '是燈！燈變大，變大，不見了！' },
        { at: 1.3, sfx: 'clink' },
        { at: 1.85, sfx: 'boing' },
        { at: 2.6, sfx: 'boing' },
        { at: POP, sfx: 'poof' },
        { at: r2(POP + 0.05), sfx: 'crack' },
        { at: 3.9, sfx: 'clink' },
        { at: 4.3, sfx: 'clink' },
      ],
    })
  })(),

  // 電太多了！頭髮飛起來了！——楊捷睿跑過去摸雷公、爸爸搭著楊捷睿——電一路傳過去：雷公全身冒電（crackle），
  // 兩個人跳起來，頭髮炸成刺蝟頭；互相看、指著對方大笑；爸爸用手把頭髮壓下去——「啵嗯」彈起來更大；
  // 頭髮慢慢消下去，大家站回去，雷公不好意思地抓頭（W2）
  mess: (() => {
    const YM = 70
    const DM = 54
    const HY = 15
    const HD = 20
    const hy = hairOn(yangHead(YM), HY)
    const hd = hairOn(dadHead(DM), HD)
    const MESSF: Frame = { z: 1.6, c: { x: 74, y: 52 } }
    /** 人跳一下，頭上的頭髮一起跳 */
    const hopWith = (at: number, who: 'yang' | 'dad', amount: number, dur = 0.28): Move[] => [
      { at, actor: who, do: 'hop', amount, dur },
      { at, actor: who === 'yang' ? 'hairY' : 'hairD', do: 'hop', amount, dur },
    ]
    return scene({
      duration: 6.6,
      bg: BG,
      actors: WA('idle', [
        { id: 'hairD', emoji: 'prop:hair-puff', ...hd, size: sizeFor(HD), float: true, hidden: true },
        { id: 'hairY', emoji: 'prop:hair-puff', ...hy, size: sizeFor(HY), float: true, hidden: true },
      ]),
      moves: [
        // 雷公好得意
        ts(0.1, 'show'),
        { at: 0.1, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        // 楊捷睿跑過去摸他、爸爸搭著楊捷睿的肩
        ys(0.3, 'happy'),
        { at: 0.4, actor: 'yang', do: 'moveTo', to: { x: YM, y: YY }, dur: 0.4 },
        ys(0.8, 'reach'),
        { at: 0.5, actor: 'dad', do: 'moveTo', to: { x: DM, y: DY }, dur: 0.4 },
        ds(0.92, 'reach'),
        // 電一路傳過去
        ts(1.05, 'crackle'),
        { at: 1.05, actor: 'th', do: 'shake', amount: 0.8, dur: 0.45 },
        ys(1.15, 'surprised'),
        ds(1.2, 'surprised'),
        { at: 1.2, actor: 'hairY', do: 'pop', dur: 0.18 },
        { at: 1.25, actor: 'hairD', do: 'pop', dur: 0.18 },
        ...hopWith(1.15, 'yang', 6),
        ...hopWith(1.2, 'dad', 5),
        { at: 1.55, actor: 'hairY', do: 'shake', amount: 0.6, dur: 0.4 },
        { at: 1.6, actor: 'hairD', do: 'shake', amount: 0.6, dur: 0.4 },
        // 互相看、指著對方笑
        { at: 1.95, actor: 'yang', do: 'flip' },
        { at: 1.95, actor: 'hairY', do: 'flip' },
        ys(2.25, 'point'),
        ...hopWith(2.25, 'yang', 2.5, 0.22),
        ds(2.5, 'laugh'),
        ...hopWith(2.5, 'dad', 2, 0.22),
        ts(1.9, 'huh'),
        ts(2.7, 'oops'),
        { at: 2.75, actor: 'th', do: 'tilt', amount: -5, dur: 0.4 },
        // 爸爸把頭髮壓下去——啵嗯，彈起來更大
        ds(3.05, 'lift'),
        { at: 3.1, actor: 'hairD', do: 'squash', amount: 0.45, dur: 0.3 },
        { at: 3.42, actor: 'hairD', do: 'scaleTo', amount: 1.3, dur: 0.45, ease: 'elastic' },
        ds(3.45, 'surprised'),
        ...hopWith(3.45, 'dad', 3, 0.25),
        ys(3.55, 'laugh'),
        ...hopWith(3.6, 'yang', 3, 0.25),
        ...hopWith(3.95, 'yang', 3, 0.25),
        ds(3.95, 'giggle'),
        // 頭髮消下去
        { at: 4.4, actor: 'hairD', do: 'vanish', dur: 0.25 },
        { at: 4.6, actor: 'hairY', do: 'vanish', dur: 0.25 },
        ds(4.45, 'surprised'),
        ys(4.65, 'surprised'),
        // 站回去
        { at: 5.0, actor: 'yang', do: 'flip' },
        ys(5.0, 'walk'),
        { at: 5.0, actor: 'yang', do: 'moveTo', to: { x: YX, y: YY }, dur: 0.4 },
        ds(5.05, 'walk'),
        { at: 5.05, actor: 'dad', do: 'moveTo', to: { x: DX, y: DY }, dur: 0.45 },
        ys(5.45, 'idle'),
        ds(5.55, 'idle'),
        { at: 5.3, actor: 'th', do: 'tilt', amount: 5, dur: 0.4 },
        ...tailBeats(5.9),
      ],
      fx: [
        { at: 0.15, kind: 'burst', actor: 'th', emoji: '✨', n: 6, dy: -4, dur: 0.6 },
        { at: 1.05, kind: 'burst', x: 79, y: 60, emoji: '⚡', n: 8, scale: 0.9, dur: 0.5 },
        { at: 1.05, dur: 0.35, kind: 'line', actor: 'yang', dx: 8, dy: -2, to: { x: DM + 6, y: 58 }, color: '#FFE14D', width: 1.2 },
        { at: 1.2, kind: 'burst', x: hy.x, y: r1(hy.y - 2), emoji: '⚡', n: 5, scale: 0.6, dur: 0.45 },
        { at: 1.25, kind: 'burst', x: hd.x, y: r1(hd.y - 2), emoji: '⚡', n: 5, scale: 0.6, dur: 0.45 },
        { at: 1.9, kind: 'sweat', actor: 'th', dur: 0.7 },
        ...[1.7, 2.4, 3.0].map((at, i): Fx => ({ at, kind: 'burst', x: i % 2 ? hd.x : hy.x, y: r1((i % 2 ? hd.y : hy.y) - 4), emoji: '⚡', n: 3, scale: 0.45, dur: 0.4 })),
        { at: 3.45, kind: 'burst', x: hd.x, y: r1(hd.y - 6), emoji: '⚡', n: 6, scale: 0.6, dur: 0.45 },
        { at: 4.4, kind: 'burst', x: hd.x, y: hd.y, emoji: 'prop:smoke', n: 1, scale: 0.7, dur: 0.45 },
        { at: 4.6, kind: 'burst', x: hy.x, y: hy.y, emoji: 'prop:smoke', n: 1, scale: 0.55, dur: 0.45 },
        { at: 5.3, kind: 'sweat', actor: 'th', dur: 0.7 },
        ...idleCrackle(5.6, 6.6),
      ],
      camera: [START, frame(0.6, 0.5, MESSF), { at: 1.05, dur: 0.3, do: 'shake', amount: 0.7 }, frame(4.9, 0.6, W)],
      cues: [
        { at: 0.1, sfx: 'tap' },
        { at: 1.05, sfx: 'crack' },
        { at: 1.2, sfx: 'boing' },
        { at: 1.35, say: '電太多了！頭髮飛起來了！' },
        { at: 2.5, sfx: 'bubble' },
        { at: 3.1, sfx: 'slide' },
        { at: 3.42, sfx: 'boing' },
        { at: 4.4, sfx: 'deflate' },
        { at: 4.6, sfx: 'deflate' },
      ],
    })
  })(),
  // 是愛心！燈一個一個開了！——楊捷睿掏出一張自己畫的愛心卡片，走過去送給他；他嚇一跳、抱住卡片（cuddle）、
  // 害羞到捧著臉（shy），身上冒出小小的金光；小閃電輕輕飛出去——右邊的立燈亮了、左邊的立燈亮了、天花板垂下一顆亮亮的燈泡；
  // 他的鼓自己咚咚響（show），大家歡呼；楊捷睿跑過去抱他，這次一點都不會電（只冒愛心）。最後家裡亮成一片（往下走）
  'thank:心': (() => {
    const HEART: Frame = { z: 1.6, c: { x: 80, y: 54 } }
    const CHEER: Frame = { z: 1.35, c: { x: 76, y: 50 } }
    const CE = 20
    const card = (more: Partial<Actor> = {}): Actor => ({ id: 'card', emoji: 'prop:heart-card', x: 71, y: 54, size: sizeFor(CE), float: true, hidden: true, ...more })
    const top: Vec = { x: TX - 2, y: 46 }
    const z1 = zapTo(2.35, top, { x: LRX, y: 50 }, 0.3, 5, 'bolt')
    const z2 = zapTo(2.75, top, { x: LLX, y: 50 }, 0.42, 10, 'bolt2')
    return scene({
      duration: 7.6,
      bg: BG,
      actors: [...WA('oops', [boltA('bolt2'), card()])],
      moves: [
        // 楊捷睿掏出愛心卡片
        ys(0.1, 'reach'),
        { at: 0.12, actor: 'card', do: 'pop', dur: 0.25 },
        ys(0.35, 'walk'),
        { at: 0.35, actor: 'yang', do: 'moveTo', to: { x: 66, y: YY }, dur: 0.35 },
        { at: 0.35, actor: 'card', do: 'moveTo', to: { x: 77, y: 54 }, dur: 0.35 },
        ys(0.72, 'reach'),
        // 雷公嚇一跳、抱住卡片
        ts(0.75, 'surprised'),
        { at: 0.75, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        { at: 1.1, actor: 'card', do: 'moveTo', to: { x: 90, y: 62 }, dur: 0.25 },
        ts(1.3, 'cuddle'),
        { at: 1.6, actor: 'th', do: 'squash', amount: 0.1, dur: 0.3 },
        { at: 1.6, actor: 'card', do: 'squash', amount: 0.1, dur: 0.3 },
        ys(1.35, 'happy'),
        { at: 1.35, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 },
        // 收進腰帶，害羞捧臉、冒小金光
        { at: 2.0, actor: 'card', do: 'moveTo', to: { x: 94, y: 70 }, dur: 0.2 },
        { at: 2.0, actor: 'card', do: 'vanish', dur: 0.25 },
        ts(2.05, 'shy'),
        { at: 2.1, actor: 'th', do: 'tilt', amount: -6, dur: 0.4 },
        // 小閃電輕輕飛出去，燈一個一個亮
        ...z1.moves,
        { at: 2.67, actor: 'lampR', do: 'tint', filter: LAMP_ON },
        { at: 2.67, actor: 'lampR', do: 'flash', dur: 0.4 },
        ...z2.moves,
        { at: 3.19, actor: 'lampL', do: 'tint', filter: LAMP_ON },
        { at: 3.19, actor: 'lampL', do: 'flash', dur: 0.4 },
        { at: 3.3, actor: 'bulb', do: 'swap', emoji: 'prop:bulb-on' },
        { at: 3.3, actor: 'bulb', do: 'tint', filter: LAMP_ON },
        { at: 3.3, actor: 'bulb', do: 'enter', from: { x: BULB.x, y: -14 }, dur: 0.35, ease: 'back' },
        { at: 3.7, actor: 'bulb', do: 'flash', dur: 0.4 },
        // 鼓自己咚咚響，大家歡呼
        ts(3.7, 'show'),
        { at: 3.75, actor: 'th', do: 'hop', amount: 2.5, dur: 0.22 },
        { at: 4.05, actor: 'th', do: 'hop', amount: 2.5, dur: 0.22 },
        ys(3.85, 'happy'),
        { at: 3.85, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        ds(3.9, 'happy'),
        { at: 3.9, actor: 'dad', do: 'hop', amount: 4, dur: 0.3 },
        { at: 4.3, actor: 'dad', do: 'hop', amount: 3, dur: 0.28 },
        // 楊捷睿跑過去抱他：不會電了
        ys(4.6, 'hug'),
        { at: 4.6, actor: 'yang', do: 'moveTo', to: { x: 74, y: YY }, dur: 0.3 },
        ts(4.95, 'shy'),
        { at: 4.95, actor: 'th', do: 'squash', amount: 0.08, dur: 0.3 },
        ys(5.4, 'laugh'),
        ys(5.75, 'walk'),
        { at: 5.75, actor: 'yang', do: 'moveTo', to: { x: YX, y: YY }, dur: 0.35 },
        ys(6.1, 'happy'),
        ts(5.6, 'happy'),
        { at: 5.6, actor: 'th', do: 'hop', amount: 3, dur: 0.28 },
        ds(5.2, 'laugh'),
        { at: 6.3, actor: 'dad', do: 'hop', amount: 2.5, dur: 0.25 },
        { at: 6.55, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 },
        { at: 6.85, actor: 'th', do: 'hop', amount: 2.5, dur: 0.25 },
        ds(6.4, 'happy'),
      ],
      fx: [
        { at: 0.12, kind: 'burst', x: 71, y: 54, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 0.8, kind: 'pop', actor: 'th', emoji: '❗', dur: 0.5 },
        { at: 1.35, kind: 'burst', x: 90, y: 56, emoji: '💕', n: 5, scale: 0.7, dur: 0.7 },
        { at: 2.0, kind: 'burst', x: 94, y: 68, emoji: '✨', n: 5, scale: 0.5, dur: 0.4 },
        { at: 2.1, kind: 'burst', actor: 'th', emoji: '💖', n: 4, dy: 2, scale: 0.6, dur: 0.6 },
        ...crackle([2.15, 2.5], HOME, 0.35),
        ...z1.fx.filter((f) => f.emoji !== '💥'),
        ...z2.fx.filter((f) => f.emoji !== '💥'),
        { at: 2.67, kind: 'burst', x: LRX, y: 48, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 3.19, kind: 'burst', x: LLX, y: 48, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        cord(3.3, 4.3),
        { at: 3.7, kind: 'burst', ...BULB, emoji: '✨', n: 6, scale: 0.6, dur: 0.5 },
        { at: 3.85, kind: 'burst', x: 48, y: 40, emoji: '🎉', n: 4, scale: 0.8, dur: 0.7 },
        { at: 4.0, kind: 'burst', x: 112, y: 40, emoji: '🎉', n: 4, scale: 0.8, dur: 0.7 },
        { at: 5.0, kind: 'burst', x: 84, y: 52, emoji: '💕', n: 5, scale: 0.7, dur: 0.7 },
        { at: 5.6, kind: 'burst', actor: 'th', emoji: '✨', n: 6, dy: -4, scale: 0.7, dur: 0.6 },
      ],
      camera: [START, frame(0.05, 0.4, HEART), frame(2.25, 0.5, WIDE), frame(4.5, 0.8, CHEER)],
      lights: [{ at: 7.15, dur: 0.4, level: -0.3 }],
      cues: [
        { at: 0.12, sfx: 'blip' },
        { at: 0.75, sfx: 'boing' },
        { at: 1.3, sfx: 'bubble' },
        { at: 1.4, say: '是愛心！燈一個一個開了！' },
        { at: 2.67, sfx: 'clink' },
        { at: 3.19, sfx: 'clink' },
        { at: 3.7, sfx: 'clink' },
        { at: 3.75, sfx: 'tap' },
        { at: 4.05, sfx: 'tap' },
        { at: 3.9, sfx: 'cheer' },
      ],
    })
  })(),

  // 是苦瓜！好苦！好苦！——爸爸舉起一條大苦瓜丟給他；他張嘴接住、大口一咬（喀滋）、嚼一嚼——臉皺成一團、吐舌頭（bitter），打嗝發抖；
  // 苦瓜掉在地上；然後全身冒電（crackle），苦瓜被電飛出窗外；他像放掉的氣球一樣在家裡亂飛（blown）、大家蹲下來躲；
  // 咚一聲撞到天花板，扁扁地掉回原地，坐起來還在苦，不好意思地抓頭（回到 W2）
  'thank:苦': (() => {
    const BITTER: Frame = { z: 1.55, c: { x: 78, y: 52 } }
    const ME = 18
    const melonAt = (p: Vec): Vec => ({ x: p.x, y: r1(p.y - 0.24 * ME) })
    /** 爸爸舉在頭上（throw 的手）、雷公的鳥嘴 */
    const HAND: Vec = { x: DX + 3, y: 42 }
    const BEAK: Vec = { x: 84, y: 58 }
    /** 撞到天花板的地方（他的頭頂剛好在畫面頂端下面） */
    const CEIL: Vec = { x: TX, y: 27 }
    const path: [number, Vec, number][] = [[3.0, { x: 124, y: 42 }, 0.3], [3.3, { x: 64, y: 36 }, 0.35], [3.65, { x: 30, y: 48 }, 0.3], [3.95, { x: 70, y: 40 }, 0.25], [4.2, CEIL, 0.22]]
    const WALL = 4.42
    return scene({
      duration: 7.1,
      bg: BG,
      actors: WA('oops', [{ id: 'melon', emoji: 'prop:bittermelon', ...melonAt(HAND), size: sizeFor(ME), float: true, flip: true, hidden: true, pivot: 'center' }]),
      moves: [
        // 爸爸舉起苦瓜，丟給他
        ds(0.1, 'lift'),
        { at: 0.12, actor: 'melon', do: 'pop', dur: 0.22 },
        ds(0.5, 'throw'),
        { at: 0.5, actor: 'melon', do: 'moveTo', to: melonAt(BEAK), dur: 0.35, arc: 10 },
        { at: 0.5, actor: 'melon', do: 'spin', times: 1, dur: 0.35, pivot: 'center' },
        ts(0.45, 'happy'),
        { at: 0.45, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        ys(0.55, 'surprised'),
        // 張嘴接住、大口一咬
        { at: 0.85, actor: 'th', do: 'squash', amount: 0.12, dur: 0.15 },
        { at: 1.0, actor: 'melon', do: 'swap', emoji: 'prop:bittermelon-bite' },
        { at: 1.0, actor: 'th', do: 'squash', amount: 0.15, dur: 0.2 },
        { at: 1.05, actor: 'melon', do: 'moveTo', to: melonAt({ x: 80, y: 66 }), dur: 0.2 },
        { at: 1.7, actor: 'melon', do: 'moveTo', to: melonAt({ x: 76, y: 76 }), dur: 0.22, ease: 'in' },
        { at: 1.7, actor: 'melon', do: 'rotateTo', amount: -15, dur: 0.22 },
        ds(1.0, 'idle'),
        ts(1.2, 'smug'),
        { at: 1.25, actor: 'th', do: 'squash', amount: 0.08, dur: 0.18 },
        { at: 1.45, actor: 'th', do: 'squash', amount: 0.08, dur: 0.18 },
        // 好苦！
        ts(1.65, 'bitter'),
        { at: 1.65, actor: 'th', do: 'shake', amount: 0.7, dur: 0.5 },
        { at: 2.2, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
        { at: 2.25, actor: 'th', do: 'shake', amount: 1.1, dur: 0.45 },
        { at: 2.5, actor: 'th', do: 'hop', amount: 2.5, dur: 0.2 },
        ds(1.75, 'surprised'),
        ys(1.9, 'giggle'),
        // 全身冒電：苦瓜被電飛出窗外
        ts(2.75, 'crackle'),
        { at: 2.75, actor: 'th', do: 'shake', amount: 1, dur: 0.25 },
        { at: 2.8, actor: 'melon', do: 'moveTo', to: { x: WIN.x, y: WIN.y }, dur: 0.4, arc: 18 },
        { at: 2.8, actor: 'melon', do: 'spin', times: 2, dur: 0.4, pivot: 'center' },
        { at: 3.15, actor: 'melon', do: 'vanish', dur: 0.08 },
        ds(2.85, 'surprised'),
        // 像放掉的氣球一樣亂飛
        ts(3.0, 'blown'),
        ...path.flatMap(([at, to, dur]): Move[] => [
          { at, actor: 'th', do: 'moveTo', to, dur, ease: 'linear' },
          { at, actor: 'th', do: 'spin', times: 1, dur, pivot: 'center' },
        ]),
        ds(3.3, 'duck'),
        ys(3.35, 'duck'),
        // 撞牆、扁扁地滑下來
        { at: WALL, actor: 'th', do: 'squash', amount: -0.15, dur: 0.15 },
        ts(4.55, 'flat'),
        { at: 4.55, actor: 'th', do: 'moveTo', to: HOME, dur: 0.3, ease: 'in' },
        ys(4.6, 'laugh'),
        ds(4.7, 'giggle'),
        // 爬起來還在苦，走回原位
        ts(5.3, 'bitter'),
        { at: 5.35, actor: 'th', do: 'shake', amount: 0.7, dur: 0.4 },
        { at: 5.8, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
        ts(6.2, 'oops'),
        { at: 6.25, actor: 'th', do: 'tilt', amount: -5, dur: 0.35 },
        ds(5.8, 'idle'),
        ys(5.9, 'idle'),
        { at: 6.75, actor: 'yang', do: 'hop', amount: 1.8, dur: 0.22 },
        { at: 7.05, actor: 'dad', do: 'tilt', amount: 4, dur: 0.3 },
      ],
      fx: [
        { at: 0.12, kind: 'burst', x: 56, y: 58, emoji: '✨', n: 5, scale: 0.5, dur: 0.45 },
        { at: 1.0, kind: 'burst', ...BEAK, emoji: '💥', n: 1, scale: 0.45, dur: 0.25 },
        { at: 1.7, kind: 'burst', actor: 'th', emoji: '💦', n: 4, dy: 6, scale: 0.6, dur: 0.5 },
        { at: 2.2, kind: 'pop', actor: 'th', emoji: '😖', dur: 0.6 },
        { at: 2.75, kind: 'burst', actor: 'th', emoji: '⚡', n: 10, dy: 12, scale: 1.0, dur: 0.55 },
        ...path.map(([at]): Fx => ({ at, kind: 'burst', actor: 'th', emoji: '⚡', n: 4, dy: 14, scale: 0.6, dur: 0.35 })),
        { at: 3.05, kind: 'burst', x: 92, y: 60, emoji: '💨', n: 3, scale: 0.7, dur: 0.4 },
        { at: 3.65, kind: 'burst', x: 50, y: 28, emoji: '💨', n: 3, scale: 0.7, dur: 0.4 },
        ...thud(WALL, { x: CEIL.x, y: 9 }, 1.1, 0.9).fx,
        { at: 4.85, kind: 'puff', x: TX, y: 77, dur: 0.45 },
        { at: 4.9, kind: 'dizzy', actor: 'th', dy: 6, dur: 0.5 },
        { at: 5.35, kind: 'burst', actor: 'th', emoji: '💦', n: 3, dy: 6, scale: 0.5, dur: 0.45 },
        { at: 6.25, kind: 'sweat', actor: 'th', dur: 0.7 },
        ...idleCrackle(6.3, 7.1),
      ],
      camera: [START, frame(0.05, 0.4, BITTER), frame(2.75, 0.3, WIDE), ...thud(WALL, CEIL, 1.1).camera, { at: 4.85, dur: 0.25, do: 'shake', amount: 0.7 }, frame(5.0, 0.6, W)],
      lights: [{ at: 2.75, dur: 0.05, level: -0.3 }, { at: 2.8, dur: 0.25, level: 0 }],
      cues: [
        { at: 0.12, sfx: 'plop' },
        { at: 1.0, sfx: 'gulp' },
        { at: 1.65, say: '是苦瓜！好苦！好苦！' },
        { at: 1.92, sfx: 'plop' },
        { at: 2.2, sfx: 'hic' },
        { at: 2.5, sfx: 'hic' },
        { at: 2.75, sfx: 'crack' },
        { at: 2.85, sfx: 'whoosh' },
        { at: 3.0, sfx: 'deflate' },
        { at: 3.65, sfx: 'deflate' },
        { at: WALL, sfx: 'bonk' },
        { at: 4.85, sfx: 'plop' },
        { at: 5.35, sfx: 'hic' },
      ],
    })
  })(),

  // 是木頭！木頭黑了！——楊捷睿拿一根木頭來給他當新的鼓槌；他好開心，舉起木頭用力一敲——「叩」，什麼都沒有；
  // 再用力敲——還是「叩」；他氣得把木頭丟在地上、全身冒電（crackle），閃電打在木頭上——木頭燒成一小截黑炭、冒煙；
  // 他愣住，黑炭抖一抖、散成一團灰（回到 W2）
  'thank:木': (() => {
    const WOOD: Frame = { z: 1.55, c: { x: 80, y: 54 } }
    const SE = 16
    /**
     * 木頭的圖是左下往右上斜（-47 度）。拿在手上的兩個樣子（中心＝手握的地方往木頭尖那邊推半根）：
     * UP＝windup 舉在頭上、尖端朝左上（-120 度）；DOWN＝smash 往前敲、尖端朝左邊稍微往下、敲到地板（170 度）
     */
    const UP: Vec = { x: 87, y: 42 }
    const DOWN: Vec = { x: 76, y: 71.5 }
    const TIP_DOWN: Vec = { x: 66, y: 74 }
    const FLOOR_AT: Vec = { x: 74, y: 72 }
    const hit = (at: number): Move[] => [
      ts(r2(at - 0.35), 'windup'),
      { at: r2(at - 0.33), actor: 'th', do: 'squash', amount: -0.1, dur: 0.3 },
      { at: r2(at - 0.35), actor: 'stick', do: 'moveTo', to: UP, dur: 0.15 },
      { at: r2(at - 0.35), actor: 'stick', do: 'rotateTo', amount: 70, dur: 0.15 },
      ts(at, 'smash'),
      { at, actor: 'th', do: 'squash', amount: 0.14, dur: 0.2 },
      { at, actor: 'stick', do: 'moveTo', to: DOWN, dur: 0.1 },
      { at, actor: 'stick', do: 'rotateTo', amount: -70, dur: 0.1 },
    ]
    const big = zapTo(3.05, { x: TX - 4, y: 52 }, { x: FLOOR_AT.x, y: 68 }, 0.25, 4, 'bolt')
    return scene({
      duration: 6.7,
      bg: BG,
      actors: WA('oops', [{ id: 'stick', emoji: 'prop:stick', x: 74, y: 55, size: sizeFor(SE), float: true, hidden: true, pivot: 'center' }]),
      moves: [
        // 楊捷睿拿木頭來
        ys(0.1, 'reach'),
        { at: 0.12, actor: 'stick', do: 'pop', dur: 0.22 },
        ys(0.35, 'walk'),
        { at: 0.35, actor: 'yang', do: 'moveTo', to: { x: 64, y: YY }, dur: 0.3 },
        { at: 0.35, actor: 'stick', do: 'moveTo', to: { x: 78, y: 55 }, dur: 0.3 },
        ys(0.68, 'reach'),
        ts(0.7, 'happy'),
        { at: 0.7, actor: 'th', do: 'hop', amount: 3, dur: 0.25 },
        // 拿起來：轉成往前下方的樣子（木頭原本是左下往右上斜；舉起來 +143、敲下去 -143）
        { at: 1.0, actor: 'stick', do: 'moveTo', to: DOWN, dur: 0.2 },
        { at: 1.0, actor: 'stick', do: 'rotateTo', amount: -143, dur: 0.2 },
        ts(1.0, 'idle'),
        ys(1.05, 'walk'),
        { at: 1.05, actor: 'yang', do: 'moveTo', to: { x: YX, y: YY }, dur: 0.3 },
        ys(1.4, 'idle'),
        // 第一下：叩
        ...hit(1.65),
        ts(1.95, 'huh'),
        // 第二下：還是叩
        ...hit(2.4),
        { at: 2.1, actor: 'th', do: 'shake', amount: 0.4, dur: 0.25 },
        // 氣得丟在地上
        ts(2.7, 'angry'),
        { at: 2.7, actor: 'th', do: 'hop', amount: 2, dur: 0.2 },
        { at: 2.7, actor: 'stick', do: 'moveTo', to: FLOOR_AT, dur: 0.2, ease: 'in' },
        { at: 2.7, actor: 'stick', do: 'rotateTo', amount: 10, dur: 0.2 },
        // 全身冒電：閃電打在木頭上
        ts(2.95, 'crackle'),
        { at: 2.95, actor: 'th', do: 'shake', amount: 0.9, dur: 0.4 },
        ...big.moves,
        { at: 3.32, actor: 'stick', do: 'swap', emoji: 'prop:stick-burnt' },
        { at: 3.32, actor: 'stick', do: 'scaleTo', amount: 1.6, dur: 0.15 },
        { at: 3.32, actor: 'stick', do: 'moveTo', to: { x: FLOOR_AT.x, y: 66 }, dur: 0.15 },
        { at: 3.32, actor: 'stick', do: 'rotateTo', amount: 133, dur: 0.01 },
        // 愣住：黑炭抖一抖、散掉
        ts(3.6, 'huh'),
        { at: 4.5, actor: 'stick', do: 'shake', amount: 0.5, dur: 0.35 },
        { at: 4.9, actor: 'stick', do: 'vanish', dur: 0.2 },
        ys(4.0, 'laugh'),
        { at: 4.0, actor: 'yang', do: 'hop', amount: 3, dur: 0.25 },
        ds(4.1, 'giggle'),
        ts(5.0, 'oops'),
        { at: 5.05, actor: 'th', do: 'tilt', amount: -5, dur: 0.4 },
        ys(5.5, 'idle'),
        ds(5.6, 'idle'),
        ...tailBeats(6.0),
      ],
      fx: [
        { at: 0.12, kind: 'burst', x: 72, y: 56, emoji: '✨', n: 5, scale: 0.5, dur: 0.45 },
        ...[1.65, 2.4].flatMap((at): Fx[] => [
          { at, kind: 'burst', ...TIP_DOWN, emoji: '💨', n: 1, scale: 0.6, dur: 0.35 },
          { at: r2(at + 0.3), kind: 'pop', actor: 'th', emoji: '❓', dur: 0.5 },
        ]),
        { at: 1.95, kind: 'sweat', actor: 'th', dur: 0.6 },
        { at: 2.95, kind: 'burst', actor: 'th', emoji: '⚡', n: 10, dy: 12, scale: 1.0, dur: 0.55 },
        ...big.fx,
        { at: 3.32, kind: 'burst', x: FLOOR_AT.x, y: 66, emoji: 'prop:smoke', n: 1, scale: 0.9, dur: 0.5 },
        { at: 3.9, kind: 'burst', x: FLOOR_AT.x + 2, y: 58, emoji: 'prop:smoke', n: 1, scale: 0.35, dur: 0.5 },
        { at: 4.9, kind: 'burst', x: FLOOR_AT.x, y: 68, emoji: 'prop:smoke', n: 1, scale: 0.6, dur: 0.45 },
        { at: 3.65, kind: 'sweat', actor: 'th', dur: 0.7 },
        { at: 5.05, kind: 'sweat', actor: 'th', dur: 0.7 },
        ...idleCrackle(5.6, 6.7),
      ],
      camera: [START, frame(0.05, 0.4, WOOD), { at: 3.32, dur: 0.3, do: 'shake', amount: 0.8 }, frame(5.3, 0.6, W)],
      lights: [{ at: 3.3, dur: 0.05, level: -0.3 }, { at: 3.35, dur: 0.25, level: 0 }],
      cues: [
        { at: 0.12, sfx: 'plop' },
        { at: 0.7, sfx: 'boing' },
        { at: 1.65, sfx: 'tap' },
        { at: 2.4, sfx: 'tap' },
        { at: 2.75, say: '是木頭！木頭黑了！' },
        { at: 2.9, sfx: 'plop' },
        { at: 3.05, sfx: 'laser' },
        { at: 3.32, sfx: 'crack' },
        { at: 3.4, sfx: 'poof' },
        { at: 4.9, sfx: 'poof' },
      ],
    })
  })(),

  // 晚上有光了！大家拍手！——家裡亮了（暖黃的牆），大家拍手、跳；雷公拍手（clap）、跳舞（dance）、鼓發金光（show），
  // 身上的電越冒越多，燈跟著一閃一閃；大家發現不對勁——他開心到舉起鼓槌蓄力、全身發抖，爸爸比「等一下」，楊捷睿抱頭蹲下
  lit: (() => {
    const actors: Actor[] = [...SET(true, true), bulb(true), dad('happy'), yang('happy'), car(), th('happy'), bot(), boltA()]
    return scene({
      duration: 5.4,
      bg: BG_LIT,
      actors,
      moves: [
        ts(0.2, 'clap'),
        ...[0.3, 0.55, 0.8, 1.05].map((at): Move => ({ at, actor: 'th', do: 'squash', amount: 0.08, dur: 0.18 })),
        { at: 0.3, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        { at: 0.75, actor: 'yang', do: 'hop', amount: 4, dur: 0.28 },
        { at: 0.4, actor: 'dad', do: 'hop', amount: 3, dur: 0.3 },
        ds(1.0, 'laugh'),
        ys(1.2, 'laugh'),
        // 跳舞
        ts(1.4, 'dance'),
        ...[1.4, 1.7, 2.0].flatMap((at, i): Move[] => [
          { at, actor: 'th', do: 'hop', amount: 3, dur: 0.26 },
          { at, actor: 'th', do: 'tilt', amount: i % 2 ? 8 : -8, dur: 0.26 },
        ]),
        // 鼓發金光：電越冒越多，燈一閃一閃
        ts(2.3, 'show'),
        { at: 2.3, actor: 'th', do: 'hop', amount: 3, dur: 0.3 },
        { at: 2.55, actor: 'lampL', do: 'flash', dur: 0.35 },
        { at: 2.65, actor: 'lampR', do: 'flash', dur: 0.35 },
        { at: 2.9, actor: 'bulb', do: 'flash', dur: 0.35 },
        { at: 2.9, actor: 'bulb', do: 'shake', amount: 0.4, dur: 0.3 },
        ys(3.0, 'surprised'),
        ds(3.05, 'surprised'),
        ts(3.3, 'happy'),
        { at: 3.3, actor: 'th', do: 'hop', amount: 5, dur: 0.32 },
        // 舉起鼓槌蓄力、發抖
        ts(3.8, 'windup'),
        { at: 3.82, actor: 'th', do: 'squash', amount: -0.12, dur: 0.6 },
        { at: 4.0, actor: 'th', do: 'shake', amount: 0.5, dur: 1.4 },
        { at: 4.4, actor: 'lampR', do: 'flash', dur: 0.3 },
        { at: 4.8, actor: 'lampL', do: 'flash', dur: 0.3 },
        { at: 5.1, actor: 'bulb', do: 'shake', amount: 0.5, dur: 0.3 },
        ds(4.1, 'wait'),
        { at: 4.1, actor: 'dad', do: 'hop', amount: 2.5, dur: 0.22 },
        ys(4.4, 'duck'),
        { at: 4.45, actor: 'yang', do: 'shake', amount: 0.4, dur: 0.9 },
      ],
      fx: [
        cord(0, 5.4),
        ...[0.3, 0.8].map((at): Fx => ({ at, kind: 'burst', x: 86, y: 56, emoji: '👏', n: 3, scale: 0.6, dur: 0.5 })),
        { at: 0.35, kind: 'burst', x: 50, y: 40, emoji: '🎉', n: 4, scale: 0.8, dur: 0.7 },
        ...[1.45, 2.0].map((at): Fx => ({ at, kind: 'burst', x: 110, y: 46, emoji: '🎵', n: 3, scale: 0.6, dur: 0.5 })),
        { at: 2.35, kind: 'burst', actor: 'th', emoji: '⚡', n: 6, dy: 10, scale: 0.6, dur: 0.5 },
        { at: 2.85, kind: 'burst', actor: 'th', emoji: '⚡', n: 8, dy: 10, scale: 0.8, dur: 0.5 },
        { at: 3.05, kind: 'pop', actor: 'yang', emoji: '❗', dur: 0.5 },
        ...[4.0, 4.4, 4.8, 5.15].map((at, i): Fx => ({ at, kind: 'burst', ...onTh(HOME, 0.33, 0.15), emoji: '⚡', n: 3 + i, scale: 0.5 + 0.1 * i, dur: 0.35 })),
        { at: 4.3, kind: 'sweat', actor: 'dad', dur: 0.8 },
      ],
      camera: [frame(-0.3, 0, { z: 1.35, c: { x: 76, y: 50 } }), frame(3.7, 1.3, { z: 1.5, c: { x: 74, y: 53 } })],
      lights: [{ at: 0, dur: 0, level: -0.3 }, { at: 0, dur: 0.45, level: 0 }],
      cues: [
        { at: 0.3, sfx: 'cheer' },
        { at: 0.5, say: '晚上有光了！大家拍手！' },
        { at: 2.3, sfx: 'tap' },
        { at: 2.55, sfx: 'blip' },
        { at: 2.9, sfx: 'blip' },
        { at: 3.3, sfx: 'boing' },
        { at: 3.8, sfx: 'whoosh' },
        { at: 4.0, sfx: 'rumble' },
      ],
    })
  })(),

  // 他打了一個大雷！沒電了！——轟！（一閃白光、畫面大震）燈一盞一盞熄掉：左邊的立燈、燈泡、右邊的立燈——整個家又黑了；
  // 黑漆漆裡只剩大家的眼睛眨呀眨、轉過去看他，跟他不好意思的笑（眼睛、閃電眉毛、鳥嘴），他臉旁邊還冒一小下電（最後 1.5 秒）
  end: (() => {
    const BANG = 0.3
    const dEyes: Vec = { x: DX, y: DAD_EYES.y }
    return scene({
      duration: 3.4,
      bg: BG_LIT,
      actors: [...SET(true, true), bulb(true), dad('wait'), yang('duck'), car(), th('windup'), bot(),
        eyesAt('eyesD', dEyes, { hidden: true }), eyesAt('eyesY', YANG_EYES, { hidden: true }), faceA({ hidden: true, size: sizeFor(16), y: r1(FACE.y - 1) })],
      moves: [
        { at: 0, actor: 'th', do: 'shake', amount: 0.6, dur: 0.3 },
        ts(BANG, 'bang'),
        { at: BANG, actor: 'th', do: 'squash', amount: 0.2, dur: 0.25 },
        ds(0.4, 'surprised'),
        { at: 0.4, actor: 'dad', do: 'hop', amount: 4, dur: 0.3 },
        ys(0.42, 'surprised'),
        { at: 0.42, actor: 'yang', do: 'hop', amount: 4, dur: 0.3 },
        // 燈一盞一盞熄掉
        { at: 0.75, actor: 'lampL', do: 'tint', filter: LAMP_OFF },
        { at: 1.0, actor: 'bulb', do: 'swap', emoji: 'prop:bulb' },
        { at: 1.0, actor: 'bulb', do: 'tint', filter: '' },
        { at: 1.25, actor: 'lampR', do: 'tint', filter: LAMP_OFF },
        ts(1.2, 'huh'),
        // 黑了：只剩眼睛
        { at: 1.8, actor: 'eyesD', do: 'pop', dur: 0.2 },
        { at: 1.85, actor: 'eyesY', do: 'pop', dur: 0.2 },
        { at: 1.9, actor: 'face', do: 'pop', dur: 0.2 },
        { at: 2.05, actor: 'eyesD', do: 'moveTo', to: { x: DX + 2, y: r1(dEyes.y - 0.22 * EYE_E) }, dur: 0.25 },
        { at: 2.15, actor: 'eyesY', do: 'moveTo', to: { x: YX + 2, y: r1(YANG_EYES.y - 0.22 * EYE_E) }, dur: 0.25 },
        ...blink('eyesD', [2.45, 3.05]),
        ...blink('eyesY', [2.65, 3.2]),
        { at: 2.4, actor: 'face', do: 'tilt', amount: 7, dur: 0.45 },
        { at: 2.95, actor: 'face', do: 'hop', amount: 1.5, dur: 0.25 },
        { at: 3.1, actor: 'face', do: 'tilt', amount: -6, dur: 0.3 },
      ],
      fx: [
        cord(0, 3.4),
        { at: BANG, kind: 'burst', ...onTh(HOME, 0.15, 0.25), emoji: '💥', n: 1, scale: 1.6, dur: 0.4 },
        { at: BANG, kind: 'burst', actor: 'th', emoji: '⚡', n: 12, dy: 8, scale: 1.2, dur: 0.6 },
        { at: 0.75, kind: 'burst', x: LLX, y: 48, emoji: 'prop:smoke', n: 1, scale: 0.4, dur: 0.4 },
        { at: 1.0, kind: 'burst', ...BULB, emoji: 'prop:smoke', n: 1, scale: 0.4, dur: 0.4 },
        { at: 1.25, kind: 'burst', x: LRX, y: 48, emoji: 'prop:smoke', n: 1, scale: 0.4, dur: 0.4 },
        { at: 1.3, kind: 'sweat', actor: 'th', dur: 0.6 },
        { at: 2.6, kind: 'burst', x: FACE.x + 9, y: FACE.y - 4, emoji: '⚡', n: 1, scale: 0.35, dur: 0.3 },
        { at: 3.15, kind: 'burst', x: FACE.x - 9, y: FACE.y - 2, emoji: '⚡', n: 1, scale: 0.35, dur: 0.25 },
      ],
      camera: [frame(-0.3, 0, { z: 1.5, c: { x: 74, y: 53 } }), { at: BANG, dur: 0.5, do: 'shake', amount: 1.6 }, frame(0.5, 0.6, { z: 1.35, c: { x: 72, y: 51 } })],
      lights: [{ at: BANG, dur: 0.04, level: -0.5 }, { at: r2(BANG + 0.04), dur: 0.2, level: 0 }, { at: 1.6, dur: 0.3, level: 1 }],
      cues: [
        { at: BANG, sfx: 'crack' },
        { at: r2(BANG + 0.05), sfx: 'rumble' },
        { at: 0.45, say: '他打了一個大雷！沒電了！' },
        { at: 0.75, sfx: 'deflate' },
        { at: 1.0, sfx: 'deflate' },
        { at: 1.25, sfx: 'deflate' },
        { at: 2.6, sfx: 'blip' },
      ],
    })
  })(),
}

export default scenes
