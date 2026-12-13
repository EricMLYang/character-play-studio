import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {THEMES, FACTORY_LINES, FACTORY_WORDS, joinWord, TRAINS} from '../shared/factory.mjs'
import {recordEvent, acceptEvent} from '../shared/play-events.mjs'

test('工廠四組十二個詞都有語音、筆順、獨立劇情和詞義題',()=>{
  const film=readFileSync(new URL('../src/play/factory/Film.tsx',import.meta.url),'utf8')
  const vocab=new Set(JSON.parse(readFileSync(new URL('../data/characters.json',import.meta.url))).characters.flatMap(e=>e.words?.map(w=>w.text)??[]))
  assert.equal(new Set(FACTORY_WORDS).size,12)
  assert.equal(THEMES.length,4)
  for(const t of THEMES){
    assert.equal(t.choices.length,3)
    for(const [c,,line,q] of t.choices){
      const word=joinWord(t.base,c)
      assert.ok(vocab.has(word),word)
      assert.ok(film.includes("case '"+word+"':"),word)
      assert.ok([word,c,line,q].every(l=>FACTORY_LINES.includes(l)))
      assert.ok(JSON.parse(readFileSync(new URL('../public/strokes/'+c+'.json',import.meta.url))).medians.length)
    }
  }
  assert.equal(joinWord('球','地'),'地球')
  assert.equal(Object.keys(TRAINS).length,7)
})

test('自由探索、寫字、答錯再試不改認字或詞義首答，重送不重計',()=>{
  const at='2026-01-03T05:30:00Z'
  const save=(p,e)=>recordEvent(p,'factory',{at,...e},()=>false,'2026-01-03',Date.parse(at))
  const a={char:'火箭',mode:'mission',target:'火車',id:'factory-a'}
  const b=save({},a).progress
  assert.equal(save(b,a).added,false)
  const c=save(b,{char:'火車',mode:'retry',id:'factory-b'}).progress
  const d=save(c,{char:'火車',mode:'free',id:'factory-c'}).progress
  const e=save(d,{char:'火車',mode:'pen',id:'factory-d'}).progress
  assert.deepEqual(e.factory.火車,{seen:3,free:1,writes:1,attempts:1,right:0,days:['2026-01-03']})
  const f=save(e,{...a,char:'火車',id:'factory-e'}).progress
  assert.equal(f.factory.火車.right,1)
  assert.equal(f.factory.火車.attempts,2)
  assert.deepEqual(Object.keys(f).sort(),['completedEvents','factory'])
  for(const bad of [{target:'足球'},{target:undefined},{mode:'pen'},{mode:'free'},{mode:'unknown'},{char:'火牛'}]){
    assert.equal(acceptEvent('factory',{...a,at,...bad},()=>true),false)
  }
})
