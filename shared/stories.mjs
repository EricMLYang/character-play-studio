/**
 * 故事屋：他讀的字，決定故事怎麼演。
 *
 * 樂園裡看、寫、認、詞、家族都各有玩法，唯獨沒有「讀一段有意思的話，而且讀了有用」——
 * 指讀小書是句型湊出來的句子（他要日出。），讀對讀錯故事都一樣。這裡的故事是一句一句手寫的：
 *
 * - **每個字都是字庫裡的字**（tests/stories.test.mjs 會擋）：他點任何一個字都聽得到、都有字卡可以看。
 *   句子短短的、像橋樑書的第一級（2026-11-12 字庫加了「的、了」、開放了「我」，句子才順得起來）；寫新故事時先跑測試看哪個字不在字庫。
 *   故事裡的「我」是讀的人自己（機器人給我花）；主角一律用名字或「他」。
 * - **故事走到一半停下來讓他選**：選項只有字，沒有圖、也不唸。選了哪個字，那個字的意思就演出來：
 *   「給他火！」小豬烤火；「給他雪！」小豬被埋成雪人。選到幫不上忙的不是錯——是最好笑的那一段，演完再選一次。
 *   （魔法筆是「寫出來就變出來」，這裡是「讀出來就演出來」：獎勵就是那個字的意思。）
 * - **每一種結果是一張貼紙**：好笑的那幾種也算，所以他會回頭把每個選項都讀過一遍。
 * - **選項的字都看過，這本才打開**：還沒看過的字列在封面上，點了去看字卡——學新字有了「打開下一本」這個理由。
 *
 * 一本故事的資料：
 *   pages 依序是一頁一頁。兩種頁：
 *   - 讀的頁 { id, text }：唸這一句、演這一段。
 *   - 選的頁 { id, ask, options, all? }：ask 裡的 ＿ 是空格；options 每個 { char, emoji, text, ok? }。
 *     ok 的選項選了故事才往下走，其他的演完回來再選；all: true 是每個都要選過一次（順序他決定），不用標 ok。
 *     emoji 是這個結果的貼紙。
 *   每一頁演什麼在 src/story/scenes/<id>.ts：讀的頁用頁的 id，選項用「頁 id:字」（beatOf）。
 *   hero 是 public/hero/ 的主角：封面用他的 idle／happy，今天的路「讀一讀」那一站也是他站在那裡。
 *   主演是公版人物（年獸、孫悟空、豬八戒，只有 public/props/ 的道具圖）時另外寫 cover: { idle, happy }（'prop:<名字>'），
 *   封面改用這兩張（coverOf）；hero 照樣要填一位 public/hero/ 的主角，給今天的路用。
 *
 * 多音字：句子是這台 Mac 的 say 唸的，避開 長、樂、重、行、還、得、地、背、空、相、分、種、乾。
 */
export const BLANK = '＿'

