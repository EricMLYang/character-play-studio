import {useEffect,useState} from 'react'
import {loadChar} from '../../play/Strokes'
import type {StrokeData} from '../../play/building'
import {Card} from '../../play/bonus/Kit'
import {boing,clink,crack,toot,achoo,rumble} from '../../lib/sfx'
import {NoseRun} from './NoseRun'
import {EggSong} from './EggSong'
import {BunThief} from './BunThief'
import {LionHair} from './LionHair'
import {timing} from './ReelKit'

const films={noserun:NoseRun,eggsong:EggSong,bunthief:BunThief,lionhair:LionHair}
const names={noserun:'小豬',eggsong:'雷蛙',bunthief:'小老鼠',lionhair:'獅子'}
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
function Word({c,t,book}:{c:string;t:number;book:string}){
  const [data,set]=useState<StrokeData>()
  useEffect(()=>{
    let active=true
    loadChar(c).then(d=>{if(active)set(d)}).catch(()=>{})
    return ()=>{active=false}
  },[c])
  const groups=pieces[c]
  const [x,y]=book==='lionhair'?lionSpots[c]??[431,194]:'跑跳腳'.includes(c)?[415,346]:'花菜葉笑雲雪星'.includes(c)?[453,110]:[431,194]
  const targets:[number,number][]=c==='雨'?[[548,214],[597,320],[696,232],[755,331]]:[[x/.61,(y+24)/.61]]
  return <g transform="translate(0 -24) scale(.61)" opacity={1-timing(t).ease(5,.65)}>
    <Card t={t*.78} data={data} char={c} shot={{line:'',groups,targets,color:'#075584'}}/>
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
    if(hits%3===0)({noserun:achoo,eggsong:toot,bunthief:crack,lionhair:rumble})[props.book]()
    else if(hits%2)boing()
    else clink()
  }
  return <button className="bonus-tap" style={{width:'100%',height:'100%'}} onClick={poke} aria-label={'點點'+names[props.book]}>
    <ReelFrame {...props} age={age} hits={tap.hits}/>
  </button>
}
