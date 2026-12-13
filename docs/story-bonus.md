# 故事屋加演版製作手冊

把一本已有故事的「選字」做成可點的部件特寫。先唸填好的句子，插入短劇，接回原劇本。故事屋保留原封面，「加演版」分類只列已解鎖的書，部首影片另放在「部首劇場」。兩個版本共用貼紙、完讀與聽音紀錄，不能用現有完讀數推算兩版偏好。

## 給下一位 agent 的派工單

複製這一段，把角括號換掉即可。

> 依 docs/story-bonus.md 替《〈書名〉》（〈故事代號〉）做加演版。保留原書，讀 shared/stories.mjs 的該書和 src/story/scenes/〈故事代號〉.ts 的角色動作。列出每個選字的部件、笑點、碰觸反應。先完成一段驗證，再補齊全部選字。用 bonus:check 看八格總覽、npm run play 走原版與加演版。交接附驗收結果、尚待試聽的句子和 commit。

## 先決定故事和看點

1. 可讀 data/progress.json 的 stories，對照完讀、跨日回訪、貼紙。只留首次貼紙時間，無法判斷誰操作或哪個笑點重播最多。別把測試資料當偏好。
2. 從原書選一位角色或一件道具當主角。每個字用一行分鏡寫「看見哪幾筆 → 如何碰到角色 → 出乎意料的反應 → 怎麼合回原字」。先靜音看得懂，再加一句能唸的台詞。
3. 同字跨頁共用一段特寫。檢查 public/strokes/字.json 的 strokes、radStrokes 及實際畫面。資料只能指明筆畫，不能證明字源。拆法不確定時用整字演，別編造字源。

## 兩本實例

- 看 src/play/bonus/shows/dumpling.tsx 學「蟲」分三組、「冰」分兩點，以及怎麼配合角色做道具。
- 看 src/play/bonus/shows/thunderdance.tsx 和 src/play/bonus/thunderMotion.ts 學「快、慢」用同一個偏旁演相反節奏、「晚、早」比較日的位置，以及第三次點擊的隱藏笑點。

## 每本通常只改兩處

- 在 shared/bonuses.mjs 的 BONUSES 增加一筆。鍵與故事 id 相同，shots 要覆蓋原書所有選字。原書文字、解鎖與貼紙都不用改。invite 是第一次選字時的語音提示，tap 是按鈕的無障礙名稱。共用 storyLines() 會收集所有旁白。
- 新增 src/play/bonus/shows/〈id〉.tsx，預設匯出符合 Show 的物件。書架依檔名自動載入，不需要修改 Story.tsx。把本書獨有的動作留在本書，複雜計算放相鄰的 .ts 純函式；第二本也會用到時才搬進共用層。

最小演出範例（可在此基礎畫自己的臉和身體）：

```tsx
import { boing } from '../../../lib/sfx'
import { bounceAt } from '../motion'
import { Eyes } from '../Kit'
import type { Show } from '../types'

function Ball({ t = 0, lift = 0 }) {
  return <g stroke="#442643" strokeWidth="5">
    <circle r="90" fill="#ffcf55"/>
    <Eyes blink={t % 2 > 1.86} look={-4} lift={lift}/>
  </g>
}

export default {
  Cover: () => <Ball/>,
  Stage: ({ t, tapAge }) => {
    const p = bounceAt(tapAge < .78 ? tapAge / .78 : (t - 1.12) / 1.74)
    return <g transform={`translate(545 ${245 - p.height}) rotate(${p.tilt})`}>
      <Ball t={t} lift={p.lift}/>
    </g>
  },
  sounds: () => [[1.8, boing]],
} satisfies Show
```

## 共用模組和座標

| 入口 | 負責什麼 | 使用方式 |
|---|---|---|
| bonus/types.ts、registry.ts | 演出介面、依檔名配對 | Cover 中心在 0,0，邊界 ±130。Stage 回傳 SVG 內容，外框由播放器提供 |
| bonus/motion.ts | 連續姿勢、彈跳、飛行、觸控時限 | bounceAt(0～1) 取高度、寬度、傾角和手臂抬升。用稍早的取樣讓耳朵或手臂慢半拍 |
| bonus/Kit.tsx | Eyes、Arms、Camera、Burst、Card、Frame | 眼睛和雙手用角色局部座標。Camera 以右半舞台為中心，shake 是橫移量。Burst 用 k=0～1 的弧線。Card 最上層自動畫字 |
| bonus/BonusShow.tsx | 旁白、逐字亮讀、聲效、連點、跳過、接回原戲 | Stage 只讀 char、t（秒）、tapAge（距上次點擊秒數）、hits（點擊數）。不要自行開計時器、寫紀錄或唸旁白 |
| Show.sounds、onTap、actorArt | 節拍、觸控彩蛋、替換原片角色 | sounds 回傳 [秒數, 函式] 的陣列，onTap 可改連點聲效。actorArt 選填，沒要換的圖回傳 null；換圖須對齊原尺寸與支點 |

舞台 800 × 450。左側字卡中心 (162,207)，右側角色建議中心 (545,240)，腳底約 335。背景與角色由 Stage 畫，保持字卡前方清爽。漸層和遮罩用 useId 避免撞名。不要每格抽亂數，讓同一秒的預覽與實際播放一致。

- 預設用 radStrokes。groups: 'whole' 讓整字飛。自訂 groups: [[0],[1]] 讓第 0、1 筆分別飛，其餘留在原位。每組對應一個 targets 的 [x,y]，是整張字框的目的中心，偏旁仍偏在原字的那一側。
- 0～0.75 秒先讓孩子看字。0.75 秒飛出，約 1.45 秒落點，2.86 秒起回程，3.34 秒合字。共用層已有飛行、合字聲，其餘音效對準接觸點。短劇至少 3.7 秒，旁白較長時會留到音檔結束後 0.48 秒，另可設 duration 延長收尾。
- 不點也要演完。按下後約 0.8 秒內演完彩蛋，每次至少隔 0.22 秒，不讓連點卡住翻頁。不能在預告、重播、戳角色或換結局時再送一次完讀。

## 製作與驗收

以 dumpling 為例，替換成這次的代號。總覽輸出請給新檔名，避免覆蓋舊版。

```sh
npm run bonus:check -- dumpling
npm run voice
npm run bonus:check -- dumpling --voice --sheet /tmp/dumpling-v1.html
npm run story:check -- dumpling
npm run play
```

- 第一個檢查不依賴音檔。加 --voice 會核對語音索引與檔案。--sheet 直接用正式的 Frame 畫關鍵時間及連點三次的定格，不用碰任何進度。看遮字、穿幫、鏡頭裁切和角色反應。固定取樣可能漏掉很短的動作，仍要試播。
- 試玩只到 5199 的故事屋。確認鎖書規則、每個選字、自動接回、連點、跳過、中途返回、重播、原版、貼紙和換結局。遇到先讀頁要按播放。依 docs/testing/autowrite.md 量四種尺寸，留意手機橫放和長句。試完 Ctrl-C 關掉試玩伺服器。
- npm test、npx tsc -b、npm run app:build 都要通過。檢查 git diff --check。只 stage 本次檔案，提交到 main，留住家長的資料。交接列出實際試過的路徑；音檔存在不代表發音正確，家長試聽與 iPad 實機表現另外記。
