import { scene } from '../scene'
import { act, actor, move, sound, swap } from '../stageMoves'
import type { Scenes } from './index'

import type { Move } from '../../anim/clip'

const bg = { top: '#8fcdff', bottom: '#fff5ce', floor: '#ace38d', scenery: 'hills' as const }
const goat = (at: number, pose: string) => swap(at, 'goat', 'hero:climbgoat/' + pose)
const turtle = (at: number, pose: string) => swap(at, 'turtle', 'hero:ironturtle/' + pose)
const start = [actor('turtle', 'hero:ironturtle/shell', 74, 62, 35), actor('goat', 'hero:climbgoat/idle', 108, 66, 25)]
const riding = [actor('turtle', 'hero:ironturtle/peek', 74, 62, 35), actor('goat', 'hero:climbgoat/perch', 74, 49, 25)]
const side = [riding[0], start[1]]
const dust = { at: 1.3, kind: 'puff' as const, actor: 'turtle', dx: 10 }
const climb = (at: number): Move[] => [goat(at, 'climb'), move(at, 'goat', 74, 49, 1, 13), goat(at + 1, 'perch')]
const ride = (at: number, x: number, dur: number, arc = 0) => [
  move(at, 'turtle', x, 62, dur, arc), move(at, 'goat', x, 49, dur, arc),
]

