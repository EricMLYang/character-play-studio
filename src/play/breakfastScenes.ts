import type { Actor, Cue, Move } from '../anim/clip'
import { scene } from '../story/scene'
import { BREAKFAST } from '../../shared/breakfast.mjs'

const horse = { id: 'horse', emoji: 'hero:flyking/idle', x: 23, y: 69, size: 37 }
const train = { id: 'train', emoji: 'hero:trainmachine/idle', x: 56, y: 71, size: 33 }
const monster = { id: 'monster', emoji: 'hero:monster/idle', x: 132, y: 72, size: 43 }
const table = { id: 'table', emoji: 'prop:table', x: 93, y: 73, size: 35 }
const pan = { id: 'pan', emoji: 'prop:pan', x: 93, y: 60, size: 20 }
// 《一個蛋來吃餅》結尾，小鳥送給人馬的蛋殼帽（下半顆蛋翻過來，切口就是 y）。
// 要戴在頭上、不是浮在旁邊：切口比安全帽頂低一點（人馬大多是 listen，頭比 idle 低一點，取兩者中間）；寬度跟故事裡一樣，差不多是頭的寬。
const hat: Actor = { id: 'hat', emoji: 'prop:egg', x: 18.4, y: 58, size: 20, half: 'bottom', pivot: 'center', float: true }
const dough: Actor = { id: 'dough', emoji: 'prop:snowball', x: 93, y: 58, size: 12, tint: 'sepia(.65)', float: true }
const cake: Actor = { id: 'cake', emoji: 'prop:pancake', x: 93, y: 57, size: 17, pivot: 'center', float: true, hidden: true }
const shop = [horse, train, table, pan, monster, hat]
const hatUp: Move = { at: 0, actor: 'hat', do: 'rotateTo', amount: 180, dur: 0 }
const pose = (at: number, actor: string, emoji: string): Move => ({ at, actor, do: 'swap', emoji })
const go = (at: number, actor: string, x: number, y: number, dur: number, arc = 0): Move =>
  ({ at, actor, do: 'moveTo', to: { x, y }, dur, arc })
const page = (actors: Actor[], moves: Move[], cues: Cue[], duration: number) =>
  // 四個角色從左站到右，固定全景；自動取景會追著冰塊跑，把人馬和火車切掉
  scene({ actors, moves: [hatUp, ...moves], cues, duration, camera: [{ at: 0, do: 'zoom', dur: .01, amount: 1.1, to: { x: 45, y: 88 } }], bg: { top: '#ffd5a7', bottom: '#fff4cc', floor: '#c8956e', scenery: 'room' } })

export const BREAKFAST_SCENES = {
  order: page(shop, [
    pose(0.2, 'horse', 'hero:flyking/listen'),
    pose(0.5, 'monster', 'hero:monster/roar'),
    pose(2, 'train', 'hero:trainmachine/point'),
    pose(2.6, 'monster', 'hero:monster/idle'),
  ], [{ at: 0.25, say: BREAKFAST.order }], 3.6),

  fire: page([...shop, dough, cake, { id: 'fire', emoji: '🔥', x: 125, y: 70, size: 20, hidden: true, float: true }], [
    { at: 0, actor: 'dough', do: 'stretchTo', amount: 1.3, dur: 0 },
    pose(0.28, 'monster', 'hero:monster/roar'),
    { at: 0.36, actor: 'monster', do: 'hop', amount: 5, dur: 0.44 },
    { at: 0.42, actor: 'fire', do: 'pop' },
    go(0.45, 'fire', 94, 55, 0.44, 12),
    { at: 0.97, actor: 'dough', do: 'vanish' },
    { at: 0.97, actor: 'cake', do: 'pop' },
    go(1.05, 'cake', 90, 37, 0.38, 4), go(1.43, 'cake', 93, 57, 0.45),
    { at: 1.09, actor: 'cake', do: 'spin', times: 1, dur: 0.76 },
    { at: 1.27, actor: 'fire', do: 'vanish' },
    pose(1.46, 'train', 'hero:trainmachine/laugh'),
    pose(1.49, 'horse', 'hero:flyking/surprised'),
    go(1.49, 'hat', 18.4, 60.3, 0.12), // 嚇一跳那張頭比較低，帽子跟著下去
    pose(2.05, 'monster', 'hero:monster/oops'),
    { at: 2.08, actor: 'monster', do: 'shake', amount: 1.7, dur: 0.7 },
    pose(3.9, 'horse', 'hero:flyking/listen'),
    go(3.9, 'hat', 18.4, 58, 0.12),
    pose(4.05, 'train', 'hero:trainmachine/point'),
  ], [{ at: 0.35, sfx: 'hic' }, { at: 0.58, sfx: 'whoosh' }, { at: 0.97, sfx: 'poof' }, { at: 1.03, say: BREAKFAST.fire }, { at: 1.86, sfx: 'plop' }], 6.5),

  ice: page([...shop,
    { id: 'ice', emoji: 'prop:ice', x: 61, y: 58, size: 17, hidden: true, float: true },
    { id: 'wind', emoji: '💨', x: 121, y: 69, size: 24, hidden: true, float: true },
  ], [
    pose(0.1, 'train', 'hero:trainmachine/throw'),
    { at: 0.16, actor: 'ice', do: 'pop' },
    go(0.35, 'ice', 129, 70, 0.78, 25),
    pose(0.8, 'monster', 'hero:monster/surprised'),
    { at: 1.14, actor: 'ice', do: 'vanish' },
    pose(1.22, 'monster', 'hero:monster/happy'),
    { at: 1.34, actor: 'monster', do: 'hop', amount: 4, dur: 0.58 },
    pose(2.16, 'monster', 'hero:monster/roar'),
    { at: 2.21, actor: 'wind', do: 'pop' },
    go(2.27, 'wind', 13, 53, 0.66, 7),
    go(2.81, 'hat', 3, 20, 0.52, 15),
    { at: 2.81, actor: 'hat', do: 'spin', times: 2, dur: 0.99 },
    pose(2.88, 'horse', 'hero:flyking/surprised'),
    { at: 3, actor: 'wind', do: 'vanish' },
    go(3.33, 'hat', 42, 76, 0.66, 11),
    pose(3.34, 'monster', 'hero:monster/happy'),
    pose(3.57, 'train', 'hero:trainmachine/laugh'),
    pose(4.01, 'horse', 'hero:flyking/laugh'),
  ], [{ at: 0.2, sfx: 'clink' }, { at: 1.14, sfx: 'gulp' }, { at: 1.34, say: BREAKFAST.ice }, { at: 2.23, sfx: 'whoosh' }, { at: 3.98, sfx: 'bonk' }], 5.2),
}
