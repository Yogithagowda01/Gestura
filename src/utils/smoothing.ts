import type { LandmarkPoint } from '../vision/gestureTypes'

/**
 * Adaptive exponential smoothing filter (velocity-aware, similar in spirit to One-Euro).
 * Reduces stationary micro-jitter while keeping fast hand motion responsive.
 */
export class AdaptivePointFilter {
  private prevX: number | null = null
  private prevY: number | null = null
  private prevZ: number | null = null

  reset(): void {
    this.prevX = null
    this.prevY = null
    this.prevZ = null
  }

  filter(
    point: LandmarkPoint,
    baseSmoothing: number,
  ): LandmarkPoint {
    // baseSmoothing in [0..0.95]: higher = smoother / heavier damping
    const clamped = Math.min(0.92, Math.max(0.05, baseSmoothing))

    if (this.prevX === null || this.prevY === null || this.prevZ === null) {
      this.prevX = point.x
      this.prevY = point.y
      this.prevZ = point.z
      return { ...point }
    }

    const dx = point.x - this.prevX
    const dy = point.y - this.prevY
    const speed = Math.hypot(dx, dy)

    // Reduce damping automatically during faster motion to avoid sluggish lag
    const dynamicAlpha = Math.min(
      0.92,
      Math.max(0.18, 1 - clamped + speed * 4.5),
    )

    const nextX = this.prevX + dynamicAlpha * dx
    const nextY = this.prevY + dynamicAlpha * dy
    const nextZ = this.prevZ + dynamicAlpha * (point.z - this.prevZ)

    this.prevX = nextX
    this.prevY = nextY
    this.prevZ = nextZ

    return { x: nextX, y: nextY, z: nextZ }
  }
}

export class LandmarkSmoother {
  private filters: AdaptivePointFilter[] = []

  reset(): void {
    for (const f of this.filters) {
      f.reset()
    }
  }

  smooth(landmarks: LandmarkPoint[], smoothingFactor: number): LandmarkPoint[] {
    if (this.filters.length !== landmarks.length) {
      this.filters = landmarks.map(() => new AdaptivePointFilter())
    }
    return landmarks.map((pt, idx) => this.filters[idx].filter(pt, smoothingFactor))
  }
}

export function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * Math.min(1, Math.max(0, alpha))
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
