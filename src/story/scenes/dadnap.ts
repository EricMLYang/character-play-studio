import { scene } from '../scene'
import { act, actor, move, sound, swap } from '../stageMoves'
import type { Scenes } from './index'

const bg = { top: '#ffcd87', bottom: '#fff2cc', floor: '#dfaa79', scenery: 'room' as const }
const dad = (at: number, pose: string) => swap(at, 'dad', 'hero:eric/' + pose)
const frog = (at: number, pose: string) => swap(at, 'frog', 'hero:boomfrog/' + pose)
/** 太陽待的那一格（右上），剛出來時在它下面那一格 */
const SUN_X = 89.5, SUN_Y = 25.8, SUN_LOW = 35.2
/** 牆上的窗戶，太陽在外面：整本都在，換頁才不會忽然不見 */
const view = [
  { ...actor('win', 'prop:window-dawn', 85, 31, 27.5), float: true, deco: true },
  { ...actor('sun', 'prop:sun-happy', SUN_X, SUN_Y, 7), float: true, deco: true, pivot: 'center' as const },
  // 鏤空的窗框蓋在太陽前面，太陽才像在窗外
  { ...actor('frame', 'prop:window-frame', 85, 31, 27.5), float: true, deco: true },
]
const asleep = [...view, actor('dad', 'hero:eric/sleep', 65, 63, 33), actor('frog', 'hero:boomfrog/idle', 104, 66, 25)]
const awake = [...view, actor('dad', 'hero:eric/idle', 65, 63, 33), actor('frog', 'hero:boomfrog/flat', 104, 66, 25)]
const snore = { at: 2.9, kind: 'zzz' as const, actor: 'dad', dur: 1.3 }
const bolts = { at: 1.1, kind: 'burst' as const, actor: 'frog', emoji: '⚡', n: 7 }

