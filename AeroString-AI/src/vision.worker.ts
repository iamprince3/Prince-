import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
let model: HandLandmarker
self.onmessage = async ({ data: { base, frame, time } }) => {
  try {
    if (base) {
      model = await HandLandmarker.createFromOptions(
        await FilesetResolver.forVisionTasks(base + 'wasm', true),
        {
          baseOptions: { modelAssetPath: base + 'hand.task', delegate: 'CPU' },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        },
      )
      self.postMessage({ ready: true })
    } else {
      const start = performance.now(),
        result = model.detectForVideo(frame, time)
      const raw = result.landmarks.map((points, i) => {
        const label = result.handedness[i][0]
        return {
          side: label.categoryName === 'Left' ? 'Right' : 'Left',
          score: label.score,
          aspect: frame.width / frame.height,
          points: points.map(({ x, y, z }) => ({ x: 1 - x, y, z })),
        }
      })
      self.postMessage({ raw, time, cost: performance.now() - start })
    }
  } catch (e) {
    self.postMessage({ error: String(e) })
  } finally {
    frame?.close()
  }
}
