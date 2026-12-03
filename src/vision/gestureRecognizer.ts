import { clamp } from '../utils/smoothing'
import { GestureKind } from './gestureTypes'
import type {
  GestureFrameMetrics,
  GestureResult,
  HandTrackingFrame,
} from './gestureTypes'
import { computeFrameMetrics, distance2D, LANDMARK, thumbsDownConfidence } from './landmarkUtils'

interface PalmHistorySample {
  x: number
  y: number
  t: number
}

export class GestureRecognizer {
  private isPinching = false
  private stableGesture: GestureKind = GestureKind.NONE
  private candidateGesture: GestureKind = GestureKind.NONE
  private candidateFrames = 0

  private openPalmCooldownUntil = 0
  private openPalmAlreadyTriggeredInHold = false
  private thumbsDownCooldownUntil = 0
  private thumbsDownArmed = true
  private swipeCooldownUntil = 0
  private pinchRearmAt = 0

  private palmHistory: PalmHistorySample[] = []
  private prevZoomRatio: number | null = null
  private prevPalmOrient: { roll: number; pitch: number; yaw: number; x: number; y: number } | null =
    null
  private openPalmEnteredAt = 0

  reset(): void {
    this.isPinching = false
    this.stableGesture = GestureKind.NONE
    this.candidateGesture = GestureKind.NONE
    this.candidateFrames = 0
    this.openPalmCooldownUntil = 0
    this.openPalmAlreadyTriggeredInHold = false
    this.thumbsDownCooldownUntil = 0
    this.thumbsDownArmed = true
    this.swipeCooldownUntil = 0
    this.pinchRearmAt = 0
    this.palmHistory = []
    this.prevZoomRatio = null
    this.prevPalmOrient = null
    this.openPalmEnteredAt = 0
  }

