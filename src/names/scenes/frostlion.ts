// 演的是本尊：冰甲獅。躍過三座冰山，卻在最小的冰塊上滑了一跤。
import type {Move,Fx} from '../../anim/clip'
import {scene} from '../../story/scene'

const pose=(at:number,name:string):Move=>({at,actor:'lion',do:'swap',emoji:'hero:frostlion/'+name})
const hills=[94,70,44].map((x,i)=>({id:'ice'+i,x,size:20+i*4,at:1.9+i*.32}))
const snow=(at:number,x:number):Fx=>({at,kind:'burst',emoji:'❄️',n:7,x,y:61,dur:.64,scale:.8})
export default scene({
  duration:10.8,
  bg:{top:'#325fc0',bottom:'#d5faff',floor:'#aeebff',scenery:'snow'},
  actors:[
    ...hills.map(({id,x,size})=>({id,x,y:76-size*.42,size,emoji:'prop:ice',hidden:true})),
    {id:'tiny',emoji:'prop:ice',x:25,y:73,size:8},
    {id:'lion',emoji:'hero:frostlion/idle',x:129,y:54,size:54},
  ],
  moves:[
    pose(.47,'ready'),pose(1,'lift'),pose(1.73,'slam'),
    ...hills.map(({id,at}):Move=>({at,actor:id,do:'pop',dur:.38})),
    pose(2.79,'show'),pose(3.54,'ready'),pose(3.86,'jump'),
    {actor:'lion',at:3.86,do:'moveTo',to:{x:25,y:50},arc:24,dur:2.09,ease:'linear'},
    ...hills.map(({id},i):Move=>({actor:id,at:4.32+i*.46,do:'vanish',dur:.29})),
    pose(5.95,'surprised'),{actor:'lion',at:5.96,do:'flip'},
    {actor:'lion',at:5.97,do:'moveTo',to:{x:75,y:54},dur:.96,arc:8},
    {actor:'tiny',at:5.97,do:'moveTo',to:{x:-7,y:73},dur:.52,arc:4},
    pose(6.86,'dizzy'),{actor:'lion',at:6.9,do:'squash',amount:.22,dur:.28},
    pose(8,'happy'),{at:8,actor:'lion',do:'hop',amount:5,dur:.48},
    pose(8.94,'show'),
    // 結尾不停住：剛才滑走的那顆小冰塊掉回頭上
    {actor:'tiny',at:8.6,do:'moveTo',to:{x:77,y:-8},dur:.01},{actor:'tiny',at:9.65,do:'moveTo',to:{x:74,y:36},dur:.34,ease:'in'},
    {actor:'tiny',at:9.99,do:'hop',amount:6,dur:.3},{actor:'lion',at:9.99,do:'squash',amount:.16,dur:.35},pose(10,'surprised'),pose(10.42,'happy'),
  ],
  fx:[...hills.map(h=>snow(h.at,h.x)),...hills.map((h,i)=>snow(4.32+i*.46,h.x)),
    {at:6.96,kind:'dizzy',actor:'lion',dur:.88},
    {at:8.96,kind:'burst',actor:'lion',dy:-6,emoji:'✨',n:9,dur:1,scale:1.1}],
  // 大鎚砸下去、冰塊砸到頭：白光閃一下
  lights:[{at:1.73,dur:.05,level:-.3},{at:1.78,dur:.3,level:0},{at:9.99,dur:.05,level:-.2},{at:10.04,dur:.25,level:0}],
  camera:[{at:-.3,dur:0,do:'zoom',amount:1.01,to:{x:80,y:45}},{at:1.75,dur:.26,do:'shake',amount:1.6},
    {at:8.3,dur:.64,do:'zoom',amount:1.27,to:{x:50,y:59}}],
  cues:[{at:.46,sfx:'tap'},{at:1,sfx:'whoosh'},{at:1.73,sfx:'crack'},
    ...hills.map(h=>({at:h.at,sfx:'clink' as const})),{at:3.86,sfx:'boing'},
    ...hills.map((_,i)=>({at:4.32+i*.46,sfx:'poof' as const})),
    {at:5.97,sfx:'slide'},{at:6.9,sfx:'bonk'},{at:8,sfx:'boing'},{at:8.95,sfx:'cheer'},{at:9.32,say:'冰甲獅'},{at:9.99,sfx:'bonk'}],
})
