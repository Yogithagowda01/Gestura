import { useInteractionStore, HOLO_OBJECTS } from '../store/interactionStore'
import { clamp } from '../utils/smoothing'
import { GestureKind } from '../vision/gestureTypes'
import type { GestureResult } from '../vision/gestureTypes'

export interface LiveTransformBuffer {
  rotationDeltaX: number
  rotationDeltaY: number
  rotationDeltaZ: number
  zoomDelta: number
  lastSyncAt: number
}

export function applyGestureActions(
  result: GestureResult,
  buffer: LiveTransformBuffer,
  isGrabbing3D: boolean,
): void {
  const store = useInteractionStore.getState()

  // Closed Fist pauses/cancels active manipulation
  if (result.gesture === GestureKind.CLOSED_FIST) {
    if (!store.isPausedByFist) {
      store.setTrackingTelemetry({ isPausedByFist: true })
      store.setIsGrabbing3D(false)
      store.pushToast('Interaction paused (Closed Fist)')
    }
    return
  } else if (store.isPausedByFist) {
    store.setTrackingTelemetry({ isPausedByFist: false })
  }

  // Open Palm: open main navigation panel if closed (never repeatedly re-triggers)
  if (result.openPalmTriggered) {
    if (!store.leftNavOpen) {
      store.setLeftNavOpen(true)
      store.pushToast('Navigation panel opened (Open Palm)')
    }
  }

  // Swipe: cycle through 3D objects or workspace views
  if (result.swipeDirection) {
    const dir = result.swipeDirection === 'right' ? 1 : -1
    store.cycleObject(dir)
    const nextId = useInteractionStore.getState().selectedObjectId
    store.pushToast(`Switched target: ${HOLO_OBJECTS[nextId].name}`)
  }

  // Continuous Zoom (Two-Finger Zoom)
  if (result.gesture === GestureKind.TWO_FINGER_ZOOM && Math.abs(result.zoomDelta) > 0) {
    buffer.zoomDelta += result.zoomDelta
  }

  // Continuous Rotation (Hand Rotation via palm orientation OR Pinch-grab over 3D viewport)
  const shouldRotate =
    result.gesture === GestureKind.HAND_ROTATE ||
    (result.gesture === GestureKind.PINCH && isGrabbing3D)

  if (shouldRotate) {
    buffer.rotationDeltaX += result.rotationDelta.x
    buffer.rotationDeltaY += result.rotationDelta.y
    buffer.rotationDeltaZ += result.rotationDelta.z
  }

  // Periodically flush accumulated live buffer into Zustand store (~12Hz) so inspector readouts stay live
  // while 3D ObjectManager consumes deltas at full 60fps
  const now = performance.now()
  if (
    now - buffer.lastSyncAt > 85 &&
    (Math.abs(buffer.rotationDeltaX) > 0.0001 ||
      Math.abs(buffer.rotationDeltaY) > 0.0001 ||
      Math.abs(buffer.rotationDeltaZ) > 0.0001 ||
      Math.abs(buffer.zoomDelta) > 0.0001)
  ) {
    const dx = buffer.rotationDeltaX
    const dy = buffer.rotationDeltaY
    const dz = buffer.rotationDeltaZ
    const dzoom = buffer.zoomDelta

    buffer.rotationDeltaX = 0
    buffer.rotationDeltaY = 0
    buffer.rotationDeltaZ = 0
    buffer.zoomDelta = 0
    buffer.lastSyncAt = now

    store.updateSelectedTransform((prev) => ({
      rotation: [prev.rotation[0] + dx, prev.rotation[1] + dy, prev.rotation[2] + dz],
      zoom: clamp(prev.zoom + dzoom, 0.45, 2.4),
    }))
  }
}
