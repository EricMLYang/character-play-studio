// 第一幕聽音找字，第二幕自由改變劇情，第三幕把最後一個字寫出來。
// 選項依序是字、圖示、角色反應。第二幕的選擇決定紀念造型和結局。
//
// 別的地方怎麼連到這個冒險（畫面上的「🚀 去冒險」）都寫在這一筆，用 questFor 查，畫面不必自己記對照表：
// - stories：故事屋讀完這幾本（shared/stories.mjs 的 id）
// - gags：搞怪字研究所玩完這幾個字（shared/gags.mjs 的字）
// - factory：造詞工廠做完這幾個主題（shared/factory.mjs 的 THEMES.base）
export const QUESTS = [
  {id:'frost',title:'冰凍小豬',hero:'pig',icon:'🧊',stories:['cold','mooncake','noserun'],gags:'火雪',factory:'火雪',colors:['#66b9f5','#e4faff'],
    ask:'小豬凍住啦！找出火，幫小豬解凍！', answer:'火',
    picks:[['雪','❄️','雪！冷到變成雪人啦！'],['火','🔥','火！冰塊融化了，屁股好暖和！'],['水','💧','水！糟了，冰塊又大了一圈！']],
    choose:'咕嚕嚕！小豬餓了，蛋的後面接什麼？',stem:'蛋',
    paths:[['糕','🎂','蛋糕！奶油掉在頭上！','奶油帽小豬'],['餅','🌯','蛋餅！哎呀，連小豬也捲進去啦！','蛋餅褲小豬'],['捲','🥖','蛋捲！耳朵上長了兩根脆脆的蛋捲！','蛋捲耳小豬']],
    write:'車',pen:'小豬想回家，幫他寫一個車，變出火車！',finish:'車！噗！火車放了個大屁，把小豬送回家了！'},
  {id:'breakfast',title:'恐龍早餐',hero:'rex',icon:'🍳',stories:['rexdark','dumpling'],gags:'蛋吃',factory:'蛋',colors:['#ffb355','#fff3b3'],
    ask:'小恐龍肚子餓扁了！幫牠找一顆蛋！',answer:'蛋',
    picks:[['蛋','🥚','蛋！喀啦，剛好掉進平底鍋！'],['石','🪨','石頭！咬一口，牙齒都在跳舞！'],['球','⚽','球！早餐彈走了！']],
    choose:'恐龍要開早餐店，今天做什麼餅？',stem:'餅',prefix:true,
    paths:[['蛋','🌯','蛋餅！把恐龍包成一大捲！','蛋餅龍'],['月','🥮','月餅！圓滾滾，滾到頭頂去！','月餅龍'],['蝦','🦐','蝦餅！蝦子夾住我的尾巴啦！','蝦餅龍']],
    write:'吃',pen:'把口字旁寫出來，寫完吃，就開動！',finish:'吃！啊嗚！吃得太快，打了一個大嗝！'},
  {id:'concert',title:'雷蛙演唱會',hero:'frog',icon:'🎤',stories:['drum','thunderdance','frogwake','dadnap','eggsong'],gags:'唱叫',colors:['#a483ee','#ffe9cd'],
    ask:'雷蛙唱不出聲！找出一個口，幫牠開嗓！',answer:'口',
    picks:[['日','☀️','日！燈太亮，睜不開眼啦！'],['目','👀','目！怎麼多了一雙眼睛？'],['口','👄','口！哇，嘴巴張得好大！']],
    choose:'叫和唱都有口字旁。幫雷蛙挑一種叫聲！',stem:'叫',prefix:true,
    paths:[['大','📣','大叫！連假牙都飛出來了！','大嗓門雷蛙'],['尖','🎵','尖叫！音符把耳朵拉長啦！','長耳雷蛙'],['怪','🌀','怪叫！頭上的毛捲起來了！','捲毛雷蛙']],
    write:'口',pen:'寫一個口，讓全場一起唱！',finish:'口！雷蛙一開口，台下的星星全都跳起來啦！'},
  {id:'laundry',title:'老鼠內褲大盜',hero:'mouse',icon:'🩳',stories:['nightgrab','rivercross','chasethief','cake','bunthief'],colors:['#868fee','#ffe4dc'],
    ask:'誰偷走全鎮的內褲？找出衣，抓住衣服小偷！',answer:'衣',
    picks:[['毛','🪶','毛！哈哈哈，腳底好癢！'],['衣','👕','衣！抓到了，老鼠把衣服穿反了！'],['雨','🌧️','雨！衣服全都濕了！']],
    choose:'老鼠想把衣服還回去。先還哪一件？',stem:'衣',prefix:true,
    paths:[['雨','☔','雨衣！雨傘也跟來了！','雨衣鼠'],['毛','🧶','毛衣！拉一根線就變成毛球！','毛球鼠'],['睡','🌙','睡衣！打個呵欠就睡著了！','睡帽鼠']],
    write:'找',pen:'寫出找，把藏起來的內褲找回來！',finish:'找！找到了，老鼠自己頭上還套著一條！'},
  {id:'express',title:'失控的屁車',hero:'pig',icon:'🚂',stories:['clockchase'],gags:'屁跑跳',colors:['#3cb6d4','#fff4bf'],
    ask:'屁車停不下來啦！找出跑，讓小豬追上去！',answer:'跑',
    picks:[['睡','💤','睡！追到一半，站著睡著了！'],['跳','🦘','跳！哎唷，跳過頭了！'],['跑','👟','跑！有足字旁，跑得比車還快！']],
    choose:'幫小豬換一台車，看看哪台最有趣！',stem:'車',prefix:true,
    paths:[['飛','🪽','飛車！耳朵變成翅膀！','飛天車長'],['牛','🐂','牛車！小牛把車往回拉！','牛角車長'],['風','🌬️','風車！轉到頭都暈了！','風車車長']],
    write:'跑',pen:'寫完跑，讓小豬再衝一次！',finish:'跑！車停了，小豬的腳還在跑！'},
  {id:'ocean',title:'海底大冒險',hero:'frog',icon:'🐙',stories:['kingbday','frograin'],gags:'洗海',colors:['#3d93dc','#7ae5e2'],
    ask:'雷蛙迷路了！海有三點水，找出海！',answer:'海',
    picks:[['海','🌊','海！浪花把雷蛙推進海裡！'],['每','📅','每！還差左邊的三點水！'],['火','🔥','火！水裡冒出好多泡泡！']],
    choose:'海底的朋友游過來了！你想找誰？',stem:'海',
    paths:[['馬','🐴','海馬！騎在雷蛙頭上！','海馬騎士'],['星','⭐','海星！黏在鼻子上！','海星鼻雷蛙'],['龜','🐢','海龜！龜殼借我當安全帽！','龜殼雷蛙']],
    write:'洗',pen:'海和洗都有三點水。寫完洗，沖掉沙子！',finish:'洗！洗乾淨了，怎麼還有一隻章魚黏在屁股上？'},
  {id:'moontrip',title:'月球救援',hero:'rex',icon:'🌙',stories:['moon'],factory:'球',colors:['#414784','#a699e3'],
    ask:'小恐龍放屁飛到太空了！快找出月！',answer:'月',
    picks:[['日','☀️','日！太陽烤得屁股發燙！'],['月','🌙','月！降落成功，月亮好滑！'],['田','🌾','田！太空裡怎麼長出稻子了？']],
    choose:'想飛回家，幫恐龍挑一個飛行工具！',stem:'飛',
    paths:[['機','✈️','飛機！機翼卡在耳朵上！','飛機龍'],['船','🛸','飛船！外星人借我一頂帽子！','太空龍'],['毯','🪄','飛毯！毯子把恐龍包起來啦！','飛毯龍']],
    write:'月',pen:'寫一個月，向月亮說再見！',finish:'月！噗！這次換月亮被吹走了！'},
]
export const QUEST_VOICE={start:'快來幫忙！',resume:'上次還沒玩完，接著來！',again:'再試試看！',pick:'挑一個冒險！',gift:'你收集到了！',next:'下一幕！',change:'想換一種結局嗎？'}
export const QUEST_LINES=[...Object.values(QUEST_VOICE),...QUESTS.flatMap(q=>[q.title,q.ask,q.choose,q.pen,q.finish,...q.picks.flatMap(([c,,v])=>[c,v]),...q.paths.flatMap(([c,,v,g])=>[c,v,g])])]
export const questById=id=>QUESTS.find(q=>q.id===id)
/** 從別的地方連過來的冒險：questFor('gags', '火') → 冰凍小豬；沒有就是 undefined（畫面就不放「去冒險」） */
export const questFor = (from, key) => QUESTS.find((q) => q[from]?.includes(key))
export const questForStory = (id) => questFor('stories', id)
export const branchWord=(q,i)=>q.prefix?q.paths[i][0]+q.stem:q.stem+q.paths[i][0]


