import { EXTRAS, SHELF_VOICE } from './story-extras.mjs'
import { BONUSES, bonusLines } from './bonuses.mjs'
import { HOME_STORIES, SHARE } from './edition.mjs'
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
 * - **STORIES 照加入的先後排，新書加在最後面**：書架倒著排，最新的在最上面（2026-12-05 爸爸說「按照新舊排列，最新的在上面」；
 *   src/play/stories.ts 的 shelfOf）。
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

/** 每一本。孩子看得到的是下面的 STORIES（給別人的版本少幾本，見 edition.mjs） */
const ALL_STORIES = [
  {
    id: 'cold', title: '小豬好冷', hero: 'pig', emoji: '❄️',
    pages: [
      { id: 'snow', text: '下雪了，小豬好冷。' },
      { id: 'warm', ask: '給他＿！', options: [
        { char: '火', emoji: '🔥', text: '有火了，不冷了！', ok: true },
        { char: '雪', emoji: 'prop:snowman', text: '太冷了！太冷了！' },
      ] },
      { id: 'hungry', text: '小豬想吃飯了。' },
      { id: 'food', ask: '給他＿！', options: [
        { char: '餅', emoji: '🍪', text: '好好吃的餅！', ok: true },
        { char: '石', emoji: 'prop:rock', text: '石不能吃！' },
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
        { char: '象', emoji: 'prop:elephant', text: '象好高！象把球給他了！', ok: true },
        { char: '龜', emoji: 'prop:turtle', text: '龜好慢！太慢了！' },
        { char: '猴', emoji: 'prop:monkey', text: '猴想玩他的球！不給他！' },
      ] },
      { id: 'thanks', text: '楊捷睿笑了。他抱抱象。' },
      { id: 'again', ask: '象也想玩＿！', options: [
        { char: '球', emoji: 'prop:moon-happy', text: '象打球！球飛上天了！', ok: true },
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
        { char: '慢', emoji: 'prop:snail', text: '慢慢走，真乖。', ok: true },
        { char: '快', emoji: 'hero:robot/fly', text: '太快了！他飛上天了！' },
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
        { char: '瓜', emoji: 'prop:watermelon', text: '好甜的瓜！' },
        { char: '辣', emoji: 'prop:chili', text: '好辣！嘴裡有火了！' },
        { char: '蟲', emoji: 'prop:caterpillar', text: '蟲在他的嘴裡跳！' },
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
        { char: '雷', emoji: '⛈️', text: '打雷了！好怕！好怕！' },
        { char: '蛇', emoji: 'prop:snake-flower', text: '有蛇！快跑！' },
      ] },
      { id: 'shadow', text: '牆上有大大的黑熊！' },
      { id: 'kitten', text: '那不是熊。是小小的貓！' },
      { id: 'pet', ask: '小貓要＿！', options: [
        { char: '抱', emoji: '💗', text: '超人抱抱小貓。不怕了。', ok: true },
        { char: '魚', emoji: 'prop:fish', text: '小貓吃魚。超人也想吃！', ok: true },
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
        { char: '獅', emoji: 'prop:lion-roar', text: '是獅子！快跑！' },
        { char: '熊', emoji: 'prop:bear-roar', text: '熊在睡。不要叫他！' },
      ] },
      { id: 'bag', text: '好多糖！他要回家了。' },
      { id: 'ride', ask: '他坐＿回家！', options: [
        { char: '車', emoji: 'hero:car/fast', text: '坐車回家，好快！', ok: true },
        { char: '馬', emoji: 'prop:horse', text: '馬跑太快了！糖都飛了！', ok: true },
        { char: '雲', emoji: 'prop:cloud-dark', text: '雲太高了！他好怕！' },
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
        { char: '爬', emoji: 'prop:cat-sit', text: '慢慢爬，貓沒聽到。', ok: true },
        { char: '跑', emoji: 'prop:cat', text: '貓聽到了！快回去！' },
        { char: '跳', emoji: 'prop:cat-push', text: '他跳到貓的頭上了！' },
      ] },
      { id: 'wake', text: '貓起來了！貓也想吃！' },
      { id: 'feed', ask: '給貓吃＿的！', options: [
        { char: '甜', emoji: '🍰', text: '甜甜的蛋糕！貓笑了。', ok: true },
        { char: '酸', emoji: 'prop:lemon-bite', text: '好酸！貓的毛都起來了！' },
        { char: '苦', emoji: 'prop:tea', text: '好苦！貓的臉綠了！' },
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
        { char: '花', emoji: '🌻', text: '花聞到屁，不笑了！' },
        { char: '蜂', emoji: 'prop:bee', text: '蜂飛不起來了！' },
        { char: '象', emoji: 'prop:elephant', text: '屁太大了！象飛上天了！' },
      ] },
      { id: 'alone', text: '大家都怕他的屁。他哭了。' },
      { id: 'stuck', text: '小車沒電了，不會走。' },
      { id: 'push', ask: '小恐龍用＿推車！', options: [
        { char: '屁', emoji: 'hero:car/fast', text: '好大的屁！小車跑好快！', ok: true },
        { char: '手', emoji: 'hero:rex/push', text: '用手推，車不走。' },
        { char: '頭', emoji: 'hero:rex/dizzy', text: '用頭推！頭上有星星！' },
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
        { char: '牛', emoji: 'prop:cow-drink', text: '牛飛上天了！牛在叫！' },
        { char: '爸', emoji: 'hero:eric/surprised', text: '爸爸飛上天了！爸爸好怕！' },
        { char: '豬', emoji: 'hero:pig/giggle', text: '小豬也上去了！他在笑！' },
      ] },
      { id: 'heavy', text: '太多了！外星人飛不起來了！' },
      { id: 'gift', ask: '外星人給我＿！', options: [
        { char: '星', emoji: '⭐', text: '好美的星星！', ok: true },
        { char: '蛋', emoji: 'prop:egg', text: '蛋裡有小外星人！', ok: true },
        { char: '石', emoji: 'prop:rock', text: '是天上來的石！', ok: true },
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
        { char: '肉', emoji: 'prop:meat', text: '爸爸聞到肉了。他起來了！', ok: true },
        { char: '蛙', emoji: 'prop:frog-jump', text: '蛙在他的頭上叫。他沒聽到！' },
        { char: '冰', emoji: 'prop:ice', text: '好冰！爸爸跳到天上了！' },
      ] },
      { id: 'up', text: '爸爸起來了！一起玩！' },
      { id: 'game', ask: '爸爸是大＿！', all: true, options: [
        { char: '馬', emoji: 'prop:horse', text: '爸爸是大馬！跑好快！' },
        { char: '山', emoji: '⛰️', text: '爸爸是大山！爬上去了！' },
        { char: '熊', emoji: 'prop:bear', text: '爸爸是大熊！抱抱！' },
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
        { char: '兔', emoji: 'hero:bunny/eat', text: '是兔！兔的嘴裡有包子！', ok: true },
        { char: '象', emoji: 'prop:elephant', text: '象太大了！門太小了！' },
        { char: '蛇', emoji: 'prop:snake-flower', text: '不是蛇。蛇沒有耳！' },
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
    id: 'fire', title: '消防車來了', hero: 'firefighter', emoji: 'prop:firetruck',
    pages: [
      { id: 'burn', text: '不好了！樹上有火！' },
      { id: 'truck', text: '消防車來了！' },
      { id: 'put', ask: '用＿打火！', options: [
        { char: '水', emoji: '💦', text: '水來了！火沒了！', ok: true },
        { char: '木', emoji: '🪵', text: '不能給火吃木！火大了！' },
        { char: '茶', emoji: 'prop:tea', text: '茶太少了！火在笑！' },
      ] },
      { id: 'more', text: '火沒了。他想再噴水！' },
      { id: 'spray', ask: '他噴＿！', all: true, options: [
        { char: '龍', emoji: 'hero:dino/surprised', text: '小龍不能噴火了！他哭了。' },
        { char: '爸', emoji: 'prop:meat', text: '爸爸的肉都是水了！' },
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
        { char: '蛇', emoji: 'prop:snake-flower', text: '有蛇！媽媽跳到爸爸的頭上！' },
        { char: '冰', emoji: 'prop:ice', text: '好冰！媽媽跳起來了！' },
      ] },
      { id: 'eat', text: '媽媽想吃飯了。' },
      { id: 'dish', ask: '爸爸給媽媽＿的飯！', all: true, options: [
        { char: '辣', emoji: 'prop:chili', text: '好辣！爸爸的嘴裡有火！' },
        { char: '苦', emoji: 'prop:bokchoy', text: '好苦！大家的臉都綠了！' },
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
        { char: '餃', emoji: 'prop:dumpling-plate', text: '好吃的餃子！年獸笑了！', ok: true },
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
        { char: '蟲', emoji: 'prop:caterpillar', text: '變小蟲了！豬八戒看不見他！', ok: true },
        { char: '石', emoji: 'prop:rock', text: '豬八戒坐在石上。他太胖了！' },
        { char: '花', emoji: '🌸', text: '豬八戒聞花。花跑到鼻子裡了！' },
      ] },
      { id: 'hungry', text: '果子沒了。豬八戒好餓！' },
      { id: 'hair', ask: '猴毛變＿！', options: [
        { char: '瓜', emoji: 'prop:watermelon', text: '毛變大瓜了！豬八戒吃好多！', ok: true },
        { char: '蜂', emoji: 'prop:bee-sting', text: '好多蜂！豬八戒快跑！' },
        { char: '蟹', emoji: 'prop:crab-pinch', text: '蟹拉他的鼻子！鼻子好大！' },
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
        { char: '走', emoji: 'prop:fish', text: '走到水裡了！他不見了！' },
      ] },
      { id: 'eat', text: '到了！豬八戒吃瓜，吃了好多！' },
      { id: 'big', text: '肚子太大了！他游不回去了！' },
      { id: 'back', ask: '他坐＿過河！', options: [
        { char: '瓜', emoji: 'prop:watermelon-slice', text: '坐在瓜皮上，過河了！', ok: true },
        { char: '龜', emoji: 'prop:turtle', text: '龜太小了！龜起不來！' },
        { char: '蝶', emoji: 'prop:butterfly', text: '蝶拉不起來！蝶累了！' },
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
        { char: '跳', emoji: 'hero:yang/happy', text: '跳到大陀螺的頭上了！大陀螺好怕！', ok: true },
        { char: '打', emoji: '💥', text: '打不過！大陀螺太大了！' },
        { char: '親', emoji: '💋', text: '陀螺親大陀螺。大陀螺臉紅了！' },
      ] },
      { id: 'sky', text: '大陀螺飛上天，到蛋糕上了！' },
      { id: 'splat', ask: '蛋糕飛到＿的臉上！', all: true, options: [
        { char: '爸', emoji: 'prop:cream-splat', text: '爸爸看不見了！' },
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
        { char: '龍', emoji: 'hero:dino/dizzy', text: '他打小龍，小龍睡了！' },
        { char: '獸', emoji: 'hero:flyking/flat', text: '怪獸坐好，他飛回去了！' },
      ] },
      { id: 'idea', text: '楊捷睿來了，手上有根鳥毛！' },
      { id: 'tickle', ask: '摸摸＿！', options: [
        { char: '鼻', emoji: '👃', ok: true, text: '摸摸鼻子，怪獸笑到跳起來！' },
        { char: '腳', emoji: 'prop:feather', ok: true, text: '摸摸小腳，小龍笑到頭下腳上！' },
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
        { char: '快', emoji: 'prop:bao', text: '太快了！人馬的頭上有個包子！' },
        { char: '慢', emoji: 'prop:turtle', ok: true, text: '慢慢開。聽！誰的肚子在叫？' },
      ] },
      { id: 'ring', text: '大鐘一叫，小鼠就跳！' },
      { id: 'catch', ask: '看＿接！', options: [
        { char: '馬', ok: true, emoji: 'hero:flyking/hug', text: '人馬抱小鼠，小鼠抱人馬！' },
        { char: '車', ok: true, emoji: 'prop:alarm-clock', text: '火車接到鐘，變大鐘車！' },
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
        { char: '小', emoji: 'prop:pancake', ok: true, text: '小力一丟，火車接到餅！' },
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
        { char: '岩', emoji: 'prop:rock', text: '岩好高！岩都下來了！' },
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
    id: 'antler', title: '小鹿的角', hero: 'raccoon', cover: { idle: 'prop:deer', happy: 'prop:deer-happy' }, emoji: 'prop:deer',
    pages: [
      { id: 'wake', text: '早上了，小鹿起來了。' },
      { id: 'big', text: '角好大！小鹿的頭上有樹！' },
      { id: 'on', ask: '角上有＿！', all: true, options: [
        { char: '果', emoji: '🍎', text: '好多果！猴子來吃了！' },
        { char: '燕', emoji: 'prop:nest', text: '燕在角上有家了！' },
      ] },
      { id: 'back', text: '大家都來了！小鹿好累！' },
      { id: 'go', ask: '大家去＿裡！', options: [
        { char: '林', emoji: 'prop:monkey', text: '好多真的樹！大家都去了！', ok: true },
        { char: '耳', emoji: 'prop:deer-ear', text: '耳裡太多了！耳變大了！' },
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
        { char: '聞', emoji: 'hero:mouse/stinky', text: '小鼠聞到他的屁！飛走了！' },
      ] },
      { id: 'want', text: '大家都想飛高高！' },
      { id: 'sit', ask: '大家坐在他的角＿！', options: [
        { char: '上', emoji: 'prop:bird', text: '坐在角上，好高好高！', ok: true },
        { char: '尖', emoji: 'prop:turtle-shell', text: '角尖好尖！大家都飛上天了！' },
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
    id: 'fishing', title: '爸爸去打魚', hero: 'eric', emoji: 'prop:fish',
    pages: [
      { id: 'go', text: '晚上，爸爸要打大魚！' },
      { id: 'catch', ask: '爸爸打到＿了！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog-jump', text: '是蛙！蛙跳到爸爸頭上！' },
        { char: '蛇', emoji: 'prop:snake-flower', text: '是蛇！爸爸跳上樹了！' },
      ] },
      { id: 'again', text: '沒有大魚。爸爸再打！' },
      { id: 'river', ask: '河裡有＿！', options: [
        { char: '星', emoji: '⭐', text: '是星！星好熱好熱！', ok: true },
        { char: '蛙', emoji: 'prop:frog-jump', text: '好多蛙！都在爸爸頭上！' },
      ] },
      { id: 'end', text: '大魚來了！大魚親爸爸！' },
    ],
  },
  {
    // 2026-11-30：小豹跑好快，快到停不下來。選項的字是他在「餵大怪獸」實際常答錯的四個：河、茶、棕、黑，每個綁一個忘不掉的畫面——
    // 跑到哪裡（全部都要）：衝進河裡，濕答答發抖、一條魚咬住尾巴；衝進一大杯茶裡，爬出來好苦、舌頭吐出來。
    // 又跑太快，啵一團煙，變什麼顏色（全部都要）：棕的，熊以為是自己的小熊，一把抱走；黑的，全身黑只剩亮亮的眼睛和牙，大家嚇跑。
    // 「豹」不當選項，但幾乎每一句都有。「色、點、斑、紋、停、濕」都不在字庫，所以句子用「好冷」「變回來了」。小豹與茶是道具圖（props-35）
    id: 'leopard', title: '小豹跑好快', hero: 'mouse', cover: { idle: 'prop:leopard', happy: 'prop:leopard-happy' }, emoji: 'prop:leopard',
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
        { char: '蟲', emoji: 'prop:caterpillar', text: '是蟲！蟲在吃糖！' },
        { char: '蜂', emoji: 'prop:bee', text: '是蜂！小鼠大叫！' },
        { char: '龜', emoji: 'prop:turtle', text: '是龜！龜在牙上睡！' },
      ] },
      { id: 'pull', ask: '用＿拉牙！', options: [
        { char: '車', emoji: 'hero:car/fast', text: '是車！車把大魚拉走了！' },
        { char: '機', emoji: 'hero:robot/happy', text: '是機器人！牙下來了！', ok: true },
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
        { char: '腳', emoji: 'prop:door', text: '是腳！他的腳在門裡了！' },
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
        { char: '爸', emoji: 'hero:eric/doze', text: '是爸爸！爸爸睡在大腳上！' },
        { char: '媽', emoji: 'hero:three/blow', text: '是媽媽！媽媽把他叫飛了！' },
        { char: '燕', emoji: 'prop:nest', text: '是燕子！小燕子叫他媽媽！' },
      ] },
      { id: 'think', text: '他好怕。不能用腳走！' },
      { id: 'walk', ask: '他用＿走！', options: [
        { char: '手', emoji: 'hero:bigfoot/handstand', text: '是手！手好小，大家都在睡。', ok: true },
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
        { char: '光', emoji: 'prop:sun-happy', text: '是光！大家都在他下面！' },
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
        { char: '機', emoji: 'hero:bot/dizzy', text: '是機器人！他跳跳跳！' },
        { char: '車', emoji: 'prop:car-blue', text: '是小車！小車跑太快了！' },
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
        { char: '耳', emoji: '🍃', text: '是耳！大家只聽到風！' },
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
        { char: '豬', emoji: 'hero:pig/lift', text: '是小豬！天馬飛不起來！' },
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
        { char: '髮', emoji: 'hero:golem/surprised', text: '是頭髮！是石頭人的頭髮！', ok: true },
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
        { char: '冰', emoji: 'prop:ice', text: '是冰！他快到飛起來了！' },
        { char: '山', emoji: 'prop:mountain', text: '是山！上山，下山，上山！' },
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
        { char: '冰', emoji: 'prop:ice', text: '是冰！雪人變大了！', ok: true },
      ] },
      { id: 'help', text: '大家來了，給他好多雪！' },
      { id: 'more', ask: '雪人變＿了！', options: [
        { char: '高', emoji: 'prop:cloud-happy', text: '是高！雪人好高好高！', ok: true },
        { char: '短', emoji: 'prop:snowball', text: '是短！短短的，只有一個球！', ok: true },
        { char: '灰', emoji: 'hero:snowy/cough', text: '是灰！雪人灰灰的，石頭人來抱他！', ok: true },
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
        { char: '牙', emoji: 'hero:dragonking/fangs', text: '是牙！好大的牙！' },
        { char: '腦', emoji: 'hero:thunder/bighead', text: '是腦！腦大到飛起來了！' },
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
  {
    // 2026-12-06：小偷（hero:burglar）的第二本故事（第一本是晚上摸到大怪獸）。大白天的河邊：河那頭的草地上躺著一條好大的魚，一跳一跳的，
    // 小偷在河這頭流口水，可是他過不去（伸腳一碰水就縮回來）。河、魚、龜、蜂、牛、燕、豹、蛇都是他答錯過的字，所以每一樣都要在畫面中間、一眼認得出來。
    // 叫什麼來（有目標）：龜（對的：一隻大烏龜游過來，他跳上龜殼騎著，龜慢慢划過河，他在上面揮手大笑）、
    //   蜂（幫倒忙：小蜜蜂抓住他的衣服拚命拍翅膀，臉都漲紅了也拉不起來；蜂氣起來，叮！他摀著屁股彈上天，飛過去——撲通掉在河中間，濕答答地爬回來、噴一口水）、
    //   牛（幫倒忙：一頭乳牛低頭大口喝河水，河越來越淺，肚子脹成一顆大水球；他開心地走下河，牛憋不住，噗——一大道水柱把他噴回岸上，河又滿了）。
    // 小偷抱起大魚：他騎著龜上岸，跑過去抱起比他還大的魚，開心得一腳翹起來；龜游走。
    // 誰要他的魚（都可以，三個結局都收在同一個樣子：魚跳回河裡、他坐在河那頭頭暈）：
    //   燕（燕子從天上俯衝下來，用腳抓住魚往上拉，他抱著魚尾巴不放，連他一起被拉上天，腳在半空亂踢；燕子沒力了一放，魚撲通回到河裡，他咚一聲摔下來）、
    //   豹（小豹衝出來追他，他抱著魚跑、豹在後面追，繞著石頭跑兩圈越跑越快；他一滑，魚飛出去掉進河裡，豹煞不住也衝進河裡，濕答答發抖走掉）、
    //   蛇（花花的蛇游過來，把魚整條纏住；他抓著魚尾巴跟蛇拔河，魚像肥皂一樣咻地滑出去跳進河裡，蛇把自己打成一個蝴蝶結、頭暈）。
    // 回馬槍：魚從河裡跳出來，在他臉上親一下，又撲通跳回去；他臉紅通通、眼睛變愛心。
    // 選項的字：龜、蜂、牛、燕、豹、蛇（監督者挑的，都是他答錯過的字）。問句「叫＿來」「＿要他的魚」三個字填進去都是一句話。
    // 「條、邊、身、叮、股、追、拿、抓、帶、咬、又、出、巴、圓、尾、掉、進、濕、被、搶、纏、住、痛、岸、站、完、吐、撞、拖、送、氣、吸」都不在字庫，
    // 所以說「好大的魚」（不說「一條」）、「魚在河那頭」（不說「對岸」「那邊」）、「他飛到河裡了」（不說「掉進」）、「他快跑，豹也快跑」（不說「追」）、
    // 「蛇把魚包起來了」（不說「纏住」）、「噴了他一頭水」。
    // 小偷加了 H 表「過河」（騎著、開心抱著、抱著跑、濕透、屁股被叮、吊在半空、在水裡掙扎、被親、拔河）；側面的河水、喝水的牛、會親的魚、抓東西的蜂和燕、打結的蛇是道具圖（props-61）
    id: 'rivercross', title: '小偷要過河', hero: 'burglar', emoji: 'prop:fish-pucker',
    pages: [
      { id: 'fish', text: '好大的魚！小偷好想要！' },
      { id: 'river', text: '魚在河那頭，他過不去！' },
      { id: 'cross', ask: '叫＿來！', options: [
        { char: '龜', emoji: 'prop:turtle', text: '是龜！龜和小偷過河了！', ok: true },
        { char: '蜂', emoji: 'prop:bee-carry', text: '是蜂！小偷飛上天了！在河裡了！' },
        { char: '牛', emoji: 'prop:cow-spray', text: '是牛！牛喝光了河水！' },
      ] },
      { id: 'got', text: '小偷抱起大魚！好開心！' },
      { id: 'rob', ask: '＿要他的魚！', options: [
        { char: '燕', emoji: 'prop:swallow-carry', text: '是燕子！他和魚飛上天了！', ok: true },
        { char: '豹', emoji: 'prop:leopard-run', text: '是豹！小偷一跳，豹在河裡了！', ok: true },
        { char: '蛇', emoji: 'prop:snake-knot', text: '是蛇！蛇把魚包起來了！', ok: true },
      ] },
      { id: 'end', text: '魚回河裡了！魚親了他一下！' },
    ],
  },
  {
    // 2026-12-06：雪人（hero:snowy）的第二本故事（第一本是「雪人好熱」）。冬天的早上，雪人站在雪地上，一隻小兔子跳過來，
    // 一口咬走他的紅蘿蔔鼻子，坐在地上喀滋喀滋吃掉了——雪人臉上空了一塊，摸著那個小洞難過。
    // 給他一個什麼鼻子（全部都要，三種笑法不一樣：蛋是孵出來、燈是會亮會燙、蟲是會爬會癢；每段都回到沒有鼻子、摸著小洞等的樣子）：
    //   蛋（一顆褐色的蛋黏在臉上當鼻子，他鬥雞眼看得好開心——蛋裂開，孵出一隻小雞，小雞站在他臉上叫，跳到他的桶子上，再跳下去走掉）、
    //   燈（一顆燈泡轉進臉上，啪！亮起紅光，一閃一閃像紅鼻子，他好得意；閃太久燈泡燙起來，臉在冒汗往下滴，燈泡噗一聲熄掉掉下來）、
    //   蟲（一隻毛毛蟲貼在臉上當鼻子，然後開始爬：爬到眼睛上、爬到頭頂、再爬回來，他癢到笑、憋不住，哈——啾！把毛毛蟲噴飛了）。
    // 楊捷睿來了：拿著一根新的紅蘿蔔，插回他臉上，雪人開心地跳起來。
    // 太陽來了：太陽從左上角跑進來使勁照，雪人熱到冒汗、搧風，腳下一攤水。
    // 給他什麼（有目標）：傘（對的：一把紅傘掉下來，他撐起來，陰涼了，太陽氣得使勁照也沒用，照到自己冒汗溜走）、
    //   茶（幫倒忙：一杯熱茶，他咕嚕咕嚕喝下去，臉漲紅、像燒開的水壺，頭上的紅桶子被蒸氣頂飛上天，人縮成一半；桶子掉回來剛好扣在頭上，噗一團煙長回來）、
    //   雲（幫倒忙：一朵白雲飄過去遮住太陽，雪人涼快了好開心；雲卻變成烏雲、飄到他頭上下大雨，把他淋得越來越小，融成一攤水，桶子掉下來；
    //   雲下完雨變回白雲飄走，水攤噗一團煙長回雪人）。
    // 回馬槍：小兔子又跳回來，眼睛變愛心盯著新鼻子，撲過來——雪人把傘往前一擋，兔子撞在傘上滑下來，頭暈坐地。
    // 選項的字：蛋、燈、蟲、傘、茶、雲（監督者挑的，都是他學過但記不牢的字）。問句「給他一個＿鼻子」「＿來了」三個字填進去都是一句話。
    // 第二題原本是「陽」，但「給他陽」不像一句話，2026-12-06 監督者換成「雲」（看過、記不牢），問句也改成「＿來了」（跟東西一登場對得上）。
    // 「當、作、雞、出、化、癢、嚏、哈、啾、兩、又、亮、冒、煙、成、站、蓋、找、掉、拿、蘿、蔔」都不在字庫，
    // 所以說「給他一個蛋鼻子」（不說「給他蛋當鼻子」）、「蛋裡有小鳥」（不說「小雞」）、「一閃一閃」（不說「亮」）、「帽子飛了」、「雪人變水了」。
    // 雪人加了 H 表「沒有鼻子」（摸著小洞、大哭、傻眼、鬥雞眼、得意、跳、癢到笑、憋噴嚏、打噴嚏）；兔子、孵小雞的蛋、紅燈泡是道具圖（props-63）
    id: 'snownose', title: '雪人沒有鼻子', hero: 'snowy', emoji: 'prop:rabbit-chomp',
    pages: [
      { id: 'bunny', text: '小兔子吃了雪人的鼻子！' },
      { id: 'give', ask: '給他一個＿鼻子！', all: true, options: [
        { char: '蛋', emoji: 'prop:egg-chick', text: '是蛋鼻子！蛋裡有小鳥！' },
        { char: '燈', emoji: 'prop:bulb-red', text: '是燈鼻子！鼻子一閃一閃！' },
        { char: '蟲', emoji: 'prop:caterpillar', text: '是蟲鼻子！蟲在他的臉上爬！' },
      ] },
      { id: 'carrot', text: '楊捷睿來了，給他新鼻子！' },
      { id: 'sun', text: '太陽來了！雪人好熱！' },
      { id: 'shade', ask: '＿來了！', options: [
        { char: '傘', emoji: 'prop:umbrella', text: '是傘！雪人不熱了！', ok: true },
        { char: '茶', emoji: 'prop:tea', text: '是熱茶！他喝了，帽子飛了！' },
        { char: '雲', emoji: 'prop:cloud-dark', text: '是雲！雲下雨了！雪人變水了！' },
      ] },
      { id: 'end', text: '小兔子來了！鼻子不給你吃！' },
    ],
  },
  {
    // 2026-12-06：海龍王（hero:dragonking）的第二本故事（第一本是跟雷公比「誰最大」）。他在海邊過生日，蟹兵、蝦兵幫他慶生，
    // 禮物一個一個送來（掉在他面前），一打開就出事。
    // 打開看是什麼（全部都要，三種笑法：星是看不見、蝶是打噴嚏、蛙是搶金冠；每段都回到「他開心地等著拆下一個禮物」）：
    //   星（一顆金黃的星星從盒子裡彈出來，啪地黏在他臉上，他伸手亂摸、一路撞到蟹兵和盒子；星星彈開飛回天上）、
    //   蝶（一隻蝴蝶飛出來，停在他的鼻尖上；他憋、憋、大噴嚏——蟹兵被噴飛出去，蝴蝶卻還停在鼻子上，最後自己飛走）、
    //   蛙（一隻青蛙跳出來、跳到他頭上，把金冠擠飛了，金冠剛好掉在蟹兵頭上；青蛙坐在他光光的頭頂當金冠，呱呱叫一下他就被壓一下）。
    // 大蛋糕來了：蝦兵頂著一個插滿蠟燭的大蛋糕走來，放在禮物盒上，蠟燭上的火一下冒起來。
    // 他用力吹，火變大了：吹一次火歪一下又彈回來、更大，吹第二次火大到像營火，他嚇到冒汗。
    // 什麼來了（都可以，三個結局各一張貼紙；結尾都收在「蛋糕不見了，他哭了」）：
    //   水（後面的海捲起一道大浪撲過來，火熄了，蛋糕、蟹兵、蝦兵、他全身都是水，頭上掛海草；浪退回去把濕答答的蛋糕捲走）、
    //   雷（雷公飛來敲鼓打雷，火熄了，可是蛋糕燒成黑黑的，他和兩個兵的毛都炸起來、黑黑的；黑蛋糕垮成一堆灰，雷公不好意思地飛走）、
    //   屁（他轉過身、憋紅臉，噗——一個大屁把火吹熄，連蛋糕一起吹飛，糊在蟹兵臉上；蟹兵舔一舔，好吃，全部吃光）。
    // 回馬槍：蟹兵捧出一個小小的杯子蛋糕，上面一根小蠟燭、小小的火；他輕輕一吹就熄了，一口吃掉，大家一起歡呼。
    // 選項的字：星、蝶、蛙、水、雷、屁（監督者挑的，星、蝶、蛙都是他答錯好幾次的字）。問句「打開看，是＿」「＿來了」三個字填進去都是一句話
    //   （「是蝶」單獨不成詞，選了以後那一句「是蝶！蝶在他鼻子上」把東西說出來）。
    // 「禮、物、送、吹、熄、蝴、青、冠、嚏、臭、濕、掉、弄、讓、幫、吃光」都不在字庫或不能用：
    //   說「打開看」（不說「拆禮物」）、「蝶」（不說「蝴蝶」）、「蛙」（不說「青蛙」）、「他用力」（不說「用力吹」）、「火沒了」（不說「火熄了」）、「大家都是水」（不說「濕了」）。
    // 2026-12-06 生圖用量用完了，這本只用現有的圖（海龍王 A～C、G 表，props-55 的兵，生日蛋糕、禮物、星星、蝴蝶、青蛙、屁雲）
    id: 'kingbday', title: '海龍王，生日快樂！', hero: 'dragonking', emoji: 'prop:birthday-cake',
    pages: [
      { id: 'bday', text: '今天是海龍王的生日！' },
      { id: 'gift', ask: '打開看，是＿！', all: true, options: [
        { char: '星', emoji: 'prop:star-snack', text: '是星星！星星在他的臉上！他看不見了！' },
        { char: '蝶', emoji: 'prop:butterfly', text: '是蝶！蝶在他鼻子上！蟹兵飛了！' },
        { char: '蛙', emoji: 'prop:frog-jump', text: '是蛙！蛙跳到他的頭上了！' },
      ] },
      { id: 'cake', text: '大蛋糕來了！上面有火！' },
      { id: 'puff', text: '他用力，火變大了！' },
      { id: 'fire', ask: '＿來了！', options: [
        { char: '水', emoji: 'prop:dk-wave', text: '是水！火沒了！大家都是水！', ok: true },
        { char: '雷', emoji: 'hero:dragonking/charred', text: '是雷公！火沒了！蛋糕變黑了！', ok: true },
        { char: '屁', emoji: 'prop:fart-cloud', text: '是屁！火沒了！蛋糕飛到蟹兵臉上！', ok: true },
      ] },
      { id: 'end', text: '小蛋糕來了！海龍王，生日快樂！' },
    ],
  },
  {
    // 2026-12-06：忍者（hero:shinobi）的第二本故事（第一本是「忍者最會忍」）。同一個暖黃的竹籬笆院子，多了一棵好高好細的樹：
    // 他把球往上一丟，丟太高，球卡在樹頂上；他跳、再跳，手都還差一大截，抱著樹幹爬又滑下來。
    // 爬上什麼（有目標）：竹（對的：地上冒出一根竹筍，他站上去，竹筍變成竹子一節一節變高，把他整個人頂到樹頂，一把抱住球）、
    //   蛇（幫倒忙：一條花花的蛇站起來、拉得高高的像一根竿子，他抱著蛇一步一步爬上去，真的快到了；他的手搔到蛇的下巴，蛇笑到扭來扭去，
    //   軟掉——他和蛇一起掉下來，蛇在他頭上打成一個蝴蝶結、頭暈，再解開溜走）、
    //   牛（幫倒忙：一頭乳牛走到樹下，他爬到牛背上、踮腳伸手，指尖碰到球、球晃了一下；牛看見旁邊的草，走過去吃——
    //   他站在半空中，往下一看，咚！趴在地上）。
    // 他有球了，汪汪也想要：竹子縮回地下，把他放回地上，他高舉著球得意；汪汪跑進來，眼睛變星星、流口水，趴低屁股翹高「來玩嘛」，他抱緊球發抖。
    // 忍者變什麼（都可以，三個結局都收在同一個樣子：他坐在地上頭暈，汪汪坐著，球在汪汪腳邊）：
    //   木（砰！變成一根木頭，只露臉和黃圍巾；汪汪聞一聞，咬住黃圍巾，把木頭拖著在院子裡跑來跑去，像撿到一根大樹枝）、
    //   岩（砰！變成一顆大岩石，只露兩顆眼睛；汪汪聞一聞，跳上去坐好——岩石憋紅了臉，噗！放了一個屁，汪汪被屁衝上天）、
    //   葉（砰！變成一片大葉子，只露兩顆眼睛；一陣風來，葉子飄呀飄，一路飄到樹頂，卡在剛才卡球的地方；汪汪對著樹上叫，他掉下來）。
    // 回馬槍：汪汪把球推給他，他們一起玩，他一丟——球又飛到樹頂上卡住了。
    // 選項的字：竹、蛇、牛、木、岩、葉（監督者挑的：蛇、牛、木都答錯過，竹、岩、葉記不牢）。問句「爬上＿」「忍者變＿」三個字填進去都是一句話
    //   （「變木」「變岩」「變葉」當成念咒語的口令；選了以後那一句「是木頭！」「是岩石！」「是葉子！」把整個詞唸出來）。
    // 「卷、拿、等、狗、摔、掉、滑、躲、吹、股、醒、被、哈、溜、滾、倒、彈、飄、臭、尾、巴、條、片、塊、又、出、放、噗、越」都不在字庫，
    //   所以說「他有球了」（不說「拿到」）、「他下來了」（不說「掉下來」）、「屁來了」（不說「放屁」）、「風來了」（不說「吹走」）。
    // 2026-12-06 生圖用量用完了，這本先只用現有的圖（忍者 A～C、G 表，props 的小狗、竹子、蛇、牛、岩石、大眼睛、葉子、屁雲）
    id: 'climbup', title: '忍者爬上去', hero: 'shinobi', emoji: 'prop:tall-tree',
    pages: [
      { id: 'toss', text: '忍者的球飛到樹上了！' },
      { id: 'high', text: '好高！他跳，跳不上去！' },
      { id: 'climb', ask: '爬上＿！', options: [
        { char: '竹', emoji: 'prop:bamboo-shoot', text: '是竹子！竹子變高，他上去了！', ok: true },
        { char: '蛇', emoji: 'prop:snake-knot', text: '是蛇！蛇笑了，他們都下來了！' },
        { char: '牛', emoji: 'prop:cow-drink', text: '是牛！牛去吃草了，他下來了！' },
      ] },
      { id: 'got', text: '他有球了！汪汪也想要！' },
      { id: 'hide', ask: '忍者變＿！', options: [
        { char: '木', emoji: 'hero:shinobi/log', text: '是木頭！汪汪把木頭拉走了！', ok: true },
        { char: '岩', emoji: 'prop:rock', text: '是岩石！汪汪坐上去，屁來了！', ok: true },
        { char: '葉', emoji: 'prop:leaf', text: '是葉子！風來了，他飛到樹上了！', ok: true },
      ] },
      { id: 'end', text: '他們一起玩球！球飛到樹上了！' },
    ],
  },
  {
    // 2026-12-06：爸爸（hero:eric）開著天藍色的敞篷小車，載楊捷睿（hero:yang）去玩。鄉下的土路上有一個洞：
    // 前輪咚一聲陷進洞裡，車頭栽下去，油門踩到底，輪子只會噴土。兩個人下車推：爸爸推車、楊捷睿推爸爸的屁股，推不上來。
    // 叫誰來拉車（有目標；繩子綁在車尾，誰來誰就從左邊咬住繩子，把車子倒著拉出洞；爸爸和楊捷睿站在右邊看）：
    //   牛（對的：一頭牛哞一聲衝進來，咬住繩子、轉身、用力一拉，車子從洞裡倒著拔出來、跳回路上，兩個人歡呼）、
    //   蝶（幫倒忙：一大群蝴蝶飛來，一起拉繩子，拍翅膀拍到冒汗，車子動也不動；牠們一商量，飛去抓爸爸的衣服——
    //   爸爸被抬上天，腳亂踢，楊捷睿笑到打滾；蝴蝶累了一鬆手，爸爸咚地趴在地上）、
    //   蟲（幫倒忙：一隻小小的毛毛蟲爬過來，咬住繩子用力拉，身體越拉越長，啪！彈回去，整隻飛過車子，
    //   黏在爸爸的鼻子上；爸爸鬥雞眼、癢、憋、大噴嚏，毛毛蟲被噴飛到天上）。
    // 牛走了。大家上車，去玩：牛揮手（甩尾巴）走掉，兩個人跳回車上。
    // 去哪裡玩（都可以，三個結局各一張貼紙）：
    //   田（田字形的菜田；車子停在田邊，田裡的菜一直動，一隻、兩隻、三隻蛙跳到車上：爸爸頭上、楊捷睿頭上、車頭上，呱呱叫）、
    //   山（一座尖尖的雪山；車子一路開上去，鏡頭推近，小車停在最尖的山頂上搖搖晃晃，他們歡呼；車子一歪，倒著溜下山，一路衝回路上，兩個人頭暈，楊捷睿又想再來一次）、
    //   林（好多大樹；兩個人下車看樹，猴子吊在樹上，跳進駕駛座，按喇叭把車開走，爸爸追出去；車子繞一圈從左邊回來，猴子跳回樹上大笑，爸爸累到吐舌頭）。
    // 選項的字：牛、蝶、蟲、田、山、林（監督者挑的：蟲、蝶、牛、田都答錯過，山記不牢；林原本是森，「去森裡玩」不自然，換成看過的林）。
    //   問句「叫＿來拉車」三個字填進去都是一句話；「去＿裡玩」填田、山、林：去田裡玩、去山裡玩、去林裡玩。
    // 「出、帶、泥、巴、住、動、滑、溜、拿、又、哪、謝、掉、進、往、坑、邊」都不在字庫：說「到洞裡了」（不說「卡在泥巴裡」）、
    //   「推不上來」（不說「推不動」）、「牛走了」（不說「謝謝牛」）。
    // 2026-12-06 生圖用量用完了，這本先只用現有的圖（爸爸、楊捷睿 A～F，props 的小車、牛、蝴蝶、毛毛蟲、洞、土、田、山、樹、蛙、猴子）
    id: 'carstuck', title: '誰來拉車？', hero: 'yang', emoji: 'prop:car-blue',
    pages: [
      { id: 'go', text: '爸爸和楊捷睿開車去玩！' },
      { id: 'hole', text: '車子到洞裡了！不走了！' },
      { id: 'push', text: '爸爸推，楊捷睿推，推不上來！' },
      { id: 'pull', ask: '叫＿來拉車！', options: [
        { char: '牛', emoji: 'prop:cow', text: '牛來了！牛把車拉上來了！', ok: true },
        { char: '蝶', emoji: 'prop:butterfly', text: '好多蝶！爸爸飛起來了！' },
        { char: '蟲', emoji: 'prop:caterpillar', text: '蟲飛到爸爸的鼻子上了！' },
      ] },
      { id: 'ride', text: '牛走了。大家上車，去玩！' },
      { id: 'where', ask: '去＿裡玩！', options: [
        { char: '田', emoji: 'prop:frog-wink', text: '到田裡了！蛙都跳到車上了！', ok: true },
        { char: '山', emoji: 'prop:mountain', text: '到山上了！車子下山了！好快！', ok: true },
        { char: '林', emoji: 'prop:monkey-laugh', text: '到林子裡了！猴子把車開走了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-07：小機器人（hero:bot）第一次主演。他從門外走進廚房，越走越慢、天線的燈一閃一閃，沒電了，摸著扁扁的肚子好餓。
    // 他吃什麼（全部都要；東西都先咚一聲掉在桌上亮相，他再伸長手臂夾過來一口吞下）：
    //   餅（一張熱騰騰的蔥油餅；吞下去臉漲紅、跳腳，脖子裡噴出白煙——頭被蒸氣頂起來，接著一根伸縮彈簧飛到天花板，晃一晃再縮回去）、
    //   球（吞下去肚子裡咚咚響；球在肚子裡彈，他被彈得一下比一下跳得高，最後打個嗝，球從嘴裡彈出去，彈出畫面）、
    //   書（吞下去眼睛一亮，嘴巴像印表機一樣噴出一張一張紙，越噴越快，紙飄得滿地都是，最後一張貼在他的臉上）。
    // 他吃太多了，他的頭怪怪的：肚子撐圓坐在地上，打嗝，站起來就當機——螢幕變雜訊和大問號，頭上冒煙、身上冒電花。
    // 他摸一摸燈，開機了：摸胸前的藍燈，第一次沒反應，第二次眼睛亮起來；天線「嗶」一下，他抬眼看（不敲頭：孩子會學）。
    // 機器人變什麼（都可以，三個結局各一張貼紙）：砰！一團白煙，他的方頭接在那個動物的身體上——
    //   豹（豹的身體、他的頭：在廚房裡來回衝刺，一趟比一趟快，最後煞不住，方頭咚地打在門上，彈回來坐著頭暈）、
    //   蛙（蛙的身體、他的頭：蹲低一跳、再跳，一隻蒼蠅飛過，他一跳伸舌頭把蒼蠅吃了——還是好餓的那個機器人，滿意地打嗝）、
    //   燕（燕子的身體、他的頭：拍翅膀飛起來，飛到牆角的燕子窩，擠在三隻小燕子中間，燕子媽媽回來嚇一跳）。
    // 選項的字：餅、球、書、豹、蛙、燕（監督者挑的，都看過；第一輪退修把「餃」換成「餅」：「他吃餃」不自然）。
    //   問句「他吃＿」「機器人變＿」填進去：他吃餅、他吃球、他吃書；機器人變豹、變蛙、變燕（像下指令，跟「忍者變＿」一樣）。
    // 「當、壞、動、煙、冒、氣、飽、字、讀、撞、停、巢、窩、彈、嗝、號」都不在字庫：說「他的頭怪怪的」（不說「當機」）、
    //   「頭飛起來了」（不說「冒煙」）、「噴紙了」、「頭打到門了」（不說「撞到」）、「燕子的家」（不說「鳥巢」）。
    // 2026-12-07 生圖用量用完了，這本只用現有的圖（小機器人 A～F，props 的桌子、門、燕子窩、蔥油餅、書、豹、蛙、燕子、煙）
    id: 'boteat', title: '小機器人好餓', hero: 'bot', emoji: 'prop:pancake',
    pages: [
      { id: 'low', text: '小機器人沒電了。他好餓！' },
      { id: 'eat', ask: '他吃＿！', all: true, options: [
        { char: '餅', emoji: 'prop:pancake', text: '是餅！好熱！他的頭飛起來了！' },
        { char: '球', emoji: '⚽', text: '是球！球在肚子裡跳，他也跳！' },
        { char: '書', emoji: 'prop:book-open', text: '是書！他吃書了。好多紙！' },
      ] },
      { id: 'full', text: '他吃太多了！他的頭怪怪的！' },
      { id: 'boot', text: '他摸一摸燈，開機了！' },
      { id: 'turn', ask: '機器人變＿！', options: [
        { char: '豹', emoji: 'prop:leopard-run', text: '是豹！他跑好快，頭打到門了！', ok: true },
        { char: '蛙', emoji: 'prop:frog-jump', text: '是蛙！有蟲！他跳起來吃！', ok: true },
        { char: '燕', emoji: 'prop:swallow', text: '是燕子！他飛到燕子的家了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-07：小恐龍（hero:rex）的第二本故事（第一本是「好大的屁」）。晚上在外面露營：小恐龍睡在紅色睡袋裡，右邊一棵大樹，樹上有月亮。
    // 天黑了：戴睡帽的月亮打哈欠，一朵愛睏的烏雲飄過來把它蓋住，大樹一下子黑成剪影；小恐龍打個哈欠，跳進睡袋睡了。
    // 好黑！那是誰的眼？他想看一看（「清」不在字庫）：黑黑的樹上睜開一對黃黃的大眼，眨一眨；小恐龍坐起來嚇一跳，縮進睡袋，
    //   又探頭瞇眼想看清楚——那對眼一眨，他又縮回去（等著選：孩子要想「誰能讓他看清楚」）。
    // ＿來了（有目標）：
    //   月（對的：烏雲被推開，月亮醒來笑咪咪，一道月光照在樹上——大樹亮起來，那對眼是一隻貓頭鷹的；牠揮揮翅膀，小恐龍笑了）、
    //   豹（幫倒忙：小豹衝進來擋在他前面，對樹上大吼，那對眼嚇跑了；豹得意地湊過來對他笑——黑黑的只看見豹的白眼和尖牙，
    //     小恐龍嚇得彈起來縮回睡袋，豹抓抓頭走掉，樹上的眼又睜開了）、
    //   龜（幫倒忙：小烏龜慢慢、慢慢爬過來，小恐龍等到打瞌睡；龜終於爬到樹下，抬頭一看，那對眼瞪著牠——龜縮進殼裡發抖，
    //     然後連殼一起咻地滑走，比來的時候快好多）。
    // 有月光，他不怕了，他睡了：貓頭鷹對他眨一下眼，他也慢慢閉上眼、打哈欠，躺回睡袋（互道晚安）。
    // 三個夢的最後一起收：夢的雲縮小，樹上的鳥又睜開那雙黃眼，小恐龍翻個身，笑著繼續睡——他真的不怕了。
    // 他夢見＿（都可以，三個夢各一張貼紙；頭上冒出一朵夢的雲，夢裡的他在雲上）：
    //   糖（好大的棒棒糖，他一口咬下去，喀！一顆大牙飛了出去）、
    //   鹿（一隻小鹿跳過來，他開心地坐上去——太重了，小鹿一屁股坐下、頭暈，他滾下來）、
    //   象（大象用鼻子噴水，把他噴上天，掉下來落在大象頭上，一起笑）。
    // 選項的字：月、豹、龜、糖、鹿、象（監督者給的是月、豹、龜、糖、鹿、果；「他夢見果」唸起來不像一句話，換成看過的「象」）。
    //   問句「＿來了」填進去：月來了、豹來了、龜來了；「他夢見＿」填進去：他夢見糖、他夢見鹿、他夢見象。
    // 天、黑、晚、怕是他常答錯的字，所以「天黑了」「好黑」「好怕」「也怕黑」都在烏雲蓋住月亮、眼睛睜開、龜縮進殼的那一刻唸。
    // 「亮、睛、嚇、躲、縮、殼、咬、被、聲、影、照、原、更、扁、趴」都不在字庫：說「月來了」「有月光了」（不說「月亮」「照亮」）、
    //   「那是小鳥的眼」（不說「眼睛」「原來」）、「只看見眼和牙」、「他吃一口」（不說「咬」）。
    // 生圖用量用完了，這本只用現有的圖（小恐龍 A～F，props 的睡袋、大樹、月亮、烏雲、眼睛、貓頭鷹、豹、黑豹、龜、龜殼、大牙、鹿、象、雲）
    id: 'rexdark', title: '小恐龍怕黑', hero: 'rex', emoji: 'prop:moon-happy',
    pages: [
      { id: 'night', text: '天黑了。小恐龍要睡了。' },
      { id: 'eyes', text: '好黑！那是誰的眼？他想看一看！' },
      { id: 'come', ask: '＿來了！', options: [
        { char: '月', emoji: 'prop:moon-happy', text: '有月光了！那是小鳥的眼！', ok: true },
        { char: '豹', emoji: 'prop:leopard-yawn', text: '是豹！好黑，只看見眼和牙！' },
        { char: '龜', emoji: 'prop:turtle-shell', text: '是龜！好慢！龜也怕黑！' },
      ] },
      { id: 'sleep', text: '有月光，他不怕了。他睡了。' },
      { id: 'dream', ask: '他夢見＿！', options: [
        { char: '糖', emoji: '🍭', text: '是糖！好大！牙飛了！', ok: true },
        { char: '鹿', emoji: 'prop:deer-dizzy', text: '是鹿！他坐上去，鹿坐下了！', ok: true },
        { char: '象', emoji: 'prop:elephant-spray', text: '是象！象噴水，他飛上天了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-07：狗狗警長（hero:sheriff）第一次主演。大白天的街上，他舉著一大塊帶骨頭的肉走進來，口水直流。
    // 小偷來了：他閉眼張大嘴要咬，小偷（hero:burglar，C 表背著布袋）從右邊踮腳溜過來，一把抓走肉塞進布袋——他咬到空氣。
    // 警犬跑，跑不快：他吹哨子、拚命跑，小偷咻地從他旁邊繞過去、再繞回來，快到只看見殘影；他喘到吐舌頭（W1：他在左、小偷在右邊偷笑）。
    // 叫＿來（有目標；第一輪退修把「他坐上＿」改成「叫＿來」：「他坐上蝶」對不上蝶拉帽子的戲）：
    //   鹿（對的：小鹿從左邊跳進來，他跳上鹿背，鹿一路跑到小偷面前急煞；他對著小偷的臉吹哨子，小偷毛都豎起來、舉手投降，
    //     看看袋口，肉先露出一端，他雙手把肉拿出來低頭遞回來，警犬接住）、
    //   龜（幫倒忙：他坐上龜殼，龜一步、一步，好慢；小偷吹著口哨走回來，在他面前偷笑、拍拍龜殼，龜縮進殼裡，他滾下來，小偷走回去）、
    //   龜殼最後從他屁股旁探出來、停一下，再咻地滑走；
    //   蝶（幫倒忙：小蝴蝶抓著他的帽子拚命拍翅膀，他離地一點點好開心；蝴蝶沒力一鬆手，他咚地趴下，蝴蝶停在他鼻子上，哈啾把蝴蝶噴走）。
    // 警犬吃了肉。小偷哭了，他也好餓：他一口吞下肉只剩骨頭；小偷甩掉空布袋大哭、肚子咕嚕叫、看著自己的肚子，
    //   警犬順著他的目光看過去，攤開手（下一頁給他吃的）。
    // 給他吃＿（都可以，三個結局各一張貼紙；東西都從天上咚一聲掉在他們中間亮相）：
    //   冰（一大塊冰：小偷抱著舔，越舔越冷、發抖、變藍，冰塊罩住他；警犬敲敲冰，他從裡面敲回兩下，冰裂開，兩個對看一起笑）、
    //   豆（一大袋紅豆：三顆先滾到中間，小偷張嘴接，再把整袋倒進嘴裡，肚子咕嚕咕嚕，噗！一大團屁把他噴上天，兩隻腳倒掛在畫面上緣；
    //     警犬抬頭看、捏著鼻子閃開，他掉回來；警犬伸手，他站穩，兩個互看一起笑）、
    //   飯（一大鍋白飯：小偷在鍋邊吃三口，飯一路變少，橫條紋的肚子一口比一口圓（臉、腳不變）；退開來摸著圓肚子，打一個嗝把自己震得往後滾走）。
    // 選項的字：鹿、龜、蝶、冰、豆、飯（監督者給的；第二題從冰、豆、餅、飯、耳、甲挑三個好演、意思差很多的）。
    //   問句「叫＿來」填進去：叫鹿來、叫龜來、叫蝶來；「給他吃＿」填進去：給他吃冰、給他吃豆、給他吃飯。
    // 「狗、長、抓、追、騎、骨、吹、哨、住、掉、放、成、被、又」都不在字庫或是多音字：主角叫「警犬」（不說狗狗警長），
    //   「他偷了肉」（不說抓走；第一輪退修拿掉連著的兩個「偷」）、「叫鹿來」（不說騎鹿）、「小偷不跑了」（不說被抓到）、「小偷在冰裡」（不說變成冰塊；第二輪退修：他在冰裡還會敲回來）、「屁好大」（不說放屁）。
    // 第二輪退修：蝶說清楚是「警犬飛不高」（蝶自己會飛）；豆說「是紅豆」（孩子熟的詞），「飛上天了」等屁噴起來才唸。
    // 第三輪退修：蝶改「是蝶！好小！」（不重複「蝶」）；豆改「好大的屁！小偷飛上天了！」，最後一句對到他往上衝的那一拍。
    // 這本只用現有的圖（狗狗警長 A～F、小偷 A～C 與 H，props 的肉、骨頭、布袋、鹿、龜、蝴蝶、冰塊、紅豆、白飯、屁）
    id: 'chasethief', title: '警犬和小偷', hero: 'sheriff', emoji: 'prop:meat',
    pages: [
      { id: 'meat', text: '警犬要吃肉了！好大的肉！' },
      { id: 'grab', text: '小偷來了！他偷了肉！' },
      { id: 'run', text: '警犬跑，跑不快！小偷好快！' },
      { id: 'ride', ask: '叫＿來！', options: [
        { char: '鹿', emoji: 'prop:deer-happy', text: '是鹿！鹿跑好快！小偷不跑了！', ok: true },
        { char: '龜', emoji: 'prop:turtle-shell', text: '是龜！好慢！小偷回來笑他！' },
        { char: '蝶', emoji: 'prop:butterfly', text: '是蝶！好小！警犬飛不高！' },
      ] },
      { id: 'cry', text: '警犬吃了肉。小偷哭了，他也好餓！' },
      { id: 'give', ask: '給他吃＿！', options: [
        { char: '冰', emoji: 'prop:ice', text: '是冰！好冷！小偷在冰裡！', ok: true },
        { char: '豆', emoji: 'prop:bean-sack', text: '是紅豆！好大的屁！小偷飛上天了！', ok: true },
        { char: '飯', emoji: 'prop:rice-pot', text: '是飯！好多飯！小偷的肚子好大！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-07：兔子女孩（hero:bunny）的第二本（第一本是「下大雨了」，故事裡一樣叫她「小兔」）。晴天的果園，一棵好高的蘋果樹，
    // 樹下最低的那根枝上掛著一顆好大的紅果子。小兔最會跳，卻跳、跳、跳，一次比一次高——手指就差那麼一點點。
    // ＿來了（有目標）：
    //   猴（對的：小猴子爬上樹、倒掛在枝上，把大果丟下來，小兔雙手接住、重得膝蓋都彎了；猴再一搖樹，滿樹的果子嘩啦啦掉成一堆）、
    //   蛇（幫倒忙：花花的蛇沿著樹幹拚命往上爬，伸長了想搆果子，一滑——掉下來剛好把小兔纏成一捆，蛇抱了小兔）、
    //   蜂（幫倒忙：蜜蜂抱住果子拚命往旁邊拉，拉到滿頭汗，拉不下來；一失手往後衝，屁股撞上小兔的屁屁，兩個一起彈開，小兔咻地飛過果子旁邊、轉著圈掉下來趴著）。
    // 好多好多果！大家來吃！——小兔把大果放在一旁（留給自己），開心地對大家招手。
    // 給＿吃（全部都要；誰吃掉幾顆，樹上的猴子就再丟幾顆下來補回那一堆）：
    //   熊（熊吃了一顆，往後一倒就睡了，打呼；猴丟一顆果打在熊頭上，熊嚇醒逃走）、
    //   牛（乳牛衝過來急煞，張大嘴一口把整堆吸光，肚子撐圓、打嗝，搖搖擺擺走掉）、
    //   蟲（毛毛蟲從樹上掉在那堆果上，鑽進最上面那顆，吃出一個洞，從洞裡探頭揮手，整顆果子帶著牠一跳一跳走掉）。
    // 大家都吃了。小兔也要吃大果！——她抱起大果，流口水，張大嘴……果子抖了一下。
    // 大果裡都是蟲！小兔的肚子叫了！——一隻、兩隻、三隻、四隻毛毛蟲從大果裡探出頭來，第四隻把猴也嚇一跳；小兔的肚子咕嚕咕嚕叫，
    //   蟲聽到了，一起縮回洞裡，再探出一隻偷看；牠遞一小塊果給小兔，兩個一起笑（2026-12-07 照評論改：不要以大家笑她、她大哭收）。
    // 選項的字：猴、蛇、蜂、熊、牛、蟲（監督者給的是 猴蛇蜂／媽牛蟲；兔媽媽沒有圖——public/props 的 rabbit 是寫實的棕兔、mom 是人類媽媽，
    //   所以照監督者的備案換成看過的「熊」）。問句「＿來了」：猴來了、蛇來了、蜂來了；「給＿吃」：給熊吃、給牛吃、給蟲吃。
    // 「叮、結、動、完、拿、摘、搖、掉、她、住、被、飽」都不在字庫，「分」是多音字：說「小兔飛起來了」（不說叮、不說打：蜂是失手撞到她，2026-12-07 照評論改）、「拉不下來」（不說拉不動）、
    //   「蛇抱了小兔」（不說纏住、打結）、「給＿吃」（不說分給）、書名「樹上的大果」（不說摘果子）。
    // 這本只用現有的圖（兔子女孩 A～F，props 的蘋果樹、猴子、花花的蛇、蜜蜂、熊、乳牛、毛毛蟲，3D 的 🍎）
    id: 'bunnyfruit', title: '樹上的大果', hero: 'bunny', emoji: '🍎',
    pages: [
      { id: 'tree', text: '樹上有一個好大的果！' },
      { id: 'jump', text: '小兔跳，跳，跳！跳不到！' },
      { id: 'help', ask: '＿來了！', options: [
        { char: '猴', emoji: 'prop:monkey-tail', text: '是猴！猴爬上樹，把果丟下來了！', ok: true },
        { char: '蛇', emoji: 'prop:snake-wrap', text: '是蛇！蛇爬不上去，抱了小兔！' },
        { char: '蜂', emoji: 'prop:bee-sting', text: '是蜂！拉不下來！小兔飛起來了！' },
      ] },
      { id: 'many', text: '好多好多果！大家來吃！' },
      { id: 'eat', ask: '給＿吃！', all: true, options: [
        { char: '熊', emoji: 'prop:bear-sleep', text: '是熊！熊吃了一個，就睡了！' },
        { char: '牛', emoji: 'prop:cow-full', text: '是牛！牛一口吃光光！' },
        { char: '蟲', emoji: 'prop:caterpillar-wave', text: '是蟲！蟲在果裡吃了一個洞！' },
      ] },
      { id: 'bite', text: '大家都吃了。小兔也要吃大果！' },
      { id: 'end', text: '大果裡都是蟲！小兔的肚子叫了！' },
    ],
  },
  {
    // 2026-12-07：楊捷睿（hero:yang）和爸爸（hero:eric）的第二本（第一本是「誰來拉車？」）。白天暖黃的廚房：中間一張長桌，
    // 桌子左邊一鍋滾著的水餃，爸爸站在鍋子左邊、楊捷睿站在桌子右邊。
    // 爸爸和楊捷睿在包餃子：爸爸用力拍麵皮，麵粉噗地噴一臉，他打一個大噴嚏；楊捷睿偷笑。
    // 爸爸的餃子好大！楊捷睿的好小！：爸爸舉起他那顆，越鼓越大，啪地蓋到頭上當帽子；楊捷睿把好小的那顆頂在指尖上，
    //   父子並排同框（大的、小的、兩張臉都在畫面裡）；兩個人一起笑，把餃子丟進鍋裡。爸爸轉身去顧鍋子哼歌，楊捷睿偷笑、頭上一顆燈泡（W1）。
    // 楊捷睿偷偷包＿（全部都要；東西都先啵一聲出現在桌上的麵皮上方亮相，再落到麵皮上，他一捏包好，餃子才起怪反應；三段都從 W1 開始、回到 W1）：
    //   糖（餃子變金色、閃閃發亮，飄起來轉一圈；爸爸回頭，眼睛變成星星流口水，伸手——楊捷睿搶先把它丟進鍋裡，爸爸撲空，
    //     低頭看空空的手，才大哭）、
    //   果（一顆蘋果包進去；餃子越鼓越大、側邊露出一角紅果皮，在桌上彈、彈到爸爸頭上咚一聲，再彈進鍋裡；爸爸頭暈）、
    //   蟲（餃子自己一跳一跳，前面探出一隻毛毛蟲的頭，咻地跑下桌；在桌腳前急煞，爸爸撲過頭再伸手接住，抱回來丟向鍋子——
    //     毛毛蟲在鍋口跳走，只有空餃子掉進水裡）。
    // 餃子好了！爸爸吃一口！：鍋子咕嘟咕嘟冒煙，空盤子端上桌，三顆怪餃子一顆一顆落在盤上（金的、帶紅果皮的、有蟲的）；
    //   蟲探頭，父子一起盯著牠，牠才跳下盤子跑掉；爸爸挑起帶紅果皮的那顆一口吃下，鼓著臉嚼……眼睛越睜越大。
    // 好熱！好熱！爸爸的嘴裡有火！：爸爸臉漲紅、跳腳，嘴裡噴火、頭頂冒煙；楊捷睿嚇一跳（W2）。
    // 爸爸，這是＿（都可以，三個結局各一張貼紙；楊捷睿拿著那個東西跑到爸爸前面）：
    //   冰（冰塊一靠近火就融成水，嘩地澆在爸爸身上，火滅了；爸爸卻冷到發抖、牙齒打架，楊捷睿抱住他取暖）、
    //   茶（好熱的茶！爸爸一口喝下，噴出一大團火，火跳到他頭上燒；砰一團白煙，頭髮炸開；兩個人對看，一起笑翻）、
    //   心（楊捷睿畫的愛心卡；爸爸接過來看，嘴裡的火變成一串愛心，他把卡貼在胸口；楊捷睿拍拍自己的心口，兩個人都好開心）。
    // 選項的字：糖、果、蟲、冰、茶、心（監督者給的；第二題從冰、茶、心、棕、黑、天挑三個好演、意思差很多的；棕、黑、天在這裡都不好演）。
    //   問句「楊捷睿偷偷包＿」：偷偷包糖、偷偷包果、偷偷包蟲；「爸爸，這是＿」：這是冰、這是茶、這是心（舉著愛心卡說）。
    //   原本是「給爸爸＿」，但「給爸爸心」不自然；「＿來了」「拿＿來」套心也不通（拿也不在字庫）。
    // 「進、煮、燙、鍋、亮、圓、咬、吐、做、廚、房、碗、盤、吹、杯、像、路、煙、冒、汁、蒸、它」都不在字庫：
    //   說「偷偷包＿」（不說包進去）、「餃子好了」（不說煮好）、「好熱」（不說燙）、「閃閃的」（不說發亮）、「是一個球」（不說圓）。
    // 這本只用現有的圖（爸爸、楊捷睿 A～F，props 的桌子、水餃、咬一口的水餃、一盤水餃、水餃鍋、包子、毛毛蟲、冰塊、茶、愛心卡、炸開的頭髮、煙）
    id: 'dumpling', title: '爸爸包餃子', hero: 'yang', emoji: 'prop:dumpling',
    pages: [
      { id: 'make', text: '爸爸和楊捷睿在包餃子！' },
      { id: 'size', text: '爸爸的餃子好大！楊捷睿的好小！' },
      { id: 'fill', ask: '楊捷睿偷偷包＿！', all: true, options: [
        { char: '糖', emoji: '🍬', text: '是糖！餃子閃閃的！' },
        { char: '果', emoji: '🍎', text: '是水果！餃子變大了！' },
        { char: '蟲', emoji: 'prop:caterpillar', text: '是蟲！餃子跑走了！' },
      ] },
      { id: 'cook', text: '餃子好了！爸爸吃一口！' },
      { id: 'hot', text: '好熱！好熱！爸爸的嘴裡有火！' },
      { id: 'give', ask: '爸爸，這是＿！', options: [
        { char: '冰', emoji: 'prop:ice', text: '是冰！火不見了！爸爸好冷！', ok: true },
        { char: '茶', emoji: 'prop:tea', text: '是茶！好熱！爸爸的頭上也有火！', ok: true },
        { char: '心', emoji: 'prop:heart-card', text: '是愛心！爸爸不熱了，他好開心！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-08：飛龍（hero:flydragon）的第一本故事。藍天、綠草地的小山丘，左邊一棵大樹。
    // 飛龍好愛飛！他飛好快！：他站在草地上看天，蹦一下就衝上天，咻、咻地從畫面兩邊飛過去（大樹被風吹得晃、葉子飛），翻一個筋斗。
    // 可是他慢不下來！：他想停在大樹上，翅膀往前撐開拚命煞車——煞不住，啪！撞扁在樹上，慢慢滑下來，坐在樹下頭暈。
    // 他飛來飛去，下不來了！：他再飛起來，想降落在草地上，一碰到地就像打水漂一樣彈、彈、彈，又彈回天上；繞一圈回來，一邊煞車一邊大叫（W1）。
    // 快！＿來接他（有目標；三個東西都先在空的地方亮相半秒，再去做事）：
    //   雲（對的：一朵笑咪咪的白雲飄到他前面，鼓成一大朵；他一頭衝進雲裡，雲被撞扁又彈回來，把他輕輕托住——他第一次停下來了，坐在雲上開心）、
    //   蛙（幫倒忙：青蛙跳到草地上，舌頭咻地黏住他的腳；他一衝，青蛙被拉上天，像風箏一樣張開手腳飄在後面；舌頭一鬆，青蛙啪地扁在地上，彈起來頭暈跳走）、
    //   蜂（幫倒忙：小蜜蜂抱住他的尾巴拚命往後拉；他太快了，蜜蜂被甩來甩去，最後被甩飛、轉著圈掉在花上頭暈）。
    // 慢慢飛，慢慢飛，他睡了！：雲載著他慢慢飄，他趴在雲上，眼睛越來越瞇，睡著了；翻個身滾下雲，往下掉，醒過來大哭（W2）。
    // 下面是＿（都可以，三個結局各一張貼紙；東西都先在他下面冒出來亮相，他才掉下去）：
    //   河（撲通掉進河裡，水花好大；從水裡冒出來，頭上頂著一條魚，魚在他頭上跳一跳，噴他一臉水，跳回河裡）、
    //   田（一頭栽進田裡，頭在土裡，只剩屁屁和兩隻腳在外面踢、尾巴搖；啵一聲拔出來，滿臉是土、頭上一棵小苗）、
    //   沙（栽進沙堆，沙子噴起來又蓋回去；沙堆底下長出兩隻腳，沙山自己跑來跑去，最後沙子嘩地散開，他抖一抖）。
    //   三個結局最後都是他終於停下來了，比讚亮相、雲在上面開心地跳。
    // 選項的字：雲、蛙、蜂、河、田、沙（監督者給的；第二題從葉、竹、田、沙、冰、河挑河、田、沙：「下面是葉／竹」不像一句話，冰的戲也跟停不下來重複）。
    //   問句「快！＿來接他！」：雲來接他、蛙來接他、蜂來接他；「下面是＿！」：下面是河、下面是田、下面是沙。
    // 「停、撞、住、兜、進、軟、動、成、泥、滿、身」都不在字庫：說「慢不下來」（不說停不下來）、「接到他了」（不說接住）、
    //   「飛來飛去」、「下不來了」（不說降落）、「沙山跑起來了」（不說變成沙山）。
    // 這本只用現有的圖（飛龍 A～C 表；props 的大樹、白雲、青蛙五張、蜜蜂三張、河水、水花、魚、田、沙堆、土堆）
    id: 'flystop', title: '飛龍飛太快', hero: 'flydragon', emoji: 'prop:cloud-happy',
    pages: [
      { id: 'zoom', text: '飛龍好愛飛！他飛好快！' },
      { id: 'tree', text: '可是他慢不下來！' },
      { id: 'round', text: '他飛來飛去，下不來了！' },
      { id: 'catch', ask: '快！＿來接他！', options: [
        { char: '雲', emoji: 'prop:cloud-happy', text: '是雲！雲接到他了！', ok: true },
        { char: '蛙', emoji: 'prop:frog-freeze', text: '是蛙！蛙也飛上天了！' },
        { char: '蜂', emoji: 'prop:bee-dizzy', text: '是蜂！蜂太小了，拉不回來！' },
      ] },
      { id: 'nap', text: '慢慢飛，慢慢飛，他睡了！' },
      { id: 'land', ask: '下面是＿！', options: [
        { char: '河', emoji: 'prop:fish-jump', text: '是河！他的頭上有魚！', ok: true },
        { char: '田', emoji: 'prop:field', text: '是田！只看到他的屁屁！', ok: true },
        { char: '沙', emoji: 'prop:sand-pile', text: '是沙！沙山跑起來了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-08：飛龍（hero:flydragon）的第二本故事（第一本是「飛龍飛太快」）。晚上，楊捷睿家的院子，天上一顆小星星一閃一閃。
    // 晚上，楊捷睿想要天上的星星：他指著星星流口水，走過去踮腳伸手、跳、跳更高——搆不到，氣得跺腳。
    // 飛龍來了！楊捷睿坐上去！：天上一個小黃點俯衝下來，翅膀往前撐開煞車，從他頭上擦過去（他蹲下），肚子貼地滑過院子；轉頭眨眼，他跳上飛龍的背。
    // 他們飛上天，好高好高：飛龍蹲一下咻地飛起來，房子、樹、石頭往下掉出畫面，穿過一排雲（雲鋪在下面），月公公和星星迎面下來、越來越大（W1：楊捷睿指著星星）。
    // 把＿拉下來（有目標；三個都在天上，唸到誰，那一個先跳一下、鏡頭推過去）：
    //   星（對的：飛上去，他雙手圍住小小一顆星星，用力一拉——好輕，一下就到手裡，他往後一仰；抱在懷裡飛回來，星星蹭他、冒愛心）、
    //   月（幫倒忙：抱住月公公拉，拉一下不動、拉兩下彈回去，月公公醒來嚇一跳；第三下真的拉下來了——月公公一翻身壓在他們身上，他雙手頂著，
    //     飛龍被壓扁、拍翅膀也沒用，一截一截沉到雲上；月公公頭暈暈地滾下來飄回去睡，他們再飛上來）、
    //   雲（幫倒忙：飛龍轉身飛過去，他抱住白雲往後拉，雲被拉得好長好長，一滑手啪地彈回去；雲大哭，飄到他頭上下大雨，他也哭；雲哭完飄回去，他甩甩水）。
    // 回家了！飛龍慢不下來，星星飛走了！：往下飛，雲往上退、房子從下面升回來；肚子貼地滑過院子一路慢不下來，鼻子撞到石頭才停住（石頭飛走），
    //   星星從楊捷睿懷裡飛出去，在半空轉（W2：他指著星星）。
    // 星星飛到＿上了（都可以，三個結局各一張貼紙）：
    //   頭（星星咚地落在飛龍頭上；楊捷睿跳下來指著笑，飛龍站起來找——抬頭想、跳起來看、左看右看越轉越快，星星一直黏在頭上；轉到頭暈坐下，星星還在）、
    //   糖（院子裡冒出一支大棒棒糖，星星落在糖上；飛龍流口水走過去，一口連糖帶星星吃掉；肚子裡的星星一閃一閃，每閃一下打一個嗝、嘴裡冒小星星）、
    //   蛋（院子裡冒出一顆大蛋，星星落在蛋上、鑽進去；蛋發亮、搖一搖，啪地裂開，一顆一顆小星星跳出來，跳到他們頭上、地上，大家一起跳）。
    // 「抓、拿、顆、騎、放、亮、壓、動、淋、轉、暈」都不在字庫：說「把＿拉下來」「坐上去」「一閃一閃」「飛不起來」「頭上都是雨」「看不到」。
    // 第二題原本有「背」，但「背」是多音字，改從 頭、糖、蛋 挑。
    id: 'starcatch', title: '飛龍和星星', hero: 'flydragon', emoji: 'prop:star-snack',
    pages: [
      { id: 'night', text: '晚上，楊捷睿想要天上的星星。' },
      { id: 'ride', text: '飛龍來了！楊捷睿坐上去！' },
      { id: 'up', text: '他們飛上天，好高好高！' },
      { id: 'grab', ask: '把＿拉下來！', options: [
        { char: '星', emoji: 'prop:star-snack', text: '是星！星好小，一拉就下來了！', ok: true },
        { char: '月', emoji: 'prop:moon-shock', text: '是月！月太大了，飛龍飛不起來了！' },
        { char: '雲', emoji: 'prop:cloud-cry', text: '是雲！雲哭了，他的頭上都是雨！' },
      ] },
      { id: 'home', text: '回家了！飛龍慢不下來，星星飛走了！' },
      { id: 'land', ask: '星星飛到＿上了！', options: [
        { char: '頭', emoji: 'hero:flydragon/dizzy', text: '是頭！飛龍看不到頭上的星星！', ok: true },
        { char: '糖', emoji: '🍭', text: '是糖！飛龍吃了星星，肚子一閃一閃！', ok: true },
        { char: '蛋', emoji: 'prop:egg', text: '是蛋！蛋裡有好多小星星！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-08：飛龍（hero:flydragon）的第三本故事（前兩本是「飛龍飛太快」「飛龍和星星」）。雲海上露出一座雪山的山尖，
    // 一隻大熊（props-64 自己做的 bear-*，八個表情同一個比例）站在山尖上；白天右上有笑咪咪的太陽。整本都在山頂這一帶，飛龍當送貨員。
    // 大熊在高高的山上。：大熊近景揮手，鏡頭往後拉開——原來他站在雲海上的山尖；燕子從他腳下飛過，他彎腰往下看，再跟燕子揮手、開心地跳。
    // 他的肚子叫了。好餓好餓！：咕嚕！肚子鼓一下（衝擊線）他嚇一跳、低頭看肚子；更大一聲把他震得跳起來；他彎腰咬一口山頂的雪，好冰，呸呸吐出來；垮下來大哭。
    // 飛龍飛上來了！他飛好快！：雲海裡冒出小黃點往上衝、越來越大，衝出畫面；從右上角斜斜飛過熊的臉前面（熊被風吹得轉一圈），從左邊回來煞車停下打招呼（W1）。
    // 飛龍把＿給熊（全部都要，三種送法、三種下場，熊每次都吃到、吃完還是好餓）：
    //   餅（抓著衝過去、一煞車餅像飛盤轉著飛出去，啪地蓋在熊的臉上；熊雙手亂揮在山尖上踩來踩去，最後張大嘴一口、兩口、三口吃掉）、
    //   飯（一煞車碗往上甩到熊的頭上翻過來，白飯像雨一樣灑下來，熊仰頭左邊接、右邊接；空碗咚地倒扣在他頭上當帽子，他頂著碗嚼完、搖頭甩掉）、
    //   豆（抓著一袋紅豆停不下來：從熊的肚子前面（臉的下面）往右衝、在右邊轉身衝回來，紅豆從袋口往上飛得到處都是，熊轉來轉去張嘴接、一顆打在頭上；
    //     第三趟他翅膀往前撐開煞住，把袋子倒過來抖，豆子一顆接一顆飛進熊的嘴裡，臉頰塞得鼓鼓的）。
    // 熊的肚子大大的。天也黑了。：大熊啵地變成坐著的大肚子，摸肚子、打一個飽嗝把飛龍吹得一晃；太陽沉進雲海，夜空一格一格淡入；熊站起來雙手捧著（W2）。
    // 熊把＿給飛龍（都可以，最後一題，三個結局各一張貼紙）：
    //   傘（紅傘拋給飛龍，他揮手往下衝回家、傘被風吹得收起來；傘一開啵地拉住他，他吊在傘下左右搖、慢慢飄下去揮手，山上的熊也揮手——第一次慢得下來）、
    //   蛋（蛋落在飛龍頭上，搖一搖裂開，小鳥學他飛：咻地從熊的臉前面飛過、熊轉一圈，跟飛龍那時候一模一樣；繞回來煞車停在飛龍頭上，大家笑）、
    //   燈（好大一盞亮亮的燈在兩個人中間亮相，飛龍用腳抓起來；蜜蜂、蝴蝶、甲蟲從四面八方飛過來圍著燈，飛龍嚇得提著燈快飛，繞了一圈又一圈，
    //     小蟲排成一串緊跟在後面；他把燈塞到熊手上就跑，小蟲全圍到熊身上，熊嚇一跳，飛龍笑，熊也笑）。
    // 「送、出、飽、謝、禮、拿、撐、飄、孵、亮、破、漏、顆、碗、灑、舔、黏、幫、掉、咬、吞、暗、跟、學、轉、撞」都不在字庫：
    // 說「把＿給熊」「肚子大大的」「天也黑了」「餅在熊的臉上」「天上下飯了」「豆飛來飛去」「慢慢下來了」。
    // 開場原本是「大熊在高高的山上，下不來！」，可是整本沒有回答「下不來」，改成不留懸念的「大熊在高高的山上。」（「住」不在字庫）。
    // 燈原本是「飛龍畫了一個餅」（一圈光點），小圖上看不出是餅，改成燈引來一群小蟲追著飛龍跑。
    // 第一題的問句避開「叫＿來」「＿來了」；豆原本寫「從洞裡下來」，畫面上豆子是往四面八方飛，改成「飛來飛去」，跟「跑來跑去」成對。
    id: 'flydeliver', title: '飛龍和大熊', hero: 'flydragon', emoji: 'prop:bear-full',
    pages: [
      { id: 'top', text: '大熊在高高的山上。' },
      { id: 'hungry', text: '他的肚子叫了。好餓好餓！' },
      { id: 'come', text: '飛龍飛上來了！他飛好快！' },
      { id: 'feed', ask: '飛龍把＿給熊！', all: true, options: [
        { char: '餅', emoji: 'prop:pancake', text: '餅飛太快了！餅在熊的臉上！' },
        { char: '飯', emoji: 'prop:rice', text: '天上下飯了！熊用大嘴接！' },
        { char: '豆', emoji: 'prop:bean-sack', text: '豆飛來飛去！熊跑來跑去吃！' },
      ] },
      { id: 'full', text: '熊的肚子大大的。天也黑了。' },
      { id: 'gift', ask: '熊把＿給飛龍！', options: [
        { char: '傘', emoji: 'prop:umbrella', text: '是傘！傘一開，飛龍慢慢下來了！', ok: true },
        { char: '蛋', emoji: 'prop:egg-chick', text: '是蛋！蛋裡的小鳥也飛太快了！', ok: true },
        { char: '燈', emoji: 'prop:lantern', text: '是燈！好多蟲飛過來了，飛龍快飛！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-10：河馬（hero:hippo）的第一本故事。河邊：左邊是草地河岸（後面一座雪頂的山），右邊一大段河，河馬站在河裡、水到肚子。
    // 招牌是嘴巴超大：大嘴巴當躲雨的大山洞。
    // 河馬在河裡睡。：他仰躺漂在河上打呼（float），肚子一起一伏，小魚從他肚子上跳過去；一朵烏雲飄過來。
    // 下雨了！大家好冷！：烏雲越來越多、下起大雨，雨打在他肚子上，他翻身站起來（愛水，張嘴接雨好開心）；
    //   岸上的蛙、燕子、小豹淋得濕答答、抖個不停，找不到地方，跑出畫面。
    // 河馬說，來我的嘴裡！：他想一想、眼睛一亮，往岸邊走，大嘴巴張成一個橫的大山洞（G 表 cave），朝岸上大叫（W1）。
    // ＿在河馬的嘴裡了（全部都要；每一隻都先在岸上空的地方亮相半秒，再進嘴巴；進去的方式與好笑的地方都不一樣，一隻比一隻擠）：
    //   蛙（一跳就進去，在舌頭上彈來彈去，河馬被搔癢笑到流淚；最後跳到嘴巴深處）、
    //   燕（飛進去，倒吊在上排大門牙上盪來盪去，河馬鬥雞眼看門牙；燕子甩甩身上的水，噴了他一臉，才走到深處）、
    //   豹（太大了：河馬嘴張到極限、臉漲紅冒汗，豹頭先塞進去，屁屁和尾巴卡在外面亂踢；河馬吸一大口，咻地吸進去，兩邊臉頰鼓一下）。
    //   孩子端的戲不知道他點的順序（一段戲只有一個劇本），所以「越來越擠」做在下一頁：三隻一起擠在嘴裡。
    // 雨不下了。大家在嘴裡睡了！：烏雲飄走、太陽出來；河馬的嘴巴一下張到極限（cave-max）：三隻擠在裡面睡著了（豹坐在舌頭上、蛙睡在他前面、燕子趴在豹的頭上），擠得河馬冒汗。
    // 河馬一噴，大家都飛起來了！：燕子睡得翻來翻去，尾巴掃到河馬的鼻孔——鼻子好癢，吸一口（三隻嚇醒）、再吸一大口（整個人往後仰），一個超大的噴嚏，三隻都噴上天翻滾（W2）。
    // 大家飛到＿上了（都可以，三個結局各一張貼紙）：
    //   頭（豹、蛙疊成一座塔落在河馬的頭上，燕子落在他的鼻子上；每落一隻他就往水裡沉一點，他張手保持平衡，塔晃來晃去、往左一倒，他趕快往左一跳接住，大家一起笑）、
    //   車（一台小藍車從岸上開過來，三隻咚咚咚落在車上；河馬也爬上岸一跳，一屁股坐上去（豹還在車頂，被他坐在底下），車被他坐得扁扁的，三隻彈起來，他站在扁扁的車上，大家一起笑）、
    //   山（三隻落在雪山的山頂，好冷；河馬張開大嘴巴叫他們，蛙、燕子、豹一個接一個從山坡溜下來、飛進大嘴巴——豹又太大了，屁屁卡在外面亂甩，河馬笑到流淚，大家一起笑）。
    // 選項的字：蛙、燕、豹（監督者給的，都答錯過）；第二題從 頭、背、葉、竹、車、山 挑 頭、車、山：
    //   「背」是多音字（測試會擋），「飛到葉上」「飛到竹上」不像一句話。
    // 「躲、進、擠、癢、哈、啾、嚏、巴、扁、壞、又」都不在字庫：說「在河馬的嘴裡了」「河馬一噴」「車變矮了」「回到河馬的嘴裡」。
    // 這本另外生了一張河馬的 G 表「大嘴巴」（cave 系列、achoo、balance⋯，見 assets/hero-sheets/README.md）。
    id: 'hippomouth', title: '河馬的大嘴', hero: 'hippo', emoji: 'hero:hippo/gape',
    pages: [
      { id: 'nap', text: '河馬在河裡睡。' },
      { id: 'rain', text: '下雨了！大家好冷！' },
      { id: 'call', text: '河馬說，來我的嘴裡！' },
      { id: 'in', ask: '＿在河馬的嘴裡了！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog-jump', text: '蛙在嘴裡跳來跳去！' },
        { char: '燕', emoji: 'prop:swallow', text: '燕子在大牙上玩！' },
        { char: '豹', emoji: 'prop:leopard-wet', text: '豹太大了！屁屁在外面！' },
      ] },
      { id: 'full', text: '雨不下了。大家在嘴裡睡了！' },
      { id: 'sneeze', text: '河馬一噴，大家都飛起來了！' },
      { id: 'land', ask: '大家飛到＿上了！', options: [
        { char: '頭', emoji: 'hero:hippo/balance', text: '是頭！大家在河馬的頭上！', ok: true },
        { char: '車', emoji: 'prop:car-blue', text: '是車！河馬一坐，車變矮了！', ok: true },
        { char: '山', emoji: 'prop:mountain', text: '是山！大家回到河馬的嘴裡了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-11：河馬（hero:hippo）的第二本。招牌是很重＋愛泡水＋嘴巴噴水（C 表 cannonball、soak、spout、float）。
    // 河邊：左邊是草地河岸（中間一攤黑泥巴），右邊一大段河。河馬一身泥巴用 tint 染成黑咖啡色（一滾黑一層）。
    // 河馬在土裡玩，好開心！：他走過來看到一攤泥巴，一屁股坐進去，仰躺著滾來滾去，泥巴亂飛，越滾越黑。
    // 河馬黑黑的！他要洗一洗。：小青蛙跳過來，看到一隻黑黑的怪東西嚇得跳起來逃走；他低頭一看，自己黑黑的，揉鼻子、甩一甩都沒用，托著下巴想去哪裡洗（W1）。
    // 跳到＿裡洗一洗（有目標；bigstep 用過「大腳去＿裡洗一洗」，這裡換成他的招牌「跳」）：
    //   河（縮成一顆球跳進河裡：他太重了，整條河的水都被擠上天，河底只剩坐在泥巴上的他；河掉回來，他泡在水裡只露頭，
    //     黑黑的泥巴在水面化開一圈，乾乾淨淨地浮起來仰躺漂著）、
    //   茶（天上掉下一個好大的茶碗：他跳進去一坐，茶被他擠得噴出來，好舒服——熱氣越冒越多，整隻燙紅了，跳出來捧著屁股亂跳；
    //     茶碗被他坐翻滾走，他還是黑的）、
    //   沙（一大堆沙冒出來：他縮成球撲進去，沙堆被他坐扁，他在沙裡搓呀搓，變成一隻黃黃的沙河馬；想噴水沖掉，嘴巴噴出來的也是沙，
    //     淋了自己一頭；甩一甩，沙飛光了，還是黑的）。
    // 河馬不黑了！他用嘴噴水，好好玩！：他翻身站在河裡，乾乾淨淨；吸一口水，從嘴巴噴出一道噴泉，一次比一次高，淋了自己一頭（W2）。
    // ＿也要洗一洗（都可以，三個結局各一張貼紙）：
    //   豹（小豹跑來亮相，河馬一噴，豹濕答答——豹怕水，一跳跳到河馬的頭上；河馬再噴，噴泉把豹頂上天，豹反而玩得好開心）、
    //   爸（爸爸走來，被噴得一身水，嚇一跳；他秀秀肌肉，也縮成一顆球跳進河裡——水花把河馬彈上天，兩個一起在河裡笑）、
    //   天（天上飄來一朵黑黑的烏雲，河馬往天上噴，烏雲被洗成白白的、笑了；白雲滴下雨來給河馬沖，天上出了一道彩虹）。
    // 「澡、泥、髒、進、身、濕、亮、點、燙、彩」都不在字庫：說「洗一洗」「在土裡玩」「黑黑的」「好熱」「變紅了」「天上」。
    // 茶跟 bigstep 的茶（腳燙到跳上天）不一樣的地方：他太重，一坐茶就噴出來；整隻慢慢燙紅（變紅了），捧著屁股跳出來。
    // 第二題沒用「噴到＿上」：「噴到牛上」「噴到豹上」不像一句話；改成跟第一題同一個「洗一洗」，三個字填進去都通。
    // 牛（rivercross 已經演過牛噴水回去）、燈（沒有臉，不能一起笑）、星（白天沒有星星）沒選。
    id: 'hippobath', title: '河馬洗一洗', hero: 'hippo', emoji: 'hero:hippo/soak',
    pages: [
      { id: 'mud', text: '河馬在土裡玩，好開心！' },
      { id: 'black', text: '河馬黑黑的！他要洗一洗。' },
      { id: 'wash', ask: '跳到＿裡洗一洗！', options: [
        { char: '河', emoji: 'hero:hippo/float', text: '是河！河馬一跳，河水都飛上天了！', ok: true },
        { char: '茶', emoji: 'prop:tea-bowl', text: '是茶！茶好熱，河馬變紅了！' },
        { char: '沙', emoji: 'prop:sand-pile', text: '是沙！沙裡沒有水，河馬變黃了！' },
      ] },
      { id: 'clean', text: '河馬不黑了！他用嘴噴水，好好玩！' },
      { id: 'who', ask: '＿也要洗一洗！', options: [
        { char: '豹', emoji: 'prop:leopard-wet', text: '是豹！豹怕水，跳到河馬的頭上了！', ok: true },
        { char: '爸', emoji: 'hero:eric/jump', text: '是爸爸！爸爸也跳到河裡了！', ok: true },
        { char: '天', emoji: 'prop:cloud-happy', text: '是天！黑黑的雲變白了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-11：河馬（hero:hippo）的第三本。招牌是很重：一坐下，木板那一頭就翹到天上。
    // 公園的草地上，一塊長長的木板（props-54 log 拉長壓扁）架在一顆石頭（props-3 rock）上，就是會上上下下的木板（「蹺」「翹」不在字庫）。
    // 這本另外生了一張河馬的 H 表「坐著玩」（沒有衝擊線的坐姿、被拋上天的 fly、屁股朝下掉的 drop，見 assets/hero-sheets/README.md）。
    // 他想玩，一坐上去「碰！」他那一頭貼在地上，另一頭翹在半空下不來（用力蹬兩下也沒用）——要找一個一樣重的坐另一頭：
    // 選象（正確）：大象從右邊跳上翹起來的那一頭，彈起來用力一坐，碰！河馬被彈上半空轉一圈、落回座位，兩個一上一下玩起來；
    // 選蝶：蝴蝶停在那一頭，河馬蹬兩下她只晃一晃，太輕了，她在上面睡著了（鏡頭推近那一頭）；河馬喘氣、圈嘴大叫才把她叫醒飛走，河馬托著臉嘟嘴；
    // 選蟲：小毛蟲爬上那一頭跳跳跳，木板一動也不動，最後一大跳滑倒、順著木板溜下來撞到河馬肚子、彈到他頭上，揮揮手爬走了。
    // 玩到一半大象用力一坐，河馬飛上天：鏡頭跟著他往上，穿過雲，越飛越小，叮一聲不見了（大象嚇一跳叫他）。第二題三個都對，結局都靠他很重：
    // 雲：落在雲上，把雲坐扁、一路壓到地上，雲一彈把他彈回木板，碰！大象那一頭翹起來，雲飄回天上笑；
    // 山：坐在山尖上，山尖被坐掉、飛出去戴在大象頭上，再坐一下山又矮一截；
    // 車：坐在車頂，車被坐扁又彈回來，一扁一彈也上上下下，第三下把他彈回木板：碰！大象被翹上去。每個結局最後河馬和大象一起笑。
    id: 'hipposeesaw', title: '河馬玩木板', hero: 'hippo', emoji: 'hero:hippo/ride',
    pages: [
      { id: 'want', text: '河馬想玩木板，上上下下！' },
      { id: 'sit', text: '河馬一坐，那一頭下不來了！' },
      { id: 'who', ask: '＿坐那一頭！', options: [
        { char: '象', emoji: 'prop:elephant-laugh', text: '是象！大象一坐，河馬飛起來了！', ok: true },
        { char: '蝶', emoji: 'prop:butterfly-side', text: '是蝶！蝶太小了，在上面睡了！' },
        { char: '蟲', emoji: 'prop:caterpillar-wave', text: '是蟲！小蟲跳跳跳，沒有用！' },
      ] },
      { id: 'play', text: '河馬和大象玩，上上下下！' },
      { id: 'fly', text: '大象用力一坐，河馬飛上天了！' },
      { id: 'land', ask: '河馬飛到＿上了！', options: [
        { char: '雲', emoji: 'prop:cloud-puff', text: '是雲！雲和河馬一起下來了！', ok: true },
        { char: '山', emoji: 'prop:mountain', text: '是山！河馬一坐，山尖不見了！', ok: true },
        { char: '車', emoji: 'prop:car-blue', text: '是車！車也上上下下了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-11：熊貓（hero:sleepanda）的第一本。招牌是在哪裡都睡得著：一睡就縮成一顆黑白球滾走；鼻涕泡泡；聞到竹子就醒。
    // 熊貓在山上，好想睡。：一座開滿花的綠色小山（props-36 mountain-flower 放大當山頂），他走著走著打哈欠，站著睡著、鼻涕泡泡一點一點變大，
    //   被自己的頭一點嚇醒，走兩步又睡著。
    // 他一睡，就變球下山了！：泡泡啵一聲破掉，他縮成一顆黑白球，順著山坡咕嚕咕嚕滾下去（W1）。
    // ＿快跑（全部都要）：鏡頭跟著球走（球在畫面上原地轉，草叢、花、石頭一直往後退），前面冒出一隻動物，看到球衝過來要逃：
    //   牛（低頭吃草的牛嚇一跳轉身跑，球從後面把牠鏟上來，牛只好在滾動的球上面一直跑，像馬戲團踩球；腳一滑翻到後面去）、
    //   龜（轉身逃，可是好慢好慢、滿頭汗；乾脆縮進殼裡，被球一撞，殼也一路滾起來，兩顆球一起滾，殼滾到前面去了）、
    //   蛇（轉身想逃，沒有腳，扭來扭去還在原地；被球一撞飛上天，轉呀轉，掉下來打成一個蝴蝶結、頭暈）。
    //   熊貓一直在睡（zzz），每一段都回到同一個樣子（W1：球在畫面左邊滾）。
    // 到山下了，熊貓不起來！：地變平了，球越滾越慢、晃一晃停住，攤開來仰躺打呼；鼻涕泡泡一下比一下大（W2）。
    // 用＿叫他起來（有目標）：
    //   竹（地上冒出一根竹子，香味飄到他的鼻子：聞一聞、再聞一聞，眼睛變星星撲上去，抱著竹子啃——起來了）、
    //   燈（一盞燈啵一聲出現、照著他的臉：他坐起來揉眼睛，燈好開心；他一掌打過去，燈倒了、黑了；燈爬起來再照，他睡著又一掌，燈飛出畫面）、
    //   糖（一顆糖飄到他嘴邊：他閉著眼睛坐起來，一口吃掉、嚼呀嚼，頭上冒出夢——夢裡也在吃糖；伸手還要，又倒回去睡）。
    // 牛，龜，蛇都下山了！大家一起笑！：他抱著竹子啃，後面牛跑下來、龜殼滾下來、蛇像輪子一樣滾下來，在他身邊停住，大家一起笑。
    // 「滾、醒、著、撞、圈、結、停、泡、破、翻、身、照、亮、朋、友、住、跟」都不在字庫：說「變球下山」「叫他起來」「沒有腳」「飛上天」「燈黑了」。
    // 「還」是多音字：說「熊貓不起來」。第一題的問句避開「叫＿來」「＿來了」，用他（讀的人）對動物喊的「＿快跑！」。
    // 選項的字：牛、龜、蛇、竹、燈、糖（監督者給的，都看過、都答錯過）。
    id: 'pandaroll', title: '熊貓球下山', hero: 'sleepanda', emoji: 'hero:sleepanda/ball',
    pages: [
      { id: 'sleepy', text: '熊貓在山上，好想睡。' },
      { id: 'ball', text: '他一睡，就變球下山了！' },
      { id: 'run', ask: '＿快跑！', all: true, options: [
        { char: '牛', emoji: 'prop:cow', text: '牛在熊貓的上面跑！' },
        { char: '龜', emoji: 'prop:turtle-shell', text: '龜跑不快，也變一個球！' },
        { char: '蛇', emoji: 'prop:snake-knot', text: '蛇沒有腳！蛇飛上天了！' },
      ] },
      { id: 'stop', text: '到山下了，熊貓不起來！' },
      { id: 'wake', ask: '用＿叫他起來！', options: [
        { char: '竹', emoji: 'hero:sleepanda/munch', text: '是竹！熊貓聞一聞，起來了！', ok: true },
        { char: '燈', emoji: 'prop:lamp', text: '是燈！熊貓一打，燈黑了！' },
        { char: '糖', emoji: '🍬', text: '是糖！熊貓在夢裡吃糖！' },
      ] },
      { id: 'friends', text: '牛，龜，蛇都下山了！大家一起笑！' },
    ],
  },
  {
    // 2026-12-11：熊貓（hero:sleepanda）的第二本。反轉梗：在哪裡都睡得著的熊貓，晚上偏偏睡不了（白天睡太多了）。
    // 熊貓好愛睡，吃飯也能睡！：大白天，他走著走著站著睡著（鼻涕泡泡），啵一聲醒來，坐下來吃一碗飯，吃到一半往後一倒就睡了。
    // 晚上了，熊貓想睡，可是睡不了！：天黑了、月公公（props-31 moon-sleep）戴著睡帽睡著了；他抱著枕頭閉上眼睛……眼睛啵一聲張開，
    //   翻過來、翻過去，最後趴在枕頭上瞪大眼睛（W1）。
    // ＿叫熊貓快睡（全部都要）：每一個都先幫到一點點（他閉上眼睛），再越幫越清醒，最後回到 W1：
    //   蛙（青蛙唱歌哄他，越唱越大聲，大到月公公都嚇醒了）、
    //   媽（媽媽拍拍他的背，一下比一下用力，最後一拍把他拍飛上天）、
    //   爸（爸爸拿書唸給他聽，自己先打哈欠、倒在地上打呼，書蓋在臉上；呼聲把熊貓的頭吹得一顛一顛）。
    // 大家都想睡了，熊貓的眼好大！：蛙、媽媽、爸爸一起回來，打哈欠、坐在地上想睡；只有熊貓瞪著大眼睛（W2）。
    // 熊貓抱＿睡（有目標）：
    //   竹（地上冒出一根竹子，香味飄到他的鼻子，他抱著竹子聞一聞，眼睛慢慢閉上，抱著竹子倒下去就睡了）——
    //     第一本是「聞到竹子就醒」，這本反過來「抱著竹子就睡」；
    //   雲（一朵軟軟的白雲飄下來給他抱，他抱著快睡了，抱太用力，雲哭了，在他頭上下雨，淋得一身水）、
    //   魚（他抱著一條魚，魚滑溜溜的一直扭，一跳跳出來，嘟嘴親在他臉上，他嚇得瞪大眼睛）。
    // 熊貓睡了！蛙，媽媽，爸爸也睡了！：他抱著竹子打呼，大家看他睡了，一個一個倒下去睡在他旁邊，跟月公公一起打呼。
    // 「著、幫、陪、睛、先、床、亮、香、吵、歌、醒、哪」都不在字庫：說「睡不了」「叫熊貓快睡」「眼好大」「聞一聞」。
    // 問句避開「叫＿來」「＿來了」，用「＿叫熊貓快睡！」（蛙、媽、爸填進去都是一句話）。
    // 選項的字：蛙、媽、爸（他答錯過）、竹、雲、魚（都看過）。第一本用過的滾下山、燈、糖、竹子聞醒都沒有再用。
    id: 'pandasleep', title: '熊貓睡不了', hero: 'sleepanda', emoji: 'hero:sleepanda/flat',
    pages: [
      { id: 'nap', text: '熊貓好愛睡，吃飯也能睡！' },
      { id: 'night', text: '晚上了，熊貓想睡，可是睡不了！' },
      { id: 'help', ask: '＿叫熊貓快睡！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog-wink', text: '是蛙！蛙一唱，月公公也起來了！' },
        { char: '媽', emoji: 'prop:kiss-mark', text: '是媽媽！媽媽拍一拍，熊貓飛起來了！' },
        { char: '爸', emoji: 'prop:book-tent', text: '是爸爸！熊貓沒睡，爸爸睡了！' },
      ] },
      { id: 'tired', text: '大家都想睡了，熊貓的眼好大！' },
      { id: 'hug', ask: '熊貓抱＿睡！', options: [
        { char: '竹', emoji: 'prop:bamboo', text: '是竹！熊貓聞一聞，一下就睡了！', ok: true },
        { char: '雲', emoji: 'prop:cloud-cry', text: '是雲！雲在熊貓的頭上下雨了！' },
        { char: '魚', emoji: 'prop:fish-pucker', text: '是魚！魚一跳，親到熊貓的臉！' },
      ] },
      { id: 'end', text: '熊貓睡了！蛙，媽媽，爸爸也睡了！' },
    ],
  },
  {
    // 2026-12-11：熊貓（hero:sleepanda）的第三本。招牌是一睡就縮成一顆黑白球——這本大家把睡著的他當成球玩了一整天。
    // 大家在玩球，熊貓在看。：草地上小豹（props-35／49）、大象（props-13／52）、蜜蜂（props-6／46）傳一顆足球（⚽），
    //   球從他頭上飛過來飛過去，他的頭跟著轉來轉去，越看越想睡，打一個大哈欠。
    // 熊貓睡了，變一個球！：站著睡著、鼻涕泡泡越吹越大，啵！縮成一顆黑白球（大家還在玩，沒看到）。
    // 球飛走了！這裡有一個球！：大象用力一丟，足球飛出畫面不見了；大家抬頭等、左看右看，蜜蜂看到他：「這裡有一個球！」（W1）
    // 給＿玩一下（全部都要）：每一個玩法不一樣，熊貓球越飛越遠、越飛越高，他一直在睡（zzz），最後都滾回大家中間（W1）：
    //   豹（舉起來往右一丟，自己跑得比球快、跑過去接；再往左丟、再跑去接，越來越快；最後跑太快、等在下面，球掉下來把他壓扁）、
    //   象（用鼻子一甩把他丟上天，掉在雲上睡了一下；雲一歪，他掉下來，大象慌張地左跑右跑去接，砸在大象的頭上，順著鼻子溜下來）、
    //   蜂（用頭頂，頂不動、自己撞暈；轉過來用屁屁的針一戳，熊貓球像彈珠一樣跳來跳去：撞大象的頭、撞小豹的頭、彈地，大家抱頭躲）。
    // 這個球會睡！是熊貓！：大家又要玩，球打一個大呼、吹出鼻涕泡泡，泡泡在湊過來看的蜜蜂臉上啵一聲破掉，大家嚇一跳（W2）。
    // 球在＿裡（有目標，大家幫他找真的球）：
    //   花（正確：右邊冒出一叢花，蜜蜂鑽進去，花叢一直晃，蜜蜂抱著足球飛出來、累得滿頭汗，丟給小豹）、
    //   河（左邊冒出一條河，小豹撲通跳下去，抱著一顆綠綠圓圓的東西上來，是青蛙！青蛙跳到他頭上，他濕答答地發抖）、
    //   田（右邊冒出一塊田，大象用鼻子挖呀挖、用力拔，拔出來的是一隻正在啃紅蘿蔔的兔子，兔子跳走了）。
    // 熊貓起來了，不知道大家笑什麼！：大家一歡呼，球攤開來，他坐起來揉眼睛（❓），大家笑翻；他也跟著笑，
    //   小豹把足球丟給他，他抱著球打哈欠——又縮成一顆球，地上兩顆球，大家分不出哪顆是哪顆。
    // 「踢、著、成、找、怎、撞、遠、醒、揉、翻、掀、出、朋、友、兩、顆、哪、滾、拿、又、像、當、換、自、己、叮、旁」都不在字庫：
    //   說「給＿玩一下」「跑過去接」「用屁屁一打」「跳來跳去」「沒有球」「不知道大家笑什麼」。問句避開「叫＿來」「＿來了」「＿來玩球」。
    // 選項的字：豹（答錯過）、象、蜂、花、河、田（都看過）。前兩本用過的滾下山撞人、燈、糖、竹子、蛙唱歌、媽媽拍飛、爸爸睡著、雲下雨、魚親臉、碗蓋肚子都沒有再用。
    id: 'pandaball', title: '熊貓不是球', hero: 'sleepanda', emoji: '⚽',
    pages: [
      { id: 'play', text: '大家在玩球，熊貓在看。' },
      { id: 'ball', text: '熊貓睡了，變一個球！' },
      { id: 'lost', text: '球飛走了！這裡有一個球！' },
      { id: 'toss', ask: '給＿玩一下！', all: true, options: [
        { char: '豹', emoji: 'prop:leopard-lift', text: '豹一丟，就跑過去接！' },
        { char: '象', emoji: 'prop:elephant-dance', text: '象把熊貓丟到雲上了！' },
        { char: '蜂', emoji: 'prop:bee-sting', text: '蜂用屁屁一打，熊貓跳來跳去！' },
      ] },
      { id: 'snore', text: '這個球會睡！是熊貓！' },
      { id: 'find', ask: '球在＿裡！', options: [
        { char: '花', emoji: 'prop:bee-carry', text: '是花！真的球在花裡！', ok: true },
        { char: '河', emoji: 'prop:frog', text: '是河！河裡沒有球，是蛙！' },
        { char: '田', emoji: 'prop:rabbit-chomp', text: '是田！田裡沒有球，是兔！' },
      ] },
      { id: 'end', text: '熊貓起來了，不知道大家笑什麼！' },
    ],
  },
  {
    id: 'frogwake', title: '雷蛙叫早', hero: 'boomfrog', emoji: '⏰',
    pages: [
      { id: 'morning', text: '早上了，熊貓在睡。' },
      { id: 'call', text: '雷蛙大叫，打雷了！' },
      { id: 'try', ask: '用＿叫他！', all: true, options: [
        { char: '球', emoji: '⚽', text: '球跳三下，他也跳三下！' },
        { char: '蜂', emoji: 'prop:bee', text: '蜂飛到頭上，也睡了！' },
        { char: '冰', emoji: 'prop:ice', text: '冰冰的！他抱起來睡！' },
      ] },
      { id: 'nose', text: '熊貓沒起來，鼻子起來了！' },
      { id: 'food', ask: '他聞到＿了！', options: [
        { char: '竹', emoji: 'prop:bamboo-clump', text: '竹子！熊貓跳起來吃！', ok: true },
        { char: '茶', emoji: 'prop:tea', text: '是茶！他坐起來喝，再睡！', ok: true },
        { char: '屁', emoji: 'prop:fart-cloud', text: '是屁！熊貓跑了，雷蛙也跑了！', ok: true },
      ] },
    ],
  },
  {
    id: 'frograin', title: '雷蛙下什麼雨', hero: 'boomfrog', emoji: '🌧️',
    pages: [
      { id: 'dry', text: '小花好熱，想喝水。' },
      { id: 'cloud', text: '雷蛙叫來小雲。' },
      { id: 'taste', ask: '給雲吃＿的！', options: [
        { char: '酸', emoji: 'prop:lemon', text: '太酸了，雲變好小！' },
        { char: '辣', emoji: 'prop:chili', text: '太辣了，下火雨了！' },
        { char: '苦', emoji: 'prop:bokchoy', text: '好苦！雲哭了，下雨了！', ok: true },
      ] },
      { id: 'grow', text: '小花喝了水，變大花了！' },
      { id: 'gift', ask: '花裡有小＿！', options: [
        { char: '蛙', emoji: 'prop:frog', text: '小蛙一叫，雷蛙跳上天！', ok: true },
        { char: '魚', emoji: 'prop:fish', text: '小魚在天上游！', ok: true },
        { char: '豬', emoji: 'prop:pig-red', text: '小豬一坐，花變小了！', ok: true },
      ] },
    ],
  },
  {
    id: 'shellstar', title: '鐵甲龜接星星', hero: 'ironturtle', emoji: '⭐',
    pages: [
      { id: 'sky', text: '星星好高，誰能摸到？' },
      { id: 'hide', text: '鐵甲龜說，跳到我的甲上！' },
      { id: 'jump', ask: '小＿來跳！', options: [
        { char: '象', emoji: 'prop:elephant', text: '小象沒飛，鐵甲龜飛了！' },
        { char: '蛇', emoji: 'prop:snake-flower', text: '小蛇變一個球！' },
        { char: '兔', emoji: 'prop:rabbit', text: '小兔跳上去，拍到星星了！', ok: true },
      ] },
      { id: 'fall', text: '星星落下來了！' },
      { id: 'catch', ask: '用＿來接！', options: [
        { char: '頭', emoji: 'hero:ironturtle/dizzy', text: '頭上一個星星，眼前三個！', ok: true },
        { char: '傘', emoji: '☂️', text: '傘一開，星星飛回天上了！', ok: true },
        { char: '嘴', emoji: 'hero:ironturtle/eat', text: '一口吃下去，肚子有光了！', ok: true },
      ] },
    ],
  },
  {
    id: 'shellrace', title: '鐵甲龜跑最前面', hero: 'ironturtle', emoji: '🏁',
    pages: [
      { id: 'race', text: '豹跑好快，鐵甲龜好慢！' },
      { id: 'ride', ask: '鐵甲龜腳下有＿！', options: [
        { char: '瓜', emoji: 'prop:watermelon', text: '瓜跑了，鐵甲龜在後面跑！' },
        { char: '蛋', emoji: 'prop:egg-chick', text: '蛋開了，小鳥跑最前面！' },
        { char: '球', emoji: '⚽', text: '腳一推，球和龜一起飛！', ok: true },
      ] },
      { id: 'win', text: '鐵甲龜在最前面！太快了！' },
      { id: 'stop', text: '誰能拉他？' },
      { id: 'help', ask: '＿來了！', options: [
        { char: '蟹', emoji: 'prop:crab-pinch', text: '蟹一拉球，龜飛走了！', ok: true },
        { char: '豹', emoji: 'prop:leopard-run', text: '豹跳上來，一起跑到最前面！', ok: true },
        { char: '蛙', emoji: '⚡', text: '雷蛙一叫，龜就回頭跑！', ok: true },
      ] },
    ],
  },
  {
    id: 'dadnap', title: '雷蛙叫爸爸起來', hero: 'boomfrog', emoji: '💤',
    pages: [
      { id: 'nap', text: '太陽起來了，爸爸沒起來。' },
      { id: 'call', text: '雷蛙一叫，爸爸跳起來！' },
      { id: 'trick', ask: '爸爸一面睡，一面＿！', all: true, options: [
        { char: '吃', emoji: 'prop:dumpling-bite', text: '爸爸吃一個餃子，再睡！' },
        { char: '跑', emoji: 'hero:eric/dash', text: '爸爸跑了，夢也跑了！' },
        { char: '笑', emoji: '😂', text: '爸爸一笑，雷蛙也笑了！' },
      ] },
      { id: 'tired', text: '雷蛙好累，爸爸起來了！' },
      { id: 'turn', ask: '雷蛙也想＿！', options: [
        { char: '睡', emoji: 'hero:boomfrog/sleep', text: '雷蛙睡了，夢裡在打雷！', ok: true },
        { char: '叫', emoji: '⚡', text: '雷蛙一叫，爸爸飛上天！', ok: true },
        { char: '跳', emoji: 'hero:boomfrog/ready', text: '雷蛙跳到爸爸頭上睡！', ok: true },
      ] },
    ],
  },
  {
    id: 'goatride', title: '山羊爬上鐵甲龜', hero: 'climbgoat', emoji: 'prop:turtle',
    pages: [
      { id: 'hill', text: '山羊想爬小山。' },
      { id: 'up', text: '小山有頭！是鐵甲龜！' },
      { id: 'ride', ask: '鐵甲龜，好＿！', all: true, options: [
        { char: '快', emoji: 'hero:climbgoat/surprised', text: '太快了，山羊在後面！' },
        { char: '慢', emoji: 'prop:caterpillar', text: '好慢，蟲都爬到前面了！' },
        { char: '高', emoji: 'prop:cloud-snack', text: '好高，山羊頭上有雲！' },
      ] },
      { id: 'ready', text: '山羊說，我也會！' },
      { id: 'show', ask: '山羊會＿！', options: [
        { char: '飛', emoji: 'hero:climbgoat/show', text: '山羊飛上天，鐵甲龜也飛了！', ok: true },
        { char: '爬', emoji: 'hero:climbgoat/climb', text: '山羊爬上去，頭下腳上！', ok: true },
        { char: '丟', emoji: '⚽', text: '山羊丟球，球把山羊打飛了！', ok: true },
      ] },
    ],
  },
  {
    id: 'mooncake', title: '小豬的月餅跑了', hero: 'pig', emoji: '🥮',
    pages: [
      { id: 'moon', text: '月上山頭，小豬餓了。' },
      { id: 'plate', text: '桌上有一個大月餅。' },
      { id: 'toes', text: '小豬一開口，月餅就有了腳！' },
      { id: 'chase', ask: '小豬也會＿！', all: true, options: [
        { char: '跑', emoji: '👟', hint: '跑，足字旁！', text: '月餅跑，小豬跑，桌子也跑了！' },
        { char: '跳', emoji: '🦘', hint: '跳，也有足字旁！', text: '月餅跳，小豬跳，頭上多了個包！' },
      ] },
      { id: 'bank', text: '到了河口，月餅不走了。' },
      { id: 'eyes', text: '月餅在哭！誰在裡面？' },
      { id: 'hello', text: '我不是月餅！我是小龜！' },
      { id: 'home', text: '媽媽在那頭，河裡沒有水了。' },
      { id: 'bed', ask: '河裡有了＿！', options: [
        { char: '沙', emoji: '🏖️', hint: '沙，左邊三點水！', text: '沙子太多了，只看見小豬的鼻子！' },
        { char: '冰', emoji: '🧊', hint: '冰，左邊兩點水！', text: '冰上好玩，回不了家啦！' },
        { char: '水', emoji: '💧', hint: '水，整個字一起來！', text: '有水了！小龜游好快！', ok: true },
      ] },
      { id: 'spout', text: '水一噴，小龜飛上天了！' },
      { id: 'bean', text: '小豬不會飛。他吃了一大口豆子。' },
      { id: 'rocket', text: '好大一個屁！小豬也上天了！' },
      { id: 'fall', text: '小龜叫了，小豬快接我！' },
      { id: 'sky', ask: '天上來了＿！', options: [
        { char: '雷', emoji: '⚡', hint: '雷，雨字頭，下面田！', text: '一打雷，小豬的頭髮都起來了！' },
        { char: '雪', emoji: '⛄', hint: '雪，也有雨字頭！', text: '小豬變雪人，小龜也變雪人！' },
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭來幫忙！', text: '雲來了！小豬接到小龜了！', ok: true },
      ] },
      { id: 'down', text: '他們坐在雲上，慢慢下來。' },
      { id: 'together', text: '媽媽抱小龜，小龜抱小豬。' },
      { id: 'gift', text: '龜媽媽給小豬一個大月餅。' },
      { id: 'listen', text: '小豬聽了聽。裡面是誰？' },
      { id: 'inside', ask: '月餅裡有＿！', options: [
        { char: '豆', emoji: '🫘', hint: '豆，整個字跳出來！', text: '是豆子！一個屁，月餅上天了！', ok: true },
        { char: '糖', emoji: '🍬', hint: '糖，左邊米字旁！', text: '糖在鼻子上！小豬變糖人了！', ok: true },
        { char: '蛋', emoji: '🥚', hint: '蛋，下面藏著虫！', text: '蛋開了！小龜寶寶叫小豬媽媽！', ok: true },
      ] },
    ],
  },
  {
    id: 'bunthief', reelCover: true, title: '餃子裡的小偷', hero: 'mouse', emoji: '🥟',
    pages: [
      { id: 'table', text: '桌上一個餃子，桌下一隻小老鼠。' },
      { id: 'peek', text: '貓來了！大大的眼在看我！' },
      { id: 'wrap', ask: '小老鼠用什麼包？用＿！', all: true, options: [
        { char: '葉', emoji: '🍃', hint: '葉，草字頭！', text: '葉子包好，耳在外面！' },
        { char: '菜', emoji: 'prop:bokchoy', hint: '菜，也有草字頭！', text: '菜包好，屁屁在外面！' },
      ] },
      { id: 'dough', text: '有了！白白的麵皮，包好！' },
      { id: 'count', text: '貓看了看，一，二。多了一個餃子？' },
      { id: 'sniff', ask: '貓用＿來探一探。', options: [
        { char: '腳', emoji: '🦶', hint: '腳，左邊月！', text: '腳一摸，餃子也有腳！' },
        { char: '鼻', emoji: '🐽', hint: '鼻，上面自！', text: '鼻子一聞，好大一個屁！', ok: true },
      ] },
      { id: 'blast', text: '貓飛上天，桌上只有一個餃子。' },
      { id: 'bite', text: '小老鼠吃了一口。我的牙！' },
      { id: 'crack', ask: '餃子裡有＿！', options: [
        { char: '石', emoji: 'prop:rock', hint: '石，下面口！', text: '石頭？小老鼠的牙在跳！' },
        { char: '牙', emoji: '🦷', hint: '牙，一起跳！', text: '牙！餃子也想吃小老鼠！', ok: true },
      ] },
      { id: 'reveal', text: '尖尖的耳，一個大嘴。是小貓！' },
      { id: 'hungry', text: '我也好餓！我也來偷吃！' },
      { id: 'share', text: '大貓回來了。小偷們，一起包！' },
      { id: 'filling', ask: '今天包＿！', options: [
        { char: '蝦', emoji: 'prop:shrimp', hint: '蝦，左邊虫！', text: '蝦餃一跳，三個嘴都沒接到！', ok: true },
        { char: '糖', emoji: '🍬', hint: '糖，米字旁！', text: '糖餃好甜！三個嘴都打不開！', ok: true },
        { char: '豆', emoji: '🫘', hint: '豆，一起飛！', text: '豆餃一個屁！大家都上天了！', ok: true },
      ] },
    ],
  },
  {
    id: 'eggsong', reelCover: true, title: '雷蛙不要叫', hero: 'thunder', emoji: '🪺',
    pages: [
      { id: 'pond', text: '晚上，河口有一個小小的蛋。' },
      { id: 'hush', text: '蛋在睡。雷蛙，今天不要叫！' },
      { id: 'quiet', ask: '雷蛙想偷偷＿。', all: true, options: [
        { char: '笑', emoji: '😆', hint: '笑，竹字頭！', text: '嘴沒有笑，肚子在笑！' },
        { char: '叫', emoji: '📣', hint: '叫，口字旁！', text: '叫了一下，星星都跳起來！' },
      ] },
      { id: 'shake', text: '蛋跳一下，雷蛙跳一下。再來！' },
      { id: 'storm', text: '天上也想打雷了！' },
      { id: 'pillow', ask: '給蛋一個＿。', options: [
        { char: '冰', emoji: '🧊', hint: '冰，兩點水！', text: '冰好冷！蛋有了小冰腳！' },
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭！', text: '雲白白，蛋在雲上睡。', ok: true },
      ] },
      { id: 'swallow', text: '雷蛙一大口，把雷吃了！' },
      { id: 'belly', text: '肚子一閃，屁屁也一閃。' },
      { id: 'hold', ask: '快用手＿一下！', options: [
        { char: '打', emoji: '🥁', hint: '打，提手旁！', text: '打一下，肚子叫三下！' },
        { char: '抱', emoji: '🤗', hint: '抱，提手旁！', text: '抱好肚子，雷不叫了。', ok: true },
      ] },
      { id: 'loud', text: '好大一個屁！不是我！' },
      { id: 'open', text: '蛋開了。小小的雷蛙說，是我啦！' },
      { id: 'sleep', text: '大雷蛙睡了。小雷蛙，不要叫！' },
      { id: 'lullaby', ask: '小雷蛙叫來了＿！', options: [
        { char: '雨', emoji: '🌧️', hint: '雨，四個點！', text: '雨下在嘴裡，大雷蛙睡了也會喝！', ok: true },
        { char: '雪', emoji: '❄️', hint: '雪，雨字頭！', text: '雪白白，爸爸的頭髮也白了！', ok: true },
        { char: '星', emoji: '⭐', hint: '星，上面日！', text: '星星來了，也在爸爸嘴裡睡！', ok: true },
      ] },
    ],
  },
  {
    id: 'noserun', reelCover: true, title: '小豬的鼻子有腳', hero: 'pig', emoji: '🐽',
    pages: [
      { id: 'garden', text: '早上，小豬想聞花。' },
      { id: 'sneeze', text: '鼻子一噴！小豬的鼻子飛了！' },
      { id: 'feet', text: '鼻子，不要走！你有腳？' },
      { id: 'race', ask: '鼻子會＿！', all: true, options: [
        { char: '跑', emoji: '👟', hint: '跑，足字旁！', text: '鼻子跑好快，小豬吃了一口土！' },
        { char: '跳', emoji: '🦘', hint: '跳，足字旁！', text: '鼻子跳上頭，小豬變牛！' },
      ] },
      { id: 'stop', text: '到了河口，鼻子不走了。' },
      { id: 'bait', ask: '給鼻子聞＿！', options: [
        { char: '辣', emoji: 'prop:chili', hint: '辣，右邊束！', text: '好辣！鼻子噴火了！' },
        { char: '花', emoji: '🌸', hint: '花，草字頭！', text: '鼻子對花說，你也想回家？', ok: true },
      ] },
      { id: 'lost', text: '小花在水上，媽媽在那頭。' },
      { id: 'boat', text: '鼻子跳下水，小花坐上去。' },
      { id: 'paddle', ask: '小豬快來＿！', options: [
        { char: '喝', emoji: '🥤', hint: '喝，口字旁！', text: '小豬喝了水，肚子變球！' },
        { char: '接', emoji: '👐', hint: '接，提手旁！', text: '接到了！小花回家了！', ok: true },
      ] },
      { id: 'kiss', text: '花媽媽親小花，小花親鼻子。' },
      { id: 'home', text: '鼻子，回到我的臉上來！' },
      { id: 'wrong', text: '不是那裡！那是我的屁屁！' },
      { id: 'new', ask: '鼻子在＿上！', options: [
        { char: '耳', emoji: '👂', hint: '耳，一起聽！', text: '耳上有鼻子，聽到花了！', ok: true },
        { char: '腳', emoji: '🦶', hint: '腳，左邊月！', text: '腳上有鼻子！誰的腳好酸？', ok: true },
        { char: '頭', emoji: '🐷', hint: '頭，右邊頁！', text: '頭上有鼻子，鼻子上有小豬！', ok: true },
      ] },
    ],
  },
  {
    id: 'lionhair', reelCover: true, title: '獅子的頭髮飛了', hero: 'bigfoot', emoji: 'prop:lion',
    pages: [
      { id: 'proud', text: '獅子最愛他的頭髮，好大好美！' },
      { id: 'sneeze', text: '鼻子一噴，頭髮飛到天上去了！' },
      { id: 'cat', text: '沒有頭髮，老鼠笑他是大貓！' },
      { id: 'fake', ask: '＿爬上獅子的頭！', all: true, options: [
        { char: '蛇', emoji: '🐍', hint: '蛇，虫字旁！', text: '蛇頭髮打他的臉，好怕！' },
        { char: '蜂', emoji: 'prop:bee', hint: '蜂，虫字旁！', text: '蜂頭髮！他的頭變大，飛起來了！' },
      ] },
      { id: 'spot', text: '看！頭髮在樹上，好高！' },
      { id: 'lift', ask: '＿拉他飛上去！', options: [
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭！', text: '雲變雨了，獅子也下來了！' },
        { char: '燕', emoji: 'prop:swallow', hint: '燕，下面四點！', text: '燕子拉一拉，他飛上去了！', ok: true },
      ] },
      { id: 'nest', text: '頭髮裡有什麼？小燕子！' },
      { id: 'give', text: '獅子說，頭髮給你們！' },
      { id: 'fall', ask: '獅子坐到＿裡！', options: [
        { char: '茶', emoji: '🍵', hint: '茶，草字頭！', text: '好熱！屁屁紅紅，跳上天！' },
        { char: '河', emoji: '🌊', hint: '河，三點水！', text: '河水好冷，魚坐在他頭上！', ok: true },
      ] },
      { id: 'shake', text: '獅子一跳，水都噴到老鼠臉上！' },
      { id: 'help', text: '老鼠說，我們給你新頭髮！' },
      { id: 'wait', text: '坐好，不要看！一，二，三！' },
      { id: 'new', ask: '獅子的新頭髮是＿！', options: [
        { char: '花', emoji: '🌻', hint: '花，草字頭！', text: '大花頭！蜂也來親他！', ok: true },
        { char: '糖', emoji: '🍭', hint: '糖，米字旁！', text: '糖頭髮！老鼠都來吃一口！', ok: true },
        { char: '雪', emoji: '❄️', hint: '雪，雨字頭！', text: '雪頭髮，他變老公公了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-15：楊捷睿和爸爸（hero:eric）的第三本，跟《爸爸包餃子》同一種味道：爸爸的身體不聽話，楊捷睿越幫越糟。
    // 肚子裡有＿（全部都要）：蛙、豹是他答錯過的字；雷是一拍肚子就打雷。第二題「爸爸，吃＿！」：蛋是他聽音題聽錯的字。
    //   蛋（在自己頭上敲蛋，敲第三下才開，蛋汁流下來）與瓜（大西瓜舉不動，倒下來把爸爸蓋在下面）下場完全不一樣。
    // 「飽、換、舌、追、自、己、被、壓、扁、嗝、拿、亮、停、倒、舉、雞」都不在字庫：說「不餓了」不說吃飽、「在瓜下面」不說被壓扁。
    // 這本只用現有的圖（爸爸、楊捷睿 A～F；props 的繪本、聲波、青蛙、小豹、烏雲、閃電、雞蛋、蛋汁、腫包、西瓜、一鍋飯、屁雲）
    id: 'dadbelly', title: '爸爸的肚子在叫', hero: 'yang', emoji: 'hero:eric/hungry',
    pages: [
      { id: 'read', text: '爸爸和楊捷睿在看書。' },
      { id: 'growl', text: '爸爸的肚子在叫！楊捷睿聽一聽。' },
      { id: 'who', ask: '肚子裡有＿！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog-jump', text: '是蛙！爸爸跳跳跳，吃了一隻蟲！' },
        { char: '豹', emoji: 'prop:leopard-dizzy', text: '是豹！爸爸跑好快，豹累到坐下了！' },
        { char: '雷', emoji: 'prop:bolt', text: '爸爸一拍肚子，雷打到屁屁！' },
      ] },
      { id: 'hungry', text: '都不是！爸爸是餓了。' },
      { id: 'feed', ask: '爸爸，吃＿！', options: [
        { char: '蛋', emoji: 'prop:egg-splat', text: '蛋在爸爸的頭上開了！' },
        { char: '瓜', emoji: 'prop:watermelon', text: '瓜太大了！爸爸在瓜下面！' },
        { char: '飯', emoji: 'prop:rice-pot', text: '好多飯！爸爸一口吃光了！', ok: true },
      ] },
      { id: 'toot', text: '肚子不叫了，屁屁叫了！' },
    ],
  },
  {
    // 2026-12-15：新方法第二本，整本用程式畫的關節動畫（src/story/films/GoatEat.tsx）。主角是爬山的山羊（戴紅毛帽、黃領巾和鈴）。
    // 困境：山羊把老鼠的帽子吞下去了。帽子在肚子裡 → 飛機翻過來到了喉嚨 → 笑到了嘴裡 → 最後吃一口把它推回老鼠頭上。
    // 吃了什麼，身體就變成什麼：苦（臉變綠、噴回花草）、辣（頭像水壺在叫）、飛機（變飛機翻一圈）、飛蟲（變蒼蠅撞樹）、
    //   蝶（肚子裡飛，笑到打滾）、球（整隻變球彈）、星（肚子發光飄起來）、冰（變冰塊）、電（看到骨頭、毛炸成一大團）。
    // 「出、吐、進、掉、停、站、巴、成、又、像」都不在字庫：說「帽子回來」不說吐出來、「到了嘴裡」不說嘴巴。
    // 辣的部件沿用別本已指定的筆畫（StoryReel 的 pieces）：右邊束。蟲是三個虫一起飛。
    id: 'goateat', reelCover: true, title: '山羊什麼都吃', hero: 'climbgoat', emoji: 'prop:goat',
    pages: [
      { id: 'eat', text: '山羊什麼都吃，花也吃！' },
      { id: 'hat', text: '老鼠的帽子，他也一口吃了！' },
      { id: 'cry', text: '帽子在肚子裡！老鼠哭了。' },
      { id: 'taste', ask: '山羊吃到＿的！', all: true, options: [
        { char: '苦', emoji: '🥒', hint: '苦，草字頭！', text: '好苦！他噴了花和草，沒有帽子！' },
        { char: '辣', emoji: 'prop:chili', hint: '辣，右邊束！', text: '好辣！山羊的頭在叫！' },
      ] },
      { id: 'idea', text: '頭在下面，帽子就回來了！' },
      { id: 'toss', text: '老鼠說，吃了這個，你就會飛！' },
      { id: 'fly', ask: '山羊吃了飛＿！', options: [
        { char: '機', emoji: '✈️', hint: '機，木字旁！', text: '他變飛機，頭在下面，帽子上來了！', ok: true },
        { char: '蟲', emoji: 'prop:fly', hint: '蟲，三個虫！', text: '飛蟲在肚子裡，山羊打到樹了！' },
      ] },
      { id: 'throat', text: '帽子卡在這裡，上不來！' },
      { id: 'tickle', text: '老鼠說，笑一笑，帽子就上來！' },
      { id: 'laugh', ask: '山羊一口吃了＿！', options: [
        { char: '蝶', emoji: 'prop:butterfly', hint: '蝶，虫字旁！', text: '蝶在肚子裡飛，山羊笑了！', ok: true },
        { char: '球', emoji: '⚽', hint: '球，左邊王！', text: '球在肚子裡，山羊跳跳跳！' },
      ] },
      { id: 'mouth', text: '帽子到了嘴裡，可是太大了！' },
      { id: 'pull', text: '拉不回來！老鼠說，再吃一口！' },
      { id: 'push', ask: '＿把帽子推上來！', options: [
        { char: '星', emoji: '⭐', hint: '星，上面日！', text: '帽子飛回來，上面都是星星！', ok: true },
        { char: '冰', emoji: '🧊', hint: '冰，兩點水！', text: '山羊變冰了！帽子回來，好冷！', ok: true },
        { char: '電', emoji: '⚡', hint: '電，雨字頭！', text: '山羊的毛變好大，帽子飛回來了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-15：「警犬和小偷」的續集（狗狗警長 hero:sheriff ＋ 貓小偷 hero:burglar，同一組人）。傍晚的街上，路邊一個銀色垃圾桶。
    // 小偷很會躲，警犬的鼻子很會找，可是小偷每次都是自己露餡。
    // 開場：警犬捧著一個大蛋糕流口水，小偷踮腳溜過來一把搶走，跑到垃圾桶邊掀開蓋子，把蛋糕丟進去藏好，摀嘴偷笑；警犬氣得跺腳吹哨子。
    // 警犬的鼻子聞到小偷了：警犬彎腰順著味道一路聞過去，小偷站在桶邊閉眼哼歌裝沒事；鼻子碰到他的肚子——警犬一指，小偷嚇到發抖。
    // 小偷說，變＿（全部都要；都是「砰」一團煙，變成那樣東西，可是露出小偷的頭和白襪子腳；警犬先被騙到，然後那樣東西自己的樣子讓他露餡）：
    //   木（變成一棵大樹，頭在樹葉中間、腳在樹下；警犬聞一聞，是樹嘛，忽然好急，夾著腿跳一跳、走到樹旁邊抬起一隻腳——
    //     大樹嚇到眼睛瞪大，踩著白襪子腳咻地跑掉；警犬抬著腳愣在那裡；小偷踮腳溜回來）、
    //   牛（變成一頭乳牛，牛臉換成小偷的臉；警犬好開心，捧一大把草餵牛：小偷只好咬一大口，嚼一嚼，臉變綠——好苦！
    //     草全噴到警犬臉上，砰一聲變回來，吐著舌頭直搖頭）、
    //   車（變成一台小藍車，頭從車窗探出來，車子站起來、底下是小偷的兩條腿；警犬跳上車頂一指「快開！」，車子靠兩隻腳拚命跑，
    //     越跑越慢、吐舌頭——咚！車子扁掉，小偷變回來趴在地上，警犬坐在他背上）。
    // 小偷在裡面！好黑：小偷一頭鑽進垃圾桶，蓋子砰地蓋上；警犬掀開一條縫往裡看——黑黑的，只看到兩顆眼睛眨一眨，蓋子又砰地蓋回來，
    //   嚇得他一屁股坐下；爬起來跺腳、敲敲蓋子，蓋子慢慢掀開（W2：小偷從蓋子底下露出眼睛偷看，警犬托著下巴想）。
    // 警犬說，看我的＿（有目標）：
    //   牙（幫倒忙：警犬張大嘴兇他，一顆大牙亮出來，小偷嚇得一縮；可是那顆牙有蛀牙——小偷拿著牙刷跳出來，刷刷刷，泡泡噴得警犬滿臉，
    //     刷完得意一鞠躬，又鑽回桶裡）、
    //   心（幫倒忙：警犬捧出一張愛心卡，小偷眼睛變愛心，慢慢從桶裡站起來伸手；警犬閉眼嘟嘴要給他親親——小偷一把搶走愛心卡鑽回去，
    //     蓋子砰地蓋上，警犬親到的是垃圾桶的蓋子，皺著臉呸呸呸）、
    //   蟲（對的：警犬手心上一隻小毛毛蟲，揮揮手；毛毛蟲爬進蓋子底下——桶子狂抖，蓋子噴上天，小偷從桶裡彈出來，掉在警犬舉高的兩手上，被高高舉著發抖；
    //     毛毛蟲從蓋子底下探頭揮揮手，小偷抖得更兇）。
    // 回馬槍：桶子裡咕嚕咕嚕，蓋子頂開，蛋糕冒出來、毛毛蟲跟著探頭，啊嗚三口把蛋糕吃光，越吃越胖，打一個嗝噴出一顆草莓，
    //   咚地打在小偷頭上彈到地上；兩個一起大哭，第二個嗝把他們吹得往後一仰，警犬哭著把小偷一下一下拋高。
    // 選項的字：木、牛、車、牙、心、蟲都是他看過的字（木、牛、車、牙、心答錯過）。問句「小偷說，變＿」當成念咒語的口令（跟「忍者變＿」一樣），
    //   「警犬說，看我的＿」三個字填進去都是一句話。
    // 「躲、藏、抓、找、咬、痛、放、轉、身、尿、廁、所、刷、泡、動、桶、垃、圾、進、出、抬、哪、呢、住、騙、又」都不在字庫：說「小偷在裡面」（不說躲進桶子）、
    //   「警犬的鼻子聞到小偷了」（不說找到）、「大樹跑走了」（抬腳只在畫面上演）、「小偷好累」（不說跑不動）、「警犬抱到他了」（不說抓住）。
    // 這本只用現有的圖（狗狗警長 A～F、小偷 A～C 與 H；props 的蛋糕、垃圾桶、大樹、乳牛、菜葉、小藍車、味道、大牙、愛心卡、唇印、毛毛蟲、煙、黑洞、眼睛；emoji 的牙刷、草莓）
    id: 'dogsniff', title: '小偷變變變', hero: 'sheriff', emoji: 'prop:cake',
    pages: [
      { id: 'cake', text: '小偷偷了警犬的蛋糕！' },
      { id: 'sniff', text: '警犬的鼻子聞到小偷了！' },
      { id: 'turn', ask: '小偷說，變＿！', all: true, options: [
        { char: '木', emoji: 'prop:tree', text: '是大樹！大樹跑走了！' },
        { char: '牛', emoji: 'prop:cow-full', text: '是牛！小偷吃了草，好苦！' },
        { char: '車', emoji: 'prop:car-blue', text: '是車！車有腳，小偷好累！' },
      ] },
      { id: 'dark', text: '小偷在裡面！好黑，警犬看不見！' },
      { id: 'show', ask: '警犬說，看我的＿！', options: [
        { char: '牙', emoji: 'prop:big-tooth', text: '是牙！小偷給警犬洗牙！' },
        { char: '心', emoji: 'prop:heart-card', text: '是愛心！小偷把心偷走了！' },
        { char: '蟲', emoji: 'prop:caterpillar-wave', text: '是蟲！小偷一跳，警犬抱到他了！', ok: true },
      ] },
      { id: 'end', text: '蟲把蛋糕吃光了！' },
    ],
  },
  {
    // 2026-12-15：新方法第三本，整本用程式畫的關節動畫（src/story/films/SunAwake.tsx）。主角是新角色太陽（一圈會各自伸縮的光、兩隻手、兩條短腿），
    // 搭檔是穿睡衣、戴睡帽、很想上天的月公公。舞台：一座大山，山頂是太陽的彈跳床，山下有一個洞（太陽的房間，門口有一盞沒點的燈）。
    // 困境：天該黑了，太陽不想睡，在山頂跳來跳去；他不下山，天就不黑，月公公上不了天，小兔頂著黑眼圈睡不了。
    // 原來太陽怕黑（山下的洞好黑）→ 點燈 → 不怕了可是還不想睡 → 棕熊抱一抱，打一個大哈欠，天黑了 → 月公公終於上天。
    // 拉太陽：牛（咬住一道光拉，光像橡皮筋彈回去，牛飛上天坐扁月公公）、龜（太陽一拉，龜從殼裡被拉出來只剩內褲，殼像飛盤飛走打到月公公）。
    // 山下有：燈（火字旁落在燈芯上，燈亮了，洞裡是一張床）、雷（雷打到月公公，臉黑、鬍子炸開，太陽笑到滾，被雨淋到冒煙）。
    // 熊：棕熊（抱一抱，大哈欠一個傳一個）、黑熊（全身黑到只剩眼睛和牙，太陽怕到跳到月公公頭上，黑熊自己也嚇到跳進棕熊懷裡）。
    // 結局都是太陽在洞裡睡覺做夢：餅（夢遊上山咬了月公公一口，月公公變彎彎的）、球（睡夢中一腳把熊踢上天，月公公接住）、蟹（手變大鉗子，橫著走來走去）。
    // 「班、兩、又、踢、成、殼、拿、陪、醒、找、吧、嚇、像、夾、被、亮、覺、躲、床」都不在字庫：說「想上天」不說上班、「龜的家」不說龜殼。
    // 牛、龜沒有部首資料，整個字一起飛；黑的提示是「下面四點」，部件在 StoryReel 指定最後四筆。
    id: 'sunawake', reelCover: true, title: '太陽不想睡', hero: 'sleepanda', emoji: '☀️',
    pages: [
      { id: 'bounce', text: '天要晚了，太陽不想睡！' },
      { id: 'moon', text: '月公公想上天，可是天不黑！' },
      { id: 'sleepy', text: '大家都想睡，太陽在山上跳！' },
      { id: 'pull', ask: '＿拉太陽下山！', all: true, options: [
        { char: '牛', emoji: 'prop:cow', hint: '牛，整個字一起來！', text: '牛用力拉，牛飛上天了！' },
        { char: '龜', emoji: 'prop:turtle', hint: '龜，整個字跳出來！', text: '龜用力拉，龜的家飛走了！' },
      ] },
      { id: 'cling', text: '太陽說，我不要下山！' },
      { id: 'peek', text: '山下好黑，太陽怕黑！' },
      { id: 'light', ask: '山下有＿，就不黑了！', options: [
        { char: '燈', emoji: '🏮', hint: '燈，火字旁！', text: '有燈了！太陽不怕黑了！', ok: true },
        { char: '雷', emoji: '⚡', hint: '雷，雨字頭！', text: '雷打到月公公了！太陽笑了！' },
      ] },
      { id: 'still', text: '太陽不怕了，可是不想睡！' },
      { id: 'call', text: '月公公說，熊來抱你！' },
      { id: 'hug', ask: '＿熊和太陽一起睡！', options: [
        { char: '棕', emoji: 'prop:bear', hint: '棕，木字旁！', text: '棕熊抱一抱，太陽想睡了！', ok: true },
        { char: '黑', emoji: 'prop:bear-black', hint: '黑，下面四點！', text: '黑熊好黑！太陽怕到跳起來！' },
      ] },
      { id: 'yawn', text: '太陽想睡了，天黑了！' },
      { id: 'up', text: '月公公上天了！太陽在山下睡。' },
      { id: 'dream', ask: '太陽夢見＿！', options: [
        { char: '餅', emoji: '🍪', hint: '餅，食字旁！', text: '太陽在夢裡吃餅，吃到月公公了！', ok: true },
        { char: '球', emoji: '⚽', hint: '球，左邊王！', text: '太陽在夢裡打球，熊飛上天了！', ok: true },
        { char: '蟹', emoji: 'prop:crab', hint: '蟹，下面虫！', text: '太陽在夢裡變蟹了，走來走去！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-17：新方法第七本，整本用程式畫的關節動畫（src/story/films/ThreeBelly.tsx）。主角是主角館的三頭犬（hero:cerberus）：
    // 紫藍色的小狗寶寶、金項圈掛圓牌，一個身體三顆頭——中間愛叫（尖耳、濃眉、虎牙，自稱老大）、左邊愛睡（垂耳、半閉眼）、右邊愛吃（一耳折、吐舌）。
    // 笑點都從「三個頭、一個肚子」來：一顆頭吞下去的東西，順著脖子滑進肚子、再從另一條脖子跑出來（蛙→愛叫、小鳥→愛睡、象→愛吃）；
    //   老大吃了大餅，三顆頭一起要喝水；愛睡的頭喝光整條河，餅在肚子裡吸水脹大，大到看不見腳。
    // 開場搶包子撞成一團，包子飛到老鼠頭上，老鼠一路頂著自己不知道，到第 12 頁才被發現，讓他選哪顆頭吃——三顆頭三個結局。
    // 三顆頭從頭到尾只用一組叫法：愛吃的頭、愛叫的頭（第 5 頁起自稱老大）、愛睡的頭。
    // 「先、出、吞、咬、搶、嗝、渴、臭、成、又、像」都不在字庫，「長」是多音字：說「走了」不說吐出來，「要喝水」不說口渴。
    // 象的部首是小孩不認得的豕，提示改成整個字一起飛（StoryReel 的 bellyPieces）。
    id: 'threebelly', reelCover: true, title: '三個頭，一個肚子', hero: 'cerberus', emoji: '🐶',
    pages: [
      { id: 'growl', text: '三頭犬肚子餓，三個頭一起叫！' },
      { id: 'bun', text: '一個包子！我的！我的！我的！' },
      { id: 'bonk', text: '頭打到頭！誰看見包子了？' },
      { id: 'sneak', ask: '愛吃的頭一口吃了＿！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog', hint: '蛙，虫字旁！', text: '愛叫的頭一開口，蛙就跳了！' },
        { char: '蛋', emoji: '🐣', hint: '蛋，下面虫！', text: '蛋開了！愛睡的頭嘴裡有鳥！' },
      ] },
      { id: 'boss', text: '愛叫的頭說，聽我的！' },
      { id: 'big', text: '我是老大，我的嘴最大！' },
      { id: 'biggest', ask: '老大說，我要吃不會走的＿！', options: [
        { char: '象', emoji: 'prop:elephant', hint: '象，整個字一起來！', text: '不好！肚子裡的大象要走了！' },
        { char: '餅', emoji: '🍪', hint: '餅，食字旁！', text: '一口！好大的餅不見了！', ok: true },
      ] },
      { id: 'thirsty', text: '一個頭吃餅，三個頭要水！' },
      { id: 'drink', text: '愛睡的頭說，我來喝！' },
      { id: 'water', ask: '愛睡的頭喝了＿水！', options: [
        { char: '茶', emoji: '🫖', hint: '茶，草字頭！', text: '好熱！三個頭給老鼠洗了臉！' },
        { char: '河', emoji: '🌊', hint: '河，三點水！', text: '河不見了！在肚子裡！', ok: true },
      ] },
      { id: 'fat', text: '肚子好大！誰看見我的腳了？' },
      { id: 'found', text: '那個包子，在老鼠頭上！' },
      { id: 'who', ask: '愛＿的頭吃了包子！', options: [
        { char: '叫', emoji: '🌈', hint: '叫，口字旁！', text: '老大一叫，河水都回去了！', ok: true },
        { char: '睡', emoji: '💤', hint: '睡，目字旁！', text: '他睡了，老鼠在他肚子上跳！', ok: true },
        { char: '吃', emoji: '💨', hint: '吃，口字旁！', text: '一個屁，三個頭飛上天！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-17：新方法第八本，整本用程式畫的關節動畫（src/story/films/ThreeGate.tsx）。主角館的三頭犬第二本，狗直接用《三個頭，一個肚子》的同一個元件。
    // 三頭犬坐在白色大理石的大門前看門，門縫一直在發光；小偷（灰紫貓、紅眼罩、條紋衣服、背布袋）想進去偷寶。
    // 三顆頭各有弱點（愛睡的頭想睡、愛吃的頭看到吃的就忘了一切、愛叫的頭什麼都叫），小偷一招一招騙，每一招都因為「三個頭、一個身體」整到他自己：
    //   看燕子三條脖子打結再彈開打到他、豹子繞圈三頭犬轉昏了一屁股坐扁他；撐一把黑傘「天黑了」騙三個頭睡著（選冷的話三個頭一起打噴嚏把他噴進雪堆）；
    //   給愛吃的頭棒棒糖（選苦的話苦瓜彈過兩顆頭飛回他嘴裡、臉變綠）。
    // 開場的懸念「門後有寶」到第 12 頁才揭曉：寶是三頭犬寶寶（三顆小頭、捲毛、奶嘴），他要玩——結局小偷變成寶寶的馬、球、糖，三種玩法。
    // 「出、被、轉、結、圈、追、咬、舔、成、像、樣、吹、拿、帶、放、讓、當、幫、又、著、完、濕、昏、扁、撞、脖、身、兩、倒、頂」都不在字庫；
    //   「看大門」的看是多音字，寫成「大門前有三頭犬」。
    // 豹、馬沒有部首資料（或部首是小孩不認得的豸），整個字一起飛；黑飛下面四點；甜說的是「左邊舌」（筆畫 0～5）（StoryReel 的 gatePieces）。
    id: 'threegate', reelCover: true, title: '門後有寶', hero: 'cerberus', emoji: '🚪',
    pages: [
      { id: 'gate', text: '門前有三頭犬。門後有什麼？' },
      { id: 'brag', text: '小偷說，有寶！我最會偷！' },
      { id: 'spot', text: '三個頭，六隻眼，都在看我！' },
      { id: 'look', ask: '小偷說，看！＿子！', all: true, options: [
        { char: '燕', emoji: 'prop:swallow', hint: '燕，下面四點！', text: '三個頭看燕子，一起打到小偷了！' },
        { char: '豹', emoji: 'prop:leopard', hint: '豹，整個字一起來！', text: '豹子好快！三頭犬一坐，小偷不見了！' },
      ] },
      { id: 'tired', text: '三頭犬好累，愛睡的頭想睡了。' },
      { id: 'plan', text: '小偷想，叫他們一起睡！' },
      { id: 'night', ask: '小偷說，天＿了，快睡！', options: [
        { char: '黑', emoji: '🌙', hint: '黑，下面四點！', text: '天黑了。六隻眼都睡了。', ok: true },
        { char: '冷', emoji: '🤧', hint: '冷，兩點水！', text: '三個頭一起噴！小偷飛了！' },
      ] },
      { id: 'tiptoe', text: '慢慢走，慢慢走，快到門口了！' },
      { id: 'hungry', text: '愛吃的頭叫了，我好餓！' },
      { id: 'feed', ask: '小偷給愛吃的頭吃＿的！', options: [
        { char: '甜', emoji: '🍭', hint: '甜，左邊舌！', text: '好甜！愛吃的頭笑了，也睡了。', ok: true },
        { char: '苦', emoji: '🤢', hint: '苦，草字頭！', text: '好苦！苦瓜飛到小偷的嘴裡了！' },
      ] },
      { id: 'open', text: '門開了！誰在裡面睡？' },
      { id: 'baby', text: '三頭犬寶寶！他要和誰玩？' },
      { id: 'play', ask: '小偷是寶寶的＿！', options: [
        { char: '馬', emoji: 'prop:horse', hint: '馬，整個字一起來！', text: '小偷跑，寶寶叫，再來！', ok: true },
        { char: '球', emoji: '⚽', hint: '球，左邊王！', text: '大的丟，小的接！球在叫！', ok: true },
        { char: '糖', emoji: '🍬', hint: '糖，米字旁！', text: '一口，二口，三個頭一起親！', ok: true },
      ] },
    ],
  },
  {
    id: 'skypig', reelCover: true, title: '小豬飛上天', hero: 'boltking', emoji: '🎈',
    pages: [
      { id: 'gift', text: '小豬有一個大紅球。' },
      { id: 'rise', text: '小豬沒丟球，球把小豬拉上天了！' },
      { id: 'help', text: '小豬叫，誰能拉我下來？' },
      { id: 'leap', ask: '小＿跳起來了！', all: true, options: [
        { char: '蛙', emoji: 'prop:frog', hint: '蛙，虫字旁！', text: '小蛙一跳，親到小豬的腳！' },
        { char: '兔', emoji: 'prop:rabbit', hint: '兔，整個字一起來！', text: '小兔沒拉到小豬，大耳打到臉！' },
      ] },
      { id: 'rush', text: '雷弓王來了！他有一把金弓！' },
      { id: 'aim', text: '一拉，弓上有了雷光！' },
      { id: 'target', ask: '雷光打中紅＿！', options: [
        { char: '星', emoji: '⭐', hint: '星，上面日！', text: '紅星變小星星！小豬飛高了！' },
        { char: '球', emoji: '🎈', hint: '球，左邊王！', text: '紅球不見了！小豬要下來了！', ok: true },
      ] },
      { id: 'fall', text: '小豬在天上跑起來了！' },
      { id: 'idea', text: '雷弓王再拉弓！' },
      { id: 'slow', ask: '快給小豬一把＿！', options: [
        { char: '米', emoji: '🍚', hint: '米，整個字一起來！', text: '小豬吃了米，肚子大了！' },
        { char: '傘', emoji: '☂️', hint: '傘，上面人！', text: '傘開了，小豬慢慢飛下來。', ok: true },
      ] },
      { id: 'sail', text: '大風來了！小豬飛走了！' },
      { id: 'catch', text: '小豬叫，快接我！' },
      { id: 'land', ask: '小豬落在＿上！', options: [
        { char: '花', emoji: '🌸', hint: '花，草字頭！', text: '花一開，小豬在花心笑！', ok: true },
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭！', text: '雲好白，小豬在雲上睡了。', ok: true },
        { char: '頭', emoji: '🐯', hint: '頭，左邊豆！', text: '小豬坐在雷弓王的頭上！', ok: true },
      ] },
    ],
  },
  {
    id: 'tinyspark', reelCover: true, title: '小兔的生日', hero: 'boltking', emoji: '🎂',
    pages: [
      { id: 'party', text: '今天是小兔的生日！' },
      { id: 'cake', text: '雷弓王有一個大蛋糕。' },
      { id: 'bare', text: '小兔說，上面什麼都沒有！' },
      { id: 'top', ask: '金弓把＿丟上去！', all: true, options: [
        { char: '糖', emoji: '🍬', hint: '糖，米字旁！', text: '糖跳了三下，跳到小兔嘴裡！' },
        { char: '花', emoji: '🌸', hint: '花，草字頭！', text: '花飛上去，小兔頭上開了花！' },
      ] },
      { id: 'wish', text: '小兔說，我要小小的火！' },
      { id: 'ready', text: '雷弓王拉開金弓。' },
      { id: 'light', ask: '蛋糕上要有＿！', options: [
        { char: '冰', emoji: '🧊', hint: '冰，兩點水！', text: '好冷！小兔變冰兔了！' },
        { char: '火', emoji: '🔥', hint: '火，整個字一起來！', text: '火來了！好大好大的火！', ok: true },
      ] },
      { id: 'blow', text: '小兔一開口，大風把他推走了！' },
      { id: 'again', text: '雷弓王說，再來！' },
      { id: 'pull', ask: '拉弓要用＿力！', options: [
        { char: '大', emoji: '💪', hint: '大，整個字一起來！', text: '蛋糕飛上天，小兔在下面接！' },
        { char: '小', emoji: '✨', hint: '小，整個字一起來！', text: '小小的火，小兔一口，火就沒了！', ok: true },
      ] },
      { id: 'dark', text: '天黑了！誰在吃蛋糕？' },
      { id: 'flash', text: '雷光一閃，蛋糕不見了！' },
      { id: 'where', ask: '蛋糕在小兔的＿上！', options: [
        { char: '嘴', emoji: '😋', hint: '嘴，口字旁！', text: '小兔說，我沒吃！嘴上都是蛋糕！', ok: true },
        { char: '腳', emoji: '🦶', hint: '腳，左邊月！', text: '小兔穿了蛋糕鞋，一跳一口！', ok: true },
        { char: '頭', emoji: '🎩', hint: '頭，左邊豆！', text: '蛋糕帽子上，兔耳在跳！', ok: true },
      ] },
    ],
  },
  {
    // 小黑是跟著電光豹的影子。先看動作猜，再用雲遮太陽、開燈驗證。
    id: 'blackpaw', reelCover: true, title: '電光豹和小黑', hero: 'comet', emoji: '⚡',
    pages: [
      { id: 'dawn', text: '早上，電光豹在太陽下跑。' },
      { id: 'spot', text: '腳下黑黑的，是誰？' },
      { id: 'name', text: '你也有一對耳！就叫你小黑！' },
      { id: 'copy', ask: '我會＿，你會不會？', all: true, options: [
        { char: '跳', emoji: '🦘', hint: '跳，足字旁！', text: '我跳多高，小黑就跳多高！' },
        { char: '跑', emoji: '🏃', hint: '跑，足字旁！', text: '我跑，小黑也跑！他在我前面！' },
      ] },
      { id: 'race', text: '電光豹跑到山上，小黑也到了！' },
      { id: 'plan', text: '電光豹想，我要偷偷跑走！' },
      { id: 'hide', ask: '叫＿飛到太陽前面！', options: [
        { char: '蝶', emoji: 'prop:butterfly', hint: '蝶，虫字旁！', text: '蝶太小了！太陽的鼻子不見了！' },
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭！', text: '大雲來了，小黑不見了！', ok: true },
      ] },
      { id: 'alone', text: '跑，跑，跑，沒有人和他玩了。' },
      { id: 'night', text: '天黑了。小黑，你回來好不好？' },
      { id: 'find', ask: '小黑，＿光來了！', options: [
        { char: '星', emoji: '⭐', hint: '星，上面日！', text: '星星一閃一閃，太小了！' },
        { char: '燈', emoji: '💡', hint: '燈，火字旁！', text: '燈一開，小黑就從腳下跑回來了！', ok: true },
      ] },
      { id: 'switch', text: '燈在前，小黑就在後！' },
      { id: 'double', text: '再開一個燈。多了一個小黑！' },
      { id: 'friends', ask: '我們三個一起＿！', options: [
        { char: '笑', emoji: '😂', hint: '笑，竹字頭！', text: '我一笑，三個嘴一起開！', ok: true },
        { char: '睡', emoji: '💤', hint: '睡，目字旁！', text: '他一睡，小黑也不跑了。', ok: true },
        { char: '飛', emoji: '💨', hint: '飛，整個字一起來！', text: '電光豹一跳，三個都飛上天！', ok: true },
      ] },
    ],
  },
  {
    id: 'fastbun', reelCover: true, title: '包子快跑', hero: 'comet', emoji: '🥟',
    pages: [
      { id: 'morning', text: '小兔一早就叫，肚子好餓！' },
      { id: 'serve', text: '電光豹說，熱包子來了！' },
      { id: 'brake', text: '腳不跑了，包子在跑！' },
      { id: 'reach', ask: '快用＿接包子！', all: true, options: [
        { char: '手', emoji: '✋', hint: '手，整個字一起來！', text: '手一接，好熱！包子跳上天！' },
        { char: '腳', emoji: '👟', hint: '腳，左邊月！', text: '腳一接，包子變足球了！' },
      ] },
      { id: 'river', text: '包子飛到河上！' },
      { id: 'drop', text: '不好！小兔要吃包子，不要喝湯！' },
      { id: 'save', ask: '快把＿丟到包子下面！', options: [
        { char: '石', emoji: 'prop:rock', hint: '石，下面口！', text: '石頭一下水，電光豹洗了臉！' },
        { char: '葉', emoji: '🍃', hint: '葉，草字頭！', text: '葉子在水上，包子坐上去了！', ok: true },
      ] },
      { id: 'boat', text: '包子在水上，電光豹在草上跑。' },
      { id: 'bank', text: '小兔在前面！用風推葉子！' },
      { id: 'pace', ask: '電光豹說，我要＿跑！', options: [
        { char: '快', emoji: '⚡', hint: '快，豎心旁！', text: '跑太快，大風把葉子推回來了！' },
        { char: '慢', emoji: 'prop:turtle', hint: '慢，豎心旁！', text: '慢慢跑，葉子也慢慢到家了。', ok: true },
      ] },
      { id: 'finish', text: '包子到了！電光豹在後面！' },
      { id: 'missing', text: '小兔一看，葉子上什麼都沒有！' },
      { id: 'snack', ask: '包子在電光豹的＿上！', options: [
        { char: '頭', emoji: '🎩', hint: '頭，左邊豆！', text: '他一跳，包子就到小兔嘴裡了！', ok: true },
        { char: '鼻', emoji: '🤧', hint: '鼻，上面自！', text: '鼻子一噴！包子飛到小兔嘴裡！', ok: true },
        { char: '嘴', emoji: '😋', hint: '嘴，口字旁！', text: '一人一口，包子不見了！', ok: true },
      ] },
    ],
  },
  {
    id: 'shystar', reelCover: true, title: '小星星怕高', hero: 'skyshot', emoji: '⭐',
    pages: [
      { id: 'hoops', text: '天黑了。天上開了三個金門！' },
      { id: 'aim', text: '星弓龍拉開弓。一，二，三！' },
      { id: 'count', text: '一，二。三？少了一個星星！' },
      { id: 'seek', ask: '看看星弓龍的＿！', all: true, options: [
        { char: '腳', emoji: '👟', hint: '腳，左邊月！', text: '腳下一閃！小星星跑了！' },
        { char: '頭', emoji: '🎩', hint: '頭，左邊豆！', text: '頭上一閃！小星星跳下來了！' },
      ] },
      { id: 'shy', text: '小星星說，天太高，我怕！' },
      { id: 'step', text: '星弓龍說，飛到我的膝頭就好。' },
      { id: 'ride', ask: '小星星坐上＿。', options: [
        { char: '石', emoji: 'prop:rock', hint: '石，下面口！', text: '石頭不會飛。小草不見了！' },
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭！', text: '小雲飛到他的膝頭！', ok: true },
      ] },
      { id: 'look', text: '再高！再高！我看見你的鼻子了！' },
      { id: 'stuck', text: '小雲不走了。上面好黑！' },
      { id: 'guide', ask: '小星星要＿！', options: [
        { char: '傘', emoji: '☂️', hint: '傘，上面人！', text: '傘一開，星星都看不見了！' },
        { char: '燈', emoji: '💡', hint: '燈，火字旁！', text: '燈光在前，小雲在後！', ok: true },
      ] },
      { id: 'home', text: '三個星星手拉手，一起閃！' },
      { id: 'call', text: '小星星叫，星弓龍也上來玩！' },
      { id: 'visit', ask: '星弓龍說，我要＿！', options: [
        { char: '跳', emoji: '🦘', hint: '跳，足字旁！', text: '他一跳，三個星星一起接！', ok: true },
        { char: '飛', emoji: '💨', hint: '飛，整個字一起來！', text: '飛太高了！星星在他腳下！', ok: true },
        { char: '睡', emoji: '💤', hint: '睡，目字旁！', text: '他在草上睡，三個星星下來了。', ok: true },
      ] },
    ],
  },
  {
    id: 'fishball', reelCover: true, title: '誰在拉我的球', hero: 'skyshot', emoji: 'prop:fish',
    pages: [
      { id: 'bounce', text: '小兔的紅球跳到河裡了！' },
      { id: 'thread', text: '星弓龍的弓上有個小紅手。' },
      { id: 'stick', text: '小紅手，飛過去接球！' },
      { id: 'tug', ask: '用＿拉拉看！', all: true, options: [
        { char: '手', emoji: '✋', hint: '手，整個字一起來！', text: '手一拉，球也拉他！' },
        { char: '腿', emoji: '🦵', hint: '腿，左邊月！', text: '腿一拉，他用一隻腳跳了三下！' },
      ] },
      { id: 'who', text: '水下有一對大眼在看他！' },
      { id: 'catch', text: '大魚不開口，球回不來！' },
      { id: 'trade', ask: '給大魚吃＿！', options: [
        { char: '冰', emoji: '🧊', hint: '冰，左邊兩點！', text: '好冷！大魚和球一起跳！' },
        { char: '蝦', emoji: 'prop:shrimp', hint: '蝦，虫字旁！', text: '大魚一開口，紅球回來了！', ok: true },
      ] },
      { id: 'cry', text: '大魚不吃蝦。大魚哭了。' },
      { id: 'guess', text: '小兔說，你也想玩球？' },
      { id: 'pass', ask: '把球丟到大魚的＿上！', options: [
        { char: '嘴', emoji: '😋', hint: '嘴，口字旁！', text: '球也不見了！大魚，開口！' },
        { char: '頭', emoji: '🐟', hint: '頭，左邊豆！', text: '大魚用頭把球打回去！', ok: true },
      ] },
      { id: 'net', text: '弓也會打球！一下就打上天！' },
      { id: 'where', text: '小兔叫，球要下來了！' },
      { id: 'return', ask: '小兔用什麼接？用＿！', options: [
        { char: '鼻', emoji: '🤧', hint: '鼻，上面自！', text: '小兔有個大紅鼻子了！', ok: true },
        { char: '耳', emoji: '🐰', hint: '耳，整個字一起來！', text: '大耳一開，紅球花開了！', ok: true },
        { char: '腳', emoji: '👟', hint: '腳，左邊月！', text: '小腳一跳，球飛回去！再來！', ok: true },
      ] },
    ],
  },
  {
    id: 'icewalk', reelCover: true, title: '會走的冰山', hero: 'frostlion', emoji: '🧊',
    pages: [
      { id: 'hill', text: '冰甲獅家門前，有個小冰山。' },
      { id: 'move', text: '一，二，三！冰山走到門口了！' },
      { id: 'listen', text: '冰甲獅一叫，冰山就不走了。' },
      { id: 'peek', ask: '看冰山下面的＿！', all: true, options: [
        { char: '腳', emoji: '👣', hint: '腳，左邊月！', text: '一，二，三，四！四隻小腳！' },
        { char: '鼻', emoji: '👃', hint: '鼻，上面自！', text: '鼻子一噴，冰甲獅一臉雪！' },
      ] },
      { id: 'chase', text: '冰山跑了！前面是小河！' },
      { id: 'track', text: '冰甲獅一打，河上都是冰。' },
      { id: 'speed', ask: '在冰上＿走！', options: [
        { char: '快', emoji: '💨', hint: '快，豎心旁！', text: '太快了！腳在天上，頭在冰上！' },
        { char: '慢', emoji: 'prop:turtle', hint: '慢，豎心旁！', text: '慢慢走，就到冰山後面了！', ok: true },
      ] },
      { id: 'growl', text: '冰山的肚子在叫！' },
      { id: 'hungry', text: '冰甲獅問，你餓了是不是？' },
      { id: 'sniff', ask: '給冰山聞聞＿！', options: [
        { char: '花', emoji: '🌸', hint: '花，草字頭！', text: '花一來，鼻子就要噴雪了！' },
        { char: '葉', emoji: '🍃', hint: '葉，草字頭！', text: '一口吃了葉子！我看見你了！', ok: true },
      ] },
      { id: 'reveal', text: '是鐵甲龜！冰山是他的帽子！' },
      { id: 'pals', text: '鐵甲龜說，好冷！帽子給你！' },
      { id: 'hat', ask: '帽子飛來了！快＿！', options: [
        { char: '抱', emoji: '🤗', hint: '抱，提手旁！', text: '抱在手裡，手上也有冰了！', ok: true },
        { char: '打', emoji: '🔨', hint: '打，提手旁！', text: '一下打上天，雪花下來了！', ok: true },
        { char: '接', emoji: '👐', hint: '接，提手旁！', text: '用頭一接！冰山有大腳了！', ok: true },
      ] },
    ],
  },
  {
    id: 'sunice', reelCover: true, title: '太陽也想吃冰', hero: 'frostlion', emoji: '☀️',
    pages: [
      { id: 'heat', text: '好熱！太陽的臉都紅了！' },
      { id: 'crush', text: '冰甲獅一打，冰山開花了！' },
      { id: 'treat', text: '太陽大叫，我也想吃雪花冰！' },
      { id: 'flavor', ask: '冰上加＿！', all: true, options: [
        { char: '糖', emoji: '🍬', hint: '糖，米字旁！', text: '糖一跳，太陽就開口了！' },
        { char: '豆', emoji: '🫘', hint: '豆，整個字一起來！', text: '紅豆一跳，太陽也跳！' },
      ] },
      { id: 'toss', text: '一，二，三！雪花冰飛上天！' },
      { id: 'drip', text: '冰到嘴裡了。是水！' },
      { id: 'shade', ask: '用＿把太陽包起來！', options: [
        { char: '手', emoji: '✋', hint: '手，整個字一起來！', text: '手太小，只能包鼻子！' },
        { char: '雲', emoji: '☁️', hint: '雲，雨字頭！', text: '大雲來了！下面不熱了。', ok: true },
      ] },
      { id: 'dark', text: '太陽說，好黑！我看不見冰了！' },
      { id: 'idea', text: '雲一走，河裡的光就來了！' },
      { id: 'mirror', ask: '河裡閃的是＿光！', options: [
        { char: '星', emoji: '⭐', hint: '星，上面日！', text: '星星說，天黑了我再來！' },
        { char: '陽', emoji: '☀️', hint: '陽，左耳旁！', text: '河裡的太陽，嘴好大！', ok: true },
      ] },
      { id: 'sip', text: '雪花冰在河上，太陽在冰下！' },
      { id: 'taste', text: '好冰！看看太陽的臉！' },
      { id: 'face', ask: '太陽＿了！', options: [
        { char: '笑', emoji: '😄', hint: '笑，竹字頭！', text: '天上笑，河裡也笑，河水都在跳！', ok: true },
        { char: '睡', emoji: '💤', hint: '睡，目字旁！', text: '天上睡，河裡睡，小魚也睡了。', ok: true },
        { char: '飛', emoji: '💨', hint: '飛，整個字一起來！', text: '天上飛一個，河裡飛一個！', ok: true },
      ] },
    ],
  },
  {
    // 門上貼著一張「拉」，他偏偏一直推：認得門上那個字才開得了門。「推、拉」是他還沒看過字卡的字，看過這本才打開。
    id: 'pulldoor', reelCover: true, title: '大力神開門', hero: 'hercules', emoji: '🚪',
    pages: [
      { id: 'smell', text: '小兔叫大力神來吃蛋糕！' },
      { id: 'shut', text: '門開不了！看我的大力！' },
      { id: 'note', text: '門上有話，他沒有看！' },
      { id: 'bash', ask: '他用＿打門！', all: true, options: [
        { char: '頭', emoji: '🌸', hint: '頭，左邊豆！', text: '頭一打，門沒開，頭上開花了！' },
        { char: '腳', emoji: '🦶', hint: '腳，左邊月！', text: '腳一打，門沒開，大腳好紅！' },
      ] },
      { id: 'peek', text: '小兔在窗裡叫，看看門上！' },
      { id: 'read', text: '門上說什麼？你來看看！' },
      { id: 'act', ask: '大力神＿門！', options: [
        { char: '推', emoji: '🏠', hint: '推，提手旁！', text: '小兔的家跑了！跑到山下了！' },
        { char: '拉', emoji: '🚪', hint: '拉，右邊立！', text: '門開了！門也飛下來了！', ok: true },
      ] },
      { id: 'oops', text: '門在大力神的手上了！' },
      { id: 'wind', text: '大風來了！蛋糕飛了！' },
      { id: 'save', ask: '快＿！', options: [
        { char: '丟', emoji: '💫', hint: '丟，下面去！', text: '門一丟，飛回來打他的頭！' },
        { char: '接', emoji: '🎂', hint: '接，提手旁！', text: '門一接，蛋糕坐在門上了！', ok: true },
      ] },
      { id: 'table', text: '門是大桌子！一起吃蛋糕！' },
      { id: 'gone', text: '天黑了。小兔家沒有門！' },
      { id: 'newdoor', ask: '新的門是＿！', options: [
        { char: '餅', emoji: '🍪', hint: '餅，食字旁！', text: '小兔一口一口，門不見了！', ok: true },
        { char: '花', emoji: '🌸', hint: '花，草字頭！', text: '大力神鼻子一噴，門飛了！', ok: true },
        { char: '冰', emoji: '🧊', hint: '冰，兩點水！', text: '好冷！他的臉在門上下不來！', ok: true },
      ] },
    ],
  },
  {
    // 天要掉下來，他舉著天、沒有手，鼻子卻一直出事。好笑的地方：鼻子上什麼都可以來玩，一噴連天都噴走。
    // 「鳥、樹」是還沒看過字卡的字；「推、拉」在《大力神開門》剛認識，這裡換一個東西再用一次。
    id: 'skyfall', reelCover: true, title: '天下來了', hero: 'hercules', emoji: '☁️',
    pages: [
      { id: 'fall', text: '快看！天下來了！' },
      { id: 'hold', text: '大力神用手推天！' },
      { id: 'stay', text: '天太大了，他走不開！' },
      { id: 'nose', ask: '＿來鼻子上玩！', all: true, options: [
        { char: '蟲', emoji: 'prop:caterpillar', hint: '蟲，三個虫！', text: '小蟲在鼻子上跳，他沒有手！' },
        { char: '鳥', emoji: '🥚', hint: '鳥，整個字一起來！', text: '小鳥在鼻子上生了一個蛋！' },
      ] },
      { id: 'red', text: '鼻子好紅，快要噴了！' },
      { id: 'dont', text: '不要噴！一噴，天會飛走！' },
      { id: 'wrap', ask: '快用＿包鼻子！', options: [
        { char: '手', emoji: '🙈', hint: '手，整個字一起來！', text: '手下來了，天也下來了！' },
        { char: '葉', emoji: '🍃', hint: '葉，草字頭！', text: '大葉子包好鼻子了！', ok: true },
      ] },
      { id: 'achoo', text: '一噴！葉子飛了，天也飛了！' },
      { id: 'nosky', text: '沒有天了！太陽坐在草上！' },
      { id: 'bring', ask: '快把天＿下來！', options: [
        { char: '推', emoji: 'prop:mountain', hint: '推，提手旁！', text: '一推，天跑到山上了！' },
        { char: '拉', emoji: '🌤️', hint: '拉，右邊立！', text: '一拉，天下來了！', ok: true },
      ] },
      { id: 'stars', text: '星星不想走，在小兔頭上玩！' },
      { id: 'tired', text: '大力神好累！誰來推天？' },
      { id: 'who', ask: '＿來推天！', options: [
        { char: '山', emoji: '⛰️', hint: '山，整個字一起來！', text: '山來推，天好高！大力神睡了！', ok: true },
        { char: '樹', emoji: '🌳', hint: '樹，木字旁！', text: '樹一推，天上開了好多花！', ok: true },
        { char: '爸', emoji: '🍪', hint: '爸，上面父！', text: '爸爸一手推天，一手吃餅！', ok: true },
      ] },
    ],
  },
  {
    // 選項多一點、多一筆，意思就變了：大／犬、日／目、水／冰。寫錯來的都不是朋友
    id: 'writefriend', reelCover: true, title: '寫一個朋友', hero: 'rex', emoji: '🖌️',
    pages: [
      { id: 'alone', text: '小恐龍想找朋友玩。' },
      { id: 'pen', text: '地上有一枝大筆！' },
      { id: 'fire', text: '他學寫火，火來了！' },
      { id: 'try', ask: '他寫＿！', all: true, options: [
        { char: '大', emoji: 'hero:rex/flat', hint: '大，整個字一起來！', text: '好大的腳！他變成餅了！' },
        { char: '犬', emoji: 'hero:sheriff/happy', hint: '犬，大字多一點！', text: '多一點，警犬來了！' },
      ] },
      { id: 'cannot', text: '他想寫友，可是不會寫！' },
      { id: 'night', text: '天黑了，什麼都看不見！' },
      { id: 'look', ask: '快寫＿！', options: [
        { char: '目', emoji: '👀', hint: '目，日字多一筆！', text: '多一筆，好多眼在看他！' },
        { char: '日', emoji: '☀️', hint: '日，整個字一起來！', text: '太陽來了，天亮了！', ok: true },
      ] },
      { id: 'river', text: '河的那邊有人在玩！' },
      { id: 'noboat', text: '他也想去，可是沒有船。' },
      { id: 'cross', ask: '快寫＿！', options: [
        { char: '水', emoji: '🌳', hint: '水，整個字一起來！', text: '水太多了！他飛到樹上了！' },
        { char: '冰', emoji: '🧊', hint: '冰，水字多兩點！', text: '多兩點，河變成冰了！', ok: true },
      ] },
      { id: 'slide', text: '他在冰上跑，停不下來！' },
      { id: 'crash', text: '一撞，大家都飛上天了！' },
      { id: 'last', ask: '快寫＿！', options: [
        { char: '友', emoji: '💕', hint: '友，下面又！', text: '大家都是好朋友！', ok: true },
        { char: '餅', emoji: '🍪', hint: '餅，食字旁！', text: '一個大餅，大家一起吃！', ok: true },
        { char: '球', emoji: '⚽', hint: '球，左邊王！', text: '大家一起玩大球！', ok: true },
      ] },
    ],
  },
  {
    // 兩個山洞是大怪獸的鼻孔：草是鼻毛、風是鼻息、寶石黏黏的。孩子從第三頁就看得出來那是一張睡著的臉，忍者到最後才知道
    // （跟〈小偷摸到什麼〉不同：那本是摸黑猜，這本是大家都知道、只有他不知道）
    id: 'ninjacave', reelCover: true, title: '忍者找寶石', hero: 'shinobi', emoji: '💎',
    pages: [
      { id: 'paper', text: '忍者找到一張紙。' },
      { id: 'hill', text: '紙上說，洞裡有寶石！' },
      { id: 'two', text: '山上有兩個洞，走哪邊？' },
      { id: 'way', ask: '走＿邊！', all: true, options: [
        { char: '左', emoji: '🌿', hint: '左，下面工！', text: '左邊有好多草，拉不動！' },
        { char: '右', emoji: '💨', hint: '右，下面口！', text: '右邊有風，他飛出來了！' },
      ] },
      { id: 'dark', text: '洞裡太黑了！' },
      { id: 'lamp', text: '忍者拿出一個燈。' },
      { id: 'light', ask: '燈＿了！', options: [
        { char: '跑', emoji: '🏮', hint: '跑，足字旁！', text: '燈跑了！左邊進，右邊出！' },
        { char: '亮', emoji: '💡', hint: '亮，上面一點！', text: '燈亮了，看到寶石了！', ok: true },
      ] },
      { id: 'pull', text: '他用力拉，山動了！' },
      { id: 'speak', text: '山說話了！誰在拉？' },
      { id: 'quick', ask: '快＿！', options: [
        { char: '躲', emoji: 'hero:shinobi/frozen', hint: '躲，身字旁！', text: '他躲好了，一根大手指來找他！' },
        { char: '跳', emoji: 'hero:shinobi/jump', hint: '跳，足字旁！', text: '他跳出去，寶石也跟來了！', ok: true },
      ] },
      { id: 'nose', text: '不是山，是大怪獸的鼻子！' },
      { id: 'sneeze', text: '大怪獸一噴，忍者飛走了！' },
      { id: 'last', ask: '寶石是＿！', options: [
        { char: '糖', emoji: '🍬', hint: '糖，米字旁！', text: '是糖！吃了一口，好臭！', ok: true },
        { char: '蛋', emoji: '🥚', hint: '蛋，下面虫！', text: '是蛋！小怪獸叫他媽媽！', ok: true },
        { char: '蟲', emoji: '🪲', hint: '蟲，三個虫！', text: '是蟲！蟲飛了，他也上天了！', ok: true },
      ] },
    ],
  },
  {
    // 樹上那塊點點大布是鐵甲龜的褲子：披風、船帆、曬衣繩的空位都是線索，孩子有機會比雷蛙先發現。
    // 雷蛙帶電、鐵甲龜是鐵的，所以抱在一起會被電到
    id: 'comeout', reelCover: true, title: '朋友，出來玩！', hero: 'boomfrog', emoji: '🛶',
    pages: [
      { id: 'go', text: '雷蛙要去找朋友玩。' },
      { id: 'cloth', text: '樹上有大布，他拿來用。' },
      { id: 'water', text: '朋友住在河那邊。' },
      { id: 'ride', ask: '坐＿去！', all: true, options: [
        { char: '車', emoji: '🚗', hint: '車，整個字一起來！', text: '車在水裡，開不動了！' },
        { char: '船', emoji: '🛶', hint: '船，舟字旁！', text: '船也不走，他用嘴吹！' },
      ] },
      { id: 'sail', text: '船上有了大布，跑好快！' },
      { id: 'call', text: '到了！朋友，出來玩！' },
      { id: 'come', ask: '他＿來了！', options: [
        { char: '飛', emoji: 'hero:ironturtle/shell', hint: '飛，整個字一起來！', text: '他飛來了！撞到雷蛙了！' },
        { char: '出', emoji: 'hero:ironturtle/peek', hint: '出，下面開口！', text: '一隻手出來，說不要！', ok: true },
      ] },
      { id: 'why', text: '怎麼了？他躲在裡面哭。' },
      { id: 'pants', text: '我的褲子不見了！' },
      { id: 'give', ask: '把褲子＿給他！', options: [
        { char: '丟', emoji: 'prop:crab-walk', hint: '丟，下面去！', text: '一丟，蟹穿上褲子跑了！' },
        { char: '送', emoji: 'hero:ironturtle/show', hint: '送，走之底！', text: '他穿好褲子出來了！', ok: true },
      ] },
      { id: 'hug', text: '朋友出來了！抱一個！' },
      { id: 'nosail', text: '船沒有大布了，怎麼開？' },
      { id: 'engine', ask: '用＿來開船！', options: [
        { char: '屁', emoji: 'prop:fart-cloud', hint: '屁，尸字頭！', text: '一個大屁，船飛上天了！', ok: true },
        { char: '傘', emoji: 'prop:umbrella-flower', hint: '傘，上面人！', text: '傘一開，風把船帶走了！', ok: true },
        { char: '魚', emoji: 'prop:fish', hint: '魚，下面四點！', text: '大魚來拉船，好快！', ok: true },
      ] },
    ],
  },
  // ---------- 偷字怪系列（2026-12-29）：五本連著看。每位隊員的能力就是一個部件，選了字要親手把部件推回去（by 是誰出招、
  // part 是哪幾筆飛走，沒寫就用部首；src/play/PushPart.tsx）。echo 是讀完後聽他唸一句的角色（ReadAloud.tsx）
  // **倒著放**：書架新的在上面、推薦也挑最上面那本，第五本放最前、第一本放最後，他看到的才是一到五
  {
    // 偷字怪是「我」少了右上那一點：沒寫完，所以不知道自己是誰。前四本他胸口的記號就是線索
    id: 'whoami', after: 'handsrun', reelCover: true, title: '我是誰', hero: 'inkthief', emoji: '🖋️', echo: 'inkthief', music: 'adventure',
    pages: [
      { id: 'nofire', text: '夜晚，火都不見了！' },
      { id: 'cold', text: '燈不亮了，飯也不熱了！' },
      { id: 'seek', text: '火牙狼去找偷字怪。' },
      { id: 'sense', ask: '他用＿找！', all: true, options: [
        { char: '鼻', emoji: '🧦', by: 'firewolf', part: [0, 1, 2, 3, 4, 5], hint: '鼻，上面自！', text: '他用鼻子找到臭襪子！' },
        { char: '耳', emoji: '👂', by: 'firewolf', hint: '耳，整個字一起來！', text: '他用耳朵聽，有人在哭！' },
      ] },
      { id: 'home', text: '偷字怪的家，都是字！' },
      { id: 'who', text: '他說，我不知道我是誰！' },
      { id: 'warm', ask: '給他＿！', options: [
        { char: '雪', emoji: '⛄', by: 'waveelephant', hint: '雪，雨字頭！', text: '太冷了，他變成黑雪人！' },
        { char: '火', emoji: '🔥', by: 'firewolf', hint: '火，整個字一起來！', text: '有火了，看到他少一點！', ok: true },
      ] },
      { id: 'missing', text: '他少了一點，不是一個字！' },
      { id: 'look', text: '大家一起找那一點。' },
      { id: 'name', ask: '他是＿！', options: [
        { char: '找', emoji: '🔍', by: 'ironmonkey', hint: '找，提手旁！', text: '是找，他找來找去停不了！' },
        { char: '我', emoji: '⭐', by: 'inkthief', part: [6], hint: '我，右上一點！', text: '多一點，我就是我！', ok: true },
      ] },
      { id: 'giveback', text: '他笑了，把字都送回去。' },
      { id: 'gift', text: '大家給他一枝新的筆。' },
      { id: 'last', ask: '他寫＿！', options: [
        { char: '家', emoji: '🏠', by: 'inkthief', hint: '家，寶蓋頭！', text: '他寫了家，大家都進去！', ok: true },
        { char: '花', emoji: '🌸', by: 'inkthief', hint: '花，草字頭！', text: '他寫了花，花開到天上！', ok: true },
        { char: '光', emoji: '✨', by: 'inkthief', hint: '光，整個字一起來！', text: '他寫了光，夜晚都亮了！', ok: true },
      ] },
    ],
  },
  {
    // 手和毛只差一點點：做錯了，偷字怪變成大毛球
    id: 'handsrun', after: 'seagone', reelCover: true, title: '鐵手跑了', hero: 'ironmonkey', emoji: '🧤', echo: 'inkthief', music: 'adventure',
    pages: [
      { id: 'big', text: '鐵手猴的手好大！' },
      { id: 'make', text: '他會做車，也會做蛋糕。' },
      { id: 'want', text: '偷字怪好想要大手！' },
      { id: 'do', ask: '鐵手會＿！', all: true, options: [
        { char: '打', emoji: '🔨', by: 'ironmonkey', hint: '打，提手旁！', text: '打一下，車就做好了！' },
        { char: '接', emoji: '🥚', by: 'ironmonkey', hint: '接，提手旁！', text: '接了好多蛋，都沒掉！' },
      ] },
      { id: 'night', text: '夜晚，他偷走了鐵手！' },
      { id: 'wild', text: '鐵手跑了，牛也拿，車也拿！' },
      { id: 'stop', ask: '快叫鐵手＿！', options: [
        { char: '丟', emoji: '🐮', by: 'ironmonkey', hint: '丟，整個字一起來！', text: '它把牛丟到月亮上了！' },
        { char: '抱', emoji: '🌳', by: 'ironmonkey', hint: '抱，提手旁！', text: '它抱住大樹，不跑了！', ok: true },
      ] },
      { id: 'cry', text: '偷字怪哭了，他的手好小。' },
      { id: 'offer', text: '鐵手猴說，我幫你做！' },
      { id: 'craft', ask: '做一個＿！', options: [
        { char: '毛', emoji: '🧶', by: 'ironmonkey', hint: '毛，整個字一起來！', text: '做成毛，他變成大毛球！' },
        { char: '手', emoji: '🙌', by: 'ironmonkey', hint: '手，整個字一起來！', text: '有大手了，他笑了！', ok: true },
      ] },
      { id: 'car', text: '他們一起做大車！' },
      { id: 'heavy', text: '車太大了，它不動！' },
      { id: 'last', ask: '大家一起＿！', options: [
        { char: '推', emoji: '🚀', by: 'ironmonkey', hint: '推，提手旁！', text: '一起推，車飛上天了！', ok: true },
        { char: '跳', emoji: '🌴', by: 'ironmonkey', hint: '跳，足字旁！', text: '一起跳，車跳到樹上了！', ok: true },
        { char: '叫', emoji: '📣', by: 'ironmonkey', hint: '叫，口字旁！', text: '一起叫，車自己跑了！', ok: true },
      ] },
    ],
  },
  {
    // 偷字怪是墨水做的：掉進水裡會化開，大浪象要救他
    id: 'seagone', after: 'whereroad', reelCover: true, title: '海不見了', hero: 'waveelephant', emoji: '🐟', echo: 'inkthief', music: 'adventure',
    pages: [
      { id: 'beach', text: '大浪象去海邊玩。' },
      { id: 'drain', text: '偷字怪偷走了海裡的水！' },
      { id: 'dry', text: '海不見了，魚都坐在沙上！' },
      { id: 'fish', ask: '給魚＿！', all: true, options: [
        { char: '水', emoji: '💧', by: 'waveelephant', hint: '水，整個字一起來！', text: '水太少，只能洗臉！' },
        { char: '河', emoji: '🏞️', by: 'waveelephant', hint: '河，三點水！', text: '河太小，大魚進不去！' },
      ] },
      { id: 'full', text: '大浪象有好多水！' },
      { id: 'spray', text: '他用力一噴，水上天了！' },
      { id: 'turn', ask: '水變成＿！', options: [
        { char: '冰', emoji: '🧊', by: 'waveelephant', hint: '冰，兩點水！', text: '變成冰，他的鼻子動不了！' },
        { char: '浪', emoji: '🌊', by: 'waveelephant', hint: '浪，三點水！', text: '大浪來了，魚都回家了！', ok: true },
      ] },
      { id: 'fall', text: '偷字怪掉到水裡了！' },
      { id: 'small', text: '水黑了，他變小了！' },
      { id: 'save', ask: '快給他＿！', options: [
        { char: '泡', emoji: '🫧', by: 'waveelephant', hint: '泡，三點水！', text: '他在泡泡裡，飛走了！' },
        { char: '沙', emoji: '⏳', by: 'waveelephant', hint: '沙，三點水！', text: '沙把水吃了，他變大了！', ok: true },
      ] },
      { id: 'sorry', text: '偷字怪把海拿出來。' },
      { id: 'sea', text: '海回來了，好藍的海！' },
      { id: 'last', ask: '大家一起＿！', options: [
        { char: '游', emoji: '🏊', by: 'waveelephant', hint: '游，三點水！', text: '一起游，他坐在大魚上！', ok: true },
        { char: '玩', emoji: '⛲', by: 'waveelephant', hint: '玩，左邊王！', text: '一起玩，大浪象噴他上天！', ok: true },
        { char: '坐', emoji: '☀️', by: 'waveelephant', part: [0, 1, 2, 3], hint: '坐，兩個人！', text: '一起坐，太陽也來坐！', ok: true },
      ] },
    ],
  },
  {
    // 路和鹿唸起來一樣，字不一樣：找錯了，來的是一群鹿
    id: 'whereroad', after: 'wordthief', reelCover: true, title: '路不見了', hero: 'swiftdeer', emoji: '🦌', echo: 'inkthief', music: 'adventure',
    pages: [
      { id: 'fast', text: '飛腿鹿跑最快！' },
      { id: 'metoo', text: '偷字怪說，我也很快！' },
      { id: 'line', text: '大家來看，誰先跑到山上！' },
      { id: 'go', ask: '飛腿鹿＿！', all: true, options: [
        { char: '跑', emoji: '💨', by: 'swiftdeer', hint: '跑，足字旁！', text: '她跑太快，帽子都飛了！' },
        { char: '跳', emoji: '🌙', by: 'swiftdeer', hint: '跳，足字旁！', text: '她跳太高，頭撞到月亮！' },
      ] },
      { id: 'slow', text: '偷字怪好慢，他又想偷字。' },
      { id: 'gone', text: '路不見了，大家都掉下去！' },
      { id: 'road', ask: '快找＿！', options: [
        { char: '鹿', emoji: '🦌', by: 'swiftdeer', hint: '鹿，整個字一起來！', text: '來了好多鹿，可是沒有路！' },
        { char: '路', emoji: '🛣️', by: 'swiftdeer', hint: '路，足字旁！', text: '路回來了，可以跑了！', ok: true },
      ] },
      { id: 'nofoot', text: '飛腿鹿的腳也不見了！' },
      { id: 'roll', text: '她跑不動，只能用滾的！' },
      { id: 'foot', ask: '快給她＿！', options: [
        { char: '車', emoji: '🚗', by: 'ironmonkey', hint: '車，整個字一起來！', text: '車太小，她的角卡住了！' },
        { char: '腳', emoji: '🦶', by: 'swiftdeer', hint: '腳，左邊月！', text: '有腳了，她一下就到前面！', ok: true },
      ] },
      { id: 'crash', text: '偷字怪太急，撞到大樹了！' },
      { id: 'back', text: '飛腿鹿跑回來找他。' },
      { id: 'last', ask: '他們一起＿！', options: [
        { char: '飛', emoji: '☁️', by: 'swiftdeer', hint: '飛，整個字一起來！', text: '一起飛，飛到雲上了！', ok: true },
        { char: '吃', emoji: '🍎', by: 'swiftdeer', hint: '吃，口字旁！', text: '一起吃，大樹掉下好多果！', ok: true },
        { char: '笑', emoji: '😆', by: 'swiftdeer', hint: '笑，竹字頭！', text: '一起笑，山也笑了！', ok: true },
      ] },
    ],
  },
  {
    // 跑、抱、泡都有「包」：偷走旁邊那一半，大家就變成包子
    id: 'wordthief', reelCover: true, title: '偷字怪來了', hero: 'firewolf', emoji: '🥟', echo: 'inkthief', music: 'adventure',
    pages: [
      { id: 'come', text: '夜晚，偷字怪來了！' },
      { id: 'steal', text: '他偷走半個字！' },
      { id: 'bun', text: '跑少了腳，楊捷睿變包子了！' },
      { id: 'legs', ask: '楊捷睿＿！', all: true, options: [
        { char: '跑', emoji: '👟', by: 'swiftdeer', hint: '跑，足字旁！', text: '有腳了，他跑好快！' },
        { char: '跳', emoji: '🌙', by: 'swiftdeer', hint: '跳，足字旁！', text: '他跳上天，包子也跳！' },
      ] },
      { id: 'again', text: '偷字怪又偷了一個字！' },
      { id: 'mom', text: '媽媽想抱他，抱到大包子！' },
      { id: 'hug', ask: '快＿他！', options: [
        { char: '打', emoji: '🥊', by: 'ironmonkey', hint: '打，提手旁！', text: '打一下，包子飛上天了！' },
        { char: '抱', emoji: '💗', by: 'ironmonkey', hint: '抱，提手旁！', text: '有手了，媽媽抱抱他！', ok: true },
      ] },
      { id: 'bath', text: '他去洗泡泡，水變成包子！' },
      { id: 'help', text: '大浪象來幫忙了！' },
      { id: 'water', ask: '給他＿！', options: [
        { char: '河', emoji: '🌊', by: 'waveelephant', hint: '河，三點水！', text: '河來了，大家都在水裡游！' },
        { char: '泡', emoji: '🫧', by: 'waveelephant', hint: '泡，三點水！', text: '水來了，好多泡泡！', ok: true },
      ] },
      { id: 'wolf', text: '火牙狼來了，偷字怪躲起來！' },
      { id: 'where', text: '他躲在哪裡？' },
      { id: 'last', ask: '用＿找他！', options: [
        { char: '燈', emoji: '💡', by: 'firewolf', hint: '燈，火字旁！', text: '燈亮了，他在包子裡！', ok: true },
        { char: '火', emoji: '🔥', by: 'firewolf', hint: '火，整個字一起來！', text: '火來了，包子熱了，大家吃！', ok: true },
        { char: '包', emoji: '🥟', by: 'firewolf', hint: '包，包字頭！', text: '他愛吃包子，自己出來了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-30 大魔王系列第五本（完結）：三個從天上掉下來撞成一個，一口吃掉太陽。誰都太小了，大家就合成一個「大人」：
    // 一撇一捺兩條腿站起來，爸爸是頭，楊捷睿坐在最上面。用力一打，太陽飛出來，魔王又變回三個小的，鞠躬說對不起。
    // 三個結局是夜市：臭臭的豆（臭豆腐）、咬了一口的大餅、雪山那麼高的冰。
    id: 'superking', after: 'threekings', reelCover: true, title: '超大魔王', hero: 'megaking', emoji: '😈', echo: 'megaking', music: 'adventure',
    pages: [
      { id: 'fall', text: '三個魔王從天上掉下來了！' },
      { id: 'merge', text: '他們撞在一起，變成一個了！' },
      { id: 'sun', text: '他一口吃了太陽，天黑了！' },
      { id: 'fight', ask: '叫＿來打他！', all: true, options: [
        { char: '豹', emoji: '🐆', by: 'comet', hint: '豹，豸字旁！', text: '豹太快，跑到他的嘴裡了！' },
        { char: '象', emoji: '🐘', by: 'waveelephant', part: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], hint: '象，整個字一起來！', text: '象的水，都變成雲了！' },
      ] },
      { id: 'small', text: '他太大了，大家都太小！' },
      { id: 'join', ask: '大家變成一個大＿！', options: [
        { char: '球', emoji: '🎳', by: 'yang', hint: '球，左邊王！', text: '魔王把大球丟出去了！' },
        { char: '人', emoji: '💪', by: 'yang', hint: '人，整個字一起來！', text: '大家變成一個大人！', ok: true },
      ] },
      { id: 'stand', text: '大人站起來，好高好大！' },
      { id: 'push', text: '魔王和大人推來推去！' },
      { id: 'final', ask: '＿他的大肚子！', options: [
        { char: '親', emoji: '💋', by: 'eric', hint: '親，右邊見！', text: '魔王臉紅了，笑到停不了！' },
        { char: '打', emoji: '☀️', by: 'eric', hint: '打，提手旁！', text: '用力一打，太陽飛出來了！', ok: true },
      ] },
      { id: 'light', text: '天亮了，又變成三個小魔王！' },
      { id: 'sorry', text: '三個魔王說，對不起！' },
      { id: 'hungry', text: '打了一天，大家都餓了。' },
      { id: 'last', ask: '魔王做＿給大家吃！', options: [
        { char: '豆', emoji: '🫘', by: 'stinkking', hint: '豆，整個字一起來！', text: '臭臭的豆，大家說好好吃！', ok: true },
        { char: '餅', emoji: '🥧', by: 'mawking', hint: '餅，食字旁！', text: '好大的餅，大嘴先吃一口！', ok: true },
        { char: '冰', emoji: '🍧', by: 'ironking', hint: '冰，兩點水！', text: '好多冰，變成一個大雪山！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-30 大魔王系列第四本：三個一起回來（小不點吃了「大」、毛球又去玩土、蟲把鐵甲裝回去），把爸爸帶走，誰去打都打不過。
    // 楊捷睿沒有打，只問一句「你們誰最大？」，三個就自己吵起來、疊高高、打成一團，累到抱在一起睡著。
    // 三個結局都把他們送到天上——下一本就從天上掉下來。
    id: 'threekings', after: 'ironwall', reelCover: true, title: '三個魔王', hero: 'mawking', emoji: '👑', echo: 'ironking', music: 'adventure',
    pages: [
      { id: 'back', text: '三個魔王都回來了！' },
      { id: 'dad', text: '他們把爸爸帶走了！' },
      { id: 'save', text: '大家快去找爸爸！' },
      { id: 'send', ask: '叫＿去打！', all: true, options: [
        { char: '龜', emoji: '🐢', by: 'ironturtle', hint: '龜，整個字一起來！', text: '他們把龜丟來丟去！' },
        { char: '龍', emoji: '🐲', by: 'dragonking', hint: '龍，整個字一起來！', text: '大嘴把龍的水都喝了！' },
      ] },
      { id: 'ask', text: '楊捷睿問，你們誰最大？' },
      { id: 'most', ask: '看看誰最＿！', options: [
        { char: '呆', emoji: '🤪', by: 'yang', hint: '呆，上面口！', text: '三個都好呆，大家都笑了！' },
        { char: '高', emoji: '🗼', by: 'yang', hint: '高，整個字一起來！', text: '一個坐一個，好高好高！', ok: true },
      ] },
      { id: 'crash', text: '太高了，都掉下來了！' },
      { id: 'fight', text: '三個魔王打起來了！' },
      { id: 'catch', ask: '快＿爸爸！', options: [
        { char: '丟', emoji: '☁️', by: 'strongman', hint: '丟，整個字一起來！', text: '爸爸又飛上天了！' },
        { char: '接', emoji: '💗', by: 'strongman', hint: '接，提手旁！', text: '接到了！爸爸回來了！', ok: true },
      ] },
      { id: 'tired', text: '三個魔王打到累了。' },
      { id: 'sleep', text: '他們抱在一起睡了！' },
      { id: 'away', text: '快把他們送走！' },
      { id: 'last', ask: '送他們到＿上！', options: [
        { char: '月', emoji: '🌙', by: 'flydragon', hint: '月，整個字一起來！', text: '月公公聞到，臉都綠了！', ok: true },
        { char: '雲', emoji: '🌧️', by: 'flydragon', hint: '雲，雨字頭！', text: '雲飛不動了，好累！', ok: true },
        { char: '星', emoji: '⭐', by: 'flydragon', hint: '星，上面日！', text: '他們坐在星星上，下不來了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-30 大魔王系列第三本：又高又硬，大力士打到手腫、忍者的星星全彈回來、石頭人丟出去的頭飛走了。
    // 可是肚子上有一扇小門，裡面是一隻戴皇冠的小毛蟲在開他。控制台的按鈕是字：打「睡」，鐵甲就睡了（打「飛」會飛到月亮）。
    // 蟲沒有家了，哭；鐵甲做成車、龍、家，三個結局他都不用再裝大。
    id: 'ironwall', after: 'stinky', reelCover: true, title: '鐵甲魔王', hero: 'ironking', emoji: '🚪', echo: 'ironking', music: 'adventure',
    pages: [
      { id: 'sound', text: '什麼聲音這麼大？' },
      { id: 'come', text: '鐵甲魔王來了！' },
      { id: 'hurt', text: '大力士打他，手好痛！' },
      { id: 'throw', ask: '丟＿打他！', all: true, options: [
        { char: '星', emoji: '⭐', by: 'shinobi', hint: '星，上面日！', text: '忍者丟星，星都飛回來了！' },
        { char: '頭', emoji: 'prop:golem-head', by: 'golem', hint: '頭，右邊頁！', text: '石頭人丟頭，頭飛走了！' },
      ] },
      { id: 'door', text: '他的肚子上有一個門！' },
      { id: 'bait', ask: '在門口放＿！', options: [
        { char: '蜂', emoji: '🐝', by: 'yang', hint: '蜂，虫字旁！', text: '蜂飛進去，魔王跳來跳去！' },
        { char: '糖', emoji: '🍭', by: 'yang', hint: '糖，米字旁！', text: '門開了，一隻小手拿了糖！', ok: true },
      ] },
      { id: 'bug', text: '裡面是一隻小小的蟲！' },
      { id: 'words', text: '裡面有好多字，打哪一個？' },
      { id: 'button', ask: '快打＿這個字！', options: [
        { char: '飛', emoji: '🚀', by: 'yang', hint: '飛，整個字一起來！', text: '鐵甲飛上天，撞到月亮了！' },
        { char: '睡', emoji: '💤', by: 'yang', hint: '睡，目字旁！', text: '鐵甲睡了，不動了！', ok: true },
      ] },
      { id: 'fall', text: '鐵甲都掉下來了！' },
      { id: 'king', text: '蟲說，我是最大的魔王！' },
      { id: 'cry', text: '蟲哭了，他沒有家了。' },
      { id: 'last', ask: '用鐵甲做＿！', options: [
        { char: '車', emoji: '🏎️', by: 'strongman', hint: '車，整個字一起來！', text: '做成大車，蟲來開！', ok: true },
        { char: '龍', emoji: '🐉', by: 'strongman', hint: '龍，整個字一起來！', text: '做成鐵龍，大家坐上去！', ok: true },
        { char: '家', emoji: '🏠', by: 'strongman', hint: '家，寶蓋頭！', text: '做成家，好多蟲來住！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-30 大魔王系列第二本：好臭，大家先看爸爸的腳。臭臭魔王從來沒洗過澡，最怕水；雷公一打雷，臭氣整個燒起來，大家都黑了。
    // 大腳怪跟他比臭。一洗，毛裡掉出一座小山的東西，連小偷都躲在裡面。洗完是一顆白白的大毛球，
    // 他愛上洗泡泡不出來，換大家排隊排到臭了。
    id: 'stinky', after: 'bigmouth', reelCover: true, title: '臭臭魔王', hero: 'stinkking', emoji: '🧦', echo: 'stinkking', music: 'adventure',
    pages: [
      { id: 'smell', text: '什麼東西這麼臭？' },
      { id: 'come', text: '臭臭魔王來了！' },
      { id: 'down', text: '花都低頭，鳥也掉下來了！' },
      { id: 'hit', ask: '用＿打他！', all: true, options: [
        { char: '花', emoji: '💐', by: 'bunny', hint: '花，草字頭！', text: '他聞一聞花，花就黑了！' },
        { char: '雷', emoji: '⚡', by: 'thunder', hint: '雷，雨字頭！', text: '雷打到臭氣，大家都黑了！' },
      ] },
      { id: 'foot', text: '大腳怪說，我的腳也很臭！' },
      { id: 'call', ask: '叫＿來洗他！', options: [
        { char: '牛', emoji: '🐄', by: 'yang', hint: '牛，整個字一起來！', text: '牛用嘴洗他，牛也臭了！' },
        { char: '雨', emoji: '🌧️', by: 'thunder', hint: '雨，整個字一起來！', text: '大雨來了，魔王好怕水！', ok: true },
      ] },
      { id: 'things', text: '他的毛裡掉出好多東西！' },
      { id: 'thief', text: '小偷也躲在他的毛裡！' },
      { id: 'wash', ask: '快幫他洗＿！', options: [
        { char: '牙', emoji: '🪥', by: 'hippo', hint: '牙，整個字一起來！', text: '牙白了，可是嘴好臭！' },
        { char: '頭', emoji: '🧼', by: 'hippo', hint: '頭，右邊頁！', text: '好多泡泡，他變白了！', ok: true },
      ] },
      { id: 'clean', text: '他是一個白白的大毛球！' },
      { id: 'more', text: '他說，洗泡泡真好玩！' },
      { id: 'queue', text: '他不出來，大家都臭了！' },
      { id: 'last', ask: '大毛球最愛＿！', options: [
        { char: '抱', emoji: '💗', by: 'fluffking', hint: '抱，提手旁！', text: '大家去抱他，人都不見了！', ok: true },
        { char: '蝶', emoji: '🦋', by: 'fluffking', hint: '蝶，虫字旁！', text: '好多蝶飛到他的頭上！', ok: true },
        { char: '土', emoji: '👣', by: 'fluffking', hint: '土，整個字一起來！', text: '他又去玩土，又臭了！', ok: true },
      ] },
    ],
  },
  {
    // 2026-12-30 大魔王系列第一本：開車出門，前面的「山洞」有牙齒，讀的人先看到。大嘴魔王吃什麼字就變成什麼——
    // 吃蛙變大蛙（跳到停不了）、吃豹變成豹（跑太快撞山）、吃了大山就變成山。爸爸在他肚子裡開車、睡覺、跳床。
    // 贏的辦法是讀字：給他吃「小」。變小以後連爸爸的腳都咬不動，哭了；三個結局都是他有東西吃、不搗蛋了。
    id: 'bigmouth', reelCover: true, title: '大嘴魔王', hero: 'mawking', emoji: '👅', echo: 'mawking', music: 'adventure',
    pages: [
      { id: 'cave', text: '前面有一個大山洞！' },
      { id: 'mouth', text: '不是山洞，是大嘴魔王！' },
      { id: 'eaten', text: '他一口吃了車，也吃了爸爸！' },
      { id: 'feed', ask: '給他吃＿！', all: true, options: [
        { char: '蛙', emoji: '🐸', by: 'yang', hint: '蛙，虫字旁！', text: '他變成大蛙，跳到停不了！' },
        { char: '豹', emoji: '🐆', by: 'yang', hint: '豹，豸字旁！', text: '他變成豹，跑太快撞到山！' },
      ] },
      { id: 'drive', text: '爸爸在他的肚子裡開車！' },
      { id: 'inside', ask: '爸爸在裡面＿！', options: [
        { char: '睡', emoji: '💤', by: 'eric', hint: '睡，目字旁！', text: '爸爸睡了，魔王也想睡了！' },
        { char: '跳', emoji: '👟', by: 'eric', hint: '跳，足字旁！', text: '爸爸一跳，從嘴裡飛出來了！', ok: true },
      ] },
      { id: 'angry', text: '魔王氣了，一口吃了大山！' },
      { id: 'huge', text: '他變成山，頭在雲上面！' },
      { id: 'trick', ask: '快給他吃＿！', options: [
        { char: '大', emoji: '🌙', by: 'yang', hint: '大，整個字一起來！', text: '他變大了，頭撞到月亮了！' },
        { char: '小', emoji: '👑', by: 'yang', hint: '小，整個字一起來！', text: '他變小了，小小的一個！', ok: true },
      ] },
      { id: 'tiny', text: '大嘴魔王只有蟲那麼大！' },
      { id: 'bite', text: '他想吃爸爸，可是嘴太小！' },
      { id: 'cry', text: '他哭了，他的肚子好餓。' },
      { id: 'last', ask: '給他一個＿！', options: [
        { char: '豆', emoji: '🫘', by: 'yang', hint: '豆，整個字一起來！', text: '一個豆，他吃了三天！', ok: true },
        { char: '餅', emoji: '🍪', by: 'yang', hint: '餅，食字旁！', text: '他住在餅裡，吃到睡了！', ok: true },
        { char: '蛋', emoji: '🐣', by: 'yang', hint: '蛋，下面虫！', text: '小鴨出來了，叫他媽媽！', ok: true },
      ] },
    ],
  },
]

export const STORIES = SHARE ? ALL_STORIES.filter((s) => !HOME_STORIES.includes(s.id)) : ALL_STORIES

export const storyById = (id) => STORIES.find((s) => s.id === id)

/** 封面那張圖（跟劇本裡角色的寫法一樣：'hero:<id>/<姿勢>' 或 'prop:<名字>'）。open＝打得開、讀完了，用開心的那張 */
export const coverOf = (story, open = true) => story.cover?.[open ? 'happy' : 'idle'] ?? `hero:${story.hero}/${open ? 'happy' : 'idle'}`

/** 多音字只准出現在這幾個名字與固定的詞裡（唸法是固定的）：檢查多音字前先把它們拿掉 */
export const STORY_NAMES = ['孫悟空', '生日快樂', '地上']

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

/** 句子裡小主角的名字（就是 src/lib/playerName.ts 的 AUTHOR_NAME；給別人的版本打包時兩邊一起換掉，見 vite.config.ts） */
const NAME = '楊捷睿'

/**
 * 一本故事用到的所有字（不含標點與空格）：都要在字庫裡，不然書架不放這一本。
 * 給別人的版本不算名字那幾個字：那是家長自己填的，字庫裡沒有是正常的，不能因為這樣少掉十三本書。
 */
export function storyChars(story) {
  const texts = [story.title, ...story.pages.flatMap((page) => (isChoice(page) ? [page.ask, ...page.options.flatMap((o) => [o.char, o.text])] : [page.text]))]
  const all = SHARE ? texts.join('').replaceAll(NAME, '') : texts.join('')
  return [...new Set([...all].filter((c) => !/[。！？，＿\s]/.test(c)))]
}

/** 一個字會打開哪幾本（今天的新字優先挑這種字，src/play/today.ts） */
export const storiesNeeding = (char) => STORIES.filter((s) => choiceChars(s).includes(char))

/**
 * 只唸不顯示的固定句子（他讀不到畫面上的說明，要唸出來）。
 * 畫面上要他讀的只有故事本身；這幾句是旁邊帶路的人講的話，不受「只用字庫的字」限制。
 */
export const STORY_FIXED = {
  storyEncore: '想換個結局嗎？按彩虹，再選一個字！',
  storyAlbum: '按箭頭回到貼紙簿。',
  storyReview: '還記得嗎？聽一聽，找出這個字！',
  storyListen: '聽一聽，找出這個字！',
  gateHello: '過三關，再看故事！',
  gatePicture: '看看這個字，是哪一張圖？',
  gateFill: '聽一聽，少了哪一個字？',
  gateHere: '是這個！按一下！',
  gateAgain: '剛剛那一題，再試一次！',
  gatePass: '過關了！去看故事！',
  shelfBooks: '故事書', shelfBonus: '加演版', shelfParts: '部首劇場',
  storyHello: '歡迎來到故事屋！挑一本來讀！',
  storyChoose: '換你決定！讀讀看，選一個字！',
  storyChooseShort: '你來選！',
  storyPush: '按住它，用力推回去！',
  storyAloud: '換你唸給他聽！按一下，大聲唸！',
  storyEcho: '聽！他學你說話！',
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
  const out = new Set([...Object.values(SHELF_VOICE), ...Object.values(EXTRAS).flatMap((e) => [e.title, ...e.lines]), ...Object.values(STORY_FIXED), ...Object.values(BONUSES).flatMap(bonusLines)])
  for (const story of STORIES) {
    out.add(story.title)
    for (const page of story.pages) {
      if (!isChoice(page)) { out.add(page.text); continue }
      if (askLead(page)) out.add(askLead(page))
      for (const o of page.options) { out.add(filled(page, o)); out.add(o.text); if (o.hint) out.add(o.hint) }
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
