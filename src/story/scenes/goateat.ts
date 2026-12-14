import {storyFilm} from '../films/storyFilm'

// 音效對準接觸點：一口咬下去、吞下去、噴出來、撞樹、落地、帽子飛回老鼠頭上……
export default storyFilm('goateat',{
  'eat':[[.55,'crack'],[1.0,'gulp'],[1.7,'crack'],[3.05,'crack'],[3.85,'hic'],[4.6,'blip']],
  'hat':[[1.05,'crack'],[1.95,'gulp'],[2.5,'plop'],[2.85,'hic'],[4.85,'bonk'],[5.25,'bonk']],
  'cry':[[.7,'bubble'],[1.45,'splash'],[1.95,'hic'],[2.5,'hic'],[3.05,'hic'],[4.8,'whoosh'],[5.6,'boing']],
  'taste:苦':[[1.95,'whoosh'],[2.2,'crack'],[2.6,'gulp'],[3.05,'deflate'],[3.62,'splash'],[5.95,'plop'],[6.45,'plop']],
  'taste:辣':[[1.95,'whoosh'],[2.2,'crack'],[2.45,'gulp'],[3.3,'laser'],[3.6,'slide'],[5.45,'poof'],[6.6,'poof']],
  'idea':[[.75,'boing'],[1.95,'plop'],[2.95,'bonk'],[4.75,'bonk'],[6.2,'boing']],
  'toss':[[.7,'slide'],[1.5,'tap'],[2.0,'blip'],[3.1,'bubble'],[4.4,'boing'],[4.8,'boing']],
  'fly:機':[[1.0,'whoosh'],[1.9,'crack'],[2.3,'gulp'],[2.75,'blip'],[3.3,'whoosh'],[4.5,'slide'],[6.15,'bonk'],[7.0,'tap']],
  'fly:蟲':[[1.95,'crack'],[2.15,'crack'],[2.35,'crack'],[3.0,'bubble'],[3.5,'laser'],[4.95,'bonk'],[5.4,'slide'],[6.1,'plop'],[6.4,'hic']],
  'throat':[[.9,'hic'],[1.45,'hic'],[2.0,'hic'],[3.3,'slide'],[4.35,'plop'],[4.85,'plop'],[5.4,'deflate']],
  'tickle':[[.6,'tap'],[1.5,'tap'],[3.0,'deflate'],[3.6,'plop'],[4.3,'bonk'],[5.2,'blip']],
  'laugh:蝶':[[1.95,'crack'],[2.4,'bubble'],[3.3,'cheer'],[5.1,'gulp'],[6.0,'achoo']],
  'laugh:球':[[.55,'tap'],[1.95,'crack'],[2.5,'boing'],[3.6,'boing'],[4.35,'boing'],[5.1,'boing'],[5.85,'boing'],[6.1,'deflate']],
  'mouth':[[.8,'boing'],[1.5,'toot'],[2.3,'tap'],[3.8,'boing'],[4.1,'slide'],[4.6,'boing'],[5.35,'tap'],[5.6,'slide'],[5.9,'boing']],
  'pull':[[.1,'slide'],[.5,'boing'],[1.1,'plop'],[1.95,'hic'],[2.35,'whoosh'],[2.8,'slide'],[3.6,'blip'],[4.35,'crack'],[5.1,'laser']],
  'push:星':[[2.0,'whoosh'],[2.3,'gulp'],[2.9,'laser'],[3.55,'boing'],[4.6,'cheer'],[4.8,'hic'],[5.3,'hic']],
  'push:冰':[[2.0,'whoosh'],[2.3,'gulp'],[3.5,'crack'],[4.38,'crack'],[5.05,'crack'],[5.75,'tap'],[6.55,'tap'],[7.35,'tap']],
  'push:電':[[2.0,'whoosh'],[2.3,'gulp'],[2.9,'laser'],[3.7,'poof'],[4.65,'cheer'],[5.5,'laser'],[5.75,'poof'],[6.3,'boing'],[6.9,'boing']],
})
