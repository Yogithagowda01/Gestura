import { useInteractionStore } from '../store/interactionStore'
import { useSettingsStore } from '../store/settingsStore'
import { clamp } from '../utils/smoothing'
import { GestureRecognizer } from '../vision/gestureRecognizer'
import { GestureKind } from '../vision/gestureTypes'
import type { HandTrackingFrame, LandmarkPoint } from '../vision/gestureTypes'
import { CursorController } from './cursorController'
import type { CursorVisualState } from './cursorController'
import { applyGestureActions } from './gestureActions'
import type { LiveTransformBuffer } from './gestureActions'

export type CursorListener = (state: CursorVisualState) => void
export type FrameListener = (frame: HandTrackingFrame, gesture: GestureKind) => void

/**
 * Coordinates the high-frequency hand-tracking pipeline independently of React's render tree.
 * Pushes 60fps cursor and skeleton updates via lightweight listener subscriptions, and only
 * updates Zustand store when discrete states change or throttled telemetry ticks occur.
 */
export class InteractionManager {
  private recognizer = new GestureRecognizer()
  private cursorController = new CursorController()
  private cursorListeners = new Set<CursorListener>()
  private frameListeners = new Set<FrameListener>()

  private transformBuffer: LiveTransformBuffer = {
    rotationDeltaX: 0,
    rotationDeltaY: 0,
    rotationDeltaZ: 0,
    zoomDelta: 0,
    lastSyncAt: 0,
  }

  private lastTelemetrySyncAt = 0
  private lastReportedGesture: GestureKind = GestureKind.NONE
  private lastReportedHandDetected = false
  private lastHoverLabel: string | null = null

  private calibrationSamples: Array<{ x: number; y: number; palmSize: number }> = []
  private latestFrame: HandTrackingFrame | null = null

  subscribeCursor(listener: CursorListener): () => void {
    this.cursorListeners.add(listener)
    return () => {
      this.cursorListeners.delete(listener)
    }
  }

  subscribeFrame(listener: FrameListener): () => void {
    this.frameListeners.add(listener)
    return () => {
      this.frameListeners.delete(listener)
    }
  }

  getLatestFrame(): HandTrackingFrame | null {
    return this.latestFrame
  }

  getLiveTransformDelta(): {
    rx: number
    ry: number
    rz: number
    zoom: number
  } {
    return {
      rx: this.transformBuffer.rotationDeltaX,
      ry: this.transformBuffer.rotationDeltaY,
      rz: this.transformBuffer.rotationDeltaZ,
      zoom: this.transformBuffer.zoomDelta,
    }
  }

  beginCalibration(): void {
    this.calibrationSamples = []
    useInteractionStore.getState().setCalibrating(true)
    useInteractionStore
      .getState()
      .pushToast('Hold your open hand comfortably in the center of view...')
  }

  reset(): void {
    this.recognizer.reset()
    this.cursorController.reset()
    this.latestFrame = null
    this.transformBuffer = {
      rotationDeltaX: 0,
      rotationDeltaY: 0,
      rotationDeltaZ: 0,
      zoomDelta: 0,
      lastSyncAt: 0,
    }
  }

  processFrame(frame: HandTrackingFrame): void {
    this.latestFrame = frame

    const settings = useSettingsStore.getState()
    const store = useInteractionStore.getState()

    // In mouse fallback mode, ignore webcam gesture triggers while still letting preview draw if enabled
    if (settings.mouseFallbackMode) {
      for (const listener of this.frameListeners) {
        listener(frame, GestureKind.NONE)
      }
      return
    }

    const gestureResult = this.recognizer.process(frame, settings.gestureSensitivity)

    // Handle active calibration sampling
    if (store.calibrating && frame.handDetected && gestureResult.metrics) {
      this.calibrationSamples.push({
        x: 1 - gestureResult.metrics.palmCenter.x,
        y: gestureResult.metrics.palmCenter.y,
        palmSize: gestureResult.metrics.palmSize,
      })

      if (this.calibrationSamples.length >= 36) {
        const count = this.calibrationSamples.length
        const avgX =
          this.calibrationSamples.reduce((acc, s) => acc + s.x, 0) / count
        const avgY =
          this.calibrationSamples.reduce((acc, s) => acc + s.y, 0) / count
        const avgPalm =
          this.calibrationSamples.reduce((acc, s) => acc + s.palmSize, 0) / count

        settings.setCalibration({
          centerX: clamp(avgX, 0.25, 0.75),
          centerY: clamp(avgY, 0.25, 0.75),
          baselinePalmSize: clamp(avgPalm, 0.09, 0.35),
          calibratedAt: Date.now(),
        })
        this.calibrationSamples = []
        store.setCalibrating(false)
        store.pushToast('Hand tracking calibration complete')
      }
    }

    // Pinch start / release interaction routing
    if (gestureResult.pinchJustStarted) {
      const hit = this.cursorController.handlePinchStart()
      if (hit.hitUI) {
        store.setIsGrabbing3D(false)
      } else {
        store.setIsGrabbing3D(true)
      }
    } else if (gestureResult.pinchJustReleased) {
      this.cursorController.handlePinchRelease()
      if (store.isGrabbing3D) {
        store.setIsGrabbing3D(false)
      }
    }

    const indexTip: LandmarkPoint | null =
      frame.handDetected && frame.smoothedLandmarks.length >= 21
        ? frame.smoothedLandmarks[8]
        : null

    const isPaused = gestureResult.gesture === GestureKind.CLOSED_FIST

    // Update virtual cursor (uses index fingertip)
    const cursorState = this.cursorController.updateFromLandmark(
      indexTip,
      settings.calibration,
      settings.pointerSensitivity,
      settings.cursorSmoothing,
      gestureResult.isPinching,
      isPaused,
    )

    for (const listener of this.cursorListeners) {
      listener(cursorState)
    }

    // Apply gesture actions to UI & 3D workspace
    applyGestureActions(
      gestureResult,
      this.transformBuffer,
      useInteractionStore.getState().isGrabbing3D,
    )

    // Notify debug/preview canvas subscribers
    for (const listener of this.frameListeners) {
      listener(frame, gestureResult.gesture)
    }

    // Sync discrete/throttled telemetry to React HUD
    const now = frame.timestamp
    const hoverChanged = cursorState.hoverLabel !== this.lastHoverLabel
    if (hoverChanged) {
      this.lastHoverLabel = cursorState.hoverLabel
      store.setHoveredElementLabel(cursorState.hoverLabel)
    }

    const gestureChanged = gestureResult.gesture !== this.lastReportedGesture
    const presenceChanged = frame.handDetected !== this.lastReportedHandDetected

    if (gestureChanged || presenceChanged || now - this.lastTelemetrySyncAt > 120) {
      this.lastReportedGesture = gestureResult.gesture
      this.lastReportedHandDetected = frame.handDetected
      this.lastTelemetrySyncAt = now

      store.setTrackingTelemetry({
        trackingStatus: frame.handDetected ? 'tracking' : 'no-hand',
        handDetected: frame.handDetected,
        handedness: frame.handedness,
        currentGesture: gestureResult.gesture,
        gestureConfidence: Math.round(gestureResult.confidence * 100) / 100,
      })
    }
  }
}

export const interactionManager = new InteractionManager()
