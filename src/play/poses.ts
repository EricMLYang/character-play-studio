/**
 * 角色 rig：讓 public/hero/ 裡那些站著不動的 PNG「活」起來。
 *
 * 好的幼兒 App 裡，角色是陪你玩的人：一直在呼吸、會看你的手指、你答對他跳起來、
 * 你點錯他歪頭想一下（不是生氣）。這裡只放資料與純函式，畫面在 Buddy.tsx。
 *
 * 每位主角有幾張姿勢圖（idle、happy、surprised、dizzy…，`npm run hero` 或 `npm run hero:cut` 產生的），
 * 但不是每位都有同一組：反應要換姿勢時，先找這位有沒有那張，沒有就退回 idle，只靠動作演。
 */

import CUSTOM_HEROES from './custom-heroes.json' with { type: 'json' }
import { HOME_HEROES, SHARE } from '../../shared/edition.mjs'

/** public/hero/<id>/ 底下有哪些姿勢（tests/stage.test.mjs 會跟資料夾對一次，不會寫錯）。
 *  Studio「角色九宮格 → 上傳圖片做新角色」做出來的明星由伺服器寫進 custom-heroes.json，不用手改這裡。 */
const BUILT_IN: Record<string, string[]> = {
  boomfrog: ['angry', 'back', 'blow', 'bow', 'cold', 'croak', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'know', 'kick', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'ready', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sniff', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  ironturtle: ['angry', 'back', 'balance', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'know', 'kick', 'laugh', 'lift', 'listen', 'lookup', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'ready', 'scared', 'shell', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  alien: ['beam', 'dizzy', 'empty', 'happy', 'idle', 'saucer', 'surprised'],
  astronaut: ['dizzy', 'float', 'happy', 'idle', 'salute', 'surprised'],
  // 大腳怪（2026-11-30，主角館的通用詞）：A、B 表跟大家同一套，C 表九格全是他的招牌（tiptoe 踮大腳偷溜、hide 蹲著遮眼「你看不到我」、sole 抬腳看腳底、
  // ouch 抱腳單腳跳喊痛、stomp 用力一跺（同共用的 stomp）、wiggle 坐著翹腳動腳趾、tickle 腳底被搔癢笑翻、blush 害羞拿圍巾遮臉、show 秀出大腳亮相）；
  // 另有 G 表「半夜小聲走」（2026-12-01，故事屋「小聲走」）：sleep 側躺睡、thirsty 好渴吐舌頭、freeze 走到一半僵住、shh 比噓、handstand 倒立用手走、kneel 用膝蓋跪著走、
  // scoot 坐地被往前推、drink 捧水喝、burp 打超大的嗝；D、E、F 表還沒生，那些共用姿勢先借最接近的一張（bigfoot.cut.json 的 fallback）
  bigfoot: ['angry', 'back', 'blow', 'blush', 'bow', 'burp', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drink', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'freeze', 'full', 'giggle', 'handstand', 'happy', 'hide', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'kneel', 'know', 'laugh', 'lift', 'listen', 'ouch', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'scoot', 'shh', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sole', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'thirsty', 'throw', 'tickle', 'tiptoe', 'tired', 'wait', 'walk', 'wave', 'wiggle', 'yawn'],
  bot: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'extend', 'fall', 'flat', 'flee', 'full', 'giggle', 'glitch', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  brick: ['dizzy', 'happy', 'idle', 'march', 'stack', 'surprised'],
  bunny: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'leap', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'ready', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 小偷（2026-12-04，主角館的通用詞）：深藍灰色、奶油白嘴邊與白襪子、亮黃大眼睛、酒紅色布眼罩、黑白橫條紋上衣的貓小偷。A、B 表跟大家同一套（空手、背上沒有布袋），
  // C 表九格全是他的招牌、**都背著芥末黃補丁布袋**（sack 背著鼓鼓的布袋踮腳偷溜、whistle 吹口哨裝沒事、grab 往前撲一把抓（手上空的）、snicker 摀嘴偷笑、
  // pinned 尾巴被壓住拉不走（尾巴往右拉直貼地）、lookup 仰頭往上看「咦？」、getaway 背著布袋拔腿逃、freeze 被抓到雙手舉高僵住、show 布袋扛肩上比 V 亮相）；
  // 另有 G 表「摸黑」（2026-12-05，故事屋「小偷摸到什麼」）：grope 瞇眼伸手摸黑、heave 抱著大東西用力抬、slimed 全身滴口水、splat 大字形撞扁、bucket 提一桶水快跑、
  // tired 彎腰吐舌喘、sleep 側躺蜷著睡、sneaksack 肩上甩著空布袋比噓偷溜、insack 整隻裝在自己的布袋裡；
  // H 表「過河」（2026-12-06，故事屋「小偷要過河」）：ride 跨坐、carry 開心抱著大東西、runhold 抱著東西跑、wet 全身濕透、stung 屁股被叮彈起來、
  // dangle 吊在半空、flail 在水裡掙扎、blush 被親、tug 拔河；
  // D、E、F 表還沒生，那些共用姿勢先借 A、B 表最接近的一張（burglar.cut.json 的 fallback；不借 C 表，共用姿勢才不會冒出布袋）
  burglar: ['angry', 'back', 'blow', 'blush', 'bow', 'bucket', 'carry', 'cold', 'cry', 'dangle', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flail', 'flat', 'flee', 'freeze', 'full', 'getaway', 'giggle', 'grab', 'grope', 'happy', 'heave', 'hold', 'hot', 'hug', 'hungry', 'idle', 'insack', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'lookup', 'peek', 'pinned', 'point', 'ponder', 'pull', 'push', 'reach', 'ride', 'runhold', 'sack', 'scared', 'show', 'sleep', 'slimed', 'slip', 'smug', 'sneak', 'sneaksack', 'sneeze', 'snicker', 'sour', 'spicy', 'splat', 'stinky', 'stomp', 'stung', 'surprised', 'think', 'throw', 'tired', 'tug', 'wait', 'walk', 'wave', 'wet', 'whistle', 'yawn'],
  // 偷字怪系列（2026-12-29，故事屋五本連著看）：五位都是 A、B 表跟大家同一套，C 表九格是招牌動作；D～F 表沒生，共用姿勢先借最接近的一張（各自的 cut.json 的 fallback）。
  // 火牙狼（部件「火」）：ready 蓄力、slash 雙刃斬、dash 衝刺、torch 舉火、sniff 聞、out 火熄了、kneel 單膝伸手、jump 騰空、show 亮相
  firewolf: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'kneel', 'know', 'laugh', 'lift', 'listen', 'out', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'ready', 'scared', 'show', 'slash', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sniff', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'torch', 'wait', 'walk', 'wave', 'yawn'],
  // 大浪象（部件「氵」）：inhale 吸飽水、blast 鼻子往前噴、spout 鼻子朝天噴、frozen 鼻子結冰、stomp、lift 雙手托高、swim、sit、show（水都沒畫，劇本自己加）
  waveelephant: ['angry', 'back', 'blast', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'frozen', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'inhale', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'show', 'sit', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'spout', 'stinky', 'stomp', 'surprised', 'swim', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 鐵手猴（部件「扌」）：charge、punch、catch、push、pull、hug、build、hang 倒掛、show；G 表 bare 開頭九張是鐵手套跑掉、露出小手
  ironmonkey: ['angry', 'back', 'bare', 'bare-build', 'bare-happy', 'bare-kind', 'bare-push', 'bare-run', 'bare-shock', 'bare-shout', 'bare-think', 'blow', 'bow', 'build', 'catch', 'charge', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'hang', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'punch', 'push', 'reach', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 飛腿鹿（部件「⻊」）：ready、kick、dash、leap、brake 煞車、ball 縮成球滾、stuck 角卡住、help 伸手拉人、show
  swiftdeer: ['angry', 'back', 'ball', 'blow', 'bow', 'brake', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'help', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'leap', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'ready', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'stuck', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 偷字怪（反派，其實是沒寫完的「我」）：grab、loot 舉起偷來的部件、flee、melt 融成一灘、sad、hide 包成一團、write 拿大毛筆、unmask／show 拿下面具（最後一本〈我是誰〉才露臉，前四本別用）
  inkthief: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'grab', 'happy', 'hide', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'loot', 'melt', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'sad', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'unmask', 'wait', 'walk', 'wave', 'write', 'yawn'],
  cape: ['dizzy', 'fly', 'happy', 'idle', 'pose', 'surprised'],
  car: ['broken', 'dizzy', 'fast', 'happy', 'idle', 'surprised'],
  dino: ['dizzy', 'dizzy-hot', 'doze', 'happy', 'idle', 'reach', 'roar', 'roar-hot', 'surprised', 'surprised-hot'],
  // 海龍王（2026-12-04，主角館的公版人物）：龍頭人身的 Q 版老龍王，青藍色的臉和手、金色鹿角、兩條捲捲的白色長龍鬚、金冠鑲一顆大珍珠、大紅金邊龍袍、玉帶、青藍色龍尾巴。
  // A、B 表跟大家同一套，C 表九格全是他的招牌（windup 抬腳預備跺、stomp 用力一跺（同共用的 stomp）、stroke 得意捻鬍鬚、leap 跳到半空準備全力一跺、
  // thud 落地太用力金冠被震飛、gape 仰頭嚇呆、bald 抱著光頭好丟臉、catch 雙手往上接東西、show 得意亮相；thud、gape、bald、catch 四張頭上沒有金冠）；
  // G 表「比大小」（2026-12-05，故事屋「誰最大」）：fangs 亮大尖牙、frizz 被電到毛全炸起來、strain 用力想、bighead 頭脹成大氣球、charred 焦黑、wail 大哭噴水柱、rolllaugh 打滾大笑、sitdaze 坐地頭暈、tumble 翻跟斗
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（dragonking.cut.json 的 fallback；jump 借 C 表的 leap，其他都借 A、B 表）
  dragonking: ['angry', 'back', 'bald', 'bighead', 'blow', 'bow', 'catch', 'charred', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'fangs', 'flat', 'flee', 'frizz', 'full', 'gape', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'leap', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'rolllaugh', 'scared', 'show', 'sitdaze', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'strain', 'stroke', 'surprised', 'think', 'throw', 'thud', 'tired', 'tumble', 'wail', 'wait', 'walk', 'wave', 'windup', 'yawn'],
  firefighter: ['dizzy', 'happy', 'hose', 'idle', 'ladder', 'surprised'],
  // 飛龍（2026-12-08，主角館的通用詞）：Q 版圓滾滾的向日葵黃小飛龍，奶油白橫紋肚子、珊瑚紅的大翅膀與心形尾巴尖，戴咖啡色皮革飛行員帽、額頭推著銀框淺藍鏡片的圓護目鏡、圍白色短絲巾。
  // A、B 表跟大家同一套（翅膀半收在背後），C 表九格全是他的招牌（fly 全速平飛、climb 拚命拍翅膀往上爬、brake 半空急煞（翅膀往前兜風、腳往前伸）、
  // splat 撞扁貼在看不見的牆上（正面、大字形）、plunge 頭下腳上往下栽、carry 腳往下伸抓東西飛（腳下空的）、ride 趴低讓人騎（背平平的）、roll 翅膀包住全身縮成球翻滾、show 張開翅膀比讚亮相）；
  // D、E、F 表還沒生，那些共用姿勢先借 A、B 表最接近的一張（flydragon.cut.json 的 fallback）。不噴火；跟 flyking（人馬機器人）、rex、dragonking 是不同角色
  flydragon: ['angry', 'back', 'blow', 'bow', 'brake', 'carry', 'climb', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'fly', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'plunge', 'point', 'ponder', 'pull', 'push', 'reach', 'ride', 'roll', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'splat', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 石頭人（2026-11-30，主角館的通用詞）：A、B 表跟大家同一套，C 表九格全是他的招牌（itch 鼻子癢、sneeze 打噴嚏（同共用的 sneeze）、pile 散成一堆、
  // upside 組錯上下顛倒、ears 手長在頭頂、ball 縮成大圓石、cradle 捧著東西、freeze 不敢動、show 得意亮相）；
  // 另有 G 表「沒有頭」（2026-12-01，故事屋「頭飛走了」）：headless 站好、grope 伸手亂摸著走、nohead-shock 嚇一跳、shrug 攤手、pat 摸脖子找頭、nohead-cradle 雙手捧在胸前、
  // swat 在頭頂上亂揮趕蟲、nohead-lift 雙手舉高托著、nohead-sit 一屁股坐地（單獨一顆頭是道具圖 prop:golem-head*）；
  // H 表「睡覺」（2026-12-01，故事屋「石頭人睡了」）：sleep 縮成大圓石睡著、nap-giggle 睡夢中咯咯笑、nap-lick 伸舌頭舔、nap-snore 張大嘴打呼、nap-frown 皺眉伸手遮眼、
  // wake 坐起來揉眼睛、yawn 伸懶腰打哈欠、peer 搔頭往左下看、sit-sleep 坐著又睡著；D、E、F 表還沒生，那些共用姿勢先借最接近的一張（golem.cut.json 的 fallback）
  golem: ['angry', 'back', 'ball', 'blow', 'bow', 'cold', 'cradle', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'ears', 'eat', 'fall', 'flat', 'flee', 'freeze', 'full', 'giggle', 'grope', 'happy', 'headless', 'hold', 'hot', 'hug', 'hungry', 'idle', 'itch', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'nap-frown', 'nap-giggle', 'nap-lick', 'nap-snore', 'nohead-cradle', 'nohead-lift', 'nohead-shock', 'nohead-sit', 'pat', 'peek', 'peer', 'pile', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'show', 'shrug', 'sit-sleep', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'swat', 'think', 'throw', 'tired', 'upside', 'wait', 'wake', 'walk', 'wave', 'yawn'],
  // 河馬（2026-12-10，主角館的通用詞）：Q 版圓滾滾的暖桃粉色小河馬，又寬又方的大嘴巴、兩顆大門牙，穿紅白橫條紋老式連身泳衣、腰上套黃色小鴨子游泳圈、頭頂綁淺藍頭巾蝴蝶結。
  // A、B 表跟大家同一套（空手），C 表九格全是他的招牌（gape 嘴巴張到最大（嘴裡空的）、yawn 往後仰打超大哈欠、sit 一屁股重重坐地（衝擊線）、cannonball 縮成一顆球撲通跳水、
  // soak 泡在水裡只露頭頂（下緣一圈淺藍水面）、spout 從嘴巴往上噴水柱（身體畫得比較小）、float 仰躺漂著、doze 站著抱著游泳圈打瞌睡、show 比讚亮相）；
  // G 表「大嘴巴」（2026-12-10，故事屋「河馬的大嘴」）：cave 系列（嘴巴張成橫的大山洞）、achoo、sniff、balance。
  // H 表「坐著玩」（2026-12-11，故事屋「河馬玩木板」）：沒有衝擊線的坐姿 ride、ride-up、sit-look、sit-bounce、sit-sulk、sit-yell、sit-tired，加上半空中的 fly（大字形）、drop（屁股朝下往下掉）。
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（hippo.cut.json 的 fallback：sleep 借 doze、eat 借 gape、fall 借 sit、sneeze 借 G 表的 achoo，其他借 A、B 表）。跟 pig（豬探長）、monster 是不同角色
  hippo: ['achoo', 'angry', 'back', 'balance', 'blow', 'bow', 'cannonball', 'cave', 'cave-cross', 'cave-giggle', 'cave-inhale', 'cave-itch', 'cave-max', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'drop', 'duck', 'eat', 'fall', 'flat', 'flee', 'float', 'fly', 'full', 'gape', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'ride', 'ride-up', 'scared', 'show', 'sit', 'sit-bounce', 'sit-look', 'sit-sulk', 'sit-tired', 'sit-yell', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sniff', 'soak', 'sour', 'spicy', 'spout', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  monster: ['dizzy', 'happy', 'idle', 'oops', 'roar', 'sleep', 'stuffed', 'surprised'],
  mouse: ['angry', 'back', 'blow', 'bow', 'cheese', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stance', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  ninja: ['dizzy', 'happy', 'hide', 'idle', 'surprised', 'throw'],
  // 天馬（2026-11-30，主角館的通用詞）：四隻腳的 Q 版小馬。A、B 表的姿勢名與意思跟大家同一套（清單改寫成四腳演得出來的樣子），C 表九格全是他的招牌（ready 蹲低預備起跑、
  // dash 四蹄騰空全速跑（同共用的 dash）、flap 拚命拍小翅膀、fly 飛起來得意、lookdown 往下看嚇到、tumble 肚子朝上往下掉、plunge 倒栽蔥屁股朝天、pant 趴著喘、show 後腳站立亮相）；
  // 另有 G 表「吃」（2026-12-01，故事屋「天馬好餓」）：eat 張大嘴咬、chew 鼓臉頰嚼、drool 流口水、hungry 肚子餓、full 吃撐坐著、burp 打嗝、gulp 一口吞下、bow 跪下道歉、yum 舔嘴巴；
  // D、E、F 表還沒生，其他共用姿勢先借最接近的一張（pegasus.cut.json 的 fallback）
  pegasus: ['angry', 'back', 'blow', 'bow', 'burp', 'chew', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flap', 'flat', 'flee', 'fly', 'full', 'giggle', 'gulp', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'lookdown', 'pant', 'peek', 'plunge', 'point', 'ponder', 'pull', 'push', 'reach', 'ready', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'tumble', 'wait', 'walk', 'wave', 'yawn', 'yum'],
  // 大力士（2026-11-30，主角館的通用詞）：老派馬戲團的大力士。A、B 表跟大家同一套，C 表九格全是他的招牌（flex 秀二頭肌、squat 深蹲抓槓、press 單手舉過頭（手上空的）、
  // easy 雙手舉過頭打哈欠（手上空的）、strain 舉到臉漲紅腿發抖、crushed 被壓扁趴地只露手腳、eek 嚇到跳起來抱住自己、peek 躲著偷看（同共用的 peek）、show 雙手秀二頭肌亮相）；
  // 另有 G 表「開門」（2026-12-01，故事屋「門打不開」）：kick 一腳往前踢高、headbutt 低頭用光頭撞、grin 咧嘴亮出兩排大白牙、bite 用牙咬住往後拉、pull 雙手往後拉、
  // poke 一根手指輕輕推（小指翹起來）、gape 下巴掉下來傻眼、squeeze 被左右擠扁、facepalm 拍額頭好糗；
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（strongman.cut.json 的 fallback）
  strongman: ['angry', 'back', 'bite', 'blow', 'bow', 'cold', 'crushed', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'easy', 'eat', 'eek', 'facepalm', 'fall', 'flat', 'flee', 'flex', 'full', 'gape', 'giggle', 'grin', 'happy', 'headbutt', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'poke', 'ponder', 'press', 'pull', 'push', 'reach', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'squat', 'squeeze', 'stinky', 'stomp', 'strain', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 八個固定明星（豬探長、花生、小老鼠、楊捷睿、狗狗警長；2026-11 新加的小恐龍 rex、兔子女孩 bunny、小機器人 bot）：從綠幕姿勢表切（npm run hero:cut -- <主角>，assets/hero-sheets/）。
  // 都有同一套 52 個共用姿勢（A～F 六張表）＋各自兩個招牌姿勢；沒有放大鏡的 think 跟托下巴的 ponder 同一張，警長舊的 run 跟 dash 同一張。
  // 舊主角 dino、robot 是本機模型畫的另一隻恐龍、機器人，跟 rex、bot 無關
  pig: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doubt', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  pirate: ['dizzy', 'happy', 'idle', 'surprised', 'telescope', 'treasure'],
  raccoon: ['angry', 'back', 'blow', 'bow', 'carry', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'salute', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  rex: ['angry', 'back', 'bigStomp', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'roar', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  robot: ['broken', 'dizzy', 'fly', 'happy', 'idle', 'surprised'],
  shark: ['chomp', 'dizzy', 'happy', 'idle', 'spin', 'surprised'],
  sheriff: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'old1', 'old2', 'old3', 'oldHuh', 'oldLaugh', 'oldPoint', 'oldShock', 'oldSleep', 'oldWalk', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'run', 'salute', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'whistle', 'yawn'],
  // 忍者（2026-12-04，主角館的通用詞）：Q 版小男生忍者，正圓的包子臉露在葡萄紫頭巾外面（前緣一撮咖啡色瀏海、細短的咖啡色小眉毛、左臉頰叉字形 OK 繃），葡萄紫忍者服、寬寬的亮黃色長圍巾、米色分趾襪配草鞋。
  // A、B 表跟大家同一套（空手、背上沒有東西），C 表九格全是他的招牌（land 帥氣落地單膝跪、sign 結手印、power 漲紅臉用盡全力結手印、
  // log／ball／bone 變成木頭／紅白皮球／超大骨頭（只露出他的臉和黃圍巾）、slobber 被舔得全身口水、dash 忍者跑（同共用的 dash）、show 金雞獨立比 V 亮相）；
  // D、E、F 表還沒生，那些共用姿勢先借 A、B 表最接近的一張（shinobi.cut.json 的 fallback；不借 C 表，共用姿勢才不會冒出木頭、皮球；sneeze 借 G 表的 achoo）。
  // G 表「忍住」（2026-12-05，故事屋「忍者最會忍」）：still 石像站好、itchy 鼻子癢鬥雞眼、strain 憋到臉紅發抖、frozen 嚇僵瀏海豎起來、achoo 大噴嚏、
  // sitstill 坐著不敢動（腿上空的）、leopard／star／black 變成戴頭巾的小豹／星星／只剩眼睛和黃圍巾的黑影。跟舊主角 ninja、小老鼠 mouse 是不同角色
  shinobi: ['achoo', 'angry', 'back', 'ball', 'black', 'blow', 'bone', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'frozen', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'itchy', 'jump', 'kick', 'know', 'land', 'laugh', 'leopard', 'lift', 'listen', 'log', 'peek', 'point', 'ponder', 'power', 'pull', 'push', 'reach', 'scared', 'show', 'sign', 'sitstill', 'sleep', 'slip', 'slobber', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'star', 'still', 'stinky', 'stomp', 'strain', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 熊貓（2026-12-11，主角館的通用詞；id 是 sleepanda，因為 public/props 已經有 panda）：Q 版圓滾滾的熊貓寶寶，白毛黑耳朵、黑色八字眼圈、黑手黑腳、ω 嘴，
  // 頭戴淺藍睡帽（帽尖垂一顆黃星星小球）、穿橘色短袖連身睡衣褲（胸口一彎白月亮）。A、B 表跟大家同一套（空手），C 表九格全是他的招牌（doze 站著睡著吹大鼻涕泡泡（同共用的 doze）、
  // ball 睡著縮成一顆黑白球（可以滾）、sleep 仰躺打呼（白色 zzz；同共用的 sleep）、yawn 往後仰打超大哈欠（同共用的 yawn）、wake 坐著揉眼睛一眼開一眼閉、
  // pounce 聞到竹子眼睛變星星往前撲（手裡空的）、munch 坐著兩手一上一下抱著啃（手裡空的，竹子另外放）、topple 往後翻倒四腳朝天、show 比讚扶睡帽眨眼亮相）；
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（sleepanda.cut.json 的 fallback：eat 借 munch、drool 借 pounce、tired 借 wake、slip 借 topple，其他借 A、B 表）。
  // 跟道具圖 prop:panda／panda-daze／panda-wave（沒穿衣服的熊貓）是不同隻
  // 山羊（2026-12-11，主角館的通用詞；id 是 climbgoat，因為 public/props 已經有 goat／goat-butt／goat-rear 那隻四腳道具山羊）：Q 版兩腳站的小山羊寶寶，奶油白、往後彎的淺褐小角、長垂耳、山羊鬍，
  // 戴紅色毛線帽（白毛球，角從帽子兩旁穿出來）、黃色三角領巾掛小銅鈴、背藍色登山小背包。A、B 表跟大家同一套（空手），C 表九格全是他的招牌（climb 四腳斜斜往上爬（身下空的）、
  // perch 單腳踮在尖頂上叉腰得意（腳下空的）、bleat 仰頭大叫咩（白色聲波）、charge 低頭扒地準備衝、headbutt 打平往前一頂（額頭前空的）、
  // tug 純側面咬住東西往後拉（嘴前空的）、chew 鼓著臉頰嚼、slide 一屁股往下滑四腳亂踢、show 單腳踮著比讚眨眼亮相）；
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（climbgoat.cut.json 的 fallback：eat／blow／full 借 chew、pull 借 tug、push 借 charge、yawn 借 bleat、slip 借 slide，其他借 A、B 表）
  climbgoat: ['angry', 'back', 'bleat', 'blow', 'bow', 'charge', 'chew', 'climb', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'headbutt', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'perch', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'show', 'sleep', 'slide', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'tug', 'wait', 'walk', 'wave', 'yawn'],
  sleepanda: ['angry', 'back', 'ball', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'munch', 'peek', 'point', 'ponder', 'pounce', 'pull', 'push', 'reach', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'topple', 'wait', 'wake', 'walk', 'wave', 'yawn'],
  // 三頭犬（2026-12-17，主角館的公版人物：希臘神話守大門的三頭犬，照神話自己畫）：四隻腳站的 Q 版三頭小狗寶寶，紫藍色毛茸茸、肚子與口鼻淺一階、寬寬的金項圈。
  // 三顆頭個性不同、從耳朵就分得出來：中間尖耳濃眉小虎牙愛裝兇、左邊垂耳半閉眼愛睡、右邊一耳豎一耳折吐舌頭傻笑貪吃。A、B 表的姿勢名跟大家同一套（四腳演）；
  // C 表九格全是牠的招牌（guard 坐著守門（三種個性：兇、睡、傻）、drool 三顆頭眼睛變星星流口水、tug 三顆頭往三個方向扯（中間咬、左邊睡、右邊玩）、
  // knot 三條脖子打結成麻花頭暈、ball 縮成一顆毛球（可以滾）、chomp 三顆頭一起往左撲咬（嘴前空的）、gnaw 坐著鼓臉頰啃（手和嘴前空的）、sleep 三顆頭一起趴著睡、show 舉前腳大笑亮相）；
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（cerberus.cut.json 的 fallback：eat／blow／full 借 gnaw、dash 借 chomp、pull 借 tug、doze 借 guard、slip 借 flat，其他借 A、B 表）
  cerberus: ['angry', 'back', 'ball', 'blow', 'bow', 'chomp', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'gnaw', 'guard', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'knot', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'tug', 'wait', 'walk', 'wave', 'yawn'],
  // 大力神（2026-12-17，主角館的公版人物：希臘神話裡力氣最大的英雄，照神話自己畫）：大約六歲的 Q 版圓滾滾小男孩，金黃色布做的獅子頭帽（臉四周一圈橘咖啡色鬃毛、
  // 背後短披風垂一條獅子尾巴）、白色短袍、寬金腰帶、綁帶涼鞋。獅子帽的臉跟著他一起做表情。A、B 表跟大家同一套（空手、沒有木棒）；
  // C 表九格是他的招牌，除了 lift 都扛著比身體還粗的大木棒（club 扛在肩上、flick 另一手食指往前一彈（指尖前面空的）、oops 搔頭吐舌冒汗、
  // tiptoe 彎腰踮腳伸一根手指往左下方輕輕碰（指尖前面空的）、eek 嚇得跳起來抱住木棒、slam 兩手把木棒往左前方的地上一敲、gape 木棒立在面前下巴掉下來、
  // lift 兩手空空往上托、show 扛著木棒比讚跟獅子帽一起眨眼）。木棒只在 C 表有，同一段戲別跟 A、B 表混著用。
  // D、E、F 表還沒生，那些共用姿勢先借 A、B 表最接近的一張（hercules.cut.json 的 fallback：sleep／doze 借 smug、push 借 wait、wave／pull 借 reach、flee／duck 借 scared⋯）
  hercules: ['angry', 'back', 'blow', 'bow', 'club', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'eek', 'fall', 'flat', 'flee', 'flick', 'full', 'gape', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'oops', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'show', 'slam', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tiptoe', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 雪人（2026-12-04，主角館的通用詞）：兩顆雪球疊成的 Q 版雪人，紅色小鐵桶當帽子、天藍白條紋圍巾、樹枝手戴橘紅連指手套、紅蘿蔔鼻子，沒有腳。
  // A、B 表跟大家同一套（清單改寫成沒有腳的版本：walk 是底下的雪球往前蹭、flat 是兩顆雪球壓成扁餅），C 表九格全是他的招牌（hot 熱到冒汗搧風（同共用的 hot）、
  // inhale 深吸一大口氣脹一圈、blow 往左吹出一道白色冷風（同共用的 blow，冷風畫在圖上）、chill 閉眼張手享受冷風、panic 抱著桶子尖叫、
  // steam 熱到像水壺（桶子被蒸氣頂起來）、melt 融掉一半（頭上沒有桶子）、puddle 融成一攤水（臉和鼻子、圍巾、手套漂在水上，沒有桶子）、show 比讚眨眼亮相）；
  // 另有 G 表「熱」（2026-12-05，故事屋「雪人好熱」）：headonly 只剩一顆頭（頂著桶子、含淚大叫、下緣滴水）、floe 凍成一塊扁扁的浮冰（臉在冰塊正面）、
  // floe-nonose 同一塊浮冰、鼻子被咬走大哭、short 只剩一顆矮矮圓圓的雪球、short-dizzy 同一顆滾到頭暈、lookdown 在高處往下看（張手保持平衡）、
  // holdup 一手高舉握拳（撐傘，傘另外放）、hug 張開雙手往前抱、cough 被煙嗆到咳嗽；
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（snowy.cut.json 的 fallback）
  snowy: ['angry', 'back', 'blow', 'bow', 'chill', 'cold', 'cough', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'floe', 'floe-nonose', 'full', 'giggle', 'happy', 'headonly', 'hold', 'holdup', 'hot', 'hug', 'hungry', 'idle', 'inhale', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'lookdown', 'melt', 'nn', 'nn-cross', 'nn-cry', 'nn-happy', 'nn-itch', 'nn-proud', 'nn-shock', 'nn-sneeze', 'nn-tickle', 'panic', 'peek', 'point', 'ponder', 'puddle', 'pull', 'push', 'reach', 'scared', 'short', 'short-dizzy', 'show', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'steam', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 雷公（2026-11-30，主角館的公版人物）：A、B 表跟大家同一套，C 表九格全是他的招牌（windup 舉槌、bang 敲鼓、huh 敲完愣住、frenzy 亂敲、
  // ouch 屁股被電、zapped 被劈焦、cover 摀耳朵怕雷、fly 拍翅膀飛、show 得意亮相）；
  // G 表「打東西」（2026-12-01，故事屋「雷公打雷」）：smash 往前下方敲、recoil 被彈回來、wool 裹著羊毛、slump 累癱、hotbutt 屁股著火、blown 被吹飛、soaked 濕透、bump 頭上腫包、drink 仰頭喝雨水；H 表「電太多了」（2026-12-01，故事屋「電太多了」）：send 鼓槌往前伸直送電、bitter 苦到皺臉吐舌、shy 捧臉害羞、oops 抓頭傻笑露牙、cuddle 雙手在胸前抱東西、ride 坐著被載走、dance 單腳跳舞、crackle 全身冒電毛炸開、clap 拍手；I 表「睡覺與打拍子」（2026-12-01，故事屋「一打雷就想跳」）：sleep 坐著睡冒鼻涕泡、snore 坐著仰頭打呼、doze 站著打瞌睡、yawn 打哈欠、tired 黑眼圈累壞、tap 一根手指輕輕點、jump 跳在半空、blur 手快到變成一團旋風、wave 揮手掰掰；J 表「比大小」（2026-12-05，故事屋「誰最大」）：fakefang 閃電假牙、noteeth 沒有牙、strain 用力想、bighead 頭脹成大氣球、wail 大哭噴水柱、rolllaugh 打滾大笑、tumble 翻跟斗、topple 腳太重撲倒、chomp 咬到電自己；D、E、F 表還沒生，那些共用姿勢先借最接近的一張（thunder.cut.json 的 fallback）
  thunder: ['angry', 'back', 'bang', 'bighead', 'bitter', 'blow', 'blown', 'blur', 'bow', 'bump', 'chomp', 'clap', 'cold', 'cover', 'crackle', 'cry', 'cuddle', 'dance', 'dash', 'dizzy', 'doze', 'drink', 'drool', 'duck', 'eat', 'fakefang', 'fall', 'flat', 'flee', 'fly', 'frenzy', 'full', 'giggle', 'happy', 'hold', 'hot', 'hotbutt', 'hug', 'huh', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'noteeth', 'oops', 'ouch', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'recoil', 'ride', 'rolllaugh', 'scared', 'send', 'show', 'shy', 'sleep', 'slip', 'slump', 'smash', 'smug', 'sneak', 'sneeze', 'snore', 'soaked', 'sour', 'spicy', 'stinky', 'stomp', 'strain', 'surprised', 'tap', 'think', 'throw', 'tired', 'topple', 'tumble', 'wail', 'wait', 'walk', 'wave', 'windup', 'wool', 'yawn', 'zapped'],
  // 大嘴魔王（2026-12-30，故事屋「大魔王」系列的壞蛋，自己設計的）：整隻就是一張大嘴的紅色毛怪，藍舌頭、一顆金牙、牛角、歪戴的小皇冠、紫色短披風。A、B 表的姿勢名跟大家同一套；
  // C 表是他的招牌（gape 張到最大、chomp 咬、lick 舌頭往左伸、full 吃撐的大肚子、burp、roar、belly 拍肚子、stuck 卡住、cook 廚師帽）；G 表是「吃了什麼就變什麼」（tiny 一套是變小、frog／leopard／mountain 是變青蛙、豹、山）。
  // D、E、F 表還沒生，那些共用姿勢先借最接近的一張（mawking.cut.json 的 fallback）
  mawking: ['angry', 'back', 'belly', 'blow', 'bow', 'burp', 'chomp', 'cold', 'cook', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'frog', 'frogJump', 'full', 'gape', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'leopard', 'leopardDizzy', 'lick', 'lift', 'listen', 'mountain', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'roar', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'stuck', 'surprised', 'think', 'throw', 'tiny', 'tinyBite', 'tinyCry', 'tinyRun', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 臭臭魔王（2026-12-30，故事屋「大魔王」系列）：一百年沒洗澡，整身橄欖綠的打結長毛，頭上頂著空罐和魚骨頭當皇冠。A、B 表同一套；C 表是招牌（armpit 抬腋下、breath 哈氣、sniff 聞腳、wet 淋濕、foam 泡泡、
  // clean／cleanHappy／cleanLove 洗乾淨以後是一顆白毛球、cook 廚師帽）。洗白以後只能用 clean 開頭的三張，其他都是髒的；D、E、F 表還沒生，先借（stinkking.cut.json 的 fallback）
  stinkking: ['angry', 'armpit', 'back', 'blow', 'bow', 'breath', 'clean', 'cleanHappy', 'cleanLove', 'cold', 'cook', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'foam', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sniff', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'wet', 'yawn'],
  // 鐵甲魔王（2026-12-30，故事屋「大魔王」系列）：整座城堡做成的深紫鐵甲，肚子上有一扇小木門。A、B 表同一套；C 表是招牌（block 抱胸、punchBig 大鐵拳、stompBig 跺腳、dance 失控跳舞、doorPeek 門開一條縫、doorOpen 門打開看得到小蟲在開、
  // broken 散掉、rocket 噴火飛走（火焰畫在圖上）、asleep 坐著睡）。D、E、F 表還沒生，先借（ironking.cut.json 的 fallback）
  ironking: ['angry', 'asleep', 'back', 'block', 'blow', 'bow', 'broken', 'cold', 'cry', 'dance', 'dash', 'dizzy', 'doorOpen', 'doorPeek', 'doze', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'punchBig', 'push', 'reach', 'rocket', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'stompBig', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  // 超大魔王（2026-12-30，故事屋「大魔王」系列最後一本）：三個魔王撞在一起變成的，頭上三頂皇冠疊起來。只有 A 表九格：idle、roar、laugh、gape 吸東西、full 肚子裡有太陽、punch、shy 摀臉、hit 被打到、fallapart 要散掉了；
  // 其他共用姿勢全是借的（megaking.cut.json 的 fallback）
  megaking: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drool', 'duck', 'eat', 'fall', 'fallapart', 'flat', 'flee', 'full', 'gape', 'giggle', 'happy', 'hit', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'punch', 'push', 'reach', 'roar', 'scared', 'shy', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
  warrior: ['dizzy', 'happy', 'idle', 'shield', 'surprised', 'swing'],
  yang: ['angry', 'back', 'blow', 'bow', 'cold', 'cry', 'dash', 'dizzy', 'doze', 'drive', 'drool', 'duck', 'eat', 'fall', 'flat', 'flee', 'full', 'giggle', 'happy', 'helmet', 'hold', 'hot', 'hug', 'hungry', 'idle', 'jump', 'kick', 'know', 'laugh', 'lift', 'listen', 'peek', 'point', 'ponder', 'pull', 'push', 'reach', 'scared', 'sleep', 'slip', 'smug', 'sneak', 'sneeze', 'sour', 'spicy', 'stinky', 'stomp', 'surprised', 'think', 'throw', 'tired', 'wait', 'walk', 'wave', 'yawn'],
}
export const POSES: Record<string, string[]> = { ...BUILT_IN, ...(CUSTOM_HEROES as Record<string, string[]>) }
// 給別人的版本：照市售玩具畫的主角不上場（對戰的名單、選角色都從這張表來）
if (SHARE) for (const id of HOME_HEROES) delete POSES[id]

/**
 * 角色的反應。遊戲在「對／錯／等他想」那一下叫一次，角色就演一次。
 * - cheer：跳起來、落地壓扁再彈回（答對）
 * - oops：歪頭搖一下（點錯；不是生氣，六歲點錯不該被罵）
 * - think：頭歪一邊、輕輕晃（等他想）
 * - wave：揮手打招呼（剛進來）
 * - sleep：慢慢沉下去（睡著）
 */
export type Reaction = 'cheer' | 'oops' | 'think' | 'wave' | 'sleep'

/** 每種反應想換哪張姿勢，依序找這位有的第一張；都沒有就用 idle。 */
const WANT: Record<Reaction, string[]> = {
  cheer: ['happy'],
  oops: ['surprised', 'oops', 'dizzy'],
  think: ['think', 'point', 'idle'],
  wave: ['happy', 'salute'],
  sleep: ['sleep', 'dizzy'],
}

/** 這位主角演這個反應要用哪張圖（沒有反應就是 base，平常站著的那張） */
export function poseFor(hero: string, reaction: Reaction | null, base = 'idle'): string {
  const has = POSES[hero] ?? ['idle']
  if (!reaction) return has.includes(base) ? base : 'idle'
  return WANT[reaction].find((p) => has.includes(p)) ?? (has.includes(base) ? base : 'idle')
}

/** 反應演多久（毫秒）。演完角色回到平常的樣子；sleep 不會自己醒。 */
export const REACT_MS: Record<Reaction, number> = { cheer: 900, oops: 800, think: 1600, wave: 1100, sleep: Infinity }

// 角色「看」手指寫在 buddy.css：頭往手指那邊轉 (--px − --bx) × 8 度，最多 8 度——
// 再多就不像在看、像在跌倒。--px 是 useStagePointer 寫在 <html> 上的，--bx 是角色自己在畫面上的位置。
