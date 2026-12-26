import { Box, Brain, Palette, Skull } from 'lucide-react'
import {
  useInteractionStore,
  type BrainSelectionMode,
  type BrainViewingMode,
  type ExplorerMode,
} from '../../store/interactionStore'

const EXPLORER_MODES: Array<{
  id: ExplorerMode
  label: string
  icon: typeof Skull
}> = [
  { id: 'skull', label: 'SKULL', icon: Skull },
  { id: 'brain', label: 'BRAIN', icon: Brain },
  { id: 'objects', label: '3D OBJECTS', icon: Box },
]

const BRAIN_SELECTION_MODES: Array<{ id: BrainSelectionMode; label: string }> = [
  { id: 'lobes', label: 'Select Lobes' },
  { id: 'parts', label: 'Select Individual Parts' },
]

const BRAIN_VIEWING_MODES: Array<{ id: BrainViewingMode; label: string }> = [
  { id: 'whole', label: 'Whole Brain' },
  { id: 'right', label: 'Right Half' },
  { id: 'left', label: 'Left Half' },
]

export function AnatomyExplorerOverlay() {
  const activeSection = useInteractionStore((s) => s.activeSection)
  const explorerMode = useInteractionStore((s) => s.explorerMode)
  const setExplorerMode = useInteractionStore((s) => s.setExplorerMode)

  const skullSeparateBones = useInteractionStore((s) => s.skullSeparateBones)
  const setSkullSeparateBones = useInteractionStore((s) => s.setSkullSeparateBones)

  const brainSelectionMode = useInteractionStore((s) => s.brainSelectionMode)
  const setBrainSelectionMode = useInteractionStore((s) => s.setBrainSelectionMode)
  const brainViewingMode = useInteractionStore((s) => s.brainViewingMode)
  const setBrainViewingMode = useInteractionStore((s) => s.setBrainViewingMode)
  const brainSeparateHemispheres = useInteractionStore(
    (s) => s.brainSeparateHemispheres,
  )
  const setBrainSeparateHemispheres = useInteractionStore(
    (s) => s.setBrainSeparateHemispheres,
  )
  const brainLobeColorEnabled = useInteractionStore((s) => s.brainLobeColorEnabled)
  const setBrainLobeColorEnabled = useInteractionStore(
    (s) => s.setBrainLobeColorEnabled,
  )

  if (activeSection !== 'explorer') return null

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between py-1">
      {/* Top Controls Area: Main 3-way Mode Bar + Brain Option Bars */}
      <div className="flex flex-col items-center gap-2">
        {/* Main Navigation: SKULL | BRAIN | 3D OBJECTS */}
        <div
          data-holo-block="true"
          className="holo-panel pointer-events-auto flex items-center gap-1 rounded-xl p-1"
        >
          {EXPLORER_MODES.map((mode) => {
            const Icon = mode.icon
            const active = explorerMode === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                data-holo-interactive="true"
                data-holo-swipe-group="explorer-modes"
                data-holo-swipe-mode="apply"
                data-holo-label={mode.label}
                onClick={() => setExplorerMode(mode.id)}
                className={`font-display flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wider transition ${
                  active
                    ? 'border-cyan-400/80 bg-cyan-500/25 text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                    : 'border-transparent bg-slate-900/40 text-cyan-200/75 hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-cyan-100'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? 'text-cyan-300' : 'text-cyan-400/70'}`}
                />
                <span>{mode.label}</span>
              </button>
            )
          })}
        </div>

        {/* Brain Explorer: Separate Option Bars */}
        {explorerMode === 'brain' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* 1. Selection Mode Option Bar */}
            <div
              data-holo-block="true"
              className="holo-panel pointer-events-auto flex items-center gap-1 rounded-lg px-2 py-1"
            >
              <span className="font-mono-hud mr-1 text-[10px] tracking-wider text-cyan-400/80 uppercase">
                Mode:
              </span>
              {BRAIN_SELECTION_MODES.map((opt) => {
                const active = brainSelectionMode === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-holo-interactive="true"
                    data-holo-swipe-group="brain-selection-mode"
                    data-holo-swipe-mode="apply"
                    data-holo-label={opt.label}
                    onClick={() => setBrainSelectionMode(opt.id)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border-cyan-400/75 bg-cyan-500/25 text-white'
                        : 'border-cyan-500/15 bg-slate-900/50 text-cyan-200/75 hover:border-cyan-400/45'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {/* 2. Viewing Mode Option Bar */}
            <div
              data-holo-block="true"
              className="holo-panel pointer-events-auto flex items-center gap-1 rounded-lg px-2 py-1"
            >
              <span className="font-mono-hud mr-1 text-[10px] tracking-wider text-cyan-400/80 uppercase">
                View:
              </span>
              {BRAIN_VIEWING_MODES.map((opt) => {
                const active = brainViewingMode === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-holo-interactive="true"
                    data-holo-swipe-group="brain-viewing-mode"
                    data-holo-swipe-mode="apply"
                    data-holo-label={opt.label}
                    onClick={() => setBrainViewingMode(opt.id)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border-cyan-400/75 bg-cyan-500/25 text-white'
                        : 'border-cyan-500/15 bg-slate-900/50 text-cyan-200/75 hover:border-cyan-400/45'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {/* 3. Lobe Color Toggle */}
            <button
              type="button"
              data-holo-block="true"
              data-holo-interactive="true"
              data-holo-label={`Lobe Color ${brainLobeColorEnabled ? 'ON' : 'OFF'}`}
              onClick={() => setBrainLobeColorEnabled(!brainLobeColorEnabled)}
              className={`holo-panel pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                brainLobeColorEnabled
                  ? 'border-cyan-400/80 bg-cyan-500/25 text-white shadow-[0_0_12px_rgba(34,211,238,0.25)]'
                  : 'border-cyan-500/25 bg-slate-900/60 text-cyan-200/80 hover:border-cyan-400/50'
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-cyan-300" />
              <span>Lobe Color:</span>
              <span
                className={`font-mono-hud font-semibold ${
                  brainLobeColorEnabled ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                {brainLobeColorEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Controls Area: Exploded View / Hemisphere Separation Sliders */}
      {explorerMode === 'skull' && (
        <div
          data-holo-block="true"
          className="holo-panel pointer-events-auto flex w-80 max-w-[90vw] flex-col gap-1.5 rounded-xl px-4 py-2.5"
        >
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="skull-separate-slider"
              className="font-mono-hud text-[11px] font-medium tracking-wider text-cyan-200 uppercase"
            >
              Separate Bones
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono-hud text-[11px] text-cyan-300">
                {Math.round(skullSeparateBones * 100)}%
              </span>
              {skullSeparateBones > 0 && (
                <button
                  type="button"
                  data-holo-interactive="true"
                  data-holo-label="Assemble Skull"
                  onClick={() => setSkullSeparateBones(0)}
                  className="cursor-pointer rounded border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-200 hover:bg-cyan-500/25"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          <input
            id="skull-separate-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={skullSeparateBones}
            data-holo-interactive="true"
            data-holo-label="Separate Bones"
            onChange={(e) => setSkullSeparateBones(Number(e.target.value))}
            onInput={(e) =>
              setSkullSeparateBones(Number((e.target as HTMLInputElement).value))
            }
            className="h-1.5 w-full cursor-pointer accent-cyan-400"
          />
        </div>
      )}

      {explorerMode === 'brain' && (
        <div
          data-holo-block="true"
          className="holo-panel pointer-events-auto flex w-80 max-w-[90vw] flex-col gap-1.5 rounded-xl px-4 py-2.5"
        >
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="brain-separate-slider"
              className="font-mono-hud text-[11px] font-medium tracking-wider text-cyan-200 uppercase"
            >
              Separate Hemispheres
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono-hud text-[11px] text-cyan-300">
                {Math.round(brainSeparateHemispheres * 100)}%
              </span>
              {brainSeparateHemispheres > 0 && (
                <button
                  type="button"
                  data-holo-interactive="true"
                  data-holo-label="Assemble Brain"
                  onClick={() => setBrainSeparateHemispheres(0)}
                  className="cursor-pointer rounded border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-200 hover:bg-cyan-500/25"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          <input
            id="brain-separate-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={brainSeparateHemispheres}
            data-holo-interactive="true"
            data-holo-label="Separate Hemispheres"
            onChange={(e) => setBrainSeparateHemispheres(Number(e.target.value))}
            onInput={(e) =>
              setBrainSeparateHemispheres(Number((e.target as HTMLInputElement).value))
            }
            className="h-1.5 w-full cursor-pointer accent-cyan-400"
          />
        </div>
      )}
    </div>
  )
}
