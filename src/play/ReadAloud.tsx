import { useEffect, useRef, useState } from 'react'
import { audioContext } from '../lib/sfx'
import { lasts, say, stopSpeech } from '../lib/audio'
import { withName } from '../lib/playerName'
import { STANDALONE } from '../lib/target'
import { STORY_FIXED } from '../../shared/stories.mjs'

/**
 * 讀完後唸一句給故事裡的角色聽，他用自己的聲音學一次。
 *
 * - **錄音只留在這一頁的記憶體裡**：不存檔、不上傳、不送伺服器，離開這一頁就沒了。
 * - 不評分：機器聽小孩唸國語會聽錯，聽錯一次就打擊他。目的只是讓他願意大聲唸出來。
 * - 瀏覽器不給麥克風（不是 localhost 或 https）就整塊不出現。iPad 單機版要先在 Xcode 寫好麥克風用途才能開，現在先不出現。
 */
const LIMIT = 6000
export const canEcho = !STANDALONE && typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

export default function ReadAloud({ hero, line, faces = ['idle', 'laugh'] }: {
  hero: string
  line: string
  /** 平常、學他說話時的姿勢。偷字怪在最後一本才拿下面具，前面四本不能先露臉 */
  faces?: [string, string]
}) {
  const [state, setState] = useState<'idle' | 'ask' | 'on' | 'echo' | 'off'>('idle')
  const recorder = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const playing = useRef<AudioBufferSourceNode | null>(null)
  const timers = useRef<number[]>([])
  const alive = useRef(true)
  const quiet = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      timers.current.forEach(clearTimeout)
      if (recorder.current?.state === 'recording') recorder.current.stop()
      try { playing.current?.stop() } catch { /* 已經停了 */ }
      quiet()
    }
  }, [])

  if (!canEcho || state === 'off') return null
  const text = withName(line)

  const echo = async (blob: Blob) => {
    const ac = audioContext()
    if (!ac) { setState('idle'); return }
    try {
      const buffer = await ac.decodeAudioData(await blob.arrayBuffer())
      if (!alive.current) return
      setState('echo')
      say(STORY_FIXED.storyEcho, .85)
      timers.current.push(window.setTimeout(() => {
        const source = ac.createBufferSource()
        source.buffer = buffer
        // 墨水怪的聲音：低一點、慢一點
        source.playbackRate.value = .78
        source.connect(ac.destination)
        source.onended = () => { if (alive.current) setState('idle') }
        source.start()
        playing.current = source
      }, lasts(STORY_FIXED.storyEcho) + 150))
    } catch { if (alive.current) setState('idle') }
  }

  const start = async () => {
    stopSpeech()
    setState('ask')
    try { stream.current = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { if (alive.current) setState('off'); return }
    if (!alive.current) { quiet(); return }
    const rec = new MediaRecorder(stream.current), chunks: Blob[] = []
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    rec.onstop = () => { quiet(); if (alive.current) void echo(new Blob(chunks, { type: rec.mimeType })) }
    recorder.current = rec
    rec.start()
    setState('on')
    timers.current.push(window.setTimeout(() => { if (rec.state === 'recording') rec.stop() }, LIMIT))
  }
  const stop = () => { if (recorder.current?.state === 'recording') recorder.current.stop() }

  return <div className={`aloud aloud-${state}`}>
    <img src={`/hero/${hero}/${state === 'echo' ? faces[1] : state === 'on' ? 'listen' : faces[0]}.png`} alt="" draggable={false} />
    <span className="aloud-line">「{text}」</span>
    {state === 'on'
      ? <button className="story-btn go pulse" onClick={stop}>⏹ 唸好了</button>
      : <button className="story-btn" disabled={state !== 'idle'} onClick={() => void start()}>🎤 {state === 'echo' ? '他在學你說話' : '唸給他聽'}</button>}
  </div>
}
