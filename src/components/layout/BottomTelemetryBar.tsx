import { Activity, Sparkles } from 'lucide-react'
import { useInteractionStore } from '../../store/interactionStore'
import { useSettingsStore } from '../../store/settingsStore'
import { GestureKind } from '../../vision/gestureTypes'

const GESTURE_META: Record<
  GestureKind,
  { label: string; hint: string; badgeClass: string }
> = {
  [GestureKind.NONE]: {
    label: 'NO GESTURE',
    hint: 'Point with your index finger. The cursor highlights the control it can select.',
    badgeClass: 'border-slate-500/40 bg-slate-800/60 text-slate-300',
  },
  [GestureKind.OPEN_PALM]: {
    label: 'OPEN PALM',
    hint: 'Navigation summoned. Swipe sideways to switch the option or object under the cursor.',
    badgeClass: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200',
  },
  [GestureKind.INDEX_POINT]: {
    label: 'INDEX POINT',
    hint: 'Cursor is tracking. Pinch thumb and index to activate the highlighted control.',
    badgeClass: 'border-sky-400/60 bg-sky-500/20 text-sky-200',
  },
  [GestureKind.PINCH]: {
    label: 'PINCH SELECT',
    hint: 'Selection locked. Release to finish, or keep pinching a slider to scrub it.',
    badgeClass: 'border-emerald-400/65 bg-emerald-500/20 text-emerald-200',
  },
  [GestureKind.TWO_FINGER_ZOOM]: {
    label: '2-FINGER ZOOM',
    hint: 'Spread index & middle fingers apart to zoom in, bring together to zoom out.',
    badgeClass: 'border-indigo-400/65 bg-indigo-500/20 text-indigo-200',
  },
  [GestureKind.SWIPE_LEFT]: {
    label: 'SWIPE LEFT',
    hint: 'Moved to the previous object, panel, or option in the targeted group.',
    badgeClass: 'border-fuchsia-400/65 bg-fuchsia-500/20 text-fuchsia-200',
  },
  [GestureKind.SWIPE_RIGHT]: {
    label: 'SWIPE RIGHT',
    hint: 'Moved to the next object, panel, or option in the targeted group.',
    badgeClass: 'border-fuchsia-400/65 bg-fuchsia-500/20 text-fuchsia-200',
  },
  [GestureKind.HAND_ROTATE]: {
    label: 'HAND ROTATE',
    hint: 'Rotating 3D holographic model proportionally to palm orientation.',
    badgeClass: 'border-teal-400/65 bg-teal-500/20 text-teal-200',
  },
  [GestureKind.CLOSED_FIST]: {
    label: 'CLOSED FIST (PAUSED)',
    hint: 'Manipulation paused. Open the hand to resume tracking.',
    badgeClass: 'border-amber-400/65 bg-amber-500/20 text-amber-200',
  },
  [GestureKind.THUMBS_DOWN]: {
    label: 'THUMBS DOWN',
    hint: 'Canceled the grab, dialog, or open panel and returned control to the workspace.',
    badgeClass: 'border-rose-400/65 bg-rose-500/20 text-rose-200',
  },
}

export function BottomTelemetryBar() {
  const currentGesture = useInteractionStore((s) => s.currentGesture)
  const gestureConfidence = useInteractionStore((s) => s.gestureConfidence)
  const handDetected = useInteractionStore((s) => s.handDetected)
  const handedness = useInteractionStore((s) => s.handedness)
  const fps = useInteractionStore((s) => s.fps)
  const mouseFallbackMode = useSettingsStore((s) => s.mouseFallbackMode)

  const meta = GESTURE_META[currentGesture] ?? GESTURE_META[GestureKind.NONE]
  const confidencePct = Math.round(gestureConfidence * 100)

  return (
    <footer
      data-holo-block="true"
      className="holo-panel pointer-events-auto relative z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2"
    >
      {/* Left: Recognized Gesture + Confidence */}
      <div className="flex items-center gap-3">
        <div
          className={`font-mono-hud flex items-center gap-2 rounded-lg border px-3 py-1 text-xs font-semibold tracking-wider ${meta.badgeClass}`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{mouseFallbackMode ? 'MOUSE FALLBACK' : meta.label}</span>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="font-mono-hud text-[10px] text-cyan-400/80 uppercase">
            Conf
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${handDetected ? confidencePct : 0}%` }}
            />
          </div>
          <span className="font-mono-hud w-8 text-[11px] text-cyan-200">
            {handDetected ? `${confidencePct}%` : '--'}
          </span>
        </div>

        {handDetected && (
          <span className="font-mono-hud hidden rounded border border-cyan-500/25 bg-slate-900/60 px-2 py-0.5 text-[10px] text-cyan-300 uppercase md:inline">
            {handedness} Hand
          </span>
        )}
      </div>

      {/* Center: Contextual Interaction Guidance */}
      <p className="hidden max-w-xl truncate text-xs text-cyan-100/85 xl:block">
        {mouseFallbackMode
          ? 'Mouse Fallback Active — Drag to orbit 3D scene, scroll to zoom, click panels directly.'
          : !handDetected
            ? 'Hold one hand 40–70 cm in front of your webcam in clear lighting to engage spatial cursor.'
            : meta.hint}
      </p>

      {/* Right: FPS Indicator */}
      <div className="font-mono-hud flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-slate-950/60 px-2.5 py-1 text-xs">
        <Activity className="h-3.5 w-3.5 text-cyan-400" />
        <span className="text-cyan-400/75">FPS</span>
        <span
          className={`font-semibold ${
            fps >= 45
              ? 'text-emerald-300'
              : fps >= 24
                ? 'text-amber-300'
                : 'text-rose-300'
          }`}
        >
          {fps || '--'}
        </span>
      </div>
    </footer>
  )
}
