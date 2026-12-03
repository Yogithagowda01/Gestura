import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  MousePointer,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { checkBrowserCompatibility } from '../../services/cameraService'
import { useInteractionStore } from '../../store/interactionStore'

interface WelcomeScreenProps {
  onStartExperience: () => void
  onMouseFallback: () => void
}

export function WelcomeScreen({
  onStartExperience,
  onMouseFallback,
}: WelcomeScreenProps) {
  const appPhase = useInteractionStore((s) => s.appPhase)
  const initStep = useInteractionStore((s) => s.initStep)
  const initError = useInteractionStore((s) => s.initError)
  const cameraStatus = useInteractionStore((s) => s.cameraStatus)
  const cameraError = useInteractionStore((s) => s.cameraError)

  const compat = useMemo(() => checkBrowserCompatibility(), [])
  const isBooting = appPhase === 'initializing'

  const canAttemptCamera =
    compat.hasGetUserMedia && compat.hasWebAssembly && compat.hasWebGL2

  const errorBanner = initError || cameraError

  return (
    <div className="holo-grid-bg relative flex h-full w-full items-center justify-center overflow-y-auto p-6">
      <div className="holo-scanlines absolute inset-0" />

      {/* Ambient holographic rings */}
      <div className="pointer-events-none absolute flex items-center justify-center opacity-25">
        <div className="animate-holo-spin h-[540px] w-[540px] rounded-full border border-dashed border-cyan-400/40" />
        <div className="animate-holo-spin-reverse absolute h-[400px] w-[400px] rounded-full border border-cyan-300/30" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="holo-panel relative z-10 w-full max-w-3xl rounded-2xl p-6 sm:p-8"
      >
        <span className="pointer-events-none absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-cyan-400" />
        <span className="pointer-events-none absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-cyan-400" />
        <span className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-cyan-400" />
        <span className="pointer-events-none absolute right-0 bottom-0 h-5 w-5 border-r-2 border-b-2 border-cyan-400" />

        {/* Title Header */}
        <div className="flex flex-col gap-2 border-b border-cyan-500/20 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 shadow-[0_0_24px_rgba(34,211,238,0.25)]">
              <Cpu className="h-6 w-6 text-cyan-300" />
            </div>
            <div>
              <p className="font-mono-hud text-[11px] tracking-[0.25em] text-cyan-400 uppercase">
                Spatial Computing Prototype
              </p>
              <h1 className="font-display text-2xl font-bold tracking-wider text-white sm:text-3xl">
                AETHER HOLOGRAPHIC OS
              </h1>
            </div>
          </div>

          <div className="font-mono-hud inline-flex items-center gap-2 self-start rounded-lg border border-cyan-500/30 bg-slate-950/60 px-3 py-1.5 text-xs text-cyan-200 sm:self-auto">
            <span
              className={`h-2 w-2 rounded-full ${
                isBooting
                  ? 'animate-ping bg-cyan-400'
                  : errorBanner
                    ? 'bg-rose-400'
                    : 'bg-emerald-400'
              }`}
            />
            <span>{isBooting ? 'BOOTING...' : `CAM: ${cameraStatus.toUpperCase()}`}</span>
          </div>
        </div>

        {/* Description & Boot Pipeline */}
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <h2 className="font-display text-xs font-semibold tracking-widest text-cyan-300 uppercase">
              Webcam Optical Hand Tracking
            </h2>
            <p className="text-sm leading-relaxed text-cyan-100/85">
              Control floating holographic panels and manipulate real-time 3D models
              using natural hand gestures captured from your standard laptop webcam.
            </p>

            <div className="rounded-xl border border-cyan-500/25 bg-slate-950/55 p-3.5 text-xs text-cyan-100/85">
              <div className="mb-1.5 flex items-center gap-2 font-semibold text-cyan-300">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Camera Permission & Local Privacy</span>
              </div>
              <p className="leading-relaxed text-cyan-100/75">
                Clicking <strong className="text-cyan-200">Start Experience</strong>{' '}
                requests webcam access and runs MediaPipe&apos;s 21-point Hand Landmarker
                100% locally in your browser via WebAssembly. No video frames or
                biometric data are ever uploaded or stored.
              </p>
            </div>
          </div>

          {/* Real System & Browser Compatibility Matrix */}
          <div className="space-y-2.5">
            <h2 className="font-display text-xs font-semibold tracking-widest text-cyan-300 uppercase">
              Browser Compatibility Diagnostics
            </h2>

            <div className="space-y-1.5 rounded-xl border border-cyan-500/20 bg-slate-950/55 p-3 text-xs">
              <CompatRow
                label="MediaDevices / getUserMedia API"
                ok={compat.hasGetUserMedia}
              />
              <CompatRow label="WebAssembly (MediaPipe)" ok={compat.hasWebAssembly} />
              <CompatRow label="WebGL / Three.js 3D Engine" ok={compat.hasWebGL2} />
              <CompatRow
                label="Secure Context (HTTPS / localhost)"
                ok={compat.isSecureContext}
              />
            </div>

            <div className="rounded-lg border border-cyan-500/20 bg-slate-950/50 px-3 py-2">
              <p className="font-mono-hud text-[11px] text-cyan-300">
                STATUS: <span className="text-cyan-100">{initStep}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Real Error Banner if Camera or Model Failed */}
        {errorBanner && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/50 bg-rose-950/40 p-3.5 text-xs text-rose-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-200">
                Initialization Blocked — Hand Tracking Not Active
              </p>
              <p className="mt-0.5 text-rose-100/85">{errorBanner}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={isBooting || !canAttemptCamera}
            onClick={onStartExperience}
            className="font-display flex cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-cyan-300/70 bg-gradient-to-r from-cyan-500/30 to-sky-500/30 px-6 py-3 text-sm font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(34,211,238,0.3)] transition hover:from-cyan-500/45 hover:to-sky-500/45 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isBooting ? (
              <>
                <Sparkles className="h-4 w-4 animate-spin" />
                <span>Initializing Vision & 3D Scene...</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 text-cyan-200" />
                <span>Start Experience</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isBooting}
            onClick={onMouseFallback}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-4 py-3 text-xs font-medium tracking-wider text-indigo-100 uppercase transition hover:border-indigo-300 hover:bg-indigo-500/25 disabled:opacity-45"
          >
            <MousePointer className="h-4 w-4 text-indigo-300" />
            <span>Continue with Mouse Fallback</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}

function CompatRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 py-0.5">
      <span className="text-cyan-100/80">{label}</span>
      <span
        className={`font-mono-hud inline-flex items-center gap-1 text-[11px] font-medium ${
          ok ? 'text-emerald-300' : 'text-rose-300'
        }`}
      >
        {ok ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>READY</span>
          </>
        ) : (
          <>
            <XCircle className="h-3.5 w-3.5" />
            <span>UNAVAILABLE</span>
          </>
        )}
      </span>
    </div>
  )
}
