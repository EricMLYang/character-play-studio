import { scene } from '../scene'
import { act, actor, move, sound, swap } from '../stageMoves'
import type { Scenes } from './index'

import type { Move } from '../../anim/clip'

const bg = { top: '#ffe1ab', bottom: '#fff7e0', floor: '#d6a475', scenery: 'room' as const }
const pair = [actor('panda', 'hero:sleepanda/sleep', 62, 64, 31), actor('frog', 'hero:boomfrog/idle', 101, 66, 26)]
const frog = (at: number, pose: string) => swap(at, 'frog', 'hero:boomfrog/' + pose)
const panda = (at: number, pose: string) => swap(at, 'panda', 'hero:sleepanda/' + pose)
const snore = { at: 2.7, kind: 'zzz' as const, actor: 'panda', dur: 1.5 }
const bounce = (at: number, height: number): Move[] => [
  act(at, 'ball', 'hop', 0.78, height), act(at + 0.16, 'panda', 'hop', 0.78, height * 0.75),
]

export default {
  morning: scene({
    bg, duration: 4, actors: pair,
    moves: [act(0.2, 'panda', 'squash', 1.5, -0.15), frog(1, 'point'), act(1.7, 'frog', 'hop', 0.6, 6), act(2.5, 'panda', 'squash', 1.4, -0.12), frog(3, 'idle'), act(3.2, 'frog', 'tilt', 0.7, -7)],
    fx: [{ ...snore, at: 0.2 }, snore],
    cues: [{ at: 0.4, say: '早上了，熊貓在睡。' }, sound(1.7, 'boing')],
  }),
  call: scene({
    bg, duration: 4.2, actors: pair,
    moves: [frog(0.2, 'ready'), act(0.3, 'frog', 'squash', 0.55, 0.4), frog(0.85, 'croak'),
      act(0.9, 'frog', 'shake', 1.3, 1.4), act(1.5, 'panda', 'hop', 0.8, 10), frog(2.4, 'surprised'), act(2.9, 'panda', 'squash', 1.2, -0.12), act(3.1, 'frog', 'shake', 0.4, 0.8), frog(3.8, 'idle')],
    lights: [{ at: 1.5, dur: 0.4, level: -0.3 }, { at: 1.9, level: 0, dur: 0.25 }],
    fx: [{ at: 1.5, kind: 'burst', actor: 'frog', emoji: '⚡' }, snore],
    camera: [{ at: 1.5, do: 'shake', dur: 0.4, amount: 1.6 }],
    cues: [{ at: 0.4, say: '雷蛙大叫，打雷了！' }, sound(1.5, 'rumble'), sound(2.4, 'plop')],
  }),
  'try:球': scene({
    bg, duration: 4.6, actors: [...pair, actor('ball', '⚽', 82, 71, 11, true)],
    moves: [act(0.15, 'ball', 'pop', 0.35), frog(0.55, 'surprised'),
      ...bounce(0.6, 14), ...bounce(1.55, 23), ...bounce(2.5, 36),
      act(3.55, 'ball', 'vanish', 0.3), frog(3.9, 'idle')],
    fx: [{ ...snore, at: 3.5, dur: 1 }],
    cues: [{ at: 0.35, say: '球跳三下，他也跳三下！' }, sound(0.6, 'boing'), sound(1.55, 'boing'), sound(2.5, 'boing')],
  }),
  'try:蜂': scene({
    bg, duration: 4.6, actors: [...pair, { ...actor('bee', 'prop:bee', 87, 49, 11, true), float: true }],
    moves: [{ at: 0.05, actor: 'bee', do: 'enter', from: { x: 176, y: 20 }, dur: 0.45, ease: 'out' }, move(0.5, 'bee', 56, 58, 1.25, 8), frog(1.8, 'listen'), swap(1.95, 'bee', 'prop:bee-nap'),
      { ...act(2, 'bee', 'rotateTo', 0.5, -20), pivot: 'center' }, frog(2.7, 'laugh'), act(2.8, 'frog', 'bounce', 0.9, 4), act(2.6, 'panda', 'squash', 1.2, -0.12), // 蜜蜂睡夠了，自己飛走
      swap(3.7, 'bee', 'prop:bee'), { ...act(3.7, 'bee', 'rotateTo', 0.15, 20), pivot: 'center' }, move(3.8, 'bee', -14, 18, 0.6, 5), frog(4.2, 'idle')],
    fx: [{ ...snore, actor: 'bee', at: 2.3 }],
    cues: [sound(0.05, 'whoosh'), { at: 0.4, say: '蜂飛到頭上，也睡了！' }, sound(0.5, 'whoosh'), sound(1.8, 'plop'), sound(3.8, 'whoosh')],
  }),
  'try:冰': scene({
    bg, duration: 4.6, actors: [...pair, actor('ice', 'prop:ice', 79, 69, 15, true)],
    moves: [act(0.1, 'ice', 'pop', 0.45), act(0.6, 'panda', 'shake', 0.9, 1.6), move(1.5, 'ice', 72, 71, 0.6, 4),
      frog(2, 'dizzy'), act(2.5, 'ice', 'vanish', 1.4), frog(4, 'idle')],
    fx: [snore, { at: 3.6, kind: 'burst', actor: 'ice', emoji: '💧' }],
    cues: [{ at: 0.45, say: '冰冰的！他抱起來睡！' }, sound(0.6, 'clink'), sound(3.5, 'bubble')],
  }),
  // 香味飄過來，熊貓還閉著眼睡，鼻子先聞到：頭被鼻子一下一下拉起來，聞兩口，又倒回去睡
  nose: scene({
    bg, duration: 4.3, actors: [...pair, { ...actor('scent', 'prop:scent', 14, 46, 13, true), float: true }],
    moves: [frog(0.2, 'listen'), act(0.5, 'scent', 'pop', 0.2), move(0.55, 'scent', 45, 48, 0.9),
      act(1.45, 'panda', 'rotateTo', 0.35, 14), act(2, 'panda', 'rotateTo', 0.35, 14), act(1.5, 'scent', 'tilt', 0.8, -10),
      act(2.4, 'panda', 'squash', 0.3, -0.1), act(2.7, 'panda', 'squash', 0.3, -0.1), act(2.55, 'scent', 'vanish', 0.4),
      act(3.05, 'panda', 'rotateTo', 0.3, -28), act(3.35, 'panda', 'squash', 0.4, 0.15), frog(3.2, 'giggle'), act(3.25, 'frog', 'hop', 0.4, 3), frog(3.8, 'idle'),
      { at: 0.8, actor: 'panda', do: 'squash', amount: -0.1, dur: 0.8 },
      { at: 0.9, actor: 'frog', do: 'tilt', amount: -6, dur: 0.6 },
    ],
    fx: [{ at: 1.45, kind: 'pop', actor: 'panda', emoji: '👃', dur: 1.5, scale: 1.4, dx: 2, dy: -4 }],
    cues: [{ at: 0.4, say: '熊貓沒起來，鼻子起來了！' }, sound(1.5, 'blip'), sound(2.05, 'blip'), sound(3.3, 'plop')],
  }),
  'food:竹': scene({
    bg, duration: 4.3, actors: [...pair, actor('bamboo', 'prop:bamboo-clump', 44, 63, 25, true)],
    moves: [act(0.1, 'bamboo', 'pop', 0.4), panda(0.6, 'wake'), act(0.8, 'panda', 'hop', 1, 24),
      panda(1.8, 'munch'),
      // 拿到嘴邊，一口一口變短
      swap(1.8, 'bamboo', 'prop:bamboo'), move(1.8, 'bamboo', 50, 65, 0.25), act(1.8, 'bamboo', 'rotateTo', 0.25, 12),
      ...[2.2, 2.65, 3.1].flatMap(at => [act(at, 'bamboo', 'scaleTo', 0.12, 0.7), act(at, 'panda', 'squash', 0.25, 0.1)]),
      act(3.5, 'bamboo', 'vanish', 0.12), frog(2.5, 'laugh'), act(2.6, 'frog', 'bounce', 1.3, 6)],
    fx: [2.2, 2.65, 3.1].map(at => ({ at, kind: 'burst' as const, actor: 'bamboo', emoji: '🍃', n: 3, dur: 0.4, scale: 0.6 })),
    cues: [{ at: 0.4, say: '竹子！熊貓跳起來吃！' }, sound(0.8, 'boing'), sound(2.2, 'tap'), sound(2.65, 'tap'), sound(3.1, 'tap'), sound(3.5, 'gulp')],
  }),
  'food:茶': scene({
    bg, duration: 4.8, actors: [...pair, actor('tea', 'prop:tea', 43, 69, 14, true)],
    moves: [act(0.1, 'tea', 'pop', 0.3), panda(0.8, 'wake'), move(1, 'tea', 55, 63, 0.65), act(1.7, 'tea', 'tilt', 0.8, 40),
      move(2.6, 'tea', 43, 69, 0.5), panda(3.1, 'sleep'), frog(3.2, 'dizzy'), act(3.2, 'frog', 'tilt', 1, 24), act(3.4, 'panda', 'squash', 1.2, -0.12)],
    fx: [{ ...snore, at: 3.2 }],
    cues: [{ at: 0.4, say: '是茶！他坐起來喝，再睡！' }, sound(1.8, 'gulp'), sound(3.1, 'plop')],
  }),
  'food:屁': scene({
    bg, duration: 5, actors: [...pair, actor('gas', 'prop:fart-cloud', 80, 68, 18, true)],
    moves: [act(0.15, 'gas', 'pop', 0.4), panda(0.6, 'wake'), frog(0.8, 'stinky'), panda(1.2, 'flee'),
      move(1.25, 'panda', -25, 64, 1.1, 9), act(1.5, 'gas', 'scaleTo', 1.2, 2),
      frog(2.6, 'walk'), { at: 2.6, actor: 'frog', do: 'flip' }, move(2.7, 'frog', 185, 66, 1, 10),
      // 只剩屁自己在那裡，得意地晃一晃
      act(3.7, 'gas', 'tilt', 0.5, -10), act(4.2, 'gas', 'tilt', 0.5, 10)],
    fx: [{ at: 0.5, kind: 'stink', actor: 'gas', dur: 4 }],
    cues: [{ at: 0.45, say: '是屁！熊貓跑了，雷蛙也跑了！' }, sound(0.25, 'deflate'), sound(1.3, 'whoosh'), sound(2.7, 'whoosh')],
  }),
} satisfies Scenes
