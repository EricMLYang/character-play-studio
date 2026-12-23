import { LINES } from './voice-lines.mjs'

/**
 * 主角館：他把名字一個字一個字拼出來，那個主角就出場演一段。
 *
 * 6～7 歲的男孩最想讀的字，常常就是他喜歡的角色的名字（孫悟空、恐龍、消防車）。
 * 這裡把那些名字當成「詞」來拼：字塊打散，他照順序點，拼完那個主角就出場——拼字的獎勵就是看到他。
 *
 * - **名單只收三種**（規則在 .claude/skills/name-scenes/SKILL.md，每一支動畫都要守）：
 *   1. 公版的知名人物：童話、民間故事、神話（三隻小豬、小紅帽、孫悟空、虎姑婆、白雪公主⋯）。可以照本尊畫、演他本人的招牌事蹟，
 *      但不照任何一部改編作品（動畫、電影）的造型。
 *   2. 通用的詞：恐龍、消防車、機器人、卡車⋯⋯演這幾個字的字面意思。
 *   3. 樂園自家的主角（hero:raccoon 花生、hero:monster 大怪獸⋯）。
 *   **不收有版權的角色名字。** 2026-11-24 爸爸決定把有版權疑慮的 29 個拿掉：麵包小偷、蘋果假面超人、飯糰男孩、哆啦Ａ夢、屁屁偵探、
 *   野貓軍團、皮卡丘、寶可夢、汪汪隊、巧虎、蠟筆小新、海綿寶寶、小小兵、佩佩豬、蜘蛛人、鋼鐵人、米老鼠、瑪利歐、麵包超人、屁屁超人、
 *   龍貓、小火龍、雪寶、超人力霸王、變形金剛、怪傑佐羅力、名偵探柯南、湯瑪士小火車、角落小夥伴
 *   （id 依序 bread、apple、riceball、dora、butt、catarmy、pika、pocket、woof、tiger、crayon、sponge、minion、peppa、spider、ironman、
 *   mouse、mario、anpan、fartman、totoro、firedragon、snowman、ultra、transformer、zorori、conan、thomas、corner；
 *   動畫檔在 git 歷史裡，commit ce8b97a 之前的 src/names/scenes/）。
 *   他的紀錄（progress.names）裡還留著拼過的那幾個：不刪紀錄，但讀紀錄的地方一律只算名單上還有的（collectedNames）。
 * - **名字裡每個國字都要在字庫、而且開放**（tests/names.test.mjs 會擋）：他點的每一塊字都唸得出來、都有字卡。
 *   不是國字的（全形字母、標點）先填好，不用拼。
 * - 有動畫的名字才上牆（src/names/scenes/<id>.ts）；資料先建好，動畫一支一支補。
 * - **名單照加入的先後排，新的名字加在最後面**：主角館的牆倒著排，最新的在最上面（2026-12-05 爸爸說「按照新舊排列，最新的在上面」；
 *   src/play/nameplay.ts 的 wallOf）。不要為了分類把新名字插在中間。
 *
 * 一個名字：{ id, text, emoji, parts, note? }
 *   id     動畫檔名與紀錄用（progress.names[id]）
 *   text   名字本身（畫面上、唸的都是它，動畫裡那一句 say 要一字不差）
 *   emoji  貼紙。兩種寫法：有 3D 圖的 emoji（public/emoji3d/），或專門畫的圖 'prop:<名字>'（public/props/<名字>.png，
 *          跟劇本裡的 prop: 是同一批圖）。公版人物用專門畫的圖比較精緻，emoji 湊不出孫悟空。
 *          也可以是自家固定明星的一個姿勢 'hero:<主角>/<姿勢>'（public/hero/，雷公用 hero:thunder/show、石頭人用 hero:golem/show、大腳怪用 hero:bigfoot/show、天馬用 hero:pegasus/show、大力士用 hero:strongman/show、小偷用 hero:burglar/show、雪人用 hero:snowy/show、海龍王用 hero:dragonking/show、忍者用 hero:shinobi/show、飛龍用 hero:flydragon/show、河馬用 hero:hippo/show、熊貓用 hero:sleepanda/show、山羊用 hero:climbgoat/show、三頭犬用 hero:cerberus/show、大力神用 hero:hercules/show）。
 *   parts  名字照「動畫裡演的東西」切成幾段，每段一個圖：{ chars, word?, emoji }。
 *          為什麼要有：動畫整支只唸名字，「花朵＋生出來＝花生」這個梗沒有人講，六歲看不出這段戲跟名字有什麼關係
 *          （2026-11-23 看紀錄：當時 44 個只拼過 10 個、沒有一支重看）。拼對一段，那一段的東西就跳出來、唸出來；牆上的卡片也先排出來預告。
 *          - chars 依序接起來要剛好等於 text；不是國字的、沒有字面意思的音譯字併在相鄰那一段
 *          - word：這幾個字在動畫裡代表的日常語詞，一定要包含 chars 的國字（花→花朵、拉→用力拉）；chars 本身已經是詞（恐龍、小豬）就不寫
 *          - emoji：那個東西的圖，跟貼紙一樣可以是有 3D 圖的 emoji 或 'prop:<名字>'
 *   note   還沒寫動畫的：可以怎麼演（給寫劇本的人的建議，不是規定）；寫好了就是「演的是什麼」
 */
