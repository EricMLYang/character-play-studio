import type { Actor, Move } from '../../anim/clip'
import { scene, type Scene } from '../scene'
import type { Scenes } from './index'

// 兩個守門員紋風不動。機器人的四條腿倒是愈跑愈忙。
const gate = { id: 'gate', emoji: '🚪', x: 116, y: 55, size: 42 }
const beast = { id: 'beast', emoji: 'prop:nian', x: 99, y: 65, size: 27 }
const dragon = { id: 'dragon', emoji: '🐉', x: 77, y: 66, size: 23 }
const guards = [gate, beast, dragon]
const horse = { id: 'horse', emoji: 'hero:flyking/idle', x: 50, y: 64, size: 31 }
const boy = { id: 'boy', emoji: 'hero:yang/hold', x: 64, y: 69, size: 20 }
const feather = { id: 'feather', emoji: '🪶', x: 70, y: 61, size: 10 }
const team = [...guards, horse, boy, feather]

const pose = (at: number, actor: string, emoji: string): Move => ({ at, actor, do: 'swap', emoji })
const go = (at: number, a: Actor, x: number, dur: number, y = a.y): Move =>
  ({ at, actor: a.id, do: 'moveTo', to: { x, y }, dur })
function act(actors: Actor[], say: string, moves: Move[], extras: Partial<Pick<Scene, 'fx' | 'cues'>> = {}) {
  return scene({
    bg: { top: '#b7ddf5', bottom: '#fff2cd', floor: '#a6cd94', scenery: 'forest' },
    duration: 5.8, actors, moves, fx: extras.fx,
    cues: [{ at: 0.6, say }, ...(extras.cues ?? [])],
  })
}
const scenes: Scenes = {
  arena: act(guards, '怪獸和小龍坐在門口。', [
    { at: 0.4, actor: 'beast', do: 'hop', amount: 4 },
    { at: 1.4, actor: 'dragon', do: 'hop', amount: 6 },
    { at: 3, actor: 'beast', do: 'squash', amount: 0.2 },
  ]),
  charge: act([...guards, { ...horse, hidden: true }], '人馬機器人來了！', [
    { at: 0.1, actor: 'horse', do: 'enter', from: { x: 8, y: 64 }, dur: 0.9 },
    pose(0.15, 'horse', 'hero:flyking/dash'), pose(1, 'horse', 'hero:flyking/stomp'),
    { at: 1.5, actor: 'horse', do: 'hop', amount: 7 }, pose(3, 'horse', horse.emoji),
  ], { cues: [{ at: 1.9, sfx: 'bonk' }] }),
  'duel:龍': act([...guards, horse], '他打小龍，小龍睡了！', [
    pose(0.2, 'horse', 'hero:flyking/kick'), go(0.3, horse, 61, 0.4),
    { at: 0.8, actor: 'dragon', do: 'tilt', amount: 18, dur: 1 },
    pose(2.5, 'horse', 'hero:flyking/doubt'), go(3.7, horse, 50, 0.6), pose(4.5, 'horse', horse.emoji),
  ], { fx: [{ at: 1.5, actor: 'dragon', kind: 'pop', emoji: '💤', dur: 2.6 }], cues: [{ at: 0.75, sfx: 'tap' }] }),
  'duel:獸': act([...guards, horse], '怪獸坐好，他飛回去了！', [
    pose(0.1, 'horse', 'hero:flyking/push'), go(0.15, horse, 82, 0.7),
    { at: 0.9, actor: 'horse', do: 'shake', amount: 2, dur: 0.8 },
    pose(1.8, 'horse', 'hero:flyking/slip'), go(1.8, horse, 24, 0.6),
    pose(2.8, 'horse', 'hero:flyking/walk'), go(3.2, horse, 50, 1), pose(4.4, 'horse', horse.emoji),
  ], { cues: [{ at: 1.8, sfx: 'slide' }] }),
  idea: act([...guards, horse, { ...boy, hidden: true }, { ...feather, hidden: true }], '楊捷睿來了，手上有根鳥毛！', [
    { at: 0.1, actor: 'boy', do: 'enter', from: { x: 19, y: 69 }, dur: 0.8 },
    { at: 0.8, actor: 'feather', do: 'pop' }, pose(1, 'horse', 'hero:flyking/ponder'),
    { at: 2, actor: 'feather', do: 'tilt', amount: 25 }, pose(3.5, 'horse', horse.emoji),
  ], { cues: [{ at: 0.8, sfx: 'blip' }] }),
  'tickle:鼻': act(team, '摸摸鼻子，怪獸笑到跳起來！', [
    go(0.1, feather, 96, 0.6, 60), { at: 0.7, actor: 'feather', do: 'shake', amount: 2, dur: 1 },
    pose(1.5, 'beast', 'prop:nian-dance'), { at: 1.6, actor: 'beast', do: 'bounce', amount: 10, dur: 2 },
    go(3.5, feather, 70, 0.6), pose(4.2, 'beast', beast.emoji),
  ], { cues: [{ at: 1.6, sfx: 'boing' }] }),
  'tickle:腳': act(team, '摸摸小腳，小龍笑到頭下腳上！', [
    go(0.1, feather, 78, 0.5, 73), { at: 0.6, actor: 'feather', do: 'shake', amount: 2, dur: 1 },
    { at: 1.4, actor: 'dragon', do: 'rotateTo', amount: 180, pivot: 'center', dur: 0.5 },
    { at: 2, actor: 'dragon', do: 'hop', amount: 6 }, { at: 3.2, actor: 'dragon', do: 'rotateTo', amount: 0, pivot: 'center', dur: 0.7 },
    go(3.5, feather, 70, 0.6),
  ], { cues: [{ at: 1.4, sfx: 'boing' }] }),
  win: act(team, '怪獸跑了！他們大笑跑過門！', [
    pose(0.2, 'beast', 'prop:nian-flee'), go(0.3, beast, 154, 1), go(0.55, dragon, 154, 1),
    { at: 1.25, actor: 'beast', do: 'vanish' }, { at: 1.5, actor: 'dragon', do: 'vanish' },
    pose(1.8, 'horse', 'hero:flyking/laugh'), pose(1.8, 'boy', 'hero:yang/laugh'),
    { at: 2, actor: 'horse', do: 'hop', amount: 6 }, { at: 2.2, actor: 'boy', do: 'hop', amount: 5 },
    go(3, horse, 110, 1.4), go(3, boy, 129, 1.4), go(3, feather, 135, 1.4),
  ], { cues: [{ at: 0.4, sfx: 'whoosh' }, { at: 3.8, sfx: 'cheer' }] }),
}
export default scenes
