import { clamp } from '../utils/smoothing'
import type {
  FingerStates,
  GestureFrameMetrics,
  LandmarkPoint,
  PalmOrientation,
} from './gestureTypes'

export const LANDMARK = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
} as const

export function distance2D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function distance3D(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

export function computePalmSize(landmarks: LandmarkPoint[]): number {
  const wrist = landmarks[LANDMARK.WRIST]
  const middleMcp = landmarks[LANDMARK.MIDDLE_MCP]
  const indexMcp = landmarks[LANDMARK.INDEX_MCP]
  const pinkyMcp = landmarks[LANDMARK.PINKY_MCP]
  const vertical = distance2D(wrist, middleMcp)
  const width = distance2D(indexMcp, pinkyMcp)
  return Math.max(0.02, vertical * 0.7 + width * 0.45)
}

export function computePalmCenter(landmarks: LandmarkPoint[]): LandmarkPoint {
  const indices = [
    LANDMARK.WRIST,
    LANDMARK.INDEX_MCP,
    LANDMARK.MIDDLE_MCP,
    LANDMARK.RING_MCP,
    LANDMARK.PINKY_MCP,
  ]
  let x = 0
  let y = 0
  let z = 0
  for (const idx of indices) {
    x += landmarks[idx].x
    y += landmarks[idx].y
    z += landmarks[idx].z
  }
  const count = indices.length
  return { x: x / count, y: y / count, z: z / count }
}

function computeFingerExtension(
  landmarks: LandmarkPoint[],
  mcpIdx: number,
  pipIdx: number,
  dipIdx: number,
  tipIdx: number,
  palmSize: number,
): number {
  const wrist = landmarks[LANDMARK.WRIST]
  const mcp = landmarks[mcpIdx]
  const pip = landmarks[pipIdx]
  const dip = landmarks[dipIdx]
  const tip = landmarks[tipIdx]

  const wristToTip = distance2D(wrist, tip)
  const wristToPip = distance2D(wrist, pip)
  const wristRatio = wristToTip / Math.max(0.015, wristToPip)

  const mcpToTip = distance2D(mcp, tip)
  const segSum =
    distance2D(mcp, pip) + distance2D(pip, dip) + distance2D(dip, tip)
  const straightness = mcpToTip / Math.max(0.015, segSum)

  const reachNorm = mcpToTip / palmSize

  // Combine wrist outward reach, straightness, and normalized length
  const rawScore =
    (wristRatio - 0.85) * 0.85 +
    (straightness - 0.55) * 0.9 +
    (reachNorm - 0.35) * 0.55

  return clamp(rawScore, 0, 1)
}

function computeThumbExtension(
  landmarks: LandmarkPoint[],
  palmSize: number,
): number {
  const thumbTip = landmarks[LANDMARK.THUMB_TIP]
  const thumbIp = landmarks[LANDMARK.THUMB_IP]
  const thumbMcp = landmarks[LANDMARK.THUMB_MCP]
  const indexMcp = landmarks[LANDMARK.INDEX_MCP]
  const pinkyMcp = landmarks[LANDMARK.PINKY_MCP]

  const acrossPalm = distance2D(thumbTip, pinkyMcp) / palmSize
  const awayFromIndexMcp = distance2D(thumbTip, indexMcp) / palmSize
  const straightness =
    distance2D(thumbMcp, thumbTip) /
    Math.max(0.015, distance2D(thumbMcp, thumbIp) + distance2D(thumbIp, thumbTip))

  const score =
    (acrossPalm - 0.65) * 0.8 +
    (awayFromIndexMcp - 0.32) * 0.9 +
    (straightness - 0.65) * 0.7

  return clamp(score, 0, 1)
}

export function computeFingerExtensions(
  landmarks: LandmarkPoint[],
  palmSize: number,
): FingerStates {
  return {
    thumb: computeThumbExtension(landmarks, palmSize),
    index: computeFingerExtension(
      landmarks,
      LANDMARK.INDEX_MCP,
      LANDMARK.INDEX_PIP,
      LANDMARK.INDEX_DIP,
      LANDMARK.INDEX_TIP,
      palmSize,
    ),
    middle: computeFingerExtension(
      landmarks,
      LANDMARK.MIDDLE_MCP,
      LANDMARK.MIDDLE_PIP,
      LANDMARK.MIDDLE_DIP,
      LANDMARK.MIDDLE_TIP,
      palmSize,
    ),
    ring: computeFingerExtension(
      landmarks,
      LANDMARK.RING_MCP,
      LANDMARK.RING_PIP,
      LANDMARK.RING_DIP,
      LANDMARK.RING_TIP,
      palmSize,
    ),
    pinky: computeFingerExtension(
      landmarks,
      LANDMARK.PINKY_MCP,
      LANDMARK.PINKY_PIP,
      LANDMARK.PINKY_DIP,
      LANDMARK.PINKY_TIP,
      palmSize,
    ),
  }
}

export function computePalmOrientation(
  landmarks: LandmarkPoint[],
  palmSize: number,
): PalmOrientation {
  const wrist = landmarks[LANDMARK.WRIST]
  const indexMcp = landmarks[LANDMARK.INDEX_MCP]
  const middleMcp = landmarks[LANDMARK.MIDDLE_MCP]
  const pinkyMcp = landmarks[LANDMARK.PINKY_MCP]

  // Mirror X for natural orientation aligned with mirrored preview
  const roll = Math.atan2(
    pinkyMcp.y - indexMcp.y,
    (1 - pinkyMcp.x) - (1 - indexMcp.x),
  )

  // Z-tilt pitch & yaw normalized by palm size
  const pitch = clamp((middleMcp.z - wrist.z) / Math.max(0.05, palmSize), -1.5, 1.5)
  const yaw = clamp((pinkyMcp.z - indexMcp.z) / Math.max(0.05, palmSize), -1.5, 1.5)

  return { roll, pitch, yaw }
}

/**
 * Thumbs-down: four fingers curled, thumb extended and pointing below the palm.
 * Returns a confidence score, or null when the posture does not match.
 */
export function thumbsDownConfidence(
  landmarks: LandmarkPoint[],
  metrics: GestureFrameMetrics,
): number | null {
  const ext = metrics.fingerExtensions
  const fingersCurled =
    ext.index < 0.42 &&
    ext.middle < 0.4 &&
    ext.ring < 0.4 &&
    ext.pinky < 0.4
  if (!fingersCurled || ext.thumb < 0.4) return null

  const thumbTip = landmarks[LANDMARK.THUMB_TIP]
  const thumbIp = landmarks[LANDMARK.THUMB_IP]
  const thumbMcp = landmarks[LANDMARK.THUMB_MCP]
  const wrist = landmarks[LANDMARK.WRIST]
  const indexTip = landmarks[LANDMARK.INDEX_TIP]
  const middleTip = landmarks[LANDMARK.MIDDLE_TIP]

  const tipBelowKnuckles = thumbTip.y > thumbMcp.y + 0.012 && thumbTip.y > thumbIp.y + 0.006
  const tipBelowPalm = thumbTip.y > metrics.palmCenter.y + metrics.palmSize * 0.02
  const tipNotAboveWrist = thumbTip.y > wrist.y - metrics.palmSize * 0.2
  const clearOfFist =
    distance2D(thumbTip, indexTip) / metrics.palmSize > 0.5 &&
    distance2D(thumbTip, middleTip) / metrics.palmSize > 0.48

  if (!tipBelowKnuckles || !tipBelowPalm || !tipNotAboveWrist || !clearOfFist) {
    return null
  }

  const drop = (thumbTip.y - metrics.palmCenter.y) / metrics.palmSize
  return clamp(0.68 + drop * 0.45 + ext.thumb * 0.15, 0.68, 0.97)
}

export function computeFrameMetrics(
  landmarks: LandmarkPoint[],
): GestureFrameMetrics | null {
  if (landmarks.length < 21) return null

  const palmSize = computePalmSize(landmarks)
  const palmCenter = computePalmCenter(landmarks)
  const indexTip = landmarks[LANDMARK.INDEX_TIP]
  const thumbTip = landmarks[LANDMARK.THUMB_TIP]
  const middleTip = landmarks[LANDMARK.MIDDLE_TIP]

  const pinchDistanceRatio = distance2D(thumbTip, indexTip) / palmSize
  const twoFingerDistanceRatio = distance2D(indexTip, middleTip) / palmSize
  const fingerExtensions = computeFingerExtensions(landmarks, palmSize)
  const palmOrientation = computePalmOrientation(landmarks, palmSize)

  return {
    palmSize,
    palmCenter,
    indexTip,
    thumbTip,
    middleTip,
    pinchDistanceRatio,
    twoFingerDistanceRatio,
    fingerExtensions,
    palmOrientation,
  }
}
