import { BookOpen, CheckCircle2 } from 'lucide-react'
import { useInteractionStore } from '../../store/interactionStore'
import { GestureKind } from '../../vision/gestureTypes'
import { HoloPanel } from '../holographic/HoloPanel'

const GESTURE_CARDS: Array<{
  kind: GestureKind
  matchKinds?: GestureKind[]
  name: string
  posture: string
  action: string
}> = [
  {
    kind: GestureKind.OPEN_PALM,
    name: '1. Open Palm',
    posture: 'Extend all fingers openly facing camera.',
    action: 'Opens the main navigation panel (no repeat triggers while held).',
  },
  {
    kind: GestureKind.INDEX_POINT,
    name: '2. Index Finger Pointing',
    posture: 'Extend index finger; keep middle, ring, and pinky folded.',
    action: 'Drives the glowing holographic virtual cursor across UI elements.',
  },
  {
    kind: GestureKind.PINCH,
    name: '3. Pinch Selection / Grab',
    posture: 'Bring thumb tip and index fingertip close together.',
    action: 'Clicks hovered UI controls, scrubs sliders, or grabs & rotates the 3D object.',
  },
  {
    kind: GestureKind.TWO_FINGER_ZOOM,
    name: '4. Two-Finger Zoom',
    posture: 'Extend index + middle fingers; fold ring + pinky.',
    action: 'Spread fingers apart to zoom in; bring together to zoom out continuously.',
  },
  {
    kind: GestureKind.SWIPE_LEFT,
    matchKinds: [GestureKind.SWIPE_LEFT, GestureKind.SWIPE_RIGHT],
    name: '5. Horizontal Swipe',
    posture: 'Move an open palm briskly left or right across the frame.',
    action: 'Cycles between the 4 interactive 3D holographic models.',
  },
  {
    kind: GestureKind.HAND_ROTATE,
    name: '6. Hand Rotation',
    posture: 'Tilt or roll your open palm, or pinch-drag in the 3D stage.',
    action: 'Rotates the selected 3D model proportionally to palm orientation.',
  },
  {
    kind: GestureKind.CLOSED_FIST,
    name: '7. Closed Fist',
    posture: 'Curl all fingers tightly into the palm.',
    action: 'Pauses or cancels active manipulation without conflicting with Pinch.',
  },
]

export function GestureGuidePanel() {
  const currentGesture = useInteractionStore((s) => s.currentGesture)
  const setActiveSection = useInteractionStore((s) => s.setActiveSection)

  return (
    <HoloPanel
      title="Gesture Reference Guide"
      subtitle="Live indicator highlights recognized posture"
      icon={<BookOpen className="h-4 w-4" />}
      onClose={() => setActiveSection('explorer')}
      closeLabel="Return to 3D Explorer"
      className="pointer-events-auto w-full max-w-2xl max-h-full"
    >
      <div className="grid gap-2.5 sm:grid-cols-2">
        {GESTURE_CARDS.map((card) => {
          const isActive = card.matchKinds
            ? card.matchKinds.includes(currentGesture)
            : currentGesture === card.kind

          return (
            <div
              key={card.name}
              className={`rounded-xl border p-3 transition ${
                isActive
                  ? 'border-emerald-400/80 bg-emerald-500/15 shadow-[0_0_18px_rgba(52,211,153,0.22)]'
                  : 'border-cyan-500/20 bg-slate-950/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-semibold text-white">
                  {card.name}
                </h3>
                {isActive && (
                  <span className="font-mono-hud inline-flex items-center gap-1 rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] text-emerald-200 uppercase">
                    <CheckCircle2 className="h-3 w-3" />
                    Live
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-cyan-300/90">
                <strong className="text-cyan-200">Posture:</strong> {card.posture}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-cyan-100/75">
                <strong className="text-cyan-200">Action:</strong> {card.action}
              </p>
            </div>
          )
        })}
      </div>
    </HoloPanel>
  )
}
