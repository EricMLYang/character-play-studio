import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { GAGS, GAG_LINES } from '../shared/gags.mjs'
import { acceptEvent, recordEvent } from '../shared/play-events.mjs'
import { release } from '../src/play/gag/gesture.ts'

const drag = (x, distance = 0) => ({ id:1, start:{x:120,y:100}, pos:{x,y:260}, since:0, distance })

test('二十個實驗各有三種手勢結果、圖示與語音', () => {
  assert.equal(new Set(GAGS.map(g => g.char)).size, 20)
  for (const g of GAGS) {
    for (const lines of [g.results, g.hints, g.icons]) assert.equal(new Set(lines).size, 3)
    for (const line of [g.guide,...g.results,...g.hints]) assert.ok(GAG_LINES.includes(line))
    for (let i=0; i<3; i++) {
      const [touch,n,now] = {
        tap:[drag(120),1+2*i,0], hold:[drag(120),0,700*i],
        cloud:[drag(387+155*i),0,0], stretch:[drag(180+160*i),0,0],
        plant:[drag(460),i,0], rub:[drag(400,90+310*i),0,0],
      }[g.mode]
      assert.equal(release(g.mode,touch,n,now),i+1,g.char)
    }
    assert.equal(release(g.mode,drag(950),1,1500),0)
  }
  for (const mode of ['cloud','plant','stretch','rub']) assert.equal(release(mode,drag(120),0,0),0)
  assert.deepEqual([1,2,3,4,5].map(n => release('tap',drag(120),n,0)),[1,1,2,2,3])
})

test('研究所的字都能描，拖動和拉伸的部件有實際筆畫', () => {
  const {characters} = JSON.parse(readFileSync(new URL('../data/characters.json', import.meta.url)))
  for (const g of GAGS) {
    assert.ok(characters.some(c => c.char === g.char), g.char)
    const data = JSON.parse(readFileSync(new URL('../public/strokes/'+g.char+'.json', import.meta.url)))
    assert.ok(data.strokes.length > 0, g.char)
    if (['cloud','stretch'].includes(g.mode)) {
      assert.ok(data.radStrokes?.length && data.radStrokes.length < data.strokes.length, g.char)
      assert.ok(data.radStrokes.every(i => data.strokes[i]), g.char)
    }
  }
})

test('打開不送收藏，跨台灣午夜、離線補送與重送都不影響認字', () => {
  const a = {id:'gag-test-1',char:'雷',result:0,at:'2026-01-01T15:59:00Z'}
  const b = {...a,id:'gag-test-2',result:2,at:'2026-01-01T16:00:00Z'}
  const known = () => true
  for (const bad of [{result:-1},{result:4},{result:'1'},{char:'山'}])
    assert.equal(acceptEvent('gag',{...a,...bad},known),false)
  assert.equal(acceptEvent('gag',a,()=>false),false)
  const save = (p,e) => recordEvent(p,'gag',e,known,'2026-01-02',Date.parse(b.at))
  const opened = save({},a).progress
  assert.deepEqual(opened.gags.雷.counts,[0,0,0])
  const played = save(opened,b).progress
  assert.equal(save(played,b).added,false)
  const {completedEvents,...rest} = save(played,{...a,id:'gag-test-3',result:1}).progress
  assert.deepEqual(rest,{gags:{雷:{opens:1,counts:[1,1,0],days:['2026-01-01','2026-01-02'],first:a.at}}})
})