export default {
  hill: scene({
    bg, duration: 3.9, actors: start,
    moves: [goat(0.2, 'point'), act(0.6, 'goat', 'hop', 0.7, 6), goat(1.6, 'charge'),
      act(1.7, 'goat', 'shake', 1, 1), act(2.4, 'turtle', 'tilt', 0.85, 8), goat(3.2, 'idle')],
    fx: [{ at: 0.7, kind: 'bubble', actor: 'goat', emoji: '⛰️', dur: 1.7 }],
    cues: [{ at: 0.35, say: '山羊想爬小山。' }, sound(0.6, 'boing'), sound(2.4, 'clink')],
  }),
  up: scene({
    bg, duration: 4.4, actors: start,
    moves: [...climb(0.2), turtle(1.3, 'peek'), goat(1.4, 'scared'), act(1.4, 'goat', 'hop', 1.2, 16),
      goat(2.6, 'perch'), ...ride(2.7, 68, 0.65), ...ride(3.35, 74, 0.65)],
    fx: [{ at: 1.35, kind: 'burst', actor: 'turtle', emoji: '❗', n: 4 }],
    cues: [{ at: 0.85, say: '小山有頭！是鐵甲龜！' }, sound(0.2, 'boing'), sound(1.3, 'blip'), sound(1.5, 'boing')],
  }),
  'ride:快': scene({
    bg, duration: 4.5, actors: riding,
    moves: [move(0.25, 'turtle', 37, 62, 0.6), goat(0.45, 'surprised'), move(0.65, 'goat', 83, 66, 0.55),
      goat(1.2, 'walk'), move(1.2, 'goat', 63, 66, 1.3), move(2.45, 'turtle', 74, 62, 1.2),
      goat(2.5, 'happy'), move(2.5, 'goat', 74, 49, 1.15, 20), goat(3.65, 'perch'),
      { at: 3.85, actor: 'goat', do: 'tilt', amount: -8, dur: 0.6 },
    ],
    fx: [{ ...dust, at: 0.25 }, { at: 1.3, kind: 'sweat', actor: 'goat' }],
    cues: [{ at: 0.4, say: '太快了，山羊在後面！' }, sound(0.25, 'whoosh'), sound(1.2, 'plop'), sound(2.5, 'boing')],
  }),
  'ride:慢': scene({
    bg, duration: 4.6, actors: [...riding, actor('bug', 'prop:caterpillar', 115, 72, 12, true)],
    moves: [act(0.15, 'bug', 'pop', 0.35), ...ride(0.2, 71, 2.9), move(0.55, 'bug', 37, 72, 2.65),
      act(0.55, 'bug', 'bounce', 2.65, 4), goat(1.8, 'surprised'), goat(2.6, 'dizzy'),
      act(3.2, 'bug', 'vanish', 0.55), goat(3.6, 'perch'), ...ride(3.6, 74, 0.7)],
    fx: [{ at: 2.7, kind: 'sweat', actor: 'goat' }],
    cues: [{ at: 0.4, say: '好慢，蟲都爬到前面了！' }, sound(0.2, 'plop'), sound(1.8, 'blip'), sound(3.2, 'poof')],
  }),
  'ride:高': scene({
    bg, duration: 4.4, actors: [...riding, { ...actor('cloud', 'prop:cloud-snack', 74, 18, 19, true), float: true }],
    moves: [act(0.1, 'cloud', 'pop', 0.45), ...ride(0.5, 74, 2.4, 12), goat(1.4, 'surprised'),
      move(1.7, 'cloud', 74, 33, 1.2), act(2.9, 'turtle', 'squash', 0.35, 0.25), goat(3.15, 'bleat'),
      move(3.2, 'cloud', 111, 22, 0.65), act(3.8, 'cloud', 'vanish', 0.4), goat(4, 'perch')],
    fx: [{ ...dust, at: 2.9 }], cues: [{ at: 0.45, say: '好高，山羊頭上有雲！' }, sound(0.5, 'boing'), sound(2.9, 'bonk'), sound(3.2, 'whoosh')],
  }),
  ready: scene({
    bg, duration: 3.9, actors: riding,
    moves: [goat(0.25, 'bleat'), act(0.45, 'goat', 'shake', 0.8, 0.8), goat(1.45, 'happy'),
      move(1.45, 'goat', 108, 66, 1.15, 12), goat(2.6, 'show'), act(2.6, 'goat', 'squash', 0.45, 0.3), goat(3.6, 'idle')],
    cues: [{ at: 0.35, say: '山羊說，我也會！' }, sound(1.45, 'boing'), sound(2.6, 'clink')],
  }),
  'show:飛': scene({
    bg, duration: 4.8, actors: side,
    moves: [goat(0.2, 'charge'), goat(0.65, 'show'), move(0.65, 'goat', 94, 27, 1.15),
      turtle(1.8, 'surprised'), turtle(2.35, 'happy'), move(2.35, 'turtle', 59, 33, 1),
      act(3.4, 'goat', 'tilt', 1.1, -17), act(3.4, 'turtle', 'tilt', 1.1, 17)],
    fx: [{ ...dust, actor: 'goat', at: 0.7 }, { ...dust, at: 2.4 }, { at: 3.45, kind: 'burst', actor: 'turtle', emoji: '✨' }],
    cues: [{ at: 0.35, say: '山羊飛上天，鐵甲龜也飛了！' }, sound(0.65, 'whoosh'), sound(2.35, 'whoosh'), sound(3.5, 'cheer')],
  }),
  'show:爬': scene({
    bg, duration: 4.1, actors: side,
    moves: [...climb(0.2), act(1.3, 'goat', 'tilt', 0.65, -32), goat(1.95, 'scared'),
      move(1.95, 'goat', 45, 66, 0.95, 6), { ...act(1.95, 'goat', 'rotateTo', 0.95, -180), pivot: 'center' },
      act(2.9, 'goat', 'shake', 0.75, 1), turtle(3, 'laugh')],
    fx: [{ ...dust, at: 2.9, actor: 'goat' }],
    cues: [{ at: 0.4, say: '山羊爬上去，頭下腳上！' }, sound(0.2, 'boing'), sound(2, 'slide'), sound(2.9, 'bonk')],
  }),
  'show:丟': scene({
    bg, duration: 4.6, actors: [...side, actor('ball', '⚽', 99, 64, 13, true)],
    moves: [act(0.15, 'ball', 'pop', 0.4), goat(0.65, 'throw'), move(0.7, 'ball', 74, 51, 0.95, 18),
      act(1.65, 'turtle', 'squash', 0.4, 0.3), move(1.65, 'ball', 103, 61, 0.8, 11),
      goat(2.45, 'dizzy'), move(2.45, 'goat', 139, 66, 1.25, 24), act(2.45, 'goat', 'spin', 1.25),
      move(2.45, 'ball', 95, 70, 0.8, 8), turtle(3.5, 'laugh'),
      { at: 3.95, actor: 'turtle', do: 'bounce', amount: 3, times: 2, dur: 0.6 },
    ],
    fx: [{ at: 2.45, kind: 'burst', actor: 'goat', emoji: '💥' }],
    cues: [{ at: 0.45, say: '山羊丟球，球把山羊打飛了！' }, sound(0.7, 'whoosh'), sound(1.65, 'clink'), sound(2.45, 'boing'), sound(3.7, 'bonk')],
  }),
} satisfies Scenes
