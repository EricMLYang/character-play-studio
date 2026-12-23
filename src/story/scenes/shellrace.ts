import { scene } from '../scene'
import { act, actor, move, sound, swap } from '../stageMoves'
import type { Scenes } from './index'

import type { Move } from '../../anim/clip'

const bg = { top: '#88d7fb', bottom: '#fff5cb', floor: '#e79474', scenery: 'track' as const }
const turtle = (at: number, pose: string) => swap(at, 'turtle', 'hero:ironturtle/' + pose)
const start = actor('turtle', 'hero:ironturtle/idle', 99, 65, 28)
const track = (emoji: string) => [start, { ...actor('ride', emoji, 99, 70, 15, true), pivot: 'center' as const }]
const mount = [turtle(0.1, 'balance'), move(0.1, 'turtle', 99, 52, 0.6, 9), act(0.18, 'ride', 'pop', 0.4)]
const rolling = [
  actor('turtle', 'hero:ironturtle/balance', 78, 52, 28),
  { ...actor('ride', '⚽', 78, 70, 15), pivot: 'center' as const },
]
function roll(at: number, x: number, dur: number): Move[] {
  return [move(at, 'turtle', x, 52, dur), move(at, 'ride', x, 70, dur), act(at, 'ride', 'spin', dur, -360)]
}
const dust = { at: 0.6, kind: 'puff' as const, actor: 'ride', dx: 10, dur: 0.7 }