export const STORIES = [
  {
    id: 'cold', title: '小豬好冷', hero: 'pig', emoji: '❄️',
    pages: [
      { id: 'snow', text: '下雪了，小豬好冷。' },
      { id: 'warm', ask: '給他＿！', options: [
        { char: '火', emoji: '🔥', text: '有火了，不冷了！', ok: true },
        { char: '雪', emoji: '⛄', text: '太冷了！太冷了！' },
      ] },
      { id: 'hungry', text: '小豬想吃飯了。' },
      { id: 'food', ask: '給他＿！', options: [
        { char: '餅', emoji: '🍪', text: '好好吃的餅！', ok: true },
        { char: '石', emoji: '🪨', text: '石不能吃！' },
      ] },
      { id: 'hug', text: '小豬笑了。他抱抱我！' },
    ],
  },
  {
    id: 'ball', title: '球在樹上', hero: 'yang', emoji: '⚽',
    pages: [
      { id: 'play', text: '楊捷睿在打球。' },
      { id: 'fly', text: '球飛上天了！' },
      { id: 'tree', text: '球在樹上了。他太矮了！' },
      { id: 'help', ask: '叫＿來！', options: [
        { char: '象', emoji: '🐘', text: '象好高！象把球給他了！', ok: true },
        { char: '龜', emoji: '🐢', text: '龜好慢！太慢了！' },
        { char: '猴', emoji: '🐵', text: '猴想玩他的球！不給他！' },
      ] },
      { id: 'thanks', text: '楊捷睿笑了。他抱抱象。' },
      { id: 'again', ask: '象也想玩＿！', options: [
        { char: '球', emoji: '🌙', text: '象打球！球飛上天了！', ok: true },
        { char: '水', emoji: '💦', text: '象給他水！好冷的水！', ok: true },
      ] },
    ],
  },
  {
    id: 'robot', title: '機器人不走', hero: 'robot', emoji: '🔋',
    pages: [
      { id: 'stuck', text: '機器人不走了，也不說話了。' },
      { id: 'need', text: '他沒有電了！' },
      { id: 'charge', ask: '給他＿！', options: [
        { char: '電', emoji: '⚡', text: '有電了！機器人笑了。', ok: true },
        { char: '水', emoji: '💧', text: '不能給他水！' },
        { char: '飯', emoji: '🍚', text: '機器人不吃飯！' },
      ] },
      { id: 'zoom', text: '機器人快跑！太快了！太快了！' },
      { id: 'slow', ask: '叫他＿！', options: [
        { char: '慢', emoji: '🐌', text: '慢慢走，真乖。', ok: true },
        { char: '快', emoji: '🚀', text: '太快了！他飛上天了！' },
        { char: '跳', emoji: '☁️', text: '他跳到雲上了！好高！' },
      ] },
      { id: 'gift', text: '機器人給我花。他愛我。' },
    ],
  },
  {
    id: 'dragon', title: '小龍愛吃', hero: 'dino', emoji: '🍉',
    pages: [
      { id: 'mouth', text: '小龍的嘴好大。他愛吃！' },
      { id: 'eat', ask: '他吃＿！', all: true, options: [
        { char: '瓜', emoji: '🍉', text: '好甜的瓜！' },
        { char: '辣', emoji: '🌶️', text: '好辣！嘴裡有火了！' },
        { char: '蟲', emoji: '🐛', text: '蟲在他的嘴裡跳！' },
      ] },
      { id: 'full', text: '小龍的肚子大大的。他累了。' },
      { id: 'night', text: '夜晚，蟲在他的肚子裡叫。' },
    ],
  },
  {
    id: 'dark', title: '超人怕黑', hero: 'cape', emoji: '🌙',
    pages: [
      { id: 'dark', text: '夜晚了，天好黑。' },
      { id: 'scared', text: '超人好怕！' },
      { id: 'light', ask: '給他＿！', options: [
        { char: '燈', emoji: '💡', text: '有燈了，不怕了！', ok: true },
        { char: '雷', emoji: '🌩️', text: '打雷了！好怕！好怕！' },
        { char: '蛇', emoji: '🐍', text: '有蛇！快跑！' },
      ] },
      { id: 'shadow', text: '牆上有大大的黑熊！' },
      { id: 'kitten', text: '那不是熊。是小小的貓！' },
      { id: 'pet', ask: '小貓要＿！', options: [
        { char: '抱', emoji: '💗', text: '超人抱抱小貓。不怕了。', ok: true },
        { char: '魚', emoji: '🐟', text: '小貓吃魚。超人也想吃！', ok: true },
      ] },
      { id: 'brave', text: '超人再也不怕黑了。' },
    ],
  },
  // 小骷髏主演（hero:jerry）。「骷、髏」不在字庫，所以故事裡只叫「他」；封面看得到是誰
  {
    id: 'candy', title: '誰在門後', hero: 'jerry', emoji: '🎃',
    pages: [
      { id: 'want', text: '夜晚了，他想吃糖。' },
      { id: 'door', text: '前面有一個大門。' },
      { id: 'who', ask: '門後是＿！', options: [
        { char: '姑', emoji: '🍬', text: '姑姑給他好多糖！', ok: true },
        { char: '獅', emoji: '🦁', text: '是獅子！快跑！' },
        { char: '熊', emoji: '🐻', text: '熊在睡。不要叫他！' },
      ] },
      { id: 'bag', text: '好多糖！他要回家了。' },
      { id: 'ride', ask: '他坐＿回家！', options: [
        { char: '車', emoji: '🚗', text: '坐車回家，好快！', ok: true },
        { char: '馬', emoji: '🐎', text: '馬跑太快了！糖都飛了！', ok: true },
        { char: '雲', emoji: '☁️', text: '雲太高了！他好怕！' },
      ] },
      { id: 'home', text: '到家了。他累了，睡了。' },
    ],
  },
  {
    id: 'cake', title: '小老鼠偷吃', hero: 'mouse', emoji: '🍰',
    pages: [
      { id: 'table', text: '桌上有一個大蛋糕。' },
      { id: 'cat', text: '小老鼠想偷吃。貓在睡。' },
      { id: 'cross', ask: '他要＿過去！', options: [
        { char: '爬', emoji: '🤫', text: '慢慢爬，貓沒聽到。', ok: true },
        { char: '跑', emoji: '🙀', text: '貓聽到了！快回去！' },
        { char: '跳', emoji: '🐾', text: '他跳到貓的頭上了！' },
      ] },
      { id: 'wake', text: '貓起來了！貓也想吃！' },
      { id: 'feed', ask: '給貓吃＿的！', options: [
        { char: '甜', emoji: '🧁', text: '甜甜的蛋糕！貓笑了。', ok: true },
        { char: '酸', emoji: '🍋', text: '好酸！貓的毛都起來了！' },
        { char: '苦', emoji: '🤢', text: '好苦！貓的臉綠了！' },
      ] },
      { id: 'share', text: '貓和小老鼠一起吃蛋糕。' },
    ],
  },
  {
    id: 'fart', title: '好大的屁', hero: 'rex', emoji: '💨',
    pages: [
      { id: 'beans', text: '小恐龍吃了好多豆。' },
      { id: 'belly', text: '他的肚子叫了。屁要來了！' },
      { id: 'blast', ask: '屁噴到＿了！', all: true, options: [
        { char: '花', emoji: '🌸', text: '花聞到屁，不笑了！' },
        { char: '蜂', emoji: '🐝', text: '蜂飛不起來了！' },
        { char: '象', emoji: '🐘', text: '屁太大了！象飛上天了！' },
      ] },
      { id: 'alone', text: '大家都怕他的屁。他哭了。' },
      { id: 'stuck', text: '小車沒電了，不會走。' },
      { id: 'push', ask: '小恐龍用＿推車！', options: [
        { char: '屁', emoji: '🚀', text: '好大的屁！小車跑好快！', ok: true },
        { char: '手', emoji: '✋', text: '用手推，車不走。' },
        { char: '頭', emoji: '💫', text: '用頭推！頭上有星星！' },
      ] },
      { id: 'love', text: '大家都愛他的屁了！' },
    ],
  },
  {
    id: 'ufo', title: '外星人來了', hero: 'alien', emoji: '🛸',
    pages: [
      { id: 'light', text: '夜晚，天上有光。' },
      { id: 'come', text: '外星人來了！他想玩。' },
      { id: 'grab', ask: '光把＿拉上去！', all: true, options: [
        { char: '牛', emoji: '🐄', text: '牛飛上天了！牛在叫！' },
        { char: '爸', emoji: '🧔', text: '爸爸飛上天了！爸爸好怕！' },
        { char: '豬', emoji: '🐷', text: '小豬也上去了！他在笑！' },
      ] },
      { id: 'heavy', text: '太多了！外星人飛不起來了！' },
      { id: 'gift', ask: '外星人給我＿！', options: [
        { char: '星', emoji: '⭐', text: '好美的星星！', ok: true },
        { char: '蛋', emoji: '🐣', text: '蛋裡有小外星人！', ok: true },
        { char: '石', emoji: '🌑', text: '是天上來的石！', ok: true },
      ] },
      { id: 'bye', text: '再見，外星人！' },
    ],
  },
  {
    // 2026-11-23：爸爸（hero:eric，楊捷睿的爸爸）第一次主演。孩子叫不醒爸爸、叫醒了又把爸爸玩到累——他有權力的那種好笑
    id: 'dad', title: '爸爸不起來', hero: 'eric', emoji: '💤',
    pages: [
      { id: 'sleep', text: '早上了。爸爸在睡。' },
      { id: 'want', text: '楊捷睿想玩。爸爸不起來！' },
      { id: 'wake', ask: '用＿叫他！', options: [
        { char: '肉', emoji: '🍖', text: '爸爸聞到肉了。他起來了！', ok: true },
        { char: '蛙', emoji: '🐸', text: '蛙在他的頭上叫。他沒聽到！' },
        { char: '冰', emoji: '🧊', text: '好冰！爸爸跳到天上了！' },
      ] },
      { id: 'up', text: '爸爸起來了！一起玩！' },
      { id: 'game', ask: '爸爸是大＿！', all: true, options: [
        { char: '馬', emoji: '🐎', text: '爸爸是大馬！跑好快！' },
        { char: '山', emoji: '⛰️', text: '爸爸是大山！爬上去了！' },
        { char: '熊', emoji: '🐻', text: '爸爸是大熊！抱抱！' },
      ] },
      { id: 'tired', text: '玩了好多。爸爸累了。' },
      { id: 'end', text: '爸爸睡了。楊捷睿也睡了。' },
    ],
  },
  {
    // 2026-11-24：他在主角館拼的是豬探長、屁屁偵探——喜歡偵探。這本要他照線索（大大的耳）自己推出小偷是誰；
    // 探長的「長」是多音字，故事裡叫「豬偵探」
    id: 'thief', title: '誰偷了包子', hero: 'pig', emoji: '🔍',
    pages: [
      { id: 'gone', text: '桌上的包子不見了！' },
      { id: 'clue', text: '豬偵探來了。小偷有大大的耳！' },
      { id: 'who', ask: '小偷是＿！', options: [
        { char: '兔', emoji: '🐰', text: '是兔！兔的嘴裡有包子！', ok: true },
        { char: '象', emoji: '🐘', text: '象太大了！門太小了！' },
        { char: '蛇', emoji: '🐍', text: '不是蛇。蛇沒有耳！' },
      ] },
      { id: 'run', text: '兔跑了！跑好快！' },
      { id: 'throw', ask: '豬偵探丟＿！', options: [
        { char: '菜', emoji: '🥬', text: '兔看到菜，不跑了！', ok: true },
        { char: '豆', emoji: '🫘', text: '好多豆！豬偵探飛起來了！' },
        { char: '糖', emoji: '🍬', text: '兔吃了糖。兔跑太快了！' },
      ] },
      { id: 'sorry', text: '兔說對不起！' },
      { id: 'end', text: '看！豬偵探也在偷吃！' },
    ],
  },
  {
    // 2026-11-24：他在主角館拼過消防車。前半是「用什麼打火」，後半是救完火還噴上癮、看到紅的熱的都噴（全部都要）
    id: 'fire', title: '消防車來了', hero: 'firefighter', emoji: '🚒',
    pages: [
      { id: 'burn', text: '不好了！樹上有火！' },
      { id: 'truck', text: '消防車來了！' },
      { id: 'put', ask: '用＿打火！', options: [
        { char: '水', emoji: '💦', text: '水來了！火沒了！', ok: true },
        { char: '木', emoji: '🪵', text: '不能給火吃木！火大了！' },
        { char: '茶', emoji: '🍵', text: '茶太少了！火在笑！' },
      ] },
      { id: 'more', text: '火沒了。他想再噴水！' },
      { id: 'spray', ask: '他噴＿！', all: true, options: [
        { char: '龍', emoji: '🐉', text: '小龍不能噴火了！他哭了。' },
        { char: '爸', emoji: '🍖', text: '爸爸的肉都是水了！' },
        { char: '陽', emoji: '🌞', text: '太陽太高了！噴不到！' },
      ] },
      { id: 'wet', text: '大家都是水！消防車回家了。' },
    ],
  },
  {
    // 2026-11-25：媽媽（hero:three，小三）第一次主演，跟爸爸（hero:eric）、楊捷睿一起。媽媽下班好累，父子倆想讓她笑——
    // 先送東西（幫倒忙最好笑），再端飯（三種口味都要選，每種都有人遭殃），最後一起抱抱
    id: 'mom', title: '媽媽好累', hero: 'three', emoji: '🌷',
    pages: [
      { id: 'home', text: '媽媽回家了。媽媽好累。' },
      { id: 'want', text: '楊捷睿想要媽媽笑。' },
      { id: 'give', ask: '給媽媽＿！', options: [
        { char: '花', emoji: '🌷', text: '媽媽聞到花，笑了！', ok: true },
        { char: '蛇', emoji: '🐍', text: '有蛇！媽媽跳到爸爸的頭上！' },
        { char: '冰', emoji: '🧊', text: '好冰！媽媽跳起來了！' },
      ] },
      { id: 'eat', text: '媽媽想吃飯了。' },
      { id: 'dish', ask: '爸爸給媽媽＿的飯！', all: true, options: [
        { char: '辣', emoji: '🌶️', text: '好辣！爸爸的嘴裡有火！' },
        { char: '苦', emoji: '🥬', text: '好苦！大家的臉都綠了！' },
        { char: '甜', emoji: '🍰', text: '好甜！楊捷睿吃了好多！' },
      ] },
      { id: 'hug', text: '大家一起抱抱媽媽。' },
    ],
  },
  {
    // 2026-11-25：主角館改成公版人物、有專門畫的九個姿勢以後，他比較愛拼了——爸爸要年獸、孫悟空、豬八戒也到故事屋來。
    // 主角館演的是「一吼就冒出紅的東西嚇到自己」；這本是楊捷睿不怕他，先找出他怕什麼顏色，再發現他只是餓了。
    // 選項第一次用顏色的字（紅、粉、黑）。選項盡量挑他看過的字：這本只差「紅」就打開（紅有動畫可看）
    id: 'nian', title: '年獸來了', hero: 'yang', cover: { idle: 'prop:nian', happy: 'prop:nian-dance' }, emoji: '🧨',
    pages: [
      { id: 'night', text: '過年的夜晚，年獸來了！' },
      { id: 'roar', text: '年獸大叫！楊捷睿不怕！' },
      { id: 'scare', ask: '年獸怕＿的！', options: [
        { char: '紅', emoji: '🧣', text: '年獸好怕紅的！他跑了！', ok: true },
        { char: '粉', emoji: '🌸', text: '不怕粉的！他愛粉的花！' },
        { char: '黑', emoji: '🎩', text: '不怕黑的！可是他看不見了！' },
      ] },
      { id: 'cry', text: '年獸哭了。他只是好餓。' },
      { id: 'feed', ask: '給他吃＿！', options: [
        { char: '餃', emoji: '🥟', text: '好吃的餃子！年獸笑了！', ok: true },
        { char: '糖', emoji: '🍭', text: '好甜的糖！他的嘴打不開了！' },
        { char: '燈', emoji: '🏮', text: '他吃了燈！肚子裡有光！' },
      ] },
      { id: 'red', text: '年獸不怕紅的了！' },
      { id: 'party', text: '大家一起過年！' },
    ],
  },
  {
    // 2026-11-25：孫悟空的七十二變——他讀的字就是孫悟空變的東西。主角館演的是拔毛變分身疊羅漢；
    // 這本是偷吃了豬八戒的果子、變東西躲他，再用猴毛變吃的賠他。「空」是多音字，只准出現在「孫悟空」這個名字裡（測試有寫）
    id: 'wukong', title: '孫悟空會變', hero: 'raccoon', cover: { idle: 'prop:wukong', happy: 'prop:wukong-happy' }, emoji: 'prop:peach',
    pages: [
      { id: 'steal', text: '孫悟空偷吃豬八戒的果子。' },
      { id: 'back', text: '豬八戒回來了！快變！' },
      { id: 'hide', ask: '孫悟空變＿！', options: [
        { char: '蟲', emoji: '🐛', text: '變小蟲了！豬八戒看不見他！', ok: true },
        { char: '石', emoji: '🪨', text: '豬八戒坐在石上。他太胖了！' },
        { char: '花', emoji: '🌸', text: '豬八戒聞花。花跑到鼻子裡了！' },
      ] },
      { id: 'hungry', text: '果子沒了。豬八戒好餓！' },
      { id: 'hair', ask: '猴毛變＿！', options: [
        { char: '瓜', emoji: '🍉', text: '毛變大瓜了！豬八戒吃好多！', ok: true },
        { char: '蜂', emoji: '🐝', text: '好多蜂！豬八戒快跑！' },
        { char: '蟹', emoji: '🦀', text: '蟹拉他的鼻子！鼻子好大！' },
      ] },
      { id: 'full', text: '豬八戒吃太多了。他笑了。' },
      { id: 'cloud', text: '他們坐雲回家。雲飛好慢！' },
    ],
  },
  {
    // 2026-11-25：豬八戒——貪吃、圓肚子。主角館演的是「吃西瓜、踩到自己丟的皮」；這本是瓜在河的對面：
    // 選項第一次用動作的字過河（游、跳、走），吃太多回不來，再選坐什麼回去。這本只差「游」就打開
    id: 'bajie', title: '豬八戒吃瓜', hero: 'raccoon', cover: { idle: 'prop:bajie', happy: 'prop:bajie-melon' }, emoji: 'prop:watermelon-slice',
    pages: [
      { id: 'hungry', text: '豬八戒好餓。他的肚子在叫。' },
      { id: 'river', text: '看！河的對面有好多瓜！' },
      { id: 'cross', ask: '豬八戒＿過河！', options: [
        { char: '游', emoji: '🛟', text: '肚子大大的，游過去了！', ok: true },
        { char: '跳', emoji: '💦', text: '跳不過去！好多水！' },
        { char: '走', emoji: '🐟', text: '走到水裡了！他不見了！' },
      ] },
      { id: 'eat', text: '到了！豬八戒吃瓜，吃了好多！' },
      { id: 'big', text: '肚子太大了！他游不回去了！' },
      { id: 'back', ask: '他坐＿過河！', options: [
        { char: '瓜', emoji: '🍉', text: '坐在瓜皮上，過河了！', ok: true },
        { char: '龜', emoji: '🐢', text: '龜太小了！龜起不來！' },
        { char: '蝶', emoji: '🦋', text: '蝶拉不起來！蝶累了！' },
      ] },
      { id: 'home', text: '到家了。肚子叫了。他想再吃！' },
    ],
  },
  {
    // 2026-11-26：楊捷睿的生日禮物（生日是 11-27）。爸爸要一本「楊捷睿跟爸爸媽媽玩戰鬥陀螺」的故事，比平常長、三個選的頁：
    // 跟爸爸比（陀螺有什麼力量）→ 媽媽搬出超大的陀螺（叫陀螺做什麼）→ 大陀螺掉到蛋糕上、奶油亂飛（三個人都要中一次）。
    // 字庫為這本加了「陀、螺」；「鬥」不在字庫，書名用「大戰」；「轉」是多音字，整本不用。
    // 陀螺畫成傳統的玩具陀螺（prop:top-red／top-blue／top-green），不照任何品牌的造型。選項九個字他都看過，上架就打得開。
    id: 'top', title: '生日陀螺大戰', hero: 'yang', emoji: '🎂',
    pages: [
      { id: 'birthday', text: '今天是楊捷睿的生日！' },
      { id: 'gift', text: '爸爸媽媽給他一個陀螺。' },
      { id: 'spin', text: '他一拉，陀螺好快！' },
      { id: 'dad', text: '爸爸也有陀螺。他要和楊捷睿大戰！' },
      { id: 'power', ask: '楊捷睿的陀螺有＿！', options: [
        { char: '火', emoji: '🔥', text: '火陀螺！爸爸的陀螺飛了！', ok: true },
        { char: '冰', emoji: '🧊', text: '冰陀螺！陀螺和爸爸都變冰了！' },
        { char: '水', emoji: '💦', text: '水陀螺！爸爸的臉都是水！' },
      ] },
      { id: 'win', text: '爸爸的陀螺不見了。爸爸哭了！' },
      { id: 'mom', text: '媽媽也要玩。媽媽的陀螺好大！' },
      { id: 'fight', ask: '叫陀螺＿！', options: [
        { char: '跳', emoji: '👑', text: '跳到大陀螺的頭上了！大陀螺好怕！', ok: true },
        { char: '打', emoji: '💥', text: '打不過！大陀螺太大了！' },
        { char: '親', emoji: '💋', text: '陀螺親大陀螺。大陀螺臉紅了！' },
      ] },
      { id: 'sky', text: '大陀螺飛上天，到蛋糕上了！' },
      { id: 'splat', ask: '蛋糕飛到＿的臉上！', all: true, options: [
        { char: '爸', emoji: '👓', text: '爸爸看不見了！' },
        { char: '媽', emoji: '🍓', text: '媽媽的頭上有蛋糕！好美！' },
        { char: '他', emoji: '😋', text: '他用嘴接到了！好好吃！' },
      ] },
      { id: 'cream', text: '大家的臉都是蛋糕！大家都笑了！' },
      { id: 'end', text: '楊捷睿，生日快樂！爸爸媽媽愛你！' },
    ],
  },
  {
    id: 'flyking', title: '人馬機器人大戰怪獸', hero: 'flyking', emoji: '🤖',
    pages: [
      { id: 'arena', text: '怪獸和小龍坐在門口。' },
      { id: 'charge', text: '人馬機器人來了！' },
      { id: 'duel', all: true, ask: '打＿！', options: [
        { char: '龍', emoji: '🐉', text: '他打小龍，小龍睡了！' },
        { char: '獸', emoji: '🐯', text: '怪獸坐好，他飛回去了！' },
      ] },
      { id: 'idea', text: '楊捷睿來了，手上有根鳥毛！' },
      { id: 'tickle', ask: '摸摸＿！', options: [
        { char: '鼻', emoji: '👃', ok: true, text: '摸摸鼻子，怪獸笑到跳起來！' },
        { char: '腳', emoji: '🦶', ok: true, text: '摸摸小腳，小龍笑到頭下腳上！' },
      ] },
      { id: 'win', text: '怪獸跑了！他們大笑跑過門！' },
    ],
  },
  {
    id: 'clockchase', title: '小偷的肚子會叫', hero: 'trainmachine', emoji: '🚂',
    pages: [
      { id: 'theft', text: '小鼠偷了大鐘，抱在肚子前。' },
      { id: 'partners', text: '人馬機器人跳上火車！' },
      { id: 'speed', ask: '火車開＿了！', options: [
        { char: '快', emoji: '🚂', text: '太快了！人馬的頭上有個包子！' },
        { char: '慢', emoji: '🐢', ok: true, text: '慢慢開。聽！誰的肚子在叫？' },
      ] },
      { id: 'ring', text: '大鐘一叫，小鼠就跳！' },
      { id: 'catch', ask: '看＿接！', options: [
        { char: '馬', ok: true, emoji: '🐭', text: '人馬抱小鼠，小鼠抱人馬！' },
        { char: '車', ok: true, emoji: '⏰', text: '火車接到鐘，變大鐘車！' },
      ] },
      { id: 'home', text: '小鼠說對不起。鐘回家了，大家睡了。' },
      { id: 'alarm', text: '大鐘再叫！大家都跳起來！' },
    ],
  },
  {
    id: 'eggorder', title: '一個蛋來吃餅', hero: 'flyking', emoji: '🥚',
    pages: [
      { id: 'knock', text: '一早，一個蛋在門口跳。' },
      { id: 'order', text: '蛋說，我要一個餅！' },
      { id: 'toss', ask: '用＿力！', options: [
        { char: '大', emoji: '💪', text: '餅飛上天，回來變帽子！' },
        { char: '小', emoji: '🍳', ok: true, text: '小力一丟，火車接到餅！' },
      ] },
      { id: 'pass', text: '火車說，人馬，你來接！' },
      { id: 'catch', ask: '用＿接！', options: [
        { char: '手', emoji: '✋', ok: true, text: '人馬用手接，餅在手上跳！' },
        { char: '嘴', emoji: '👄', ok: true, text: '人馬用嘴接，好大一個餅臉！' },
      ] },
      { id: 'serve', text: '給你餅！蛋裡是誰？' },
      { id: 'chick', text: '小鳥吃了餅，把蛋皮給人馬！' },
    ],
  },
  {
    // 2026-11-30：月亮打瞌睡掉進田裡，楊捷睿要把他送回天上。「亮、掉、送」都不在字庫，所以月亮叫「月公公」（像太陽公公），
    // 書名與句子用「下來了」。選項的字是他字卡看過、複習還不熟的：弓、竹、岩（用什麼送回去）與 吃、玩（月公公回送他什麼）。
    // 月公公是道具圖（props-31，戴藍白條紋睡帽的滿月，六個表情），封面用他
    id: 'moon', title: '月公公下來了', hero: 'yang', cover: { idle: 'prop:moon-sleep', happy: 'prop:moon-happy' }, emoji: 'prop:moon-happy',
    pages: [
      { id: 'sleep', text: '夜晚，月公公在天上睡。' },
      { id: 'fall', text: '月公公下來了！到田裡了！' },
      { id: 'cry', text: '月公公哭了。楊捷睿來了！' },
      { id: 'up', ask: '用＿回天上！', options: [
        { char: '弓', emoji: 'prop:bump', text: '月公公飛回來，打到他的頭！' },
        { char: '竹', emoji: 'prop:bamboo', text: '竹好高！月公公回到天上了！', ok: true },
        { char: '岩', emoji: '🪨', text: '岩好高！岩都下來了！' },
      ] },
      { id: 'gift', ask: '月公公給他＿的！', options: [
        { char: '吃', emoji: 'prop:mooncake', text: '是月餅！好好吃！', ok: true },
        { char: '玩', emoji: '🎈', text: '好好玩！他飛起來了！', ok: true },
      ] },
      { id: 'night', text: '月公公睡了。他沒有下來！' },
    ],
  },
  {
    // 2026-11-30：一朵愛搗蛋的烏雲只對著小兔（hero:bunny，兔子女孩）下雨。選項的字是他字卡看過、複習還不熟的：
    // 傘、葉、書（給她什麼擋雨：葉太小、書吸水脹胖把她壓扁）與 日、月（叫誰來趕雲：白天曬跑、晚上哄睡，兩種結局）。
    // 雲撐傘以後縮小鑽到傘下面繼續下——所以要叫人來。日公公是道具圖（props-32，跟月公公成對），月公公是上一本的那一顆。
    // 「擋、遮、濕、乾（多音）」都不能用，所以句子用「雨打不到他」「都是水」
    id: 'rain', title: '下大雨了', hero: 'bunny', emoji: '🌧️',
    pages: [
      { id: 'play', text: '小兔在外面玩。' },
      { id: 'rain', text: '雲來了！下大雨了！' },
      { id: 'wet', text: '小兔都是水！好冷！' },
      { id: 'cover', ask: '給小兔＿！', options: [
        { char: '傘', emoji: 'prop:umbrella', text: '有傘了！雨打不到他了！', ok: true },
        { char: '葉', emoji: 'prop:leaf', text: '葉太小了！只有鼻子不冷！' },
        { char: '書', emoji: 'prop:book-soggy', text: '書喝了好多水！書好胖！' },
      ] },
      { id: 'under', text: '雲也到傘下來了！' },
      { id: 'call', ask: '叫＿公公來！', options: [
        { char: '日', emoji: 'prop:sun-happy', text: '日公公來了！雲跑了！', ok: true },
        { char: '月', emoji: 'prop:moon-sleep', text: '月公公來了，雲睡了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-11-30：小鹿一早起來，頭上的角大得像一棵樹，大家都把它當成樹。選項的字是他字卡看過、複習還不熟的：
    // 果、燕（角上有什麼：猴子爬上來吃光果子、燕子在角上做窩，兩個都要選過）與 林、耳（叫大家去哪裡：去耳裡，耳朵被塞到腫起來；
    // 去林裡才有真的樹）。最後林裡那棵最大的「樹」是鹿爸爸，大家都搬到他的角上去。
    // 「像、棵、做、搖、動、又、站」都不在字庫，所以句子用「頭上有樹」「有家了」。小鹿與鹿爸爸是道具圖（props-33），封面用小鹿
    id: 'antler', title: '小鹿的角', hero: 'raccoon', cover: { idle: 'prop:deer', happy: 'prop:deer-happy' }, emoji: '🦌',
    pages: [
      { id: 'wake', text: '早上了，小鹿起來了。' },
      { id: 'big', text: '角好大！小鹿的頭上有樹！' },
      { id: 'on', ask: '角上有＿！', all: true, options: [
        { char: '果', emoji: '🍎', text: '好多果！猴子來吃了！' },
        { char: '燕', emoji: 'prop:nest', text: '燕在角上有家了！' },
      ] },
      { id: 'back', text: '大家都來了！小鹿好累！' },
      { id: 'go', ask: '大家去＿裡！', options: [
        { char: '林', emoji: '🌳', text: '好多真的樹！大家都去了！', ok: true },
        { char: '耳', emoji: '👂', text: '耳裡太多了！耳變大了！' },
      ] },
      { id: 'dad', text: '那不是樹！是鹿爸爸！' },
      { id: 'end', text: '大家都去爸爸的角上了！' },
    ],
  },
  {
    // 2026-11-30：小豬（hero:pig，豬探長）睡著了，在夢裡什麼都可能發生。選項的字是他字卡看過、複習還不熟的：
    // 寶、怪（寶箱裡是什麼：金子噴出來把他埋住才往下走；怪獸追著他繞一圈又被吸回箱子）與 老、餓（夢裡的小豬好＿，兩個都要選過：
    // 鬍子拖到地上、走得比蝸牛還慢；吃雲吃到變成氣球）。醒來的回馬槍：他在咬枕頭（餓），羽毛黏在下巴上像白鬍子（老）。
    // 夢裡用淡紫粉紅的星空背景、四周有雲，進出夢都是「啵」一團白煙。「鬍、枕、箱、咬、醒、嗎」都不在字庫，所以句子用「那是什麼」「真的老了」。
    // 變老的小豬、寶箱、金幣山、枕頭是道具圖（props-34）
    id: 'dream', title: '小豬的夢', hero: 'pig', emoji: '💭',
    pages: [
      { id: 'night', text: '夜晚了，小豬睡了。' },
      { id: 'in', text: '小豬在夢裡。看！那是什麼？' },
      { id: 'open', ask: '裡面是＿！', options: [
        { char: '寶', emoji: 'prop:chest-open', text: '是寶！好多好多金子！', ok: true },
        { char: '怪', emoji: 'prop:nian-roar', text: '是怪獸！小豬快跑！' },
      ] },
      { id: 'feel', ask: '夢裡的小豬好＿！', all: true, options: [
        { char: '老', emoji: 'prop:pig-old', text: '好老！小豬走好慢！' },
        { char: '餓', emoji: '☁️', text: '好餓！小豬把雲吃了！' },
      ] },
      { id: 'wake', text: '早上了。小豬在吃什麼？' },
      { id: 'end', text: '看！小豬真的老了！' },
    ],
  },
  {
    // 2026-11-30：大怪獸（hero:monster，孩子在「餵大怪獸」天天餵的那隻）想和大家玩，可是他太大、一開口大家就跑光，
    // 只有小老鼠（hero:mouse）不怕他——最大的聽最小的。選項的字是他字卡看過、複習還不熟的：
    // 心、聞（給大家什麼：一顆大愛心大家才回來；「給大家聞」他放了一個屁，小鼠被臭飛出去）與 上、尖（大家坐在他的角＿：
    // 角上好高好高；角尖太尖，大家屁股被刺到、全飛上天）。最後大家抱他，他回抱——太大力，大家都被抱扁。
    // 「朋、友、痛、臭、扁、嚇、交、教」都不在字庫，所以句子用「和大家玩」「太大力了」。鴨、蛙、龜是現成的道具圖
    id: 'monster', title: '大怪獸抱抱', hero: 'monster', emoji: '👾',
    pages: [
      { id: 'hi', text: '大怪獸想和大家玩。' },
      { id: 'run', text: '他說你好！大家都跑了！' },
      { id: 'mouse', text: '只有小鼠沒有跑。' },
      { id: 'give', ask: '給大家＿！', options: [
        { char: '心', emoji: '💗', text: '一個大大的心！大家都來了！', ok: true },
        { char: '聞', emoji: '💨', text: '小鼠聞到他的屁！飛走了！' },
      ] },
      { id: 'want', text: '大家都想飛高高！' },
      { id: 'sit', ask: '大家坐在他的角＿！', options: [
        { char: '上', emoji: '🌈', text: '坐在角上，好高好高！', ok: true },
        { char: '尖', emoji: '💥', text: '角尖好尖！大家都飛上天了！' },
      ] },
      { id: 'hug', text: '大家都愛大怪獸！' },
      { id: 'end', text: '他抱大家，太大力了！' },
    ],
  },
  {
    // 2026-11-30：晚上，爸爸（hero:eric）拿網子在河邊打魚，說要打一隻大魚給楊捷睿（hero:yang）看，每次打上來的都不是魚。
    // 選項的字是他在「餵大怪獸」實際常答錯的三個：蛙、蛇、星，每個綁一個忘不掉的畫面——
    // 第一次（全部都要）：蛙跳到爸爸頭上甩不掉；蛇一出來爸爸嚇得跳到樹上。第二次（有目標）：星又亮又燙，爸爸丟回天上；
    // 再選蛙是一整群青蛙疊在爸爸頭上把他壓扁（全書最慘）。句子裡多放「爸爸」（他也常錯）。
    // 「邊、抓、撈、網、次、又、掉、出」都不在字庫，所以書名用「打魚」，第二次問「河裡有＿」
    id: 'fishing', title: '爸爸去打魚', hero: 'eric', emoji: '🐟',
    pages: [
      { id: 'go', text: '晚上，爸爸要打大魚！' },
      { id: 'catch', ask: '爸爸打到＿了！', all: true, options: [
        { char: '蛙', emoji: '🐸', text: '是蛙！蛙跳到爸爸頭上！' },
        { char: '蛇', emoji: '🐍', text: '是蛇！爸爸跳上樹了！' },
      ] },
      { id: 'again', text: '沒有大魚。爸爸再打！' },
      { id: 'river', ask: '河裡有＿！', options: [
        { char: '星', emoji: '⭐', text: '是星！星好熱好熱！', ok: true },
        { char: '蛙', emoji: 'prop:frog-wink', text: '好多蛙！都在爸爸頭上！' },
      ] },
      { id: 'end', text: '大魚來了！大魚親爸爸！' },
    ],
  },
  {
    // 2026-11-30：小豹跑好快，快到停不下來。選項的字是他在「餵大怪獸」實際常答錯的四個：河、茶、棕、黑，每個綁一個忘不掉的畫面——
    // 跑到哪裡（全部都要）：衝進河裡，濕答答發抖、一條魚咬住尾巴；衝進一大杯茶裡，爬出來好苦、舌頭吐出來。
    // 又跑太快，啵一團煙，變什麼顏色（全部都要）：棕的，熊以為是自己的小熊，一把抱走；黑的，全身黑只剩亮亮的眼睛和牙，大家嚇跑。
    // 「豹」不當選項，但幾乎每一句都有。「色、點、斑、紋、停、濕」都不在字庫，所以句子用「好冷」「變回來了」。小豹與茶是道具圖（props-35）
    id: 'leopard', title: '小豹跑好快', hero: 'mouse', cover: { idle: 'prop:leopard', happy: 'prop:leopard-happy' }, emoji: '🐆',
    pages: [
      { id: 'run', text: '小豹跑好快！' },
      { id: 'fast', text: '太快了！小豹慢不下來！' },
      { id: 'into', ask: '小豹跑到＿裡了！', all: true, options: [
        { char: '河', emoji: '🌊', text: '是河！小豹好冷好冷！' },
        { char: '茶', emoji: 'prop:tea', text: '是茶！小豹好苦！' },
      ] },
      { id: 'poof', text: '小豹再跑，跑太快了！' },
      { id: 'color', ask: '小豹變＿的了！', all: true, options: [
        { char: '棕', emoji: 'prop:leopard-brown', text: '棕的！熊說他是小熊！' },
        { char: '黑', emoji: 'prop:leopard-black', text: '黑的！大家只看見牙！' },
      ] },
      { id: 'end', text: '小豹變回來了！再跑！' },
    ],
  },
  {
    // 2026-11-30：大魚（hero:shark）牙不好、哭了，最小的小鼠（hero:mouse）當牙醫，整隻走進大魚的嘴裡看。
    // 選項的字是他在「餵大怪獸」實際答錯過的五個：牙裡有什麼（全部都要）蟲、蜂、龜；用什麼拉牙（有目標）車、機。
    // 車一衝，拉走的是整隻大魚；機器人一拉，牙下來了，大魚被甩一圈。「鯊、痛、拔、跟、進」都不在字庫，所以叫大魚、「牙不好」
    id: 'tooth', title: '大魚哭了', hero: 'mouse', emoji: '🦷',
    pages: [
      { id: 'cry', text: '大魚哭了！牙不好！' },
      { id: 'in', ask: '牙裡有＿！', all: true, options: [
        { char: '蟲', emoji: '🐛', text: '是蟲！蟲在吃糖！' },
        { char: '蜂', emoji: 'prop:bee', text: '是蜂！小鼠大叫！' },
        { char: '龜', emoji: 'prop:turtle', text: '是龜！龜在牙上睡！' },
      ] },
      { id: 'pull', ask: '用＿拉牙！', options: [
        { char: '車', emoji: '🚗', text: '是車！車把大魚拉走了！' },
        { char: '機', emoji: '🤖', text: '是機器人！牙下來了！', ok: true },
      ] },
      { id: 'end', text: '好大的牙！大魚笑了！' },
    ],
  },
  {
    // 2026-11-30：浣熊花生（hero:raccoon）的名字一直被叫錯，而且叫錯的那個字會真的發生在他身上——叫他「花傘」，一把花傘把他吹上天。
    // 他越來越無奈：小豬先叫錯兩次（全部都要：傘、瓜；只選一個就接「他好累」太快），他每次都爬起來客客氣氣伸手比「是花生」；接著嘆一大口氣、整隻攤平在地上；
    // 大家再叫錯（全部都要：星、蛇、車），他攤著連動都不動，星砸、蛇纏、車開過去，只抬一下眼；最後跳起來大叫「是花生！」。
    // 回馬槍：大家終於叫對了——「花生」兩個字也會演出來，一大堆花生從天上掉下來把他埋了；他放棄了，吃花生。
    // 選項的字是他看過、聽起來像「生」或常錯的：星（最該練）、蛇、車、傘、瓜。「生」還沒看過字卡，只在句子裡（幾乎每頁都有「花生」）。
    // 花星、花蛇、花車、花傘、花瓜、花生堆是道具圖（props-36）
    id: 'peanut', title: '他叫花生', hero: 'raccoon', emoji: '🥜',
    pages: [
      { id: 'hi', text: '他叫花生。大家好！' },
      { id: 'pig', ask: '小豬叫他花＿！', all: true, options: [
        { char: '傘', emoji: 'prop:umbrella-flower', text: '是花傘！他飛上天了！' },
        { char: '瓜', emoji: 'prop:melon-flower', text: '是花瓜！瓜打到他的頭！' },
      ] },
      { id: 'sigh', text: '是花生，花生。他好累。' },
      { id: 'call', ask: '大家都叫他花＿！', all: true, options: [
        { char: '星', emoji: 'prop:star-flower', text: '是花星！星打到他了！' },
        { char: '蛇', emoji: 'prop:snake-flower', text: '是花蛇！蛇把他抱起來！' },
        { char: '車', emoji: 'prop:car-flower', text: '是花車！車開過去了！' },
      ] },
      { id: 'mad', text: '他大叫，是花生！花生！' },
      { id: 'pile', text: '好！大家叫他花生！' },
      { id: 'end', text: '花生吃花生。' },
    ],
  },
  {
    // 2026-11-30：大腳怪（hero:bigfoot）的腳太大，走路又不看下面，一直踩到東西。大腳是這本的明星：每一頁的鏡頭、道具都圍著那雙腳。
    // 腳下有什麼（全部都要）：蛙（踩扁了，啵一聲彈回來、跳到他鼻子上不走）、星（掉在地上的星星好燙，他抱著腳一直跳）、
    // 龜（縮進殼裡變成滑板，他一屁股坐上去，烏龜載著他咻一聲跑掉、繞一圈回來）。
    // 腳好累、黑黑的，大腳去哪裡洗（有目標）：河（對的：冰冰涼涼，小魚來親腳底，他癢到笑翻）；茶（一大碗熱茶，燙到跳上天）；土（腳被種在土裡，澆水，腳上開花）。
    // 回馬槍：他學會低頭看腳下了——結果沒看前面，一頭撞上樹，蛙又跳到他鼻子上。
    // 選項的字是他在「餵大怪獸」答錯過的：蛙、星（各 4 次）、河、茶（各 2）、龜（1）；土看過但從來沒當過選項。
    // 「踩、痛、髒、放、燙、滑、路、出」都不在字庫，所以說「腳下有」「好熱」「黑黑的」「去河裡洗一洗」。蛙、星、河、茶碗、土堆等是道具圖（props-38）
    id: 'bigstep', title: '大腳怪的大腳', hero: 'bigfoot', emoji: '🦶',
    pages: [
      { id: 'big', text: '大腳怪的腳好大好大！' },
      { id: 'walk', text: '他走來走去，不看下面。' },
      { id: 'step', ask: '他的腳下有＿！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog-flat', text: '是蛙！蛙跳到他的鼻子上！' },
        { char: '星', emoji: 'prop:star-hot', text: '是星！好熱！好熱！' },
        { char: '龜', emoji: 'prop:turtle-shell', text: '是龜！他坐在龜上跑了！' },
      ] },
      { id: 'dirty', text: '他的大腳好累，黑黑的。' },
      { id: 'wash', ask: '大腳去＿裡洗一洗！', options: [
        { char: '河', emoji: 'prop:fish-kiss', text: '是河！小魚親他的腳！', ok: true },
        { char: '茶', emoji: 'prop:tea-bowl', text: '是茶！他跳到天上了！' },
        { char: '土', emoji: 'prop:dirt', text: '是土！他的腳開花了！' },
      ] },
      { id: 'know', text: '他知道了，要看下面！' },
      { id: 'end', text: '他沒看前面。是樹！' },
    ],
  },
  {
    // 2026-12-01：天馬（hero:pegasus）晚上飛上天，肚子餓了，天上的東西看起來都好好吃——他真的把天上的東西吃了。整本都在天上，他站在雲朋友（cloud-happy）身上。
    // 他吃了什麼（全部都要）：雲（軟軟的，吃下去肚子裡打雷，一打嗝吐出一朵小烏雲在他頭上下雨）、星（脆脆的，肚子一閃一閃，一個星星屁把他噴出畫面再繞回來）、
    // 月（月公公在睡覺，他飛過去咬一大口，月公公少了一口、哭著跑掉）。
    // 天黑黑的、月公公在哭，雲朋友也氣鼓鼓地瞪他；他說對不起，想到辦法：給天上一個圓圓的東西（有目標）：
    // 餅（對的：月餅掛上天，天上有新的月，月公公笑了）、蛋（掛上去破掉，蛋黃掉在他頭上像頂了一個荷包蛋）、球（掛不住，在他的頭、月公公、雲之間跳來跳去）。
    // 回馬槍：新的月是月餅……好甜！他忍不住再咬一口，月公公嚇得逃走。
    // 選項的字：星（餵大怪獸答錯 4 次）、雲、月、餅、蛋、球（看過、很少當選項或 box 低）；句子裡多放他答錯過的天、晚、黑。
    // 「圓、亮、咬、掛、放、又、掉」都不在字庫，所以說「少了一口」「屁是星星」「再吃一口」。被咬一口的月公公／月餅／星星／雲、打破的蛋是道具圖（props-39），吃的姿勢是天馬的 G 表
    id: 'skyeat', title: '天馬好餓', hero: 'pegasus', emoji: 'prop:mooncake-bite',
    pages: [
      { id: 'up', text: '晚上，天馬飛上天。' },
      { id: 'hungry', text: '他的肚子叫了。他好餓！' },
      { id: 'eat', ask: '他吃了＿！', all: true, options: [
        { char: '雲', emoji: 'prop:cloud-bite', text: '是雲！他的肚子打雷了！' },
        { char: '星', emoji: 'prop:star-bite', text: '是星！他的屁是星星！' },
        { char: '月', emoji: 'prop:moon-bite-cry', text: '是月！月公公少了一口！' },
      ] },
      { id: 'cry', text: '天黑黑的。月公公哭了。' },
      { id: 'sorry', text: '天馬說，對不起！' },
      { id: 'give', ask: '給天上一個＿！', options: [
        { char: '餅', emoji: 'prop:mooncake', text: '是餅！天上有新的月了！', ok: true },
        { char: '蛋', emoji: 'prop:egg-splat', text: '是蛋！蛋黃在他的頭上！' },
        { char: '球', emoji: '⚽', text: '是球！球跳來跳去！' },
      ] },
      { id: 'end', text: '好甜的月！他再吃一口！' },
    ],
  },
  {
    // 2026-12-01：大力士（hero:strongman）什麼都舉得起來，單手托著一頭大象走回家——家門卻怎麼樣都打不開。其實門是用推的，他一直用拉的、用蠻力。
    // 他用什麼開門（全部都要）：腳（一腳踢下去，腳插進門板拔不出來，單腳跳、拔、拔……啵！一屁股坐在地上，門一點事也沒有）、
    // 頭（拍拍亮亮的光頭，助跑一撞，咚！門沒事，頭上腫起一個包，越腫越大）、牙（亮出一排大白牙，咬住門把往後拉……啵！門把被拔下來還咬在嘴裡，他飛出去；門把自己跳回門上）。
    // 他氣到把整個家抱起來、舉過頭搖一搖，門還是關著的；放回去，累得坐下。叫誰來開門（有目標）：
    // 貓（對的：一隻很跩的小貓走過來，伸一隻小爪子輕輕一推，門「咿呀」開了，他下巴掉下來）、牛（大牛衝過來撞門，被門彈飛上天變成一顆星）、
    // 豹（小豹跑太快煞不住，整隻像海報一樣貼在門上，慢慢滑下來）。小貓教他：門要推，不是拉！他用一根手指輕輕一推，門開了。
    // 回馬槍：門開了，可是他的胸膛比門寬，卡在門口進不去；小貓從他腳邊大搖大擺走進去，門在他面前關上。
    // 選項的字：豹（餵大怪獸答錯 4 次、從沒當過選項）、牛、牙（各答錯 1 次）、貓、腳、頭（看過，貓從沒當過選項）。
    // 「舉、進、出、關、踢、撞、咬、痛、住、輕」都不在字庫，所以說「抱起來」「腳在門裡」「過不去」。家、門、門把、貓、牛、豹的貼圖是道具圖（props-40），踢、撞、咬、拉、推的姿勢是大力士的 G 表
    id: 'door', title: '門打不開', hero: 'strongman', emoji: '🚪',
    pages: [
      { id: 'home', text: '大力士回家了。' },
      { id: 'stuck', text: '門打不開！' },
      { id: 'try', ask: '他用＿開門！', all: true, options: [
        { char: '腳', emoji: '🦶', text: '是腳！他的腳在門裡了！' },
        { char: '頭', emoji: 'prop:bump', text: '是頭！頭上有一個大包！' },
        { char: '牙', emoji: 'prop:knob', text: '是牙！門把在他的嘴裡！' },
      ] },
      { id: 'lift', text: '他把家抱起來了！' },
      { id: 'call', ask: '叫＿來開門！', options: [
        { char: '貓', emoji: 'prop:cat-push', text: '是貓！小貓一推，門開了！', ok: true },
        { char: '牛', emoji: 'prop:cow-fly', text: '是牛！牛飛到天上了！' },
        { char: '豹', emoji: 'prop:leopard-splat', text: '是豹！太快了！豹在門上！' },
      ] },
      { id: 'push', text: '門要推，不是拉！' },
      { id: 'end', text: '門太小了！他過不去！' },
    ],
  },
  {
    // 2026-12-01：石頭人（hero:golem）鼻子上爬了一隻毛毛蟲，打一個超大的噴嚏，頭咻一聲飛走了。沒有頭的身體還是會走、會摸、會嚇一跳，到處找東西當頭。
    // 他的新頭（全部都要）：包（熱呼呼的大包子當頭，香味把小豬引來，一口、兩口吃掉）、龜（烏龜的頭剛好像他的臉，一拍就縮進殼裡，自己慢慢爬下來爬走）、
    // 燈（大燈泡轉進脖子上，叮一聲亮了，蝴蝶、獨角仙、蜜蜂全飛來圍著轉，趕不走，只好把燈泡丟掉）。
    // 中間給他看一眼：頭自己笑嘻嘻地滾來滾去玩。頭在哪裡（都可以，三個都找得到，結尾一樣是身體把頭捧在胸前）：
    // 河（頭在河裡漂、青蛙坐在頭上當船）、田（頭跟西瓜排在田裡，小豬來挑瓜，一咬——喀！牙齒飛出去）、雪（頭變成雪人的頭，冷到打噴嚏，雪人炸開）。
    // 頭回來了：用力一放——裝反了，翻回來才對。回馬槍：毛毛蟲又來了，他忍不住打噴嚏——這次頭沒飛走，是身體被噴飛了，只剩一顆頭。
    // 選項的字：河（餵大怪獸答錯 2 次）、龜、田（各答錯 1 次，田從沒當過選項）、包（看過、從沒當過選項）、燈、雪（看過）；句子裡多放他答錯過的蟲、蛙。
    // 「噴嚏、哈啾、癢、放、找、哪、當、滾、縮、次」都不在字庫，所以說「鼻子上有蟲」「他的新頭是」「摸來摸去」「頭去玩了」「頭沒飛走，是他飛走了」。
    // 沒有頭的身體是石頭人的 G 表，單獨一顆頭、燈泡、像「田」字的田、被咬一口的包子是道具圖（props-41）
    id: 'rockhead', title: '頭飛走了', hero: 'golem', emoji: 'prop:golem-head-laugh',
    pages: [
      { id: 'bug', text: '石頭人的鼻子上有蟲。' },
      { id: 'fly', text: '他的頭飛走了！' },
      { id: 'gone', text: '頭不見了！他摸來摸去。' },
      { id: 'new', ask: '他的新頭是＿！', all: true, options: [
        { char: '包', emoji: 'prop:bao-bite', text: '是包子！小豬吃了他的頭！' },
        { char: '龜', emoji: 'prop:turtle-shell', text: '是龜！龜慢慢爬走了！' },
        { char: '燈', emoji: 'prop:bulb-on', text: '是燈！蝶和蟲都飛來了！' },
      ] },
      { id: 'where', text: '他的頭去玩了！' },
      { id: 'find', ask: '他的頭在＿裡！', options: [
        { char: '河', emoji: 'prop:frog', text: '是河！蛙坐在他的頭上！', ok: true },
        { char: '田', emoji: 'prop:field', text: '是田！小豬要吃他的頭！', ok: true },
        { char: '雪', emoji: 'prop:golem-head-cold', text: '是雪！他的頭在雪人上！', ok: true },
      ] },
      { id: 'back', text: '頭回來了！他好開心！' },
      { id: 'end', text: '頭沒飛走，是他飛走了！' },
    ],
  },
  {
    // 2026-12-01：好久沒下雨，田乾了，田裡的蛙渴得吐舌頭。雷公（hero:thunder）飛來要打雷下雨，搬出一面大鼓用力一敲——噗！鼓面破了一個大洞，打不出雷。
    // 他只好到處找東西來打（全部都要，每一種敲下去的聲音和下場都不一樣，都沒有雨）：羊（軟綿綿的背怎麼敲都沒聲音，羊毛被敲得滿天飛、全黏在他身上，
    // 他變成一隻羊；光溜溜的羊害羞跑掉）、米（一大袋米被雷電打到，啵啵啵爆成爆米花，下起一場爆米花雨，蛙吃得好開心——吃完更渴了）、
    // 熊（睡著的大熊肚子咚咚響，像打雷！熊醒了，抓起他的鼓槌，換熊打他的頭）。
    // 雷公累癱，蛙快哭了；天上飄來一朵胖胖的白雲。蛙說打哪裡（有目標）：雲（對的：雲被敲得哇一聲哭出來——下雨了！）、
    // 日（太陽被敲得更大更熱，把他的屁屁烤到冒火，他滿場亂跑）、山（敲一下山，過一會兒回音轟一聲傳回來，把他吹飛出畫面）。
    // 下雨了，田變綠、積了一攤水，蛙跳進去游泳。回馬槍：雲哭完了，換它學雷公——啪！一道小閃電打在他的屁屁上（主角館名字動畫的那一招，這本只用一次）。
    // 選項的字：羊、米（看過、從沒當過選項）、熊、雲、日、山（看過、很少當選項）；句子裡多放「雷」「雨」「田」「蛙」（田、蛙是他答錯過的字）。
    // 「鼓、破、渴、乾、久、敲、成、出、醒、咚、噗」都不在字庫（乾還是多音字），所以說「有一個大洞」「沒有雷了」「雷公也是羊了」「米都開花了」。
    // 大鼓、破掉的大鼓、乾掉的田、好渴的蛙、綿羊與光溜溜的綿羊、一袋米、爆米花、大哭的雲是道具圖（props-42）
    id: 'drum', title: '雷公打雷', hero: 'thunder', emoji: 'prop:big-drum-broken',
    pages: [
      { id: 'dry', text: '田裡沒有水。蛙好想喝水。' },
      { id: 'come', text: '雷公來了！他要打雷下雨！' },
      { id: 'hole', text: '有一個大洞！沒有雷了！' },
      { id: 'hit', ask: '他打＿！', all: true, options: [
        { char: '羊', emoji: 'prop:sheep-bald', text: '是羊！雷公也是羊了！' },
        { char: '米', emoji: 'prop:popcorn', text: '是米！米都開花了！' },
        { char: '熊', emoji: 'prop:bear-roar', text: '是熊！熊打他的頭！' },
      ] },
      { id: 'tired', text: '雷公好累。蛙要哭了。' },
      { id: 'frog', ask: '蛙說，打＿！', options: [
        { char: '雲', emoji: 'prop:cloud-cry', text: '是雲！雲哭了，下雨了！', ok: true },
        { char: '日', emoji: 'prop:sun-hot', text: '是日！他的屁屁有火！' },
        { char: '山', emoji: 'prop:mountain', text: '是山！山把他打飛了！' },
      ] },
      { id: 'rain', text: '下雨了！蛙好開心！' },
      { id: 'end', text: '雲打雷了！打到他的屁屁！' },
    ],
  },
  {
    // 2026-12-01：大腳怪（hero:bigfoot）的第二本。晚上，爸爸、媽媽、楊捷睿在森林裡露營，大家都睡了。大腳怪半夜口渴醒來，要走過營地去河邊喝水，
    // 可是他的腳太大——一踮腳就「咚！」地一震，把人吵起來，他嚇得蹲下來遮眼睛（只藏得住頭，一雙大腳露在外面）。
    // 誰起來了（全部都要）：爸（爸爸閉著眼睛夢遊，連人帶睡袋一跳一跳跳過來，把他的大腳當枕頭睡）、
    // 媽（媽媽從帳篷出來「噓——！」一聲比他的腳還大聲，把他吹得滑出去撞到樹，自己摀嘴縮回去）、燕（樹上的燕子窩掉在他頭上，小燕子把他當媽媽）。
    // 他用什麼走（有目標）：手（倒立用手走，一點聲音都沒有，一雙大腳在天上晃，一路走到河邊）、
    // 膝（跪著走，叩、叩、叩，膝蓋紅通通，忍不住大叫，大家都起來了）、屁（坐在地上放屁，噗——！屁把他往前推，大家捏著鼻子起來）。
    // 回馬槍：他喝了好多水，打了一個超大的嗝，大家都起來了，連貓頭鷹和燕子都飛起來——只有楊捷睿翻個身繼續睡（從頭到尾都沒起來）。
    // 選項的字：爸、燕（餵大怪獸各答錯 2 次）、媽（答錯 1 次）、膝（看過、從沒當過選項）、手、屁（看過）；句子裡多放他答錯過的晚、黑、怕、河。
    // 「砰、聲、吵、醒、噓、渴、悄、輕、吹、嗝、窩、臭、痛、跪」都不在字庫，所以說「起來了」「把他叫飛了」「膝好紅」「屁把他推走了」。
    // 倒立、跪著走、放屁往前推、捧水喝、打嗝、比噓、睡覺是大腳怪的 G 表；帳篷、睡袋、營火、屁雲、貓頭鷹是道具圖（props-43）
    id: 'tiptoe', title: '晚上想喝水', hero: 'bigfoot', emoji: 'prop:tent',
    pages: [
      { id: 'night', text: '晚上，天好黑。大家都睡了。' },
      { id: 'step', text: '大腳怪想喝水。他的腳好大！' },
      { id: 'wake', ask: '＿起來了！', all: true, options: [
        { char: '爸', emoji: '💤', text: '是爸爸！爸爸睡在大腳上！' },
        { char: '媽', emoji: '🤫', text: '是媽媽！媽媽把他叫飛了！' },
        { char: '燕', emoji: 'prop:nest', text: '是燕子！小燕子叫他媽媽！' },
      ] },
      { id: 'think', text: '他好怕。不能用腳走！' },
      { id: 'walk', ask: '他用＿走！', options: [
        { char: '手', emoji: '🙌', text: '是手！手好小，大家都在睡。', ok: true },
        { char: '膝', emoji: '🦵', text: '是膝！膝好紅！他大叫了！' },
        { char: '屁', emoji: 'prop:fart-cloud', text: '是屁！屁把他推走了！' },
      ] },
      { id: 'drink', text: '到河了！他喝了好多水。' },
      { id: 'end', text: '大家都起來了！楊捷睿沒有。' },
    ],
  },
  {
    // 2026-12-01：天馬（hero:pegasus）的第二本（第一本「天馬好餓」在晚上的天上吃東西；這本在黃昏的雪山上，他會飛，只是怕高）。
    // 他一開心就一路往上飛，停在一座又高又尖的山頂上；往下一看——好高！山下的楊捷睿、小豬、花生小得像螞蟻，他四隻腳抱著山尖發抖，不敢下來。
    // 大家用什麼辦法幫他（全部都要，每一種出包的方式都不一樣）：叫（大家一起大叫「下來！」，聲音一路爬上山、在兩座山之間彈來彈去，
    // 把旁邊高山上的雪震下來，整團蓋在他身上——下來的是雪，不是他）、丟（大家把繩子、枕頭、球丟上去給他，一樣一樣都打在他頭上；
    // 球彈回山下，砸在丟的小豬頭上）、接（大家拉開一條大毯子在山下接他，他閉眼一跳——毯子像彈簧床把他彈回去，飛得比原來還高，又掛回山尖上）。
    // 他好怕，肚子也餓了。山下有什麼（有目標）：粥（對的：一大鍋香噴噴的白粥，他一聞到就忘了怕，咻一聲衝下來埋頭大吃——他就是貪吃的天馬）、
    // 沙（他鼓起勇氣跳進沙堆，頭下腳上整隻插進去，只剩四隻腳在外面踢；大家像拔蘿蔔一樣把他拔出來，他嚇得一路飛回山上）、
    // 蝦（他一屁股坐上去，大蝦夾住他的屁屁，痛得像火箭一樣衝回山頂，蝦還夾在屁屁上，最後掉下去）。
    // 回馬槍：粥吃光了，他吃到滿臉是粥、肚子圓滾滾，打了一個大飽嗝——一開心，又飛到山頂上，往下一看：好高！山下三個朋友一起跌倒在地上。
    // 選項的字：叫、丟、接、粥、沙、蝦（看過、從沒當過選項）；句子裡多放他答錯過的天（兩次）、上、怕，和山、高。
    // 「又、往、敢、掉、喊、聲、音、被、拿、鍋、飽、頂」都不在字庫，「得」是多音字，所以說「不能下來」「飛回山上了」「一開心，就飛到山上了」。
    // 尖山、聲波、野餐毯、一大鍋粥與吃光的鍋、一坨粥、沙堆、大蝦與夾人的大蝦是道具圖（props-44）
    id: 'toohigh', title: '天馬下不來', hero: 'pegasus', emoji: 'prop:peak',
    pages: [
      { id: 'up', text: '天馬好開心，飛到天上了！' },
      { id: 'high', text: '山好高！他好怕，不能下來了！' },
      { id: 'help', ask: '大家＿他！', all: true, options: [
        { char: '叫', emoji: 'prop:shout-wave', text: '叫他下來！是雪下來了！' },
        { char: '丟', emoji: 'prop:pillow', text: '丟上去！都打到頭了！' },
        { char: '接', emoji: 'prop:blanket', text: '他跳了！飛回山上了！' },
      ] },
      { id: 'hungry', text: '他好怕，也好餓！' },
      { id: 'down', ask: '山下有＿！', options: [
        { char: '粥', emoji: 'prop:congee-pot', text: '是粥！他不怕了，飛下來吃！', ok: true },
        { char: '沙', emoji: 'prop:sand-pile', text: '是沙！他的頭在沙裡！' },
        { char: '蝦', emoji: 'prop:shrimp-pinch', text: '是蝦！蝦在他的屁屁上！' },
      ] },
      { id: 'end', text: '他一開心，就飛到山上了！' },
    ],
  },
  {
    // 2026-12-01：大力士（hero:strongman）的第二本（第一本「門打不開」在家門口；這本在馬戲團的舞台上）。
    // 大獅子對著他大吼，觀眾（楊捷睿、兔子女孩、小恐龍）都嚇得抱頭，他打個哈欠就把獅子舉過頭——他什麼都不怕！
    // 來了一隻什麼（全部都要，每一種嚇法都不一樣）：蟲（一隻小毛毛蟲爬上他的鞋尖，他尖叫一聲跳到楊捷睿的手上，楊捷睿舉著他發抖；毛毛蟲只是打了個哈欠）、
    // 蝶（蝴蝶停在他的鼻尖上，他僵住不敢呼吸，臉越憋越紅，「噗哈——」一口氣把蝴蝶吹走，自己直挺挺往後倒下去）、
    // 犬（一隻比他的鞋子還小的小狗對他「汪！」，他嚇得跳到馬戲團的圓台上踮腳發抖；小狗跳上來舔他的臉，他昏倒滑下來）。
    // 他躲在圓台後面偷看，三個小東西也來看他，他臉紅了。他怎麼了（有目標）：笑（對的：毛毛蟲爬到他身上，好癢！他笑到在地上打滾，
    // 笑完發現小小的一點都不可怕，伸出一根手指讓毛毛蟲站上來揮手）、怕（他一路往後退，一頭鑽進魔術師的帽子裡，只露出兩隻腳在發抖，帽子一跳一跳）、
    // 呆（他嚇呆了，變成一尊灰灰的石像，蟲爬上頭、蝶停在鬍子上、小狗聞他的靴子，楊捷睿還幫石像拍照；「哈啾！」一聲才活過來）。
    // 他用一隻手把小狗、蝶、蟲疊起來輕輕舉高，大家拍手。回馬槍：開場那隻大獅子又來了，對著小東西大吼——毛毛蟲對牠揮揮手，
    // 獅子嚇得縮成一團跳到大力士的頭上，大力士哈哈大笑。
    // 選項的字：蟲、蝶、怕（餵大怪獸各答錯 1 次）、犬、笑、呆（看過、從沒當過選項）；句子裡多放他答錯過的怕、小、蟲。
    // 「狗、舉、躲、癢、滾、像、動、照、哈啾、帳篷、鼓、嚇」都不在字庫，所以說「小犬」「他跳上去了」「他在帽子裡」「爬來爬去」。
    // 小狗五張、倒放的魔術帽、打哈欠與站起來揮手的毛毛蟲、合起翅膀的蝴蝶是道具圖（props-45）
    id: 'eek', title: '大力士怕什麼', hero: 'strongman', emoji: 'prop:caterpillar',
    pages: [
      { id: 'show', text: '大力士好有力！他什麼都不怕！' },
      { id: 'come', ask: '來了一隻＿！', all: true, options: [
        { char: '蟲', emoji: 'prop:caterpillar-yawn', text: '是蟲！他跳到楊捷睿的手上！' },
        { char: '蝶', emoji: 'prop:butterfly', text: '是蝶！蝶在他的鼻子上！' },
        { char: '犬', emoji: 'prop:puppy-bark', text: '是小犬！汪！他跳上去了！' },
      ] },
      { id: 'hide', text: '他不怕大的，只怕小的！' },
      { id: 'feel', ask: '他＿了！', options: [
        { char: '笑', emoji: '🤣', text: '他笑了！小蟲爬來爬去！', ok: true },
        { char: '怕', emoji: 'prop:magic-hat', text: '他怕了！他在帽子裡！' },
        { char: '呆', emoji: '🗿', text: '他呆了！蟲在他的頭上！' },
      ] },
      { id: 'end', text: '他不怕小的了！大家拍手！' },
      { id: 'last', text: '大獅子也怕小蟲！' },
    ],
  },
  {
    // 2026-12-01：石頭人（hero:golem）的第二本（第一本「頭飛走了」是打噴嚏把頭噴飛；這本他一直在睡）。
    // 石頭人在森林裡打個大哈欠，縮成一顆圓石睡著了——閉著眼睛、長著青苔，看起來就是一顆大石頭，大家一個一個跑來把他當石頭用。
    // 誰來了（全部都要，每一種的用法、下場都不一樣，他都沒起來，只在睡夢裡反應）：鹿（小鹿把他當磨角石，角蹭來蹭去——他睡夢中咯咯笑到整顆抖，
    // 小鹿以為石頭會笑，嚇得四腳朝天）、蜂（一群蜜蜂在他頭上蓋了一個蜂窩，蜂蜜流到嘴邊，他睡夢中伸舌頭一直舔；蜜蜂氣得螫他，針叮一聲彎掉，蜜蜂暈了）、
    // 王（一位小國王把他當寶座，一屁股坐上去發號施令——他一個大呼嚕，把國王連人帶皇冠彈上天，國王倒栽蔥插進草叢，皇冠掉在石頭人頭上）。
    // 三位客人都來了，敲一敲、推一推，大家都說他是石頭。天上下來了什麼（有目標）：雨（對的：雨澆在他頭上，頭頂的小芽長高、開出一朵大黃花，他被冰冰的雨滴叫起來）、
    // 光（太陽從樹縫照下來一道光，他皺眉遮眼、翻個身——把小鹿、蜜蜂、國王全壓在下面，繼續睡）、葉（一大堆葉子落下來把他埋成一座葉子山，石頭不見了，
    // 小鹿跳進去玩，他打個噴嚏把葉子全噴飛，還是沒起來）。
    // 回馬槍：他站起來伸懶腰——大家發現「石頭會走！」嚇呆了，一動也不動變成三顆灰灰的「石頭」；他歪頭看一看，打個哈欠，坐在國王身上又睡著了。
    // 選項的字：蜂（餵大怪獸答錯 1 次）、鹿、王、雨、光（看過、從沒當過選項）、葉（看過、當過 1 次）；句子裡多放他答錯過的天、上、小、蜂，和「石頭」。
    // 「動、醒、吹、站、照、當、舔、蜜、皇、冠、又、倒、掉、埋」都不在字庫，所以說「起來了」「石頭會走」「石頭不見了」「大家都在他下面」「坐上去睡了」。
    // 縮成圓石睡覺、睡夢中笑／舔／打呼／皺眉、坐起來揉眼睛、伸懶腰、坐著睡是石頭人的 H 表；小國王四張、皇冠、蜂窩、撞暈的蜜蜂、長高的小芽與大黃花是道具圖（props-46）
    id: 'rocknap', title: '石頭人睡了', hero: 'golem', emoji: '💤',
    pages: [
      { id: 'nap', text: '石頭人在森林裡睡了。' },
      { id: 'come', ask: '＿來了！', all: true, options: [
        { char: '鹿', emoji: 'prop:deer-shock', text: '是小鹿！石頭會笑！' },
        { char: '蜂', emoji: 'prop:bee-dizzy', text: '是蜂！蜂的家在他頭上！' },
        { char: '王', emoji: 'prop:crown', text: '是大王！大王飛上天了！' },
      ] },
      { id: 'stone', text: '大家都說，他是石頭！' },
      { id: 'sky', ask: '＿下來了！', options: [
        { char: '雨', emoji: 'prop:flower-big', text: '是雨！他的頭上開花了！', ok: true },
        { char: '光', emoji: '☀️', text: '是光！大家都在他下面！' },
        { char: '葉', emoji: 'prop:leaf-pile', text: '是葉！石頭不見了！' },
      ] },
      { id: 'up', text: '他起來了！石頭會走！' },
      { id: 'end', text: '大家呆了！他坐上去睡了。' },
    ],
  },
  {
    id: 'spark', title: '電太多了', hero: 'thunder', emoji: 'prop:bolt',
    pages: [
      { id: 'dark', text: '天黑了，家裡沒有電了！' },
      { id: 'come', text: '雷公飛來了！他有好多電！' },
      { id: 'give', ask: '他把電給＿！', all: true, options: [
        { char: '機', emoji: '🤖', text: '是機器人！他跳跳跳！' },
        { char: '車', emoji: '🚗', text: '是小車！小車跑太快了！' },
        { char: '燈', emoji: 'prop:bulb-on', text: '是燈！燈變大，變大，不見了！' },
      ] },
      { id: 'mess', text: '電太多了！頭髮飛起來了！' },
      { id: 'thank', ask: '大家給他＿！', options: [
        { char: '心', emoji: 'prop:heart-card', text: '是愛心！燈一個一個開了！', ok: true },
        { char: '苦', emoji: 'prop:bittermelon-bite', text: '是苦瓜！好苦！好苦！' },
        { char: '木', emoji: 'prop:stick-burnt', text: '是木頭！木頭黑了！' },
      ] },
      { id: 'lit', text: '晚上有光了！大家拍手！' },
      { id: 'end', text: '他打了一個大雷！沒電了！' },
    ],
  },
  {
    // 2026-12-01：大腳怪（hero:bigfoot）的第三本（第一本「大腳怪的大腳」一直踩到東西、第二本「晚上想喝水」半夜腳步太大聲；這本是白天在花園玩「你看不到我」）。
    // 楊捷睿、小豬、兔子女孩蹲下來遮住眼睛數數，大腳怪要快快藏好——可是他太大了，蹲在一朵小花後面，小花只到他的腳趾。
    // 他在什麼後面（全部都要，每一種藏不住的樣子都不一樣）：門（一扇門啵一聲冒出來，他走進去要把門拉上，門砰一聲撞到他的大腳彈開；
    // 抬起一隻腳再拉，撞到另一隻；蹲下來門終於關上了——一雙大腳底整個露在門外面）、竹（地上冒出竹筍、咻地長成一根竹子，竹子只遮得住他的鼻子；
    // 他憋氣變瘦變高，還是比竹子胖，憋不住「噗哈」，變得比原來還圓，把竹子彈得晃來晃去）、書（天上掉下一本小繪本，他拿起來遮住臉、還拿反了；
    // 大家走過來，小豬跳上他的腳趾拿放大鏡從書上面探頭，他把書放下來，四隻眼睛對看，他嚇得把書丟上天，書倒蓋在他頭上）。
    // 大腳怪不見了？他其實蹲在大家的後面（讀的人看得到，大家看不到）。大家快用什麼（有目標）：鼻（對的：大腳的味道從後面飄過來，小豬轉身一路聞，
    // 聞到大腳底——好癢！大腳怪笑到躺下去、大腳朝天亂踢，被找到了）、耳（大家把手放在耳朵旁邊往前聽；他在後面憋氣憋到臉紅，憋不住「噗——」一口氣
    // 把大家吹得往前飄，大家抬頭看天：是風啊）、腦（大家用力想、想到頭上冒出一顆紅通通冒煙的大腦，熱得一直搧風；溫柔的大腳怪在後面抬起大腳幫大家搧涼，
    // 大家好舒服，還是沒回頭）。
    // 回馬槍：換大腳怪遮住眼睛「不看了」，大家偷偷蹲到他的大腳後面；他睜開眼睛看左邊、看右邊、看天上、回頭看，往前走幾步大家也跟著走，就是沒看腳下。
    // 選項的字：門（看過、從沒當過選項）、竹、書（看過）、鼻、耳（看過）、腦（餵大怪獸答錯 1 次、從沒當過選項）。
    // 腦取代派工單建議的口：用口叫他跟用耳聽都是「聲音」，演不出第三種不一樣的笑點；腦是他答錯過、從沒當過選項的字。
    // 「藏、躲、找、哪、數、次、換、吸、氣、臭、香、蹲、關」都不在字庫，所以說「大家不看了」「他在後面」「聞到大腳了」「大家只聽到風」「想一想，頭好熱」。
    // 自己站著的門（關著／打開）、拿反的小繪本、過熱的大腦、味道、竹筍是道具圖（props-48），竹子用 props-31 的 bamboo
    id: 'hideseek', title: '大腳怪在這裡', hero: 'bigfoot', emoji: 'prop:door-frame',
    pages: [
      { id: 'play', text: '大家不看了，大腳怪快走！' },
      { id: 'hide', ask: '他在＿後面！', all: true, options: [
        { char: '門', emoji: 'prop:door-frame', text: '是門！大腳在門外！' },
        { char: '竹', emoji: 'prop:bamboo', text: '是竹子！竹子太瘦了！' },
        { char: '書', emoji: 'prop:picture-book', text: '是書！書好小，他好大！' },
      ] },
      { id: 'behind', text: '大腳怪不見了？他在後面！' },
      { id: 'find', ask: '大家快用＿！', options: [
        { char: '鼻', emoji: '👃', text: '是鼻！聞到大腳了！', ok: true },
        { char: '耳', emoji: '🌬️', text: '是耳！大家只聽到風！' },
        { char: '腦', emoji: 'prop:brain-hot', text: '是腦！想一想，頭好熱！' },
      ] },
      { id: 'turn', text: '大腳怪不看了！一，二，三！' },
      { id: 'end', text: '大家都在他的大腳後面！' },
    ],
  },
  {
    // 2026-12-01：天馬（hero:pegasus）的第三本（第一本「天馬好餓」把天上的東西吃掉、第二本「天馬下不來」怕高；這本在傍晚的草地上，他是載大家上天的「天馬計程車」）。
    // 天馬在大家面前飛一圈、後腳站起來亮相，小豬、猴子、小豹排成一排，跳著舉手：我也要上天！
    // 誰要上天（全部都要，每個乘客出的包都不一樣）：豬（小豬一屁股坐上去，好重！天馬拚命拍翅膀只離地一點點、滿頭汗、肚子貼地；
    // 小豬跳下來，把天馬舉過頭頂跑一圈——天馬閉著眼睛「飛」得好得意，其實是小豬在跑）、猴（猴子不乖乖坐，爬到他頭上用兩手蒙住他的眼睛，
    // 天馬看不到，在天上歪來歪去打轉；猴子又倒掛在他的尾巴上盪來盪去，最後咚一聲落地）、豹（小豹站在背上抱胸打哈欠：好慢喔！
    // 跳下來自己跑，一下子就跑到前面、回頭揮手做鬼臉，天馬在後面拚命追、追到趴在地上喘）。
    // 大家一起上來了：小豬坐在背上、猴子坐在頭上、小豹站在屁股上，太多了！他拍到臉紅，搖搖晃晃升上天。
    // 大家下來了，在哪裡（都可以，三個結局，結尾都是天馬趴在地上喘、大家站在旁邊）：川（撲通！掉進一條在流的小河，天馬四腳朝天浮在水上當小船，
    // 大家坐在他肚子上漂，爬上岸甩水）、家（一間有屋頂的房子冒出來，大家一個一個掉進煙囪，門口一個一個走出來，全身黑黑的只剩白眼睛，
    // 天馬最後卡在門口，啵一聲擠出來，大家一起甩掉黑灰）、田（一塊一格一格的田，四個人各插在一格裡，只露出頭——天馬倒栽蔥只露屁股，
    // 大家一個一個拔出來，最後一起拉天馬的尾巴，啵！）。
    // 回馬槍：天馬累到趴在地上。大家把他舉起來跑，他閉著眼睛張開翅膀——大家跑，天馬「飛」！
    // 選項的字：豹（餵大怪獸答錯 4 次、只當過 1 次選項）、田（答錯 1 次）、豬、猴（看過）、川、家（看過、從沒當過選項）；句子裡多放他答錯過的天、上、小。
    // 「背」是多音字，「舉、抬、帶、載、掉、摔、讓、換、出、進、尾巴、翅膀、煙囪、屋」都不在字庫，所以說「＿要上天」「大家一起上來了」「大家下來了」
    // 「大家都黑黑的」「田裡有大家的頭」「大家跑，天馬飛」。
    // 猴子騎著歡呼／蒙眼睛／用尾巴倒掛／雙手撐高／大笑，小豹抱胸無聊／打哈欠／雙手撐高／回頭揮手是道具圖（props-49）；河、房子、田用現成的 river、house、field
    id: 'skytaxi', title: '大家都要上天', hero: 'pegasus', emoji: 'prop:monkey-ride',
    pages: [
      { id: 'show', text: '天馬會飛！大家都要上天！' },
      { id: 'ride', ask: '＿要上天！', all: true, options: [
        { char: '豬', emoji: '🐷', text: '是小豬！天馬飛不起來！' },
        { char: '猴', emoji: 'prop:monkey-cover', text: '是猴子！天馬看不到了！' },
        { char: '豹', emoji: 'prop:leopard-wave', text: '是小豹！天馬太慢了！' },
      ] },
      { id: 'all', text: '大家一起上來了！太多了！' },
      { id: 'land', ask: '大家下來了，在＿裡！', options: [
        { char: '川', emoji: 'prop:river', text: '是川！大家在水裡游！', ok: true },
        { char: '家', emoji: 'prop:house', text: '是家！大家都黑黑的！', ok: true },
        { char: '田', emoji: 'prop:field', text: '是田！田裡有大家的頭！', ok: true },
      ] },
      { id: 'end', text: '天馬累了。大家跑，天馬飛！' },
    ],
  },
  {
    // 2026-12-01：大力士（hero:strongman）的第三本（第一本「門打不開」其實是用推的、第二本「大力士怕什麼」舉得起獅子卻怕小蟲；這本是公版民間故事「拔蘿蔔」的骨架）。
    // 田裡有一棵好大的菜（露在土外面的是一大叢比他還高的葉子），大力士什麼都舉得起來，就是拉不起來——拉、拉、拉，手一滑飛出去一屁股坐在地上。
    // 誰來拉（全部都要，每一位出的包都不一樣）：蟹（螃蟹找不到地方抓，一鉗夾住他的屁屁——他痛得跳到半天高，螃蟹還掛在屁屁上晃）、
    // 兔（兔子女孩跳到他頭上，不拉，一口一口吃葉子；葉子啵一聲又長回來，她吃到肚子圓滾滾，滾走了）、
    // 獅（獅子要幫他加油，大吼一聲——葉子嚇得縮成一團，咻一聲鑽回土裡；他拉了個空，往後倒壓在獅子身上；葉子又偷偷冒出來）。
    // 大家一起拉：大力士、兔子、獅子、螃蟹排成一串，一步一步：拉起來一點、彈回去、歪一邊、再歪另一邊、蹲低，地上裂開了。
    // 下面是什麼（都可以，三個結局，結尾都是大家站在洞旁邊）：金（啵！拉出來一根金子做的大蘿蔔，他終於輕輕鬆鬆舉過頭，丟給讀故事的你）、
    // 牙（啵！拉出來一顆超大的牙，地底下的大怪獸摸著臉冒出來——搖了好久的蛀牙終於掉了，一點都不痛了！他抱住大力士，帶著牙回洞裡）、
    // 髮（那叢葉子是地底下石頭人的頭髮！石頭人站起來，大力士抓著頭髮被吊到半空，下面兔子、獅子、螃蟹一個抓一個掛成一串，一個一個掉下來；石頭人打個哈欠回洞裡睡覺）。
    // 回馬槍：洞裡又冒出一叢更大的葉子！大家看呆了，大力士秀一下肌肉，大家排好，再拉一次。
    // 選項的字：牙（餵大怪獸答錯 1 次、只當過 1 次選項）、金、髮（看過、從沒當過選項）、蟹、兔、獅（看過，這三位是派工單建議的「來拉」的動物）；句子裡多放他答錯過的田、下。
    // 「拔、蘿、蔔、幫、忙、棵、夾、痛、終、於、啵、又、更」都不在字庫，所以說「拉不起來」「一個好大的菜」「蟹拉他的屁屁」「洞裡也有一個」。
    // 大蘿蔔葉子（被咬一口、嚇得縮成一團）、金蘿蔔、大牙、洞、裂開的土、土塊、咬著東西往後拉的獅子是道具圖（props-50）
    id: 'bigpull', title: '拉不起來的菜', hero: 'strongman', emoji: 'prop:veg-leaves',
    pages: [
      { id: 'field', text: '田裡有一個好大的菜！' },
      { id: 'pull', text: '大力士拉，拉，拉！拉不起來！' },
      { id: 'help', ask: '＿來拉！', all: true, options: [
        { char: '蟹', emoji: 'prop:crab-pinch', text: '是蟹！蟹拉他的屁屁！' },
        { char: '兔', emoji: 'prop:veg-leaves-bite', text: '是兔！兔子不拉，吃葉子！' },
        { char: '獅', emoji: 'prop:veg-leaves-droop', text: '是獅！獅子大叫，菜不見了！' },
      ] },
      { id: 'all', text: '大家一起拉！拉，拉，拉！' },
      { id: 'under', ask: '下面是＿！', options: [
        { char: '金', emoji: 'prop:gold-radish', text: '是金！好大好大的金！', ok: true },
        { char: '牙', emoji: 'prop:big-tooth', text: '是牙！大怪獸的牙！', ok: true },
        { char: '髮', emoji: 'prop:golem-head', text: '是頭髮！是石頭人的頭髮！', ok: true },
      ] },
      { id: 'end', text: '洞裡也有一個！大家再拉！' },
    ],
  },
  {
    // 2026-12-01：石頭人（hero:golem）的第三本（第一本「頭飛走了」打噴嚏把頭噴飛、第二本「石頭人睡了」睡著被當成石頭；這本他一路滾下山）。
    // 他在開滿花的小山頂上追蝴蝶，一腳踩到小石頭，咕嚕一下縮成一顆大圓石，從山上一路往下衝，越滾越快、慢不下來；整本的「等著的樣子」是球一直在轉、路邊的樹一直往後飛。
    // 前面是什麼（全部都要，每一種黏上身的東西、出的包都不一樣）：飯（衝進一大鍋白飯，變成一顆大飯糰；小豬追上來跳到他身上啃，被他帶著一圈一圈轉，
    // 一彈一彈地吃到肚子圓滾滾，飯粒跟小豬一起被甩下來）、粉（撞翻一大袋粉紅色的粉，噗！他變成粉紅色的球，跟在旁邊跑的兔子也粉紅了；
    // 粉弄得鼻子好癢，他彈開來打一個超大的噴嚏，粉全噴光，又縮回球）、豆（輾過一大袋紅豆，紅豆黏滿全身像芝麻球，轉得太快，豆子像子彈一樣一顆一顆射出去，
    // 小老鼠忍者跳、蹲、閃，最後張嘴接住一顆吃掉）。
    // 太快了：他彈開來用腳煞車，腳底冒煙也停不下來，絆到石頭又變回球，滾得更快。
    // 前面有什麼可以讓他慢下來（有目標）：沙（對的：一頭衝進一大堆沙，越滾越慢，噗一聲半顆埋在沙裡，終於停了）、
    // 冰（幫倒忙：他滾到一大塊冰上，冰塊當雪橇載著他咻咻滑，滑到飛起來，倒栽蔥落地）、山（幫倒忙：前面一座山接一座山，上山、下山、上山，像雲霄飛車，
    // 從最後一座山頂飛出去，摔成一堆石頭，組回來組錯了——手長在頭頂上）。
    // 回馬槍：他從沙裡跳出來，頭暈暈，笑著說好好玩；小豬、兔子、小老鼠從山上跑下來也要玩，他縮成球，大家跳到他身上，再滾一次！
    // 選項的字：飯、粉、豆、沙、冰、山都是監督者建議的（粉在他的字卡是「粉紅」，所以這本的粉是一大袋粉紅色的粉，演完他變粉紅色，句子也說「粉紅」）。
    // 「滾、停、黏、轉、成、次、動、暈、又、身」都不在字庫，所以說「他變球了」「慢不下來」「他是大飯糰了」「他起來了」「再來，再來」。
    // 滾動用的圓石（一般、嚇壞了、大笑、黏滿飯、沾滿粉紅色的粉、黏滿紅豆）、一大鍋飯、一大袋粉紅色的粉、一大袋紅豆是道具圖（props-51）
    id: 'rollon', title: '石頭人慢不下來', hero: 'golem', emoji: 'prop:golem-roll-scared',
    pages: [
      { id: 'top', text: '石頭人在山上走。' },
      { id: 'roll', text: '他變球了！下山了，好快！' },
      { id: 'front', ask: '前面是＿！', all: true, options: [
        { char: '飯', emoji: 'prop:golem-roll-rice', text: '是飯！他是大飯糰了！' },
        { char: '粉', emoji: 'prop:golem-roll-pink', text: '是粉！他變粉紅了！' },
        { char: '豆', emoji: 'prop:golem-roll-beans', text: '是豆！豆子飛來飛去！' },
      ] },
      { id: 'fast', text: '太快了！他慢不下來！' },
      { id: 'slow', ask: '前面有＿！', options: [
        { char: '沙', emoji: 'prop:sand-pile', text: '是沙！他慢下來了！', ok: true },
        { char: '冰', emoji: '🧊', text: '是冰！他快到飛起來了！' },
        { char: '山', emoji: '⛰️', text: '是山！上山，下山，上山！' },
      ] },
      { id: 'up', text: '他起來了，好好玩！' },
      { id: 'end', text: '大家也要玩！再來，再來！' },
    ],
  },
  {
    // 2026-12-01：雷公（hero:thunder）的第三本（第一本「雷公打雷」鼓破了到處找東西敲來求雨、第二本「電太多了」晚上來送電；這本是白天在草坡上打鼓給大家跳舞）。
    // 雷公打雷的聲音好好聽，大象、小豬、青蛙一聽就想跳：他打一下，大家跳一下（假裝要敲沒敲，青蛙已經自己跳上去了）。
    // 笑點是同一群體型差很多的朋友跟著節拍，身體做出各種誇張的跳法：大象只跳一點點、落地地一震，小豬縮腳翻跟斗，青蛙跳最高。
    // 來一個什麼樣的（全部都要，三種笑法不一樣：快是亂、慢是等、小是嚇一跳）：快（他的手快到變成一團旋風，大象腿打結倒下去、
    // 小豬原地狂跑腳底冒煙、青蛙轉成陀螺，疊成一堆）、慢（一下……一下……大家變成慢動作，青蛙跳到半空中僵住下不來、汗一滴一滴掉，
    // 大象單腳找平衡，小豬等到打哈欠、站著睡著，連他自己都打瞌睡）、小（他只用一根手指輕輕點，大家聽不到，一個一個把耳朵湊到鼓上——
    // 他忍不住來一下大的，全部被震飛，小豬頭髮炸開）。
    // 大家一起跳，越跳越高。跳到哪裡（都可以，三個結局都是大家跳累了癱在地上）：天（一跳跳到天上，在雲上跳，大象把雲踩破一個洞掉下去）、
    // 晚（一大片夜空蓋上來，月公公下來一起跳，跳到頭暈，飄回天上把晚上也帶走）、早（公雞叫、太陽升起來，大家掛著黑眼圈有氣無力地跳、站著睡著）。
    // 回馬槍：雷公睡著了，打呼也是打雷——睡著的大家每聽到一聲，就整個彈起來跳一下，落地還在睡。
    // 選項的字：快、慢、小（監督者建議的；小是餵大怪獸答錯 1 次的字）、天（答錯 2 次、從沒當過選項）、晚（答錯 1 次、從沒當過選項）、早（從沒當過選項）。
    // 「點、停、鼓、咚、亮、雞、出、轉、等、久」不在字庫，所以說「來一個快的」「快到看不見手」「慢到下不來了」「月公公也來跳」「雷公睡了，大家也在跳」。
    // 跳舞的大象、青蛙與一整片夜景是道具圖（props-52）；雷公加了 I 表「睡覺與打拍子」
    id: 'thunderdance', title: '一打雷就想跳', hero: 'thunder', emoji: 'prop:elephant-dance',
    pages: [
      { id: 'boom', text: '雷公打雷，好好聽！' },
      { id: 'jump', text: '他打一下，大家跳一下！' },
      { id: 'how', ask: '來一個＿的！', all: true, options: [
        { char: '快', emoji: 'prop:frog-spin', text: '是快！快到看不見手！' },
        { char: '慢', emoji: 'prop:frog-freeze', text: '是慢！慢到下不來了！' },
        { char: '小', emoji: 'prop:hair-puff', text: '是小！大家都聽不到！' },
      ] },
      { id: 'all', text: '大家一起跳，好好玩！' },
      { id: 'till', ask: '大家跳到＿上了！', options: [
        { char: '天', emoji: 'prop:cloud-happy', text: '是天上！大家在雲上跳！', ok: true },
        { char: '晚', emoji: 'prop:moon-happy', text: '是晚上！月公公也來跳！', ok: true },
        { char: '早', emoji: 'prop:rooster', text: '是早上！大家好想睡！', ok: true },
      ] },
      { id: 'end', text: '雷公睡了，大家也在跳！' },
    ],
  },
  {
    // 2026-12-05：小偷（hero:burglar）的第一本故事（主角館那一段是偷魚被籠子罩住；這本是晚上溜進一間好黑的屋子）。
    // 晚上，小偷扛著空空的布袋溜進一間好黑的屋子要偷東西。太黑了看不見，他只能伸手用摸的——他摸到的每一樣，都是一隻睡著的大怪獸的一部分（跟主角館的 hero:monster 同一隻紫色大怪獸，這本畫面全用道具圖 props-57、props-58）。
    // 「黑」不把畫面壓暗：房間是深藍的夜色、角色照常亮；看不見是他瞇著眼伸手亂摸、撞到椅子，東西要等他摸到才在黑裡一格一格淡出來（離開了再淡回去）。
    // 他摸到了什麼（全部都要，三種笑法不一樣：腿是扛、臉是噴、口是吞）：腿（一根好粗的紫色毛毛柱子，他以為是寶貝想整根扛走，扛不動；
    // 腳趾一動，把他彈飛、一屁股坐在地上）、臉（一大顆軟軟的毛球，他以為是大枕頭，抱著蹭臉——大怪獸鼻子癢，一個大噴嚏把他噴到牆上扁成大字形，滑下來坐在地上頭暈）、
    // 口（一個黑黑的大山洞，他以為裡面有寶貝，鑽進去——嘴巴一閉，臉頰鼓一鼓，舌頭把他捲出來吐掉，全身口水）。
    // 是大怪獸：他再往前摸，一團紫色的毛在黑裡淡出來；往上一看——鏡頭往後拉，整隻大怪獸坐在那裡打呼；牠打哈欠、眼睛一睜、站起來舉手大叫，他嚇到跳起來、抖個不停，大怪獸彎腰好奇地看他。
    // 大怪獸說，好什麼（都可以，三個結局都是大怪獸抱著他睡著）：喝（大怪獸好渴，小偷跑來跑去提水，一桶比一桶快，大怪獸一口喝光「好喝！再來，再來！」，
    // 喝到肚子圓滾滾、打一個大嗝把累癱的小偷吹倒，再伸手把他撈過去抱著睡）、夢（大怪獸打個哈欠「好夢」，把小偷抱去當娃娃睡；他偷偷溜走兩次，都被睡著的大怪獸撈回來，只好也睡了）、
    // 冷（大怪獸冷到發抖，把小偷拿去當被子蓋，可是小偷太小了：蓋上面腳結冰、蓋下面頭冷到打噴嚏，被拉上拉下越拉越快，最後大怪獸把他整個抱在懷裡）。
    // 回馬槍：早上了，小偷醒來趕快去看布袋——空的，什麼都沒偷到；大怪獸開開心心蹦過來，把他塞進他自己的布袋（G 表 insack）抱在懷裡搖（被偷走的是他）。
    // 選項的字：腿、臉、口、喝、夢、冷都是他看過、從來沒當過選項的字（監督者挑的）。問句「大怪獸說，好＿！」三個字填進去都是一句話（好喝、好夢、好冷）。
    // 「袋、亮、被、蓋、身、娃、醒、陪、照、顧、屋、房、床、枕、柱、吐、舌、自、己、西、桶、暖」都不在字庫，所以說「裡面好黑」「早上了」「小偷太小了」「再來，再來」，
    // 布袋只在畫面上演。小偷加了 G 表「摸黑」；腿的特寫與大怪獸打呼、打噴嚏、舔嘴、冷到發抖、喝水、抱著睡、伸懶腰、好渴是道具圖（props-57），
    // 醒來嚇一跳、站起來大叫、彎腰看、喝飽、打嗝、跳、伸手撈、想睡、大笑是 props-58（舊的 hero:monster 有兩張角是半透明的，深色房間裡角會不見，所以這本不用）
    id: 'nightgrab', title: '小偷摸到什麼', hero: 'burglar', emoji: 'prop:monster-hug',
    pages: [
      { id: 'come', text: '小偷晚上來了！' },
      { id: 'dark', text: '裡面好黑，他看不見！' },
      { id: 'touch', ask: '他摸到了＿！', all: true, options: [
        { char: '腿', emoji: 'prop:monster-leg', text: '是腿！好大的腿！' },
        { char: '臉', emoji: 'prop:monster-sneeze', text: '是臉！好大的臉！' },
        { char: '口', emoji: 'prop:monster-lick', text: '是口！好大的口！' },
      ] },
      { id: 'wake', text: '是大怪獸！大怪獸起來了！' },
      { id: 'want', ask: '大怪獸說，好＿！', options: [
        { char: '喝', emoji: 'prop:monster-drink', text: '好喝！再來，再來！', ok: true },
        { char: '夢', emoji: 'prop:monster-yawn', text: '是好夢！他在夢裡抱小偷！', ok: true },
        { char: '冷', emoji: 'prop:monster-cold', text: '小偷太小了！腳好冷！', ok: true },
      ] },
      { id: 'end', text: '早上了，小偷什麼都沒偷到！' },
    ],
  },
  {
    // 2026-12-05：雪人（hero:snowy）的第一本故事（主角館那一段是吹熄營火、自己融成一攤水再被堆回來；這本是大太陽底下一直變小）。
    // 藍天綠草地（白色的雪人襯在有顏色的背景上才看得清楚），太陽出來了、越照越大，雪人熱到冒汗、一滴一滴往下滴，一縮一縮地變小。他急著找涼的地方跳進去。
    // 雪人跳到什麼裡（有目標）：冰（對的：一大堆冰塊嘩啦掉下來，他一頭鑽進去，抱著冰塊越長越大，冰塊越抱越小；變回原來的大小，還對著太陽吹一口冷風，太陽嚇得逃走）、
    // 茶（幫倒忙：一大杯冒熱氣的茶，他以為是水，跳進去泡，舒服一秒——然後整個化掉，只剩一顆頭頂著紅桶子漂在茶上大叫；頭像瓶蓋一樣啵一聲彈出杯子，抖一抖長回快融化的樣子，杯子滑走）、
    // 河（幫倒忙：一條河啵一聲出現，他跳進去，撲通！凍成一塊扁扁的浮冰往右漂走；一條魚跳起來咬走他的紅蘿蔔鼻子，他大哭，撲過去搶回來；一個大浪把他打回岸上，抖一抖又是快融化的樣子）。
    // 大家來了：小豬和楊捷睿一人舉著一顆大雪球跑來，要幫他把雪補回去。
    // 雪人變什麼（都可以，三個結局都收在同一個樣子：大家站回原位、雪人變回原來的大小）：高（大家一顆一顆往他底下塞雪球，越塞越高，高到雲飄到他頭旁邊、一隻燕子停在他手套上，朋友在下面變得好小；
    // 他低頭往下看好緊張，搖搖晃晃，整疊倒下來，他咚一聲落回地上頭暈）、短（楊捷睿用力丟雪球，把他下面那顆身體打飛了，只剩一顆矮矮圓圓的雪球；他一滾就停不下來，
    // 滾過來滾過去，最後滾回來跳到被打飛又滾回來的那顆身體上，又疊回兩顆）、灰（小豬丟過去的是一顆灰灰的球，噗！一大團灰，雪人整個灰灰的；石頭人跑過來以為找到了石頭朋友，
    // 一把抱住；灰弄得石頭人鼻子好癢，一個大噴嚏，把雪人身上的灰全噴掉，雪人又白了，石頭人不好意思地走掉）。
    // 回馬槍：太陽又來了！雪人這次不怕，從背後拿出一把傘撐起來，在傘下轉傘；太陽越照越用力、照到自己冒汗，只好溜走。
    // 選項的字：茶、河（他各答錯過 2 次）、冰（那一題的正解）、高、短、灰（看過、從來沒當過選項）——監督者挑的；問句「雪人跳到＿裡了」「雪人變＿了」三個字填進去都是一句話。
    // 「又、幫、圓、像、朋、友、嗎、涼、舒、服、蘿、蔔、搶、顆、滾、停、圍、巾、桶、煙、色、漂、浮、泡、化、掉、吹、拿、咬、抓」都不在字庫，
    // 所以說「太陽來了」（出不在字庫）「魚要他的鼻子」「只有一個球」「石頭人來抱他」「不怕了」。
    // 雪人加了 G 表「熱」：只剩一顆頭、凍成浮冰（有鼻子／鼻子被咬走）、只剩一顆雪球（傻眼／滾到頭暈）、在高處往下看、舉手撐傘、抱抱、咳嗽
    id: 'snowhot', title: '雪人好熱', hero: 'snowy', emoji: 'prop:sun-hot',
    pages: [
      { id: 'sun', text: '太陽來了！好大的太陽！' },
      { id: 'hot', text: '雪人好熱，他變小了！' },
      { id: 'jump', ask: '雪人跳到＿裡了！', options: [
        { char: '茶', emoji: 'prop:tea', text: '是茶！好熱的茶！' },
        { char: '河', emoji: 'prop:carrot-nose', text: '是河！魚要他的鼻子！' },
        { char: '冰', emoji: '🧊', text: '是冰！雪人變大了！', ok: true },
      ] },
      { id: 'help', text: '大家來了，給他好多雪！' },
      { id: 'more', ask: '雪人變＿了！', options: [
        { char: '高', emoji: 'prop:cloud-happy', text: '是高！雪人好高好高！', ok: true },
        { char: '短', emoji: 'prop:snowball', text: '是短！短短的，只有一個球！', ok: true },
        { char: '灰', emoji: 'prop:rock', text: '是灰！雪人灰灰的，石頭人來抱他！', ok: true },
      ] },
      { id: 'end', text: '太陽來了！雪人有傘，不怕了！' },
    ],
  },
  {
    // 2026-12-05：海龍王（hero:dragonking）的第一本故事，對手是雷公（hero:thunder，他的第四本；前三本是鼓破了求雨、晚上送電、打鼓給大家跳舞，這本第一次跟別的主角對戲）。
    // 黃昏的海邊（右邊是海龍王的海、左上是雷公的雲）。海龍王一跺腳起浪：「我最大！」雷公從雲裡劈下來：「不對，我最大！」兩個愛面子的大人物鼻子對鼻子瞪起來，
    // 蝦兵蟹兵在兩邊當裁判。笑點是兩個很威風的大人做很幼稚的事，而且每一回合都兩敗俱傷。
    // 看誰的什麼最大（全部都要，三種笑法不一樣：足是壓、牙是電、腦是飄）：
    //   足（海龍王一跺、腳就大一號，一跺再跺，大靴子比雷公的頭還大；雷公把電充進自己的腳，鳥爪脹得比大靴子還大——大到站不住，整個往前撲倒，壓在海龍王身上，兩隻大腳噗噗洩氣）、
    //   牙（海龍王咧嘴亮出一口大龍牙；雷公張開鳥嘴——一顆牙都沒有！他從鼓上拔兩道小閃電卡在嘴裡當假牙，得意地一咬——把自己電成焦黑，電還跳到海龍王身上，龍鬚全部炸起來）、
    //   腦（兩個人用力想、頭越想越大，大到像氣球一樣飄起來，在半空中頭撞頭，噗——洩氣滿天亂飛，咚咚掉回地上）。
    // 他們看來看去，不說話了：鼻子對鼻子越靠越近，眼睛中間噼啪冒電花，兩個兵抖著汗。
    // 他們一起大什麼（都可以，三個結局都收在同一個樣子：兩個人頭暈坐在地上、金冠掉在他們中間）：
    //   戰（浪打雷公、閃電打浪，兩個人撲成一團打架的煙，煙一炸開，兩個都焦黑冒煙、暈坐在地上）、
    //   笑（海龍王的長龍鬚搔到雷公的鳥嘴，雷公憋不住笑出來，海龍王也跟著笑，兩個人笑到在地上打滾，金冠滾掉了，滾到頭暈起不來）、
    //   叫（比誰叫得大聲：你一聲我一聲越叫越大，聲波把對方的鬍子羽毛吹得往後飛，最後兩個一起叫到眼淚都噴出來——雷公的雲被嚇到哭、下起大雨，一道大浪把自己和蝦兵蟹兵都沖翻，金冠沖掉了）。
    // 回馬槍：蟹兵撿起掉在地上的金冠戴上，爬到坐在地上的海龍王頭上，兩螯一舉：「我最大！」
    // 選項的字：戰（他答錯過、從沒當過選項，監督者指定一定要有）、足、牙、腦、笑、叫（監督者挑的；第三個結局原本是「哭」，但他還沒看過「哭」、書會打不開，收件時換成「叫」）；問句「看誰的＿最大」「他們一起大＿」三個字填進去都是一句話。
    // 「比、又、兩、站、住、倒、輸、贏、零、朋、友、咬、裝、掉、氣、滾、地（多音）、冠、鬍、哇、淚、停」都不在字庫或不能用：所以問句是「看誰的＿最大」（不說「來比誰的＿大」）、
    // 「他們一起大＿」（不說「他們兩個」）、「他們看來看去，不說話了」（不說「比了又比」）、「笑到起不來了」（不說「在地上打滾」）。
    // 海龍王加了 G 表「比大小」、雷公加了 J 表「比大小」；大靴子、大鳥爪、打架的煙、戴金冠的蟹兵、濕答答的蝦兵蟹兵是道具圖（props-59）
    id: 'kingclash', title: '誰最大', hero: 'dragonking', emoji: 'prop:crab-guard-proud',
    pages: [
      { id: 'king', text: '海龍王說，我最大！' },
      { id: 'thunder', text: '雷公說，不對，我最大！' },
      { id: 'vs', ask: '看誰的＿最大！', all: true, options: [
        { char: '足', emoji: 'prop:dk-boot', text: '是足！好大的足！' },
        { char: '牙', emoji: '🦷', text: '是牙！好大的牙！' },
        { char: '腦', emoji: '🧠', text: '是腦！腦大到飛起來了！' },
      ] },
      { id: 'stare', text: '他們看來看去，不說話了！' },
      { id: 'end', ask: '他們一起大＿！', options: [
        { char: '戰', emoji: 'prop:fight-cloud', text: '是大戰！浪打雷，雷打浪！', ok: true },
        { char: '笑', emoji: '🤣', text: '是大笑！他們笑到起不來了！', ok: true },
        { char: '叫', emoji: 'prop:shout-wave', text: '是大叫！叫到下大雨了！', ok: true },
      ] },
      { id: 'crab', text: '蟹兵說，我最大！' },
    ],
  },
  {
    // 2026-12-05：忍者（hero:shinobi）的第一本故事（主角館那一段是變身溜過看門小狗；這本演「忍」字面上的意思：忍住）。
    // 白天暖黃的竹籬笆院子，看門的小狗汪汪（props-45、56、60 的奶油白小狗寶寶）在他腳邊睡午覺。忍者拍拍胸口說自己最會忍：
    // 汪汪睡了，他就站成一尊石像——不走、不說話、不笑、不叫，免得把汪汪吵醒（蝴蝶停到他頭上、汪汪翻身滾到他腳邊，他只敢鬥雞眼、冒汗）。
    // 什麼來了（全部都要，三種忍法不一樣：蜘蛛是癢、蛙是壓、恐龍是怕；每段都看得到他憋到臉紅發抖，東西走了再站回石像）：
    //   蜘（一隻小蜘蛛從上面垂下來，吊在他鼻尖前面，兩隻前腳一直搔他的鼻子，他鬥雞眼、鼻孔撐大、憋紅了臉——蜘蛛玩夠了，咻地爬回去）、
    //   蛙（一隻蛙跳到他頭上，又一隻、再一隻，疊成一座蛙塔，他被壓得越來越矮；最上面那隻呱一聲，整座塔往左歪、往右歪，他跟著斜過去，三隻一起跳一下把他壓到蹲下去；蛙們一隻一隻跳走，他彈回原來的高度）、
    //   恐（一隻好大的暴龍咚咚走來，彎下大頭聞他、張開大嘴，他嚇得僵住、冷汗直流還是不動——暴龍聞到他一身汗，吐舌頭嫌臭，咚咚走掉）。
    // 他不能忍了：蜘蛛、蛙、暴龍一起回來，鼻子好癢、頭好重、好可怕——哈啾！一個超大的噴嚏把大家全噴飛，汪汪也醒了，嘟著嘴瞪他。
    // 忍者變什麼（都可以，三個結局都收在同一個樣子：他變回來坐在地上頭暈，汪汪坐在旁邊搖尾巴）：
    //   豹（想變成豹把汪汪嚇回去睡，吼！汪汪一點都不怕，眼睛變星星撲上來，把小豹撲倒、舔個不停，他變回來全身口水）、
    //   星（想變成星星躲到天上，咻一聲飛上天，掛在天上下不來，汪汪對著天上汪汪叫；他哭著掉下來，咚！）、
    //   黑（想變黑躲起來，可是現在是大白天，黑黑的一大塊站在亮亮的院子裡，只剩兩顆白眼睛和黃圍巾；一二三木頭人——汪汪一轉頭他就踮腳偷溜，汪汪一回頭他立刻定住，溜兩次；最後汪汪湊到他臉前面，對著那兩顆白眼睛舔下去——他忍不住笑出來）。
    // 回馬槍：汪汪打一個大哈欠，爬到他腿上睡著了——這下他真的不能走了；小蜘蛛又垂下來搔他的鼻子，他動也不能動，只能抖。
    // 選項的字：蜘、蛙、恐、豹、星、黑都是他看過的字（監督者挑的；蛙、豹、星各答錯過 4 次，黑 2 次）。問句「＿來了」「忍者變＿了」三個字填進去都是一句話
    //   （蜘、恐單獨不成詞，填進去的句子聽得懂就好；選了以後那一句「是蜘蛛！」「是恐龍！」把整個詞唸出來）。
    // 「狗、動、住、醒、放、像、站、青、癢、重（多音）、成、掛、舔、睛、著、直、汗、抖、以、又、別、身、術、煙、咬、尾、巴、臭、躺、亮、暗」都不在字庫或不能用：
    //   小狗叫「汪汪」、「不走，也不說話」（不說「不動」）、「他不能忍了」（不說「忍不住」）、「忍者變＿了」（不說「變成」）、「只看見他的眼」（不說「眼睛」）、
    //   「在他腿上睡了」（不說「抱著他睡」）、「好多蛙在他頭上」（不說「好重」）。
    // 忍者加了 G 表「忍住」（石像、鼻子癢、憋紅臉、嚇僵、大噴嚏、坐著不敢動，加變身的小豹、星星、黑影）；睡覺的小狗、小蜘蛛、暴龍是道具圖（props-60）
    id: 'holdstill', title: '忍者最會忍', hero: 'shinobi', emoji: 'hero:shinobi/strain',
    pages: [
      { id: 'boast', text: '忍者說，我最會忍！' },
      { id: 'nap', text: '汪汪睡了。他不走，也不說話！' },
      { id: 'come', ask: '＿來了！', all: true, options: [
        { char: '蜘', emoji: 'prop:spider-tickle', text: '是蜘蛛！蜘蛛在他鼻子上！' },
        { char: '蛙', emoji: 'prop:frog-wink', text: '是蛙！好多蛙在他頭上！' },
        { char: '恐', emoji: 'prop:trex-yuck', text: '是恐龍！恐龍來聞他！' },
      ] },
      { id: 'burst', text: '他不能忍了！汪汪起來了！' },
      { id: 'hide', ask: '忍者變＿了！', options: [
        { char: '豹', emoji: 'hero:shinobi/leopard', text: '是豹！汪汪不怕，跳上來玩！', ok: true },
        { char: '星', emoji: 'hero:shinobi/star', text: '是星！他飛到天上，下不來了！', ok: true },
        { char: '黑', emoji: 'hero:shinobi/black', text: '是黑！汪汪只看見他的眼！', ok: true },
      ] },
      { id: 'end', text: '汪汪在他腿上睡了！他真的不能走了！' },
    ],
  },
]

export const storyById = (id) => STORIES.find((s) => s.id === id)

/** 封面那張圖（跟劇本裡角色的寫法一樣：'hero:<id>/<姿勢>' 或 'prop:<名字>'）。open＝打得開、讀完了，用開心的那張 */
export const coverOf = (story, open = true) => story.cover?.[open ? 'happy' : 'idle'] ?? `hero:${story.hero}/${open ? 'happy' : 'idle'}`

/** 多音字只准出現在這幾個名字與固定的詞裡（唸法是固定的）：檢查多音字前先把它們拿掉 */
export const STORY_NAMES = ['孫悟空', '生日快樂']

/** 這一頁是不是「選的頁」 */
export const isChoice = (page) => Array.isArray(page.options)

/** 一段戲的編號：讀的頁就是頁 id，選項是「頁 id:字」。場景檔與貼紙紀錄都用它 */
export const beatOf = (page, option) => (option ? `${page.id}:${option.char}` : page.id)

/** 把選的字填進空格的整句（給他火！）：畫面與音檔共用 */
export const filled = (page, option) => page.ask.replace(BLANK, option.char)

/** 空格前面唸得出來的那一段（給他＿！ → 給他）；整句都在空格後面就不唸 */
export const askLead = (page) => page.ask.split(BLANK)[0].replace(/[。！？，]/g, '')

/** 這個選項選了故事會不會往下走（all 的頁每個都算，全部選過才走） */
export const advances = (page, option) => Boolean(page.all || option.ok)

/** 一本故事所有的戲（依序）：場景檔要每一段都有 */
export function beatsOf(story) {
  return story.pages.flatMap((page) => (isChoice(page) ? page.options.map((o) => beatOf(page, o)) : [beatOf(page)]))
}

/** 一本故事的貼紙：每個選項的結果一張 */
export function stickersOf(story) {
  return story.pages.filter(isChoice).flatMap((page) => page.options.map((o) => ({ beat: beatOf(page, o), char: o.char, emoji: o.emoji })))
}

/** 他要自己讀的字（選項）：都看過這本才打開 */
export const choiceChars = (story) => [...new Set(story.pages.filter(isChoice).flatMap((page) => page.options.map((o) => o.char)))]

/** 一本故事用到的所有字（不含標點與空格）：都要在字庫裡 */
export function storyChars(story) {
  const texts = [story.title, ...story.pages.flatMap((page) => (isChoice(page) ? [page.ask, ...page.options.flatMap((o) => [o.char, o.text])] : [page.text]))]
  return [...new Set([...texts.join('')].filter((c) => !/[。！？，＿\s]/.test(c)))]
}

/** 一個字會打開哪幾本（今天的新字優先挑這種字，src/play/today.ts） */
export const storiesNeeding = (char) => STORIES.filter((s) => choiceChars(s).includes(char))

/**
 * 只唸不顯示的固定句子（他讀不到畫面上的說明，要唸出來）。
 * 畫面上要他讀的只有故事本身；這幾句是旁邊帶路的人講的話，不受「只用字庫的字」限制。
 */
export const STORY_FIXED = {
  storyHello: '歡迎來到故事屋！挑一本來讀！',
  storyChoose: '換你決定！讀讀看，選一個字！',
  storyChooseShort: '你來選！',
  storyAgain: '哈哈！再選一次！',
  storyMore: '還有別的！再選一個！',
  storyDone: '故事讀完了！好厲害！',
  storyNewSticker: '你拿到新的貼紙了！',
  storyUnseen: '還有沒看過的！再讀一次，選別的字試試看！',
  storyAll: '這本書的貼紙，全部被你找到了！',
  storyYourTurn: '這次換你先讀！讀好了，按一下，看看對不對！',
  storyLocked: '認識這幾個字，這本故事就會打開！',
  storyTapChar: '不會的字，點一下就會唸！',
}

/** 要先做成音檔的句子：固定句、書名、每一句故事、填好的整句、空格前那一段 */
export function storyLines() {
  const out = new Set(Object.values(STORY_FIXED))
  for (const story of STORIES) {
    out.add(story.title)
    for (const page of story.pages) {
      if (!isChoice(page)) { out.add(page.text); continue }
      if (askLead(page)) out.add(askLead(page))
      for (const o of page.options) { out.add(filled(page, o)); out.add(o.text) }
    }
  }
  return [...out]
}

/** 故事紀錄收不收：beat 要是這本故事裡某個選項的結果；done 是讀完一遍 */
export function validStory(event) {
  const story = storyById(event.char)
  if (!story) return false
  if (event.done !== undefined && event.done !== true) return false
  if (event.beat !== undefined && !stickersOf(story).some((s) => s.beat === event.beat)) return false
  return event.done === true || typeof event.beat === 'string'
}
