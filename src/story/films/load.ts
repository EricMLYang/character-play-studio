/**
 * 關節動畫的播放器（每一本的戲都包在裡面，很大）用到才載。
 *
 * 一定要在翻開第一頁「之前」載好：2026-12-30 量到伺服器剛開時，旁白 1.5 秒開始唸、
 * 畫面 3.5 秒才出來，第一句唸完舞台還是空的。所以書架一出來就先抓（Story.tsx），
 * 開書時 loadScenes 也會等它（scenes/index.ts），還沒到就停在封面。
 */
let reel: Promise<typeof import('./StoryReel')> | undefined

export function loadReel() {
  // 載失敗（斷線）不能記住，下次開書才會再試一次
  return (reel ??= import('./StoryReel').catch((error) => { reel = undefined; throw error }))
}
