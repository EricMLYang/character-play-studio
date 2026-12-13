import { BONUSES } from '../../../shared/bonuses.mjs'
import type { Edition, Show } from './types'

// 書架要畫封面，所以在啟動時載入。演出檔名與故事代號相同，不必到播放器另加分支。
const shows = import.meta.glob<Show>('./shows/*.tsx', { eager: true, import: 'default' })
export const editions: Edition[] = Object.entries(BONUSES).map(([id, bonus]) => {
  const show = shows[`./shows/${id}.tsx`]
  if (!show) throw new Error('缺少加演版：' + id)
  return { ...bonus, ...show, id }
})