export const NAMES = [
  // 2026-11-14 最早的一批
  { id: 'labrador', text: '拉布拉多警長', emoji: 'hero:sheriff/salute', parts: [{ chars: '拉', word: '用力拉', emoji: '💪' }, { chars: '布', word: '布袋', emoji: '💰' }, { chars: '拉', word: '用力拉', emoji: '💪' }, { chars: '多', word: '好多', emoji: '🦴' }, { chars: '警長', emoji: 'hero:sheriff/idle' }], note: '頭上頂著警燈的狗警長（hero:sheriff）抓住小黑貓小偷的布袋往後拉，袋子越拉越長、骨頭越掉越多，最後空袋子彈回去把小偷套住，只剩頭從袋口冒出來' },
  { id: 'pigsleuth', text: '豬探長', emoji: 'hero:pig/think', parts: [{ chars: '豬', emoji: 'prop:pig-red' }, { chars: '探長', emoji: '🔍' }], note: '小豬拿放大鏡找犯人，他一回頭，犯人就繞到他背後躲起來' },
  { id: 'peanut', text: '花生', emoji: 'prop:peanut-big', parts: [{ chars: '花', word: '花朵', emoji: '🌻' }, { chars: '生', word: '花生', emoji: '🥜' }], note: '自家的浣熊花生（hero:raccoon）澆一次水土裡就冒出一顆花生砸他頭，越冒越大，最大那顆裂開「生」出一朵花' },
  { id: 'threepigs', text: '三隻小豬', emoji: 'prop:pig-red', parts: [{ chars: '三隻', emoji: '3️⃣' }, { chars: '小豬', emoji: 'prop:pig-yellow' }], note: '三隻小豬一隻一隻疊羅漢搆牆上的蛋糕，越疊下面越扁，最後彈上去（老童話，沒有原作的問題）' },
  { id: 'redhood', text: '小紅帽', emoji: 'prop:red-cap', parts: [{ chars: '小紅', emoji: '🔴' }, { chars: '帽', word: '帽子', emoji: 'prop:red-cap' }], note: '一頂紅帽子被風吹走，每次跳起來快抓到，風又把它吹更高（熊頭上→樹枝→樹頂），不追了，帽子自己落回頭上' },
  { id: 'wolf', text: '大野狼', emoji: 'prop:wolf', parts: [{ chars: '大野狼', emoji: 'prop:wolf-howl' }], note: '大野狼對著房子吸氣、用力吹，房子吹不倒，最後吹太用力自己飛走、掉到屋頂上' },
  { id: 'caterpillar', text: '毛毛蟲', emoji: 'prop:caterpillar', parts: [{ chars: '毛毛', emoji: '🪶' }, { chars: '蟲', word: '小蟲', emoji: 'prop:caterpillar' }], note: '毛毛蟲一伸一縮爬過誰的腳，毛就把誰搔得哈哈大笑（兔子偷笑→大象笑到坐倒），最後被兔子用羽毛搔回來；不要演吃一洞一洞的水果、肚子痛、變蝴蝶' },
  { id: 'dino', text: '恐龍', emoji: 'hero:dino/happy', parts: [{ chars: '恐龍', emoji: 'hero:dino/idle' }], note: '蛋裡跳出來的恐龍吼跑了老虎、吼飛了獅子，結果被一隻小雞「啾」一聲嚇得躲回蛋殼裡（恐）' },
  { id: 'monster', text: '大怪獸', emoji: 'hero:monster/happy', parts: [{ chars: '大怪獸', emoji: 'hero:monster/idle' }], note: '自家的大怪獸（hero:monster）跳上小雞的彈簧床，太重了一跳就把小雞彈飛、最後把床踩扁——原來他的大肚子才是最好的彈簧床' },
  { id: 'firetruck', text: '消防車', emoji: 'prop:firetruck', parts: [{ chars: '消防車', emoji: 'prop:firetruck' }], note: '消防員小狗接著消防車的水管要滅垃圾桶的小火，一打水水管就亂甩、噴到企鵝，第三次翹起來淋回自己；落湯狗甩甩身體，水珠把火甩熄' },
  { id: 'robot', text: '機器人', emoji: 'hero:robot/happy', parts: [{ chars: '機器人', emoji: 'hero:robot/idle' }], note: '自家的機器人（hero:robot）聽到音樂就轉圈跳舞，跳一次冒一次煙，第三次當機，第四次煙從腳底噴出來變火箭' },
  { id: 'alien', text: '外星人', emoji: 'hero:alien/happy', parts: [{ chars: '外星', emoji: '🛸' }, { chars: '人', emoji: 'hero:alien/idle' }], note: '自家的外星人（hero:alien）渴了，用飛碟光束吸水桶，吸上來的都是別的東西（襪子、青蛙、大象）' },
  { id: 'dragon', text: '神龍', emoji: 'prop:skydragon', parts: [{ chars: '神', word: '神奇', emoji: '✨' }, { chars: '龍', emoji: 'prop:skydragon' }], note: '住在雲裡的神龍幫熱壞的楊捷睿吹風，一次吹得比一次大，最後把雲吹去遮住太陽；不要七顆球、許願、噴火' },
  { id: 'truck', text: '卡車', emoji: 'prop:truck', parts: [{ chars: '卡車', emoji: 'prop:truck' }], note: '卡車每次多載一樣東西過同一座矮橋，第三次卡在橋下（卡），一推把整片橋面頂走了' },
  // 2026-11-14 第二批留下來的（同一批其他的都是有版權的角色，2026-11-24 拿掉了）
  { id: 'spitfire', text: '噴火龍', emoji: 'hero:rex/roar', parts: [{ chars: '噴', word: '打噴嚏', emoji: '🤧' }, { chars: '火', word: '噴火', emoji: '🔥' }, { chars: '龍', word: '恐龍', emoji: 'hero:dino/idle' }], note: '感冒的小恐龍一打噴嚏就噴火，把阿嬤晾的衣服烤焦，最後一次火噴在阿嬤舉的平底鍋上、蛋煎好了；不要橘色有翅膀、尾巴有火的原作造型，也不要「被蚊子叮才噴火」' },
  // 2026-11-24～25 公版人物
  { id: 'wukong', text: '孫悟空', emoji: 'prop:wukong', parts: [{ chars: '孫悟空', emoji: 'prop:wukong' }], note: '公版人物（西遊記），演本尊：搆不到樹上的仙桃，拔毛一吹變出分身疊羅漢，一次疊得比一次高，最上面那隻摘到桃子卻自己吃掉；他氣得舉金箍棒往頭上一敲，分身全變回毛，咬過的桃子砸在他頭上再彈進他懷裡，抱著桃子坐上筋斗雲亮相。造型照傳統年畫（prop:wukong 那一套），不照任何動畫漫畫的版本' },
  { id: 'tigeraunt', text: '虎姑婆', emoji: 'prop:tigeraunt', parts: [{ chars: '虎', word: '老虎', emoji: 'prop:tiger' }, { chars: '姑婆', emoji: 'prop:tigeraunt-wave' }], note: '公版人物（台灣民間故事），演本尊的搞笑版：假扮老婆婆甜甜地招手騙小孩過來，尾巴卻一直從裙子後面翹出來，她塞回去再裝沒事，一次翹得比一次誇張，第三次把頭巾都掀了只好現原形大吼；小孩一腳踩住尾巴她嚇得彈起來摔暈，最後拿到一碗花生坐著吃得很開心。不演吃小孩手指那一段；造型用 prop:tigeraunt 那一套' },
  { id: 'nian', text: '年獸', emoji: 'prop:nian', parts: [{ chars: '年', word: '過年', emoji: '🧨' }, { chars: '獸', word: '怪獸', emoji: 'prop:nian-roar' }], note: '公版人物（過年的故事），演本尊的搞笑版：年獸想嚇人，一吼就冒出紅色或很吵的東西反過來嚇到他自己——小紅包、紅燈籠、最後是一串鞭炮，一次嚇得比一次慘，摀著耳朵逃到撞暈；小孩端一盤餃子給他、幫他圍上紅圍巾，他發現紅色其實很漂亮，開心地跳起舞來。造型用 prop:nian 那一套' },
  { id: 'bajie', text: '豬八戒', emoji: 'prop:bajie', parts: [{ chars: '豬', emoji: 'prop:pig-red' }, { chars: '八戒', emoji: 'prop:bajie-drool' }], note: '公版人物（西遊記），演本尊：「豬八戒吃西瓜」的老故事——吃一片西瓜、把皮往後一丟、才走一步就踩到自己丟的皮滑倒，一次摔得比一次慘；第三次他學乖了大步跨過去，卻踩上前兩片、坐著皮一路滑回去撞翻西瓜堆；頭上扣一片皮當帽子，接住掉下來的西瓜照吃，吃撐躺平。造型用 prop:bajie 那一套（跟自家的豬探長不一樣）' },
  { id: 'snowwhite', text: '白雪公主', emoji: 'prop:snowwhite', parts: [{ chars: '白雪', emoji: '❄️' }, { chars: '公主', emoji: 'prop:snowwhite-happy' }], note: '公版人物（格林童話），演本尊的搞笑版：貪吃的白雪公主咬一口紅蘋果就睡著，森林裡的動物輪流來叫她——小鳥啾、公雞啼、大象吼，一次比一次大聲，她只是打呼翻身；最後小鳥拿羽毛搔她鼻子，她打一個大噴嚏把蘋果塊噴出來才醒。造型用 prop:snowwhite 那一套（原創：麻花辮、淺藍冬裝），不照任何動畫電影的版本' },
  { id: 'duckling', text: '醜小鴨', emoji: 'prop:duckling', parts: [{ chars: '醜', emoji: 'prop:duckling-sad' }, { chars: '小鴨', emoji: '🐥' }], note: '公版人物（安徒生童話），演本尊：灰撲撲的小鴨看水裡的倒影覺得自己醜，想辦法變漂亮（插花、披葉子…），一次打扮得比一次誇張，都被鴨子笑、哭得更慘；冬天過去，他再看一次倒影——水裡是一隻白天鵝，他長大了。造型用 prop:duckling／prop:swan 那一套' },
  // 2026-11-30 自家畫的新主角
  { id: 'thunder', text: '雷公', emoji: 'hero:thunder/show', parts: [{ chars: '雷', word: '打雷', emoji: '⚡' }, { chars: '公', word: '公公', emoji: 'hero:thunder/show' }], note: '公版人物（民間傳說），演本尊：雷公想打一個大雷給大家看，可是頭上的雲在睡覺，他一敲鼓雲只「噗」一顆小火花，越敲越用力還是一樣，第三次他還先摀住耳朵（自己怕自己的雷）；氣到亂敲把雲吵醒，一道大雷劈在他自己屁股上、全身焦黑，甩掉黑灰再得意亮相，這次雲乖乖打雷。造型是自家畫的 hero:thunder（靛藍皮膚、金色鳥嘴、小翅膀、背後一圈五面鼓），不照任何改編作品' },
  { id: 'golem', text: '石頭人', emoji: 'hero:golem/show', parts: [{ chars: '石頭', emoji: '🪨' }, { chars: '人', emoji: 'hero:golem/show' }], note: '通用的詞，演字面意思：一顆一顆圓石疊成的石頭人。小鳥來啄他的鼻子，他「哈啾」一聲整個散成一堆石頭，再組回來卻組錯——第一次頭在最下面、腳朝天，第二次手長在頭頂像兔耳朵；第三次小鳥又飛過來，他憋住了，小鳥改停在他頭上，掉下來的一根羽毛卻搔到鼻子，最大的一個噴嚏；小鳥坐在石頭堆最上面那顆（他的頭）不走，他只好慢慢、小心地組——這次終於組對了，小鳥就站在他頭上，他不敢動，再小心地得意亮相。造型是自家畫的 hero:golem（灰藍色圓石、青苔、頭頂小芽、肩上小黃花、琥珀色發光的眼睛），原創、不照任何作品' },
  { id: 'bigfoot', text: '大腳怪', emoji: 'hero:bigfoot/show', parts: [{ chars: '大腳', emoji: 'hero:bigfoot/sole' }, { chars: '怪', word: '怪獸', emoji: 'hero:bigfoot/show' }], note: '通用的詞，演字面意思：腳超大的長毛小怪。他跟楊捷睿玩捉迷藏，楊捷睿數到三，他踮著大腳咚咚咚溜去躲——躲在大樹後面、草叢裡，身體都藏好了，一雙大腳卻整個露在外面，楊捷睿一次比一次快找到、戳他腳趾；第三次他乾脆蹲在空地正中間雙手遮眼「你看不到我」，楊捷睿假裝找不到，偷偷拿羽毛搔他的大腳底，他笑到翻過去，最後跳起來秀出一隻大腳亮相。造型是自家畫的 hero:bigfoot（栗棕色蓬蓬長毛、奶油色臉和肚子、兩顆小下虎牙、紅黃格紋圍巾、比身體還寬的大腳和淺橘色肉墊），原創、不照任何作品' },
  { id: 'pegasus', text: '天馬', emoji: 'hero:pegasus/show', parts: [{ chars: '天', word: '天上', emoji: 'prop:cloud-happy' }, { chars: '馬', word: '小馬', emoji: 'hero:pegasus/idle' }], note: '通用的詞，演字面意思：天上會飛的馬。翅膀比身體小一號的小天馬想飛上天，蹲低、四蹄騰空助跑、拚命拍小翅膀，天上的雲在旁邊憋笑——第一次只離地一點點就趴扁，第二次飛太衝一頭栽進草叢、只剩屁股和尾巴在外面亂踢；第三次終於飛起來，得意不到一秒，往下一看好高，嚇得四腳亂踢翻過來往下掉，一直在笑他的雲衝下來接住他、載他飛上天，他站起來張開翅膀假裝是自己飛的。造型是自家畫的 hero:pegasus（四隻腳的乳白色小馬、雲捲一樣的金色鬃毛和尾巴、額頭小金星、白到天藍的小羽翼、紅底金邊祥雲紋的鞍毯、金色的蹄），原創、不照任何作品' },
  { id: 'strongman', text: '大力士', emoji: 'hero:strongman/show', parts: [{ chars: '大力', emoji: '💪' }, { chars: '士', emoji: 'hero:strongman/idle' }], note: '通用的詞，演字面意思：力氣好大的人。老派馬戲團的大力士先秀二頭肌，再深蹲抓槓、單手把大槓鈴舉過頭；天上掉下一台汽車疊在槓鈴上，他動都不動還挑眉，再掉下一頭大象站在車頂，他乾脆兩手撐著打哈欠——停一拍，一根小羽毛飄啊飄落在大象頭上，他臉漲紅、小短腿發抖，啪地被壓扁，槓鈴壓成 V 字。忍者小老鼠走過來，一隻拳頭就把一整疊舉起來扛走；他彈起來看到老鼠嚇得跳起來抱住自己，馬上又挺胸秀雙手二頭肌亮相。造型是自家畫的 hero:strongman（光頭一撮捲瀏海、往上翹的八字鬍、紅白直條紋單肩舉重服、咖啡色皮帶配金色大扣環、倒三角大胸膛配一雙小短腿），原創、不照任何作品' },
  // 2026-12-04 自家畫的新主角
  { id: 'burglar', text: '小偷', emoji: 'hero:burglar/show', parts: [{ chars: '小偷', emoji: 'hero:burglar/sack' }], note: '通用的詞，演字面意思：偷偷摸摸拿別人東西的人。背著補丁大布袋的貓小偷踮腳溜到吊著的鐵籠底下，撲上去從魚箱抓一條魚塞進布袋就逃，躲在樹旁的小機器人一放繩子，籠子咻—砰地掉下來——第一次他早就跑遠了，回頭摀嘴偷笑；第二次籠子壓住他的尾巴，他趴在地上大哭、硬拔出來，再吹口哨裝沒事；第三次他抓了魚就跑、縮著等那一聲砰，機器人卻摀著嘴不放手，他回頭「咦？」，自己走回籠子底下抬頭看——砰，整個人被罩住、雙手舉高，還從欄杆中間擠出頭來、扛著布袋比 V 亮相。造型是自家畫的 hero:burglar（深藍灰色的貓、奶油白嘴邊與白襪子、亮黃大眼睛、酒紅色布眼罩、黑白橫條紋上衣、芥末黃補丁大布袋），原創、不照任何作品' },
  { id: 'snowy', text: '雪人', emoji: 'hero:snowy/show', parts: [{ chars: '雪', word: '雪球', emoji: 'prop:snowball' }, { chars: '人', emoji: 'hero:snowy/idle' }], note: '通用的詞，演字面意思：雪堆成的人，怕熱。晚上的雪地營火旁，雪人熱得冒汗，深吸一口氣「呼」把營火吹熄，冷得發抖的小骷髏就往火裡加柴——火一次比一次大（一小堆→丟一根柴→扛來一大捆變成一座小山），雪人吸得一次比一次大口：第一次輕輕一吹就熄，第二次連小骷髏都被冷風吹得跌坐；第三次他嚇得抱住桶子，想一想硬著頭皮往前站、吸一口超大的氣——吸進去的是大火的熱氣，整個人漲紅、像水壺一樣把頭上的桶子頂飛，嘩地融成一攤水，水流過去反而把大火澆熄了。小骷髏捏兩顆雪球丟過去，一大一小疊在水窪上，噗！雪人又堆回來，比讚亮相。造型是自家畫的 hero:snowy（兩顆雪球疊成的 Q 版雪人、紅色小鐵桶當帽子、天藍白條紋毛線圍巾、樹枝手戴橘紅連指手套、紅蘿蔔鼻子、黑炭眼睛和鈕扣、沒有腳），原創、不照任何作品' },
  { id: 'dragonking', text: '海龍王', emoji: 'hero:dragonking/show', parts: [{ chars: '海', word: '大海', emoji: 'prop:dk-wave' }, { chars: '龍王', emoji: 'hero:dragonking/idle' }], note: '公版人物（民間傳說，住在東海龍宮、管海也管下雨的龍王），演本尊：他一跺腳，海就起浪。黃昏的海面上，愛面子的海龍王在蝦兵蟹兵面前耍威風，抬腳一跺，浪就從兩個兵背後捲起來撲過去——第一次只濺濕他們的腳，他得意地捻鬍鬚；第二次把兩個兵沖得翻跟斗，他捧著大肚子哈哈笑；第三次兩個兵抱在一起發抖，他跳到半空用全身的力氣跺下去，砰！頭上的金冠被震飛了。一道比天還高的大浪站起來，金冠剛好落在蟹兵頭上，蟹兵嚇得舉起兩隻螯——浪停住了，對著戴金冠的蟹兵彎個腰，乖乖退回海裡。龍王一摸頭光禿禿的，抱著頭臉紅得要命，兩個兵摀嘴偷笑；蟹兵把金冠丟回來，他接住戴好，馬上挺起大肚子亮相，這次海乖乖在他背後捲起一道浪。造型是自家畫的 hero:dragonking（龍頭人身的 Q 版老龍王：青藍色的臉和手、金色鹿角、兩條捲捲的白色長龍鬚、鑲大珍珠的金冠、大紅金邊龍袍、玉帶、青藍色龍尾巴），蝦兵蟹兵是 props-55 的原創造型；照傳說自己畫，不照任何改編作品' },
  { id: 'shinobi', text: '忍者', emoji: 'hero:shinobi/show', parts: [{ chars: '忍者', emoji: 'hero:shinobi/sign' }], note: '通用的詞，演字面意思：會忍術、來無影去無蹤的人。竹籬笆院子裡，小忍者空翻落地、踮腳要從看門小狗旁邊溜出籬笆門，小狗跳起來汪汪叫；他擺架式結手印，砰一團白煙變身——變成的每次都剛好是小狗最愛的東西：第一次變成一根木頭，小狗聞一聞、站起來舔個不停，他變回來全身口水；第二次變成一顆皮球，小狗趴低屁股翹高一撲，把他拍得滾出去撞上木樁，變回來頭昏眼花；第三次他氣得跺腳、托著下巴想，小狗已經乖乖坐好吐著舌頭等著玩，他用盡全力結最大的手印，砰——變成一根比他還大的骨頭。小狗眼睛變成星星，咬住一頭甩啊甩，用力一甩把他從自己頭上甩過去，剛好落在籬笆門口；他變回來帥氣落地，小狗張著空嘴嚇一跳，他金雞獨立比 V 亮相。造型是自家畫的 hero:shinobi（Q 版小男生忍者，正圓的包子臉露在葡萄紫頭巾外、前緣一撮咖啡色瀏海、細短的咖啡色小眉毛、臉頰一塊 OK 繃，葡萄紫忍者服、寬寬的亮黃色長圍巾、米色分趾襪配草鞋），原創、不像任何作品的忍者；跟舊主角 hero:ninja、自家的小老鼠不是同一個。小狗是道具圖 prop:puppy*。' },
  { id: 'flydragon', text: '飛龍', emoji: 'hero:flydragon/show', parts: [{ chars: '飛', word: '飛起來', emoji: 'hero:flydragon/fly' }, { chars: '龍', word: '小龍', emoji: 'hero:flydragon/idle' }], note: '通用的詞，演字面意思：會飛的龍。戴飛行員帽、額頭推著護目鏡的小飛龍飛得超快、超愛飛，可是不會煞車——他想停在大樹上，從右邊咻地衝過來，翅膀往前撐開拚命煞車也煞不住，啪！整隻貼平在樹上，樹枝上睡覺的貓頭鷹怎麼震都不醒：第一次他慢慢滑下來、倒栽蔥掉到地上頭昏，貓頭鷹晃一晃；第二次衝更快、更早煞車，一樣撞扁，整棵樹搖、葉子噴出來，貓頭鷹被震得跳起來又落回樹枝上，他被彈開滾成一顆球；第三次他坐著托下巴想一想，拍翅膀飛到好高好遠的天上，變成一個小黃點，再從天上俯衝下來——撞得最大力，樹枝斷了，睡著的貓頭鷹整隻掉下來！一直停不下來的他第一個衝過去，趴低在地上滑過去，貓頭鷹剛好落在他平平的背上；這次他終於自己停住了。貓頭鷹醒來嚇一跳，跳到他頭上又睡著了——想停在樹上的飛龍，自己變成了貓頭鷹的樹。他張開翅膀比讚亮相。造型是自家畫的 hero:flydragon（向日葵黃的 Q 版小飛龍、奶油白橫紋肚子、珊瑚紅的大翅膀與心形尾巴尖、咖啡色皮革飛行員帽、額頭上的圓框護目鏡、白色短絲巾；不噴火，不是任何作品的龍），貓頭鷹是道具圖 prop:owl／owl-shock。' },
  { id: 'hippo', text: '河馬', emoji: 'hero:hippo/show', parts: [{ chars: '河', word: '河水', emoji: 'prop:river' }, { chars: '馬', word: '天馬', emoji: 'hero:pegasus/idle' }], note: '通用的詞，演字面意思：河裡的馬。大熱天，穿紅白條紋泳衣、套著小鴨游泳圈的小河馬走到河邊想坐下來歇一歇，可是他太重了，坐什麼就壞什麼——站在河邊看的小天馬一次比一次笑得大聲：第一次他一屁股坐上小椅子，椅子被坐成一張扁扁的餅；第二次跳更高、坐上一根大木頭，木頭啪地斷成兩半飛出去，他坐在地上頭昏。第三次他托著下巴想一想，看到河——眼睛一亮；天馬笑不出來了。河馬助跑、縮成一顆球從天馬頭上跳過去，撲通！整條河被他坐得噴上天，河底只剩泥巴和坐在泥巴上愣住的他；停一下，整條河嘩地掉回來，把天馬淋成落湯馬，河馬卻仰躺在水上漂著、好舒服——河才是坐不壞的椅子。天馬甩甩水也笑了，河馬跳上岸比讚亮相。造型是自家畫的 hero:hippo（暖桃粉色的 Q 版小河馬、又寬又方的大嘴巴與兩顆大門牙、紅白橫條紋老式連身泳衣、黃色小鴨子游泳圈、淺藍頭巾蝴蝶結），原創、不像任何作品的河馬；天馬是自家的 hero:pegasus，椅子、木頭、河是道具圖 prop:chair／log／river-side。' },
  { id: 'sleepanda', text: '熊貓', emoji: 'hero:sleepanda/show', parts: [{ chars: '熊', word: '大熊', emoji: 'prop:bear' }, { chars: '貓', word: '小貓', emoji: 'prop:cat' }], note: '通用的詞，演字面意思：長得像熊、又有一點像貓的熊貓。草地上，左邊是大熊、右邊是小貓，戴淺藍睡帽、穿橘色睡衣的小熊貓走進來打了一個大哈欠——他超愛睡，在哪裡都睡得著。小貓舉起手掌叫他過去，他開心地走過去，走到一半就站著睡著了，頭一點一點、鼻子吹出一顆大泡泡，啵！泡泡破掉，他縮成一顆黑白球滾過去，把小貓撞得飛起來——小貓落地坐好、舔舔手掌，假裝什麼事都沒發生；他揉揉眼睛醒來。大熊張開雙手叫他，他又開心地走過去、又睡著，泡泡更大，滾得更快，把大熊整隻撞得往後翻倒，他坐在地上頭昏。第三次大熊和小貓一起叫他，他左看右看，打一個超大的哈欠——兩個都僵住了、偷偷往後退；他的頭一點、一點、一點，泡泡大到快碰到大熊……啵！球撞上大熊圓圓的肚子，像彈珠一樣彈回來，從小貓底下滾過去（小貓飛上天），一路撞進竹林。竹林一晃，掉下一根竹子敲在他頭上——叫不醒、撞不醒的熊貓，一聞到竹子眼睛馬上變成星星，第一次醒得清清楚楚，撲上去抱著竹子喀喀喀啃光。啃完他跳到大熊和小貓中間（熊＋貓），比讚亮相。造型是自家畫的 hero:sleepanda（Q 版熊貓寶寶，白毛、黑耳朵、黑色八字眼圈、黑手黑腳、像貓的 ω 嘴，淺藍睡帽掛一顆黃星星、橘色連身睡衣胸口一彎白月亮），原創、不像任何作品的熊貓；大熊、小貓、竹子是道具圖 prop:bear*／cat*／bamboo*。' },
  { id: 'climbgoat', text: '山羊', emoji: 'hero:climbgoat/show', parts: [{ chars: '山', word: '高山', emoji: 'prop:mountain' }, { chars: '羊', word: '小羊', emoji: 'hero:climbgoat/idle' }], note: '通用的詞，演字面意思：住在山上的羊——什麼都爬得上去。戴紅色毛線帽、圍黃領巾掛小鈴鐺的小山羊，看到高的東西就一定要爬上去，單腳站在最尖的頂上，吸一口氣、仰頭大叫「咩——」。第一次他跳上一顆圓圓的「石頭」，一咩——原來是縮在殼裡的烏龜，烏龜探出頭慢慢走開，他從殼上滑下來，一屁股坐在地上；第二次他爬上一座灰灰的「小山」，站在頭頂一咩——原來是坐著打瞌睡的大象，大象嚇醒、鼻子往上一噴，把他噴得飛出去，啪地趴在地上。第三次他瞪著旁邊那座真的大山：你會不會也站起來走掉？他低頭扒地、一頭頂過去試試看——咚！山動也不動，他自己頭昏眼花。好，這座是真的。他咻咻咻爬上山頂，單腳站好，吸一口好長好長的氣……這次山沒有醒、也沒有走，他最大聲的那一咩從山頂滾下來，換成大象被吹得一屁股坐倒、烏龜被吹得翻過去四腳朝天；只有他穩穩地站在最高的山頂上——山上的羊，單腳比讚亮相。造型是自家畫的 hero:climbgoat（Q 版兩腳站的小山羊寶寶，奶油白、往後彎的淺褐色小角從紅色毛線帽兩邊穿出來、長長的垂耳、山羊鬍、圓圓的大眼睛，黃色三角領巾掛一個小銅鈴、背藍色登山小背包），原創、不像任何作品的羊；跟道具圖那隻四腳的白山羊 prop:goat 不是同一隻。山、烏龜、大象是道具圖 prop:mountain／turtle*／elephant*。' },
  { id: 'boomfrog', text: '雷蛙', emoji: 'hero:boomfrog/show', parts: [
    { chars: '雷', word: '打雷', emoji: '⚡' }, { chars: '蛙', word: '青蛙', emoji: 'hero:boomfrog/idle' },
  ], note: '自家主角。雷蛙鼓起下巴，想用雷聲把小雲叫大。小雲打了一個更大的雷，把雷蛙嚇飛！' },
  { id: 'ironturtle', text: '鐵甲龜', emoji: 'hero:ironturtle/show', parts: [
    { chars: '鐵甲', emoji: '🛡️' }, { chars: '龜', word: '烏龜', emoji: 'hero:ironturtle/idle' },
  ], note: '自家主角。鐵甲龜縮進甲裡，把落下的球彈上天。探頭找球，球剛好掉在頭盔上！' },
  { id: 'cerberus', text: '三頭犬', emoji: 'hero:cerberus/show', parts: [
    { chars: '三', word: '三個', emoji: 'hero:cerberus/drool' }, { chars: '頭', word: '大頭', emoji: 'hero:cerberus/tug' }, { chars: '犬', word: '小犬', emoji: 'hero:cerberus/idle' },
  ], note: '公版人物（希臘神話，守大門的三頭犬），演本尊：一個身體、三顆頭，三顆頭各想各的。神殿大門前，三頭犬坐著守門——中間那顆愛裝兇、左邊那顆在打瞌睡、右邊那顆吐著舌頭看蝴蝶；背著布袋的貓小偷踮腳溜過來。中間那顆頭一瞪、撲過去要咬，可是左邊那顆還在睡、右邊那顆想追蝴蝶，身體被扯回來，一屁股坐在地上頭昏；小偷摀嘴偷笑，再靠近一步。第二次撲得更遠，被扯得飛起來在半空轉兩圈，啪地趴扁，蝴蝶也嚇飛了；小偷笑得跳起來，又靠近一步。第三次三頭犬跳起來擋在門前、三顆頭一起瞪他，小偷僵住……偷笑，從布袋裡掏出一根綁紅緞帶的大骨頭舉高高——三顆頭第一次意見一致，眼睛全變成星星！小偷把骨頭往後一丟，三頭犬咻地貼地衝過去，把擋路的小偷撞得從牠頭上翻過去、跌坐在門邊；三張嘴一起咬住骨頭，往左扯、往右扯、坐下來啃，搶成一團，砰！三條脖子打結成麻花，骨頭飛走了。小偷吹著口哨大搖大擺走向大門，打結的三頭犬晃一晃、倒下來縮成一顆大毛球，一路滾過去把小偷撞上天，小偷轉一圈剛好掉進自己的布袋；毛球啵地彈開，三顆頭一起大笑、舉前腳亮相。造型是自家畫的 hero:cerberus（四隻腳站的 Q 版三頭小狗寶寶，紫藍色毛茸茸、肚子與口鼻淺一階、寬寬的金項圈掛圓牌；中間尖耳濃眉小虎牙、左邊垂耳半閉眼、右邊一耳豎一耳折吐舌頭），照神話的文字自己畫，不照任何改編作品（不是黑色紅眼的地獄犬、不是守活板門的大狗，沒有火焰、骷髏、鎖鏈、尖刺）。小偷是自家的 hero:burglar，神殿大門、圓柱、大骨頭是 props-65 的 prop:temple-gate／column／big-bone，蝴蝶是 prop:butterfly。' },
  { id: 'hercules', text: '大力神', emoji: 'hero:hercules/show', parts: [
    { chars: '大', word: '大石頭', emoji: 'hero:hercules/flick' }, { chars: '力', word: '用力', emoji: 'hero:hercules/slam' }, { chars: '神', word: '神奇', emoji: 'hero:hercules/club' },
  ], note: '公版人物（希臘神話裡力氣最大的英雄，披著獅子皮、拿一根大木棒），演本尊：力氣太大，想幫忙卻每次都太大力，最後才發現小力比大力難。神殿前，一隻小獨角仙從門口走出來，咚地撞到擋路的大石頭；戴獅子頭帽的大力神扛著大木棒走過來，伸出食指輕輕一彈——大石頭飛上天，變成天邊一顆星星，他得意得很，沒看到獨角仙被風吹得翻滾。第二次，一根歪掉的圓柱快倒在獨角仙頭上，他走過去一戳想把它扶正——柱子往另一邊倒，撞倒旁邊那根，兩根一起砸在神殿前，神殿晃了晃；獨角仙被震得翻肚、六腳朝天，最怕小蟲的他也嚇得抱著木棒跳起來。第三次他搔頭冒汗、吞一口口水，憋住氣（臉漲得紅紅的）、踮起腳、伸出一根手指頭慢慢靠過去，全身發抖——叮！輕輕一碰，獨角仙翻回來了。小力成功了！他高興得跳起來，把大木棒往地上一敲——轟！地裂開，整座神殿垮了，屋頂掉下來歪在斷掉的柱子上。他和獨角仙一起傻眼；獨角仙飛上獅子帽，他扛著木棒比讚、跟獅子帽一起眨眼亮相。造型是自家畫的 hero:hercules（大約六歲的 Q 版圓滾滾小男孩，金黃色布做的獅子頭帽、臉四周一圈橘咖啡色鬃毛、獅子帽的臉跟著他一起做表情，短短的金黃披風垂一條獅子尾巴，白色希臘短袍、寬金腰帶、綁帶涼鞋，扛一根比他身體還粗的淺色大木棒），照神話的文字自己畫，不照任何改編作品（不是肌肉發達的大人，沒有紅頭髮、額前一撮捲毛、頭帶、藍披風、皮甲、金護腕、閃電記號、會飛的白馬）；跟主角館的大力士 hero:strongman（光頭八字鬍、紅白條紋舉重服、秀二頭肌）是不同的人。神殿大門、圓柱、大石頭是 props-65 的 prop:temple-gate／column／boulder，獨角仙是 prop:beetle，地上的裂縫是 prop:ground-crack。' },
  { id: 'boltking', text: '雷弓王', emoji: 'hero:boltking/show', parts: [
    { chars: '雷', word: '打雷', emoji: '⚡' }, { chars: '弓', word: '彈弓', emoji: 'hero:boltking/draw' }, { chars: '王', word: '大王', emoji: 'prop:crown' },
  ], note: '自家主角。金彈弓拉得越開，雷光越大。小老虎想敲鐘，第一次沒聲音，第二次震得自己坐下，第三次輕輕一敲，鐘裡掉下一頂王冠。' },
  { id: 'comet', text: '電光豹', emoji: 'hero:comet/show', parts: [
    { chars: '電', word: '閃電', emoji: '⚡' }, { chars: '光', word: '星光', emoji: '✨' }, { chars: '豹', word: '雪豹', emoji: 'hero:comet/dash' },
  ], note: '自家主角。電光豹一個人就能玩傳球！踢球後飛跑到另一頭接，第二次煞車太慢，第三次在半空超過球，回頭接住。' },
  { id: 'frostlion', text: '冰甲獅', emoji: 'hero:frostlion/show', parts: [
    { chars: '冰', word: '冰塊', emoji: '🧊' }, { chars: '甲', word: '盔甲', emoji: 'hero:frostlion/ready' }, { chars: '獅', word: '獅子', emoji: 'hero:frostlion/happy' },
  ], note: '自家主角。雪花巨槌一落地，三座冰山接連冒出來。冰甲獅跳過冰山，卻在小冰塊上滑了一跤。' },
  { id: 'skyshot', text: '星弓龍', emoji: 'hero:skyshot/show', parts: [
    { chars: '星', word: '星星', emoji: '⭐' }, { chars: '弓', word: '弓箭', emoji: 'hero:skyshot/draw' }, { chars: '龍', word: '小龍', emoji: 'hero:skyshot/jump' },
  ], note: '自家主角。星弓龍在半空拉開鳳翼弓，趁三個金環排成一線，一箭穿過去！金環變成三顆星，飛回來點亮手裡的箭。' },
]

