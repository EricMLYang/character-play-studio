import {storyFilm} from '../films/storyFilm'

// 音效對準 BunThief.tsx 裡的動作：跳、落地、包起來、拍三下、咬到石頭、牙齒彈地、放屁飛走
export default storyFilm('bunthief',{
  'table':[[1.3,'boing'],[1.8,'tap'],[2.5,'tap'],[3.25,'hic'],[4,'boing'],[4.5,'tap'],[5.2,'tap']],
  'peek':[[1.35,'slide'],[2.3,'bonk'],[2.6,'blip']],
  'wrap:葉':[[2.25,'whoosh'],[3.4,'plop'],[4,'boing'],[5.65,'poof']],
  'wrap:菜':[[2.25,'slide'],[3.4,'plop'],[4.3,'toot'],[5.65,'poof']],
  'dough':[[1.4,'whoosh'],[2.1,'boing'],[2.5,'plop'],[3.1,'tap']],
  'count':[[1.5,'tap'],[2.4,'tap'],[3.1,'tap'],[3.7,'hic'],[4.35,'blip']],
  'sniff:腳':[[1.9,'tap'],[2.5,'tap'],[3.05,'bonk'],[3.4,'boing'],[4.1,'tap'],[4.5,'tap'],[4.9,'tap'],[5.45,'plop']],
  'sniff:鼻':[[2.25,'hic'],[3.45,'hic'],[4.6,'toot'],[5.1,'whoosh'],[5.8,'hic']],
  'blast':[[1.15,'toot'],[1.4,'whoosh'],[2.3,'boing'],[3,'plop']],
  'bite':[[1.35,'slide'],[2.7,'bonk'],[2.95,'boing'],[4.65,'clink'],[5.3,'hic']],
  'crack:石':[[2.3,'clink'],[2.9,'crack'],[3.4,'clink'],[3.7,'tap'],[4.2,'clink'],[4.45,'tap'],[4.95,'clink'],[5.65,'plop'],[6.4,'boing']],
  'crack:牙':[[2.35,'crack'],[3.15,'clink'],[3.9,'clink'],[4.7,'clink'],[5.5,'clink'],[6.3,'clink'],[7.05,'clink']],
  'reveal':[[1.3,'boing'],[2.2,'boing'],[3.4,'poof'],[3.8,'plop'],[4.3,'blip']],
  'hungry':[[1.5,'rumble'],[3,'rumble'],[4,'blip']],
  'share':[[1.2,'whoosh'],[2.05,'plop'],[3.2,'clink'],[3.6,'cheer']],
  'filling:蝦':[[2.1,'boing'],[3.15,'boing'],[4.2,'boing'],[5.15,'splash'],[5.5,'cheer']],
  'filling:糖':[[2.2,'gulp'],[3.3,'slide'],[3.7,'plop'],[5,'deflate']],
  'filling:豆':[[2.25,'gulp'],[3.7,'rumble'],[4.6,'toot'],[4.9,'whoosh'],[5.5,'toot'],[6.1,'boing']],
})
