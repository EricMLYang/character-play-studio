import type { Reel } from './ReelKit'

/**
 * 關節動畫用到才載：播放器（StoryReel）大家共用，每一本的戲各自一檔，打開哪一本才載哪一本。
 *
 * 一定要在翻開第一頁「之前」載好：2026-12-30 量到伺服器剛開時，旁白 1.5 秒開始唸、
 * 畫面 3.5 秒才出來，第一句唸完舞台還是空的。所以開書時 loadScenes 會等它（scenes/index.ts），
 * 還沒到就停在封面。
 *
 * 原本一進故事屋就把 29 本一起載（開發版 9MB），瀏覽器忙著下載，他點的那本書名要等 2.7 秒才唸得出來，
 * 而且每加一本就更慢。
 */
// 排除 StoryReel 要寫成 !(StoryReel)：寫成 ['./*.tsx', '!./StoryReel.tsx'] 的話，開著的伺服器不會發現新加的檔（Vite 會把新檔全當成要排除的）
const files = import.meta.glob<{ reels?: Reel[] }>('./!(StoryReel).tsx')
const byName = new Map(Object.entries(files).map(([path, load]) => [path.slice(2, -4).toLowerCase(), load]))

/** 檔名就是故事代號，不分大小寫（wordthief → WordThief.tsx）；一個檔放兩本的寫在這裡 */
const TWO_IN_ONE: Record<string, string> = {
  skypig: 'boltking', tinyspark: 'boltking',
  blackpaw: 'comet', fastbun: 'comet',
  shystar: 'skyshot', fishball: 'skyshot',
  icewalk: 'frostlion', sunice: 'frostlion',
}
const fileOf = (id: string) => byName.get(TWO_IN_ONE[id] ?? id)

/** 這本的戲是不是關節動畫 */
export const hasReel = (id: string) => Boolean(fileOf(id))

const ready = new Map<string, Reel>()
/** 載好的那本；還沒載是 undefined */
export const reelOf = (id: string) => ready.get(id)

let player: Promise<typeof import('./StoryReel')> | undefined
/** 共用的播放器，很小：書架一出來就先抓（Story.tsx） */
export function loadPlayer() {
  // 載失敗（斷線）不能記住，下次才會再試一次
  return (player ??= import('./StoryReel').catch((error) => { player = undefined; throw error }))
}

const coming = new Map<string, Promise<void>>()
/** 播放器和這一本的戲都到齊 */
export function loadReel(id: string) {
  let p = coming.get(id)
  if (!p) {
    const load = fileOf(id)
    if (!load) throw new Error('films/ 沒有這本故事的動畫：' + id)
    p = Promise.all([load(), loadPlayer()])
      .then(([file]) => { for (const reel of file.reels ?? []) ready.set(reel.id, reel) })
      .catch((error) => { coming.delete(id); throw error })
    coming.set(id, p)
  }
  return p
}
