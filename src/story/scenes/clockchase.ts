import type { Actor, Cue, Move } from '../../anim/clip'
import { scene } from '../scene'
import type { Scenes } from './index'

// 小鼠偷走的鐘偏偏會響。快車追過頭，慢車才聽得見贓物在哪裡。
const mouse = { id: 'mouse', emoji: 'hero:mouse/sneak', x: 102, y: 68, size: 21 }
const clock = { id: 'clock', emoji: 'prop:alarm-clock', x: 95, y: 71, size: 13 }
const train = { id: 'trainmachine', emoji: 'hero:trainmachine/idle', x: 63, y: 64, size: 30 }
const horse = { id: 'flyking', emoji: 'hero:flyking/idle', x: 58, y: 47, size: 21 }
const bun = { id: 'bun', emoji: 'prop:bao', x: 91, y: 37, size: 12, hidden: true }
const street = [train, horse, mouse, clock]
const move = (at: number, a: Actor, x: number, y: number, dur: number): Move =>
  ({ at, actor: a.id, do: 'moveTo', to: { x, y }, dur })
const pose = (at: number, a: Actor, name: string): Move =>
  ({ at, actor: a.id, do: 'swap', emoji: 'hero:' + a.id + '/' + name })
const hop = (at: number, a: Actor, amount: number): Move => ({ at, actor: a.id, do: 'hop', amount, dur: 0.55 })
const shake = (at: number, a: Actor, amount: number, dur: number): Move => ({ at, actor: a.id, do: 'shake', amount, dur })
const sound = (at: number, sfx: Extract<Cue, { sfx: string }>['sfx']): Cue => ({ at, sfx })
function act(actors: Actor[], say: string, moves: Move[], sounds: Cue[]) {
  return scene({ bg: { top: '#bce4f8', bottom: '#fff1d5', floor: '#e0ba91', scenery: 'city' },
    duration: 6, actors, moves, cues: [{ at: 0.55, say }, ...sounds] })
}

// 選馬或車，兩位搭檔都會接住東西。接完站回街邊，下一頁一起送鐘回家。
const landed = [{ ...train, x: 77 }, { ...horse, x: 92, y: 66 }, { ...mouse, x: 104 }, { ...clock, x: 77, y: 51 }]
function catchBoth(horseFirst: boolean) {
  const hands = horseFirst ? 0.25 : 1.55
  const wheels = horseFirst ? 1.55 : 0.25
  return act(street, horseFirst ? '人馬抱小鼠，小鼠抱人馬！' : '火車接到鐘，變大鐘車！', [
    move(hands, horse, 92, 66, 0.55), hop(hands, mouse, 12), move(hands, mouse, 104, 68, 0.55),
    pose(hands + 0.55, horse, 'hug'), pose(hands + 0.6, mouse, 'hug'),
    move(wheels, train, 77, 64, 0.5), move(wheels, clock, 83, 32, 0.35),
    move(wheels + 0.35, clock, 77, 51, 0.35), pose(wheels + 0.7, train, 'surprised'),
    shake(3, clock, 1, 0.6), pose(4, train, 'happy'), hop(4.2, mouse, 3),
  ], [sound(hands + 0.55, 'plop'), sound(wheels + 0.7, 'clink')])
}

