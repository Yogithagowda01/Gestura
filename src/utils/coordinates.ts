import type { CalibrationProfile, LandmarkPoint } from '../vision/gestureTypes'
import { clamp } from './smoothing'

export interface ScreenPoint {
  x: number
  y: number
  /** Normalized 0..1 across viewport */
  normX: number
  normY: number
}

/**
 * Maps a normalized MediaPipe webcam coordinate (0..1, origin top-left of raw camera)
 * into mirrored viewport pixel coordinates, applying calibration bounds and pointer sensitivity.
 */
export function mapWebcamToScreen(
  point: LandmarkPoint,
  viewportWidth: number,
  viewportHeight: number,
  calibration: CalibrationProfile,
  pointerSensitivity: number,
): ScreenPoint {
  // Mirror horizontally so moving hand right moves cursor right
  const mirroredX = 1 - point.x
  const rawY = point.y

  // Scale around calibrated comfortable zone
  const effectiveSpanX = Math.max(0.25, calibration.spanX / Math.max(0.4, pointerSensitivity))
  const effectiveSpanY = Math.max(0.25, calibration.spanY / Math.max(0.4, pointerSensitivity))

  const normX = clamp(
    0.5 + (mirroredX - calibration.centerX) / effectiveSpanX,
    0.01,
    0.99,
  )
  const normY = clamp(
    0.5 + (rawY - calibration.centerY) / effectiveSpanY,
    0.01,
    0.99,
  )

  return {
    x: normX * viewportWidth,
    y: normY * viewportHeight,
    normX,
    normY,
  }
}