// 先接續上一次，第一次從小豬開始。之後優先未完成、新造型，再看複習日、書寫與故事偏好。
export function recommendQuest(p,today){
  const logs=p.quests??{}
  const pending=QUESTS.filter(q=>logs[q.id] && logs[q.id].stage<3)
  if(pending.length)return pending.sort((a,b)=>Date.parse(logs[b.id].last)-Date.parse(logs[a.id].last))[0]
  if(!Object.keys(logs).length)return QUESTS[0]
  function score(q){
    const l=logs[q.id]
    const r=p.recall?.[q.answer]
    return (!l?100:0)+(3-(l?.badges.length??0))*10+(r?.due<=today?6:0)+(!p.watched?.[q.answer]?2:0)
      +(!p.town?.[q.write]?3:0)+Math.min(4,q.stories.reduce((n,s)=>n+(p.stories?.[s]?.count??0),0))
      -(l?.days.includes(today)?25:0)
  }
  const turn=Math.floor(Date.parse(today)/86400000)%QUESTS.length
  return [...QUESTS.slice(turn),...QUESTS.slice(0,turn)].sort((a,b)=>score(b)-score(a))[0]
}
/** 從哪裡進冒險（紀錄裡的 source）：首頁、故事屋、小鎮的收藏、搞怪字、造詞工廠、直接開網址、冒險選單 */
export const QUEST_SOURCES = ['home', 'story', 'town', 'gag', 'factory', 'direct', 'menu']