  process(frame: HandTrackingFrame, sensitivity: number): GestureResult {
    const emptyResult: GestureResult = {
      gesture: GestureKind.NONE,
      confidence: 0,
      isPinching: false,
      pinchJustStarted: false,
      pinchJustReleased: false,
      zoomDelta: 0,
      rotationDelta: { x: 0, y: 0, z: 0 },
      swipeDirection: null,
      openPalmTriggered: false,
      thumbsDownTriggered: false,
      aimLocked: false,
      metrics: null,
    }

    if (!frame.handDetected || frame.smoothedLandmarks.length < 21) {
      if (this.isPinching) {
        this.isPinching = false
        emptyResult.pinchJustReleased = true
      }
      this.stableGesture = GestureKind.NONE
      this.candidateGesture = GestureKind.NONE
      this.candidateFrames = 0
      this.openPalmAlreadyTriggeredInHold = false
      this.thumbsDownArmed = true
      this.prevZoomRatio = null
      this.prevPalmOrient = null
      this.palmHistory = []
      return emptyResult
    }

    const landmarks = frame.smoothedLandmarks
    const metrics = computeFrameMetrics(landmarks)
    if (!metrics) return emptyResult

    const sens = clamp(sensitivity, 0.6, 1.6)
    const now = frame.timestamp

    // 1. Pinch detection with separate press and release thresholds.
    // The gap stops a hovering pinch from flickering into repeated clicks.
    const pinchStartThresh = 0.3 * sens
    const pinchReleaseThresh = 0.52 * sens

    // Distinguish pinch from closed fist: in a pinch, index tip reaches forward (away from wrist/MCP)
    // rather than being curled tightly into the palm
    const indexReach =
      distance2D(landmarks[LANDMARK.INDEX_MCP], landmarks[LANDMARK.INDEX_TIP]) /
      metrics.palmSize
    const isFistLike =
      metrics.fingerExtensions.index < 0.24 &&
      metrics.fingerExtensions.middle < 0.26 &&
      metrics.fingerExtensions.ring < 0.26 &&
      metrics.fingerExtensions.pinky < 0.26 &&
      indexReach < 0.56

    const thumbsDownScore = thumbsDownConfidence(landmarks, metrics)

    const wasPinching = this.isPinching
    if (!wasPinching) {
      if (
        now >= this.pinchRearmAt &&
        metrics.pinchDistanceRatio < pinchStartThresh &&
        !isFistLike &&
        thumbsDownScore === null
      ) {
        this.isPinching = true
      }
    } else if (metrics.pinchDistanceRatio > pinchReleaseThresh || isFistLike || thumbsDownScore !== null) {
      this.isPinching = false
      this.pinchRearmAt = now + 200
    }

    const pinchJustStarted = !wasPinching && this.isPinching
    const pinchJustReleased = wasPinching && !this.isPinching

    // 2. Track mirrored palm history for swipe velocity
    const mirroredPalmX = 1 - metrics.palmCenter.x
    const palmY = metrics.palmCenter.y
    this.palmHistory.push({ x: mirroredPalmX, y: palmY, t: now })
    while (this.palmHistory.length > 0 && now - this.palmHistory[0].t > 260) {
      this.palmHistory.shift()
    }

    // 3. Classify primary posture with confidence
    const { rawGesture, confidence } = this.classifyPosture(
      metrics,
      isFistLike,
      pinchStartThresh,
      thumbsDownScore,
    )

    // Debounce discrete posture switches (pinch & fist respond fast: 2 frames; others 3 frames)
    const requiredFrames =
      rawGesture === GestureKind.PINCH || rawGesture === GestureKind.CLOSED_FIST
        ? 2
        : 3

    if (rawGesture === this.candidateGesture) {
      this.candidateFrames += 1
    } else {
      this.candidateGesture = rawGesture
      this.candidateFrames = 1
    }

    if (this.candidateFrames >= requiredFrames) {
      if (
        this.stableGesture !== rawGesture &&
        rawGesture === GestureKind.OPEN_PALM
      ) {
        this.openPalmEnteredAt = now
      }
      this.stableGesture = rawGesture
    }

    let finalGesture = this.stableGesture
    let swipeDirection: 'left' | 'right' | null = null
    let openPalmTriggered = false
    let thumbsDownTriggered = false
    let zoomDelta = 0
    const rotationDelta = { x: 0, y: 0, z: 0 }

    // 4. Swipe detection (only when hand is open or flat, not pinching or curled in fist)
    if (
      (finalGesture === GestureKind.OPEN_PALM ||
        finalGesture === GestureKind.HAND_ROTATE) &&
      now >= this.swipeCooldownUntil &&
      this.palmHistory.length >= 4
    ) {
      const oldest = this.palmHistory[0]
      const dt = (now - oldest.t) / 1000
      if (dt >= 0.08) {
        const dx = mirroredPalmX - oldest.x
        const dy = Math.abs(palmY - oldest.y)
        const velocityX = dx / dt
        const minDisp = 0.16 / Math.sqrt(sens)
        const minVel = 0.55 / Math.sqrt(sens)

        if (Math.abs(dx) > minDisp && Math.abs(velocityX) > minVel && dy < 0.14) {
          swipeDirection = dx > 0 ? 'right' : 'left'
          finalGesture =
            swipeDirection === 'right'
              ? GestureKind.SWIPE_RIGHT
              : GestureKind.SWIPE_LEFT
          this.swipeCooldownUntil = now + 850
          this.palmHistory = []
          this.prevPalmOrient = null
        }
      }
    }

    // 5. Open Palm discrete trigger (opens nav panel once per palm hold)
    if (finalGesture === GestureKind.OPEN_PALM) {
      if (
        !this.openPalmAlreadyTriggeredInHold &&
        now >= this.openPalmCooldownUntil &&
        now - this.openPalmEnteredAt >= 120
      ) {
        openPalmTriggered = true
        this.openPalmAlreadyTriggeredInHold = true
        this.openPalmCooldownUntil = now + 1200
      }
    } else if (finalGesture !== GestureKind.HAND_ROTATE) {
      this.openPalmAlreadyTriggeredInHold = false
    }

    if (finalGesture === GestureKind.THUMBS_DOWN) {
      if (this.thumbsDownArmed && now >= this.thumbsDownCooldownUntil) {
        thumbsDownTriggered = true
        this.thumbsDownArmed = false
        this.thumbsDownCooldownUntil = now + 900
      }
    } else {
      this.thumbsDownArmed = true
    }

    const aimLocked =
      this.isPinching ||
      (metrics.pinchDistanceRatio < pinchStartThresh + 0.16 &&
        metrics.fingerExtensions.index > 0.48 &&
        !isFistLike &&
        thumbsDownScore === null &&
        finalGesture !== GestureKind.OPEN_PALM &&
        finalGesture !== GestureKind.TWO_FINGER_ZOOM)

    // 6. Two-finger continuous zoom (Index + Middle extended, Ring + Pinky folded)
    if (finalGesture === GestureKind.TWO_FINGER_ZOOM) {
      const ratio = metrics.twoFingerDistanceRatio
      if (this.prevZoomRatio !== null) {
        const rawDelta = ratio - this.prevZoomRatio
        // Deadzone prevents micro-jitter zoom drift
        if (Math.abs(rawDelta) > 0.008) {
          zoomDelta = clamp(rawDelta * 2.6 * sens, -0.18, 0.18)
        }
      }
      this.prevZoomRatio = ratio
    } else {
      this.prevZoomRatio = null
    }

    // 7. Hand Rotation estimation (active during Open Palm wrist/palm tilt or Pinch-drag)
    if (
      finalGesture === GestureKind.OPEN_PALM ||
      finalGesture === GestureKind.HAND_ROTATE ||
      finalGesture === GestureKind.PINCH
    ) {
      const curOrient = {
        roll: metrics.palmOrientation.roll,
        pitch: metrics.palmOrientation.pitch,
        yaw: metrics.palmOrientation.yaw,
        x: mirroredPalmX,
        y: palmY,
      }

      if (this.prevPalmOrient !== null && !swipeDirection) {
        let dRoll = curOrient.roll - this.prevPalmOrient.roll
        // Unwrap angle across -PI..PI
        if (dRoll > Math.PI) dRoll -= Math.PI * 2
        if (dRoll < -Math.PI) dRoll += Math.PI * 2

        const dX = curOrient.x - this.prevPalmOrient.x
        const dY = curOrient.y - this.prevPalmOrient.y
        const dPitch = curOrient.pitch - this.prevPalmOrient.pitch
        const dYaw = curOrient.yaw - this.prevPalmOrient.yaw

        if (finalGesture === GestureKind.PINCH) {
          // Pinch-grab rotation maps hand XY displacement smoothly to 3D orbit
          if (Math.abs(dX) > 0.002 || Math.abs(dY) > 0.002) {
            rotationDelta.y = clamp(dX * 5.2 * sens, -0.35, 0.35)
            rotationDelta.x = clamp(dY * 4.2 * sens, -0.35, 0.35)
          }
        } else {
          // Open-palm tilt/twist rotation via palm orientation geometry
          const rotMagnitude = Math.abs(dRoll) + Math.abs(dPitch) * 0.6 + Math.abs(dYaw) * 0.6
          if (rotMagnitude > 0.032) {
            finalGesture = GestureKind.HAND_ROTATE
            rotationDelta.z = clamp(-dRoll * 1.45 * sens, -0.25, 0.25)
            rotationDelta.y = clamp((dX * 3.2 + dYaw * 0.85) * sens, -0.28, 0.28)
            rotationDelta.x = clamp((dY * 2.6 + dPitch * 0.85) * sens, -0.28, 0.28)
          }
        }
      }
      this.prevPalmOrient = curOrient
    } else {
      this.prevPalmOrient = null
    }

    return {
      gesture: finalGesture,
      confidence,
      isPinching: this.isPinching,
      pinchJustStarted,
      pinchJustReleased,
      zoomDelta,
      rotationDelta,
      swipeDirection,
      openPalmTriggered,
      thumbsDownTriggered,
      aimLocked,
      metrics,
    }
  }

