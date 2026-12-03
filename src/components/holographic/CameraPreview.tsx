import { useEffect, useRef } from 'react'
import { HandLandmarker } from '@mediapipe/tasks-vision'
import { Eye, EyeOff, Bug, VideoOff } from 'lucide-react'
import { subscribeMediaStream } from '../../hooks/useHandTracking'
import { interactionManager } from '../../interaction/interactionManager'
import { useInteractionStore } from '../../store/interactionStore'
import { useSettingsStore } from '../../store/settingsStore'

export function CameraPreview() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const cameraPreviewVisible = useSettingsStore((s) => s.cameraPreviewVisible)
  const debugMode = useSettingsStore((s) => s.debugMode)
  const toggleDebugMode = useSettingsStore((s) => s.toggleDebugMode)
  const toggleCameraPreview = useSettingsStore((s) => s.toggleCameraPreview)

  const cameraEnabled = useInteractionStore((s) => s.cameraEnabled)
  const handDetected = useInteractionStore((s) => s.handDetected)

  // Attach shared live webcam stream to preview <video>
  useEffect(() => {
    const unsubscribe = subscribeMediaStream((stream) => {
      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      if (stream) {
        video.play().catch(() => {})
      }
    })
    return unsubscribe
  }, [cameraPreviewVisible])

  // Draw 21-landmark skeleton in Debug mode directly on overlay canvas (zero React re-renders)
  useEffect(() => {
    const unsubscribe = interactionManager.subscribeFrame((frame) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      if (!useSettingsStore.getState().debugMode || !frame.handDetected) {
        return
      }

      const lms = frame.smoothedLandmarks
      if (lms.length < 21) return

      const w = canvas.width
      const h = canvas.height

      // Draw skeletal connections (mirrored X to match video CSS scale-x-[-1])
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)'
      ctx.lineWidth = 1.8
      for (const conn of HandLandmarker.HAND_CONNECTIONS) {
        const a = lms[conn.start]
        const b = lms[conn.end]
        if (!a || !b) continue
        ctx.beginPath()
        ctx.moveTo((1 - a.x) * w, a.y * h)
        ctx.lineTo((1 - b.x) * w, b.y * h)
        ctx.stroke()
      }

      // Draw 21 landmark nodes, highlighting Thumb tip (4), Index tip (8), Wrist (0)
      for (let i = 0; i < lms.length; i++) {
        const pt = lms[i]
        const px = (1 - pt.x) * w
        const py = pt.y * h
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20
        ctx.beginPath()
        ctx.arc(px, py, i === 8 ? 4.2 : isTip ? 3.2 : 2.2, 0, Math.PI * 2)
        ctx.fillStyle =
          i === 8
            ? '#34d399'
            : i === 4
              ? '#fbbf24'
              : isTip
                ? '#67e8f9'
                : '#38bdf8'
        ctx.fill()
      }
    })

    return unsubscribe
  }, [cameraPreviewVisible])

  if (!cameraPreviewVisible) {
    return (
      <button
        type="button"
        data-holo-interactive="true"
        data-holo-label="Show Camera Preview"
        onClick={toggleCameraPreview}
        className="holo-panel flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-cyan-200 hover:border-cyan-400"
      >
        <Eye className="h-3.5 w-3.5 text-cyan-400" />
        <span className="font-mono-hud tracking-wider uppercase">Show Preview</span>
      </button>
    )
  }

  return (
    <div data-holo-block="true" className="holo-panel relative w-60 overflow-hidden rounded-xl">
      {/* Preview Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 bg-slate-950/60 px-2.5 py-1.5">
        <div className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              !cameraEnabled
                ? 'bg-slate-500'
                : handDetected
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : 'animate-pulse bg-amber-400'
            }`}
          />
          <span className="font-mono-hud text-[10px] tracking-wider text-cyan-100 uppercase">
            {debugMode ? 'CV Debug (21-pt)' : 'Optical Feed'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-label={debugMode ? 'Normal Feed' : 'Debug Landmarks'}
            onClick={toggleDebugMode}
            title="Toggle landmark debug view"
            className={`flex h-6 cursor-pointer items-center gap-1 rounded px-1.5 text-[10px] transition ${
              debugMode
                ? 'border border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border border-cyan-500/30 bg-slate-900/70 text-cyan-300 hover:border-cyan-400'
            }`}
          >
            <Bug className="h-3 w-3" />
            <span>{debugMode ? 'DBG' : 'NRM'}</span>
          </button>

          <button
            type="button"
            data-holo-interactive="true"
            data-holo-label="Hide Preview"
            onClick={toggleCameraPreview}
            title="Hide camera preview"
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-cyan-500/30 bg-slate-900/70 text-cyan-300 hover:border-cyan-400"
          >
            <EyeOff className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Video + Landmark Overlay */}
      <div className="relative aspect-[4/3] w-full bg-slate-950/90">
        {cameraEnabled ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`h-full w-full -scale-x-100 object-cover transition-opacity ${
                debugMode ? 'opacity-55' : 'opacity-85'
              }`}
            />
            <canvas
              ref={canvasRef}
              width={240}
              height={180}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
            {!handDetected && (
              <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded bg-slate-950/80 px-2 py-1 text-center text-[10px] tracking-wide text-amber-300/95">
                No hand detected — raise hand in view
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-400">
            <VideoOff className="h-5 w-5 text-slate-500" />
            <span className="font-mono-hud text-[10px] uppercase">Camera Offline</span>
          </div>
        )}
      </div>
    </div>
  )
}
