import {useEffect,useState} from 'react'
import {loadChar} from '../../play/Strokes'
import type {StrokeData} from '../../play/building'
import {Card} from '../../play/bonus/Kit'
import {boing,clink,crack,toot,achoo,rumble,burp} from '../../lib/sfx'
import {NoseRun} from './NoseRun'
import {EggSong} from './EggSong'
import {BunThief} from './BunThief'
import {LionHair} from './LionHair'
import {GoatEat} from './GoatEat'
import {SunAwake} from './SunAwake'
import {timing} from './ReelKit'

const films={noserun:NoseRun,eggsong:EggSong,bunthief:BunThief,lionhair:LionHair,goateat:GoatEat,sunawake:SunAwake}
const names={noserun:'小豬',eggsong:'雷蛙',bunthief:'小老鼠',lionhair:'獅子',goateat:'山羊',sunawake:'太陽'}
type Frame={book:keyof typeof films;beat:string;time:number}
// 筆畫順序取自 public/strokes。提示和部首不同時，依實際說出的部件取筆畫。
const pieces:Record<string,number[][]|'whole'>={
  鼻:[[0,1,2,3,4,5]],石:[[2,3,4]],辣:[[7,8,9,10,11,12,13]],
  雨:[[4],[5],[6],[7]],耳:'whole',牙:'whole',豆:'whole',
}
// 《獅子的頭髮飛了》部件的落點（整張字框的中心；部首偏在原字的那一側，所以要跟著偏）
const lionSpots:Record<string,[number,number]>={
  蛇:[498,192],蜂:[498,192],雲:[470,140],燕:[540,140],茶:[215,352],河:[658,398],花:[470,262],糖:[498,246],雪:[470,252],
}
// 《山羊什麼都吃》：部件落在要吃的東西上（老鼠舉著的苦瓜、辣椒、星星、冰塊、閃電，飛過來的飛機、三隻飛蟲、蝴蝶、球）。
// 座標是整張字框的中心，部件偏在原字的哪一側，字框就往反方向偏，部件才剛好蓋在東西上
const goatSpots:Record<string,[number,number][]>={
  苦:[[215,275]],辣:[[203,235]],星:[[230,282]],冰:[[253,260]],電:[[230,270]],
  機:[[402,228]],蟲:[[360,194],[492,126],[536,166]],蝶:[[424,200]],球:[[424,215]],
}
// 《山羊什麼都吃》自己的拆法（只在這本用；別本的同一個字照舊）
const goatPieces:Record<string,number[][]>={蟲:[[0,1,2,3,4,5],[6,7,8,9,10,11],[12,13,14,15,16,17]]}
// 《太陽不想睡》：部件落在那樣東西上（牛、龜整個字落在牠身上，火字旁落在燈芯，雨字頭落在雲上，木字旁落在棕熊、四點落在黑熊，
// 夢裡的餅、球、蟹）。座標照逐格截圖量過，部件會落在這附近
const sunSpots:Record<string,[number,number]>={牛:[330,300],龜:[430,320],燈:[462,342],雷:[640,150],棕:[410,250],黑:[385,262],餅:[405,135],球:[372,100],蟹:[405,95]}
// 《太陽不想睡》自己的拆法：牛、龜沒有部首資料整個字飛；黑說的是「下面四點」
const sunPieces:Record<string,number[][]|'whole'>={牛:'whole',龜:'whole',黑:[[8,9,10,11]]}
// 這本的東西一吃下去就不見了：部件碰到以後不多停，2.05～2.2 秒把卡片的時間往前撥，部件直接飛回字裡
const cardTime=(book:string,t:number)=>book==='goateat'?t*.78+1.07*Math.max(0,Math.min(1,(t-2.05)/.15)):t*.78
function Word({c,t,book}:{c:string;t:number;book:string}){
  const [data,set]=useState<StrokeData>()
  useEffect(()=>{
    let active=true
    loadChar(c).then(d=>{if(active)set(d)}).catch(()=>{})
    return ()=>{active=false}
  },[c])
  const groups=book==='goateat'&&goatPieces[c]?goatPieces[c]:book==='sunawake'&&sunPieces[c]?sunPieces[c]:pieces[c]
  const [x,y]=book==='lionhair'?lionSpots[c]??[431,194]:book==='sunawake'?sunSpots[c]??[431,194]:'跑跳腳'.includes(c)?[415,346]:'花菜葉笑雲雪星'.includes(c)?[453,110]:[431,194]
  const spots=book==='goateat'?goatSpots[c]:undefined
  const targets:[number,number][]=spots?spots.map(([sx,sy])=>[sx/.61,(sy+24)/.61]):c==='雨'?[[548,214],[597,320],[696,232],[755,331]]:[[x/.61,(y+24)/.61]]
  return <g transform="translate(0 -24) scale(.61)" opacity={1-timing(t).ease(5,.65)}>
    <Card t={cardTime(book,t)} data={data} char={c} shot={{line:'',groups,targets,color:'#075584'}}/>
  </g>
}
export function ReelFrame({book,beat,time:t,hits=0,age=10}:Frame&{hits?:number;age?:number}){
  const [page,c='']=beat.split(':')
  const Film=films[book]
  const pulse=timing(age).arc(0,.77)
  const z=1+.045*pulse+(c ? 0 : .045*timing(t).ease(.5,4))
  // aria-label 給 npm run anim:shot 認這一段載好了沒（跟 Mooncake 一樣）
  return <svg className="anim-stage" viewBox="0 0 800 450" aria-hidden="true" aria-label={`${beat} 的動畫`} data-ready="" data-reel={book} data-beat={beat}>
    <g transform={`translate(400 225) scale(${z}) translate(-400 -225)`}>
      <Film page={page} t={t} c={c} hits={hits} pulse={pulse}/>
    </g>
    {c&&<Word key={c} c={c} t={t} book={book}/>}
  </svg>
}
export default function StoryReel(props:Frame){
  const [tap,set]=useState({at:-10,hits:0})
  const age=props.time-tap.at
  function poke(){
    if(age<.22 && age>=0)return
    const hits=tap.hits+1
    set({at:props.time,hits})
    if(hits%3===0)({noserun:achoo,eggsong:toot,bunthief:crack,lionhair:rumble,goateat:burp,sunawake:achoo})[props.book]()
    else if(hits%2)boing()
    else clink()
  }
  return <button className="bonus-tap" style={{width:'100%',height:'100%'}} onClick={poke} aria-label={'點點'+names[props.book]}>
    <ReelFrame {...props} age={age} hits={tap.hits}/>
  </button>
}
