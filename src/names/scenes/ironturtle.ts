// 演的是字面意思：鐵甲龜拿甲當跳板，球彈得太高，一探頭剛好接到。
import { scene } from '../../story/scene'
import { act, actor, move, sound, swap } from '../../story/stageMoves'

const turtle = (at: number, pose: string) => swap(at, 'turtle', 'hero:ironturtle/' + pose)
export default scene({
  duration: 10.6,
  bg: { top: '#83cafa', bottom: '#fff5cd', floor: '#efba88', scenery: 'track' },
  actors: [actor('turtle', 'hero:ironturtle/walk', 122, 60, 41), actor('ball', '⚽', 80, 15, 14, true)],
  moves: [
    move(0.1, 'turtle', 80, 60, 1.1), turtle(1.2, 'lookup'), act(1.3, 'ball', 'pop', 0.3),
    turtle(1.8, 'shell'), move(1.7, 'ball', 80, 46, 0.5),
    act(2.2, 'turtle', 'squash', 0.4, 0.3), act(2.2, 'ball', 'hop', 1, 22),
    act(3.2, 'turtle', 'squash', 0.4, 0.5), move(3.2, 'ball', 80, -15, 0.65),
    turtle(4.1, 'peek'), act(4.3, 'turtle', 'tilt', 0.7, 12), turtle(5, 'lookup'),
    move(5.5, 'ball', 80, 35, 0.5), turtle(6, 'dizzy'), act(6, 'turtle', 'squash', 0.45, 0.45),
    move(6, 'ball', 48, 70, 0.9, 21), act(6.9, 'ball', 'bounce', 0.7, 6),
    move(7.6, 'ball', -15, 70, 0.8), turtle(7.6, 'laugh'), act(7.6, 'turtle', 'hop', 0.6, 8),
    turtle(8.2, 'show'), act(8.2, 'turtle', 'scaleTo', 0.4, 1.15),
    // 結尾不停住：縮進殼裡一下，再探頭出來
    turtle(9.4, 'shell'), act(9.4, 'turtle', 'squash', 0.3, 0.2), turtle(9.95, 'show'), act(9.95, 'turtle', 'hop', 0.4, 5),
  ],
  fx: [
    { at: 2.2, kind: 'burst', actor: 'turtle', emoji: '✨' },
    { at: 3.2, kind: 'burst', actor: 'turtle', emoji: '⚡' },
    { at: 4.3, kind: 'pop', actor: 'turtle', emoji: '❓', dx: 18, dur: 1 },
    { at: 6, kind: 'dizzy', actor: 'turtle', dur: 1.5 },
    { at: 8.5, kind: 'burst', actor: 'turtle', emoji: '⭐' },
  ],
  lights: [{ at: 3.2, level: -0.25, dur: 0.35 }, { at: 3.55, level: 0, dur: 0.25 }],
  camera: [{ at: 0, do: 'zoom', amount: 1.06, to: { x: 80, y: 45 }, dur: 0.4 },
    { at: 6, do: 'shake', dur: 0.35, amount: 2 }, { at: 8, do: 'zoom', amount: 1.3, to: { x: 80, y: 48 }, dur: 0.6 }],
  cues: [sound(1.3, 'plop'), sound(1.8, 'clink'), sound(2.2, 'boing'), sound(3.2, 'whoosh'),
    sound(4.1, 'blip'), sound(6, 'bonk'), sound(6.9, 'boing'), sound(8.2, 'cheer'), { at: 8.6, say: '鐵甲龜' }, sound(9.4, 'plop'), sound(9.95, 'boing')],
})
