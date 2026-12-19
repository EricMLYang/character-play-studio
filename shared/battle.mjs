// 角色只要有站姿就能出賽。這張表選配專屬大招，依序是招式家族、名稱、飛行物、出招姿勢。
export const signatures = {
  skyshot:['star','一箭穿三星','🏹','release'],
  comet:['wind','閃電回力球','⚽','kick'],
  boltking:['bolt','雷鳴彈弓','⚡','fire'],
  boomfrog:['bolt','肚皮響雷鼓','🥁','croak'],
  ironturtle:['water','鐵甲大浪','🌊','balance'],
  hercules:['fire','大力流星拳','👊','slam'],
  cerberus:['fire','三頭火球','🔥','chomp'],
  flyking:['star','天馬光炮','☄️','jump'],
  trainmachine:['bolt','火車衝鋒','🚂','dash'],
  bigfoot:['leaf','腳印地震','🐾','stomp'],
  bot:['bolt','伸縮電拳','🥊','extend'],
  bunny:['leaf','紅蘿蔔雨','🥕','leap'],
  burglar:['wind','布袋旋風','💰','sack'],
  climbgoat:['leaf','山頂飛石','🪨','headbutt'],
  dragonking:['water','龍王大海嘯','🌊','stomp'],
  eric:['fire','火輪衝刺','🛞','dash'],
  flydragon:['wind','飛龍捲風','🌪️','fly'],
  golem:['leaf','石頭保齡球','🪨','ball'],
  hippo:['water','河馬噴泉','💦','spout'],
  jerry:['star','月光骨頭','🦴','throw'],
  mouse:['bolt','起司電光輪','🧀','cheese'],
  pegasus:['wind','飛馬流雲','☁️','fly'],
  pig:['star','放大鏡光束','🔎','point'],
  raccoon:['leaf','花生連發','🥜','throw'],
  rex:['fire','恐龍大腳印','🦖','bigStomp'],
  sheriff:['bolt','閃電警笛','🚨','whistle'],
  shinobi:['wind','忍法木頭陣','🪵','sign'],
  sleepanda:['leaf','竹葉大翻滾','🎋','ball'],
  snowy:['water','冰雪大雪球','❄️','blow'],
  strongman:['fire','大力飛啞鈴','🏋️','press'],
  three:['star','三倍幸運星','🌟','jump'],
  thunder:['bolt','連環落雷','⚡','bang'],
  yang:['wind','賽車衝刺','🏎️','dash'],
  alien:['star','飛碟光波','🛸','beam'],
  astronaut:['star','月球彈跳','🌕','float'],
  brick:['leaf','積木大山','🧱','stack'],
  cape:['wind','披風旋風','🌀','fly'],
  car:['bolt','閃電車輪','🏎️','fast'],
  dino:['leaf','恐龍吼叫','🦕','roar'],
  firefighter:['water','消防水柱','💦','hose'],
  monster:['fire','大嘴辣椒','🌶️','roar'],
  ninja:['wind','旋轉飛星','💫','throw'],
  pirate:['water','海盜水炮','💣','treasure'],
  robot:['bolt','機器雷射','🔋','fly'],
  shark:['water','鯊魚浪花','🫧','chomp'],
  warrior:['fire','火花飛盾','🛡️','swing'],
}

// 每個詞固定一個空格（第一個字或第二個字），另外兩張卡是干擾字。語音唸完整詞。
export const schools = {
  star:['星光彈','星星盾','⭐',['星光1手木','月光0魚草','天空0火耳','太陽1手車','金星1足鳥','小星星2水馬']],
  wind:['旋風球','雲朵盾','🌪️',['大風1米足','白雲1牛牙','飛鳥0石耳','快跑1花瓜','風車0嘴草','飛天1米牙']],
  bolt:['閃電球','雷電盾','⚡',['打雷1花腳','閃電0草羊','電車0口羊','雷雨1耳魚','電光1日馬','電燈1羊耳']],
  leaf:['飛葉球','大樹盾','🍃',['樹葉1腳牛','森林0牙米','小草1聞足','石頭1雨鳥','花生0雲耳','竹子0月雷']],
  water:['泡泡球','冰山盾','💧',['河水0牙火','大海1書嘴','雨水1馬力','冰山0耳雲','雪人0米口','水球1鳥足']],
  fire:['火焰球','火山盾','🔥',['火山0魚米','火車0口羊','火花1耳魚','紅花0門耳','火光1腳米','火球1耳手']],
}
// 聽到詞也聽到它怎麼用。答對後，同一句話補上剛選的字。
const examples={
  星光:'星光一閃一閃。',月光:'月光照在河上。',天空:'天空好藍。',太陽:'太陽出來了！',金星:'天上有金星。',小星星:'小星星在眨眼。',
  大風:'大風把帽子吹跑了！',白雲:'白雲像小羊。',飛鳥:'飛鳥回家了。',快跑:'小兔，快跑！',風車:'風車轉呀轉。',飛天:'小龍飛天了！',
  打雷:'轟隆，打雷了！',閃電:'閃電照亮天空。',電車:'我坐電車回家。',雷雨:'雷雨過後有彩虹。',電光:'一道電光劃過。',電燈:'我打開電燈。',
  樹葉:'樹葉落下來。',森林:'森林裡有小鹿。',小草:'小草冒出頭。',石頭:'石頭沉下去了。',花生:'我愛吃花生。',竹子:'熊貓吃竹子。',
  河水:'河水跑得快。',大海:'大海有浪花。',雨水:'雨水滴在傘上。',冰山:'海上有冰山。',雪人:'一起堆雪人！',水球:'水球破了！',
  火山:'火山冒煙了！',火車:'火車過山洞。',火花:'火花飛上天。',紅花:'小蝶停在紅花上。',火光:'火光照亮山洞。',火球:'火球飛過來了！',
}
export const prompts=Object.values(schools).flatMap(([, , , entries])=>entries.map(entry=>{
  const [,word,index,other]=entry.match(/^(.+)([012])(..)$/u)
  return {word,index:+index,char:word[index],other,sentence:examples[word]}
}))
export const BATTLE={
  title:'英雄對戰', pickMe:'選你的英雄', choose:'選你的英雄，再選一位對手。', rival:'換你選對手！', go:'開始對戰', shuffle:'隨機配對',
  ready:'選一招，再聽聲音，把詞補好！', warn:'大招來了！用盾擋住！', charged:'能量滿了，可以放大招！',
  retry:'再聽一次，少了哪個字？', win:'你贏了！', lose:'這次對手贏了，再來一場！', again:'再戰一場', change:'換英雄',
  next:'輪到你出招！', pick:'聽一聽，選出少的字！', locked:'出招兩次，就能放大招！', review:'聽聽看', cancel:'換招', home:'回首頁',
  attack:'攻擊', guard:'防守', burst:'大招', you:'我方', foe:'對手', power:'強攻',pierce:'穿盾',heal:'回復', result:'本場詞卡',short:'字卡不夠，請先回首頁。', swap:'對調',
  help:'先選一招，聽詞找字。選對才出招。盾能擋三點，出招兩次就能放大招！',
}
export const BATTLE_LINES=['彩虹流星',...Object.values(BATTLE),...Object.values(signatures).map(s=>s[1]),
  ...Object.values(schools).flatMap(s=>s.slice(0,2)),...prompts.flatMap(q=>[q.word,q.sentence,q.char,...q.other])]

