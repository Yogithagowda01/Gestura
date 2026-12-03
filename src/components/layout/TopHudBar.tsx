import {
  Camera,
  CameraOff,
  Cpu,
  HelpCircle,
  MousePointer,
  Hand,
  Settings,
} from 'lucide-react'
import { useClockAndFps } from '../../hooks/useClockAndFps'
import { useInteractionStore } from '../../store/interactionStore'
import { useSettingsStore } from '../../store/settingsStore'

interface TopHudBarProps {
  onToggleCamera: () => void
}

export function TopHudBar({ onToggleCamera }: TopHudBarProps) {
  const { timeString, dateString } = useClockAndFps()

  const cameraStatus = useInteractionStore((s) => s.cameraStatus)
  const cameraEnabled = useInteractionStore((s) => s.cameraEnabled)
  const trackingStatus = useInteractionStore((s) => s.trackingStatus)
  const handDetected = useInteractionStore((s) => s.handDetected)
  const activeSection = useInteractionStore((s) => s.activeSection)
  const setActiveSection = useInteractionStore((s) => s.setActiveSection)
  const setOnboardingOpen = useInteractionStore((s) => s.setOnboardingOpen)

  const mouseFallbackMode = useSettingsStore((s) => s.mouseFallbackMode)
  const setMouseFallbackMode = useSettingsStore((s) => s.setMouseFallbackMode)

  const trackingLabel = mouseFallbackMode
    ? 'MOUSE FALLBACK'
    : trackingStatus === 'tracking' && handDetected
      ? 'HAND LOCKED'
      : trackingStatus === 'no-hand'
        ? 'SCANNING HAND'
        : trackingStatus === 'error'
          ? 'TRACKING ERROR'
          : 'STANDBY'

  const trackingColor = mouseFallbackMode
    ? 'text-indigo-300 border-indigo-400/40 bg-indigo-500/15'
    : handDetected
      ? 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15'
      : trackingStatus === 'error'
        ? 'text-rose-300 border-rose-400/50 bg-rose-500/15'
        : 'text-amber-300 border-amber-400/40 bg-amber-500/10'

  return (
    <header className="holo-panel pointer-events-auto relative z-30 flex items-center justify-between gap-3 rounded-xl px-4 py-2">
      {/* Left: Brand & System Identity */}
      <div className="flex items-center gap-3">
        <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/50 bg-cyan-500/15">
          <Cpu className="h-4 w-4 text-cyan-300" />
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
        </div>
        <div>
          <h1 className="font-display text-sm font-bold tracking-[0.2em] text-cyan-100 uppercase">
            AETHER <span className="text-cyan-400">//</span> HOLO-OS
          </h1>
          <p className="font-mono-hud text-[10px] tracking-wider text-cyan-400/75 uppercase">
            Spatial Gesture Control Workspace
          </p>
        </div>
      </div>

      {/* Center: Status Pills + Live Clock */}
      <div className="hidden items-center gap-2.5 lg:flex">
        <div
          className={`font-mono-hud flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] tracking-wider uppercase ${trackingColor}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              mouseFallbackMode
                ? 'bg-indigo-400'
                : handDetected
                  ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                  : 'animate-pulse bg-amber-400'
            }`}
          />
          <span>{trackingLabel}</span>
        </div>

        <div className="font-mono-hud flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-slate-900/60 px-2.5 py-1 text-[11px] text-cyan-200 uppercase">
          <span>CAM:</span>
          <span className={cameraEnabled ? 'text-emerald-300' : 'text-slate-400'}>
            {cameraStatus.toUpperCase()}
          </span>
        </div>

        <div className="font-mono-hud rounded-md border border-cyan-500/25 bg-slate-950/60 px-3 py-1 text-xs text-cyan-100">
          <span className="mr-2 text-cyan-400/75">{dateString}</span>
          <span className="font-semibold text-cyan-200">{timeString}</span>
        </div>
      </div>

      {/* Right: Quick Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-holo-interactive="true"
          data-holo-label={cameraEnabled ? 'Turn Camera Off' : 'Turn Camera On'}
          onClick={onToggleCamera}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            cameraEnabled
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
          }`}
        >
          {cameraEnabled ? (
            <Camera className="h-3.5 w-3.5" />
          ) : (
            <CameraOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">{cameraEnabled ? 'CAM ON' : 'CAM OFF'}</span>
        </button>

        <button
          type="button"
          data-holo-interactive="true"
          data-holo-label={mouseFallbackMode ? 'Switch to Gestures' : 'Mouse Fallback'}
          onClick={() => setMouseFallbackMode(!mouseFallbackMode)}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            mouseFallbackMode
              ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
              : 'border-cyan-500/35 bg-slate-900/65 text-cyan-200 hover:border-cyan-400'
          }`}
        >
          {mouseFallbackMode ? (
            <MousePointer className="h-3.5 w-3.5" />
          ) : (
            <Hand className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {mouseFallbackMode ? 'Mouse Mode' : 'Gesture Mode'}
          </span>
        </button>

        <button
          type="button"
          data-holo-interactive="true"
          data-holo-label="Gesture Tutorial"
          onClick={() => setOnboardingOpen(true)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-cyan-500/35 bg-slate-900/65 text-cyan-200 hover:border-cyan-400"
          title="Gesture Tutorial"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          data-holo-interactive="true"
          data-holo-label="Interaction Settings"
          onClick={() =>
            setActiveSection(activeSection === 'settings' ? 'explorer' : 'settings')
          }
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition ${
            activeSection === 'settings'
              ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
              : 'border-cyan-500/35 bg-slate-900/65 text-cyan-200 hover:border-cyan-400'
          }`}
          title="Interaction Settings"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
