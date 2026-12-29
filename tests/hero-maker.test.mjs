import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const storage = fs.mkdtempSync(path.join(os.tmpdir(), 'cps-hero-'))
process.env.CPS_STORAGE_ROOT = storage
after(() => fs.rmSync(storage, { recursive: true, force: true }))
const uploads = path.join(storage, 'media/hero-uploads')
fs.mkdirSync(uploads, { recursive: true })
const { listHeroes } = await import('../server/hero-maker.mjs')
const hero = (id) => listHeroes().find((h) => h.id === id)

test('只先做 A 表的角色，上傳時勾的洋紅底要記得：補齊 B～F 時預設還是勾著（#303：後面幾張變綠底，綠色的身體被當背景去掉）', () => {
  // fox 只有 A 表、還沒有 .cut.json，跟「只先做 A 表」停下來的樣子一樣
  assert.equal(hero('fox').star, false)
  assert.equal(hero('fox').magenta, false)
  fs.writeFileSync(path.join(uploads, 'fox.magenta'), '')
  assert.equal(hero('fox').magenta, true)
  assert.equal(hero('kitty').magenta, false)
})

test('已經切好的角色，洋紅底照 .cut.json 寫的', () => {
  assert.equal(hero('dragonking').magenta, true)
  assert.equal(hero('yang').magenta, false)
})
