import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { POSES } from '../src/play/poses.ts'
import { fighter, signatures, BATTLE_LINES, prompts, resolveTurn, HP, deckFor } from '../shared/battle.mjs'
import { recordEvent, acceptEvent } from '../shared/play-events.mjs'

const known=new Set(JSON.parse(fs.readFileSync('data/characters.json')).characters.map(x=>x.char))
const roster=Object.keys(POSES)
const lines=new Set(BATTLE_LINES)
const turn=(s,m)=>resolveTurn(s,m,'wind','wind')
const start={hp:HP,rival:HP,turn:0,energy:0}

test('英雄對戰：登記角色有可用圖、招式與配音；新來的只要站姿也可以上場',()=>{
  for(const id of roster){
    const hero=fighter(id,id,POSES[id])
    assert.ok(POSES[id].includes('idle'))
    for(const pose of ['idle',hero.pose,hero.base,hero.win,hero.hit]){
      assert.ok(fs.existsSync('public/hero/'+id+'/'+pose+'.png'),id+'/'+pose)
    }
    for(const move of hero.moves)assert.ok(lines.has(move),move)
    assert.equal(new Set(hero.questions.map(q=>q.word)).size,6)
    if(signatures[id])assert.equal(hero.pose,signatures[id][3])
  }
  for(const id of Object.keys(signatures))assert.ok(roster.includes(id))
  const future=fighter('future','新朋友',['idle'])
  assert.equal(future.pose,'idle')
  assert.ok(lines.has(future.moves[2]))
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

test('回合：不能偷放大招，防守能擋傷害，擊倒時不再反擊，能輸也能贏',()=>{
  assert.equal(turn(start,2),null)
  const first=turn(start,0)
  assert.deepEqual(first,{hp:7,rival:7,healed:9,afterHit:7,turn:1,energy:1})
  const guard=turn(first,1)
  assert.deepEqual(guard,{hp:5,rival:6,healed:7,afterHit:6,turn:2,energy:2})
  assert.equal(turn(guard,2).energy,0)
  const run=moves=>moves.reduce(turn,start)
  const win=run([0,1,2,0,0])
  assert.equal(win.rival,0)
  assert.equal(win.hp,2)
  assert.equal(turn(win,0),null)
  assert.equal(run([0,0,0,0]).hp,0)
  assert.equal(resolveTurn(guard,2,'water','star').healed,6)
  assert.equal(resolveTurn(guard,2,'star','leaf').rival,1)
  assert.equal(resolveTurn({...guard,turn:3},2,'bolt','water').rival,4)
  let states=[start]
  for(let t=0;t<12;t++){
    states=states.flatMap(s=>[0,1,2].map(m=>turn(s,m))).filter(s=>s?.hp&&s.rival)
  }
  assert.equal(states.length,0)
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

test('不同家族互相對戰都有贏法，持續防守也能分出勝負',()=>{
  const families=new Set(roster.map(id=>fighter(id,id,POSES[id]).school))
  for(const a of families)for(const b of families){
    let states=[start],canWin=false
    for(let t=0;t<30&&states.length;t++){
      const unique=new Map()
      for(const s of states)for(const move of [0,1,2]){
        const n=resolveTurn(s,move,a,b)
        if(!n)continue
        if(!n.rival)canWin=true
        if(n.hp&&n.rival)unique.set([n.hp,n.rival,n.energy].join(','),n)
      }
      states=[...unique.values()]
    }
    assert.ok(canWin,a+' 對 '+b)
    assert.equal(states.length,0,a+' 對 '+b+' 有可能僵持不下')
  }
})