  private classifyPosture(
    metrics: GestureFrameMetrics,
    isFistLike: boolean,
    pinchThreshold: number,
    thumbsDownScore: number | null,
  ): { rawGesture: GestureKind; confidence: number } {
    const ext = metrics.fingerExtensions

    // Priority 1: Active Pinch (with hysteresis)
    if (this.isPinching) {
      const conf = clamp(1 - metrics.pinchDistanceRatio / (pinchThreshold * 1.6), 0.65, 0.99)
      return { rawGesture: GestureKind.PINCH, confidence: conf }
    }

    // Priority 2: Thumbs down cancels or releases the current interaction
    if (thumbsDownScore !== null) {
      return { rawGesture: GestureKind.THUMBS_DOWN, confidence: thumbsDownScore }
    }

    // Priority 3: Closed Fist (all 4 fingers curled tightly, distinct from pinch)
    if (isFistLike) {
      const avgFold =
        1 - (ext.index + ext.middle + ext.ring + ext.pinky) / 4
      return {
        rawGesture: GestureKind.CLOSED_FIST,
        confidence: clamp(avgFold, 0.65, 0.98),
      }
    }

    // Priority 3: Open Palm (4 fingers clearly extended)
    if (
      ext.index > 0.6 &&
      ext.middle > 0.6 &&
      ext.ring > 0.55 &&
      ext.pinky > 0.5
    ) {
      const avgExt = (ext.thumb + ext.index + ext.middle + ext.ring + ext.pinky) / 5
      return {
        rawGesture: GestureKind.OPEN_PALM,
        confidence: clamp(avgExt, 0.65, 0.99),
      }
    }

    // Priority 4: Two-Finger Zoom (Index + Middle extended, Ring + Pinky folded)
    if (
      ext.index > 0.6 &&
      ext.middle > 0.58 &&
      ext.ring < 0.4 &&
      ext.pinky < 0.4
    ) {
      const score = (ext.index + ext.middle + (1 - ext.ring) + (1 - ext.pinky)) / 4
      return {
        rawGesture: GestureKind.TWO_FINGER_ZOOM,
        confidence: clamp(score, 0.62, 0.97),
      }
    }

    // Priority 5: Index Finger Pointing (Index extended, Middle/Ring/Pinky folded)
    if (
      ext.index > 0.6 &&
      ext.middle < 0.42 &&
      ext.ring < 0.38 &&
      ext.pinky < 0.38
    ) {
      const score =
        (ext.index + (1 - ext.middle) + (1 - ext.ring) + (1 - ext.pinky)) / 4
      return {
        rawGesture: GestureKind.INDEX_POINT,
        confidence: clamp(score, 0.65, 0.98),
      }
    }

    // Fallback: if index is clearly dominant, still allow smooth pointing rather than dropping cursor
    if (ext.index > 0.52 && ext.middle < 0.48 && ext.ring < 0.45) {
      return {
        rawGesture: GestureKind.INDEX_POINT,
        confidence: 0.58,
      }
    }

    return { rawGesture: GestureKind.NONE, confidence: 0.3 }
  }
}
