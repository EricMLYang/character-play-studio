import { storyById, isChoice, beatOf } from '../../../shared/stories.mjs'
import type { Cue } from '../../anim/clip'
import { scene } from '../scene'
import type { Scenes } from './index'

// 先說選中的字，再進入正文。故事屋仍以正文時間逐字點亮。
type Sound = Extract<Cue, { sfx: string }>['sfx']
const marks: Record<string, [number, Sound][]> = {
  moon: [[.4, 'tap'], [.9, 'tap'], [1.4, 'tap'], [1.9, 'tap'], [2.6, 'rumble'], [3.9, 'rumble']],
  plate: [[1.4, 'clink'], [2.7, 'blip'], [4, 'gulp']],
  toes: [[1.2, 'gulp'], [2.27, 'boing'], [3, 'hic'], [3.7, 'blip']],
  'chase:跑': [[2, 'whoosh'], [2.6, 'tap'], [3.1, 'tap'], [3.6, 'tap'], [3.9, 'tap'], [4.2, 'tap'], [4.8, 'tap'], [5.5, 'bonk']],
  'chase:跳': [[2.2, 'boing'], [3.15, 'plop'], [3.7, 'boing'], [4.17, 'bonk'], [4.65, 'boing'], [5.7, 'plop']],
  bank: [[.4, 'tap'], [.8, 'tap'], [1.2, 'tap'], [1.6, 'slide'], [2.7, 'plop'], [3.6, 'bubble']],
  eyes: [[1.34, 'blip'], [2.1, 'bubble'], [3, 'plop'], [4, 'bubble'], [5.1, 'blip']],
  hello: [[1.35, 'boing'], [2.6, 'cheer'], [4.1, 'blip']], home: [[.9, 'bubble'], [2.1, 'hic'], [3.4, 'hic']],
  'bed:沙': [[2.1, 'rumble'], [3.2, 'slide'], [4.4, 'hic'], [5.9, 'achoo']],
  'bed:冰': [[2, 'clink'], [2.8, 'slide'], [3.7, 'slide'], [4.7, 'bonk'], [5.8, 'crack']],
  'bed:水': [[2.15, 'splash'], [3.1, 'bubble'], [4.12, 'bubble'], [5.1, 'bubble'], [5.65, 'splash'], [6.5, 'plop']],
  spout: [[1.14, 'bubble'], [1.5, 'splash'], [1.9, 'splash'], [2.38, 'whoosh'], [3.1, 'splash'], [3.7, 'bubble']],
  bean: [[.9, 'whoosh'], [2.15, 'gulp'], [2.5, 'gulp'], [2.9, 'gulp'], [3.25, 'rumble'], [4.3, 'rumble']],
  rocket: [[1.28, 'toot'], [1.53, 'whoosh'], [2.2, 'toot'], [2.9, 'toot'], [3.3, 'hic']],
  fall: [[1.15, 'slide'], [2.1, 'hic'], [3.06, 'whoosh'], [4.2, 'slide']],
  'sky:雷': [[2.2, 'rumble'], [3.88, 'crack'], [4.4, 'hic'], [5.03, 'hic'], [5.8, 'crack'], [6.4, 'deflate']],
  'sky:雪': [[2.26, 'poof'], [3.2, 'poof'], [4.3, 'hic'], [5.1, 'hic'], [5.76, 'achoo']],
  'sky:雲': [[2, 'poof'], [3.4, 'boing'], [4.42, 'plop'], [5.5, 'cheer']],
  down: [[.6, 'slide'], [1.55, 'whoosh'], [3, 'poof'], [3.55, 'plop'], [4.1, 'splash']],
  together: [[.8, 'splash'], [1.66, 'boing'], [2.82, 'cheer'], [3.4, 'plop']],
  gift: [[1.47, 'clink'], [2.35, 'blip'], [3.3, 'blip']], listen: [[1.61, 'tap'], [2.08, 'tap'], [2.6, 'tap'], [3.33, 'hic'], [4.4, 'blip']],
  'inside:豆': [[2.12, 'crack'], [3.3, 'gulp'], [3.7, 'gulp'], [4.7, 'toot'], [5, 'whoosh'], [5.6, 'toot']],
  'inside:糖': [[2.12, 'crack'], [3.4, 'poof'], [3.8, 'bubble'], [5.12, 'cheer'], [6, 'blip']],
  'inside:蛋': [[2.12, 'crack'], [3.74, 'boing'], [4.7, 'plop'], [5.1, 'hic'], [6.15, 'cheer']],
}
const scenes: Scenes = {}
function add(beat: string, text: string, hint?: string) {
  const at = hint ? (beat === 'sky:雷' ? 3.42 : 2.92) : .48
  scenes[beat] = scene({
    film: { id: 'mooncake', beat, hint },
    duration: hint ? 7.95 : 5.8,
    bg: { top: '#282164', bottom: '#fcac83', floor: '#452454' }, actors: [], moves: [],
    cues: [{ at, say: text }, ...marks[beat].map(([at, sfx]) => ({ at, sfx }))],
  })
}
for (const page of storyById('mooncake')!.pages) {
  if (isChoice(page)) for (const o of page.options) add(beatOf(page, o), o.text, o.hint)
  else add(page.id, page.text)
}
export default scenes
