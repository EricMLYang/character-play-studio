import { nth, type FxProps } from './parts'

/**
 * 滾地：招式的 icon 變成大球（約角色一半高），貼著地面一路滾到對手腳下撞上去，滾過的地方揚起塵土。
 * dash（衝刺）也用這個元件，樣式換成不轉、車頭朝前、從出招的人身前出發、拖著速度線（battle-fx.css 的 .fx-dash）。
 */
export default function Roll({ hero }: FxProps) {
  return <>
    {[1, 2, 3, 4].map((k) => <i key={k} className="roll-dust duel-dust" style={nth(k)} />)}
    <div className="roll-ball"><span className="duel-icon">{hero.icon}</span></div>
  </>
}
