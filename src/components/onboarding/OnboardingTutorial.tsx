import { motion } from 'framer-motion'
import {
  Hand,
  MousePointerClick,
  MoveHorizontal,
  Rotate3d,
  ZoomIn,
  ShieldAlert,
  Check,
} from 'lucide-react'
import { useInteractionStore } from '../../store/interactionStore'
import { useSettingsStore } from '../../store/settingsStore'

const STEPS = [
  {
    icon: Hand,
    title: '1. Hand Positioning & Open Palm',
    desc: 'Hold one hand 40–70 cm in front of your camera in good light. Show an Open Palm to open the main navigation panel.',
  },
  {
    icon: MousePointerClick,
    title: '2. Virtual Cursor (Index Finger)',
    desc: 'Extend your index finger and fold the rest to aim the glowing holographic cursor across buttons and sliders.',
  },
  {
    icon: MousePointerClick,
    title: '3. Pinch Selection & Grab',
    desc: 'Bring your thumb and index fingertips together to click UI elements, scrub sliders, or grab and drag the 3D scene.',
  },
  {
    icon: Rotate3d,
    title: '4. Hand Rotation',
    desc: 'Tilt or twist your open palm — or pinch-drag over the center 3D viewport — to rotate the active 3D model smoothly.',
  },
  {
    icon: ZoomIn,
    title: '5. Two-Finger Zoom',
    desc: 'Hold up your index and middle fingers (V-shape). Spread them apart to zoom in, or bring them closer to zoom out.',
  },
  {
    icon: MoveHorizontal,
    title: '6. Swipe & Fist Pause',
    desc: 'Swipe an open palm left/right to switch 3D models. Make a Closed Fist anytime to pause interaction.',
  },
]

export function OnboardingTutorial() {
  const onboardingOpen = useInteractionStore((s) => s.onboardingOpen)
  const setOnboardingOpen = useInteractionStore((s) => s.setOnboardingOpen)
  const setOnboardingCompleted = useSettingsStore((s) => s.setOnboardingCompleted)

  if (!onboardingOpen) return null

  const finish = () => {
    setOnboardingCompleted(true)
    setOnboardingOpen(false)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="holo-panel holo-scroll relative max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl p-6"
      >
        <div className="mb-4 flex items-center justify-between border-b border-cyan-500/25 pb-3">
          <div>
            <p className="font-mono-hud text-[10px] tracking-[0.22em] text-cyan-400 uppercase">
              Operator Orientation
            </p>
            <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
              Gesture Control Quickstart
            </h2>
          </div>
          <span className="font-mono-hud flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] text-cyan-200">
            <ShieldAlert className="h-3.5 w-3.5 text-cyan-400" />
            Pinch or Click Ready
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon
            return (
              <div
                key={step.title}
                className="rounded-xl border border-cyan-500/20 bg-slate-950/60 p-3.5"
              >
                <div className="mb-2 flex items-center gap-2 text-cyan-300">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/15">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="text-xs font-semibold text-cyan-100">
                    {step.title}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-cyan-100/75">
                  {step.desc}
                </p>
              </div>
            )
          })}
        </div>

        <div className="mt-5 flex items-center justify-end gap-3 border-t border-cyan-500/20 pt-4">
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-label="Start Exploring"
            onClick={finish}
            className="font-display flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-300/70 bg-cyan-500/25 px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-cyan-500/40"
          >
            <Check className="h-4 w-4 text-emerald-300" />
            <span>Enter Holographic Workspace</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
