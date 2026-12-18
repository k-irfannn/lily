import { useEffect, useRef, useState } from 'react'
import { createDetector } from './tracking'
import { facePosition, offset } from './pose'

export default function Webcam({ motion, setTracking }) {
  const active = useRef(null)
  const [status, setStatus] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [ready, setReady] = useState(false)

  function stop(message = '') {
    const session = active.current
    active.current = null
    if (session) {
      clearTimeout(session.timer)
      session.stream?.getTracks().forEach(track => track.stop())
      session.video.srcObject = null
      session.detector?.close()
    }
    motion.current = [0,0,0]
    setTracking(false)
    setReady(false)
    setEnabled(false)
    setStatus(message)
  }

  useEffect(() => {
    const reset = () => stop()
    window.addEventListener('pagehide', reset)
    return () => {
      window.removeEventListener('pagehide', reset)
      reset()
    }
  }, [])

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) return stop('Open in Chrome on localhost or HTTPS to use the camera.')
    const video = document.createElement('video')
    video.playsInline = video.muted = true
    const session = { video }
    active.current = session
    const live = () => active.current === session
    setEnabled(true)
    setStatus('Allow camera access to begin')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio:false, video:{ facingMode:'user', width:{ideal:640}, height:{ideal:480}, frameRate:{ideal:24} }
      })
      if (!live()) return stream.getTracks().forEach(track => track.stop())
      session.stream = stream
      stream.getVideoTracks()[0].onended = () => live() && stop('Camera disconnected')
      video.srcObject = stream
      setStatus('Starting local tracking…')
      await video.play()
      if (!live()) return
      const detector = await createDetector()
      if (!live()) return detector.close()
      session.detector = detector
      let lastSeen = -Infinity, lastTime = -1
      function tick() {
        if (!live()) return
        try {
          const now = performance.now()
          if (video.readyState >= 2 && video.currentTime !== lastTime) {
            lastTime = video.currentTime
            const box = detector.detectForVideo(video, now).detections[0]?.boundingBox
            if (box) {
              const point = facePosition(box,video.videoWidth,video.videoHeight)
              session.center ??= point
              motion.current = offset(session.center,point)
              lastSeen = now
              setReady(true)
              setTracking(true)
              setStatus('Move your head to look around · Lean in to zoom')
            }
          }
          if (now - lastSeen > 750) {
            motion.current = [0,0,0]
            setStatus('Face the camera to track')
            setReady(false)
          }
          session.timer = setTimeout(tick, 65)
        } catch (error) {
          console.error(error)
          stop('Tracking stopped · Try again')
        }
      }
      tick()
    } catch (error) {
      if (!live()) return
      console.error(error)
      stop(error.name === 'NotAllowedError' ? 'Camera blocked · Allow access in browser settings'
        : error.name === 'NotFoundError' ? 'No webcam found' : 'Camera unavailable · Try Chrome or close other camera apps')
    }
  }

  return <aside>
    <span role="status">{status}</span>
    {ready && <button onClick={() => {active.current.center = null}}>Recenter</button>}
    <button aria-pressed={enabled} title="Head tracking runs locally. No audio or recording."
      onClick={() => enabled ? stop() : start()}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <rect x="2" y="6" width="13" height="12" rx="3"/><path d="M15 10l7-4v12l-7-4z"/>
      </svg>{enabled ? 'Camera off' : 'Enable webcam'}
    </button>
  </aside>
}
