// 把 cards.txt 寫進字庫：用 Studio 存字卡的同一套驗證，格式不對就整批不寫
import fs from 'node:fs'
const R='/Users/ericmlyang/Coding/character-play-studio/', W='/Users/ericmlyang/Coding/character-play-studio/docs/common-chars/'
const { validateCharacterFields } = await import(R+'server/character-metadata.mjs')
const { parseZhuyin } = await import(R+'shared/zhuyin.mjs')
const want=JSON.parse(fs.readFileSync(W+'new.json','utf8')), zy=Object.fromEntries(want)
const file=R+'data/characters.json', raw=fs.readFileSync(file,'utf8'), db=JSON.parse(raw), have=new Set(db.characters.map(c=>c.char))
const rows=fs.readFileSync(W+'cards.txt','utf8').trim().split('\n').map(l=>l.split('|')); const bad=[], out=[]
for(const [i,r] of rows.entries()){
  if(r.length!==7){bad.push(`${r[0]}：欄位 ${r.length} 個`);continue}
  const [char,zhuyin,emoji,scene,words,meaning,hook]=r
  try{
    const f=validateCharacterFields({char,zhuyin,emoji,scene,words,meaning,hook})
    if(zhuyin!==zy[char]) bad.push(`${char}：注音跟比對用的不一樣 ${zhuyin} ${zy[char]}`)
    if(parseZhuyin(zhuyin).bad.length) bad.push(`${char}：注音拆不開`)
    const es=f.words.map(w=>w.emoji); if(new Set(es).size!==es.length||es.some(e=>!e)) bad.push(`${char}：語詞圖示重複或缺`)
    if([...hook].length>34) bad.push(`${char}：小故事 ${[...hook].length} 字`)
    if(have.has(char)) bad.push(`${char}：字庫已經有`)
    out.push({char,zhuyin,meaning,emoji,words:f.words,concept:{object:'',morph:'',hook},status:'seed',priority:0,media:[],feedback:[],...(f.scene?{scene:f.scene}:{})})
  }catch(e){bad.push(`${char}：${e.message}`)}
}
const chars=out.map(c=>c.char); if(new Set(chars).size!==chars.length) bad.push('有重複的字')
const miss=want.filter(([c])=>!chars.includes(c)).map(([c])=>c); if(miss.length) bad.push('漏了 '+miss.join(''))
console.log(rows.length,'列',chars.length,'張',bad.length?'問題：\n'+bad.join('\n'):'都合格'); console.log(chars.join(''))
if(!bad.length&&process.argv.includes('--write')){
  const base=Math.max(...db.characters.map(c=>c.priority)); out.forEach((c,i)=>c.priority=base+1+i)
  db.characters.push(...out); const shu=db.characters.find(c=>c.char==='叔'); if(shu.zhuyin==='ㄕㄨ') shu.zhuyin='ㄕㄨˊ'
  fs.writeFileSync(file,JSON.stringify(db,null,2)+(raw.endsWith('\n')?'\n':'')); console.log('已寫入，共',db.characters.length)
}
