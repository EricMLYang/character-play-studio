import { audioContext } from './sfx'

/**
 * 真實錄製的音效（public/sfx/，CC0，來源見那裡的 README.md）。
 * 跟 sfx.ts 現場合成的聲音走同一個 AudioContext，第一次用到才下載；還沒下載好就這一次不出聲，不能拖慢畫面。
 */
export const FOLEY = ['wave', 'surf', 'dive', 'foam', 'fire', 'punch', 'thump', 'swish', 'spring', 'ice', 'gong', 'paper', 'clang', 'slam', 'ink', 'squish', 'bell', 'build', 'burst'] as const
export type Foley = typeof FOLEY[number]

const buffers = new Map<Foley, Promise<AudioBuffer | null>>()

function load(name: Foley) {
  let pending = buffers.get(name)
  if (!pending) {
    pending = fetch(`/sfx/${name}.m4a`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((data) => audioContext()?.decodeAudioData(data) ?? null)
      .catch(() => { buffers.delete(name); return null })
    buffers.set(name, pending)
  }
  return pending
}

/** 打開用得到的書時先抓好，打擊聲才會落在動作那一刻 */
export function preloadFoley(names: Iterable<string>) {
  for (const name of names) if ((FOLEY as readonly string[]).includes(name)) void load(name as Foley)
}

/** 音量壓在唸字以下；rate 調高低（力氣大就低沉一點） */
export function foley(name: Foley, volume = 0.32, rate = 1) {
  const asked = performance.now()
  void load(name).then((buffer) => {
    const ac = audioContext()
    // 晚了四分之一秒以上，動作已經過去，補一聲反而怪
    if (!buffer || !ac || performance.now() - asked > 250) return
    const source = ac.createBufferSource(), gain = ac.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    gain.gain.value = volume
    source.connect(gain).connect(ac.destination)
    source.start()
  })
}
