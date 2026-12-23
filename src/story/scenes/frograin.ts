import { scene } from '../scene'
import { act, actor, move, sound, swap } from '../stageMoves'
import type { Scenes } from './index'

import type { Move } from '../../anim/clip'

const bg = { top: '#75bcec', bottom: '#ffe7ae', floor: '#adde87', scenery: 'forest' as const }
const frog = (at: number, pose: string) => swap(at, 'frog', 'hero:boomfrog/' + pose)
const garden = [actor('frog', 'hero:boomfrog/idle', 101, 65, 28), actor('flower', '🌻', 62, 69, 17)]
const cloud = { ...actor('cloud', 'prop:cloud-happy', 62, 32, 30), float: true }
const sky = [...garden, cloud]
const bloom = act(0, 'flower', 'scaleTo', 0, 41 / 17)

function taste(pose: string): Move[] {
  return [act(0.1, 'food', 'pop', 0.35), move(0.5, 'food', 63, 32, 0.6, 8),
    act(0.95, 'food', 'vanish', 0.25), act(1.1, 'cloud', 'shake', 0.5, 1.4), frog(1.2, pose), frog(3.9, 'idle')]
}
const meal = (food: string) => [...sky, actor('food', food, 87, 45, 15, true)]
const gift = (pet: string) => [...garden, { ...actor('pet', pet, 62, 43, 17, true), float: true }]

