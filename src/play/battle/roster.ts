import { FEATURED, fighter, type Fighter } from '../../../shared/battle.mjs'
import { SHARE, SHARE_NAMES } from '../../../shared/edition.mjs'
import { POSES } from '../poses'

/**
 * 對戰的名單：POSES 裡有站姿（idle）的角色都能上場，新角色做好姿勢表就自動出現。
 * 名字從主角設定讀（src/anim/heroes/）。舊圖升級成姿勢表的角色另有 .cut.json，優先用它的新名字。
 */
const names = import.meta.glob<string>('../../anim/heroes/*.json', { eager: true, import: 'name' })
const nameOf = (id: string) => (SHARE && SHARE_NAMES[id]) || names[`../../anim/heroes/${id}.cut.json`] || names[`../../anim/heroes/${id}.json`] || id

/** shared/battle.mjs 的 FEATURED 排最前面，其他照 POSES 的順序 */
const order = (f: Fighter) => FEATURED.indexOf(f.id) + 1 || 100

export const ROSTER: Fighter[] = Object.entries(POSES)
  .filter(([, poses]) => poses.includes('idle'))
  .map(([id, poses]) => fighter(id, nameOf(id), poses))
  .sort((a, b) => order(a) - order(b))

/** 角色某一張姿勢圖的網址 */
export const art = (f: Fighter, pose: string) => `/hero/${f.id}/${pose}.png`

/** 先把這位角色出招會用到的圖抓下來，第一場也能在放箭的那一瞬間換上圖 */
export function preload(f: Fighter) {
  for (const pose of new Set([f.ready, f.charge, f.pose, f.win, f.hit, f.land, 'idle'])) {
    new Image().src = art(f, pose)
  }
}