const scenes: Scenes = {
  theft: act([{ ...mouse, x: 72 }, { ...clock, x: 86, y: 72 }], '小鼠偷了大鐘，抱在肚子前。', [
    move(0.3, mouse, 85, 68, 0.7), pose(1.1, mouse, 'hold'), move(1.1, clock, 80, 66, 0.4),
    move(2, mouse, 102, 68, 1.2), move(2, clock, 95, 71, 1.2), pose(4, mouse, 'sneak'),
  ], [sound(1.1, 'tap'), sound(2.2, 'blip')]),
  partners: act(street.map(a => ({ ...a, hidden: a === train || a === horse })), '人馬機器人跳上火車！', [
    { at: 0.15, actor: train.id, do: 'enter', from: { x: -18, y: 64 }, dur: 1 },
    { at: 0.55, actor: horse.id, do: 'enter', from: { x: -15, y: 66 }, dur: 1.3 },
    hop(0.95, horse, 18), shake(1.9, train, 1.5, 0.4), pose(2.6, horse, 'point'), pose(4, horse, 'idle'),
  ], [sound(1, 'whoosh'), sound(1.85, 'bonk')]),
  'speed:快': act([...street, bun], '太快了！人馬的頭上有個包子！', [
    move(0.15, train, 98, 64, 0.55), move(0.15, horse, 93, 47, 0.55),
    { at: 0.75, actor: bun.id, do: 'drop', dur: 0.5 }, pose(1.2, horse, 'surprised'),
    hop(1.45, mouse, 7), pose(2.2, horse, 'eat'), move(2.2, bun, 93, 47, 0.4),
    { at: 2.65, actor: bun.id, do: 'vanish' }, move(3.1, train, 63, 64, 1), move(3.1, horse, 58, 47, 1), pose(4.5, horse, 'idle'),
  ], [sound(0.3, 'whoosh'), sound(1.2, 'plop'), sound(2.6, 'gulp')]),
  'speed:慢': act(street, '慢慢開。聽！誰的肚子在叫？', [
    move(0.2, train, 69, 64, 1.4), move(0.2, horse, 64, 47, 1.4), pose(1.6, horse, 'listen'),
    shake(2.4, clock, 2, 1), pose(2.5, mouse, 'scared'), move(3.8, train, 63, 64, 1), move(3.8, horse, 58, 47, 1),
    pose(4.8, horse, 'idle'), pose(4.8, mouse, 'sneak'),
  ], [sound(2.45, 'clink'), sound(2.85, 'clink')]),
  ring: act(street, '大鐘一叫，小鼠就跳！', [
    shake(0.4, clock, 1, 0.5), hop(1, mouse, 6), hop(1, clock, 6),
    shake(2, clock, 2, 0.6), hop(2.6, mouse, 16), hop(2.6, clock, 16), pose(3.3, train, 'surprised'), pose(4.5, train, 'idle'),
  ], [sound(0.5, 'clink'), sound(2.1, 'clink'), sound(2.65, 'boing')]),
  'catch:馬': catchBoth(true),
  'catch:車': catchBoth(false),
  home: act(landed, '小鼠說對不起。鐘回家了，大家睡了。', [
    move(0.2, mouse, 82, 68, 0.7), pose(0.95, mouse, 'lift'), move(1, clock, 87, 57, 0.4),
    move(1.6, mouse, 111, 68, 1), move(1.6, clock, 116, 57, 1), move(2.7, clock, 118, 70, 0.5),
    pose(3.3, mouse, 'bow'), pose(4, horse, 'sleep'), pose(4.25, train, 'sleep'), pose(4.5, mouse, 'sleep'),
  ], [sound(3.15, 'tap')]),
  alarm: act(landed.map(a => ({ ...a, x: a.id === 'mouse' ? 111 : a.id === 'clock' ? 118 : a.x,
    y: a.id === 'clock' ? 70 : a.y, emoji: a.id === 'clock' ? a.emoji : 'hero:' + a.id + '/sleep' })), '大鐘再叫！大家都跳起來！', [
    shake(0.55, clock, 2, 0.9), pose(1.1, mouse, 'surprised'), hop(1.1, mouse, 9),
    pose(1.35, horse, 'surprised'), hop(1.35, horse, 15), pose(1.6, train, 'surprised'), hop(1.6, train, 20),
    pose(3, horse, 'laugh'), pose(3.25, train, 'laugh'), pose(3.5, mouse, 'laugh'), shake(4.4, clock, 1, 0.6),
  ], [sound(0.55, 'clink'), sound(0.9, 'clink'), sound(1.65, 'boing'), sound(4.4, 'clink')]),
}
export default scenes
