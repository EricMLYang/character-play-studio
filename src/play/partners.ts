/**
 * 夥伴：集星星開寶箱換來的角色（public/hero/<id>/）。
 *
 * 星星本來只會一直累積，沒有「拿到東西」的那一刻。每 STARS_PER 顆星星就開一個寶箱，
 * 裡面跳出一位新夥伴——而且他**真的會來餵大怪獸幫他端菜**（Feed.tsx 用這張表），
 * 不是只放在圖鑑裡好看的。十八位收齊就是一套完整的收藏。
 *
 * 誰解鎖了完全由「總共幾顆星星」算出來，沒有新的進度欄位：換一台裝置、重開都一樣。
 * 第一位是楊捷睿自己，一開始就在。
 */
export type Partner = {
  /** public/hero/<id>/*.png */
  id: string
  name: string
  /** 跳石頭過河（已拿掉）時在對岸等他的東西；目前沒有畫面用到 goal、want */
  goal: string
  want: string
}

/** 每幾顆星星開一個寶箱 */
export const STARS_PER = 20

export const PARTNERS: Partner[] = [
  { id: 'yang', name: '楊捷睿', goal: '🏎️', want: '賽車' },
  { id: 'mouse', name: '小老鼠', goal: '🧀', want: '起司' },
  { id: 'monster', name: '大怪獸', goal: '🍰', want: '蛋糕' },
  { id: 'robot', name: '機器人', goal: '🔋', want: '電池' },
  { id: 'pirate', name: '海盜', goal: '💰', want: '寶藏' },
  { id: 'dino', name: '恐龍', goal: '🍖', want: '大骨頭' },
  { id: 'raccoon', name: '浣熊', goal: '🍉', want: '西瓜' },
  { id: 'pig', name: '小豬', goal: '🍎', want: '蘋果' },
  { id: 'astronaut', name: '太空人', goal: '🚀', want: '火箭' },
  { id: 'cape', name: '披風英雄', goal: '⭐', want: '星星' },
  { id: 'ninja', name: '忍者', goal: '🍙', want: '飯糰' },
  { id: 'sheriff', name: '警長', goal: '🏆', want: '獎盃' },
  { id: 'shark', name: '鯊魚', goal: '🐟', want: '小魚' },
  { id: 'warrior', name: '勇士', goal: '🛡️', want: '盾牌' },
  { id: 'firefighter', name: '消防員', goal: '🚒', want: '消防車' },
  { id: 'alien', name: '外星人', goal: '🛸', want: '飛碟' },
  { id: 'car', name: '小汽車', goal: '⛽', want: '加油' },
  { id: 'brick', name: '積木人', goal: '🧱', want: '積木' },
]

/**
 * 餵大怪獸的天色。照端菜的夥伴輪，同一位每次都是同一種天色（「機器人來的時候是晚上」），
 * 換一位夥伴整個畫面就換一個樣子——同一個玩法玩第三次還有新鮮感，靠的是這個。
 */
const SKIES = ['day', 'sunset', 'snow', 'night'] as const
export type Sky = typeof SKIES[number]
export const skyFor = (partner: Partner): Sky =>
  SKIES[Math.max(PARTNERS.findIndex((p) => p.id === partner.id), 0) % SKIES.length]

/** 幾顆星星的時候第 n 位（從 0 算）會來。第 0 位不用星星。 */
export const starsFor = (n: number) => n * STARS_PER

/** 這些星星換到幾位夥伴（至少一位，最多全部）。 */
export const partnerCount = (stars: number) =>
  Math.max(1, Math.min(PARTNERS.length, Math.floor(stars / STARS_PER) + 1))

/** 已經來的夥伴，照來的順序。 */
export const partnersAt = (stars: number) => PARTNERS.slice(0, partnerCount(stars))

/** 這條路上的一站：走到這裡會遇到誰、要幾顆星星、他到了沒。 */
export type Stop = { partner: Partner; at: number; got: boolean }

/**
 * 整條路的每一站，照順序（第一站是出發點，不用星星）。
 * 「我的東西」把它畫成一條路：走過的那幾段是金色的，上面站著他收集到的夥伴。
 * 星星本來只是一個一直變大的數字，畫成路之後他才看得到自己走了多遠、下一個寶箱在哪裡。
 */
export const trailStops = (stars: number): Stop[] =>
  PARTNERS.map((partner, i) => ({ partner, at: starsFor(i), got: i < partnerCount(stars) }))

/** 下一位是誰、還差幾顆星星；都收齊了回 null。 */
export function nextPartner(stars: number) {
  const n = partnerCount(stars)
  if (n >= PARTNERS.length) return null
  return { partner: PARTNERS[n], need: starsFor(n) - stars, at: starsFor(n) }
}

/**
 * 指定下一輪由誰來端菜。畫面上好幾個地方都寫著「牠會來餵大怪獸幫你端菜」「點一位，牠就來」——
 * 寶箱剛開到的那一位、小鎮那一排夥伴、「我的東西」那條路上的頭像。
 * 照次數輪的話按下去很可能是別人，那幾句就變成空話。用一次就清掉（Feed 掛載後清）。
 */
let asked: string | null = null
export const serveNextWith = (id: string) => { asked = id }
export const forgetServeRequest = () => { asked = null }

/**
 * 這一輪誰來端菜：有人指定就是那一位，不然在他已經收集到的夥伴裡輪，玩愈多看到愈多角色。
 * 開到新夥伴之後，那一位真的會出現，寶箱才不是只拿到一張圖。
 */
export const waiterFor = (rounds: number, crew: Partner[]) =>
  crew.find((p) => p.id === asked) ?? crew[rounds % crew.length]

/** 每一位夥伴端菜時說的話（shared/voice-lines.mjs 的 PARTNER_SERVES 要跟這個一字不差，音檔才對得上） */
export const serveLine = (partner: Partner) => `${partner.name}端菜來了！`
