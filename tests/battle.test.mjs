import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { POSES } from '../src/play/poses.ts'
import { fighter, signatures, BATTLE_LINES, prompts, duelResult, poseAt, deckFor } from '../shared/battle.mjs'
import { recordEvent, acceptEvent } from '../shared/play-events.mjs'

const known=new Set(JSON.parse(fs.readFileSync('data/characters.json')).characters.map(x=>x.char))
const roster=Object.keys(POSES)
const lines=new Set(BATTLE_LINES)
test('英雄對戰：登記角色有可用圖、招式與配音；新來的只要站姿也可以上場',()=>{
  for(const id of roster){
    const hero=fighter(id,id,POSES[id])
    assert.ok(POSES[id].includes('idle'))
    for(const pose of ['idle',hero.pose,hero.ready,hero.charge,hero.base,hero.win,hero.hit,hero.land]){
      assert.ok(fs.existsSync('public/hero/'+id+'/'+pose+'.png'),id+'/'+pose)
    }
    assert.ok(lines.has(hero.move),hero.move)
    assert.equal(new Set(hero.questions.map(q=>q.word)).size,6)
    if(signatures[id])assert.equal(hero.pose,signatures[id][3])
  }
  for(const id of Object.keys(signatures))assert.ok(roster.includes(id))
  const future=fighter('future','新朋友',['idle'])
  assert.equal(future.pose,'idle')
  assert.ok(lines.has(future.move))
  assert.deepEqual(future,fighter('future','新朋友',['idle']))
})

test('每張題卡有一個答案和兩個不同的干擾字。例句、名稱和字音完整，錯過的詞優先',()=>{
  for(const q of prompts){
    assert.equal(q.word[q.index],q.char)
    assert.equal(new Set([q.char,...q.other]).size,3)
    assert.ok(q.sentence.includes(q.word))
    for(const text of [q.word,q.sentence,q.char,...q.other])assert.ok(lines.has(text),text)
    for(const c of [...q.word,...q.other])assert.ok(known.has(c),c)
  }
  const hero=fighter('skyshot','星弓龍',POSES.skyshot)
  const deck=deckFor(hero,known,{}, {'火車':{picked:'口'}},()=>.3)
  assert.equal(deck[0].word,'火車')
  assert.equal(new Set(deck.map(c=>c.word)).size,deck.length)
  assert.ok(deck.slice(1,6).every(q=>hero.questions.some(c=>q.word===c.word)))
  const limited=new Set(known);limited.delete('火')
  assert.ok(deckFor(hero,limited,{}).every(q=>!q.word.includes('火')&&!q.cards.includes('火')))
})

test('紀錄保留第一次選字，離線重送不重算；不接受不在選項內的字或同一位對手',()=>{
  const event={id:'duel-1234',at:new Date().toISOString(),hero:'comet',rival:'skyshot',word:'月光',char:'月',picked:'魚',move:0,result:'won'}
  const save=(p,e)=>recordEvent(p,'battle',e,c=>known.has(c))
  const {progress}=save({watched:{}},event)
  assert.equal(progress.battle.games,1)
  assert.equal(progress.battle.wins,1)
  assert.equal(progress.battle.words.月光.first,0)
  assert.equal(progress.battle.words.月光.picked,'魚')
  assert.equal(save(progress,event).added,false)
  const again=save(progress,{...event,id:'duel-5678',picked:'月',result:'playing'}).progress
  assert.equal(again.battle.games,1)
  assert.equal(again.battle.words.月光.tries,2)
  assert.equal(again.battle.words.月光.first,1)
  for(const bad of [{picked:'馬'},{char:'光'},{move:4},{rival:'comet'},{result:'win'}]){
    assert.equal(acceptEvent('battle',{...event,...bad},()=>true),false)
  }
})

test('一次選字即結算，答錯對手贏，錯誤結果和無效選項不收',()=>{
  const hero=fighter('skyshot','星弓龍',POSES.skyshot)
  for(const q of deckFor(hero,known,{})){
    assert.equal(duelResult('skyshot','skyshot',q,q.char),null)
    assert.equal(duelResult('skyshot','comet',q,'錯'),null)
    for(const c of q.cards){
      const event=duelResult('skyshot','comet',q,c)
      const e={...event,id:'battle-123',at:new Date().toISOString()}
      assert.equal(event.result,c===q.char?'won':'lost')
      assert.equal(acceptEvent('battle',{...e,result:'playing'},()=>true),false)
      assert.equal(acceptEvent('battle',{...e,result:c===q.char?'lost':'won'},()=>true),false)
      const {progress}=recordEvent({watched:{}},'battle',e,c=>known.has(c))
      assert.equal(progress.battle.games,1)
      assert.equal(progress.battle.wins,Number(c===q.char))
      assert.equal(progress.battle.words[q.word].picked,c)
    }
  }
})

test('招牌姿勢照順序上場，只有一張圖的新角色每個階段都有畫面',()=>{
  const poses=['ready','charge','pose','win','hit','land']
  const stages=id=>{
    const actor=fighter(id,id,POSES[id]??['idle'])
    return poses.map(key=>actor[key])
  }
  assert.deepEqual(stages('skyshot').slice(0,3),['nock','draw','release'])
  assert.deepEqual(stages('comet').slice(0,3),['dash','stride','kick'])
  assert.deepEqual(stages('future'),poses.map(()=>'idle'))
})

test('勝負兩邊每格都落在角色自己的姿勢表，受擊和落地不用階段名稱當檔名',()=>{
  for(const id of roster){
    const f=fighter(id,id,POSES[id])
    for(const win of [true,false])for(const beat of [null,'ready','charge','pose','hit','land','win']){
      assert.ok(POSES[id].includes(poseAt(f,win,beat)),id+' '+beat)
    }
    assert.equal(poseAt(f,false,'hit'),f.hit)
    assert.equal(poseAt(f,false,'land'),f.land)
  }
})
