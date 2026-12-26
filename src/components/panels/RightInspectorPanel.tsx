import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  PanelRightOpen,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import {
  HOLO_OBJECTS,
  useInteractionStore,
} from '../../store/interactionStore'
import { HoloPanel } from '../holographic/HoloPanel'

function radToDeg(rad: number): number {
  const deg = Math.round((rad * 180) / Math.PI) % 360
  return deg < 0 ? deg + 360 : deg
}

export function RightInspectorPanel() {
  const rightInspectorOpen = useInteractionStore((s) => s.rightInspectorOpen)
  const setRightInspectorOpen = useInteractionStore((s) => s.setRightInspectorOpen)
  const explorerMode = useInteractionStore((s) => s.explorerMode)
  const selectedObjectId = useInteractionStore((s) => s.selectedObjectId)
  const objectTransforms = useInteractionStore((s) => s.objectTransforms)
  const anatomyTransforms = useInteractionStore((s) => s.anatomyTransforms)
  const skullHoveredPart = useInteractionStore((s) => s.skullHoveredPart)
  const skullSelectedPart = useInteractionStore((s) => s.skullSelectedPart)
  const setSkullSelectedPart = useInteractionStore((s) => s.setSkullSelectedPart)
  const brainHoveredPart = useInteractionStore((s) => s.brainHoveredPart)
  const brainSelectedPart = useInteractionStore((s) => s.brainSelectedPart)
  const setBrainSelectedPart = useInteractionStore((s) => s.setBrainSelectedPart)
  const cycleObject = useInteractionStore((s) => s.cycleObject)
  const updateSelectedTransform = useInteractionStore(
    (s) => s.updateSelectedTransform,
  )
  const resetSelectedTransform = useInteractionStore(
    (s) => s.resetSelectedTransform,
  )
  const isGrabbing3D = useInteractionStore((s) => s.isGrabbing3D)

  if (!rightInspectorOpen) {
    return (
      <button
        type="button"
        data-holo-interactive="true"
        data-holo-label="Open Inspector"
        onClick={() => setRightInspectorOpen(true)}
        className="holo-panel pointer-events-auto flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-cyan-200 hover:border-cyan-400"
      >
        <PanelRightOpen className="h-4 w-4 text-cyan-400" />
        <span className="font-display tracking-wider uppercase">Inspector</span>
      </button>
    )
  }

  const isAnatomy = explorerMode === 'skull' || explorerMode === 'brain'
  const meta = HOLO_OBJECTS[selectedObjectId]
  const transform = isAnatomy
    ? anatomyTransforms[explorerMode]
    : objectTransforms[selectedObjectId]

  const activeHovered =
    explorerMode === 'skull'
      ? skullHoveredPart
      : explorerMode === 'brain'
        ? brainHoveredPart
        : null
  const activeSelected =
    explorerMode === 'skull'
      ? skullSelectedPart
      : explorerMode === 'brain'
        ? brainSelectedPart
        : null
  const displayedAnatomy = activeHovered ?? activeSelected
  const selectionStatus = activeHovered
    ? 'Pointing'
    : activeSelected
      ? 'Selected'
      : 'Standby'

  return (
    <HoloPanel
      title={
        explorerMode === 'skull'
          ? 'Skull Inspector'
          : explorerMode === 'brain'
            ? 'Brain Inspector'
            : 'Object Inspector'
      }
      subtitle={
        explorerMode === 'skull'
          ? 'Anatomical Cranium'
          : explorerMode === 'brain'
            ? 'Anatomical Encephalon'
            : meta.category
      }
      icon={<Crosshair className="h-4 w-4" />}
      onClose={() => setRightInspectorOpen(false)}
      closeLabel="Collapse Inspector"
      className="pointer-events-auto w-72 max-h-full"
    >
      {/* Target Header: Anatomical Part Info OR 3D Object Switcher */}
      {isAnatomy ? (
        <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-hud text-[10px] tracking-wider text-cyan-400 uppercase">
              {displayedAnatomy?.category ??
                (explorerMode === 'skull' ? 'Skull Structure' : 'Brain Structure')}
            </span>
            <span
              className={`font-mono-hud rounded px-1.5 py-0.5 text-[9px] uppercase ${
                selectionStatus === 'Selected'
                  ? 'bg-cyan-500/25 text-cyan-200'
                  : selectionStatus === 'Pointing'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-800/80 text-slate-400'
              }`}
            >
              {selectionStatus}
            </span>
          </div>
          <h3 className="font-display mt-1.5 text-sm font-semibold text-white">
            {displayedAnatomy
              ? displayedAnatomy.displayName
              : explorerMode === 'skull'
                ? 'Point at a Skull Bone'
                : 'Point at a Brain Region'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-cyan-100/75">
            {displayedAnatomy
              ? displayedAnatomy.description
              : 'Use index finger or mouse cursor to highlight and pinch or click to select an anatomical structure.'}
          </p>
          {activeSelected && (
            <button
              type="button"
              data-holo-interactive="true"
              data-holo-label="Clear Selection"
              onClick={() =>
                explorerMode === 'skull'
                  ? setSkullSelectedPart(null)
                  : setBrainSelectedPart(null)
              }
              className="mt-2.5 w-full cursor-pointer rounded-md border border-cyan-500/30 bg-slate-900/70 py-1 text-[11px] text-cyan-200 hover:border-cyan-400"
            >
              Clear Selection
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-cyan-500/25 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-hud text-[10px] tracking-wider text-cyan-400 uppercase">
              Active Projection
            </span>
            {isGrabbing3D && (
              <span className="font-mono-hud rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] text-emerald-300 uppercase">
                Pinch Grab
              </span>
            )}
          </div>
          <h3 className="font-display mt-1 text-sm font-semibold text-white">
            {meta.name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-cyan-100/75">
            {meta.description}
          </p>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              data-holo-interactive="true"
              data-holo-swipe-group="inspector-controls"
              data-holo-label="Previous Model"
              onClick={() => cycleObject(-1)}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-md border border-cyan-500/30 bg-slate-900/70 py-1.5 text-xs text-cyan-200 hover:border-cyan-400"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              data-holo-interactive="true"
              data-holo-swipe-group="inspector-controls"
              data-holo-label="Next Model"
              onClick={() => cycleObject(1)}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-md border border-cyan-500/30 bg-slate-900/70 py-1.5 text-xs text-cyan-200 hover:border-cyan-400"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Rotation Telemetry & Controls */}
      <div className="mt-3 rounded-lg border border-cyan-500/20 bg-slate-950/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono-hud text-[10px] tracking-wider text-cyan-400 uppercase">
            Rotation (Euler)
          </span>
          <span className="font-mono-hud text-[10px] text-cyan-200">
            {radToDeg(transform.rotation[0])}° / {radToDeg(transform.rotation[1])}° /{' '}
            {radToDeg(transform.rotation[2])}°
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="inspector-controls"
            data-holo-label="Rotate Left"
            onClick={() =>
              updateSelectedTransform((p) => ({
                rotation: [p.rotation[0], p.rotation[1] - 0.35, p.rotation[2]],
              }))
            }
            className="flex cursor-pointer items-center justify-center gap-1 rounded border border-cyan-500/30 bg-slate-900/70 py-1.5 text-[11px] text-cyan-200 hover:border-cyan-400"
          >
            <RotateCcw className="h-3 w-3" />
            <span>-Y</span>
          </button>

          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="inspector-controls"
            data-holo-label="Tilt Up"
            onClick={() =>
              updateSelectedTransform((p) => ({
                rotation: [p.rotation[0] - 0.3, p.rotation[1], p.rotation[2]],
              }))
            }
            className="flex cursor-pointer items-center justify-center gap-1 rounded border border-cyan-500/30 bg-slate-900/70 py-1.5 text-[11px] text-cyan-200 hover:border-cyan-400"
          >
            <span>+Tilt</span>
          </button>

          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="inspector-controls"
            data-holo-label="Rotate Right"
            onClick={() =>
              updateSelectedTransform((p) => ({
                rotation: [p.rotation[0], p.rotation[1] + 0.35, p.rotation[2]],
              }))
            }
            className="flex cursor-pointer items-center justify-center gap-1 rounded border border-cyan-500/30 bg-slate-900/70 py-1.5 text-[11px] text-cyan-200 hover:border-cyan-400"
          >
            <span>+Y</span>
            <RotateCw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Zoom Telemetry & Controls */}
      <div className="mt-3 rounded-lg border border-cyan-500/20 bg-slate-950/50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono-hud text-[10px] tracking-wider text-cyan-400 uppercase">
            Scale / Zoom
          </span>
          <span className="font-mono-hud text-xs font-semibold text-cyan-200">
            {transform.zoom.toFixed(2)}x
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="inspector-controls"
            data-holo-label="Zoom Out"
            onClick={() =>
              updateSelectedTransform((p) => ({ zoom: p.zoom - 0.15 }))
            }
            className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded border border-cyan-500/30 bg-slate-900/70 py-1.5 text-xs text-cyan-200 hover:border-cyan-400"
          >
            <ZoomOut className="h-3.5 w-3.5" />
            <span>Out</span>
          </button>
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="inspector-controls"
            data-holo-label="Zoom In"
            onClick={() =>
              updateSelectedTransform((p) => ({ zoom: p.zoom + 0.15 }))
            }
            className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded border border-cyan-500/30 bg-slate-900/70 py-1.5 text-xs text-cyan-200 hover:border-cyan-400"
          >
            <ZoomIn className="h-3.5 w-3.5" />
            <span>In</span>
          </button>
        </div>
      </div>

      {/* Object Properties (shown in 3D Objects mode) */}
      {!isAnatomy && (
        <div className="mt-3 space-y-1.5 rounded-lg border border-cyan-500/20 bg-slate-950/45 p-3">
          <p className="font-mono-hud mb-1 text-[10px] tracking-wider text-cyan-400 uppercase">
            Object Telemetry
          </p>
          {meta.specs.map((spec) => (
            <div
              key={spec.label}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="text-cyan-100/65">{spec.label}</span>
              <span className="font-mono-hud text-[11px] text-cyan-200">
                {spec.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Reset Transform */}
      <button
        type="button"
        data-holo-interactive="true"
        data-holo-swipe-group="inspector-controls"
        data-holo-label="Reset Transform"
        onClick={resetSelectedTransform}
        className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 py-2 text-xs font-medium text-amber-200 hover:border-amber-300 hover:bg-amber-500/20"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Reset Position & Scale</span>
      </button>
    </HoloPanel>
  )
}
