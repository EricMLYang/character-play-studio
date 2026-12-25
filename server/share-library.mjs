/**
 * 給別人的版本用的字庫（npm run app:build -- --empty、npm run play -- --empty）。純函式，好測。
 *
 * data/characters.json 是照他一個人長出來的：有他名字的字、有他喜歡的卡通主角的名字。
 * 這裡不改那份檔，只在打包的時候濾一份乾淨的出來，家裡那一版照舊。
 * 跟 shared/edition.mjs 分開放：下面這份名單就是別人的角色名，放在 shared/ 會被打包進 App。
 */

/**
 * 整張卡拿掉的字。
 * - 楊捷睿：他的名字。「睿」很少用，「楊、捷」的說明也寫著他。
 * - 其他七個：語詞全部是別人的角色名（哆啦、佩佩豬、瑪利歐、佐羅力、柯南），拿掉就沒有詞可以教，小學低年級也用不到。
 */
export const HOME_CHARS = [...'楊捷睿哆佩瑪歐佐羅柯']

/** 他的名字（src/lib/playerName.ts 的 AUTHOR_NAME）。給別人的版本整份程式換成 SHARE_NAME，裝置上第一次打開再問孩子叫什麼 */
export const HOME_NAME = '楊捷睿'
export const SHARE_NAME = '小主角'

/**
 * 別人的角色名、書名：語詞裡有這些就不放。
 * 前 29 個是 2026-11-24 主角館拿掉的那一批（shared/names.mjs 的說明），後面是字卡上另外找到的。
 * 「超人、機器貓、噴火龍」是一般的詞，不算（主角館也留著噴火龍，演字面的意思）。
 */
export const OTHERS_NAMES = [
  '麵包小偷', '假面超人', '飯糰男孩', '哆啦', '屁屁偵探', '野貓軍團', '皮卡丘', '寶可夢', '汪汪隊', '巧虎', '蠟筆小新', '海綿寶寶',
  '小小兵', '佩佩豬', '蜘蛛人', '鋼鐵人', '米老鼠', '瑪利歐', '麵包超人', '屁屁超人', '龍貓', '小火龍', '雪寶', '超人力霸王', '變形金剛',
  '佐羅力', '柯南', '湯瑪士', '角落小夥伴',
  '小飛象', '金剛',
]

/**
 * 畫面裡就是別人角色的影片（2026-12-26 把 133 支上架影片都看過一遍）：刀是鋼鐵人切蛋糕，竹是積木蜘蛛人。
 * 拿掉以後字卡照「還沒有影片的字」演：圖變成國字，再一筆一筆寫出來。
 * 記檔名不記字：哪天重做了影片，新的那支會自己上場。
 */
export const OTHERS_MEDIA = [
  '刀-52eebf8c-73f1-4246-a765-4d4d409ea236.mp4',
  '竹-6f3c18e2-2b3f-46a1-89e3-a9aaee5009a8.mp4',
]

/**
 * 拿掉角色名以後說不通、或圖還是那個角色的卡，改寫成這樣。
 * 改了 hook 或第一個語詞就會多出新的句子，server/voice.mjs 會照這份一起做音檔。
 */
const REWRITE = {
  // 原本：很厲害、很特別的人叫傑：怪傑佐羅力。圖是狐狸，就是那隻狐狸
  傑: { emoji: '🏆', hook: '很厲害、很特別的人叫傑。', words: [{ text: '怪傑', emoji: '🎩' }] },
  // 原本：偷是躡手躡腳、不讓人看見：麵包小偷偷偷把麵包拿走了。
  偷: { hook: '偷是躡手躡腳、不讓人看見：小偷把麵包拿走了。' },
}

const others = (text = '') => OTHERS_NAMES.some((name) => text.includes(name))

/** 打包出來的檔案裡還有沒有不該給別人的字串（他的名字、別人的角色名）；有就回傳是哪些 */
export const leaksIn = (text) => [HOME_NAME, HOME_NAME.slice(1), ...OTHERS_NAMES].filter((name) => text.includes(name))

/** 字庫 → 給別人的字庫。不改傳進來的那一份 */
export function forOthers(characters) {
  return characters.filter((c) => !HOME_CHARS.includes(c.char)).map((entry) => {
    const { hook, words, ...rest } = REWRITE[entry.char] ?? {}
    return {
      ...entry, ...rest,
      words: words ?? (entry.words ?? []).filter((w) => !others(w.text)),
      media: (entry.media ?? []).filter((m) => !OTHERS_MEDIA.includes(m.file)),
      // object、morph 是做影片用的英文描述，孩子端只用得到 hook
      concept: { hook: hook ?? entry.concept?.hook ?? '' },
    }
  })
}
