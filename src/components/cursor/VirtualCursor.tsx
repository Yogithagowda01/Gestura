import { useEffect, useRef } from 'react'
import { interactionManager } from '../../interaction/interactionManager'
import { useSettingsStore } from '../../store/settingsStore'

export function VirtualCursor() {
  const mouseFallbackMode = useSettingsStore((s) => s.mouseFallbackMode)
  const containerRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (mouseFallbackMode && containerRef.current) {
      containerRef.current.style.opacity = '0'
    }

    const unsubscribe = interactionManager.subscribeCursor((state) => {
      const el = containerRef.current
      const ring = ringRef.current
      const dot = dotRef.current
      const label = labelRef.current
      if (!el || !ring || !dot || !label) return

      if (!state.visible || mouseFallbackMode) {
        el.style.opacity = '0'
        return
      }

      el.style.opacity = '1'
      el.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`

      if (state.mood === 'paused') {
        ring.style.borderColor = 'rgba(251, 191, 36, 0.95)'
        ring.style.transform = 'translate(-50%, -50%) scale(0.9)'
        ring.style.boxShadow = '0 0 18px rgba(251, 191, 36, 0.55)'
        dot.style.backgroundColor = '#fbbf24'
      } else if (state.mood === 'cancel') {
        ring.style.borderColor = 'rgba(251, 113, 133, 0.95)'
        ring.style.transform = 'translate(-50%, -50%) scale(0.8)'
        ring.style.boxShadow = '0 0 22px rgba(251, 113, 133, 0.7)'
        dot.style.backgroundColor = '#fb7185'
      } else if (state.mood === 'pinch') {
        ring.style.borderColor = 'rgba(52, 211, 153, 0.98)'
        ring.style.transform = 'translate(-50%, -50%) scale(0.62)'
        ring.style.boxShadow = '0 0 26px rgba(52, 211, 153, 0.8)'
        dot.style.backgroundColor = '#34d399'
      } else if (state.mood === 'target') {
        ring.style.borderColor = 'rgba(165, 243, 252, 1)'
        ring.style.transform = 'translate(-50%, -50%) scale(1.28)'
        ring.style.boxShadow = '0 0 26px rgba(34, 211, 238, 0.85)'
        dot.style.backgroundColor = '#ecfeff'
      } else {
        ring.style.borderColor = 'rgba(34, 211, 238, 0.85)'
        ring.style.transform = 'translate(-50%, -50%) scale(1)'
        ring.style.boxShadow = '0 0 14px rgba(34, 211, 238, 0.45)'
        dot.style.backgroundColor = '#22d3ee'
      }

      if (state.mood === 'paused') {
        label.textContent = 'PAUSED'
        label.style.opacity = '1'
      } else if (state.mood === 'cancel') {
        label.textContent = 'CANCEL'
        label.style.opacity = '1'
      } else if (state.hoverLabel) {
        label.textContent = state.mood === 'pinch' ? `SELECTED · ${state.hoverLabel}` : `TARGET · ${state.hoverLabel}`
        label.style.opacity = '1'
      } else if (state.mood === 'pinch') {
        label.textContent = 'GRAB 3D'
        label.style.opacity = '1'
      } else {
        label.style.opacity = '0'
      }
    })

    return unsubscribe
  }, [mouseFallbackMode])

  return (
    <div
      ref={containerRef}
      data-holo-cursor-ignore="true"
      className="pointer-events-none fixed top-0 left-0 z-50 opacity-0 transition-opacity duration-150"
      style={{ willChange: 'transform' }}
    >
      {/* Outer holographic reticle */}
      <div
        ref={ringRef}
        className="h-9 w-9 rounded-full border-2 border-cyan-400/85 transition-transform duration-100 ease-out"
        style={{
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div className="absolute inset-1 rounded-full border border-cyan-300/35" />
      </div>

      {/* Precision center dot */}
      <div
        ref={dotRef}
        className="absolute top-0 left-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]"
      />

      {/* Contextual hover / state tag */}
      <div
        ref={labelRef}
        className="font-mono-hud absolute top-6 left-4 whitespace-nowrap rounded border border-cyan-400/40 bg-slate-950/85 px-2 py-0.5 text-[10px] tracking-wider text-cyan-200 uppercase opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-150"
      />
    </div>
  )
}
