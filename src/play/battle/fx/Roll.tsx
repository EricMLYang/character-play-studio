import { nth, type FxProps } from './parts'

/**
 * 滾地：招式的 icon 變大，貼著地面一路滾到對手腳下撞上去，後面揚起一串塵土。
 * dash（衝刺）也用這個元件，樣式換成不轉、車頭朝前、塵土變成速度線（battle-fx.css 的 .fx-dash）。
 */
export default function Roll({ hero }: FxProps) {
  return <>
    {[1, 2, 3].map((k) => <i key={k} className="roll-dust" style={nth(k)} />)}
    <div className="roll-ball"><span>{hero.icon}</span></div>
  </>
}
