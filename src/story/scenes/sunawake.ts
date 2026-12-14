import {storyFilm} from '../films/storyFilm'

// 音效對準接觸點（時間照 SunAwake.tsx 裡落地的塵土、碰撞的光圈）：山頂踩凹、牛撞月公公、殼打到頭、
// 雷打下來、熊抱住、咬月公公一口、熊被踢飛坐到頭上、鉗子夾鼻子……
export default storyFilm('sunawake',{
  'bounce':[[.95,'boing'],[1.55,'boing'],[4.05,'boing'],[5.05,'boing']],
  'moon':[[1.35,'boing'],[2.8,'whoosh'],[3.35,'bonk'],[5.1,'boing']],
  'sleepy':[[1.35,'boing'],[3.15,'boing'],[5.25,'plop']],
  'pull:牛':[[3.25,'whoosh'],[4.55,'bonk']],
  'pull:龜':[[3.3,'whoosh'],[4.35,'bonk'],[4.6,'poof']],
  'cling':[[1.4,'slide'],[3.95,'boing']],
  'peek':[[1.95,'slide'],[3.2,'whoosh']],
  'light:燈':[[1.95,'blip'],[4.45,'hic']],
  'light:雷':[[3.0,'laser'],[4.0,'cheer']],
  'still':[[1.85,'boing'],[2.35,'boing'],[2.95,'boing'],[4.35,'bonk']],
  'call':[[1.1,'toot']],
  'hug:棕':[[3.05,'plop'],[4.0,'deflate']],
  'hug:黑':[[3.05,'whoosh'],[3.65,'boing']],
  'yawn':[[.3,'deflate'],[3.3,'slide']],
  'up':[[.3,'whoosh'],[1.75,'poof']],
  'dream:餅':[[4.55,'crack'],[5.45,'hic']],
  'dream:球':[[3.3,'boing'],[4.4,'plop'],[5.15,'whoosh']],
  'dream:蟹':[[4.45,'clink'],[7.12,'clink']],
})
