import {
  HOLO_OBJECTS,
  HOLO_OBJECT_ORDER,
  SECTION_LABELS,
  useInteractionStore,
} from '../store/interactionStore'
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
  private mouseFallbackActive = false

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
    this.mouseFallbackActive = false
  }

  processFrame(frame: HandTrackingFrame): void {
    this.latestFrame = frame

    const settings = useSettingsStore.getState()
    const store = useInteractionStore.getState()

    // Keep the preview live in mouse mode, but release any stale gesture interaction.
    if (settings.mouseFallbackMode) {
      if (!this.mouseFallbackActive) {
        this.reset()
        this.latestFrame = frame
        this.mouseFallbackActive = true
        this.calibrationSamples = []
        store.setCalibrating(false)
        store.setIsGrabbing3D(false)
        store.setHoveredElementLabel(null)
        store.setTrackingTelemetry({
          trackingStatus: 'idle',
          handDetected: false,
          handedness: 'Unknown',
          currentGesture: GestureKind.NONE,
          gestureConfidence: 0,
          isPausedByFist: false,
        })
        this.lastReportedGesture = GestureKind.NONE
        this.lastReportedHandDetected = false
        this.lastHoverLabel = null
      }

      const cursorState = this.cursorController.updateFromLandmark(
        null,
        settings.calibration,
        settings.pointerSensitivity,
        settings.cursorSmoothing,
        false,
        false,
        false,
        false,
      )
      for (const listener of this.cursorListeners) {
        listener(cursorState)
      }
      for (const listener of this.frameListeners) {
        listener(frame, GestureKind.NONE)
      }
      return
    }
    this.mouseFallbackActive = false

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

    const canceling = gestureResult.gesture === GestureKind.THUMBS_DOWN

    // Thumbs down releases the current grab, dialog, or panel before a pinch can fire.
    if (gestureResult.thumbsDownTriggered) {
      this.cancelCurrentInteraction()
    } else if (gestureResult.pinchJustStarted) {
      const hit = this.cursorController.handlePinchStart()
      if (hit.hitUI) {
        store.setIsGrabbing3D(false)
        if (hit.label) {
          store.pushToast(`Selected: ${hit.label}`)
        }
      } else {
        const selectedAnatomy =
          store.activeSection === 'explorer' && store.explorerMode !== 'objects'
            ? store.selectHoveredAnatomyPart()
            : null
        store.setIsGrabbing3D(!selectedAnatomy)
        if (selectedAnatomy) {
          store.pushToast(`Selected: ${selectedAnatomy.displayName}`)
        }
      }
    } else if (gestureResult.pinchJustReleased) {
      this.cursorController.handlePinchRelease()
      if (store.isGrabbing3D) {
        store.setIsGrabbing3D(false)
      }
    }

    if (!gestureResult.thumbsDownTriggered && gestureResult.swipeDirection) {
      this.handleSwipe(gestureResult.swipeDirection === 'right' ? 1 : -1)
    }

    const indexTip: LandmarkPoint | null =
      frame.handDetected && frame.smoothedLandmarks.length >= 21
        ? frame.smoothedLandmarks[8]
        : null

    const isPaused = gestureResult.gesture === GestureKind.CLOSED_FIST
    const poseMovesCursor =
      gestureResult.gesture === GestureKind.INDEX_POINT ||
      gestureResult.gesture === GestureKind.PINCH ||
      gestureResult.gesture === GestureKind.NONE
    const allowMove =
      poseMovesCursor && (!gestureResult.aimLocked || this.cursorController.isScrubbingSlider())

    // Index fingertip drives the cursor. Pinch approach locks the aim point.
    const cursorState = this.cursorController.updateFromLandmark(
      indexTip,
      settings.calibration,
      settings.pointerSensitivity,
      settings.cursorSmoothing,
      gestureResult.isPinching,
      isPaused,
      allowMove,
      canceling,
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
      if (cursorState.hoverLabel || store.explorerMode === 'objects') {
        store.setHoveredElementLabel(cursorState.hoverLabel)
      } else if (!store.skullHoveredPart && !store.brainHoveredPart) {
        store.setHoveredElementLabel(null)
      }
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

  private cancelCurrentInteraction(): void {
    const store = useInteractionStore.getState()
    const wasCalibrating = store.calibrating
    const wasGrabbing = store.isGrabbing3D || this.cursorController.isScrubbingSlider()
    const onboardingOpen = store.onboardingOpen
    const section = store.activeSection

    this.calibrationSamples = []
    store.setCalibrating(false)
    this.cursorController.releaseInteraction()
    store.setIsGrabbing3D(false)
    this.transformBuffer.rotationDeltaX = 0
    this.transformBuffer.rotationDeltaY = 0
    this.transformBuffer.rotationDeltaZ = 0
    this.transformBuffer.zoomDelta = 0

    if (wasCalibrating) {
      store.pushToast('Calibration cancelled (Thumbs down)')
      return
    }
    if (onboardingOpen) {
      useSettingsStore.getState().setOnboardingCompleted(true)
      store.setOnboardingOpen(false)
      store.pushToast('Tutorial dismissed (Thumbs down)')
      return
    }
    if (wasGrabbing) {
      store.pushToast('Interaction released (Thumbs down)')
      return
    }
    if (section !== 'explorer') {
      store.setActiveSection('explorer')
      store.pushToast('Returned to 3D Explorer (Thumbs down)')
      return
    }
    store.pushToast('Interaction released (Thumbs down)')
  }

  private handleSwipe(direction: 1 | -1): void {
    const store = useInteractionStore.getState()
    const hover = this.cursorController.getHoveredElement()

    if (hover instanceof HTMLInputElement && hover.type === 'range') {
      this.cursorController.nudgeSlider(hover, direction)
      store.pushToast(`${direction > 0 ? 'Increased' : 'Decreased'} ${hover.dataset.holoLabel ?? 'slider'}`)
      return
    }

    if (hover?.dataset.holoSwipe === 'objects') {
      this.cycleObjectWithFeedback(direction)
      return
    }

    const group = this.cursorController.cycleSwipeGroup(direction)
    if (group.absorbed) {
      store.pushToast(group.label ? `Switched: ${group.label}` : 'Switched option')
      return
    }

    if (hover) return

    if (
      (store.activeSection === 'explorer' && store.explorerMode === 'objects') ||
      store.activeSection === 'library'
    ) {
      this.cycleObjectWithFeedback(direction)
      return
    }

    store.cycleSection(direction)
    const next = useInteractionStore.getState().activeSection
    const navItem = document.querySelector<HTMLElement>(`[data-holo-section="${next}"]`)
    if (navItem) this.cursorController.pinToElement(navItem, false)
    store.pushToast(`Panel: ${SECTION_LABELS[next]}`)
  }

  private cycleObjectWithFeedback(direction: 1 | -1): void {
    const store = useInteractionStore.getState()
    const section = store.activeSection
    store.cycleObject(direction)
    const nextId = useInteractionStore.getState().selectedObjectId
    const index = HOLO_OBJECT_ORDER.indexOf(nextId) + 1
    store.pushToast(
      `Object ${index}/${HOLO_OBJECT_ORDER.length}: ${HOLO_OBJECTS[nextId].name}`,
    )

    if (section === 'library') {
      const card = document.querySelector<HTMLElement>(`[data-holo-object="${nextId}"]`)
      if (card) this.cursorController.pinToElement(card, false)
      return
    }

    const anchor = document.querySelector<HTMLElement>('[data-holo-object-anchor="true"]')
    if (anchor) this.cursorController.pinToElement(anchor, false)
    else this.cursorController.flashQuery(`[data-holo-object="${nextId}"]`)
  }
}

export const interactionManager = new InteractionManager()
