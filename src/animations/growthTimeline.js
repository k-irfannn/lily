import gsap from 'gsap'

// 0–9s stem and bud growth, 9–22s unfurling, 22–30s reveal and orbit.
export const DURATION = 30

export function createGrowthTimeline(u, cam, { onComplete } = {}) {
  const set = {
    uGrow: 0.085, uAssemble: 0.405, uBudScale: 0.115, uBloom: 0, uLeaf: 0, uLeafOpen: 0, uSway: 0, uDust: 0,
  }
  for (const [k, v] of Object.entries(set)) u[k].value = v
  Object.assign(cam, { radius: 4.5, az: 65, el: 9, follow: 1, ty: 1.2 })

  const tl = gsap.timeline({ defaults: { lazy: false }, onComplete })
  tl.to(u.uDust, { value: 1, duration: 4, ease: 'sine.out' }, 0)
    .to(u.uAssemble, { value: 1, duration: 12, ease: 'none' }, 0.6)
    .to(u.uBudScale, { value: 0.64, duration: 9, ease: 'sine.inOut' }, 0)
    .to(u.uBudScale, { value: 1, duration: 12, ease: 'sine.inOut' }, 9)
    .to(u.uGrow, { value: 1, duration: 10, ease: 'sine.inOut' }, 0)
    .to(u.uLeaf, { value: 1, duration: 6, ease: 'sine.inOut' }, 2)
    .to(u.uLeafOpen, { value: 1, duration: 7, ease: 'sine.inOut' }, 5)
    .to(u.uBloom, { value: 1, duration: 13, ease: 'none' }, 9)
    .to(u.uSway, { value: 1, duration: 4, ease: 'sine.inOut' }, 22)
    // camera: three-quarter on the bud, follow the growth, circle the bloom, then reveal
    .to(cam, { radius: 5.6, az: 108, el: 10, duration: 10, ease: 'sine.inOut' }, 0)
    .to(cam, { radius: 8.7, az: 150, el: 19, duration: 6, ease: 'sine.inOut' }, 10)
    .to(cam, { radius: 10.5, az: 193, el: 30, follow: 0.6, ty: 5.6, duration: 7, ease: 'sine.inOut' }, 16)
    .to(cam, { radius: 17, az: 209, el: 15, follow: 0, ty: 3.6, duration: 4, ease: 'sine.inOut' }, 23)
    .to(cam, { radius: 16.4, az: 221, el: 19, ty: 4.2, duration: 3, ease: 'sine.inOut' }, 27)
  return tl
}
