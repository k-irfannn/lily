import {createDetector} from './tracking'
let detector
self.onmessage = async ({data}) => {
  const {frame, time} = data
  try {
    if (!frame) {
      detector = await createDetector(data.hand, data.assets)
      self.postMessage({ready:true})
      return
    }
    const result = detector.detectForVideo(frame,time)
    self.postMessage({landmarks:result.landmarks, box:result.detections?.[0]?.boundingBox})
  } catch (error) {
    self.postMessage({error:String(error)})
  } finally {
    frame?.close()
  }
}