export default {
  dry: scene({
    bg, duration: 4, actors: garden,
    moves: [act(0.2, 'flower', 'tilt', 2.5, -40), frog(1, 'surprised'), frog(2.3, 'ponder'), act(2.9, 'flower', 'shake', 0.7, 0.8), act(3.3, 'frog', 'tilt', 0.5, 6), frog(3.7, 'idle')],
    fx: [{ at: 0.5, kind: 'sweat', actor: 'flower' }, { at: 2, kind: 'bubble', actor: 'flower', emoji: '💧', dur: 1.8 }],
    cues: [{ at: 0.35, say: '小花好熱，想喝水。' }, sound(2, 'bubble')],
  }),
  cloud: scene({
    bg, duration: 3.6, actors: [...garden, { ...cloud, hidden: true }],
    moves: [frog(0.4, 'croak'), act(0.5, 'frog', 'shake', 0.8, 1.3), act(1.3, 'cloud', 'pop', 0.6),
      frog(1.9, 'happy'), act(2, 'flower', 'hop', 0.7, 5), frog(3, 'idle')],
    fx: [{ at: 0.8, kind: 'burst', actor: 'frog', emoji: '⚡' }],
    cues: [{ at: 0.4, say: '雷蛙叫來小雲。' }, sound(0.8, 'rumble'), sound(1.3, 'poof')],
  }),
  'taste:酸': scene({
    bg, duration: 4.4, actors: meal('prop:lemon'),
    moves: [...taste('sour'), swap(1.15, 'cloud', 'prop:cloud-puff'), act(1.4, 'cloud', 'scaleTo', 0.8, 0.4), act(2.3, 'cloud', 'shake', 0.6, 0.8), swap(3.3, 'cloud', 'prop:cloud-happy'), act(2, 'frog', 'shake', 0.8, 1.3),
      act(3.1, 'cloud', 'scaleTo', 0.7, 2.5)],
    cues: [{ at: 0.8, say: '太酸了，雲變好小！' }, sound(1, 'gulp'), sound(1.5, 'deflate'), sound(3.1, 'boing')],
  }),
  'taste:辣': scene({
    bg, duration: 4.4, actors: meal('prop:chili'),
    moves: [...taste('spicy'), swap(1.2, 'cloud', 'prop:cloud-scared'), swap(3.7, 'cloud', 'prop:cloud-happy'), act(1.4, 'frog', 'bounce', 2, 12), act(1.7, 'flower', 'shake', 1.7, 1)],
    fx: [{ at: 1.5, kind: 'rain', x: 62, y: 32, emoji: '🔥', n: 12, dur: 2.1 }],
    cues: [{ at: 0.8, say: '太辣了，下火雨了！' }, sound(1, 'gulp'), sound(1.6, 'crack'), sound(2.4, 'boing')],
  }),
  'taste:苦': scene({
    bg, duration: 4.7, actors: meal('prop:bokchoy'),
    moves: [...taste('cry'), swap(1.5, 'cloud', 'prop:cloud-cry'), act(2.8, 'flower', 'hop', 0.65, 5), act(3.6, 'cloud', 'vanish', 0.7)],
    fx: [{ at: 1.65, kind: 'rain', x: 62, y: 34, emoji: '💧', n: 18, dur: 2.7 }],
    cues: [{ at: 0.8, say: '好苦！雲哭了，下雨了！' }, sound(1, 'gulp'), sound(2, 'splash')],
  }),
  grow: scene({
    bg, duration: 4.2, actors: garden,
    moves: [act(0.3, 'flower', 'squash', 0.9, 0.4), act(1.3, 'flower', 'scaleTo', 1.2, 41 / 17),
      frog(2, 'surprised'), act(2.1, 'frog', 'hop', 0.6, 9), act(2.8, 'flower', 'tilt', 1, 9), frog(3.8, 'idle')],
    fx: [{ at: 2.3, kind: 'burst', actor: 'flower', emoji: '✨' }],
    cues: [{ at: 0.4, say: '小花喝了水，變大花了！' }, sound(0.5, 'gulp'), sound(1.5, 'boing')],
  }),
  'gift:蛙': scene({
    bg, duration: 4.4, actors: gift('prop:frog'),
    moves: [bloom, act(0.1, 'pet', 'pop', 0.5), act(0.9, 'pet', 'squash', 0.6, -0.3), frog(1.5, 'scared'),
      act(1.5, 'frog', 'hop', 1.8, 40), frog(3.3, 'flat'), act(3.3, 'frog', 'squash', 0.45, 0.4)],
    fx: [{ at: 1.4, kind: 'burst', actor: 'pet', emoji: '⚡' }, { at: 3.3, kind: 'puff', actor: 'frog' }],
    cues: [{ at: 0.4, say: '小蛙一叫，雷蛙跳上天！' }, sound(1.4, 'rumble'), sound(1.6, 'boing'), sound(3.3, 'bonk')],
  }),
  'gift:魚': scene({
    bg, duration: 4, actors: gift('prop:fish'),
    moves: [bloom, act(0.15, 'pet', 'pop', 0.4), { at: 0.55, actor: 'pet', do: 'flip' }, move(0.6, 'pet', 110, 41, 1.5, 9),
      frog(1.3, 'surprised'), { at: 2.1, actor: 'pet', do: 'flip' }, move(2.2, 'pet', 74, 37, 1.6, 8), frog(3, 'laugh')],
    fx: [{ at: 1.3, kind: 'burst', actor: 'pet', emoji: '🫧' }],
    cues: [{ at: 0.5, say: '小魚在天上游！' }, sound(0.6, 'bubble'), sound(2.2, 'splash')],
  }),
  'gift:豬': scene({
    bg, duration: 4.3, actors: gift('prop:pig-red'),
    moves: [bloom, act(0.15, 'pet', 'pop', 0.4), act(0.65, 'pet', 'hop', 0.9, 15), act(1.55, 'flower', 'scaleTo', 0.45, 0.35),
      move(1.55, 'pet', 62, 61, 0.45), frog(1.6, 'surprised'), frog(2.5, 'laugh'), act(2.6, 'frog', 'bounce', 1.5, 6)],
    camera: [{ at: 1.55, do: 'shake', dur: 0.4, amount: 1.5 }],
    cues: [{ at: 0.4, say: '小豬一坐，花變小了！' }, sound(0.65, 'boing'), sound(1.55, 'deflate')],
  }),
} satisfies Scenes
