import {storyFilm} from '../films/storyFilm'

// 音效對準接觸點：頭撞頭、一口咬下去、吞下去、一團掉進肚子、另一張嘴撐開、噴水、落地……
export default storyFilm('threebelly',{
  'growl':[[.1,'rumble'],[.78,'blip'],[1.22,'blip'],[1.72,'blip'],[2.98,'tap'],[3.5,'rumble'],[4.82,'rumble'],[5.24,'bonk']],
  'bun':[[.95,'tap'],[1.3,'bubble'],[4.0,'tap'],[5.05,'slide']],
  'bonk':[[.38,'bonk'],[.5,'whoosh'],[1.2,'blip'],[1.3,'plop'],[1.6,'slide'],[1.95,'boing'],[2.65,'blip'],[2.85,'blip'],[3.05,'blip'],[3.6,'slide'],[4.55,'boing'],[4.98,'bonk'],[5.45,'whoosh'],[5.85,'rumble']],
  'sneak:蛙':[[.85,'plop'],[2.05,'crack'],[2.4,'gulp'],[2.85,'boing'],[3.07,'boing'],[3.2,'slide'],[3.5,'poof'],[4.4,'boing'],[5.22,'splash']],
  'sneak:蛋':[[1.0,'slide'],[2.05,'crack'],[2.42,'gulp'],[2.82,'plop'],[2.92,'crack'],[3.2,'slide'],[3.58,'poof'],[4.2,'tap'],[4.32,'tap'],[4.65,'whoosh'],[5.6,'blip'],[6.38,'clink'],[7.0,'blip'],[7.33,'clink']],
  'boss':[[.68,'bonk'],[1.08,'bonk'],[2.45,'blip'],[3.6,'bubble'],[4.05,'poof'],[4.15,'plop'],[5.1,'tap']],
  'big':[[.45,'blip'],[1.35,'boing'],[2.1,'whoosh'],[3.95,'bonk'],[4.7,'slide'],[5.25,'tap'],[5.65,'blip']],
  'biggest:象':[[.42,'boing'],[.95,'plop'],[1.86,'whoosh'],[2.05,'gulp'],[2.3,'plop'],[2.78,'boing'],[2.85,'bonk'],[3.12,'slide'],[3.48,'poof'],[4.4,'bonk'],[4.72,'splash'],[6.62,'blip'],[6.87,'blip'],[7.12,'blip']],
  'biggest:餅':[[.1,'slide'],[.45,'boing'],[1.35,'tap'],[1.86,'whoosh'],[2.05,'gulp'],[2.92,'boing'],[3.95,'hic'],[4.9,'hic'],[5.3,'hic'],[5.75,'hic'],[6.2,'hic'],[6.6,'whoosh'],[7.0,'bubble'],[7.24,'bonk']],
  'thirsty':[[.25,'hic'],[.7,'hic'],[.8,'plop'],[1.6,'boing'],[1.95,'whoosh'],[2.58,'bonk'],[3.25,'boing'],[3.62,'plop'],[4.45,'whoosh'],[5.1,'blip'],[5.45,'deflate'],[5.7,'bubble']],
  'drink':[[.28,'boing'],[.88,'bonk'],[1.0,'bonk'],[1.12,'bonk'],[1.3,'slide'],[1.72,'slide'],[2.14,'slide'],[2.56,'slide'],[3.9,'splash'],[4.25,'whoosh'],[4.98,'bonk'],[5.4,'tap']],
  'water:茶':[[.3,'clink'],[1.9,'bubble'],[2.1,'gulp'],[2.9,'blip'],[3.1,'blip'],[3.3,'blip'],[3.5,'splash'],[3.75,'plop'],[5.05,'whoosh'],[5.9,'whoosh'],[7.05,'tap']],
  'water:河':[[2.05,'gulp'],[2.5,'gulp'],[2.88,'whoosh'],[3.1,'gulp'],[3.6,'plop'],[4.08,'splash'],[4.85,'boing'],[5.25,'boing'],[5.65,'boing'],[5.95,'bubble'],[6.52,'hic'],[6.7,'splash'],[7.0,'plop'],[7.58,'tap']],
  'fat':[[.6,'bubble'],[2.0,'bubble'],[2.2,'slide'],[3.0,'tap'],[3.74,'boing'],[4.46,'bonk']],
  'found':[[.3,'tap'],[1.3,'blip'],[1.9,'tap'],[2.1,'tap'],[2.3,'tap'],[2.62,'cheer'],[3.05,'slide'],[4.7,'blip'],[4.95,'blip'],[5.3,'blip']],
  'who:叫':[[2.05,'crack'],[2.4,'gulp'],[3.0,'whoosh'],[3.35,'splash'],[4.0,'bubble'],[4.7,'splash'],[5.2,'boing'],[5.55,'whoosh'],[5.95,'whoosh'],[6.3,'splash'],[6.7,'splash'],[6.87,'plop'],[7.12,'cheer'],[7.5,'boing']],
  'who:睡':[[2.05,'crack'],[2.6,'bubble'],[2.85,'whoosh'],[3.3,'boing'],[3.5,'splash'],[3.9,'boing'],[4.1,'splash'],[4.5,'boing'],[5.1,'boing'],[5.7,'boing'],[6.3,'boing'],[6.9,'boing'],[7.5,'boing']],
  'who:吃':[[2.05,'crack'],[2.4,'gulp'],[2.6,'rumble'],[3.0,'toot'],[3.5,'whoosh'],[5.05,'bonk'],[5.8,'blip'],[6.1,'blip'],[6.4,'blip'],[6.95,'toot']],
})
