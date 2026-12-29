/** 一格最多算幾秒。再久就是畫面停住了（鎖螢幕、切到別的 App、卡頓），那段時間不算。 */
export const MAX_STEP = 0.25

/**
 * 動畫的時鐘：每畫一格往前走一點，走到哪告訴 tick（累計秒數、這一格多久），tick 回 false 就停。回傳停下來的函式。
 *
 * 不要拿「現在幾點 − 開始幾點」當動畫的時間：iPad 鎖螢幕、切到別的 App 時畫面不會動，
 * 回來一減已經過了十分鐘，整段戲直接跳到結尾，他沒看到、那句話也沒唸。
 * 這樣算的話，離開多久回來都從剛才那一秒接著演；平板卡一下也只是慢一點，不會跳過要唸的那句。
 */
export function runClock(tick: (at: number, step: number) => unknown, from = 0) {
  let at = from, last = performance.now(), frame = 0
  const next = (now: number) => {
    // 第一格的時間可能比開始還早一點點
    const step = Math.min(MAX_STEP, Math.max(0, (now - last) / 1000))
    last = now
    at += step
    if (tick(at, step) !== false) frame = requestAnimationFrame(next)
  }
  frame = requestAnimationFrame(next)
  return () => cancelAnimationFrame(frame)
}
