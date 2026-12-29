import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {STORIES, storyById, storyLines, beatsOf, isChoice, beatOf, stickersOf, choiceChars} from '../shared/stories.mjs'
import {loadStoryScenes} from '../scripts/story-check.mjs'

const vite=await createServer({configFile:false,server:{middlewareMode:true,ws:false,hmr:false,watch:null},
  esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
// 書單從 films/ 每個檔匯出的 reels 來。自備播放器的《月餅》另見 tests/mooncake.test.mjs
const {ReelFrame}=await vite.ssrLoadModule('/src/story/films/StoryReel.tsx')
const {loadReel,reelOf,hasReel}=await vite.ssrLoadModule('/src/story/films/load.ts')
// 共用的零件，不是一本書
const PARTS=['ReelKit.tsx','StoryReel.tsx','MoonArt.tsx','CrewKit.tsx','KingKit.tsx','Glyph.tsx']
const REELS=[]
for(const file of fs.readdirSync('src/story/films').filter(f=>f.endsWith('.tsx')&&!PARTS.includes(f))){
  const {reels}=await vite.ssrLoadModule('/src/story/films/'+file)
  assert.ok(reels?.length,file+' 沒有匯出 reels')
  for(const {id} of reels){
    assert.ok(hasReel(id),`${file} 的 ${id} 照代號找不到：檔名要跟故事代號一樣（不分大小寫），一個檔放兩本的要寫進 films/load.ts 的 TWO_IN_ONE`)
    await loadReel(id)
    assert.ok(reelOf(id),id+' 找到別的檔去了')
  }
  REELS.push(...reels)
}
const reels=REELS.filter(reel=>reel.Scene)
const books=reels.map(reel=>storyById(reel.id))

test('每本關節動畫故事各有四次選字、九張貼紙、三個可更換的結局',async()=>{
  const lines=new Set(storyLines())
  for(const book of books){
    const scenes=await loadStoryScenes(book.id)
    assert.ok(book.reelCover && fs.existsSync('public/story-covers/'+book.id+'.png'))
    const decisions=book.pages.filter(isChoice)
    assert.equal(decisions.length,4)
    assert.equal(stickersOf(book).length,9)
    assert.equal(beatsOf(book).length,18)
    assert.ok(decisions[0].all)
    assert.equal(decisions.at(-1).options.filter(o=>o.ok).length,3)
    for(const page of decisions)for(const o of page.options){
      const clip=scenes[beatOf(page,o)]
      assert.equal(clip.film.hint,o.hint)
      assert.ok(o.hint&&lines.has(o.hint))
      assert.ok(clip.cues.find(c=>c.say).at>2)
      const data=JSON.parse(fs.readFileSync('public/strokes/'+o.char+'.json'))
      assert.ok(data.strokes.length)
      if(!'鼻石雨豆耳牙牛龜黑馬兔米火大小飛手丟鳥山犬水日目車魚鹿毛光土龍高月人'.includes(o.char))assert.ok(data.radStrokes?.length)
    }
  }
})

test('每一段都可獨立畫出開頭、連點反應、選字結果及收尾',async()=>{
  for(const book of books){
    const scenes=await loadStoryScenes(book.id)
    for(const beat of beatsOf(book)){
      const clip=scenes[beat]
      assert.equal(clip.film.id,book.id)
      assert.equal(clip.film.beat,beat)
      assert.ok(clip.cues.some(c=>c.sfx))
      for(const time of [0,2.2,3.7,5.2,clip.duration]){
        const render=extra=>renderToStaticMarkup(createElement(ReelFrame,{book:book.id,beat,time,...extra}))
        const svg=render({})
        assert.doesNotMatch(svg,/NaN|Infinity|undefined/,book.id+'/'+beat)
        for(const [,src] of svg.matchAll(/<image [^>]*href="(\/(?:hero|emoji3d)\/[^"]+\.png)"/g)){
          assert.ok(fs.existsSync('public'+src),book.id+'/'+beat+' 找不到 '+src)
        }
        assert.ok(svg.includes('data-beat="'+beat+'"'))
        if(time===2.2)assert.notEqual(svg,render({age:.38,hits:3}))
      }
    }
  }
})

test('劇本用到的動畫都有戲，沒有哪一本登記兩次',async()=>{
  const ids=REELS.map(reel=>reel.id)
  assert.equal(new Set(ids).size,ids.length,'同一本登記了兩次')
  for(const story of STORIES){
    const scenes=await loadStoryScenes(story.id)
    const films=new Set(Object.values(scenes??{}).filter(clip=>clip.film).map(clip=>clip.film.id))
    assert.deepEqual([...films],ids.includes(story.id)?[story.id]:[],story.id+' 的劇本與登記表對不上')
  }
})

test('落點與拆法只寫這本用到的字，拆幾塊就有幾個落點',()=>{
  // 兩本可以共用一張表，所以照「用到這張表的書」合起來算
  const users=new Map()
  for(const reel of reels)for(const table of [reel.spots,reel.pieces].filter(Boolean)){
    users.set(table,[...(users.get(table)??[]),...choiceChars(storyById(reel.id))])
  }
  for(const [table,chars] of users)for(const c of Object.keys(table))assert.ok(chars.includes(c),'表裡的「'+c+'」沒有書用到')
  for(const reel of reels)for(const [c,spot] of Object.entries(reel.spots??{})){
    const pieces=reel.pieces?.[c]
    assert.equal(Array.isArray(spot[0])?spot.length:1,Array.isArray(pieces)?pieces.length:1,reel.id+' 的「'+c+'」')
  }
})

test('播放器不認書：StoryReel、AnimPlayer 裡沒有任何一本動畫的代號',()=>{
  for(const file of ['src/story/films/StoryReel.tsx','src/anim/AnimPlayer.tsx']){
    const src=fs.readFileSync(file,'utf8')
    for(const {id} of REELS)assert.doesNotMatch(src,new RegExp(`['"\`]${id}['"\`]`),file+' 寫死了 '+id)
  }
})
