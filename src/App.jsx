import { useEffect, useRef, useState } from 'react'
import Webcam from "./Webcam"
import { Canvas } from '@react-three/fiber'
import languages from './utils/languageData.json'
import { loadFonts } from './utils/fonts'
import { buildAtlas } from './utils/textAtlas'
import { buildFlower } from './utils/petalCoordinates'
import Experience from './components/Experience'

// (Press R to replay the growth.)
export default function App() {
  const gesture = useRef(null)
  const motion = useRef([0,0,0])
  const [tracking,setTracking] = useState(false)
  const [data, setData] = useState(null)
  const [playId, setPlayId] = useState(0)

  useEffect(() => {
    loadFonts().then((stacks) => {
      const atlas = buildAtlas(languages, stacks)
      const small = Math.min(window.innerWidth, window.innerHeight) < 700
      const t0 = performance.now()
      const flower = buildFlower(atlas.entries, { density: small ? 0.6 : 1 })
      console.info(`[flower] ${flower.count} sentences · ${flower.languages} languages · ${(performance.now() - t0) | 0} ms`)
      setData({ atlas, flower })
    })
    const onKey = (e) => (e.key === 'r' || e.key === 'R') && setPlayId((n) => n + 1)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
    <Canvas
      dpr={tracking ? 1 : [1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
    >
      {data && <Experience gesture={gesture} motion={motion} tracking={tracking} key={playId} atlas={data.atlas} flower={data.flower} playId={playId} />}
    </Canvas>
    <Webcam gesture={gesture} motion={motion} setTracking={setTracking} />
    </>
  )
}
