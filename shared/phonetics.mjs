/**
 * 聲音家族：一個字跑到別的字旁邊，那個字念起來就像它（包 → 跑、抱）。
 * 部首家族教「意思」，這裡教「聲音」。研究上小二學新字時聲旁真的有幫助，但聲旁不一定準——
 * 所以**只收念法真的接近的**（韻母一樣，聲母也相近），例如 良 → 狼、浪 韻母不同就不收。
 *
 * 跟 radicals.mjs 同一個形狀（forms／name／emoji／intro／change／common／members），
 * 孩子端的部首家族（src/play/Roots.tsx）兩種一起放；每一句都先做成音檔。
 * head 不一定在字庫裡（工、巴、反、登）：只當門牌，筆順檔與字音會一起準備。
 */
/** 每一家說的話都一樣，只換門牌那個字、住了誰、它跑到字的哪一邊 */
const house = (id, head, members, side = '旁邊') => ({
  id: `sound-${id}`, forms: [head], name: `${head}的聲音`, emoji: '🔊',
  intro: `這是${head}！聽聽看它的聲音：${head}！`,
  change: `${head}跑到字的${side}，那個字念起來就像${head}！`,
  common: `有${head}的字，念起來都像${head}！`,
  members: Object.fromEntries([...members].map((char) => [char, `${char}，念起來像${head}！`])),
})

export const SOUNDS = [
  house('bao', '包', '跑抱泡'),
  house('ma', '馬', '媽嗎'),
  house('ke', '可', '河哥'),
  house('fen', '分', '粉'),
  house('gong', '工', '紅空虹'),
  house('tu', '土', '肚'),
  house('zao', '早', '草', '下面'),
  house('dou', '豆', '頭'),
  house('jia', '甲', '鴨'),
  house('ba', '巴', '爸爬吧'),
  house('fan', '反', '飯板'),
  house('deng', '登', '橙燈'),
  // 2026-12-26 補常用字時加的
  house('qing', '青', '請晴情'),
  house('jiao', '交', '餃校咬'),
  house('gen', '艮', '根跟很'),
  house('zhong', '重', '種動'),
  house('yuan', '袁', '園遠'),
  house('fang', '方', '放防'),
  house('zhu', '朱', '珠蛛'),
  house('cai', '采', '菜彩'),
  house('gu', '古', '故苦'),
  house('xing', '星', '醒'),
  house('duo', '朵', '躲'),
  house('bei', '北', '背', '上面'),
  house('lu', '路', '露', '下面'),
  house('ge', '哥', '歌'),
  house('shi', '師', '獅'),
  house('tong', '同', '洞'),
  house('xiang', '象', '像'),
  house('na', '那', '哪'),
  house('zhu3', '主', '住'),
]

export const soundById = (id) => SOUNDS.find((s) => s.id === id)

/** 聲音家族固定會唸的句子 */
export const SOUND_LINES = {
  ask: (s) => `哪一個字念起來像${s.forms[0]}？`,
  home: (s) => `${s.name}的家`,
}

/** 要先做成音檔的所有句子（含門牌那個字本身：工、巴、反、登 不在字庫裡） */
export function soundLines() {
  return SOUNDS.flatMap((s) => [s.forms[0], s.intro, s.change, s.common, s.name, SOUND_LINES.ask(s), SOUND_LINES.home(s), ...Object.values(s.members)])
}

/** 門牌要一筆一筆寫出來 */
export const soundGlyphs = () => [...new Set(SOUNDS.map((s) => s.forms[0]))]
