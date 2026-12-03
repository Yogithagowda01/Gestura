import { useMemo } from 'react'
import { LayoutDashboard, Cpu, Monitor, Camera, Hand } from 'lucide-react'
import { useClockAndFps } from '../../hooks/useClockAndFps'
import { HOLO_OBJECTS, useInteractionStore } from '../../store/interactionStore'
import { useSettingsStore } from '../../store/settingsStore'
import { HoloPanel } from '../holographic/HoloPanel'

function getWebGLInfo(): string {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return 'Unavailable'
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    if (ext) {
      return String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    }
    return String(gl.getParameter(gl.RENDERER))
  } catch {
    return 'Unavailable'
  }
}

export function DashboardPanel() {
  const { dateString, timeString } = useClockAndFps()

  const cameraStatus = useInteractionStore((s) => s.cameraStatus)
  const trackingStatus = useInteractionStore((s) => s.trackingStatus)
  const handDetected = useInteractionStore((s) => s.handDetected)
  const handedness = useInteractionStore((s) => s.handedness)
  const currentGesture = useInteractionStore((s) => s.currentGesture)
  const gestureConfidence = useInteractionStore((s) => s.gestureConfidence)
  const selectedObjectId = useInteractionStore((s) => s.selectedObjectId)
  const availableCameras = useInteractionStore((s) => s.availableCameras)
  const fps = useInteractionStore((s) => s.fps)
  const setActiveSection = useInteractionStore((s) => s.setActiveSection)

  const mouseFallbackMode = useSettingsStore((s) => s.mouseFallbackMode)

  const runtimeInfo = useMemo(() => {
    const nav = navigator as Navigator & { deviceMemory?: number }
    return {
      platform: nav.platform || 'Unknown',
      cores: nav.hardwareConcurrency ? `${nav.hardwareConcurrency} logical cores` : 'Unavailable',
      deviceMemory:
        typeof nav.deviceMemory === 'number'
          ? `~${nav.deviceMemory} GB (browser cap)`
          : 'Unavailable in this browser',
      viewport: `${window.innerWidth} × ${window.innerHeight}px`,
      dpr: `${window.devicePixelRatio.toFixed(2)}x`,
      webglRenderer: getWebGLInfo(),
      userAgent: nav.userAgent,
    }
  }, [])

  return (
    <HoloPanel
      title="System Dashboard"
      subtitle="Live runtime telemetry (actual browser APIs only)"
      icon={<LayoutDashboard className="h-4 w-4" />}
      onClose={() => setActiveSection('explorer')}
      closeLabel="Return to 3D Explorer"
      className="pointer-events-auto w-full max-w-2xl max-h-full"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Live Vision & Tracking */}
        <div className="rounded-xl border border-cyan-500/25 bg-slate-950/60 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold">
            <Camera className="h-4 w-4" />
            <span>Optical & CV Telemetry</span>
          </div>
          <StatRow label="Date / Time" value={`${dateString} ${timeString}`} />
          <StatRow label="Camera Status" value={cameraStatus.toUpperCase()} />
          <StatRow
            label="Detected Cameras"
            value={`${availableCameras.length} video input(s)`}
          />
          <StatRow
            label="Hand Tracking"
            value={
              mouseFallbackMode
                ? 'PAUSED (Mouse Mode)'
                : handDetected
                  ? `LOCKED (${handedness})`
                  : trackingStatus.toUpperCase()
            }
          />
          <StatRow
            label="Active Gesture"
            value={`${currentGesture} (${Math.round(gestureConfidence * 100)}%)`}
          />
        </div>

        {/* Workspace & Render Performance */}
        <div className="rounded-xl border border-cyan-500/25 bg-slate-950/60 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold">
            <Hand className="h-4 w-4" />
            <span>Workspace & Render Engine</span>
          </div>
          <StatRow
            label="Selected Object"
            value={HOLO_OBJECTS[selectedObjectId].name}
          />
          <StatRow label="Render Frame Rate" value={`${fps || '--'} FPS`} />
          <StatRow label="Viewport Size" value={runtimeInfo.viewport} />
          <StatRow label="Pixel Ratio" value={runtimeInfo.dpr} />
          <StatRow
            label="Input Mode"
            value={mouseFallbackMode ? 'Mouse Fallback' : 'Webcam Gesture'}
          />
        </div>

        {/* Browser & Device Capabilities */}
        <div className="rounded-xl border border-cyan-500/25 bg-slate-950/60 p-3.5 space-y-2 sm:col-span-2">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold">
            <Monitor className="h-4 w-4" />
            <span>Browser & Device Capabilities</span>
          </div>
          <StatRow label="OS / Platform" value={runtimeInfo.platform} />
          <StatRow label="CPU Concurrency" value={runtimeInfo.cores} />
          <StatRow label="Device Memory Hint" value={runtimeInfo.deviceMemory} />
          <StatRow label="WebGL Renderer" value={runtimeInfo.webglRenderer} />
          <div className="pt-1 text-[11px] text-cyan-100/60 break-all">
            <span className="font-mono-hud text-cyan-400/80">UA: </span>
            {runtimeInfo.userAgent}
          </div>
        </div>

        {/* Explicit Hardware Metric Disclosure */}
        <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 p-3.5 sm:col-span-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
            <Cpu className="h-4 w-4" />
            <span>Restricted Hardware Telemetry Notice</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
            Real-time CPU utilization %, system RAM consumption, and GPU temperature/load
            are <strong className="text-amber-200">Unavailable in standard browser sandboxes</strong>{' '}
            for security and privacy reasons. Only genuine runtime metrics exposed by
            Web APIs are shown above.
          </p>
        </div>
      </div>
    </HoloPanel>
  )
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-cyan-100/65">{label}</span>
      <span className="font-mono-hud text-right text-[11px] text-cyan-200">
        {value}
      </span>
    </div>
  )
}
