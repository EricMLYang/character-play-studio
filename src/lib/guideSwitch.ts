import { readItem, writeItem } from './deviceStore'

/** 家長在家長面板按了「打開全部玩法」：這台裝置就不帶路（src/play/guide.ts） */
const KEY = 'guide-off-v1'
let off = false

export async function loadGuideSwitch() { off = (await readItem<boolean>(KEY)) === true }
export const guideOff = () => off
export async function setGuideOff(value: boolean) {
  await writeItem(KEY, value)
  off = value
}
