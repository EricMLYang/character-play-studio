// 演的是本尊：自家英雄電光豹。一個人傳球給自己，最難的不是快，是及時停下來。
import type {Move, Fx} from '../../anim/clip'
import {scene} from '../../story/scene'

const size = 48
const ground = 77 - .42 * size
const pose = (at:number, name:string):Move => ({at,actor:'cat',do:'swap',emoji:'hero:comet/'+name})
const turn = (at:number):Move => ({at,actor:'cat',do:'flip'})
const run = (at:number,x:number,dur:number,arc=0):Move => ({
  at,actor:'cat',do:'moveTo',to:{x,y:ground},dur,arc,ease:'inOut',
})
// 球用獨立的中心支點，落地後的每次反跳都比前一次低。
function ball(at:number,x:number,y:number,dur:number,arc:number,rotation:number):Move[]{
  return [
    {at,actor:'ball',do:'moveTo',to:{x,y},dur,arc,ease:'linear'},
    {at,actor:'ball',do:'rotateTo',amount:rotation,dur,ease:'linear'},
  ]
}
// 三條光線從鞋跟延伸到起跑點，離開後迅速收掉。
function streak(at:number,from:number,dir:number,dur:number):Fx[]{
  return [0,1,2].map((i):Fx=>({
    at:at+.08+i*.025,dur:dur-.13,kind:'line',actor:'cat',dx:-dir*12,dy:4+i*5,
    to:{x:from+dir*i*6,y:ground+4+i*5},width:i===1?2.3:1.1,color:['#6affff','#fff7ac','#35bfff'][i],
  }))
}
const shot = (at:number,x:number):Fx => ({at,kind:'burst',x,y:68,emoji:'⚡',n:4,scale:.7,dur:.34})
const dust = (at:number,x:number):Fx => ({at,kind:'puff',x,y:76,n:5,dur:.4})
export default scene({
  duration:11.4,
  bg:{top:'#2250af',bottom:'#a6f5f8',floor:'#8bc95b',scenery:'hills'},
  actors:[
    {id:'cat',emoji:'hero:comet/idle',x:130,y:ground,size},
    {id:'ball',emoji:'⚽',x:108,y:70,size:13,float:true,pivot:'center'},
  ],
  moves:[
    // 左傳：高球飛過頭頂，電光豹從底下追過去，轉身接球。
    pose(.32,'ready'),pose(.87,'kick'),
    ...ball(.92,50,63,1.65,40,-660),
    pose(1.15,'dash'),run(1.15,34,.94),
    pose(1.34,'stride'),pose(1.5,'dash'),pose(1.66,'stride'),pose(1.86,'brake'),
    turn(2.12),pose(2.12,'catch'),
    {at:2.57,actor:'cat',do:'tilt',amount:-8,dur:.23},
    ...ball(2.81,56,70,.32,1,45),
    pose(3.08,'laugh'),{at:3.12,actor:'cat',do:'hop',amount:2.5,dur:.24},
    // 右傳：煞車太晚，一屁股坐下，球蹦到頭上，落回腳前。
    pose(3.49,'ready'),pose(3.91,'kick'),
    ...ball(3.96,125,41,1.45,33,655),
    pose(4.14,'dash'),run(4.14,126,.85),
    pose(4.3,'stride'),pose(4.43,'dash'),pose(4.56,'stride'),pose(4.69,'brake'),
    pose(5.02,'surprised'),turn(5.15),pose(5.41,'dizzy'),
    {at:5.41,actor:'cat',do:'squash',amount:.14,dur:.26},
    ...ball(5.41,102,70,.7,18,-220),
    ...ball(6.11,100,70,.29,4,-75),
    pose(6.23,'think'),pose(6.67,'angry'),
    // 再左傳：這次踢貼地球，飛身跨過球，回頭張開雙手接住反跳。
    run(6.75,122,.28),pose(6.85,'ready'),pose(7.17,'kick'),
    ...ball(7.22,72,70,1.04,6,-450),
    ...ball(8.26,57,63,.55,11,-130),
    pose(7.41,'dash'),run(7.41,41,1.01,34),
    pose(7.56,'jump'),pose(8.24,'stride'),turn(8.43),pose(8.43,'catch'),
    {at:8.81,actor:'cat',do:'tilt',amount:-6,dur:.18},
    // 球輕輕放下，招牌勝利手勢與名字留在同一個鏡頭。
    ...ball(9.05,68,70,.39,3,95),
    ...ball(9.44,71,70,.23,2,40),
    pose(9.3,'show'),{at:9.3,actor:'cat',do:'hop',amount:4,dur:.35},
    {at:10.53,actor:'cat',do:'tilt',amount:4,dur:.35},
  ],
  fx:[
    shot(.92,108),dust(1.15,130),...streak(1.15,130,-1,.94),dust(2.04,36),
    {at:2.57,kind:'burst',x:50,y:63,n:4,emoji:'✨',dur:.35,scale:.68},
    shot(3.96,56),dust(4.14,34),...streak(4.14,34,1,.85),dust(4.9,130),
    {at:5.41,kind:'burst',x:125,y:41,n:3,emoji:'💥',dur:.22,scale:.7},
    {at:5.54,kind:'dizzy',actor:'cat',dur:.65},dust(6.11,102),
    shot(7.22,100),dust(7.41,122),dust(8.42,41),
    {at:7.57,kind:'burst',x:118,y:48,n:5,emoji:'⚡',dur:.52,scale:.8},
    {at:8.81,kind:'burst',x:57,y:63,n:5,emoji:'✨',dur:.43,scale:.82},
    {at:9.46,kind:'burst',actor:'cat',dy:-10,emoji:'✨',n:8,dur:.95,scale:1.15},
  ],
  camera:[
    {at:-.3,dur:0,do:'zoom',amount:1.01,to:{x:80,y:45}},
    {at:2.15,dur:.35,do:'zoom',amount:1.48,to:{x:4,y:79}},
    {at:3.48,dur:.43,do:'zoom',amount:1.01,to:{x:80,y:45}},
    {at:5.41,dur:.25,do:'shake',amount:.8},
    {at:5.52,dur:.42,do:'zoom',amount:1.43,to:{x:156,y:79}},
    {at:6.74,dur:.46,do:'zoom',amount:1.01,to:{x:80,y:45}},
    {at:8.44,dur:.71,do:'zoom',amount:1.69,to:{x:4,y:70}},
  ],
  lights:[{at:7.1,dur:.11,level:.18},{at:7.22,dur:.25,level:0}],
  cues:[
    {at:.32,sfx:'tap'},{at:.92,sfx:'bonk'},{at:1.15,sfx:'whoosh'},{at:1.86,sfx:'slide'},
    {at:2.57,sfx:'clink'},{at:3.13,sfx:'plop'},{at:3.96,sfx:'bonk'},
    {at:4.14,sfx:'whoosh'},{at:4.69,sfx:'slide'},{at:5.41,sfx:'boing'},
    {at:6.11,sfx:'plop'},{at:6.4,sfx:'tap'},{at:6.67,sfx:'blip'},
    {at:7.22,sfx:'crack'},{at:7.41,sfx:'whoosh'},{at:8.26,sfx:'boing'},
    {at:8.81,sfx:'clink'},{at:9.44,sfx:'cheer'},{at:9.87,say:'電光豹'},
  ],
})
