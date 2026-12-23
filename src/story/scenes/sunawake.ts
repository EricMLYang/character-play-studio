import {storyFilm} from '../films/storyFilm'

// 音效對準接觸點（時間照 SunAwake.tsx 裡的關鍵格、落地的塵土、碰撞的光圈）：山頂踩凹、牛撞月公公、殼打到頭、
// 雷打下來、熊抱住、咬月公公一口、熊被踢飛坐到頭上、鉗子夾鼻子……跺腳、走路、打哈欠也都有聲音
export default storyFilm('sunawake',{
  'bounce':[[.95,'boing'],[1.55,'boing'],[2,'tap'],[2.3,'tap'],[3.3,'tap'],[3.55,'whoosh'],[4.05,'boing'],[5.05,'boing'],[5.6,'hic']],
  'moon':[[1.35,'plop'],[1.75,'boing'],[2.15,'tap'],[2.6,'whoosh'],[3.35,'bonk'],[3.85,'tap'],[4.05,'tap'],[4.25,'tap'],[4.45,'tap'],[5.1,'boing']],
  'sleepy':[[1.35,'boing'],[2.3,'deflate'],[3.15,'boing'],[3.6,'whoosh'],[4.45,'tap'],[5.25,'boing'],[5.6,'blip']],
  'pull:牛':[[2.1,'plop'],[2.5,'slide'],[3.25,'whoosh'],[3.95,'hic'],[4.55,'bonk'],[5,'boing'],[5.65,'plop'],[6.2,'tap'],[6.6,'tap'],[7.25,'blip']],
  'pull:龜':[[1.75,'tap'],[2.3,'slide'],[3.3,'whoosh'],[4.35,'bonk'],[4.6,'poof'],[5,'tap'],[5.4,'tap'],[5.8,'tap'],[6.05,'plop'],[6.9,'blip']],
  'cling':[[.9,'tap'],[1.1,'tap'],[1.3,'tap'],[1.5,'slide'],[2.4,'slide'],[3.25,'boing'],[3.5,'whoosh'],[3.95,'bonk'],[4.75,'blip']],
  'peek':[[.6,'tap'],[1,'tap'],[1.65,'whoosh'],[1.95,'plop'],[2.35,'tap'],[2.7,'tap'],[3.1,'boing'],[3.4,'plop'],[3.8,'bonk'],[4.5,'tap'],[4.9,'tap'],[5.2,'boing'],[5.45,'plop']],
  'light:燈':[[1.95,'blip'],[2.3,'plop'],[3.3,'boing'],[3.8,'boing'],[4.6,'hic'],[4.95,'tap'],[5.35,'tap'],[5.75,'tap'],[6.1,'deflate']],
  'light:雷':[[2,'rumble'],[3,'laser'],[3.05,'crack'],[3.9,'plop'],[4.1,'cheer'],[5.1,'splash'],[6.15,'splash'],[7,'hic']],
  'still':[[.95,'plop'],[1.85,'boing'],[2.35,'boing'],[2.95,'boing'],[3.35,'tap'],[3.65,'tap'],[3.95,'tap'],[4.35,'bonk'],[4.75,'plop'],[5.15,'blip'],[5.65,'blip']],
  'call':[[1.1,'toot'],[2.9,'boing'],[3.8,'bonk'],[4.12,'bonk'],[4.6,'bonk'],[4.82,'boing'],[5.22,'plop'],[5.6,'boing']],
  'hug:棕':[[2.2,'tap'],[3.05,'plop'],[4,'deflate'],[4.55,'deflate'],[5.05,'deflate'],[5.6,'deflate'],[6.4,'plop']],
  'hug:黑':[[3.05,'whoosh'],[3.65,'boing'],[4.3,'slide'],[4.6,'poof'],[4.85,'bonk'],[5.5,'boing'],[5.95,'plop']],
  'yawn':[[.3,'deflate'],[2.2,'plop'],[3.3,'slide'],[3.85,'rumble'],[4.8,'boing'],[5,'tap'],[5.25,'tap'],[5.5,'rumble'],[5.75,'plop']],
  'up':[[.3,'whoosh'],[1.75,'poof'],[2.5,'whoosh'],[3.1,'clink'],[3.6,'whoosh'],[4.2,'plop'],[4.45,'deflate'],[4.95,'deflate'],[5.4,'hic']],
  'dream:餅':[[3.9,'tap'],[4.1,'tap'],[4.3,'tap'],[4.55,'crack'],[4.8,'boing'],[5.45,'hic'],[6,'tap'],[6.2,'tap'],[6.7,'plop']],
  'dream:球':[[3.3,'boing'],[3.75,'whoosh'],[4.4,'plop'],[5.15,'whoosh'],[5.6,'poof'],[6.6,'tap'],[6.95,'boing']],
  'dream:蟹':[[3,'poof'],[3.9,'tap'],[4.1,'tap'],[4.45,'clink'],[4.55,'boing'],[4.9,'tap'],[5.1,'tap'],[5.3,'tap'],[5.5,'tap'],[5.8,'clink'],[6.1,'tap'],[6.3,'tap'],[6.5,'tap'],[7.12,'clink'],[7.35,'clink']],
})
