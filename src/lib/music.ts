import { audioContext } from './sfx'
import { isSpeaking } from './audio'

/**
 * 故事的背景音樂（public/sfx/music-*.m4a，CC0）：很輕，有人在唸字就再壓低，字音永遠聽得清楚。
 * 只有故事資料寫了 music 的書才有。回傳的函式把它收掉（慢慢變小，不會突然斷）。
 */
const LOUD = 0.075, DUCKED = 0.018

export function playMusic(name: string) {
  const ac = audioContext()
  if (!ac) return () => {}
  const gain = ac.createGain()
  gain.gain.value = 0
  gain.connect(ac.destination)
  let source: AudioBufferSourceNode | null = null, over = false
  fetch(`/sfx/music-${name}.m4a`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
    .then((data) => ac.decodeAudioData(data))
    .then((buffer) => {
      if (over) return
      source = ac.createBufferSource()
      source.buffer = buffer
      source.loop = true
      // 壓縮檔開頭有一小段空白，接回去時跳過，循環才聽不出接縫
      source.loopStart = .03
      source.loopEnd = buffer.duration - .01
      source.connect(gain)
      source.start()
    })
    .catch(() => {}) // 沒有音樂不影響故事
  const duck = window.setInterval(() => {
    const want = document.hidden ? 0 : isSpeaking() ? DUCKED : LOUD
    gain.gain.setTargetAtTime(want, ac.currentTime, want < gain.gain.value ? .06 : .5)
  }, 120)
  return () => {
    over = true
    clearInterval(duck)
    gain.gain.setTargetAtTime(0, ac.currentTime, .15)
    window.setTimeout(() => { try { source?.stop() } catch { /* 還沒開始就收掉了 */ } gain.disconnect() }, 900)
  }
}
