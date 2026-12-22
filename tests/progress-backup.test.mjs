import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const storage = fs.mkdtempSync(path.join(os.tmpdir(), 'cps-backup-'))
process.env.CPS_STORAGE_ROOT = storage
after(() => fs.rmSync(storage, { recursive: true, force: true }))
const { saveProgress, backupProgress, KEEP_BACKUPS } = await import('../server/progress.mjs')
const { taiwanDay } = await import('../shared/domain.mjs')

test('進度檔每天第一次存之前先備份一份，同一天不重複蓋，只留最近幾份', () => {
  const dir = path.join(storage, 'data/backups')
  saveProgress({ version: 2, watched: {}, n: 1 })
  assert.ok(!fs.existsSync(dir), '還沒有紀錄就沒東西可備份')
  saveProgress({ version: 2, watched: {}, n: 2 })
  saveProgress({ version: 2, watched: {}, n: 3 })
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, `progress-${taiwanDay()}.json`))).n, 1, '留的是今天動它之前的樣子')
  fs.writeFileSync(path.join(dir, 'progress-手動.json'), '{}')
  for (let i = 0; i < KEEP_BACKUPS + 5; i++) backupProgress(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))
  const names = fs.readdirSync(dir)
  assert.equal(names.length, KEEP_BACKUPS + 1)
  assert.ok(names.includes('progress-手動.json'), '不是自動備份的檔不刪')
  assert.ok(names.includes('progress-2027-02-04.json'))
})