export function fighter(id,name,poses){
  const keys=Object.keys(schools)
  const fallback=keys[[...id].reduce((v,c)=>v+c.charCodeAt(0),0)%keys.length]
  const special=Object.hasOwn(signatures,id)?signatures[id]:null
  const [school,ultimate,icon,pose]=special??[fallback,'彩虹流星',schools[fallback][2],'jump']
  const [strike,guard,element,entries]=schools[school]
  const art=(...list)=>list.find(p=>poses.includes(p))??'idle'
  return {id,name,school,icon,pose:art(pose,'throw','jump','happy'),base:art('show','idle'),hit:art('surprised','dizzy'),win:art('happy','show'),
    moves:[strike,guard,ultimate],element,questions:entries.map(v=>prompts.find(q=>v.startsWith(q.word+q.index)))}
}

export const HP=9
// 對手每三回合蓄力一次。防守也反彈一點，避免兩邊一直擋下去。
export const enemyMove=turn=>[0,2,0,1,2,0][turn%6]
// 我方和對手共用同一種大招規則，預告與實際扣血都讀這裡。
export function skill(school,move){
  if(move!==2)return {power:move===1?1:2,heal:0,pierce:0,tag:move===1?'guard':'attack'}
  if(school==='star'||school==='fire')return {power:5,heal:0,pierce:0,tag:'power'}
  if(school==='bolt'||school==='wind')return {power:4,heal:0,pierce:1,tag:'pierce'}
  return {power:4,heal:1,pierce:0,tag:'heal'}
}
export function resolveTurn(state,move,school,opponent){
  if(state.hp<=0||state.rival<=0||![0,1,2].includes(move)||move===2&&state.energy<2)return null
  const foe=enemyMove(state.turn)
  const mine=skill(school,move),theirs=skill(opponent,foe)
  const hit=(skill,block)=>Math.max(0,skill.power-(block===1?3-skill.pierce:0))
  const afterHit=Math.max(0,state.rival-hit(mine,foe))
  const healed=Math.min(HP,state.hp+mine.heal)
  const hp=afterHit?Math.max(0,healed-hit(theirs,move)):healed
  const rival=afterHit?Math.min(HP,afterHit+theirs.heal):0
  return {hp,rival,afterHit,healed,energy:move===2?0:Math.min(2,state.energy+1),turn:state.turn+1}
}
export function validBattle(e){
  const q=prompts.find(p=>p.word===e.word&&p.char===e.char)
  return !!q&&[q.char,...q.other].includes(e.picked)&&[0,1,2].includes(e.move)&&
    [e.hero,e.rival].every(id=>typeof id==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(id))&&e.hero!==e.rival&&
    ['playing','won','lost'].includes(e.result)
}

// 先複習上次首答選錯的詞，再挑看過的字。同一局不重出，重新選招也不換題。
export function deckFor(hero,known,watched,history,random=Math.random){
  const available=q=>[...q.word,...q.other].every(c=>known.has(c))
  const own=hero.questions.filter(available)
  const pool=prompts.filter(available)
  return pool.map(q=>{
    const prev=history?.[q.word]
    const rank=(prev&&prev.picked!==q.char?0:own.includes(q)?2:5)+(prev?.picked===q.char?5:0)+(watched[q.char]?0:1)+random()
    const cards=[q.char,...q.other].map(char=>({char,key:random()})).sort((a,b)=>a.key-b.key).map(o=>o.char)
    return {...q,rank,cards}
  }).sort((a,b)=>a.rank-b.rank)
}
