import { Projectile, Trail, type FxProps } from './parts'

/** 家族的預設特效：飛行物帶著殘影沿著家族的軌跡飛過去（旋風、葉片飛高一點，跟著弧線） */
export default function Shot({ hero }: FxProps) {
  return <>
    <Trail school={hero.school} />
    <Projectile icon={hero.icon} />
  </>
}
