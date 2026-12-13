// 加演版沿用原書的選字與貼紙。座標是 800 × 450 舞台上整個字的中心，保留部件在字裡的相對位置。
// 沒寫 groups 就用筆順檔的部首。分組是從 0 起算的筆畫編號，未選的筆留在字卡上。
export const BONUSES = {
  cake: {
    invite: '點一下，偷吃一口！連點三下，看看蛋糕飛去哪裡！',
    tap: '幫小老鼠偷吃蛋糕',
    shots: {
      跑: { line: '跑，足字旁。腳跑得好快，身體還在原地！', targets: [[394, 326]], color: '#146d99' },
      跳: { line: '跳，也有足字旁。咚！貓頭變成彈簧床！', targets: [[394, 326]], color: '#146d99' },
      爬: { line: '爬，左邊是爪。輕輕爬，別搔貓咪的癢！', targets: [[377, 333]], color: '#8342b1' },
      酸: { line: '酸，左邊是酉。酸到鬍子都翹起來啦！', targets: [[435, 210]], color: '#437302' },
      苦: { line: '苦，草字頭。好苦！貓頭長草啦！', targets: [[575, 151]], color: '#157743' },
      甜: { line: '甜，左邊舌，右邊甘。舌頭偷舔一大口！', targets: [[439, 219], [693, 220]],
        groups: [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10]], color: '#b82255' },
    },
  },
  cold: {
    invite: '點點小豬的鼻子，連點三下，聽聽看！',
    tap: '點小豬的鼻子',
    shots: {
      火: { line: '火！兩邊的小火花，烤出爆米花！', groups: [[0], [1]], targets: [[443, 231], [637, 231]], color: '#c33a10' },
      雪: { line: '雪，雨字頭。阿嚏！鼻子結冰啦！', targets: [[546, 122]], color: '#125cb1' },
      餅: { line: '餅，食字旁。誰把餅乾當鼻子？', targets: [[441, 214]], color: '#ac440c' },
      石: { line: '石，下面像個口。咬不動，牙齒飛啦！', groups: [[2, 3, 4]], targets: [[542, 224]], color: '#58399f' },
    },
  },
  thunderdance: {
    invite: '點點小青蛙，幫牠打鼓！連打三下試試看！',
    tap: '點小青蛙打鼓',
    shots: {
      快: { line: '快！左邊的豎心旁，咚咚咚咚咚！', targets: [[463, 205]], color: '#bb2255' },
      慢: { line: '慢，也有豎心旁。咚……還沒落地！', targets: [[463, 205]], color: '#bb2255', duration: 4.5 },
      小: { line: '小，越跳越小！咦？剩下眼睛啦！', targets: [[392, 189]], groups: 'whole', duration: 4.4 },
      天: { line: '大，上面加一橫，天！撞到天花板啦！', targets: [[543, 145]], groups: [[0]], duration: 4.4 },
      晚: { line: '晚，日躲在左邊。噓，屁股在打呼！', targets: [[746, 143]], color: '#ae4812', duration: 4.5 },
      早: { line: '早，日在上面。起床！雞叫錯了，呱！', targets: [[545, 125]], color: '#ae4812', duration: 4.5 },
    },
  },
  dumpling: {
    invite: '餃子會跳舞！選好字，點點餃子的小肚子！',
    tap: '戳戳餃子的肚子',
    shots: {
      糖: { line: '糖的米字旁，爆成米花啦！', targets: [[641, 192]] },
      果: { line: '果的木，頭上長蘋果！', targets: [[556, 97]] },
      蟲: { line: '三隻小蟲，別搔我的腳！', targets: [[451, 274], [536, 274], [621, 274]],
        groups: [[0,1,2,3,4,5], [6,7,8,9,10,11], [12,13,14,15,16,17]] },
      冰: { line: '冰的兩點水，凍住屁股啦！', targets: [[553, 340], [660, 280]], groups: [[0], [1]] },
      茶: { line: '茶的草字頭，變成綠頭髮！', targets: [[545, 205]], color: '#168145' },
      心: { line: '心，撲通撲通，親一下！', targets: [[412, 184]], groups: 'whole', color: '#e63765' },
    },
  },
}

export const bonusLines = bonus => [bonus.invite, ...Object.values(bonus.shots).map(shot => shot.line)]
