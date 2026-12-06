import { mapWebcamToScreen } from '../utils/coordinates'
import { clamp, lerp } from '../utils/smoothing'
import type { CalibrationProfile, LandmarkPoint } from '../vision/gestureTypes'

export type CursorMood = 'idle' | 'target' | 'pinch' | 'paused' | 'cancel'

export interface CursorVisualState {
  visible: boolean
  x: number
  y: number
  isPinching: boolean
  isHoveringUI: boolean
  hoverLabel: string | null
  gesturePaused: boolean
  mood: CursorMood
}

interface HitResult {
  interactive: HTMLElement | null
  blocked: boolean
}

const UI_ACTIVATE_COOLDOWN_MS = 320
const PIN_BREAK_PX = 76

/**
 * Maps the index fingertip to a screen cursor and routes pinches to whatever
 * control sits under that cursor: buttons, tabs, toggles, menus, and sliders.
 * A short-lived pin keeps the cursor on the option a swipe just selected until
 * the hand deliberately moves away.
 */
export class CursorController {
  private currentX = typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640
  private currentY = typeof window !== 'undefined' ? window.innerHeight * 0.5 : 360
  private hasPosition = false
  private hoveredEl: HTMLElement | null = null
  private pressedEl: HTMLElement | null = null
  private focusedEl: HTMLElement | null = null
  private activeSliderEl: HTMLInputElement | null = null
  private lastUiActivateAt = 0

  private pinActive = false
  private pinNeedsAnchor = false
  private pinAnchorX = 0
  private pinAnchorY = 0
  private pinnedEl: HTMLElement | null = null

  reset(): void {
    this.clearHover()
    this.clearPressed()
    this.clearFocus()
    this.hasPosition = false
    this.activeSliderEl = null
    this.pinActive = false
    this.pinNeedsAnchor = false
    this.pinnedEl = null
  }

  releaseInteraction(): void {
    this.clearPressed()
    this.clearFocus()
    this.activeSliderEl = null
    this.pinActive = false
    this.pinNeedsAnchor = false
    this.pinnedEl = null
  }

  isScrubbingSlider(): boolean {
    return this.activeSliderEl !== null
  }

  getHoveredElement(): HTMLElement | null {
    return this.hoveredEl
  }

  /**
   * Park the cursor on a control so the reticle shows the swipe target.
   * The pin releases once the hand moves farther than the break distance.
   */
  pinToElement(el: HTMLElement, activate: boolean): void {
    if (!el.isConnected) return
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const rect = el.getBoundingClientRect()
    this.currentX = rect.left + rect.width / 2
    this.currentY = rect.top + rect.height / 2
    this.hasPosition = true
    this.pinActive = true
    this.pinNeedsAnchor = true
    this.pinnedEl = el
    this.setHoveredElement(el)
    this.focusElement(el)
    this.flash(el)
    if (activate) this.activateElement(el)
  }

  /**
   * Move along the swipe group under the cursor.
   * `data-holo-swipe-mode="apply"` activates the next option immediately.
   * Otherwise the cursor lands on it and a pinch confirms.
   */
  cycleSwipeGroup(direction: 1 | -1): { absorbed: boolean; label: string | null } {
    const current = this.hoveredEl
    const group = current?.dataset.holoSwipeGroup
    if (!current || !group) return { absorbed: false, label: null }

    const items = Array.from(
      document.querySelectorAll<HTMLElement>(
        `[data-holo-swipe-group="${CSS.escape(group)}"]`,
      ),
    ).filter(
      (el) =>
        el.dataset.holoInteractive === 'true' &&
        !el.hasAttribute('disabled') &&
        el.getClientRects().length > 0,
    )

    if (items.length < 2) return { absorbed: false, label: null }
    const idx = Math.max(0, items.indexOf(current))
    const next = items[(idx + direction + items.length) % items.length]
    const activate = (next.dataset.holoSwipeMode ?? current.dataset.holoSwipeMode) === 'apply'
    this.pinToElement(next, activate)
    return {
      absorbed: true,
      label: (next.dataset.holoLabel ?? next.textContent?.trim()) || null,
    }
  }

  nudgeSlider(input: HTMLInputElement, direction: 1 | -1): void {
    const min = Number(input.min || 0)
    const max = Number(input.max || 100)
    const step = Number(input.step || 0.01)
    const span = Math.max(step, (max - min) * 0.08)
    const raw = Number(input.value) + direction * span
    const stepped = Math.round(raw / step) * step
    this.writeInputValue(input, String(clamp(stepped, min, max)))
    this.flash(input)
  }

  flashQuery(selector: string): void {
    const el = document.querySelector(selector)
    if (el instanceof HTMLElement) this.flash(el)
  }

