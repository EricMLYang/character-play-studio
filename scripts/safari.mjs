// 開 Safari 引擎（scripts/safari.swift），一次做一件事。跟 browser.mjs 的 Chrome 一樣只給驗收腳本用。
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { ROOT } from './browser.mjs'

/** 編譯好的程式：原始碼沒改就用上次那一份 */
export function safariTool() {
  if (process.platform !== 'darwin') throw new Error('Safari 引擎只有 Mac 有')
  const source = path.join(ROOT, 'scripts/safari.swift'), dir = path.join(ROOT, 'node_modules/.cache/cps-safari')
  const tool = path.join(dir, createHash('sha1').update(fs.readFileSync(source)).digest('hex').slice(0, 12))
  if (!fs.existsSync(tool)) {
    fs.mkdirSync(dir, { recursive: true })
    try { execFileSync('swiftc', ['-O', '-o', tool, source], { stdio: ['ignore', 'ignore', 'pipe'] }) } catch (e) {
      throw new Error(`編譯 scripts/safari.swift 失敗（要有 Xcode 的命令列工具：xcode-select --install）\n${e.stderr ?? e.message}`)
    }
  }
  return tool
}

/** run(job) 的工作寫法看 safari.swift 開頭 */
export function openSafari() {
  const child = spawn(safariTool(), [], { stdio: ['pipe', 'pipe', 'ignore'] }), waits = []
  createInterface({ input: child.stdout }).on('line', (line) => waits.shift()?.ok(JSON.parse(line)))
  child.on('exit', () => { for (const w of waits.splice(0)) w.no(new Error('Safari 引擎自己結束了')) })
  return {
    run: (job) => new Promise((ok, no) => { waits.push({ ok, no }); child.stdin.write(`${JSON.stringify(job)}\n`) }),
    close: () => child.stdin.end(),
  }
}
