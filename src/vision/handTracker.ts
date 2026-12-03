import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'
import { LandmarkSmoother } from '../utils/smoothing'
import type { HandTrackingFrame, LandmarkPoint } from './gestureTypes'

const LOCAL_WASM_ROOT = '/mediapipe/wasm'
const LOCAL_MODEL_PATH = '/mediapipe/models/hand_landmarker.task'
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

export interface HandTrackerCallbacks {
  onStatusChange?: (status: 'loading-wasm' | 'loading-model' | 'ready' | 'error', detail?: string) => void
  onFrame: (frame: HandTrackingFrame) => void
}

export class HandTrackerService {
  private landmarker: HandLandmarker | null = null
  private smoother = new LandmarkSmoother()
  private rafId: number | null = null
  private lastVideoTime = -1
  private lastHandSeenAt = 0
  private running = false
  private disposed = false

  async initialize(
    onProgress?: (status: 'loading-wasm' | 'loading-model', message: string) => void,
  ): Promise<void> {
    if (this.landmarker) return

    onProgress?.('loading-wasm', 'Loading MediaPipe Vision WASM runtime...')
    const vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_ROOT)

    onProgress?.('loading-model', 'Loading Hand Landmarker (21-point neural model)...')

    // Try local model + GPU delegate first, then local + CPU, then CDN fallback
    const attempts: Array<{ modelAssetPath: string; delegate: 'GPU' | 'CPU' }> = [
      { modelAssetPath: LOCAL_MODEL_PATH, delegate: 'GPU' },
      { modelAssetPath: LOCAL_MODEL_PATH, delegate: 'CPU' },
      { modelAssetPath: CDN_MODEL_PATH, delegate: 'GPU' },
      { modelAssetPath: CDN_MODEL_PATH, delegate: 'CPU' },
    ]

    let lastError: unknown = null
    for (const attempt of attempts) {
      if (this.disposed) return
      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: attempt.modelAssetPath,
            delegate: attempt.delegate,
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        })
        return
      } catch (err) {
        lastError = err
      }
    }

    throw new Error(
      lastError instanceof Error
        ? `Failed to load HandLandmarker model: ${lastError.message}`
        : 'Failed to initialize MediaPipe HandLandmarker.',
    )
  }

  startLoop(
    video: HTMLVideoElement,
    getSmoothingFactor: () => number,
    callbacks: HandTrackerCallbacks,
  ): void {
    if (!this.landmarker) {
      throw new Error('HandTrackerService must be initialized before starting tracking loop.')
    }

    this.stopLoop()
    this.running = true
    this.lastVideoTime = -1

    const processFrame = () => {
      if (!this.running || this.disposed) return

      if (
        this.landmarker &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        const currentTime = video.currentTime
        if (currentTime !== this.lastVideoTime) {
          this.lastVideoTime = currentTime
          const nowMs = performance.now()
          let result: HandLandmarkerResult | null = null

          try {
            result = this.landmarker.detectForVideo(video, nowMs)
          } catch {
            result = null
          }

          const landmarksList = result?.landmarks ?? []
          if (landmarksList.length > 0 && landmarksList[0].length >= 21) {
            this.lastHandSeenAt = nowMs
            const rawLandmarks: LandmarkPoint[] = landmarksList[0].map((lm) => ({
              x: lm.x,
              y: lm.y,
              z: lm.z,
            }))
            const smoothedLandmarks = this.smoother.smooth(
              rawLandmarks,
              getSmoothingFactor(),
            )
            const worldLandmarks: LandmarkPoint[] =
              result?.worldLandmarks?.[0]?.map((lm) => ({
                x: lm.x,
                y: lm.y,
                z: lm.z,
              })) ?? []

            const category = result?.handedness?.[0]?.[0]
            const rawLabel = category?.categoryName ?? 'Unknown'
            // Mirrored selfie camera swaps MediaPipe's subject-relative Left/Right label
            const handedness =
              rawLabel === 'Left'
                ? 'Right'
                : rawLabel === 'Right'
                  ? 'Left'
                  : 'Unknown'

            callbacks.onFrame({
              timestamp: nowMs,
              handDetected: true,
              handedness,
              handednessScore: category?.score ?? 0,
              rawLandmarks,
              smoothedLandmarks,
              worldLandmarks,
            })
          } else {
            // Reset smoother only after hand has been gone > 350ms to handle brief occlusion
            if (nowMs - this.lastHandSeenAt > 350) {
              this.smoother.reset()
            }
            callbacks.onFrame({
              timestamp: nowMs,
              handDetected: false,
              handedness: 'Unknown',
              handednessScore: 0,
              rawLandmarks: [],
              smoothedLandmarks: [],
              worldLandmarks: [],
            })
          }
        }
      }

      this.rafId = requestAnimationFrame(processFrame)
    }

    this.rafId = requestAnimationFrame(processFrame)
  }

  stopLoop(): void {
    this.running = false
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.lastVideoTime = -1
    this.smoother.reset()
  }

  dispose(): void {
    this.disposed = true
    this.stopLoop()
    if (this.landmarker) {
      try {
        this.landmarker.close()
      } catch {
        // Ignore cleanup error if already closed
      }
      this.landmarker = null
    }
  }
}
