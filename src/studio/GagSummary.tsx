import { GAGS } from '../../shared/gags.mjs'
import type { Progress } from '../types'

export default function GagSummary({ progress }: { progress: Progress }) {
  const rows = GAGS.map(g => {
    const data = progress.gags?.[g.char]
    const days = data?.days ?? []
    const nextDay = days.some((day,i) => i > 0 && Date.parse(day) - Date.parse(days[i-1]) === 86400000)
    const tests = (progress.storyRecall ?? []).filter(a => a.char === g.char && data?.first && Date.parse(a.at) > Date.parse(data.first))
    const counts = data?.counts ?? [0,0,0]
    return { ...g, days, counts, nextDay, tests, opens: data?.opens ?? 0, plays: counts.reduce((a,b) => a+b,0) }
  }).sort((a,b) => b.plays - a.plays)
  return <section className="st-card st-gags">
    <h4>🧪 搞怪字研究所</h4>
    <p>發現 <b>{rows.reduce((n,r) => n+r.counts.filter(Boolean).length,0)} / {rows.length*3}</b> 種變化</p>
    <div><table><thead><tr>
      {['字','操作','打開','玩過','三種結果次數','天數','隔天回訪','之後聽音答對'].map(x => <th key={x}>{x}</th>)}
    </tr></thead><tbody>{rows.map(r => <tr key={r.char}>
      <th>{r.char}</th><td>{({hold:'蓄力', tap:'連點', cloud:'拖部件', stretch:'拉伸', plant:'種樹', rub:'搓動'})[r.mode]}</td>
      <td>{r.opens}</td><td>{r.plays}</td><td>{r.icons.map((icon,i) => <span key={i} title={r.results[i]}>{icon} {r.counts[i]}　</span>)}</td>
      <td>{r.days.length}</td><td>{r.nextDay ? '有' : '—'}</td>
      <td>{r.tests.length ? `${r.tests.filter(a => a.picked === r.char).length} / ${r.tests.length}` : '未測'}</td>
    </tr>)}</tbody></table></div>
    <p className="st-dim">按完成操作次數排序，收藏重播不計。曾連續兩天開啟同一個字會標示回訪。聽音只統計第一次實驗後，故事屋問到該字的第一下作答。</p>
  </section>
}
