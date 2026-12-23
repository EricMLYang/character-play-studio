// 演的是本尊：星弓龍。等金環排成一直線，一箭穿三星。
import type {Move, Fx} from '../../anim/clip'
import {scene} from '../../story/scene'

const pose = (at:number, name:string):Move => ({at, actor:'dragon', do:'swap', emoji:'hero:skyshot/'+name})
const fly = (actor:string, at:number, x:number, y:number, dur:number, arc=0):Move =>
  ({actor, at, do:'moveTo', to:{x,y}, dur, arc, ease:'inOut'})
const rings = [86,55,24].map((x,i)=>({
  id:'ring'+i, x, y:i===1?20:56, hit:4.55+i*.4, back:7+i*.41,
}))
function ringMoves({id:actor,x,y,hit,back}:typeof rings[number]):Move[] {
  return [
    {actor,at:.15+(86-x)/90,do:'pop',dur:.32},
    fly(actor,1,x,76-y,1.15),fly(actor,2.15,x,y,1.1),
    fly(actor,3.25,x,36,1.18),
    {actor,at:hit,do:'swap',emoji:'⭐'},
    {actor,at:hit,do:'tint',filter:''},
    {actor,at:hit,do:'scaleTo',amount:.64,dur:.32},
    {actor,at:hit,do:'spin',amount:360,dur:.6,pivot:'center'},
    fly(actor,5.85,x,54,1.05,12),
    fly(actor,back,68,31,.88,16),
    {actor,at:back+.8,do:'vanish',dur:.12},
  ]
}
const flash = (at:number,x:number,y:number):Fx=>({at,x,y,kind:'burst',emoji:'✨',n:6,dur:.52,scale:.78})
export default scene({
  duration:11,
  bg:{top:'#19164e',bottom:'#ce5987',floor:'#49357a',scenery:'night'},
  actors:[
    ...rings.map(({id,x,y})=>({id,x,y,size:21,emoji:'⭕',hidden:true,float:true,tint:'hue-rotate(48deg) brightness(1.55)'})),
    {id:'dragon',emoji:'hero:skyshot/idle',x:132,y:53,size:56},
    {id:'arrow',emoji:'prop:gold-arrow',x:121,y:27,size:32,float:true,hidden:true},
  ],
  moves:[
    pose(.8,'surprised'),pose(1.6,'ready'),
    pose(2.25,'jump'),fly('dragon',2.25,128,36,1.04),
    pose(3,'nock'),pose(3.58,'draw'),
    // 金箭的箭桿在道具圖下半部，箭頭每 0.4 秒經過一個環。
    pose(4.28,'release'),{actor:'arrow',at:4.28,do:'pop',dur:.02},
    {actor:'arrow',at:4.28,do:'moveTo',to:{x:-20,y:27},dur:1.82,ease:'linear'},
    ...rings.flatMap(ringMoves),
    pose(5.62,'jump'),fly('dragon',5.62,113,53,.79,4),
    pose(6.41,'ready'),pose(6.78,'happy'),
    {actor:'dragon',at:6.83,do:'hop',amount:5,dur:.42},
    pose(7.4,'show'),fly('dragon',7.4,82,53,.43,5),
    {actor:'dragon',at:8.72,do:'hop',amount:3,dur:.35},
    // 結尾不停住：再擺一次姿勢
    {actor:'dragon',at:9.95,do:'hop',amount:5,dur:.4},{actor:'dragon',at:10.4,do:'squash',amount:.12,dur:.35},
  ],
  fx:[
    {at:2.25,kind:'puff',x:132,y:76,n:6,dur:.5},
    flash(3.6,104,36),
    {at:4.28,kind:'line',actor:'arrow',dx:10,dy:9,to:{x:112,y:36},width:2,color:'#ffcb44',dur:1.64},
    ...rings.map(r=>flash(r.hit,r.x,36)),
    {at:6.41,kind:'puff',x:113,y:76,n:6,dur:.36},
    ...rings.map(r=>flash(r.back+.82,68,31)),
    {at:8.79,kind:'burst',actor:'dragon',dy:-7,emoji:'⭐',n:9,dur:1.1,scale:1.2},
  ],
  camera:[
    {at:-.3,dur:0,do:'zoom',amount:1.01,to:{x:80,y:45}},
    {at:4.28,dur:.22,do:'shake',amount:1.4},
    {at:8.78,dur:.68,do:'zoom',amount:1.3,to:{x:86,y:62}},
  ],
  cues:[
    ...rings.map((r,i)=>({at:.15+i*.34,sfx:'plop' as const})),
    {at:2.25,sfx:'whoosh'},{at:3.58,sfx:'blip'},{at:4.28,sfx:'crack'},
    ...rings.map(r=>({at:r.hit,sfx:'clink' as const})),
    {at:6.41,sfx:'boing'},...rings.map(r=>({at:r.back,sfx:'whoosh' as const})),
    {at:8.79,sfx:'cheer'},{at:9.48,say:'星弓龍'},
  ],
})
