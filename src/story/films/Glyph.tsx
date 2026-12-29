import {useEffect,useState} from 'react'
import {loadChar} from '../../play/Strokes'
import type {StrokeData} from '../../play/building'

/** 筆順資料：換字才重抓 */
export function useGlyph(char:string){
  const [data,set]=useState<StrokeData>()
  useEffect(()=>{let on=true;if(char)loadChar(char).then(d=>{if(on)set(d)}).catch(()=>{});return()=>{on=false}},[char])
  return char?data:undefined
}
/**
 * 動畫裡要給他讀的字：用筆順資料畫楷書，不要用 <text>。(x,y) 是字的正中間，size 是字的大小。
 * 系統的楷書只有 Mac 有，iPad 上會變成黑體，筆畫跟課本不一樣（2026-12-30，ipad:check 抓到《大力神開門》的門牌）。
 */
export function Glyph({char,x=0,y=0,size,color}:{char:string;x?:number;y?:number;size:number;color:string}){
  const data=useGlyph(char),k=size/1024
  return data?<g transform={`translate(${x} ${y}) scale(${k} ${-k}) translate(-512 -388)`} fill={color}>{data.strokes.map((d,i)=><path key={i} d={d}/>)}</g>:null
}
