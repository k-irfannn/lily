# Stargazer lily

Run `npm ci` and `npm run dev` for a local preview. Use `npm run build:single` for the offline version in dist-single/index.html. Run `node --test pose.test.js` to check head movement mapping.

Click **Head tracking** and face the camera. The first detected face sets the neutral position. Move sideways or vertically to change the angle, or lean closer to zoom. **Recenter** resets the neutral position. **Camera off** stops capture. Press **R** to replay the bloom. After the reveal, dragging and scrolling work with tracking off.

Choose **Hand tracking** and hold one palm facing the camera with thumb and index slightly apart. Move the palm to rotate. Pinch to zoom in and spread to zoom out. Use **Recenter** to set a new neutral pose. Only one mode runs at a time.

Frames are processed in the browser. The app requests no audio and saves no video. Use a localhost preview if your browser blocks webcam access from files.

Adapted from Arpita Tech AI's Love Words Flower. Uses MediaPipe Tasks Vision and the [BlazeFace short-range model](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite).

Hand controls use the [MediaPipe Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

Rotation is inverted in both modes. In Hand tracking, hold both thumb–index pinches closed to form a bud. Spread both thumb–index pairs to bloom. Hold for at least 150 ms. Lower your hands to keep the last pose. Press R to replay.
