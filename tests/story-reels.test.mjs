import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {storyById, storyLines, beatsOf, isChoice, beatOf, stickersOf} from '../shared/stories.mjs'
import {loadStoryScenes} from '../scripts/story-check.mjs'

const books=['bunthief','eggsong','noserun','lionhair','goateat','sunawake','threebelly','threegate','skypig','tinyspark','blackpaw','fastbun','shystar','fishball','icewalk','sunice'].map(storyById)

test('十六本新故事各有四次選字、九張貼紙、三個可更換的結局',async()=>{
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
      if(!'鼻石雨豆耳牙牛龜黑馬兔米火大小飛手'.includes(o.char))assert.ok(data.radStrokes?.length)
    }
  }
})

test('全部 288 段可獨立畫出開頭、連點反應、選字結果及收尾',async()=>{
  const vite=await createServer({configFile:false,server:{middlewareMode:true,ws:false,hmr:false,watch:null},
    esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true}})
  try{
    const {ReelFrame}=await vite.ssrLoadModule('/src/story/films/StoryReel.tsx')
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
  }finally{await vite.close()}
})
