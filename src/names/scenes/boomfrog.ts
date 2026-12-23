// 演的是字面意思：雷蛙跟小雲比誰的雷聲大，最後是小雲贏了。
import { scene } from '../../story/scene'
import { act, actor, move, sound, swap } from '../../story/stageMoves'

const frog = (at: number, pose: string) => swap(at, 'frog', 'hero:boomfrog/' + pose)
export default scene({
  duration: 10,
  bg: { top: '#73bce9', bottom: '#fff1c2', floor: '#aadb82', scenery: 'hills' },
  actors: [actor('frog', 'hero:boomfrog/ready', 112, 64, 31), { ...actor('cloud', '☁️', 57, 38, 15, true), float: true }],
  moves: [
    act(0, 'frog', 'squash', 0.4, 0.3), frog(0.4, 'happy'), move(0.4, 'frog', 92, 64, 0.7, 20),
    frog(1.1, 'idle'), act(1.2, 'cloud', 'pop', 0.4),
    frog(1.8, 'croak'), act(1.8, 'frog', 'shake', 0.6, 1), act(2.3, 'cloud', 'scaleTo', 0.4, 1.5),
    frog(2.7, 'smug'), act(3, 'frog', 'squash', 0.6, 0.35),
    frog(3.6, 'croak'), act(3.6, 'frog', 'shake', 0.8, 2), act(4, 'cloud', 'scaleTo', 0.5, 1.6),
    frog(4.5, 'listen'), act(4.7, 'cloud', 'shake', 0.6, 1.2),
    swap(5.3, 'cloud', '⛈️'), frog(5.3, 'scared'), move(5.3, 'frog', 111, 64, 1, 30),
    act(5.3, 'frog', 'spin', 1), frog(6.3, 'dizzy'), act(6.3, 'frog', 'squash', 0.5, 0.4),
    act(6.9, 'cloud', 'vanish', 0.5), frog(7.3, 'happy'), move(7.3, 'frog', 80, 64, 0.7, 12),
    frog(8, 'show'), act(8, 'frog', 'scaleTo', 0.35, 1.45),
    // 結尾不停住：又忍不住小小叫一聲
    frog(9.05, 'croak'), act(9.05, 'frog', 'shake', 0.4, 0.8), frog(9.5, 'smug'), act(9.5, 'frog', 'squash', 0.35, 0.12),
  ],
  fx: [
    { at: 1.9, kind: 'burst', actor: 'frog', emoji: '⚡', n: 4 },
    { at: 3.7, kind: 'burst', actor: 'frog', emoji: '⚡', n: 8 },
    { at: 5.3, kind: 'zap', actor: 'cloud', target: 'frog', dur: 0.3 },
    { at: 6.3, kind: 'dizzy', actor: 'frog', dur: 1 },
    { at: 8.2, kind: 'burst', actor: 'frog', emoji: '⭐', n: 9 },
  ],
  lights: [{ at: 5.3, level: -0.32, dur: 0.4 }, { at: 5.7, level: 0, dur: 0.25 }],
  camera: [{ at: 5.3, do: 'shake', dur: 0.45, amount: 2 }, { at: 7.6, do: 'zoom', amount: 1.35, to: { x: 80, y: 49 }, dur: 0.7 }],
  cues: [sound(0.4, 'boing'), sound(1.2, 'plop'), sound(1.9, 'hic'), sound(3.6, 'rumble'),
    sound(5.3, 'crack'), sound(6.3, 'bonk'), sound(8, 'cheer'), { at: 8.35, say: '雷蛙' }, sound(9.15, 'hic')],
})
