export interface LandmarkPoint {
  x: number
  y: number
  z: number
}

export const GestureKind = {
  NONE: 'NONE',
  OPEN_PALM: 'OPEN_PALM',
  INDEX_POINT: 'INDEX_POINT',
  PINCH: 'PINCH',
  TWO_FINGER_ZOOM: 'TWO_FINGER_ZOOM',
  SWIPE_LEFT: 'SWIPE_LEFT',
  SWIPE_RIGHT: 'SWIPE_RIGHT',
  HAND_ROTATE: 'HAND_ROTATE',
  CLOSED_FIST: 'CLOSED_FIST',
  THUMBS_DOWN: 'THUMBS_DOWN',
} as const

export type GestureKind = (typeof GestureKind)[keyof typeof GestureKind]

export interface FingerStates {
  thumb: number
  index: number
  middle: number
  ring: number
  pinky: number
}

export interface PalmOrientation {
  /** Roll angle (radians) of the palm across the screen plane */
  roll: number
  /** Pitch estimate (radians) from wrist-to-middle-MCP depth/vertical ratio */
  pitch: number
  /** Yaw estimate (radians) from index-MCP to pinky-MCP depth ratio */
  yaw: number
}

export interface GestureFrameMetrics {
  palmSize: number
  palmCenter: LandmarkPoint
  indexTip: LandmarkPoint
  thumbTip: LandmarkPoint
  middleTip: LandmarkPoint
  pinchDistanceRatio: number
  twoFingerDistanceRatio: number
  fingerExtensions: FingerStates
  palmOrientation: PalmOrientation
}

export interface GestureResult {
  gesture: GestureKind
  confidence: number
  /** Continuous pinch state with hysteresis */
  isPinching: boolean
  /** True only on the frame pinch transitioned from released -> pressed */
  pinchJustStarted: boolean
  /** True only on the frame pinch transitioned from pressed -> released */
  pinchJustReleased: boolean
  /** Continuous delta in finger spread for two-finger zoom (+ = zoom in, - = zoom out) */
  zoomDelta: number
  /** Continuous hand rotation deltas (radians) for 3D object rotation */
  rotationDelta: {
    x: number
    y: number
    z: number
  }
  /** Discrete swipe event if triggered on this frame */
  swipeDirection: 'left' | 'right' | null
  /** Discrete open-palm trigger (debounced, does not repeat while held) */
  openPalmTriggered: boolean
  /** Discrete thumbs-down trigger (debounced, does not repeat while held) */
  thumbsDownTriggered: boolean
  /**
   * True while the thumb is closing on the index tip.
   * The cursor should hold its aim point so the pinch lands on the targeted control.
   */
  aimLocked: boolean
  /** Computed geometric metrics */
  metrics: GestureFrameMetrics | null
}

export interface HandTrackingFrame {
  timestamp: number
  handDetected: boolean
  handedness: 'Left' | 'Right' | 'Unknown'
  handednessScore: number
  rawLandmarks: LandmarkPoint[]
  smoothedLandmarks: LandmarkPoint[]
  worldLandmarks: LandmarkPoint[]
}

export interface CalibrationProfile {
  /** Normalized center X (0..1) of comfortable hand zone in mirrored view */
  centerX: number
  /** Normalized center Y (0..1) of comfortable hand zone */
  centerY: number
  /** Active width span (fraction of frame, e.g. 0.62) mapped to full screen */
  spanX: number
  /** Active height span (fraction of frame, e.g. 0.58) mapped to full screen */
  spanY: number
  /** Baseline palm size observed during calibration */
  baselinePalmSize: number
  calibratedAt: number | null
}

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'not-found'
  | 'error'
  | 'off'

export type TrackingStatus =
  | 'idle'
  | 'loading-wasm'
  | 'loading-model'
  | 'ready'
  | 'tracking'
  | 'no-hand'
  | 'error'