export const nameById = (id) => NAMES.find((n) => n.id === id)

/**
 * 他收了哪幾張還在名單上的貼紙（名字的 id，照 NAMES 的順序）。
 * 紀錄裡有、名單上已經拿掉的（2026-11-24 拿掉的那 29 個）不算：不然「主角貼紙收了 N 張」會比牆上數得到的還多。
 * 紀錄本身不刪，哪天名字放回來，他拼過的照樣算。
 */
export const collectedNames = (progress) => NAMES.filter((n) => (progress?.names?.[n.id]?.count ?? 0) > 0).map((n) => n.id)

/** 這個字要不要拼：國字才拼，其他（全形字母、標點）先填好 */
export const isHan = (c) => /\p{Script=Han}/u.test(c)

/** 名字裡要拼的字（照順序，重複的字照樣出現兩次：拉布拉多的拉、毛毛） */
export const spellChars = (name) => [...name.text].filter(isHan)

/** 名字用到哪幾個國字（不重複）：都要在字庫裡 */
export const nameChars = (name) => [...new Set(spellChars(name))]

/** 他點開一張卡片時唸的那一句 */
export const askLine = (name) => `${name.text}！把他的名字拼出來！`

/**
 * 一段拼好時，唸完那個字接著唸的話（沒有就是 null）：
 * 有 word 唸「花朵的花」（跟拼圖的 LINES.puzzleAsk 同一個句型）；沒有 word、兩個字以上就唸那個詞（小豬）；
 * 一個字又沒有 word，剛剛唸過那個字了，不用再唸。不是國字的（全形字母）不唸。
 */
