import type { Actor, Cue, Move } from '../../anim/clip'
import { scene } from '../scene'
import type { Scenes } from './index'

// 蛋是第一位客人。兩位老闆隔著桌子傳餅，等到最後才看見點菜的是誰。
const horse = { id: 'flyking', emoji: 'hero:flyking/idle', x: 56, y: 64, size: 29 }
const train = { id: 'trainmachine', emoji: 'hero:trainmachine/idle', x: 107, y: 65, size: 27 }
const table = { id: 'table', emoji: 'prop:table', x: 81, y: 69, size: 25 }
const pan = { id: 'pan', emoji: 'prop:pan', x: 66, y: 61, size: 16 }
const egg = { id: 'egg', emoji: '🥚', x: 79, y: 57, size: 10 }
const cake = { id: 'cake', emoji: 'prop:pancake', x: 66, y: 56, size: 14, pivot: 'center' as const }
const cooks = [horse, train, table, pan, egg]
const ready = [...cooks, cake]
const across = [...cooks, { ...cake, x: 101, y: 59 }]
const served = [...cooks, { ...cake, x: 71, y: 59 }]
const pose = (at: number, a: Actor, name: string): Move => ({ at, actor: a.id, do: 'swap', emoji: 'hero:' + a.id + '/' + name })
const fly = (at: number, a: Actor, x: number, y: number, dur: number, arc = 0): Move =>
  ({ at, actor: a.id, do: 'moveTo', to: { x, y }, dur, arc })
