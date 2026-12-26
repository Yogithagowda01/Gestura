import { AnimatePresence, motion } from 'framer-motion'
import { VirtualCursor } from './components/cursor/VirtualCursor'
import { AnatomyExplorerOverlay } from './components/explorer/AnatomyExplorerOverlay'
import { CameraPreview } from './components/holographic/CameraPreview'
import { BottomTelemetryBar } from './components/layout/BottomTelemetryBar'
import { TopHudBar } from './components/layout/TopHudBar'
import { OnboardingTutorial } from './components/onboarding/OnboardingTutorial'
import { WelcomeScreen } from './components/onboarding/WelcomeScreen'
import { DashboardPanel } from './components/panels/DashboardPanel'
import { GestureGuidePanel } from './components/panels/GestureGuidePanel'
import { LeftNavPanel } from './components/panels/LeftNavPanel'
import { ObjectLibraryPanel } from './components/panels/ObjectLibraryPanel'
import { RightInspectorPanel } from './components/panels/RightInspectorPanel'
import { SettingsPanel } from './components/panels/SettingsPanel'
import { useHandTracking } from './hooks/useHandTracking'
import { useInteractionStore } from './store/interactionStore'
import { Scene } from './three/Scene'

export function App() {
  const {
    startTrackingPipeline,
    toggleCamera,
    switchCamera,
    enterMouseFallback,
  } = useHandTracking()

  const appPhase = useInteractionStore((s) => s.appPhase)
  const activeSection = useInteractionStore((s) => s.activeSection)
  const lastActionToast = useInteractionStore((s) => s.lastActionToast)
  const calibrating = useInteractionStore((s) => s.calibrating)

  if (appPhase !== 'workspace') {
    return (
      <WelcomeScreen
        onStartExperience={() => {
          void startTrackingPipeline()
        }}
        onMouseFallback={enterMouseFallback}
      />
    )
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#020612]">
      {/* Central Interactive 3D Workspace */}
      <Scene />

      {/* Subtle holographic HUD scanlines */}
      <div className="holo-scanlines pointer-events-none absolute inset-0 z-[5]" />

      {/* Floating Spatial HUD */}
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between gap-2.5 p-3">
        <TopHudBar
          onToggleCamera={() => {
            void toggleCamera()
          }}
        />

        {/* Middle Stage: Left Nav + Preview | Center Workspace / Panels | Right Inspector */}
        <div className="relative flex min-h-0 flex-1 items-stretch justify-between gap-3">
          {/* Left Floating Column */}
          <div className="flex min-h-0 flex-col items-start justify-between gap-2.5">
            <div className="min-h-0 flex-1 overflow-hidden">
              <LeftNavPanel />
            </div>
            <div className="pointer-events-auto shrink-0">
              <CameraPreview />
            </div>
          </div>

          {/* Center Stage (unobstructed in 3D Explorer, or hosts active overlay panel) */}
          <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center px-2">
            <AnatomyExplorerOverlay />

            {/* Live Gesture / Action Feedback Toast */}
            <AnimatePresence>
              {(lastActionToast || calibrating) && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="font-mono-hud pointer-events-none absolute top-1 z-30 rounded-full border border-cyan-400/50 bg-slate-950/85 px-4 py-1.5 text-xs tracking-wide text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.25)] backdrop-blur-md"
                >
                  {calibrating
                    ? 'CALIBRATING: Hold open hand steady in center of camera view...'
                    : lastActionToast?.message}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {activeSection === 'dashboard' && <DashboardPanel key="dashboard" />}
              {activeSection === 'library' && <ObjectLibraryPanel key="library" />}
              {activeSection === 'settings' && (
                <SettingsPanel
                  key="settings"
                  onSwitchCamera={(id) => {
                    void switchCamera(id)
                  }}
                />
              )}
              {activeSection === 'guide' && <GestureGuidePanel key="guide" />}
            </AnimatePresence>
          </div>

          {/* Right Floating Column */}
          <div className="hidden min-h-0 flex-col items-end justify-start md:flex">
            <RightInspectorPanel />
          </div>
        </div>

        <BottomTelemetryBar />
      </div>

      {/* Onboarding Quickstart Modal */}
      <AnimatePresence>
        <OnboardingTutorial />
      </AnimatePresence>

      {/* Hand-Tracked Holographic Virtual Cursor */}
      <VirtualCursor />
    </div>
  )
}

export default App
