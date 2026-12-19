import { followRate } from '../pose'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'

const DEG = Math.PI / 180

/**
 * Scripted cinematography while the flower grows (values tweened by the master timeline),
 * then hands over to mouse/touch orbit + zoom with a slow auto-orbit.
 */
export default function CameraController({ cam, uniforms, free, motion, tracking }) {
  const { camera, size } = useThree()
  const controls = useRef()
  const target = useRef(new THREE.Vector3(0, 1, 0))
  const curve = useMemo(() => new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  const view = useMemo(() => new URLSearchParams(window.location.search).get('view')?.split(',').map(Number), [])

  const angles = useRef([0,0,0])
  const orbit = useRef(null)
  useFrame((_,dt) => {
    if (!tracking) orbit.current = null
    if (free && !tracking) {
      angles.current.fill(0)
      return
    }
    const smooth = angles.current
    for (let i=0; i<3; i++) {
      smooth[i] = THREE.MathUtils.damp(smooth[i], motion.current[i], followRate(smooth[i],motion.current[i],i), dt)
    }
    // Anchor to the current orbit when tracking starts after manual rotation.
    if (free && !orbit.current) {
      const pos = new THREE.Spherical().setFromVector3(tmp.copy(camera.position).sub(target.current))
      orbit.current = {
        radius: pos.radius / Math.exp(smooth[2]),
        az: pos.theta - smooth[0]*DEG,
        el: Math.PI/2 - pos.phi - smooth[1]*DEG
      }
    }
    if (view) Object.assign(cam, { radius: view[0], az: view[1], el: view[2], ty: view[3], follow: 0 })
    // follow the bud as the stem lifts it; keep the whole sculpture in frame on any aspect
    curve.getPoint(uniforms.uGrow.value, tmp)
    tmp.y += uniforms.uBudScale.value * (1.13 - 0.33 * uniforms.uBloom.value)
    const fixed = new THREE.Vector3(0, cam.ty, 0)
    target.current.copy(fixed).lerp(tmp, cam.follow)
    const aspect = size.width / size.height
    const base = orbit.current ?? {
      radius: cam.radius / Math.min(1, aspect * 0.95),
      az: cam.az * DEG, el: cam.el * DEG
    }
    const r = base.radius * Math.exp(smooth[2])
    const az = base.az + smooth[0]*DEG
    const el = THREE.MathUtils.clamp(base.el + smooth[1]*DEG, 0.042, 1.55)
    camera.position.set(
      target.current.x + r * Math.cos(el) * Math.sin(az),
      Math.max(0.25, target.current.y + r * Math.sin(el)),
      target.current.z + r * Math.cos(el) * Math.cos(az)
    )
    camera.lookAt(target.current)
  })

  useEffect(() => {
    if (free && controls.current) {
      controls.current.target.copy(target.current)
      controls.current.update()
    }
  }, [free])

  return (
    <OrbitControls
      ref={controls}
      enabled={free && !tracking}
      enableDamping
      dampingFactor={0.06}
      autoRotate={free && !tracking}
      autoRotateSpeed={0.35}
      minDistance={2.5}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.04}
      enablePan={false}
    />
  )
}
