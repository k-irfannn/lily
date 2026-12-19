import { FaceDetector, HandLandmarker } from '@mediapipe/tasks-vision'
import loader from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?raw'

// A blob URL lets MediaPipe load its script even when opened from disk.
export async function createDetector(hand, {model,wasm}) {
  const url = URL.createObjectURL(new Blob([loader], {type:'text/javascript'}))
  try {
    const response = await fetch(model)
    if (!response.ok) throw new Error('Could not load the tracking model')
    const bytes = await response.arrayBuffer()
    const Detector = hand ? HandLandmarker : FaceDetector
    return await Detector.createFromOptions({
      wasmLoaderPath: url, wasmBinaryPath: wasm
    }, {
      baseOptions: {modelAssetBuffer: new Uint8Array(bytes)},
      runningMode: 'VIDEO',
      ...(hand ? {numHands: 2, minHandDetectionConfidence: 0.6} : {minDetectionConfidence: 0.6})
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
