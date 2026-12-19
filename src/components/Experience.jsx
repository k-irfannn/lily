import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import TypographyFlower from './TypographyFlower'
import ReflectiveFloor from './ReflectiveFloor'
import ParticleSystem from './ParticleSystem'
import CameraController from './CameraController'
import { createGrowthTimeline } from '../animations/growthTimeline'
import { STEM } from '../utils/petalCoordinates'

function Lighting() {
  // lights for the glossy floor; the sentences carry their own pink key / champagne rim in-shader
  return (
    <>
      <ambientLight intensity={1} color="#ffe6ee" />
      <pointLight position={[3, 8, 5]} intensity={40} distance={30} color="#ffb3c8" />
      <spotLight position={[-6, 10, -4]} angle={0.5} penumbra={1} intensity={60} color="#ffe2b8" />
    </>
  )
}

export default function Experience({ atlas, flower, playId, gesture, motion, tracking }) {
  const [free, setFree] = useState(false)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 }, uGrow: { value: 0 }, uAssemble: { value: 0 }, uBudScale: { value: 0.16 },
      uBloom: { value: 0 }, uLeaf: { value: 0 }, uLeafOpen: { value: 0 }, uSway: { value: 0 }, uDust: { value: 0 },
      uB0: { value: STEM.P0 }, uB1: { value: STEM.P1 }, uB2: { value: STEM.P2 }, uB3: { value: STEM.P3 },
      uHeadBase: { value: flower.headBase },
    }),
    [flower]
  )
  const timeline = useRef(null)
  const lastCommand = useRef(null)
  const cam = useMemo(() => ({}), [])

  useLayoutEffect(() => {
    setFree(false)
    const tl = createGrowthTimeline(uniforms, cam, { onComplete: () => setFree(true) })
    timeline.current = tl
    gesture.current = null
    // dev helpers: ?seek=12 jumps into the growth, &pause freezes it there
    const q = new URLSearchParams(window.location.search)
    const seek = Number(q.get('seek'))
    if (seek && playId === 0) {
      tl.seek(seek)
      if (q.has('pause')) tl.pause()
    }
    return () => tl.kill()
  }, [uniforms, cam, playId])

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    uniforms.uTime.value += step
    const command = gesture.current
    if (command && command !== lastCommand.current) {
      lastCommand.current = command
      timeline.current.pause()
    }
    // Keep the last requested pose after the user lowers their hands.
    if (!lastCommand.current) return
    const open = lastCommand.current === 'bloom'
    const approach = (value, goal, speed) =>
      value + THREE.MathUtils.clamp(goal-value, -speed*step, speed*step)
    for (const [key, goal] of Object.entries({
      uGrow:1, uAssemble:1, uLeaf:1, uLeafOpen:1, uDust:1, uSway:1,
      uBudScale:open ? 1 : 0.52, uBloom:open ? 1 : 0
    })) {
      const u = uniforms[key]
      u.value = approach(u.value,goal,key === 'uBloom' ? 0.36 : 0.48)
    }
    // A gesture during the opening shot also completes the camera reveal.
    if (!free) {
      const end = {radius:16.4,az:221,el:19,follow:0,ty:4.2}
      for (const key of Object.keys(end)) cam[key] = THREE.MathUtils.damp(cam[key], end[key], 1.6, step)
      if (Math.abs(cam.radius-end.radius)<0.035 && Math.abs(cam.az-end.az)<0.4) setFree(true)
    }
  })

  return (
    <>
      <color attach="background" args={['#070306']} />
      <fogExp2 attach="fog" args={['#070306', 0.03]} />
      <Lighting />
      <TypographyFlower atlas={atlas} flower={flower} uniforms={uniforms} />
      <ParticleSystem uniforms={uniforms} />
      {!tracking && <ReflectiveFloor />}
      <CameraController motion={motion} tracking={tracking} cam={cam} uniforms={uniforms} free={free} />
      <EffectComposer multisampling={tracking ? 0 : 4}>
        <Bloom mipmapBlur luminanceThreshold={0.86} luminanceSmoothing={0.2} intensity={0.35} radius={0.6} />
        <Vignette eskil={false} offset={0.3} darkness={0.6} />
      </EffectComposer>
    </>
  )
}
