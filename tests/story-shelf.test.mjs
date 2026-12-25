import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {EXTRAS,SHELF_VOICE} from '../shared/story-extras.mjs'
import {beatOf,storyById,storyLines,stickersOf,isChoice} from '../shared/stories.mjs'
import {beatBefore,bookmark,visibleBooks,unlocked,emptyShelf,dailyGags,reviewBook} from '../src/play/storyShelf.ts'

function make(id,left=0){
  const story=storyById(id)
  return {story,count:1,open:true,need:[],stickers:stickersOf(story).map((s,i)=>({...s,got:i>=left}))}
}
test('書籤找回加演版原頁和原選字，失效的頁或鎖書不續讀',()=>{
  const b=make('cold')
  const p=b.story.pages.find(isChoice),picked=p.options[0].char
  const mark={page:p.id,picked,tried:{[p.id]:[picked]},bonus:true}
  const state={...emptyShelf,marks:{cold:mark}}
  const saved=bookmark(b,state)
  assert.equal(saved.option,p.options[0])
  assert.equal(b.story.pages[saved.index],p)
  assert.equal(saved.mark.bonus,true)
  assert.equal(bookmark({...b,open:false},state),undefined)
  assert.equal(bookmark(b,{...state,marks:{cold:{...mark,page:'gone'}}}),undefined)
})
test('接著讀停在選字那一頁：舞台擺回剛選過的結果，還沒選就擺上一頁，不會停在封面',()=>{
  const b=make('fishing')
  const [,first,,second]=b.story.pages
  assert.equal(beatBefore(b,1,{}),'go')
  assert.equal(beatBefore(b,1,{[first.id]:['蛙']}),beatOf(first,first.options[0]))
  assert.equal(beatBefore(b,3,{[first.id]:['蛙','蛇']}),'again')
  assert.equal(beatBefore(b,3,{[second.id]:['蛙']}),beatOf(second,second.options[1]))
  // 第一頁就要選字：前面什麼都沒有，維持封面
  const cold=make('cold')
  const start={...cold,story:{...cold.story,pages:cold.story.pages.filter(isChoice)}}
  assert.equal(beatBefore(start,0,{}),undefined)
})
test('最近優先本機續讀，最愛、差一張與五本彩蛋獨立過濾，不解鎖未完讀的書',()=>{
  const books=[make('cold'),make('cake',1),make('dark'),{...make('thief'),count:0}]
  const s={...emptyShelf,hearts:['cake'],recent:['dark','cold','dark','gone']}
  const list=tab=>visibleBooks(books,s,tab).map(b=>b.story.id)
  assert.deepEqual(list('recent'),['dark','cold'])
  assert.deepEqual(list('last'),['cake'])
  assert.deepEqual(list('hearts'),['cake'])
  assert.deepEqual(list('gifts'),['cold','cake','thief'])
  assert.deepEqual(books.map(unlocked),[true,false,false,false])
  assert.equal(unlocked({...books[0],open:false}),false)
})
test('精選保留常玩字和待複習字，其餘每日輪替，複習不跳進未讀的書',()=>{
  const day='2026-12-13'
  const games=[...'火水風花草鳥蟲魚手頭腳耳'].map(char=>({char}))
  const p={gags:{耳:{opens:3}},recall:{火:{due:day,wrong:1}}}
  const chars=d=>dailyGags(games,p,d).map(g=>g.char)
  assert.deepEqual(chars(day).slice(0,2),['火','耳'])
  assert.equal(new Set(chars(day)).size,6)
  assert.notDeepEqual(chars(day),chars('2026-12-14'))
  assert.equal(reviewBook([make('cold')],p,day).char,'火')
  assert.equal(reviewBook([{...make('cold'),count:0}],p,day),undefined)
})
test('五部番外篇的提示和旁白都有收錄，每一幕可獨立畫出與點擊',async()=>{
  const lines=new Set(storyLines())
  assert.equal(Object.keys(EXTRAS).length,5)
  for(const line of Object.values(SHELF_VOICE))assert.ok(lines.has(line))
  const vite=await createServer({configFile:false,server:{middlewareMode:true,ws:false,hmr:false,watch:null},
    esbuild:{jsx:'automatic'},optimizeDeps:{noDiscovery:true}})
  try{
    const {SecretFrame}=await vite.ssrLoadModule('/src/play/bonus/SecretShow.tsx')
    for(const [id,script] of Object.entries(EXTRAS)){
      assert.ok(unlocked(make(id)))
      assert.ok(script.lines.length===3&&[script.title,...script.lines].every(l=>lines.has(l)))
      for(const u of [0,.5,1.2,1.8,2.25,2.7,3]){
        const svg=renderToStaticMarkup(createElement(SecretFrame,{id,t:u*3.5,u,bump:.72}))
        assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
        assert.ok(svg.includes('data-secret="'+id+'"'))
      }
    }
  }finally{await vite.close()}
})

test('番外篇一部一檔：secrets/ 的檔名跟 EXTRAS 一一對上，沒有孤兒檔', async () => {
  const fs = await import('node:fs')
  const files = fs.readdirSync(new URL('../src/play/bonus/secrets/', import.meta.url)).map((f) => f.replace(/\.tsx$/, '')).sort()
  assert.deepEqual(files, Object.keys(EXTRAS).sort())
  // 畫面不認得個別的番外篇：音效、走位、天色都寫在各自的檔裡
  const frame = fs.readFileSync(new URL('../src/play/bonus/SecretShow.tsx', import.meta.url), 'utf8')
  for (const id of Object.keys(EXTRAS)) assert.ok(!frame.includes(`'${id}'`), `SecretShow.tsx 不該出現 '${id}'`)
})
