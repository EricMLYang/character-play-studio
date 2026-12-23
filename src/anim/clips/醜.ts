import type { Clip } from '../clip'

// 醜：選美比賽，孔雀、紅鶴、天鵝都超美，最後上台的是一隻怪怪的渡渡鳥。孔雀轉圈展示尾巴轉到頭暈，一倒就像骨牌壓倒紅鶴和天鵝，羽毛飛成「醜」。
// 渡渡鳥跳起怪怪舞，評審猴子愛死了，皇冠給牠！孔雀不服氣學牠扮醜，結果又暈倒，三個再倒一次。醜、醜、醜八怪
const clip: Clip = {
  char: '醜',
  meta: { theme: '選美比賽', cast: '孔雀＋紅鶴＋天鵝＋渡渡鳥＋猴子評審', gags: ['轉圈轉到暈', '骨牌倒成一排', '怪怪的贏了', '學扮醜又倒一次'] },
  duration: 10,
  bg: { top: '#FFE3F1', bottom: '#FFC9E3', floor: '#C77DAA', scenery: 'track' },
  actors: [
    { id: 'peacock', emoji: 'prop:peacock', x: 44, y: 70.2, size: 16.2, hidden: true },
    { id: 'flamingo', emoji: 'prop:flamingo', x: 57, y: 70.2, size: 16.2, hidden: true },
    { id: 'swan', emoji: 'prop:swan-stand', x: 70, y: 70.2, size: 16.2, hidden: true },
    { id: 'dodo', emoji: 'prop:dodo', x: 126, y: 70.2, size: 16.2, hidden: true },
    { id: 'judge', emoji: 'prop:monkey', x: 148, y: 71.2, size: 13.8, hidden: true },
    { id: 'crown', emoji: '👑', x: 126, y: 62, size: 8.8, hidden: true, float: true },
  ],
  moves: [
    { at: 0, actor: 'peacock', do: 'pop' },
    { at: 0.15, actor: 'flamingo', do: 'pop' },
    { at: 0.3, actor: 'swan', do: 'pop' },
    { at: 0.4, actor: 'judge', do: 'pop' },
    { at: 0.6, actor: 'peacock', do: 'flash', dur: 0.6 },
    { at: 0.7, actor: 'swan', do: 'tilt', amount: -10, dur: 0.4 },
    // 最後上台的是怪怪的渡渡鳥
    { at: 1.1, actor: 'dodo', do: 'enter', from: { x: 176, y: 70.2 }, dur: 0.4 },
    { at: 1.53, actor: 'dodo', do: 'squash', amount: 0.3, dur: 0.25 },
    // 孔雀轉圈展示，轉到頭暈
    { at: 2.09, actor: 'peacock', do: 'spin', times: 3, dur: 0.6 },
    { at: 2.81, actor: 'peacock', do: 'tilt', amount: -15, dur: 0.25 },
    // 骨牌倒成一排
    { at: 3.09, actor: 'peacock', do: 'rotateTo', amount: 90, dur: 0.3 },
    { at: 3.09, actor: 'peacock', do: 'moveTo', to: { x: 44, y: 64.5 }, dur: 0.3 },
    { at: 3.37, actor: 'flamingo', do: 'rotateTo', amount: 90, dur: 0.3 },
    { at: 3.37, actor: 'flamingo', do: 'moveTo', to: { x: 57, y: 64.5 }, dur: 0.3 },
    { at: 3.64, actor: 'swan', do: 'rotateTo', amount: 90, dur: 0.3 },
    { at: 3.64, actor: 'swan', do: 'moveTo', to: { x: 70, y: 64.5 }, dur: 0.3 },
    // 爬起來退到旁邊
    { at: 4.6, actor: 'peacock', do: 'rotateTo', amount: -90, dur: 0.3 },
    { at: 4.6, actor: 'peacock', do: 'moveTo', to: { x: 12, y: 70.2 }, dur: 0.4 },
    { at: 4.7, actor: 'flamingo', do: 'rotateTo', amount: -90, dur: 0.3 },
    { at: 4.7, actor: 'flamingo', do: 'moveTo', to: { x: 26, y: 70.2 }, dur: 0.4 },
    { at: 4.8, actor: 'swan', do: 'rotateTo', amount: -90, dur: 0.3 },
    { at: 4.8, actor: 'swan', do: 'moveTo', to: { x: 40, y: 70.2 }, arc: 8, dur: 0.5 },
    // 渡渡鳥跳怪怪舞
    { at: 4.9, actor: 'dodo', do: 'bounce', amount: 4, times: 4, dur: 1.0 },
    { at: 5, actor: 'dodo', do: 'tilt', amount: 20, dur: 0.4 },
    { at: 5.4, actor: 'dodo', do: 'tilt', amount: -20, dur: 0.4 },
    { at: 5.3, actor: 'judge', do: 'bounce', amount: 3, times: 3, dur: 0.8 },
    // 皇冠給牠
    { at: 6.9, actor: 'crown', do: 'drop', dur: 0.6 },
    // 孔雀學扮醜，又暈倒，三個再倒一次
    { at: 8.27, actor: 'peacock', do: 'bounce', amount: 4, times: 3, dur: 0.5 },
    { at: 8.32, actor: 'peacock', do: 'shake', amount: 1.5, dur: 0.5 },
    { at: 8.76, actor: 'peacock', do: 'rotateTo', amount: 90, dur: 0.3 },
    { at: 8.76, actor: 'peacock', do: 'moveTo', to: { x: 12, y: 64.5 }, dur: 0.3 },
    { at: 8.98, actor: 'flamingo', do: 'rotateTo', amount: 90, dur: 0.3 },
    { at: 8.98, actor: 'flamingo', do: 'moveTo', to: { x: 26, y: 64.5 }, dur: 0.3 },
    { at: 9.2, actor: 'swan', do: 'rotateTo', amount: 90, dur: 0.3 },
    { at: 9.2, actor: 'swan', do: 'moveTo', to: { x: 40, y: 64.5 }, dur: 0.3 },
    { at: 9.38, actor: 'judge', do: 'bounce', amount: 2, times: 2, dur: 0.5 },
  ],
  builds: [
    // 三個倒下噴出來的羽毛 → 酉；渡渡鳥的怪怪舞 → 鬼
    { at: 4.2, dur: 0.8, strokes: [0, 1, 2, 3, 4, 5, 6], from: 'swan', color: '#8E44AD' },
    { at: 5.3, dur: 0.7, strokes: [7, 8, 9, 10, 11, 12], from: 'dodo', color: '#16A085' },
    { at: 5.9, dur: 0.6, strokes: [13, 14, 15, 16], from: 'dodo', style: 'drop', color: '#E67E22' },
  ],
  glyph: [{ at: 6.5, dur: 0.4, do: 'wobble' }, { at: 9.56, dur: 0.5, do: 'pulse' }],
  fx: [
    { at: 0.65, kind: 'burst', actor: 'peacock', emoji: '✨', n: 6, dur: 0.6 },
    { at: 1.59, kind: 'pop', actor: 'judge', emoji: '❓', dur: 0.6 },
    { at: 1.64, kind: 'pop', actor: 'swan', emoji: '😒', dur: 0.6 },
    { at: 2.81, kind: 'dizzy', actor: 'peacock', dur: 0.6 },
    { at: 3.92, kind: 'burst', actor: 'swan', emoji: '🪶', n: 8, dur: 0.6 },
    { at: 3.98, kind: 'pop', actor: 'dodo', emoji: '😮', dur: 0.5 },
    { at: 5.3, kind: 'burst', actor: 'dodo', emoji: '💕', n: 6, dur: 0.6 },
    { at: 5.4, kind: 'pop', actor: 'judge', emoji: '😍', dur: 0.7 },
    { at: 7.4, kind: 'burst', actor: 'crown', emoji: '✨', n: 6, dur: 0.5 },
    { at: 7.5, kind: 'pop', actor: 'dodo', emoji: '🤪', dy: -5, dur: 0.8 },
    { at: 7.69, kind: 'pop', actor: 'peacock', emoji: '😤', dur: 0.5 },
    { at: 8.18, kind: 'pop', actor: 'peacock', emoji: '🤪', dur: 0.5 },
    { at: 9.42, kind: 'dizzy', actor: 'swan', dy: 5, dur: 0.65 },
    { at: 9.38, kind: 'pop', actor: 'judge', emoji: '😆', dur: 0.6 },
  ],
  camera: [
    { at: 3.64, dur: 0.5, do: 'shake', amount: 1.5 },
    { at: 7.4, dur: 0.7, do: 'punch', amount: 0.25, to: { x: 126, y: 64 } },
  ],
  cues: [
    { at: 1.1, sfx: 'whoosh' },
    { at: 1.53, sfx: 'plop' },
    { at: 1.7, say: '醜' },
    { at: 2.09, sfx: 'whoosh' },
    { at: 3.09, sfx: 'bonk' }, { at: 3.37, sfx: 'bonk' }, { at: 3.64, sfx: 'bonk' },
    { at: 4.9, sfx: 'boing' },
    { at: 6.55, say: '醜' },
    { at: 7.4, sfx: 'clink' },
    { at: 7.65, say: '醜八怪' },
    { at: 8.76, sfx: 'bonk' }, { at: 8.98, sfx: 'bonk' }, { at: 9.2, sfx: 'bonk' },
    { at: 9.65, sfx: 'cheer' },
  ],
}

export default clip
