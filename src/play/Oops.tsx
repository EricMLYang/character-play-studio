import { Component, type ReactNode } from 'react'
import { say, stopSpeech } from '../lib/audio'
import { FIXED_LINES } from '../../shared/voice-lines.mjs'

/**
 * 萬一哪個畫面當掉，不要整片白：小豬跌倒了，按一下再玩一次。
 * React 沒有這一層的話，任何一個小地方出錯都會把整個畫面拿掉；他不會重新整理，iPad 版連網址列都沒有。
 *
 * 兩顆按鈕都是整頁重新載入（從乾淨的狀態開始，載入失敗的檔也會重抓）：🔄 留在同一個地方，🏠 回首頁。
 * 已經玩到的紀錄不會不見（playQueue.ts 先存在裝置上）。最下面那行小字是給大人看的。
 */
export default class Oops extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {}

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) }
  }

  componentDidCatch() {
    stopSpeech()
    say(FIXED_LINES.oops)
  }

  render() {
    if (this.state.error === undefined) return this.props.children
    return (
      <div className="oops" role="alert">
        <img src="/hero/pig/dizzy.png" alt="" draggable={false} />
        <button className="oops-again" onClick={() => location.reload()}>🔄 再玩一次</button>
        <button className="oops-home" onClick={() => { location.hash = '#/'; location.reload() }}>🏠 回首頁</button>
        <small>{location.hash} {this.state.error}</small>
      </div>
    )
  }
}
