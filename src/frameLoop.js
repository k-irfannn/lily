import handModel from "./hand.task?url"
import wasm from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import model from './blaze.tflite?url'
import DetectorWorker from './detection.worker.js?worker&inline'
import {createDetector} from './tracking'
import {frameGate} from './pose'

// Never enqueue camera frames behind a busy detector.
export function frameLoop(video, hand, receive, fail) {
  const gate = frameGate()
  let worker, local, handle, stopped = false, lastLocal = -Infinity
  const videoClock = !!video.requestVideoFrameCallback
  const schedule = () => {
    handle = videoClock ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)
  }
  let started, pending = false
  function finish(result) {
    gate.done()
    if (stopped) return
    const now = performance.now()
    receive(result,now,now-started)
    // A newer frame may already have arrived during inference.
    if (worker && pending) capture(now)
  }
  async function tick(now) {
    if (stopped) return
    schedule()
    capture(performance.now())
  }
  async function capture(now) {
    if (video.readyState < 2 || document.hidden || (local && now-lastLocal < 48)) return
    pending = !gate.take(video.currentTime)
    if (pending) return
    started = now
    try {
      if (local) {
        lastLocal = now
        const result = local.detectForVideo(video,now)
        finish({landmarks:result.landmarks, box:result.detections?.[0]?.boundingBox})
      } else {
        const frame = await createImageBitmap(video)
        if (stopped || !worker) return frame.close()
        worker.postMessage({frame,time:now},[frame])
      }
    } catch (error) {
      if (worker) fallback(error)
      else if (!stopped) fail(error)
    }
  }
  function cancel() {
    if (videoClock) video.cancelVideoFrameCallback(handle)
    else cancelAnimationFrame(handle)
  }
  async function fallback(error) {
    if (stopped) return
    console.warn('Using local detector fallback',error)
    worker?.terminate()
    worker = null
    cancel()
    gate.done()
    try {
      const detector = await createDetector(hand,detectorAssets(hand))
      if (stopped) return detector.close()
      local = detector
      schedule()
    } catch (cause) {
      if (!stopped) fail(cause)
    }
  }
  try {
    if (!window.OffscreenCanvas || !window.createImageBitmap) throw new Error('Worker video unavailable')
    worker = new DetectorWorker()
    worker.onerror = event => { event.preventDefault(); if (worker) fallback(event.message) }
    worker.onmessage = ({data}) => {
      if (stopped || !worker) return
      if (data.error) fallback(data.error)
      else if (data.ready) schedule()
      else finish(data)
    }
    worker.postMessage({hand,assets:detectorAssets(hand)})
  } catch (error) { fallback(error) }
  return () => {
    stopped = true
    cancel()
    worker?.terminate()
    local?.close()
  }
}

function detectorAssets(hand) {
  return {
    wasm:new URL(wasm, document.baseURI).href,
    model:new URL(hand ? handModel : model, document.baseURI).href
  }
}