/**
 * 進冒險時帶的 want（games.tsx 的 GameContext.want）：「來源.冒險id」，小鎮的收藏再帶「.第幾個造型」。
 * 例：home.frost、gag.concert、town.frost.2。組與拆都走這兩個函式，字串格式只有這裡知道。
 */
export const questWant = (source, id, badge) => [source, id, ...(badge === undefined ? [] : [badge])].join('.')

/** 拆 questWant 組的字串。只寫冒險 id（#/adventure?w=frost）也認得，來源算 direct；認不得的冒險 quest 是 undefined */
export function parseQuestWant(want = '') {
  const [from, id, badge] = want.split('.')
  return {
    quest: questById(id) ?? questById(from),
    source: QUEST_SOURCES.includes(from) ? from : 'direct',
    badge: badge === undefined ? undefined : Number(badge),
  }
}

/** 伺服器收不收這筆冒險紀錄：認得的冒險、認得的來源，選項是三選一 */
export function validQuest(e) {
  if (!questById(e.char)) return false
  if (e.action === 'start') return QUEST_SOURCES.includes(e.source)
  if (['pick', 'branch', 'finish'].includes(e.action)) return [0, 1, 2].includes(e.index)
  return ['restart', 'change', 'leave', 'replay'].includes(e.action)
}