export default {
  nap: scene({
    bg, duration: 4.6, actors: asleep.map((a) => ({ ...a, ...(a.id === 'sun' ? { y: SUN_LOW } : {}), deco: false })),
    moves: [move(0.15, 'sun', SUN_X, SUN_Y, 1.4), frog(0.9, 'point'), act(1.6, 'dad', 'squash', 1.5, -0.18),
      act(1.5, 'sun', 'spin', 1.2), frog(2.8, 'ponder'), frog(4.1, 'idle'),
      { at: 3.2, actor: 'frog', do: 'tilt', amount: -7, dur: 0.7 },
      { at: 3.3, actor: 'dad', do: 'squash', amount: -0.1, dur: 1.1 },
    ],
    fx: [{ ...snore, at: 0.1 }, snore],
    cues: [{ at: 0.35, say: '太陽起來了，爸爸沒起來。' }, sound(0.3, 'blip'), sound(2.4, 'plop')],
  }),
  call: scene({
    bg, duration: 4.5, actors: asleep,
    moves: [frog(0.2, 'ready'), act(0.2, 'frog', 'squash', 0.6, 0.3), frog(0.8, 'croak'),
      act(0.9, 'frog', 'shake', 1, 1.3), dad(1.4, 'surprised'), act(1.4, 'dad', 'hop', 1.3, 19),
      dad(2.7, 'sleep'), act(2.7, 'dad', 'squash', 0.45, 0.4), frog(2.8, 'dizzy'), frog(4.1, 'idle'),
      { at: 3.3, actor: 'dad', do: 'squash', amount: -0.1, dur: 1 },
      { at: 3.4, actor: 'frog', do: 'tilt', amount: 8, dur: 0.6 },
    ],
    fx: [bolts, snore], camera: [{ at: 1.4, do: 'shake', amount: 1.5, dur: 0.4 }],
    cues: [{ at: 0.35, say: '雷蛙一叫，爸爸跳起來！' }, sound(1.1, 'rumble'), sound(1.4, 'boing'), sound(2.7, 'bonk')],
  }),
  'trick:吃': scene({
    bg, duration: 4.5, actors: [...asleep, actor('food', 'prop:dumpling', 42, 66, 16, true)],
    moves: [act(0.1, 'food', 'pop', 0.35), dad(0.65, 'drool'), move(0.75, 'food', 55, 64, 0.8, 8), act(0.75, 'food', 'scaleTo', 0.8, 0.6),
      swap(1.6, 'food', 'prop:dumpling-bite'), act(1.6, 'dad', 'squash', 0.25, 0.12), act(1.85, 'food', 'scaleTo', 0.12, 0.7),
      act(1.85, 'dad', 'squash', 0.25, 0.12), act(2.1, 'food', 'vanish', 0.1), dad(2.1, 'full'), act(2.1, 'dad', 'squash', 0.4, 0.2),
      dad(2.7, 'sleep'), frog(2.7, 'surprised'), frog(4.1, 'idle'),
      { at: 3.2, actor: 'dad', do: 'squash', amount: -0.1, dur: 1.1 },
      { at: 3.4, actor: 'frog', do: 'shake', amount: 0.7, dur: 0.4 },
    ],
    fx: [snore], cues: [{ at: 0.4, say: '爸爸吃一個餃子，再睡！' }, sound(0.15, 'plop'), sound(1.8, 'gulp')],
  }),
  'trick:跑': scene({
    bg, duration: 4.4, actors: [...asleep, { ...actor('dream', '💭', 65, 37, 17, true), float: true }, { ...actor('food', 'prop:dumpling', 65, 35.5, 9, true), float: true }],
    moves: [dad(0.2, 'dash'), act(0.25, 'dream', 'pop', 0.4), act(0.35, 'food', 'pop', 0.4), move(0.5, 'dad', 29, 63, 1),
      move(0.95, 'dream', 29, 37, 1), move(0.95, 'food', 29, 35.5, 1), { at: 1.5, actor: 'dad', do: 'flip' }, move(1.6, 'dad', 65, 63, 1.15),
      move(2, 'dream', 105, 40, 1.15), move(2, 'food', 105, 38.5, 1.15), { at: 2.8, actor: 'dad', do: 'flip' }, dad(2.8, 'sleep'),
      frog(3, 'scared'), act(3.2, 'dream', 'vanish', 0.4), act(3.2, 'food', 'vanish', 0.4), frog(4, 'idle')],
    fx: [snore], cues: [{ at: 0.4, say: '爸爸跑了，夢也跑了！' }, sound(0.5, 'whoosh'), sound(2, 'slide'), sound(3.2, 'poof')],
  }),
  'trick:笑': scene({
    bg, duration: 4.4, actors: asleep,
    moves: [dad(0.25, 'laugh'), act(0.3, 'dad', 'bounce', 2.2, 6), frog(1.4, 'laugh'), act(1.4, 'frog', 'bounce', 2.2, 10),
      dad(2.65, 'sleep'), frog(3.7, 'surprised'), frog(4.2, 'idle')],
    fx: [{ at: 0.5, kind: 'burst', actor: 'dad', emoji: '😂', n: 4 }, snore],
    cues: [{ at: 0.4, say: '爸爸一笑，雷蛙也笑了！' }, sound(0.4, 'hic'), sound(1.5, 'boing'), sound(2.7, 'plop')],
  }),
  tired: scene({
    bg, duration: 4.4, actors: asleep,
    moves: [frog(0.3, 'dizzy'), act(0.5, 'frog', 'tilt', 1, 22), frog(1.6, 'flat'), dad(2, 'yawn'),
      act(2.1, 'dad', 'hop', 0.8, 9), dad(3, 'happy'), dad(4, 'idle'),
      { at: 3.15, actor: 'dad', do: 'hop', amount: 4, dur: 0.4 },
      { at: 3.5, actor: 'frog', do: 'squash', amount: 0.12, dur: 0.6 },
    ],
    fx: [{ at: 1.6, kind: 'puff', actor: 'frog' }], cues: [{ at: 0.4, say: '雷蛙好累，爸爸起來了！' }, sound(1.6, 'plop'), sound(2.1, 'boing')],
  }),
  'turn:睡': scene({
    bg, duration: 4.6, actors: awake,
    moves: [frog(0.2, 'sleep'), act(0.5, 'frog', 'squash', 1.2, -0.15), dad(1.1, 'listen'), dad(2.1, 'scared'),
      act(2.1, 'dad', 'hop', 1.1, 19), dad(3.2, 'dizzy'), act(3.3, 'dad', 'tilt', 1, 16)],
    fx: [{ at: 0.5, kind: 'bubble', actor: 'frog', emoji: '⛈️', dur: 2.8 }, { ...bolts, at: 2.1 }],
    cues: [{ at: 0.4, say: '雷蛙睡了，夢裡在打雷！' }, sound(2.1, 'rumble'), sound(3.2, 'bonk')],
  }),
  'turn:叫': scene({
    bg, duration: 4.2, actors: awake,
    moves: [frog(0.2, 'croak'), act(0.3, 'frog', 'shake', 1, 1.4), dad(1.15, 'scared'), move(1.2, 'dad', 56, -30, 1.4),
      act(1.2, 'dad', 'spin', 1.4), frog(2.3, 'surprised'), frog(3, 'laugh'), act(3, 'frog', 'hop', 0.8, 8)],
    fx: [bolts, { at: 1.2, kind: 'puff', actor: 'dad' }],
    cues: [{ at: 0.4, say: '雷蛙一叫，爸爸飛上天！' }, sound(1, 'rumble'), sound(1.35, 'whoosh')],
  }),
  'turn:跳': scene({
    bg, duration: 4.5, actors: awake,
    moves: [frog(0.15, 'ready'), frog(0.55, 'happy'), move(0.55, 'frog', 65, 40, 1.3, 14),
      dad(1.85, 'surprised'), act(1.85, 'dad', 'squash', 0.35, 0.22), frog(2.2, 'sleep'), dad(3, 'dizzy'),
      { at: 3.3, actor: 'dad', do: 'tilt', amount: 5, dur: 1 },
      { at: 3.3, actor: 'frog', do: 'squash', amount: -0.1, dur: 1 },
    ],
    fx: [{ ...snore, actor: 'frog' }], cues: [{ at: 0.4, say: '雷蛙跳到爸爸頭上睡！' }, sound(0.55, 'boing'), sound(1.85, 'bonk')],
  }),
} satisfies Scenes
