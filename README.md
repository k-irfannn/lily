# Stargazer lily

Run `npm ci` and `npm run dev` for a local preview. Use `npm run build:single` for the offline version in dist-single/index.html. Run `node --test pose.test.js` to check head movement mapping.

Click **Enable webcam** and face the camera. The first detected face sets the neutral position. Move sideways or vertically to change the angle, or lean closer to zoom. **Recenter** resets the neutral position. **Camera off** stops capture. Press **R** to replay the bloom. After the reveal, dragging and scrolling work with tracking off.

Frames are processed in the browser. The app requests no audio and saves no video. Use a localhost preview if your browser blocks webcam access from files.

Adapted from Arpita Tech AI's Love Words Flower. Uses MediaPipe Tasks Vision and the [BlazeFace short-range model](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite).