  updateFromLandmark(
    indexTip: LandmarkPoint | null,
    calibration: CalibrationProfile,
    pointerSensitivity: number,
    smoothing: number,
    isPinching: boolean,
    gesturePaused: boolean,
    allowMove: boolean,
    canceling: boolean,
  ): CursorVisualState {
    if (!indexTip || typeof window === 'undefined') {
      this.clearHover()
      this.clearPressed()
      this.clearFocus()
      this.activeSliderEl = null
      this.pinActive = false
      this.pinnedEl = null
      return {
        visible: false,
        x: this.currentX,
        y: this.currentY,
        isPinching: false,
        isHoveringUI: false,
        hoverLabel: null,
        gesturePaused,
        mood: 'idle',
      }
    }

    const mapped = mapWebcamToScreen(
      indexTip,
      window.innerWidth,
      window.innerHeight,
      calibration,
      pointerSensitivity,
    )

    if (this.pinActive) {
      if (this.pinNeedsAnchor) {
        this.pinAnchorX = mapped.x
        this.pinAnchorY = mapped.y
        this.pinNeedsAnchor = false
      } else {
        const drift = Math.hypot(mapped.x - this.pinAnchorX, mapped.y - this.pinAnchorY)
        if (drift > PIN_BREAK_PX || !this.pinnedEl?.isConnected) {
          this.pinActive = false
          this.pinnedEl = null
        }
      }
    }
    if (!this.pinActive) this.clearFocus()

    const followHand = allowMove && !this.pinActive
    if (!this.hasPosition) {
      this.currentX = mapped.x
      this.currentY = mapped.y
      this.hasPosition = true
    } else if (followHand) {
      const alpha = clamp(1 - smoothing * 0.78, 0.14, 0.92)
      this.currentX = lerp(this.currentX, mapped.x, alpha)
      this.currentY = lerp(this.currentY, mapped.y, alpha)
    }

    if (isPinching && this.activeSliderEl && !gesturePaused && !canceling) {
      this.scrubSlider(this.activeSliderEl, this.currentX)
    }

    const hit = this.findHit(this.currentX, this.currentY)
    const target =
      this.pinActive && this.pinnedEl?.isConnected ? this.pinnedEl : hit.interactive
    this.setHoveredElement(target)
    if (this.pinActive && target) this.focusElement(target)

    const hoverLabel = target?.dataset.holoLabel ?? null
    let mood: CursorMood = 'idle'
    if (gesturePaused) mood = 'paused'
    else if (canceling) mood = 'cancel'
    else if (isPinching) mood = 'pinch'
    else if (target) mood = 'target'

    return {
      visible: true,
      x: this.currentX,
      y: this.currentY,
      isPinching,
      isHoveringUI: target !== null,
      hoverLabel,
      gesturePaused,
      mood,
    }
  }

  /**
   * Called on pinch start. UI under the cursor absorbs the pinch so the
   * 3D scene is grabbed only when the cursor is over empty workspace.
   */
  handlePinchStart(): { hitUI: boolean; label: string | null } {
    const hit = this.findHit(this.currentX, this.currentY)
    const target =
      this.pinActive && this.pinnedEl?.isConnected ? this.pinnedEl : hit.interactive

    if (!target) {
      return { hitUI: hit.blocked, label: null }
    }

    const now = performance.now()
    if (now - this.lastUiActivateAt < UI_ACTIVATE_COOLDOWN_MS) {
      return { hitUI: true, label: target.dataset.holoLabel ?? null }
    }

    this.setPressedElement(target)
    this.focusElement(target)

    if (target instanceof HTMLInputElement && target.type === 'range') {
      this.activeSliderEl = target
      this.scrubSlider(target, this.currentX)
      this.lastUiActivateAt = now
      return { hitUI: true, label: target.dataset.holoLabel ?? 'Slider' }
    }

    if (target instanceof HTMLSelectElement) {
      const next = (target.selectedIndex + 1) % Math.max(1, target.options.length)
      target.selectedIndex = next
      target.dispatchEvent(new Event('change', { bubbles: true }))
      this.flash(target)
      this.lastUiActivateAt = now
      return { hitUI: true, label: target.dataset.holoLabel ?? target.options[next]?.text ?? 'Menu' }
    }

    this.activateElement(target)
    this.lastUiActivateAt = now
    return {
      hitUI: true,
      label: (target.dataset.holoLabel ?? target.textContent?.trim()) || 'Control',
    }
  }

  handlePinchRelease(): void {
    this.clearPressed()
    this.clearFocus()
    this.activeSliderEl = null
  }

  private activateElement(target: HTMLElement): void {
    this.flash(target)
    target.click()
  }

  private findHit(x: number, y: number): HitResult {
    if (typeof document === 'undefined') return { interactive: null, blocked: false }
    const elements = document.elementsFromPoint(x, y)
    for (const node of elements) {
      if (!(node instanceof HTMLElement)) continue
      if (node.dataset.holoCursorIgnore === 'true') continue

      const interactive = node.closest<HTMLElement>('[data-holo-interactive="true"]')
      if (interactive && !interactive.hasAttribute('disabled') && interactive.getAttribute('aria-disabled') !== 'true') {
        return { interactive, blocked: false }
      }

      if (node.dataset.holoBlock === 'true' || node.closest('[data-holo-block="true"]')) {
        return { interactive: null, blocked: true }
      }
    }
    return { interactive: null, blocked: false }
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

  private focusElement(el: HTMLElement): void {
    if (this.focusedEl && this.focusedEl !== el) {
      this.focusedEl.removeAttribute('data-holo-focus')
    }
    el.setAttribute('data-holo-focus', 'true')
    this.focusedEl = el
  }

  private clearFocus(): void {
    if (this.focusedEl) {
      this.focusedEl.removeAttribute('data-holo-focus')
      this.focusedEl = null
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

  private flash(el: HTMLElement): void {
    el.setAttribute('data-holo-selected-flash', 'true')
    window.setTimeout(() => {
      el.removeAttribute('data-holo-selected-flash')
    }, 380)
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
    this.writeInputValue(input, String(clamp(stepped, min, max)))
  }

  private writeInputValue(input: HTMLInputElement, value: string): void {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set
    nativeSetter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