export function partLine(part) {
  const han = [...part.chars].filter(isHan).join('')
  if (part.word) return LINES.puzzleAsk(han, part.word)
  return [...han].length > 1 ? han : null
}

/**
 * 每一段對到名字的哪幾格（[...text] 的位置，含全形字母這種不用拼的）：from～to（不含 to）；
 * last 是這一段最後一個要拼的格子——那一格填進去的瞬間，這一段的圖跳出來。
 */
export function partSpans(name) {
  let from = 0
  return name.parts.map((part) => {
    const to = from + [...part.chars].length
    let last = -1
    for (let k = from; k < to; k++) if (isHan([...name.text][k])) last = k
    const span = { part, from, to, last }
    from = to
    return span
  })
}

/**
 * 當時的 44 支名字動畫在這天全部重做完（加強版，好笑很多；其中 29 支 2026-11-24 跟著名字拿掉了）。他在這天以前看過的，看的都是舊版：牆上標 🆕，點進去先告訴他有新的。
 * 之後整批重做再改這個日期；只重做一兩支不用改（會把其他沒變的也標成新的）。
 * 紀錄的 last 是 ISO 時間（UTC），直接拿字串比：早於這一天 0 點（UTC）的就算舊版。
 */
export const NAME_SCENES_REDONE = '2026-11-23'

