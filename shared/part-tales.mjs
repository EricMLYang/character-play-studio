// 每幕固定右邊，選左邊的部首。第二次選同一張會演另一個結局。
export const PART_FILMS = [
  { hero: 'climbgoat', title: '山羊吃月亮', cover: 'chew', acts: [
    { base: '反', prompt: '山羊想吃月亮！反的左邊，放誰呢？', next: '月亮躲起來了！', options: [
      { char: '飯', part: '飠', line: '食字旁加反，飯！山羊一打嗝，白飯黏了月亮一臉！', extra: '飯！月亮打個噴嚏，飯糰又飛回山羊嘴裡！' },
      { char: '板', part: '木', line: '木字旁加反，板！踩上木板，咻！山羊親了月亮！', extra: '板！木板翻過來，山羊變成月亮的安全帽！' },
    ] },
    { base: '登', prompt: '天黑了，月亮呢？登的左邊，放誰呢？', next: '再玩一次', options: [
      { char: '燈', part: '火', line: '火字旁加登，燈！燈一亮，月亮在偷吃山羊的宵夜！', extra: '燈！燈一閃，山羊的角上多了兩盞小夜燈！' },
      { char: '橙', part: '木', line: '木字旁加登，橙！咬一口柳橙，酸得山羊直打滾！', extra: '橙！柳橙滾上天，咦？怎麼有兩個月亮？' },
    ] },
  ] },
  { hero: 'hippo', title: '河馬的屁屁船', cover: 'float', acts: [
    { base: '良', prompt: '河馬要用屁股划船！良的左邊，放誰呢？', next: '靠岸囉！', options: [
      { char: '狼', part: '犭', line: '反犬旁加良，狼！大野狼一吹，河馬的屁股飛起來了！', extra: '狼！河馬也吹一口，狼倒著飛，撞進水桶！' },
      { char: '浪', part: '氵', line: '三點水加良，浪！大浪一來，螃蟹騎著河馬衝浪！', extra: '浪！又一個大浪，這回換河馬騎螃蟹！' },
    ] },
    { base: '少', prompt: '屁股卡住啦！少的左邊，放誰來幫忙？', next: '再玩一次', options: [
      { char: '沙', part: '氵', line: '三點水加少，沙！河馬扭扭屁股，沙子全飛進桶子！', extra: '沙！沙子倒下來，河馬只剩鼻子露在外面！' },
      { char: '秒', part: '禾', line: '禾木旁加少，秒！一秒，兩秒，噗！屁股發射！', extra: '秒！才過一秒，河馬就掉回原來的坑裡！' },
    ] },
  ] },
  { hero: 'sleepanda', title: '熊貓變裝秀', cover: 'smug', acts: [
    { base: '叚', prompt: '熊貓要變裝！右邊這一塊不動，左邊放誰？', next: '上台囉！', options: [
      { char: '蝦', part: '虫', line: '虫字旁，蝦！大蝦一跳，變成熊貓的翹鬍子！', extra: '蝦！鬍子跑了！兩隻蝦又跳回來當眉毛！' },
      { char: '假', part: '亻', line: '單人旁，假！熊貓戴上假鼻子，打個噴嚏就飛了！', extra: '假！假鼻子飛回來，這次黏在屁股上！' },
    ] },
    { base: '工', prompt: '輪到熊貓走台步了！工的左邊，放誰呢？', next: '再玩一次', options: [
      { char: '紅', part: '糹', line: '絞絲旁加工，紅！紅色蝴蝶結，怎麼綁在腳上啦？', extra: '紅！紅色蝴蝶結越變越大，熊貓不見了！' },
      { char: '虹', part: '虫', line: '虫字旁加工，虹！熊貓滑下彩虹，變成一顆球！', extra: '虹！熊貓彈上彩虹，咚！把雲朵撞醒了！' },
    ] },
  ] },
]
export const PART_HINTS = {
  飠: '食字旁！肚子咕嚕叫！', 木: '木字旁！樹長到頭上啦！', 火: '火字旁！燙燙燙！',
  犭: '反犬旁！嗷嗚！', 氵: '三點水！噴你一臉！', 禾: '禾木旁！稻穗搔鼻子！',
  虫: '虫字旁！有東西在爬！', 亻: '單人旁！誰躲在後面？', 糹: '絞絲旁！線纏住腳了！',
}
export const PART_CHARS = ['拍', '怕', '抱', '跑', ...PART_FILMS.flatMap(f => f.acts.flatMap(a => a.options.map(o => o.char)))]
export const PART_LINES = [...Object.values(PART_HINTS), ...PART_FILMS.flatMap(f => [
  f.title, ...f.acts.flatMap(a => [a.prompt, a.next, ...a.options.flatMap(o => [o.line, o.extra])]),
])]
