import { FaceDetector } from '@mediapipe/tasks-vision'
import loader from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?raw'
import wasm from '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import model from './blaze.tflite?url'

// A blob URL lets MediaPipe load its script even when opened from disk.
export async function createDetector() {
  const url = URL.createObjectURL(new Blob([loader], {type:'text/javascript'}))
  try {
    const bytes = await (await fetch(model)).arrayBuffer()
    return await FaceDetector.createFromOptions({
      wasmLoaderPath: url, wasmBinaryPath: wasm
    }, {
      baseOptions: {modelAssetBuffer: new Uint8Array(bytes)},
      runningMode: 'VIDEO', minDetectionConfidence: 0.6
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