const hop = (at: number, a: Actor, amount: number): Move => ({ at, actor: a.id, do: 'hop', amount, dur: 0.5 })
const tilt = (at: number, a: Actor, amount: number): Move => ({ at, actor: a.id, do: 'tilt', amount, dur: 0.5 })
const sfx = (at: number, sound: Extract<Cue, { sfx: string }>['sfx']): Cue => ({ at, sfx: sound })
function page(actors: Actor[], say: string, moves: Move[], sounds: Cue[]) {
  return scene({ actors, moves, duration: 5.6,
    bg: { top: '#ffdab3', bottom: '#fff4cc', floor: '#c8956e', scenery: 'room' },
    cues: [{ at: 0.6, say }, ...sounds] })
}
const scenes: Scenes = {
  knock: page([...cooks.slice(0, 4), { ...egg, x: 24, y: 72 }], '一早，一個蛋在門口跳。', [
    hop(0.25, egg, 5), hop(0.9, egg, 8), pose(1.5, horse, 'listen'), pose(1.8, train, 'peek'),
    fly(2.1, egg, 43, 72, 0.65, 9), fly(2.85, egg, 79, 57, 0.85, 22), tilt(4, egg, 16),
    pose(4.5, horse, 'idle'), pose(4.7, train, 'idle'),
  ], [sfx(0.73, 'tap'), sfx(1.38, 'tap'), sfx(3.7, 'plop')]),
  order: page([...cooks, { ...cake, hidden: true }], '蛋說，我要一個餅！', [
    tilt(0.5, egg, 16), hop(1.05, egg, 4), pose(1.5, train, 'surprised'), pose(2, horse, 'lift'),
    { at: 2.2, actor: 'cake', do: 'pop' }, tilt(2.8, pan, 10), hop(2.8, cake, 3),
    pose(4, horse, 'idle'), pose(4.4, train, 'idle'),
  ], [sfx(1.05, 'blip'), sfx(2.2, 'poof')]),
  'toss:大': page(ready, '餅飛上天，回來變帽子！', [
    pose(0.2, horse, 'throw'), tilt(0.3, pan, -32), fly(0.4, cake, 81, 7, 0.65),
    { at: 0.45, actor: 'cake', do: 'spin', times: 2, dur: 0.75 }, pose(1.2, train, 'peek'),
    fly(1.55, cake, 57, 43, 0.65), pose(2.2, horse, 'doubt'), pose(2.6, train, 'laugh'),
    tilt(3.4, horse, 15), fly(3.6, cake, 66, 56, 0.65, 4), pose(4.5, horse, 'idle'), pose(4.65, train, 'idle'),
  ], [sfx(0.4, 'whoosh'), sfx(2.2, 'bonk'), sfx(4.25, 'plop')]),
  'toss:小': page(ready, '小力一丟，火車接到餅！', [
    pose(0.3, horse, 'throw'), tilt(0.55, pan, -12), fly(0.7, cake, 101, 59, 1, 14),
    pose(1.15, train, 'reach'), pose(1.75, train, 'hold'), hop(2.2, egg, 5),
    tilt(3.3, cake, 13), pose(4.2, horse, 'idle'),
  ], [sfx(0.7, 'whoosh'), sfx(1.7, 'plop')]),
  pass: page(across, '火車說，人馬，你來接！', [
    pose(0.2, train, 'hold'), pose(0.7, horse, 'listen'), hop(1.4, cake, 4),
    pose(2.1, horse, 'reach'), tilt(3, egg, -16), hop(3.8, cake, 7), pose(4.6, horse, 'idle'),
  ], [sfx(1.85, 'tap'), sfx(4.25, 'tap')]),
  'catch:手': page(across, '人馬用手接，餅在手上跳！', [
    pose(0.2, train, 'throw'), pose(0.45, horse, 'reach'), fly(0.35, cake, 64, 59, 0.8, 17),
    hop(1.25, cake, 12), hop(1.9, cake, 8), hop(2.6, cake, 4), pose(3.3, horse, 'hold'),
    fly(3.6, cake, 71, 59, 0.6), pose(4.2, train, 'idle'), pose(4.55, horse, 'idle'),
  ], [sfx(0.4, 'whoosh'), sfx(1.25, 'boing'), sfx(1.9, 'boing'), sfx(2.6, 'blip')]),
  'catch:嘴': page(across, '人馬用嘴接，好大一個餅臉！', [
    pose(0.2, train, 'throw'), pose(0.45, horse, 'hungry'), fly(0.35, cake, 56, 56, 0.8, 14),
    { at: 1.2, actor: 'cake', do: 'scaleTo', amount: 1.65, dur: 0.3 },
    pose(1.6, train, 'laugh'), tilt(2, cake, 20), tilt(2.7, cake, -18), pose(3.25, horse, 'blow'),
    fly(3.4, cake, 71, 59, 0.65, 6), { at: 3.4, actor: 'cake', do: 'scaleTo', amount: 1 / 1.65, dur: 0.5 },
    pose(4.2, train, 'idle'), pose(4.55, horse, 'idle'),
  ], [sfx(0.4, 'whoosh'), sfx(1.15, 'plop'), sfx(3.4, 'poof')]),
  serve: page(served, '給你餅！蛋裡是誰？', [
    pose(0.3, horse, 'point'), tilt(1.2, egg, 15), tilt(1.9, egg, -20),
    pose(2.5, train, 'listen'), { at: 2.9, actor: 'egg', do: 'shake', amount: 1.6, dur: 1 },
    pose(4.15, horse, 'idle'), pose(4.4, train, 'idle'),
  ], [sfx(1.25, 'tap'), sfx(1.95, 'tap'), sfx(3.7, 'crack')]),
  chick: page([...served, { id: 'bird', emoji: '🐤', x: 80, y: 55, size: 14, hidden: true }], '小鳥吃了餅，把蛋皮給人馬！', [
    { at: 0.3, actor: 'bird', do: 'pop' }, { at: 0.3, actor: 'egg', do: 'swap', emoji: '🥚', half: 'bottom' },
    fly(0.45, egg, 86, 60, 0.55, 6), fly(1, cake, 78, 55, 0.45), { at: 1.5, actor: 'cake', do: 'vanish' },
    { at: 2.1, actor: 'bird', do: 'hop', amount: 6 }, fly(2.6, egg, 56, 42, 0.8, 18),
    { at: 2.6, actor: 'egg', do: 'rotateTo', amount: 180, pivot: 'center', dur: 0.8 },
    pose(3.45, horse, 'surprised'), pose(3.8, train, 'laugh'), pose(4.6, horse, 'smug'),
  ], [sfx(0.35, 'crack'), sfx(1.5, 'gulp'), sfx(3.4, 'plop'), sfx(4.5, 'cheer')]),
}
export default scenes