/** 這張卡片有沒有他還沒看過的新動畫：拼過（count > 0）、而且最後一次看是在重做之前 */
export const hasNewScene = (log, redone = NAME_SCENES_REDONE) => Boolean(log && log.count > 0 && typeof log.last === 'string' && log.last < redone)

/**
 * 只唸不顯示的固定句子（他讀不到畫面上的說明，要唸出來）。
 * 名字本身與 askLine 也會先做成音檔（nameLines）。
 */
export const NAME_FIXED = {
  nameHello: '歡迎來到主角館！點一張卡片，把名字拼出來，主角就會出來！',
  nameAgain: '再找找看！下一個字在哪裡？',
  nameDone: '拼好了！主角出來囉！',
  nameSticker: '你拿到新的貼紙了！',
  nameSeen: '好厲害！又拼對了！',
  nameNew: '有新的字喔！點一下字塊，聽聽看它是什麼字。',
  /** 拼過的卡片再點：兩個大按鈕（圖示＋唸出來，他讀不到按鈕上的字） */
  nameChoose: '要看動畫，還是再拼一次？',
  nameWatch: '看動畫！',
  nameRespell: '再拼一次！',
  /** 演完停在亮相那一格：點主角就再演一次 */
  nameTapHero: '點一下主角，他會再演一次！',
  /** 拼過、但看的是舊版的卡片（hasNewScene）：點進去先講這句 */
  nameNewScene: '有新的動畫喔！',
}

/** 要先做成音檔的句子：固定句、每個名字、每個名字的「把他的名字拼出來」、每一段拼好時唸的話（partLine） */
export function nameLines() {
  const out = new Set(Object.values(NAME_FIXED))
  for (const name of NAMES) {
    out.add(name.text)
    out.add(askLine(name))
    for (const part of name.parts) { const line = partLine(part); if (line) out.add(line) }
  }
  return [...out]
}

/** 主角紀錄收不收：char 是名字的 id，done 是拼完、看完那一段 */
export const validName = (event) => Boolean(nameById(event?.char)) && event.done === true
