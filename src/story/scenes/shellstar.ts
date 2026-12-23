import type { Move } from '../../anim/clip'
import { scene } from '../scene'
import { act, actor, move, sound, swap } from '../stageMoves'
import type { Scenes } from './index'

const bg = { top: '#232456', bottom: '#716cb9', floor: '#556790', scenery: 'night' as const }
const turtle = (at: number, pose: string) => swap(at, 'turtle', 'hero:ironturtle/' + pose)
const star = { ...actor('star', '⭐', 82, 20, 14), float: true, pivot: 'center' as const }
const pair = [actor('turtle', 'hero:ironturtle/lookup', 82, 64, 31), star]
const shell = actor('turtle', 'hero:ironturtle/shell', 82, 64, 31)
const jumper = (emoji: string, size: number) => [shell, star, actor('pet', emoji, 114, 77 - size * 0.42, size, true)]
const leap: Move[] = [{ at: 0.05, actor: 'pet', do: 'enter', from: { x: 180, y: 67 }, dur: 0.55, ease: 'out', arc: 6 }, move(0.65, 'pet', 82, 49, 0.85, 18)]
const falling = [pair[0], { ...star, y: 32 }]

export default {
  sky: scene({
    bg, duration: 4.3, actors: pair,
    moves: [act(0.3, 'star', 'spin', 1.1), turtle(1.5, 'lift'), act(1.6, 'turtle', 'hop', 1, 12),
      turtle(2.6, 'dizzy'), act(2.6, 'turtle', 'squash', 0.5, 0.45), turtle(3.6, 'lookup')],
    fx: [{ at: 0.6, kind: 'burst', actor: 'star', emoji: '✨' }],
    cues: [{ at: 0.4, say: '星星好高，誰能摸到？' }, sound(1.6, 'boing'), sound(2.6, 'plop')],
  }),
  hide: scene({
    bg, duration: 4.6, actors: pair,
    moves: [turtle(0.4, 'point'), act(0.6, 'turtle', 'hop', 0.6, 6), turtle(1.6, 'ready'),
      turtle(2.3, 'shell'), act(2.3, 'turtle', 'squash', 0.6, 0.45), turtle(3.1, 'peek'), turtle(4, 'shell'),
      { at: 3.3, actor: 'turtle', do: 'hop', amount: 2, dur: 0.3 },
      { at: 3.5, actor: 'star', do: 'squash', amount: 0.12, dur: 0.4 },
    ],
    fx: [{ at: 2.3, kind: 'puff', actor: 'turtle' }],
    cues: [{ at: 0.35, say: '鐵甲龜說，跳到我的甲上！' }, sound(2.3, 'clink'), sound(3.1, 'blip')],
  }),
  'jump:象': scene({
    bg, duration: 4.7, actors: jumper('prop:elephant', 25),
    moves: [...leap, move(1.5, 'pet', 63, 66, 0.45), move(1.5, 'turtle', 104, 64, 1.55, 35),
      act(1.5, 'turtle', 'spin', 1.55), turtle(3.05, 'dizzy'), move(3.25, 'pet', -25, 66, 0.6, 5),
      move(3.6, 'turtle', 82, 64, 0.7, 7), turtle(4.3, 'shell')],
    camera: [{ at: 1.5, do: 'shake', dur: 0.35, amount: 2 }],
    fx: [{ at: 1.5, kind: 'puff', actor: 'turtle' }, { at: 3.1, kind: 'dizzy', actor: 'turtle', dur: 0.7 }],
    cues: [sound(0.05, 'whoosh'), { at: 0.45, say: '小象沒飛，鐵甲龜飛了！' }, sound(1.5, 'boing'), sound(3.05, 'bonk'), sound(3.3, 'whoosh')],
  }),
  'jump:蛇': scene({
    bg, duration: 4.2, actors: jumper('prop:snake-flower', 19),
    moves: [...leap, act(1.5, 'pet', 'spin', 0.6), swap(2, 'pet', 'prop:snake-ball'), turtle(2.1, 'peek'),
      move(2.1, 'pet', 51, 69, 0.85, 14), act(3, 'pet', 'bounce', 0.6, 5), move(3.55, 'pet', -20, 69, 0.5), { ...act(3.55, 'pet', 'spin', 0.5), pivot: 'center' as const }, turtle(4, 'shell')],
    fx: [{ at: 2, kind: 'puff', actor: 'pet' }],
    cues: [sound(0.05, 'whoosh'), { at: 0.6, say: '小蛇變一個球！' }, sound(1.5, 'slide'), sound(2, 'poof'), sound(3, 'boing'), sound(3.55, 'whoosh')],
  }),
  'jump:兔': scene({
    bg, duration: 4.7, actors: jumper('prop:rabbit', 19),
    moves: [...leap, act(1.5, 'turtle', 'squash', 0.5, 0.3), move(1.5, 'pet', 73, 28, 0.8, 4),
      act(2.3, 'star', 'spin', 1.2), move(2.35, 'pet', 49, 69, 0.95), turtle(3.3, 'lookup'),
      act(3.4, 'pet', 'hop', 0.6, 6), move(4, 'pet', -20, 69, 0.55, 14),
      { at: 1.6, actor: 'turtle', do: 'swap', emoji: 'hero:ironturtle/peek' },
    ],
    fx: [{ at: 2.3, kind: 'burst', actor: 'star', emoji: '✨' }],
    cues: [sound(0.05, 'whoosh'), { at: 0.5, say: '小兔跳上去，拍到星星了！' }, sound(1.5, 'boing'), sound(2.3, 'clink'), sound(3.3, 'plop')],
  }),
  fall: scene({
    bg, duration: 3.5, actors: pair,
    moves: [act(0.1, 'star', 'shake', 0.6, 1), move(0.7, 'star', 82, 32, 2.5), act(0.7, 'star', 'spin', 2.5),
      turtle(1, 'scared'), act(1, 'turtle', 'shake', 1.6, 1.1), turtle(2.7, 'lookup')],
    cues: [{ at: 0.4, say: '星星落下來了！' }, sound(0.7, 'slide')],
  }),
  'catch:頭': scene({
    bg, duration: 4.3, actors: [...falling, ...[56, 66, 104].map((x, i) =>
      ({ ...actor('spark' + i, '⭐', x, 57, 7, true), float: true }))],
    moves: [move(0.2, 'star', 82, 45, 0.5), turtle(0.7, 'dizzy'), act(0.7, 'turtle', 'squash', 0.4, 0.3),
      act(0.7, 'star', 'hop', 0.65, 8), act(1.6, 'turtle', 'shake', 1.9, 0.65),
      ...[0, 1, 2].map(i => act(1.7 + i * 0.4, 'spark' + i, 'pop', 0.35)),
      { at: 1.8, actor: 'turtle', do: 'tilt', amount: 8, dur: 0.8 },
      // 數到第三顆，傻傻笑出來，再繼續暈
      turtle(2.7, 'giggle'), turtle(3.5, 'dizzy'),
      { at: 3.3, actor: 'turtle', do: 'tilt', amount: -8, dur: 0.8 },
    ],
    cues: [{ at: 0.4, say: '頭上一個星星，眼前三個！' }, sound(0.7, 'bonk'), sound(1.7, 'blip'), sound(2.1, 'blip'), sound(2.5, 'blip')],
  }),
  'catch:傘': scene({
    bg, duration: 4.6, actors: [...falling, actor('umbrella', '☂️', 82, 42, 25, true)],
    // 傘、星星、鐵甲龜上下疊成一直排：自動取景會跟著傘跑，把鐵甲龜切到剩頭頂
    camera: [{ at: -0.3, dur: 0, do: 'zoom', amount: 1.25, to: { x: 90, y: 35 } }],
    moves: [turtle(0.1, 'lift'), act(0.2, 'umbrella', 'pop', 0.55),
      // 傘一撐開就把星星頂上去（不然星星會卡在傘裡、從傘底下露出兩隻腳），落回傘頂再彈回天上
      move(0.18, 'star', 82, 18, 0.22), move(0.45, 'star', 82, 23.5, 0.3), move(0.8, 'star', 82, 15, 1, 3),
      act(0.8, 'star', 'spin', 1), act(2.1, 'umbrella', 'vanish', 0.4), turtle(2.6, 'laugh'), act(2.7, 'turtle', 'bounce', 1.4, 7)],
    fx: [{ at: 1.8, kind: 'burst', actor: 'star', emoji: '✨' }],
    cues: [{ at: 0.35, say: '傘一開，星星飛回天上了！' }, sound(0.4, 'poof'), sound(0.8, 'boing'), sound(1.8, 'clink')],
  }),
  'catch:嘴': scene({
    bg, duration: 4.5, actors: [...falling, { ...actor('glow', '🌟', 81, 68, 9, true), float: true, pivot: 'center' as const }],
    moves: [turtle(0.15, 'eat'), move(0.35, 'star', 77, 58, 0.8), act(0.85, 'star', 'vanish', 0.35),
      act(1.2, 'turtle', 'squash', 0.6, 0.35), turtle(1.9, 'surprised'), turtle(3.1, 'laugh'), act(2, 'glow', 'pop', 0.6), act(2.6, 'glow', 'spin', 1.6)],
    fx: [{ at: 2.5, kind: 'burst', actor: 'glow', emoji: '✨', n: 10 }],
    cues: [{ at: 0.4, say: '一口吃下去，肚子有光了！' }, sound(1.1, 'gulp'), sound(2.2, 'clink')],
  }),
} satisfies Scenes
