import { mapWebcamToScreen } from '../utils/coordinates'
import { clamp, lerp } from '../utils/smoothing'
import type { CalibrationProfile, LandmarkPoint } from '../vision/gestureTypes'

export interface CursorVisualState {
  visible: boolean
  x: number
  y: number
  isPinching: boolean
  isHoveringUI: boolean
  hoverLabel: string | null
  gesturePaused: boolean
}

export class CursorController {
  private currentX = typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640
  private currentY = typeof window !== 'undefined' ? window.innerHeight * 0.5 : 360
  private hasPosition = false
  private hoveredEl: HTMLElement | null = null
  private pressedEl: HTMLElement | null = null
  private activeSliderEl: HTMLInputElement | null = null

  reset(): void {
    this.clearHover()
    this.clearPressed()
    this.hasPosition = false
    this.activeSliderEl = null
  }

  updateFromLandmark(
    indexTip: LandmarkPoint | null,
    calibration: CalibrationProfile,
    pointerSensitivity: number,
    smoothing: number,
    isPinching: boolean,
    gesturePaused: boolean,
  ): CursorVisualState {
    if (!indexTip || typeof window === 'undefined') {
      this.clearHover()
      this.clearPressed()
      return {
        visible: false,
        x: this.currentX,
        y: this.currentY,
        isPinching: false,
        isHoveringUI: false,
        hoverLabel: null,
        gesturePaused,
      }
    }

    const mapped = mapWebcamToScreen(
      indexTip,
      window.innerWidth,
      window.innerHeight,
      calibration,
      pointerSensitivity,
    )

    if (!this.hasPosition) {
      this.currentX = mapped.x
      this.currentY = mapped.y
      this.hasPosition = true
    } else {
      // Convert smoothing (0.1..0.9) into lerp alpha (higher smoothing -> smaller alpha)
      const alpha = clamp(1 - smoothing * 0.78, 0.14, 0.92)
      this.currentX = lerp(this.currentX, mapped.x, alpha)
      this.currentY = lerp(this.currentY, mapped.y, alpha)
    }

    // If dragging a range slider with pinch, continuously scrub value
    if (isPinching && this.activeSliderEl && !gesturePaused) {
      this.scrubSlider(this.activeSliderEl, this.currentX)
    }

    const target = this.findInteractiveTarget(this.currentX, this.currentY)
    this.setHoveredElement(target)

    const hoverLabel = target?.dataset.holoLabel ?? null

    return {
      visible: true,
      x: this.currentX,
      y: this.currentY,
      isPinching,
      isHoveringUI: target !== null,
      hoverLabel,
      gesturePaused,
    }
  }

  /**
   * Called on pinch start. Returns true if a UI element absorbed the pinch,
   * false if the pinch occurred over the 3D workspace.
   */
  handlePinchStart(): { hitUI: boolean; label: string | null } {
    const target = this.findInteractiveTarget(this.currentX, this.currentY)
    if (!target) {
      return { hitUI: false, label: null }
    }

    this.setPressedElement(target)
    if (target instanceof HTMLInputElement && target.type === 'range') {
      this.activeSliderEl = target
      this.scrubSlider(target, this.currentX)
      return { hitUI: true, label: target.dataset.holoLabel ?? 'Slider' }
    }

    target.click()
    return { hitUI: true, label: target.dataset.holoLabel ?? target.textContent?.trim() ?? 'Control' }
  }

  handlePinchRelease(): void {
    this.clearPressed()
    this.activeSliderEl = null
  }

  private findInteractiveTarget(x: number, y: number): HTMLElement | null {
    if (typeof document === 'undefined') return null
    const elements = document.elementsFromPoint(x, y)
    for (const el of elements) {
      if (!(el instanceof HTMLElement)) continue
      if (el.dataset.holoCursorIgnore === 'true') continue
      const interactive = el.closest<HTMLElement>('[data-holo-interactive="true"]')
      if (interactive && !interactive.hasAttribute('disabled')) {
        return interactive
      }
    }
    return null
  }

  private setHoveredElement(next: HTMLElement | null): void {
    if (this.hoveredEl === next) return
    this.clearHover()
    if (next) {
      next.setAttribute('data-holo-hover', 'true')
      this.hoveredEl = next
    }
  }

  private clearHover(): void {
    if (this.hoveredEl) {
      this.hoveredEl.removeAttribute('data-holo-hover')
      this.hoveredEl = null
    }
  }

  private setPressedElement(el: HTMLElement | null): void {
    this.clearPressed()
    if (el) {
      el.setAttribute('data-holo-pressed', 'true')
      this.pressedEl = el
    }
  }

  private clearPressed(): void {
    if (this.pressedEl) {
      this.pressedEl.removeAttribute('data-holo-pressed')
      this.pressedEl = null
    }
  }

  private scrubSlider(input: HTMLInputElement, clientX: number): void {
    const rect = input.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
    const min = Number(input.min || 0)
    const max = Number(input.max || 100)
    const step = Number(input.step || 0.01)
    const rawVal = min + ratio * (max - min)
    const stepped = Math.round(rawVal / step) * step
    const valueStr = String(clamp(stepped, min, max))

    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set
    nativeSetter?.call(input, valueStr)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
