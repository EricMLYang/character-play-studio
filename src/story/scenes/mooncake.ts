import { storyById, isChoice, beatOf } from '../../../shared/stories.mjs'
import type { Cue } from '../../anim/clip'
import { scene } from '../scene'
import type { Scenes } from './index'

// 先說選中的字，再進入正文。故事屋仍以正文時間逐字點亮。
type Sound = Extract<Cue, { sfx: string }>['sfx']
const marks: Record<string, [number, Sound][]> = {
  moon: [[2.6, 'rumble']], plate: [[1.4, 'clink'], [2.7, 'blip']],
  toes: [[1.2, 'gulp'], [2.27, 'boing'], [3, 'hic']],
  'chase:跑': [[2, 'whoosh'], [3.6, 'tap'], [3.9, 'tap'], [4.2, 'tap'], [5.5, 'bonk']],
  'chase:跳': [[2.2, 'boing'], [3.7, 'boing'], [4.17, 'bonk'], [5.5, 'plop']],
  bank: [[1.6, 'slide'], [2.7, 'plop']], eyes: [[1.34, 'blip'], [2.1, 'bubble'], [3, 'plop']],
  hello: [[1.35, 'boing'], [2.6, 'cheer']], home: [[2.1, 'hic']],
  'bed:沙': [[2.1, 'rumble'], [4.4, 'hic'], [5.9, 'achoo']],
  'bed:冰': [[2, 'clink'], [3.36, 'slide'], [4.7, 'bonk'], [5.8, 'crack']],
  'bed:水': [[2.15, 'splash'], [4.12, 'bubble'], [5.65, 'splash']],
  spout: [[1.14, 'bubble'], [1.9, 'splash'], [2.38, 'whoosh']],
  bean: [[2.2, 'gulp'], [2.57, 'gulp'], [3.25, 'rumble']],
  rocket: [[1.28, 'toot'], [1.53, 'whoosh'], [3.24, 'hic']],
  fall: [[1.15, 'slide'], [3.06, 'whoosh']],
  'sky:雷': [[2.2, 'rumble'], [3.88, 'crack'], [5.03, 'hic']],
  'sky:雪': [[2.26, 'poof'], [4.3, 'hic'], [5.76, 'achoo']],
  'sky:雲': [[2, 'poof'], [3.4, 'boing'], [4.42, 'plop'], [5.5, 'cheer']],
  down: [[1.55, 'whoosh'], [3.55, 'plop']], together: [[1.66, 'boing'], [2.82, 'cheer']],
  gift: [[1.47, 'clink'], [2.35, 'blip']], listen: [[1.61, 'tap'], [2.08, 'tap'], [3.33, 'hic']],
  'inside:豆': [[2.12, 'crack'], [3.5, 'gulp'], [4.7, 'toot'], [5, 'whoosh']],
  'inside:糖': [[2.12, 'crack'], [3.7, 'bubble'], [5.12, 'cheer']],
  'inside:蛋': [[2.12, 'crack'], [3.74, 'boing'], [5, 'hic'], [6.15, 'cheer']],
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
