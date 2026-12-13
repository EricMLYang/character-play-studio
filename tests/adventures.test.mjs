import test from 'node:test'
import assert from 'node:assert/strict'
import {QUESTS, QUEST_LINES, recommendQuest, questForStory} from '../shared/adventures.mjs'
import {recordEvent, acceptEvent} from '../shared/play-events.mjs'
import {findFamily,readStory,taiwanDay} from '../shared/domain.mjs'
import {storyById} from '../shared/stories.mjs'

const night='2026-12-12T15:59:00.000Z', morning='2026-12-12T16:01:00.000Z'
function session(char){
  let progress={}, seq=0
  return (action,index,source='home',at=night)=>{
    const event={id:'quest-test-'+seq++,char,action,index,source,at}
    const apply=p=>recordEvent(p,'quest',event,()=>false,taiwanDay(at),Date.parse(at))
    const next=apply(progress)
    assert.equal(next.added,true,next.error)
    progress=next.progress
    assert.equal(apply(progress).added,false)
    return progress.quests[char]
  }
}

test('七個冒險三幕皆可完成，換結局收齊 21 種造型，收藏重播不重置',()=>{
  assert.equal(new Set(QUESTS.map(q=>q.id)).size,7)
  assert.equal(new Set(QUESTS.flatMap(q=>q.paths.map(p=>p[3]))).size,21)
  for(const q of QUESTS){
    for(const story of q.stories){
      assert.ok(storyById(story))
      assert.equal(questForStory(story),q)
    }
    assert.equal(q.picks.filter(p=>p[0]===q.answer).length,1)
    const save=session(q.id)
    save('start')
    assert.equal(save('pick',q.picks.findIndex(p=>p[0]===q.answer)).right,1)
    for(let i=0;i<3;i++){
      assert.ok(QUEST_LINES.includes(q.paths[i][3]))
      if(i)assert.equal(save('change').stage,1)
      assert.equal(save('branch',i).stage,2)
      assert.equal(save('finish',(i+1)%3).stage,2)
      assert.equal(save('finish',i).stage,3)
      assert.equal(save('finish',i).finishes,i+1)
    }
    assert.equal(save('start',undefined,'town').stage,3)
    assert.equal(save('replay').starts,1)
    assert.deepEqual(save('start').badges,[0,1,2])
  }
})

test('跨台灣午夜續玩，保留第一次答錯與選定的結局',()=>{
  const save=session('frost')
  save('start')
  save('pick',0)
  assert.deepEqual(save('leave').leaves,[1,0,0])
  save('start',undefined,'story',morning)
  save('pick',1,'story',morning)
  save('branch',2,'story',morning)
  const l=save('start',undefined,'home',morning)
  assert.deepEqual(l.days,['2026-12-12','2026-12-13'])
  assert.deepEqual([l.right,l.attempts,l.resumes,l.stage,l.branch],[0,1,2,2,2])
  assert.deepEqual(l.sources,{home:2,story:1})
  const day=taiwanDay(morning)
  assert.equal(recommendQuest({},day).id,'frost')
  const p={quests:{frost:l},recall:{海:{due:day}}}
  assert.equal(recommendQuest(p,day).id,'frost')
  p.quests.frost=save('finish',2,'home',morning)
  assert.equal(recommendQuest(p,day).id,'ocean')
})

test('拒絕陌生冒險、入口和選項',()=>{
  for(const bad of [{char:'unknown'},{source:'unknown'},{action:'pick',index:3},{action:'branch',index:-1},{action:'finish'}]){
    assert.equal(acceptEvent('quest',{id:'quest-bad',at:night,char:'frost',action:'start',source:'home',...bad},()=>true,Date.parse(night)),false)
  }
})

test('只有重玩部首更新今日成績，拿貼紙不更新讀完日',()=>{
  const family=findFamily(findFamily({},'water','海',night),'water','海',morning)
  assert.equal(family.familyLast,morning)
  assert.equal(family.radicals.water.海,night)
  const p=readStory(readStory({},'cold',null,true,night),'cold','page',false,morning)
  assert.equal(p.stories.cold.completed,night)
  assert.equal(p.stories.cold.last,morning)
})