export default {
  race: scene({
    bg, duration: 4.4, actors: [actor('turtle', 'hero:ironturtle/walk', 119, 65, 28), actor('cat', 'prop:leopard-run', 88, 65, 34)],
    moves: [move(0.15, 'cat', -23, 66, 1.45), act(0.15, 'cat', 'bounce', 1.45, 6),
      move(0.2, 'turtle', 99, 65, 3.1), turtle(3.3, 'surprised'), turtle(4, 'idle')],
    fx: [{ at: 0.3, kind: 'puff', actor: 'cat' }, { at: 2, kind: 'sweat', actor: 'turtle' }],
    cues: [{ at: 0.35, say: '豹跑好快，鐵甲龜好慢！' }, sound(0.3, 'whoosh'), sound(2, 'tap'), sound(3, 'tap')],
  }),
  'ride:瓜': scene({
    bg, duration: 4.7, actors: track('prop:watermelon'),
    moves: [...mount, move(0.8, 'ride', 20, 70, 1.9), act(0.8, 'ride', 'spin', 1.9, -360),
      turtle(0.9, 'slip'), move(0.9, 'turtle', 95, 65, 0.4), turtle(1.3, 'dash'), move(1.3, 'turtle', 57, 65, 1.5),
      act(2.6, 'ride', 'vanish', 0.3), turtle(2.8, 'dizzy'), { at: 3.2, actor: 'turtle', do: 'flip' },
      turtle(3.2, 'walk'), move(3.2, 'turtle', 99, 65, 1), { at: 4.2, actor: 'turtle', do: 'flip' }, turtle(4.2, 'idle')],
    fx: [{ ...dust, at: 1 }, { at: 2.5, kind: 'sweat', actor: 'turtle' }],
    cues: [{ at: 0.45, say: '瓜跑了，鐵甲龜在後面跑！' }, sound(0.8, 'slide'), sound(1.3, 'bonk'), sound(3.2, 'tap')],
  }),
  'ride:蛋': scene({
    bg, duration: 4.3, actors: track('prop:egg'),
    moves: [...mount, act(0.7, 'ride', 'shake', 0.45, 1.5), swap(1.15, 'ride', 'prop:egg-chick'), turtle(1.15, 'surprised'),
      move(1.2, 'ride', 76, 70, 0.55, 9), move(1.45, 'turtle', 99, 65, 0.4), swap(1.8, 'ride', 'prop:chick'),
      { at: 1.8, actor: 'ride', do: 'scaleTo', amount: 1.3, dur: 0.2 }, move(1.8, 'ride', -15, 70, 1.45), act(1.8, 'ride', 'bounce', 1.45, 8), turtle(2.4, 'point'), turtle(3.8, 'idle')],
    fx: [{ at: 1.15, kind: 'burst', actor: 'ride', emoji: '✨' }],
    cues: [{ at: 0.45, say: '蛋開了，小鳥跑最前面！' }, sound(1.15, 'crack'), sound(1.8, 'whoosh')],
  }),
  'ride:球': scene({
    bg, duration: 4, actors: track('⚽'),
    moves: [...mount, act(0.8, 'turtle', 'squash', 0.5, 0.3), move(1.3, 'ride', 78, 70, 1.7, 22),
      act(1.3, 'ride', 'spin', 1.7, -360), move(1.3, 'turtle', 78, 52, 1.7, 22), act(3, 'turtle', 'squash', 0.5, 0.3)],
    fx: [{ ...dust, at: 1.3 }, { ...dust, at: 3 }],
    cues: [{ at: 0.4, say: '腳一推，球和龜一起飛！' }, sound(0.7, 'tap'), sound(1.3, 'boing'), sound(3, 'plop')],
  }),
  win: scene({
    bg, duration: 4.5, actors: [...rolling, actor('cat', 'prop:leopard-run', 42, 65, 33, true), actor('flag', '🏁', 34, 64, 26, true)],
    moves: [{ at: 0.02, actor: 'cat', do: 'enter', from: { x: 190, y: 65 }, dur: 0.5, ease: 'out' }, ...roll(0.3, 60, 1.4), move(0.6, 'cat', 130, 66, 1.85),
      act(0.5, 'cat', 'bounce', 1.8, 5), act(1.8, 'flag', 'pop', 0.3), move(2.1, 'flag', 132, 64, 1.35),
      act(2.4, 'cat', 'vanish', 0.35), ...roll(2, 78, 1.8), act(3.4, 'flag', 'vanish', 0.3)],
    fx: [dust, { at: 2.45, kind: 'burst', actor: 'turtle', emoji: '🎉' }],
    cues: [sound(0.05, 'whoosh'), { at: 0.4, say: '鐵甲龜在最前面！太快了！' }, sound(0.5, 'slide'), sound(2.5, 'cheer')],
  }),
  stop: scene({
    bg, duration: 3.6, actors: rolling,
    moves: [...roll(0, 59, 1.4), turtle(0.4, 'scared'), act(0.4, 'turtle', 'tilt', 1.4, 22),
      ...roll(1.5, 78, 1.8), turtle(2, 'reach'), turtle(3.3, 'balance')],
    fx: [dust, { at: 1.5, kind: 'sweat', actor: 'turtle' }],
    cues: [{ at: 0.5, say: '誰能拉他？' }, sound(0.3, 'slide'), sound(1.6, 'whoosh')],
  }),
  'help:蟹': scene({
    bg, duration: 4.2, actors: [...rolling, actor('crab', 'prop:crab', 108, 68, 24, true)],
    moves: [{ at: 0.05, actor: 'crab', do: 'enter', from: { x: 182, y: 68 }, dur: 0.5, ease: 'out' }, move(0.55, 'crab', 90, 69, 0.6, 5), move(1.2, 'crab', 118, 69, 0.65),
      move(1.2, 'ride', 105, 70, 0.65), turtle(1.3, 'slip'), move(1.35, 'turtle', -24, 58, 1.65, 25),
      act(1.35, 'turtle', 'spin', 1.65), swap(1.1, 'crab', 'prop:crab-pinch'), swap(2, 'crab', 'prop:crab'), act(3, 'crab', 'hop', 0.7, 10)],
    fx: [{ ...dust, at: 1.2 }],
    cues: [sound(0.05, 'whoosh'), { at: 0.45, say: '蟹一拉球，龜飛走了！' }, sound(1.2, 'clink'), sound(1.4, 'whoosh'), sound(3, 'boing')],
  }),
  'help:豹': scene({
    bg, duration: 5, actors: [...rolling, actor('cat', 'prop:leopard-run', 116, 65, 28, true)],
    moves: [{ at: 0.05, actor: 'cat', do: 'enter', from: { x: 190, y: 65 }, dur: 0.5, ease: 'out' }, move(0.55, 'cat', 78, 32, 1.25, 16), swap(1.8, 'cat', 'prop:leopard-happy'), act(1.8, 'turtle', 'squash', 0.45, 0.3),
      ...roll(2.25, 42, 2.1), move(2.25, 'cat', 42, 32, 2.1), act(4.4, 'cat', 'hop', 0.4, 4)],
    fx: [{ ...dust, at: 2.25 }, { at: 3.4, kind: 'burst', actor: 'cat', emoji: '🎉' }],
    cues: [sound(0.05, 'whoosh'), { at: 0.45, say: '豹跳上來，一起跑到最前面！' }, sound(0.55, 'boing'), sound(1.8, 'bonk'), sound(3.3, 'cheer')],
  }),
  'help:蛙': scene({
    bg, duration: 4.7, actors: [...rolling, { ...actor('frog', 'hero:boomfrog/ready', 47, 65, 28, true), flip: true }],
    moves: [{ at: 0.05, actor: 'frog', do: 'enter', from: { x: -24, y: 65 }, dur: 0.55, ease: 'out', arc: 14 }, swap(0.85, 'frog', 'hero:boomfrog/croak'), act(0.9, 'frog', 'shake', 0.8, 1.5),
      turtle(1.2, 'scared'), act(1.2, 'turtle', 'hop', 0.8, 12), { at: 1.6, actor: 'turtle', do: 'flip' },
      ...roll(2, 134, 1.9), swap(2.6, 'frog', 'hero:boomfrog/laugh'), act(2.7, 'frog', 'bounce', 1.5, 7)],
    fx: [{ at: 1, kind: 'burst', actor: 'frog', emoji: '⚡' }, { ...dust, at: 2 }],
    cues: [sound(0.05, 'whoosh'), { at: 0.35, say: '雷蛙一叫，龜就回頭跑！' }, sound(1, 'rumble'), sound(1.3, 'boing'), sound(2, 'whoosh')],
  }),
} satisfies Scenes
