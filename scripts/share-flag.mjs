/**
 * --empty＝給別人的版本（shared/edition.mjs 的 SHARE）。
 * 這支要排在別的 import **前面**：shared/ 的模組一載入就照這個旗標決定放哪些故事，晚了就來不及。
 * 環境變數給 vite.config.ts 看，瀏覽器那邊由它換掉。
 */
export const share = process.argv.includes('--empty')
if (share) {
  globalThis.__CPS_SHARE__ = true
  process.env.CPS_SHARE = '1'
}
