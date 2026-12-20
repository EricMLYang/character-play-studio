/**
 * 洗牌、抽一個。出題的規則檔都接受傳進來的 random：測試給固定種子，同一組題目每次都出一樣的，才驗得了。
 * 畫面裡不用傳，就是 Math.random。
 */

/** 洗牌（Fisher–Yates，從最後一張往前換），不改原本的陣列 */
export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 隨便抽一個；空的陣列抽到 undefined */
export function pick<T>(list: readonly T[], random: () => number = Math.random): T {
  return list[Math.floor(random() * list.length)]
}
